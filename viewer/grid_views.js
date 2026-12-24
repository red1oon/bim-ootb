/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
/**
 * grid_views.js — the orthographic view of ONE ROW of model_views (common/model_views.js)
 *
 * Implementing bim-compiler prompts/MODELLER_MASTER.md §MODELLER-2D, SPEC M2D-LOCK-ROW — Witness: W-MODEL-VIEWS (viewer/tests/witness_model_views.js)
 * What a view does is read from its row: the camera looks along the row's look with the row's up, the picture is the model's
 * extent on the row's right and up, and a plan row that carries a cut height clips there. No view has its rule in code.
 *
 * Single-responsibility functions:
 *   Camera:    saveCameraState, positionOrthoCamera, swapCamera
 *   Clipping:  classifyMesh, applyFloorClip, clearFloorClip
 *   Lighting:  boostLighting, restoreLighting
 *   Orchestration: lockView, unlockView
 *
 * Log tags: §VIEW_LOCK §VIEW_UNLOCK §VIEW_CLIP §VIEW_LIGHT
 */
var GridViews = (function() {
  'use strict';

  var MARGIN = 1.5;   // the picture is the model's extent on the row's right and up, times this

  // ── State ────────────────────────────────────────────────────────
  var _savedCamera = null;
  var _orthoCamera = null;
  var _origCamera = null;
  var _activeView = null;      // the row the view is locked to
  var _floorClipPlane = null;
  var _hiddenMeshes = [];
  var _fadedMeshes = [];
  var _savedLighting = null;
  var _resizeHandler = null;
  var _framed = null;          // the zoom and target the last fit gave: still there = the reader has not moved the view

  function log(msg) { console.log('[GridViews] ' + msg); }

  // ── 1. Camera (pure geometry) ────────────────────────────────────

  function buildingCentre3(A, env) {
    var cx = (env.xMin + env.xMax) / 2;
    var cy = (env.yMin + env.yMax) / 2;
    var cz = (env.zMin + env.zMax) / 2;
    var t = A.ifc2three(cx, cy, cz);
    return new THREE.Vector3(t.x, t.y, t.z);
  }

  function saveCameraState(A) {
    if (_savedCamera) return;
    _origCamera = A.camera;
    _savedCamera = {
      pos: A.camera.position.clone(),
      target: A.controls.target.clone(),
      up: A.camera.up.clone(),
      fov: A.camera.fov
    };
  }

  function getOrthoCamera(halfW, halfH, near, far) {
    if (!_orthoCamera) {
      _orthoCamera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, near, far);
    } else {
      _orthoCamera.left = -halfW;
      _orthoCamera.right = halfW;
      _orthoCamera.top = halfH;
      _orthoCamera.bottom = -halfH;
      _orthoCamera.near = near;
      _orthoCamera.far = far;
    }
    _orthoCamera.updateProjectionMatrix();
    return _orthoCamera;
  }

  function swapCamera(A, cam) {
    A.camera = cam;
    A.controls.object = cam;
    cam.updateProjectionMatrix();
    A.controls.update();

    if (_resizeHandler) {
      window.removeEventListener('resize', _resizeHandler);
      _resizeHandler = null;
    }
    if (cam.isOrthographicCamera) {
      _resizeHandler = function() {
        A.renderer.setSize(window.innerWidth, window.innerHeight);
        var newAspect = window.innerWidth / window.innerHeight;
        var curHalfH = cam.top;
        var curHalfW = curHalfH * newAspect;
        cam.left = -curHalfW;
        cam.right = curHalfW;
        cam.updateProjectionMatrix();
        // §BLANK_IDLE: setSize() clears the buffer — re-render once or the parked loop
        // leaves a blank 2D view until interaction (same defect as scene.js _onResize).
        if (A.markDirty) A.markDirty();
      };
      window.addEventListener('resize', _resizeHandler);
    }
    A.markDirty();
  }

  function positionOrthoCamera(A, row, env, centre) {
    var f = ModelViews.toCamera(row, A.ifc2threeDir), ext = ModelViews.extentOn(row, env);
    var dist = Math.max(env.xMax - env.xMin, env.yMax - env.yMin, env.zMax - env.zMin) * 2;
    var halfW = (ext.w / 2) * MARGIN;
    var halfH = (ext.h / 2) * MARGIN;
    if (!(halfW > 0 && halfH > 0 && dist > 0)) { log('§VIEW_LOCK ABORT — the model has no extent on this view (w=' + ext.w + ' h=' + ext.h + ')'); return null; }

    var viewportAspect = window.innerWidth / window.innerHeight;
    var buildingAspect = halfW / halfH;
    if (viewportAspect > buildingAspect) {
      halfW = halfH * viewportAspect;
    } else {
      halfH = halfW / viewportAspect;
    }

    var frustumAspect = halfW / halfH;
    if (Math.abs(frustumAspect - viewportAspect) > 0.01) {
      log('§VIEW_LOCK ABORT — aspect mismatch');
      return null;
    }

    var camPos = new THREE.Vector3(centre.x - f.look.x * dist, centre.y - f.look.y * dist, centre.z - f.look.z * dist);
    var upVec = new THREE.Vector3(f.up.x, f.up.y, f.up.z);

    var cam = getOrthoCamera(halfW, halfH, 0.1, dist * 4);
    cam.zoom = 1; _framed = null;   // a fit of the view before does not carry over
    cam.updateProjectionMatrix();
    cam.position.copy(camPos);
    cam.up.copy(upVec);
    cam.lookAt(centre);
    return cam;
  }

  // ── 2. Mesh Classification (pure function — no side effects) ─────

  // Classes fully hidden in floor plan — roof geometry spans below clip plane
  // IfcCovering REMOVED: it includes wall tiles, floor tiles, insulation — not just roof.
  var HIDE_IN_FLOOR = {
    'IfcRoof': 1, 'IfcRoofing': 1
  };

  // Classes rendered as faint outline in floor plan — slab fights wall contrast
  var FADE_IN_FLOOR = {
    'IfcSlab': 1, 'IfcPlate': 1
  };

  /** Classify a mesh for floor plan treatment.
   *  @param {Object} [hideSet] — card-specific hide set (overrides HIDE_IN_FLOOR)
   *  @returns 'hide' | 'retain' | 'fade' | 'clip' */
  function classifyMesh(ifcClass, retainSet, hideSet) {
    var hs = hideSet || HIDE_IN_FLOOR;
    if (hs[ifcClass]) return 'hide';
    if (retainSet[ifcClass]) return 'retain';
    if (FADE_IN_FLOOR[ifcClass]) return 'fade';
    return 'clip';
  }

  // ── 3. Clipping (floor plan only) ────────────────────────────────

  /** Apply horizontal clip plane + hide roof meshes.
   *  Each mesh gets exactly ONE treatment: hide, retain, or clip.
   *  @param {number} cutZ — the cut height, IFC Z (a plan row's cut_z, or the scissors' height)
   *  @param {Object} [hideSet] — card-specific hide set (overrides HIDE_IN_FLOOR) */
  function applyFloorClip(A, cutZ, hideSet) {
    var cutY = cutZ - A.modelOffset.z;

    _floorClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), cutY);
    A.renderer.localClippingEnabled = true;
    _hiddenMeshes = [];

    var retainSet = (typeof GridConfig !== 'undefined')
      ? GridConfig.retainSet('plan')
      : { 'IfcFurnishingElement': 1, 'IfcFurniture': 1 };

    var clipped = 0, retained = 0, hidden = 0, faded = 0;
    _fadedMeshes = [];
    A.collectMeshes(function(o) { return o.isMesh; }).forEach(function(obj) {
      var cls = (obj.userData && obj.userData.ifcClass) || '';
      var action = classifyMesh(cls, retainSet, hideSet);

      if (action === 'hide') {
        obj.visible = false;
        _hiddenMeshes.push(obj);
        hidden++;
      } else if (action === 'retain') {
        retained++;
      } else if (action === 'fade') {
        // Slab: clip + make near-transparent so it doesn't fight wall contrast
        obj.material.clippingPlanes = [_floorClipPlane];
        obj.material.clipShadows = true;
        if (obj.userData._origOpacity == null) {
          obj.userData._origOpacity = obj.material.opacity;
          obj.userData._origTransparent = obj.material.transparent;
        }
        obj.material.opacity = 0.08;
        obj.material.transparent = true;
        obj.material.needsUpdate = true;
        _fadedMeshes.push(obj);
        faded++;
      } else {
        obj.material.clippingPlanes = [_floorClipPlane];
        obj.material.clipShadows = true;
        obj.material.needsUpdate = true;
        clipped++;
      }
    });
    // §S260: BatchedMesh — apply clip plane and per-element hide via setVisibleAt
    A.collectMeshes(function(o) { return o.isBatchedMesh; }).forEach(function(bm) {
      bm.material.clippingPlanes = [_floorClipPlane];
      bm.material.clipShadows = true;
      bm.material.needsUpdate = true;
      var meta = A._batchMeta && A._batchMeta[bm.id];
      if (meta) {
        for (var i = 0; i < meta.length; i++) {
          var action = classifyMesh(meta[i].ifcClass || '', retainSet, hideSet);
          if (action === 'hide') {
            bm.setVisibleAt(meta[i].slotId, false);
            _hiddenMeshes.push({ _batchRef: bm, _slotId: meta[i].slotId });
            hidden++;
          } else {
            clipped++;
          }
        }
      }
    });

    log('§VIEW_CLIP apply cutZ=' + cutZ.toFixed(2) + ' cutY=' + cutY.toFixed(2) +
        ' clipped=' + clipped + ' retained=' + retained + ' hidden=' + hidden + ' faded=' + faded);
  }

  /** Clear clip planes and restore hidden + faded meshes. */
  function clearFloorClip(A) {
    if (!_floorClipPlane && !_hiddenMeshes.length && !_fadedMeshes.length) return;

    A.collectMeshes(function(o) { return o.isMesh || o.isBatchedMesh; }).forEach(function(obj) {
      obj.material.clippingPlanes = null;
      obj.material.clipShadows = false;
      obj.material.needsUpdate = true;
    });

    for (var i = 0; i < _hiddenMeshes.length; i++) {
      var hm = _hiddenMeshes[i];
      // §S260: Restore BatchedMesh hidden elements
      if (hm._batchRef) {
        hm._batchRef.setVisibleAt(hm._slotId, true);
        hm._batchRef.visible = true;
      } else {
        hm.visible = true;
      }
    }

    // Restore faded meshes (slabs) to original opacity
    for (var f = 0; f < _fadedMeshes.length; f++) {
      var fm = _fadedMeshes[f];
      if (fm.userData._origOpacity != null) {
        fm.material.opacity = fm.userData._origOpacity;
        fm.material.transparent = fm.userData._origTransparent;
        fm.material.needsUpdate = true;
        delete fm.userData._origOpacity;
        delete fm.userData._origTransparent;
      }
    }

    log('§VIEW_CLIP cleared restored=' + _hiddenMeshes.length + ' unfaded=' + _fadedMeshes.length);
    _hiddenMeshes = [];
    _fadedMeshes = [];
    _floorClipPlane = null;
    A.renderer.localClippingEnabled = false;
  }

  // ── 4. Lighting ──────────────────────────────────────────────────

  function boostLighting(A) {
    if (_savedLighting || !A.ambient || !A.sun) return;
    _savedLighting = { ambInt: A.ambient.intensity, sunInt: A.sun.intensity };
    A.ambient.intensity = 1.2;
    A.sun.intensity = 0.6;
    log('§VIEW_LIGHT boost (was ' + _savedLighting.ambInt.toFixed(1) + '/' + _savedLighting.sunInt.toFixed(1) + ')');
  }

  function restoreLighting(A) {
    if (!_savedLighting || !A.ambient || !A.sun) return;
    A.ambient.intensity = _savedLighting.ambInt;
    A.sun.intensity = _savedLighting.sunInt;
    log('§VIEW_LIGHT restored');
    _savedLighting = null;
  }

  // ── 5. Orchestration (composes atomic functions) ─────────────────

  /** Lock to the orthographic view of one row of model_views.
   *  @param {Object} row — a row of model_views (its look, up and right in the DB's frame; kind; cut_z)
   *  @param {?number} [cutZ] — a cut height that replaces the row's own (the scissors' height while it is on)
   *  @param {boolean} [cameraOnly] — true = camera + lighting only, skip clip.
   *    Card-first restore uses this: camera → band → clip (avoids band un-hiding roofs). */
  function lockView(A, row, env, cutZ, hideSet, cameraOnly) {
    if (!env || !row || typeof ModelViews === 'undefined') { log('§VIEW_LOCK ABORT — ' + (!env ? 'no extent' : !row ? 'no row' : 'model_views.js not loaded')); return; }
    saveCameraState(A);
    clearFloorClip(A);

    var centre = buildingCentre3(A, env);
    var cam = positionOrthoCamera(A, row, env, centre);
    if (!cam) return;

    A.controls.target.copy(centre);
    swapCamera(A, cam);
    A.controls.enableRotate = false;
    A.controls.enablePan = true;
    A.controls.enableZoom = true;
    A.controls.update();

    var cut = cutZ != null ? cutZ : row.cut_z, clips = !cameraOnly && ModelViews.styleKey(row) === 'plan' && cut != null;
    if (clips) applyFloorClip(A, cut, hideSet);

    boostLighting(A);
    _activeView = row;
    A.markDirty();
    log('§VIEW_LOCK row=' + row.view_id + ' kind=' + row.kind + ' halfW=' + cam.right.toFixed(3) + ' halfH=' + cam.top.toFixed(3) + ' clip=' + (clips ? cut.toFixed(3) : 'none') + (cameraOnly ? ' (cameraOnly)' : ''));
  }

  /** Fit what must be seen into a free part of the window (SPEC M2D-ROSETTA part 2 G15): the zoom and the place of the camera in the view's own plane; its frustum, look and up stay.
   *  @param {{p:Object, w:number, h:number}[]} items points in the scene, each with a half width and half height in pixels that keep their size at any zoom (right: the pixels to its right, when they differ)
   *  @param {{l:number,t:number,r:number,b:number}[]} free window rectangles to choose from (the one that shows the drawing largest wins) @param {number} pad clear margin, pixels
   *  @returns {?{free:Object, zoom:number}} */
  function frame(A, items, free, pad) {
    var cam = _orthoCamera, H = window.innerHeight, W = window.innerWidth; if (!cam || A.camera !== cam || !items.length) return null;
    cam.updateMatrixWorld();
    var X = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), Y = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), o = cam.position;
    var pts = items.map(function(i) { return { x: i.p.x * X.x + i.p.y * X.y + i.p.z * X.z, y: i.p.x * Y.x + i.p.y * Y.y + i.p.z * Y.z, w: i.w, r: i.right == null ? i.w : i.right, h: i.h }; });
    var span = function(k) { var r = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }; pts.forEach(function(p) { r.x0 = Math.min(r.x0, p.x * k - p.w); r.x1 = Math.max(r.x1, p.x * k + p.r); r.y0 = Math.min(r.y0, p.y * k - p.h); r.y1 = Math.max(r.y1, p.y * k + p.h); }); return r; };
    var best = null;
    free.forEach(function(f) {
      var w = f.r - f.l - 2 * pad, h = f.b - f.t - 2 * pad, lo = 0, hi = 1e4, s; if (!(w > 0 && h > 0)) return;
      for (var n = 0; n < 60; n++) { var k = (lo + hi) / 2; s = span(k); if (s.x1 - s.x0 <= w && s.y1 - s.y0 <= h) lo = k; else hi = k; }
      if (lo > 0 && (!best || lo > best.k)) best = { k: lo, f: f };   // k: pixels per scene unit
    });
    if (!best) return null;
    var S = span(best.k), cx = (S.x0 + S.x1) / 2 / best.k, cy = (S.y0 + S.y1) / 2 / best.k;   // the drawing's middle goes to the free part's middle
    cx -= ((best.f.l + best.f.r) / 2 - W / 2) / best.k; cy += ((best.f.t + best.f.b) / 2 - H / 2) / best.k;
    var mv = X.clone().multiplyScalar(cx - (o.x * X.x + o.y * X.y + o.z * X.z)).add(Y.clone().multiplyScalar(cy - (o.x * Y.x + o.y * Y.y + o.z * Y.z)));
    cam.position.add(mv); A.controls.target.add(mv);
    cam.zoom = best.k * (cam.top - cam.bottom) / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    A.controls.update(); A.markDirty();
    _framed = { zoom: cam.zoom, t: A.controls.target.clone() };
    return { free: best.f, zoom: cam.zoom };
  }
  /** Has the view stood still since the last fit? */
  function framed(A) { return !!_framed && !!_orthoCamera && A.camera === _orthoCamera && Math.abs(_orthoCamera.zoom - _framed.zoom) < 1e-9 && A.controls.target.distanceTo(_framed.t) < 1e-6; }

  function unlockView(A) {
    if (!_savedCamera || !_origCamera) {
      _activeView = null;
      return;
    }

    if (_resizeHandler) {
      window.removeEventListener('resize', _resizeHandler);
      _resizeHandler = null;
    }

    _origCamera.position.copy(_savedCamera.pos);
    _origCamera.up.copy(_savedCamera.up);
    _origCamera.fov = _savedCamera.fov;
    _origCamera.aspect = window.innerWidth / window.innerHeight;
    _origCamera.updateProjectionMatrix();

    A.camera = _origCamera;
    A.controls.object = _origCamera;
    A.controls.target.copy(_savedCamera.target);
    A.controls.enableRotate = true;
    A.controls.enablePan = true;
    A.controls.update();

    if (A._onResize) A._onResize();

    clearFloorClip(A);
    restoreLighting(A);

    _savedCamera = null;
    _activeView = null;
    A.markDirty();
    log('§VIEW_UNLOCK restored');
  }

  // ── Public API ───────────────────────────────────────────────────

  return {
    MARGIN:         MARGIN,
    HIDE_IN_FLOOR:  HIDE_IN_FLOOR,
    lockView:       lockView,
    frame:          frame,
    framed:         framed,
    unlockView:     unlockView,
    applyFloorClip: applyFloorClip,
    clearFloorClip: clearFloorClip,
    /** The view_id of the row the view is locked to (null when not locked) */
    activeView:     function() { return _activeView ? _activeView.view_id : null; },
    activeRow:      function() { return _activeView; },
    /** Is the locked view a plan with a cut height (the floor plans)? */
    isCutPlan:      function() { return !!_activeView && typeof ModelViews !== 'undefined' && ModelViews.styleKey(_activeView) === 'plan'; },
    /** Read current ortho camera state for card persistence */
    getCameraState: function(A) {
      if (!_orthoCamera) return null;
      var tgt = A.controls ? A.controls.target : null;
      return {
        x: _orthoCamera.position.x,
        y: _orthoCamera.position.y,
        z: _orthoCamera.position.z,
        zoom: _orthoCamera.zoom,
        targetX: tgt ? tgt.x : null,
        targetY: tgt ? tgt.y : null,
        targetZ: tgt ? tgt.z : null
      };
    },
    /** Apply saved camera state from a card */
    applyCameraState: function(A, camState) {
      if (!_orthoCamera || !camState) return;
      _orthoCamera.position.set(camState.x, camState.y, camState.z);
      _orthoCamera.zoom = camState.zoom || 1;
      _orthoCamera.updateProjectionMatrix();
      if (camState.targetX != null) {
        A.controls.target.set(camState.targetX, camState.targetY, camState.targetZ);
      }
      A.controls.update();
      A.markDirty();
      log('§VIEW_CAM restored zoom=' + _orthoCamera.zoom.toFixed(2));
    }
  };
})();

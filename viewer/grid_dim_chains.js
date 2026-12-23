/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
/**
 * grid_dim_chains.js — On-Scene Dimension Chain Rendering
 *
 * Single concern: renders measurement annotations (lines + ticks + labels)
 * as Three.js sprites/lines in a given THREE.Group.
 *
 * Does NOT detect grids, does NOT manage state — pure rendering from grid data.
 *
 * A grid the file STATES (grids.chains, from common/grid_axes.js) is dimensioned along its own lines, wing by wing, skew ones included (SPEC M2D-ROSETTA F1, W-2D-ROSETTA);
 * an inferred grid (xLines / yLines) round the building's box, as before.
 *
 * API:
 *   DimChains.build(APP, gridGroup, grids, env, opts)  → adds dim objects to gridGroup
 *   DimChains.remove(gridGroup)                        → removes dim objects from gridGroup
 *
 * Log tags: §DIM_CHAIN
 */
var DimChains = (function() {
  'use strict';

  function log(msg) { console.log('[DimChains] ' + msg); }

  /** Theme-aware: light or dark text */
  function isLight(APP) { return !!APP.lightTheme; }

  /** Create a text sprite showing a dimension value */
  function createDimLabel(APP, text, position, bubbleScale) {
    var canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 48;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 192, 48);
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isLight(APP)) {
      ctx.fillStyle = '#000000';
      ctx.fillText(text, 96, 24);
    } else {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      ctx.strokeText(text, 96, 24);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, 96, 24);
    }
    var texture = new THREE.CanvasTexture(canvas);
    var mat = new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true });
    var sprite = new THREE.Sprite(mat);
    sprite.position.copy(position);
    sprite.scale.set(bubbleScale * 2.0, bubbleScale * 0.5, 1);
    sprite.renderOrder = 1001;
    sprite.userData.isDimChain = true;
    sprite.userData.dimText = text;
    sprite.userData.textFrac = ctx.measureText(text).width / 192;   // the part of the picture the figures fill: what may not overlap
    return sprite;
  }

  /** Draw one dimension segment: line + ticks + label */
  function addDimSegment(APP, p0, p1, tickDir, label, group, bubbleScale) {
    var dimMat = new THREE.LineBasicMaterial({
      color: isLight(APP) ? 0x555555 : 0x999999,
      transparent: true,
      opacity: 0.7
    });

    // Main dimension line
    var lineGeom = new THREE.BufferGeometry().setFromPoints([p0, p1]);
    var dimLine = new THREE.Line(lineGeom, dimMat);
    dimLine.renderOrder = 999;
    dimLine.userData.isDimChain = true;
    group.add(dimLine);

    // Tick (witness) lines at each end
    var tickLen = bubbleScale * 0.3;
    var t0a = p0.clone().add(tickDir.clone().multiplyScalar(tickLen));
    var t0b = p0.clone().add(tickDir.clone().multiplyScalar(-tickLen));
    var tick0Geom = new THREE.BufferGeometry().setFromPoints([t0a, t0b]);
    var tick0 = new THREE.Line(tick0Geom, dimMat);
    tick0.renderOrder = 999;
    tick0.userData.isDimChain = true;
    group.add(tick0);

    var t1a = p1.clone().add(tickDir.clone().multiplyScalar(tickLen));
    var t1b = p1.clone().add(tickDir.clone().multiplyScalar(-tickLen));
    var tick1Geom = new THREE.BufferGeometry().setFromPoints([t1a, t1b]);
    var tick1 = new THREE.Line(tick1Geom, dimMat);
    tick1.renderOrder = 999;
    tick1.userData.isDimChain = true;
    group.add(tick1);

    // Label at midpoint
    var mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);
    group.add(createDimLabel(APP, label, mid, bubbleScale));
  }

  /**
   * Build all dimension chain objects and add to gridGroup.
   * @param {Object} APP — viewer app
   * @param {THREE.Group} gridGroup — parent group to attach to
   * @param {Object} grids — { xLines: [{label, position}], yLines: [...] }
   * @param {Object} env — building envelope { xMin, xMax, yMin, yMax, zMin, zMax }
   * @param {Object} opts — { bubbleScale: number }
   */
  function build(APP, gridGroup, grids, env, opts) {
    if (!gridGroup) return;

    var bubbleScale = (opts && opts.bubbleScale) || 1.0;
    if (grids.chains) { buildStated(APP, gridGroup, grids, env, bubbleScale); return; }
    var bldW = env.xMax - env.xMin;
    var bldD = env.yMax - env.yMin;
    var maxDim = Math.max(bldW, bldD);
    var dimGap = Math.max(1.0, maxDim * 0.03);

    var groundY = (env.zMin - APP.modelOffset.z) - 0.05;
    var xLines = grids.xLines || [];
    var yLines = grids.yLines || [];

    // X-axis dimension chains — both sides (yMin = near, yMax = far)
    if (xLines.length > 1) {
      var tickDirX = new THREE.Vector3(0, 0, 1);

      // Near side (yMin)
      var refZNear = APP.ifc2three(0, env.yMin, env.zMin);
      var t1Near = refZNear.z + bubbleScale + dimGap;
      // Far side (yMax)
      var refZFar = APP.ifc2three(0, env.yMax, env.zMin);
      var t1Far = refZFar.z - bubbleScale - dimGap;

      // Implementing 2D_027 §1.3 — Witness: W-2D27
      // Use rawPosition for label (actual IFC distance); position for geometry (snapped display)
      for (var i = 0; i < xLines.length - 1; i++) {
        var paN = APP.ifc2three(xLines[i].position, env.yMin, env.zMin);
        var pbN = APP.ifc2three(xLines[i + 1].position, env.yMin, env.zMin);
        var rawA = xLines[i].rawPosition !== undefined ? xLines[i].rawPosition : xLines[i].position;
        var rawB = xLines[i + 1].rawPosition !== undefined ? xLines[i + 1].rawPosition : xLines[i + 1].position;
        var distX = Math.abs(rawB - rawA);
        var label = (distX * 1000).toFixed(0);
        // Near
        addDimSegment(APP, new THREE.Vector3(paN.x, groundY, t1Near),
          new THREE.Vector3(pbN.x, groundY, t1Near), tickDirX, label, gridGroup, bubbleScale);
        // Far
        addDimSegment(APP, new THREE.Vector3(paN.x, groundY, t1Far),
          new THREE.Vector3(pbN.x, groundY, t1Far), tickDirX, label, gridGroup, bubbleScale);
      }

      // Overall — near side only (avoids clutter)
      var t3Near = refZNear.z + bubbleScale + dimGap * 3;
      var pFirst = APP.ifc2three(xLines[0].position, env.yMin, env.zMin);
      var pLast = APP.ifc2three(xLines[xLines.length - 1].position, env.yMin, env.zMin);
      var rawFirst = xLines[0].rawPosition !== undefined ? xLines[0].rawPosition : xLines[0].position;
      var rawLast = xLines[xLines.length - 1].rawPosition !== undefined ? xLines[xLines.length - 1].rawPosition : xLines[xLines.length - 1].position;
      var totalX = Math.abs(rawLast - rawFirst);
      addDimSegment(APP, new THREE.Vector3(pFirst.x, groundY, t3Near),
        new THREE.Vector3(pLast.x, groundY, t3Near), tickDirX, (totalX * 1000).toFixed(0), gridGroup, bubbleScale);
    }

    // Y-axis dimension chains — both sides (xMin = left, xMax = right)
    if (yLines.length > 1) {
      var tickDirY = new THREE.Vector3(1, 0, 0);

      // Left side (xMin)
      var refXLeft = APP.ifc2three(env.xMin, 0, env.zMin);
      var t1Left = refXLeft.x - bubbleScale - dimGap;
      // Right side (xMax)
      var refXRight = APP.ifc2three(env.xMax, 0, env.zMin);
      var t1Right = refXRight.x + bubbleScale + dimGap;

      // Implementing 2D_027 §1.3 — Witness: W-2D27
      // Use rawPosition for label (actual IFC distance); position for geometry (snapped display)
      for (var j = 0; j < yLines.length - 1; j++) {
        var raL = APP.ifc2three(env.xMin, yLines[j].position, env.zMin);
        var rbL = APP.ifc2three(env.xMin, yLines[j + 1].position, env.zMin);
        var rawYA = yLines[j].rawPosition !== undefined ? yLines[j].rawPosition : yLines[j].position;
        var rawYB = yLines[j + 1].rawPosition !== undefined ? yLines[j + 1].rawPosition : yLines[j + 1].position;
        var distY = Math.abs(rawYB - rawYA);
        var labelY = (distY * 1000).toFixed(0);
        // Left
        addDimSegment(APP, new THREE.Vector3(t1Left, groundY, raL.z),
          new THREE.Vector3(t1Left, groundY, rbL.z), tickDirY, labelY, gridGroup, bubbleScale);
        // Right
        addDimSegment(APP, new THREE.Vector3(t1Right, groundY, raL.z),
          new THREE.Vector3(t1Right, groundY, rbL.z), tickDirY, labelY, gridGroup, bubbleScale);
      }

      // Overall — left side only
      var t3Left = refXLeft.x - bubbleScale - dimGap * 3;
      var sFirst = APP.ifc2three(env.xMin, yLines[0].position, env.zMin);
      var sLast = APP.ifc2three(env.xMin, yLines[yLines.length - 1].position, env.zMin);
      var rawYFirst = yLines[0].rawPosition !== undefined ? yLines[0].rawPosition : yLines[0].position;
      var rawYLast = yLines[yLines.length - 1].rawPosition !== undefined ? yLines[yLines.length - 1].rawPosition : yLines[yLines.length - 1].position;
      var totalY = Math.abs(rawYLast - rawYFirst);
      addDimSegment(APP, new THREE.Vector3(t3Left, groundY, sFirst.z),
        new THREE.Vector3(t3Left, groundY, sLast.z), tickDirY, (totalY * 1000).toFixed(0), gridGroup, bubbleScale);
    }

    log('§DIM_CHAIN built');
  }

  /** The chains of a stated grid: each pair of neighbours just inside the upper end of the shorter line, the overall figure at the lower ends.
   *  The figure is the true distance between the two stated lines, at their dragged place when one was moved. */
  function buildStated(APP, gridGroup, grids, env, bubbleScale) {
    var groundY = (env.zMin - APP.modelOffset.z) - 0.05, moved = Object.create(null), n = 0;
    (grids.xLines || []).concat(grids.yLines || []).forEach(function(l) { moved[l.label] = l.position; });
    var shift = function(l) {   // how far a line along a model axis stands from where the file states it
      if (moved[l.key] === undefined) return [0, 0];
      var x = Math.abs(l.d[0]) < Math.abs(l.d[1]), k = x ? 0 : 1, s = moved[l.key] - (l.a[k] + l.b[k]) / 2;
      return x ? [s, 0] : [0, s];
    };
    var seg = function(f, p, q, end) {
      var sp = shift(p), sq = shift(q), at = function(pt) { return pt[0] * f.d[0] + pt[1] * f.d[1]; };
      var len = Math.min(at(p.b) - at(p.a), at(q.b) - at(q.a)), inset = Math.min(bubbleScale * 0.7, len * 0.35);
      var t = end ? Math.min(at(p.b), at(q.b)) - inset : Math.max(at(p.a), at(q.a)) + inset;
      var on = function(l, s) { var k = t - at(l.a); return APP.ifc2three(l.a[0] + l.d[0] * k + s[0], l.a[1] + l.d[1] * k + s[1], env.zMin); };
      var a = on(p, sp), b = on(q, sq), tick = APP.ifc2threeDir(f.d[0], f.d[1], 0);
      var dist = Math.abs((q.a[0] + sq[0] - p.a[0] - sp[0]) * f.n[0] + (q.a[1] + sq[1] - p.a[1] - sp[1]) * f.n[1]);
      var before = gridGroup.children.length;
      addDimSegment(APP, new THREE.Vector3(a.x, groundY, a.z), new THREE.Vector3(b.x, groundY, b.z), new THREE.Vector3(tick.x, tick.y, tick.z), (dist * 1000).toFixed(0), gridGroup, bubbleScale);
      for (var i = before; i < gridGroup.children.length; i++) { gridGroup.children[i].userData.dimFrom = p.key; gridGroup.children[i].userData.dimTo = q.key; }
      n++;
    };
    grids.chains.forEach(function(f) {
      f.pairs.forEach(function(p) { seg(f, p.from, p.to, true); });
      if (f.lines.length > 2) seg(f, f.lines[0], f.lines[f.lines.length - 1], false);
    });
    log('§DIM_CHAIN built source=stated families=' + grids.chains.length + ' figures=' + n);
  }

  /** Remove all dimension chain objects from a group */
  function remove(gridGroup) {
    if (!gridGroup) return;
    var toRemove = [];
    gridGroup.traverse(function(obj) {
      if (obj.userData.isDimChain) toRemove.push(obj);
    });
    for (var i = 0; i < toRemove.length; i++) {
      if (toRemove[i].geometry) toRemove[i].geometry.dispose();
      if (toRemove[i].material) {
        if (toRemove[i].material.map) toRemove[i].material.map.dispose();
        toRemove[i].material.dispose();
      }
      gridGroup.remove(toRemove[i]);
    }
  }

  /** Size the figures and hide one only when its text would lie over something already shown.
   *  @param {number} clampedScale the bubble size at this zoom, world units
   *  @param {function(Object, number, number):boolean} place the overlay's density rule: takes a sprite and the width and height its text really fills (world units), true = room for it */
  function clampScales(gridGroup, clampedScale, place) {
    if (!gridGroup) return;
    gridGroup.traverse(function(obj) {
      if (!obj.isSprite || !obj.userData.isDimChain) return;
      obj.scale.set(clampedScale * 2.0, clampedScale * 0.5, 1);
      if (obj.userData.offPlan) { obj.visible = false; return; }
      obj.visible = place(obj, clampedScale * 2.0 * (obj.userData.textFrac || 1), clampedScale * 0.3);
    });
  }

  return {
    build:       build,
    remove:      remove,
    clampScales: clampScales
  };
})();

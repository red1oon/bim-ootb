/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
/**
 * grid_contours.js — 2D Line Renderer (Single Responsibility: engine output → Three.js lines)
 *
 * Does NOT call engines. Receives pre-computed geometry and GridConfig styles,
 * produces Three.js line objects in a managed THREE.Group.
 *
 * API:
 *   GridContours.renderContours(APP, contourData, viewMode, cutZ)  → THREE.Group
 *   GridContours.renderEdges(APP, edgeData, viewMode, env)         → THREE.Group
 *   GridContours.renderLevelMarkers(APP, storeys, viewMode, env)   → THREE.Group
 *   GridContours.addDoorArcs(APP, doorArcs, viewMode, cutZ)
 *   GridContours.renderMarks(APP, els, cutZ)                          type marks of the structural elements a plan shows (SPEC M2D-ROSETTA F5)
 *   GridContours.renderOutline(APP, res, cutZ)                        what lies below the cut: seen, hidden, level figures (SPEC M2D-ROSETTA part 2)
 *   GridContours.clear(APP)
 *   GridContours.activeGroup()
 *
 * Log tags: §CONTOUR_RENDER, §EDGE_RENDER, §LEVEL_MARKER, §PLAN_MARKS, §CONTOUR_CLEAR
 */
var GridContours = (function() {
  'use strict';

  var _group = null;       // THREE.Group holding all contour/edge lines

  function log(msg) { console.log('[GridContours] ' + msg); }

  /** Ensure the contour group exists and is in the scene */
  function ensureGroup(APP) {
    if (!_group) {
      _group = new THREE.Group();
      _group.name = 'contourOverlay';
      _group.renderOrder = 1100;
    }
    if (!_group.parent) {
      APP.scene.add(_group);
    }
    return _group;
  }

  /** Dispose a Three.js object's geometry and material */
  function disposeObj(obj) {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (obj.material.map) obj.material.map.dispose();
      obj.material.dispose();
    }
  }

  // ── Section Contour Renderer ──────────────────────────────────────

  /**
   * Render section cut contours as Three.js Lines.
   * @param {Object} APP — viewer app
   * @param {Array} contourData — from SectionCut.sectionCut(): [{ifcClass, contours: [{points}]}]
   * @param {string} viewMode — the row's view_id (a label for the log; the drawing rules are GridConfig's 'plan')
   * @param {number} cutZ — IFC Z of section cut
   * @returns {THREE.Group}
   */
  // Minimum wall outline width in metres — ensures walls remain visible on large buildings.
  // Computed from camera frustum: at least MIN_WALL_SCREEN_PX pixels wide.
  var MIN_WALL_SCREEN_PX = 3;

  /** Build a ribbon mesh along a polyline path — flat quad strip, width in metres.
   *  Used for structural outlines that must remain visible at any zoom. */
  function buildRibbon(threePoints, halfW, yPos, color) {
    if (threePoints.length < 2) return null;
    var positions = [];
    for (var i = 0; i < threePoints.length; i++) {
      // Compute perpendicular in XZ plane
      var dx, dz;
      if (i < threePoints.length - 1) {
        dx = threePoints[i + 1].x - threePoints[i].x;
        dz = threePoints[i + 1].z - threePoints[i].z;
      } else {
        dx = threePoints[i].x - threePoints[i - 1].x;
        dz = threePoints[i].z - threePoints[i - 1].z;
      }
      var len = Math.sqrt(dx * dx + dz * dz) || 1;
      var nx = -dz / len * halfW;
      var nz = dx / len * halfW;
      // Two vertices per point — left and right of centerline
      positions.push(threePoints[i].x + nx, yPos, threePoints[i].z + nz);
      positions.push(threePoints[i].x - nx, yPos, threePoints[i].z - nz);
    }
    // Build triangle strip as indexed triangles
    var indices = [];
    for (var j = 0; j < threePoints.length - 1; j++) {
      var a = j * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
    geo.setIndex(indices);
    var mat = new THREE.MeshBasicMaterial({
      color: color, side: THREE.DoubleSide, depthTest: false
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 1101; // above fill (1099) and line (1100)
    return mesh;
  }

  function renderContours(APP, contourData, viewMode, cutZ) {
    var group = ensureGroup(APP);
    var lineCount = 0;
    var isDark = !APP.lightTheme;

    // Structural classes: filled polygons at true geometry — no artificial thickening.
    // White fill on dark bg → reverses to black on white (sunglasses toggle).
    var FILL_CLASSES = { 'IfcWall': 1, 'IfcWallStandardCase': 1, 'IfcColumn': 1, 'IfcBeam': 1, 'IfcMember': 1 };
    var fillColor   = isDark ? '#ffffff' : '#000000';
    var strokeColor = isDark ? '#ffffff' : '#000000';
    var otherStroke = isDark ? '#aaaaaa' : '#666666';

    for (var i = 0; i < contourData.length; i++) {
      var el = contourData[i];
      var style = GridConfig.styleFor('plan', el.ifcClass);
      var contours = el.contours || [];
      var doFill = !!FILL_CLASSES[el.ifcClass];

      for (var c = 0; c < contours.length; c++) {
        var pts = contours[c].points || contours[c];
        if (!pts || pts.length < 2) continue;

        var threePoints = [];
        for (var p = 0; p < pts.length; p++) {
          var t = APP.ifc2three(pts[p][0], pts[p][1], cutZ);
          threePoints.push(new THREE.Vector3(t.x, t.y, t.z));
        }

        // Filled polygon for structural elements — true geometry, no ribbon
        if (doFill && threePoints.length >= 3) {
          var shape = new THREE.Shape();
          shape.moveTo(threePoints[0].x, -threePoints[0].z);   // -z: the turn below sends the shape's y to -z (F3: without it the fill lay mirrored north to south)
          for (var sp = 1; sp < threePoints.length; sp++) {
            shape.lineTo(threePoints[sp].x, -threePoints[sp].z);
          }
          shape.closePath();
          var shapeGeom = new THREE.ShapeGeometry(shape);
          shapeGeom.rotateX(-Math.PI / 2);
          var fillMat = new THREE.MeshBasicMaterial({
            color: fillColor, side: THREE.DoubleSide, depthTest: false
          });
          var fillMesh = new THREE.Mesh(shapeGeom, fillMat);
          fillMesh.position.y = threePoints[0].y;
          fillMesh.renderOrder = 1099;
          fillMesh.userData = { isContour: true, guid: el.guid, ifcClass: el.ifcClass };
          group.add(fillMesh);
        }

        // Outline stroke — white on dark, black on light. No invented colors.
        var lineColor = FILL_CLASSES[el.ifcClass] ? strokeColor : otherStroke;
        var geom = new THREE.BufferGeometry().setFromPoints(threePoints);
        var mat = new THREE.LineBasicMaterial({ color: lineColor, linewidth: style.weight || 1 });
        var line = new THREE.Line(geom, mat);
        line.renderOrder = 1100;
        line.userData = { isContour: true, guid: el.guid, ifcClass: el.ifcClass };
        group.add(line);
        lineCount++;
      }
    }

    APP.markDirty();
    log('§CONTOUR_RENDER mode=' + viewMode + ' elements=' + contourData.length + ' lines=' + lineCount);
    return group;
  }

  // ── Elevation Edge Renderer ───────────────────────────────────────

  /** Map elevation (h,v) back to IFC coords for a given face */
  function elevHVtoIFC(h, v, face, env) {
    var cy = (env.yMin + env.yMax) / 2;
    var cx = (env.xMin + env.xMax) / 2;
    switch (face) {
      case 'front': return { ix: h,  iy: cy, iz: v };
      case 'rear':  return { ix: -h, iy: cy, iz: v };
      case 'left':  return { ix: cx, iy: h,  iz: v };
      case 'right': return { ix: cx, iy: -h, iz: v };
      default:      return { ix: h,  iy: cy, iz: v };
    }
  }

  /**
   * Render elevation edges as Three.js LineSegments.
   * @param {Object} APP
   * @param {Array} edgeData — from Elevation.generateElevation(): [{ifcClass, edges: [[h0,v0,h1,v1]], depth}]
   * @param {string} viewMode — the face the row looks at (ModelViews.faceOf): 'front','rear','left','right'; the drawing rules are GridConfig's 'elevation'
   * @param {Object} env — building envelope {xMin,xMax,yMin,yMax,zMin,zMax}
   * @returns {THREE.Group}
   */
  function renderEdges(APP, edgeData, viewMode, env) {
    var group = ensureGroup(APP);
    var segCount = 0;

    // Sort by depth (back to front) for proper overdraw
    edgeData.sort(function(a, b) { return b.depth - a.depth; });

    for (var i = 0; i < edgeData.length; i++) {
      var el = edgeData[i];
      var style = GridConfig.styleFor('elevation', el.ifcClass);
      var edges = el.edges || [];
      if (edges.length === 0) continue;

      // Batch all edges of same element into one LineSegments
      var positions = [];
      for (var e = 0; e < edges.length; e++) {
        var edge = edges[e];
        var ifc0 = elevHVtoIFC(edge[0], edge[1], viewMode, env);
        var ifc1 = elevHVtoIFC(edge[2], edge[3], viewMode, env);
        var t0 = APP.ifc2three(ifc0.ix, ifc0.iy, ifc0.iz);
        var t1 = APP.ifc2three(ifc1.ix, ifc1.iy, ifc1.iz);
        positions.push(t0.x, t0.y, t0.z, t1.x, t1.y, t1.z);
      }

      var geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      var mat = new THREE.LineBasicMaterial({ color: style.color, linewidth: style.weight || 1 });
      var segs = new THREE.LineSegments(geom, mat);
      segs.renderOrder = 1100;
      segs.userData = { isContour: true, guid: el.guid, ifcClass: el.ifcClass };
      group.add(segs);
      segCount += edges.length;
    }

    // 3D meshes stay visible — elevation edges overlay on top.
    // User can toggle mesh visibility independently if desired.

    APP.markDirty();
    log('§EDGE_RENDER mode=' + viewMode + ' elements=' + edgeData.length + ' segments=' + segCount);
    return group;
  }

  // ── Level Markers ─────────────────────────────────────────────────

  /**
   * Render horizontal level markers on elevation views.
   * @param {Object} APP
   * @param {Array} storeys — from SectionCut.detectStoreys(): [{name, floorZ}]
   * @param {string} viewMode — the face, as renderEdges
   * @param {Object} env — building envelope
   * @returns {THREE.Group}
   */
  function renderLevelMarkers(APP, storeys, viewMode, env) {
    var markerCfg = GridConfig.levelMarkersFor('elevation');
    if (!markerCfg || !markerCfg.enabled) return null;

    var group = ensureGroup(APP);
    var style = markerCfg.style || { color: '#666666', weight: 0.5 };
    var dash = style.dash || [0.3, 0.15];

    // Building width in the elevation's horizontal axis
    var hMin, hMax;
    if (viewMode === 'front' || viewMode === 'rear') {
      hMin = env.xMin; hMax = env.xMax;
    } else {
      hMin = env.yMin; hMax = env.yMax;
    }
    var margin = (hMax - hMin) * 0.15, cache = Object.create(null);

    for (var i = 0; i < storeys.length; i++) {
      var storey = storeys[i];
      var z = storey.floorZ;

      // Two endpoints of the level line
      var ifc0 = elevHVtoIFC(hMin - margin, z, viewMode, env);
      var ifc1 = elevHVtoIFC(hMax + margin, z, viewMode, env);
      var t0 = APP.ifc2three(ifc0.ix, ifc0.iy, ifc0.iz);
      var t1 = APP.ifc2three(ifc1.ix, ifc1.iy, ifc1.iz);
      var p0 = new THREE.Vector3(t0.x, t0.y, t0.z);
      var p1 = new THREE.Vector3(t1.x, t1.y, t1.z);

      var geom = new THREE.BufferGeometry().setFromPoints([p0, p1]);
      var mat = new THREE.LineDashedMaterial({
        color: style.color,
        linewidth: style.weight || 0.5,
        dashSize: dash[0],
        gapSize: dash[1]
      });
      var line = new THREE.Line(geom, mat);
      line.computeLineDistances();
      line.renderOrder = 1050;
      line.userData = { isContour: true, isLevelMarker: true, storey: storey.name };
      group.add(line);

      // Its name and height at the end of the line, as an elevation sheet gives them (SPEC M2D-ROSETTA part 2 G8)
      var text = (storey.name == null ? '' : storey.name + '  ') + heightText(z), mk = markMaterial(text, !APP.lightTheme, cache), lab = new THREE.Sprite(mk.mat);
      lab.position.copy(p1); lab.renderOrder = 1112;
      lab.userData = { isContour: true, isMark: true, isLevelName: true, markText: text, markRatio: mk.ratio, storey: storey.name };
      group.add(lab);

      log('§LEVEL_MARKER storey=' + storey.name + ' z=' + z.toFixed(2));
    }

    APP.markDirty();
    return group;
  }

  // ── Door Arcs ─────────────────────────────────────────────────────

  /**
   * Add door arcs to the contour group.
   * @param {Object} APP
   * @param {Array} arcs — from DoorArcs.generateArcs()
   * @param {string} viewMode — the row's view_id (log label)
   * @param {number} cutZ
   */
  function addDoorArcs(APP, arcs, viewMode, cutZ) {
    if (!arcs || arcs.length === 0) return;
    var group = ensureGroup(APP);
    var style = GridConfig.styleFor('plan', 'IfcDoor');

    for (var i = 0; i < arcs.length; i++) {
      var arcLine = DoorArcs.createArcLine(arcs[i], APP.ifc2three, cutZ, style);
      arcLine.userData.isContour = true;
      group.add(arcLine);
    }

    APP.markDirty();
    log('§CONTOUR_RENDER door_arcs=' + arcs.length);
  }

  // ── Furniture Footprints (2D Pick Identity) ────────────────────────

  /**
   * Render furniture elements as 2D top-down bbox footprints.
   * Each rectangle carries userData.guid + userData.ifcClass for picking.
   * @param {Object} APP
   * @param {Array} furnitureData — [{guid, ifcClass, elementName, cx, cy, bx, by}] in IFC coords
   * @param {number} cutZ — IFC Z of section cut (for Y position in Three.js)
   */
  function renderFurniture(APP, furnitureData, cutZ) {
    if (!furnitureData || furnitureData.length === 0) return;
    var group = ensureGroup(APP);
    var isDark = !APP.lightTheme;
    var fillColor = isDark ? '#888888' : '#999999';
    var strokeColor = isDark ? '#aaaaaa' : '#666666';

    for (var i = 0; i < furnitureData.length; i++) {
      var el = furnitureData[i];
      var hw = (el.bx || 0.3) / 2;  // half-width in IFC X
      var hd = (el.by || 0.3) / 2;  // half-depth in IFC Y

      // Four corners of bbox footprint in IFC coords
      var corners = [
        [el.cx - hw, el.cy - hd],
        [el.cx + hw, el.cy - hd],
        [el.cx + hw, el.cy + hd],
        [el.cx - hw, el.cy + hd]
      ];

      // Convert to Three.js
      var threeCorners = corners.map(function(c) {
        var t = APP.ifc2three(c[0], c[1], cutZ);
        return new THREE.Vector3(t.x, t.y, t.z);
      });

      // Filled rectangle (subtle fill)
      var shape = new THREE.Shape();
      shape.moveTo(threeCorners[0].x, -threeCorners[0].z);
      for (var s = 1; s < threeCorners.length; s++) {
        shape.lineTo(threeCorners[s].x, -threeCorners[s].z);
      }
      shape.closePath();
      var shapeGeom = new THREE.ShapeGeometry(shape);
      shapeGeom.rotateX(-Math.PI / 2);
      var fillMat = new THREE.MeshBasicMaterial({
        color: fillColor, side: THREE.DoubleSide, depthTest: false,
        transparent: true, opacity: 0.4
      });
      var fillMesh = new THREE.Mesh(shapeGeom, fillMat);
      fillMesh.position.y = threeCorners[0].y;
      fillMesh.renderOrder = 1095;
      fillMesh.userData = { isContour: true, isFurniture: true, guid: el.guid, ifcClass: el.ifcClass, elementName: el.elementName };
      group.add(fillMesh);

      // Outline stroke
      threeCorners.push(threeCorners[0].clone()); // close the loop
      var geom = new THREE.BufferGeometry().setFromPoints(threeCorners);
      var mat = new THREE.LineBasicMaterial({ color: strokeColor, linewidth: 1 });
      var line = new THREE.Line(geom, mat);
      line.renderOrder = 1096;
      line.userData = { isContour: true, isFurniture: true, guid: el.guid, ifcClass: el.ifcClass, elementName: el.elementName };
      group.add(line);
    }

    APP.markDirty();
    log('§FURNITURE_RENDER count=' + furnitureData.length);
  }

  // ── What lies below the cut: outlines, level figures (SPEC M2D-ROSETTA part 2) ──

  function heightText(z) { return (Math.round(z * 1000) < 0 ? '-' : '+') + Math.abs(z).toFixed(3) + ' m'; }

  /**
   * One line object per style: seen = thin and solid, hidden = dashed (the overlay keeps the strokes 6 and 2.8 pixels at any zoom, an author's 1.5 and 0.7 mm on paper).
   * The shaded model steps back behind a veil in the background's colour. Dropped with the group when the view is left (clear).
   * @param {{seen:Float32Array, hidden:Float32Array, levels:Object[]}} res PlanOutline's result
   */
  function renderOutline(APP, res, cutZ) {
    var group = ensureGroup(APP), isDark = !APP.lightTheme, o = APP.ifc2three(0, 0, cutZ), cache = Object.create(null);
    var toPos = function(a) { var p = new Float32Array(a.length / 2 * 3); for (var i = 0, j = 0; i < a.length; i += 2) { p[j++] = o.x + a[i]; p[j++] = o.y; p[j++] = o.z - a[i + 1]; } return p; };
    var veil = new THREE.Mesh(new THREE.PlaneGeometry(1e4, 1e4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthTest: false, depthWrite: false }));
    veil.rotation.x = -Math.PI / 2; veil.position.set(0, o.y, 0); veil.renderOrder = 990; veil.raycast = function() {}; veil.userData = { isContour: true, isVeil: true };
    // The paper: the colour the page's background shows. The scene keeps that colour as the screen shows it; a material's colour is taken as light and converted on the way out, so it is turned back first
    veil.material.color.copy(APP.scene.background && APP.scene.background.isColor ? APP.scene.background : new THREE.Color(isDark ? 0x1a1a2e : 0xffffff));
    if (!THREE.ColorManagement.enabled) veil.material.color.convertSRGBToLinear();
    group.add(veil);
    [['seen', res.seen], ['hidden', res.hidden]].forEach(function(s) {
      if (!s[1].length) return;
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(toPos(s[1]), 3));
      var c = { color: isDark ? 0xc8d0d8 : 0x333333 }, m = s[0] === 'hidden' ? new THREE.LineDashedMaterial(c) : new THREE.LineBasicMaterial(c), l = new THREE.LineSegments(g, m);
      m.depthTest = false;
      if (s[0] === 'hidden') {   // the stroke pattern runs along the line's own direction, so short pieces of one curve do not all start a new stroke
        var a = s[1], d = new Float32Array(a.length / 2);
        for (var i = 0, j = 0; i < a.length; i += 4) { var L = Math.hypot(a[i + 2] - a[i], a[i + 3] - a[i + 1]) || 1, t = (a[i] * (a[i + 2] - a[i]) + a[i + 1] * (a[i + 3] - a[i + 1])) / L; d[j++] = t + 1e4; d[j++] = t + L + 1e4; }
        g.setAttribute('lineDistance', new THREE.BufferAttribute(d, 1));
      }
      l.renderOrder = 1090; l.raycast = function() {}; l.userData = { isContour: true, isOutline: s[0] };
      group.add(l);
    });
    res.levels.forEach(function(v) {
      var text = '\u25be ' + heightText(v.z), m = markMaterial(text, isDark, cache), sprite = new THREE.Sprite(m.mat), p = APP.ifc2three(v.x, v.y, cutZ);
      sprite.position.set(p.x, p.y, p.z); sprite.renderOrder = 1112;
      sprite.userData = { isContour: true, isMark: true, isLevelFigure: true, markText: text, markRatio: m.ratio, guid: v.guid, ifcClass: v.cls };
      group.add(sprite);
    });
    APP.markDirty();
    return (res.seen.length + res.hidden.length) / 2 + 4;
  }

  // ── Marks: which column, beam, slab or footing this is ─────────────

  // One picture per distinct text, shared by every mark that says it (a roof may hold thousands of members of a few dozen types).
  var MARK_CLASSES = ['IfcColumn', 'IfcColumnStandardCase', 'IfcBeam', 'IfcBeamStandardCase', 'IfcMember', 'IfcMemberStandardCase', 'IfcSlab', 'IfcSlabStandardCase', 'IfcFooting'];

  /** The type part of an element's own name, when the name has the authoring tool's shape "family:type:id"; null for a name of another shape (nothing is made up). */
  function typeOfName(name) {
    var m = /^.+?:(.+):\d+$/.exec(String(name || ''));
    return m ? m[1].trim() : null;
  }

  function markMaterial(text, isDark, cache) {
    if (cache[text]) return cache[text];
    var canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    ctx.font = '26px sans-serif';
    canvas.width = Math.max(16, Math.ceil(ctx.measureText(text).width) + 8); canvas.height = 32;
    ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';   // sizing the canvas clears its state
    ctx.lineWidth = 5; ctx.strokeStyle = isDark ? '#000000' : '#ffffff'; ctx.strokeText(text, canvas.width / 2, 17);
    ctx.fillStyle = isDark ? '#ffd54f' : '#1a237e'; ctx.fillText(text, canvas.width / 2, 17);
    var mat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false, transparent: true });
    return (cache[text] = { mat: mat, ratio: canvas.width / canvas.height });
  }

  /**
   * Marks for the structural elements a plan shows: those the cut passes through, and those of its own storey below the cut.
   * They are drawn at every place; the overlay's one density rule (clampBubbleScales) sizes them and hides those whose text would overlap one already shown.
   * @param {{guid:string, ifcClass:string, elementName:string, x:number, y:number}[]} els the elements the plan shows (classes: GridContours.MARK_CLASSES)
   * @param {number} cutZ
   */
  function renderMarks(APP, els, cutZ) {
    var group = ensureGroup(APP), cache = Object.create(null), n = 0, unnamed = 0;
    els.forEach(function(el) {
      var text = typeOfName(el.elementName);
      if (!text) { unnamed++; return; }
      var m = markMaterial(text, !APP.lightTheme, cache), sprite = new THREE.Sprite(m.mat), p = APP.ifc2three(el.x, el.y, cutZ);
      sprite.position.set(p.x, p.y, p.z);
      sprite.renderOrder = 1110;
      sprite.userData = { isContour: true, isMark: true, markText: text, markRatio: m.ratio, guid: el.guid, ifcClass: el.ifcClass };
      group.add(sprite);
      n++;
    });
    log('§PLAN_MARKS marks=' + n + ' texts=' + Object.keys(cache).length + ' no_type_in_name=' + unnamed);
    return n;
  }

  // ── Cleanup ───────────────────────────────────────────────────────

  function clear(APP) {
    if (_group) {
      _group.traverse(function(obj) {
        if (obj !== _group) disposeObj(obj);
      });
      if (_group.parent) _group.parent.remove(_group);
      _group = null;
    }
    if (APP.markDirty) APP.markDirty();
    log('§CONTOUR_CLEAR done');
  }

  // ── Public API ────────────────────────────────────────────────────

  return {
    renderContours:     renderContours,
    renderEdges:        renderEdges,
    renderLevelMarkers: renderLevelMarkers,
    addDoorArcs:        addDoorArcs,
    renderFurniture:    renderFurniture,
    renderMarks:        renderMarks,
    renderOutline:      renderOutline,
    MARK_CLASSES:       MARK_CLASSES,
    clear:              clear,
    activeGroup:        function() { return _group; }
  };
})();

/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
/**
 * grid_overlay.js — 3D Grid Overlay Mode (2D_022 spec)
 *
 * Implementing BBC.md §2D_022 — Witness: W-GRID-OVERLAY
 *
 * Shows architectural grid lines as Three.js scene objects overlaid on the 3D model.
 * Reuses GridDims.detectGrids() from grid_dims.js for column-based detection.
 * Self-contained: if this file fails to load or throws, the viewer is unaffected.
 *
 * API: setupGridOverlay(APP) — attaches APP.toggleGridOverlay
 *
 * Log tags:
 *   §GRID_MODE      — mode enter/exit
 *   §GRID_DETECT    — detection results
 *   §GRID_BBOX      — building envelope from DB
 *   §GRID_LINE      — each grid line created
 *   §GRID_ZOOM      — zoom-to-grid action
 *   §GRID_SHOWN     — bubbles, figures and marks shown / hidden by the density rule when a view is entered
 *   §PLAN_CAPTION   — the caption of the view in place
 *   §PLAN_OUTLINE_DRAWN — the outlines of what lies below a plan's cut are in the scene (vertices added)
 *   §GRID_INIT      — setup/failure
 */
function setupGridOverlay(APP) {
  'use strict';
  var A = APP;

  // ── State ─────────────────────────────────────────────────────────
  var gridGroup = null;        // THREE.Group holding all grid lines + bubbles
  var gridPanel = null;        // DOM panel element
  var gridData = null;         // { xLines, yLines } from GridDims
  var dimsData = null;         // dimensions from GridDims.generateDimensions
  var active = false;
  var selectedLabel = null;    // currently highlighted grid label
  var lineMeshes = {};         // label -> { line, v0, v1 }
  var bubbleScale = 1.0;       // computed from building size
  var outlineRun = 0;          // the outline job in hand; a new view or leaving 2D drops the one before
  var shownCount = null;       // what the density rule last showed and hid
  var envCache = null;         // cached building envelope
  var zoomAnim = null;         // current zoom animation ID (for cancellation)
  var savedSections = [];      // rows from saved_sections table
  var currentPanelGrids = null; // last grids passed to buildPanel (ground or scissors)
  var viewStoreys = [];         // the storey list the listed plans were computed from (loadViewRows)
  var floorsAskedDb = null;     // the opened model the room routine was last asked for floors (askFloorsFromRooms: once per model)

  // View state is managed by GridViews (grid_views.js)

  // ── Constants ─────────────────────────────────────────────────────
  var COLOR_HIGHLIGHT = 0xff6600;     // bright orange on selection
  var LINE_OVERSHOOT_RATIO = 0.15;   // extend 15% of building dim past envelope
  var LINE_OVERSHOOT_MIN = 2.0;      // at least 2m overshoot
  var PANEL_ID = 'grid-overlay-panel';
  var BUBBLE_MAX_SCREEN_FRAC = 0.035; // max 3.5% of smaller screen dimension

  // ── The view rows (bim-compiler prompts/MODELLER_MASTER.md §MODELLER-2D, SPEC M2D-LOCK-ROW) ──
  // The panel lists rows of model_views (common/model_views.js); a view's camera, cut and drawing rules are read from its row.
  var viewRows = [];           // the rows the panel lists

  function rowById(id) {
    for (var i = 0; i < viewRows.length; i++) if (viewRows[i].view_id === id) return viewRows[i];
    return null;
  }

  /** The Viewer's save of the rows every model gets: this source's rows are replaced, the others stay. Through the dictionary save,
   *  each column named beside its value, so the writers contract (viewer/questions.json) names this file as a writer of model_views. */
  function saveComputedRows(rows) {
    // The table's shape is common/model_views.js's (its DDL); restated here as the app's own CREATE so the Code Dictionary knows the columns of this file's saves
    // (as viewer/import_db_builder.js restates ifc_grid_axis). W-MODEL-VIEWS V5 fails if the two ever differ.
    A.db.run('CREATE TABLE IF NOT EXISTS model_views (view_id TEXT PRIMARY KEY, name TEXT, kind TEXT, source TEXT, scale REAL, ox REAL, oy REAL, oz REAL, rx REAL, ry REAL, rz REAL, ux REAL, uy REAL, uz REAL, lx REAL, ly REAL, lz REAL, cut_z REAL, depth REAL, crop TEXT, camera TEXT, storey TEXT, source_ref TEXT, source_sha TEXT, read_at TEXT, confidence TEXT)');
    DictSave.remove(A.db, 'model_views', { source: 'computed' });
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      DictSave.insert(A.db, 'model_views', { view_id: r.view_id, name: r.name, kind: r.kind, source: r.source, scale: r.scale, ox: r.ox, oy: r.oy, oz: r.oz, rx: r.rx, ry: r.ry, rz: r.rz, ux: r.ux, uy: r.uy, uz: r.uz, lx: r.lx, ly: r.ly, lz: r.lz, cut_z: r.cut_z, depth: r.depth, crop: r.crop, camera: r.camera, storey: r.storey, source_ref: r.source_ref, source_sha: r.source_sha, read_at: r.read_at, confidence: r.confidence });
    }
    log('§M2D_PANEL saved source=computed rows=' + rows.length);
  }

  /** What the opened file states about itself that a view row needs: its length unit (metres), when the import kept it. */
  function viewOpts() {
    try { var r = A.db.exec("SELECT value FROM project_metadata WHERE key = 'length_unit_m'"); return { unitM: r.length && r[0].values.length ? Number(r[0].values[0][0]) : null }; } catch (e) { return { unitM: null }; }
  }

  /** Write the rows every model gets (source=computed), read the table back, keep what may be listed.
   *  Rows read from a file (source=rvt) are HELD: their frame is not proven against the model. */
  function loadViewRows(env) {
    viewRows = [];
    if (typeof ModelViews === 'undefined' || !A.db) { log('§M2D_PANEL rows=0 listed=0 held=0 — ' + (A.db ? 'model_views.js not loaded' : 'no database') + ': the panel has no view to offer'); return; }
    var storeys = (typeof SectionCut !== 'undefined' && SectionCut.detectStoreys) ? SectionCut.detectStoreys(A.db) : [];
    viewStoreys = storeys;
    var all = [];
    try {
      saveComputedRows(ModelViews.computeRows(env, storeys, viewOpts()));
      all = ModelViews.readRows(A.db);
    } catch (e) { log('§M2D_PANEL table error: ' + e.message + ' — the computed rows are listed from memory'); all = ModelViews.computeRows(env, storeys, viewOpts()); }
    viewRows = all.filter(function(r) { return r.source !== 'rvt' && ModelViews.styleKey(r); });
    var by = {};
    viewRows.forEach(function(r) { var k = ModelViews.styleKey(r); by[k] = (by[k] || 0) + 1; });
    log('§M2D_PANEL rows=' + all.length + ' listed=' + viewRows.length + ' held=' + (all.length - viewRows.length) +
        ' by=' + JSON.stringify(by) + (all.length > viewRows.length ? ' (held: read from a file, frame not proven, or a kind with no drawing rule yet)' : ''));
  }

  /** SPEC M2D-FLOOR-FROM-ROOMS S3 (bim-compiler prompts/MODELLER_MASTER.md §MODELLER-2D) — Witness: W-MODEL-VIEWS V10 / V11.
   *  When no storey of the model has a stated or a compiled floor, every plan cuts from the storey's lowest element, which a stray element drags down.
   *  The Find panel's room routine (A.ensureRooms, the one shared core) writes a floor per storey it walks: ask it once per opened model, then relist the plans. */
  function askFloorsFromRooms() {
    var n = viewStoreys.length, known = viewStoreys.filter(function(s) { return s.floorSource !== 'lowest'; }).length;
    if (!n) { log('§M2D_FLOORS ask=no:the model has no storey'); return; }
    if (known) { log('§M2D_FLOORS ask=no:' + known + ' of ' + n + ' storeys already have a stated or compiled floor'); return; }
    if (floorsAskedDb === A.db) { log('§M2D_FLOORS ask=no:already asked for this model'); return; }
    if (!A.loadNavigate) { log('§M2D_FLOORS ask=no:the Find panel loader is absent'); return; }
    var db = A.db, t0 = Date.now();
    floorsAskedDb = db;
    A.loadNavigate().then(function() { return A.ensureRooms ? A.ensureRooms({}) : { status: 'absent' }; }).then(function(res) {
      res = res || {};
      var head = '§M2D_FLOORS ask=yes status=' + res.status + ' source=' + (res.source || '-');
      if (A.db !== db || !active) { log(head + ' dropped: the model or the mode changed while the rooms were compiled'); return; }
      var st = SectionCut.detectStoreys(A.db), c = st.filter(function(s) { return s.floorSource === 'compiled'; }).length;
      if (c) { loadViewRows(envCache); buildPanel(currentPanelGrids || gridData); }
      log(head + ' compiled=' + c + ' of ' + st.length + ' ms=' + (Date.now() - t0) + ' relisted=' + (c ? 'Y' : 'N') +
          (c ? '' : ' (the routine wrote no storey row that says it is a floor: the plans stay on the lowest element)'));
    }).catch(function(e) { log('§M2D_FLOORS ask=yes error: ' + (e && e.message)); });
  }

  // ── Helpers ───────────────────────────────────────────────────────

  function log(msg) { console.log('[GridOverlay] ' + msg); }
  /** A name read from a model, safe inside markup (a storey's name is the file's text) */
  function escAttr(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /** Theme-aware colors — flips with sunglasses */
  function isLight() { return !!A.lightTheme; }
  function lineColor() { return isLight() ? 0x444444 : 0xcccccc; }
  function bubbleStroke() { return isLight() ? '#333333' : '#666666'; }
  function bubbleText() { return isLight() ? '#222222' : '#444444'; }
  function panelBg() { return isLight() ? 'rgba(255,255,255,0.9)' : 'rgba(20,40,80,0.55)'; }
  function panelBorder() { return isLight() ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.15)'; }
  function panelText() { return isLight() ? '#000000' : '#4fc3f7'; }
  function panelDimText() { return isLight() ? '#000000' : '#4fc3f7'; }
  function panelSubText() { return isLight() ? '#444444' : '#aaaaaa'; }
  function panelTotalText() { return isLight() ? '#333333' : '#888888'; }
  function panelDivider() { return isLight() ? '#999999' : '#333333'; }

  /**
   * Get building envelope from DB in IFC coordinates.
   * Returns { xMin, xMax, yMin, yMax, zMin, zMax } in IFC metres.
   */
  function getBuildingEnvelopeIFC() {
    var fallback = { xMin: -10, xMax: 10, yMin: -10, yMax: 10, zMin: 0, zMax: 6 };
    if (!A.db) return fallback;
    try {
      var r = A.db.exec(
        'SELECT MIN(center_x), MAX(center_x), MIN(center_y), MAX(center_y), MIN(center_z), MAX(center_z) FROM element_transforms'
      );
      if (!r || !r.length || !r[0].values.length || r[0].values[0][0] == null) return fallback;
      var v = r[0].values[0];
      var env = { xMin: v[0], xMax: v[1], yMin: v[2], yMax: v[3], zMin: v[4], zMax: v[5] };
      log('§GRID_BBOX ifc x=[' + env.xMin.toFixed(1) + ',' + env.xMax.toFixed(1) +
          '] y=[' + env.yMin.toFixed(1) + ',' + env.yMax.toFixed(1) +
          '] z=[' + env.zMin.toFixed(1) + ',' + env.zMax.toFixed(1) + ']');
      return env;
    } catch (e) {
      log('§GRID_BBOX query error: ' + e.message);
      return fallback;
    }
  }

  /** Create a circle sprite (billboard) for grid bubble */
  function createBubble(label, position, highlighted) {
    var canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 64;
    var ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fillStyle = highlighted ? '#fff3e0' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = highlighted ? 5 : 3;
    ctx.strokeStyle = highlighted ? '#ff6600' : bubbleStroke();
    ctx.stroke();
    ctx.fillStyle = highlighted ? '#ff6600' : bubbleText();
    ctx.font = 'bold ' + (String(label).length > 3 ? Math.floor(78 / String(label).length) : 26) + 'px sans-serif';   // a long stated label still fits its circle
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 32, 33);

    var texture = new THREE.CanvasTexture(canvas);
    var mat = new THREE.SpriteMaterial({ map: texture, depthTest: false });
    var sprite = new THREE.Sprite(mat);
    sprite.position.copy(position);
    sprite.scale.set(bubbleScale, bubbleScale, 1);
    sprite.renderOrder = 1105;   // over every line of the drawing: a label is not struck through
    sprite.userData.gridLabel = label;
    return sprite;
  }

  /** Density filter + screen-space cap for bubbles and dim labels.
   *  Ceiling: bubbles never exceed BUBBLE_MAX_SCREEN_FRAC of visible width (prevents huge bubbles zoomed out).
   *  Floor: bubbles never shrink below bubbleScale (prevents tiny bubbles zoomed in).
   *  Density filter hides overlapping bubbles; zooming in reveals more. */
  function clampBubbleScales() {
    if (!active || !gridGroup) return;
    var cam = A.camera;
    var visH;
    if (cam.isOrthographicCamera) {
      visH = (cam.top - cam.bottom) / (cam.zoom || 1);
    } else {
      var dist = cam.position.distanceTo(A.controls.target);
      var vFov = cam.fov * Math.PI / 180;
      visH = 2 * dist * Math.tan(vFov / 2);
    }
    // Implementing 2D_027 §11.2 — Witness: W-2D27-BUBBLESCALE
    // Constant screen-space: scale inversely with zoom so bubbles stay same pixel size.
    var s;
    if (cam.isOrthographicCamera) {
      // visH shrinks as zoom increases → s shrinks → constant screen size
      s = visH * 0.03;
      s = Math.max(bubbleScale * 0.2, Math.min(bubbleScale * 4.0, s));
    } else {
      var dist = cam.position.distanceTo(A.controls ? A.controls.target : new THREE.Vector3());
      s = dist * 0.04;
      s = Math.max(bubbleScale * 0.2, Math.min(bubbleScale * 4.0, s));
    }

    // Collect bubble sprites grouped by label for density check
    var bubblesByLabel = {};
    gridGroup.traverse(function(obj) {
      if (obj.isSprite && obj.userData.gridLabel) {
        obj.scale.set(s, s, 1);
        var lbl = obj.userData.gridLabel;
        if (!bubblesByLabel[lbl]) bubblesByLabel[lbl] = [];
        bubblesByLabel[lbl].push(obj);
      }
    });

    // One density rule for bubbles, figures and marks: a thing is hidden only when it would lie over something already shown (SPEC M2D-ROSETTA F2).
    // Everything is measured on the screen; `placed` holds the boxes already taken, in buckets so that thousands of marks stay cheap.
    var pxPerUnit = window.innerHeight / visH, halfW = window.innerWidth / 2, halfH = window.innerHeight / 2;
    var placed = Object.create(null), CELL = 64, proj = new THREE.Vector3();
    var place = function(obj, wUnits, hUnits, dx) {   // dx: pixels the picture stands to the right of its point
      proj.copy(obj.position).project(cam);
      var x = proj.x * halfW + (dx || 0), y = proj.y * halfH, w = wUnits * pxPerUnit / 2, h = hUnits * pxPerUnit / 2, cells = [], cx, cy;
      for (cx = Math.floor((x - w) / CELL); cx <= Math.floor((x + w) / CELL); cx++) for (cy = Math.floor((y - h) / CELL); cy <= Math.floor((y + h) / CELL); cy++) {
        var k = cx + ',' + cy, list = placed[k] || (placed[k] = []);
        for (var i = 0; i < list.length; i++) if (Math.abs(list[i][0] - x) < list[i][2] + w && Math.abs(list[i][1] - y) < list[i][3] + h) return false;
        cells.push(list);
      }
      cells.forEach(function(l) { l.push([x, y, w, h]); });
      return true;
    };
    // On a plan: the axes GridAxes.ofStorey gives its storey; no storey level line (seen end on it is a point); the lines lie over the model, not under its slabs.
    var vRow = GridViews.activeRow(), fromAbove = !!vRow && vRow.kind === 'plan', onPlan = null;
    if (fromAbove && gridData && gridData.stated) { onPlan = Object.create(null); GridAxes.ofStorey(gridData.stated, vRow.storey).forEach(function(l) { onPlan[l.key] = 1; }); }
    // On an elevation the level lines carry the storeys' names and heights (GridContours.renderLevelMarkers): the short codes are not drawn beside them
    var lg = typeof GridContours !== 'undefined' ? GridContours.activeGroup() : null, named = !!vRow && vRow.kind === 'elevation' && !!lg && lg.children.some(function(o) { return o.userData.isLevelName; });
    var hiddenLabels = {};
    for (var lbl in bubblesByLabel) {
      var entry = lineMeshes[lbl];
      if (!entry) continue;
      var off = (named && entry.line.userData.gridAxis === 'Z') || fromAbove && (entry.line.userData.gridAxis === 'Z' || (onPlan && entry.line.userData.stated && !onPlan[lbl]));
      var any = false;
      bubblesByLabel[lbl].forEach(function(sp) { sp.userData.fits = !off && place(sp, s * 0.875, s * 0.875); if (sp.userData.fits) any = true; });   // the circle fills 56 of the picture's 64 pixels
      if (!any) hiddenLabels[lbl] = true;
    }
    gridGroup.traverse(function(o) {
      if (o.userData.dimFrom) { o.userData.offPlan = !!onPlan && !(onPlan[o.userData.dimFrom] && onPlan[o.userData.dimTo]); if (!o.isSprite) o.visible = !o.userData.offPlan; }
      if (o.isLine && o.material) o.material.depthTest = !fromAbove;
      if ((fromAbove || named) && o.userData.gridAxis === 'Z') o.visible = false;   // two storeys may share a short label: every level line goes, not only the one under its key
    });

    // Face-direction check: compute camera direction relative to building centre
    // Back-facing grids → x-ray (opacity 0.15), edge-on → faded (0.4)
    var camDir = new THREE.Vector3();
    cam.getWorldDirection(camDir);
    // Face normals in Three.js coords: front(+Z)=yMax, back(-Z), left(-X)=xMin, right(+X)
    // XY ground grids: normal = up (+Y)
    var dotFront = -camDir.z;  // front face normal is +Z in Three.js
    var dotLeft  = -camDir.x;  // left face normal is -X in Three.js
    var dotUp    = -camDir.y;  // ground plane normal is +Y

    // Apply visibility + face-direction opacity
    for (var lbl2 in bubblesByLabel) {
      var vis = !hiddenLabels[lbl2];
      var spr = bubblesByLabel[lbl2];
      var entry2 = lineMeshes[lbl2];
      var axis2 = entry2 && entry2.line ? entry2.line.userData.gridAxis : '';

      // Compute opacity based on face direction
      var opacity = 1.0;
      if (axis2 === 'Z') {
        // Z grids: check which face they're on (label ends with 'f' or 'l')
        var isFront = lbl2.charAt(lbl2.length - 1) === 'f';
        var dot = isFront ? dotFront : dotLeft;
        if (dot < -0.1) {
          opacity = 0.12; // back-facing → x-ray ghost
        } else if (dot < 0.3) {
          opacity = 0.3;  // edge-on → faded
        }
      } else {
        // XY ground grids: fade when viewed from below
        if (dotUp < -0.1) opacity = 0.12;
        else if (dotUp < 0.2) opacity = 0.4;
      }

      for (var si = 0; si < spr.length; si++) {
        spr[si].visible = vis && spr[si].userData.fits !== false;
        if (vis) {
          spr[si].material.opacity = opacity;   // the picture stays transparent: its corners are clear
        }
      }
      if (entry2 && entry2.line) {
        entry2.line.visible = vis;
        if (vis) {
          entry2.line.material.opacity = opacity;
        }
      }
    }

    // Sync panel: dim hidden grid rows
    syncPanelVisibility(hiddenLabels);

    // Clamp dim chain labels + density filter
    if (typeof DimChains !== 'undefined' && DimChains.clampScales) {
      DimChains.clampScales(gridGroup, s, place);
    }
    // Marks: 11 pixels high at any zoom
    var cg = typeof GridContours !== 'undefined' ? GridContours.activeGroup() : null, mH = 11 / pxPerUnit, mShown = 0, mAll = 0;
    // What the 2D view draws keeps its own colour: the scene's fog and tone mapping grey white ink to the colour of the shaded model (SPEC M2D-ROSETTA F7)
    var ink = function(o) { var m = o.material; if (m && (m.fog || m.toneMapped)) { m.fog = false; m.toneMapped = false; m.transparent = true; m.needsUpdate = true; if (m.map && m.map.isCanvasTexture) { m.map.colorSpace = THREE.SRGBColorSpace; m.map.needsUpdate = true; } } };
    gridGroup.traverse(ink);
    if (cg) cg.traverse(ink);
    if (cg) cg.children.forEach(function(o) {
      if (o.userData.isOutline === 'hidden') { o.material.dashSize = 6 / pxPerUnit; o.material.gapSize = 2.8 / pxPerUnit; }
      if (!o.userData.isMark) return;
      var mW = mH * o.userData.markRatio, right = o.userData.isLevelName ? 8 : null;   // a level's name begins where its line ends
      o.scale.set(mW, mH, 1);
      if (right != null) o.center.set(-right / (mW * pxPerUnit), 0.5);
      o.visible = place(o, mW, mH * 0.8, right != null ? right + mW * pxPerUnit / 2 : 0);
      mAll++; if (o.visible) mShown++;
    });
    shownCount = { axes: Object.keys(bubblesByLabel).length, axesHidden: Object.keys(hiddenLabels).length, marks: mAll, marksShown: mShown };
  }

  /** Dim/undim panel rows to match bubble visibility */
  function syncPanelVisibility(hiddenLabels) {
    if (!gridPanel) return;
    var rows = gridPanel.querySelectorAll('.grid-row');
    for (var i = 0; i < rows.length; i++) {
      var lbl = rows[i].getAttribute('data-label');
      var lblEnd = rows[i].getAttribute('data-label-end');
      var hidden = hiddenLabels[lbl] || hiddenLabels[lblEnd];
      rows[i].style.opacity = hidden ? '0.3' : '1';
    }
  }

  // ── Build Grid Scene Objects ──────────────────────────────────────

  function buildGridScene(grids, env) {
    if (gridGroup) {
      A.scene.remove(gridGroup);
      gridGroup.traverse(function(obj) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (obj.material.map) obj.material.map.dispose();
          obj.material.dispose();
        }
      });
    }
    gridGroup = new THREE.Group();
    gridGroup.name = 'gridOverlay';
    gridGroup.renderOrder = 1100;   // one order with the contour group (grid_contours.js), so the plan's veil lies under the grid lines, bubbles and figures
    lineMeshes = {};

    // Building dimensions in IFC coords
    var bldW = env.xMax - env.xMin;  // IFC X width
    var bldD = env.yMax - env.yMin;  // IFC Y depth
    var bldH = env.zMax - env.zMin;  // IFC Z height
    var maxDim = Math.max(bldW, bldD);

    // Overshoot: 15% of building dimension, min 2m
    var overshootX = Math.max(LINE_OVERSHOOT_MIN, bldD * LINE_OVERSHOOT_RATIO);
    var overshootY = Math.max(LINE_OVERSHOOT_MIN, bldW * LINE_OVERSHOOT_RATIO);

    // Bubble size: ~4% of max building dimension
    bubbleScale = Math.max(1.0, maxDim * 0.035);
    log('§GRID_BBOX bldW=' + bldW.toFixed(1) + ' bldD=' + bldD.toFixed(1) +
        ' bldH=' + bldH.toFixed(1) + ' bubbleScale=' + bubbleScale.toFixed(2));

    // Ground floor Y in Three.js (IFC Z=zMin → Three Y)
    var groundY = (env.zMin - A.modelOffset.z) - 0.05;

    // A grid the file states: each axis as it is stated, skew ones included, from its own end to its own end
    var stated = grids.stated || null, movedTo = Object.create(null);
    if (stated) {
      (grids.xLines || []).concat(grids.yLines || []).forEach(function(l) { movedTo[l.label] = l.position; });   // a line the user dragged in an earlier session
      stated.forEach(function(l) {
        var ax = GridAxes.axisOf(l), k = ax === 'X' ? 0 : 1, pos = ax ? (l.a[k] + l.b[k]) / 2 : null, sh = ax ? movedTo[l.key] - pos : 0, dx = ax === 'X' ? sh : 0, dy = ax === 'Y' ? sh : 0;
        var e0 = A.ifc2three(l.a[0] + dx, l.a[1] + dy, env.zMin), e1 = A.ifc2three(l.b[0] + dx, l.b[1] + dy, env.zMin);
        addGridLine(l.key, ax || 'S', ax ? pos + sh : null, new THREE.Vector3(e0.x, groundY, e0.z), new THREE.Vector3(e1.x, groundY, e1.z), l.label);
      });
    }

    // X-axis grids: constant IFC X, run along IFC Y direction
    var xLines = stated ? [] : grids.xLines || [];
    for (var i = 0; i < xLines.length; i++) {
      var xPos = xLines[i].position;
      var p0 = A.ifc2three(xPos, env.yMin - overshootX, env.zMin);
      var p1 = A.ifc2three(xPos, env.yMax + overshootX, env.zMin);
      var v0 = new THREE.Vector3(p0.x, groundY, p0.z);
      var v1 = new THREE.Vector3(p1.x, groundY, p1.z);
      addGridLine(xLines[i].label, 'X', xPos, v0, v1);
    }

    // Y-axis grids: constant IFC Y, run along IFC X direction
    var yLines = stated ? [] : grids.yLines || [];
    for (var j = 0; j < yLines.length; j++) {
      var yPos = yLines[j].position;
      var q0 = A.ifc2three(env.xMin - overshootY, yPos, env.zMin);
      var q1 = A.ifc2three(env.xMax + overshootY, yPos, env.zMin);
      var w0 = new THREE.Vector3(q0.x, groundY, q0.z);
      var w1 = new THREE.Vector3(q1.x, groundY, q1.z);
      addGridLine(yLines[j].label, 'Y', yPos, w0, w1);
    }

    // Z-axis grids: horizontal storey level lines on building faces
    buildZGrids(env, overshootX, overshootY);

    A.scene.add(gridGroup);
    A.markDirty();
    log('§GRID_MODE lines=' + Object.keys(lineMeshes).length + ' added to scene');
  }

  /** Build Z-axis (storey level) grid lines — horizontal lines at each storey elevation.
   *  Front face: runs along X at yMax. Left face: runs along Y at xMin.
   *  Labelled GF, L1, L2... from detectStoreys(). */
  function buildZGrids(env, overshootX, overshootY) {
    if (!A.db || typeof SectionCut === 'undefined' || !SectionCut.detectStoreys) return;
    var storeys = SectionCut.detectStoreys(A.db);
    if (storeys.length < 2) return;

    // Abbreviate storey names: "Ground Floor" → "GF", "1st Floor" → "L1", etc.
    var zLabels = [];
    for (var si = 0; si < storeys.length; si++) {
      var name = storeys[si].name || '';
      var abbr;
      if (/ground|gf/i.test(name)) abbr = 'GF';
      else if (/roof/i.test(name)) abbr = 'RF';
      else if (/basement|bsmt/i.test(name)) abbr = 'B' + (si + 1);
      else {
        // Extract floor number or use index
        var numMatch = name.match(/(\d+)/);
        abbr = 'L' + (numMatch ? numMatch[1] : si);
      }
      // Skip if too few elements (noise)
      if (storeys[si].elementCount < 5) continue;
      zLabels.push({ label: abbr, ifcZ: storeys[si].floorZ, name: name });
    }
    if (zLabels.length < 2) return;

    // Front face: lines run along IFC X at yMax (front of building)
    for (var fi = 0; fi < zLabels.length; fi++) {
      var zl = zLabels[fi];
      var fp0 = A.ifc2three(env.xMin - overshootY, env.yMax, zl.ifcZ);
      var fp1 = A.ifc2three(env.xMax + overshootY, env.yMax, zl.ifcZ);
      var fv0 = new THREE.Vector3(fp0.x, fp0.y, fp0.z);
      var fv1 = new THREE.Vector3(fp1.x, fp1.y, fp1.z);
      var fLabel = zl.label + 'f';
      addGridLine(fLabel, 'Z', zl.ifcZ, fv0, fv1);
    }

    // Left face: lines run along IFC Y at xMin (left side)
    for (var li = 0; li < zLabels.length; li++) {
      var zll = zLabels[li];
      var lp0 = A.ifc2three(env.xMin, env.yMin - overshootX, zll.ifcZ);
      var lp1 = A.ifc2three(env.xMin, env.yMax + overshootX, zll.ifcZ);
      var lv0 = new THREE.Vector3(lp0.x, lp0.y, lp0.z);
      var lv1 = new THREE.Vector3(lp1.x, lp1.y, lp1.z);
      var lLabel = zll.label + 'l';
      addGridLine(lLabel, 'Z', zll.ifcZ, lv0, lv1);
    }

    log('§GRID_Z storeys=' + zLabels.length + ' labels=' + zLabels.map(function(z) { return z.label; }).join(','));
  }

  /** @param {string} label the line's key @param {string} axis 'X' / 'Y' / 'Z', or 'S' for a skew one @param {string} [statedText] the author's own label (two lines may share one) */
  function addGridLine(label, axis, ifcPos, v0, v1, statedText) {
    var geom = new THREE.BufferGeometry().setFromPoints([v0, v1]);
    var mat = new THREE.LineBasicMaterial({ color: lineColor() });
    var line = new THREE.Line(geom, mat);
    line.renderOrder = 999;
    line.userData = { gridLabel: label, gridAxis: axis, gridPos: ifcPos, stated: statedText !== undefined };
    gridGroup.add(line);
    lineMeshes[label] = { line: line, v0: v0.clone(), v1: v1.clone() };

    // Bubbles at both ends
    [v0, v1].forEach(function(v) { var b = createBubble(statedText === undefined ? label : statedText, v, false); b.userData.gridLabel = label; b.userData.gridText = statedText; gridGroup.add(b); });

    log('§GRID_LINE axis=' + axis + ' ifc=' + (ifcPos == null ? 'skew' : ifcPos.toFixed(3)) + ' label=' + label +
        ' three=[(' + v0.x.toFixed(1) + ',' + v0.z.toFixed(1) + ')→(' + v1.x.toFixed(1) + ',' + v1.z.toFixed(1) + ')]');
  }

  // ── View Presets (delegated to GridViews) ───────────────────────────

  var VIEW_BTN_BASE = 'border-radius:4px;padding:3px 8px;font-size:11px;cursor:pointer';
  var VIEW_BTN_STYLE = 'background:#444;color:#ccc;border:1px solid #666;' + VIEW_BTN_BASE;
  var VIEW_BTN_ACTIVE = 'background:#4fc3f7;color:#000;border:1px solid #666;' + VIEW_BTN_BASE;
  // Color-coded button styles — citizen classes
  var VIEW_BTN_DEFAULT = 'background:#2a3a2a;color:#8c8;border:1px solid #4a6a4a;' + VIEW_BTN_BASE;  // light green — built-in views
  var VIEW_BTN_SAVED   = 'background:#3a3a1a;color:#cc8;border:1px solid #6a6a3a;' + VIEW_BTN_BASE;  // light yellow — previously saved
  var VIEW_BTN_LATEST  = 'background:#4a3010;color:#fc6;border:1px solid #8a6a2a;' + VIEW_BTN_BASE;  // orange — saved this session
  var latestSavedId = null; // track the most recently saved section ID this session

  /** G15 (SPEC M2D-ROSETTA part 2): fit the drawing into the part of the window the panel, the top bar and the caption leave free. */
  function frameView() {
    var W = window.innerWidth, H = window.innerHeight, PAD = 16, items = [], row = GridViews.activeRow();
    if (!row || !gridGroup || !A.camera.isOrthographicCamera) return;
    // the largest free rectangle for this drawing: each thing in the way is passed on one of its four sides
    var free = [{ l: 0, t: 0, r: W, b: H }], block = function(el) {
      if (!el || el.style.display === 'none') return;
      var q = el.getBoundingClientRect(); if (!(q.width > 0 && q.height > 0) || q.right <= 0 || q.bottom <= 0 || q.left >= W || q.top >= H) return;
      var next = [];
      free.forEach(function(f) {
        if (q.left >= f.r || q.right <= f.l || q.top >= f.b || q.bottom <= f.t) { next.push(f); return; }
        [{ l: q.right, t: f.t, r: f.r, b: f.b }, { l: f.l, t: f.t, r: q.left, b: f.b }, { l: f.l, t: q.bottom, r: f.r, b: f.b }, { l: f.l, t: f.t, r: f.r, b: q.top }].forEach(function(n) { if (n.r - n.l > 4 * PAD && n.b - n.t > 4 * PAD) next.push(n); });
      });
      if (next.length) free = next;
    };
    ['hud', 'grid-view-caption', PANEL_ID].forEach(function(id) { block(document.getElementById(id)); });
    // what must be seen: points in the scene, each with the pixels that hang round it
    var add = function(p, w, h, right) { items.push({ p: p, w: w || 0, h: h || 0, right: right }); }, pt = function(x, y, z) { var t = A.ifc2three(x, y, z); return new THREE.Vector3(t.x, t.y, t.z); }, bub = H * 0.03 * 0.4375 + 2;
    [envCache.xMin, envCache.xMax].forEach(function(x) { [envCache.yMin, envCache.yMax].forEach(function(y) { [envCache.zMin, envCache.zMax].forEach(function(z) { add(pt(x, y, z)); }); }); });
    var plan = row.kind === 'plan', on = null;
    if (plan && gridData && gridData.stated) { on = Object.create(null); GridAxes.ofStorey(gridData.stated, row.storey).forEach(function(l) { on[l.key] = 1; }); }
    for (var k in lineMeshes) { var e = lineMeshes[k], ud = e.line.userData; if (ud.gridAxis === 'Z' || (plan && on && ud.stated && !on[k])) continue; add(e.v0, bub, bub); add(e.v1, bub, bub); }
    gridGroup.children.forEach(function(o) { if (o.isSprite && o.userData.isDimChain && !o.userData.offPlan) add(o.position, H * 0.03 * (o.userData.textFrac || 1), H * 0.03 * 0.15); });
    var cg = typeof GridContours !== 'undefined' ? GridContours.activeGroup() : null;
    if (cg) cg.children.forEach(function(o) {
      if (o.userData.isLevelName) { add(o.position, 0, 6, 8 + 11 * o.userData.markRatio); return; }
      if (o.isSprite || o.userData.isVeil || !o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); var b = o.geometry.boundingBox;
      add(new THREE.Vector3(b.min.x, b.min.y, b.min.z).add(o.position)); add(new THREE.Vector3(b.max.x, b.max.y, b.max.z).add(o.position)); if (plan) { add(new THREE.Vector3(b.min.x, b.min.y, b.max.z).add(o.position)); add(new THREE.Vector3(b.max.x, b.max.y, b.min.z).add(o.position)); }
    });
    var got = GridViews.frame(A, items, free, PAD);
    clampBubbleScales();
    if (got) log('§PLAN_FRAME view=' + row.view_id + ' items=' + items.length + ' free=' + Math.round(got.free.l) + ',' + Math.round(got.free.t) + ',' + Math.round(got.free.r) + ',' + Math.round(got.free.b) + ' zoom=' + got.zoom.toFixed(3));
  }

  /** The caption of the view in place: its name, its storey's level, the cut, and the base scale when the file's length unit is known (all from its row). */
  function showCaption(row, cutZ) {
    var el = document.getElementById('grid-view-caption');
    if (!row) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'grid-view-caption'; document.body.appendChild(el); }
    el.style.cssText = 'position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:20;pointer-events:none;text-align:center;font:12px sans-serif;padding:4px 12px;border-radius:4px;background:' + panelBg() + ';color:' + panelText();
    var m = function(z) { return (z < 0 ? '\u2212' : '+') + Math.abs(z).toFixed(3) + ' m'; }, st = viewStoreys.filter(function(x) { return row.storey != null && x.name === row.storey; })[0], bits = [];
    if (st && st.floorSource !== 'lowest') bits.push('level ' + m(st.floorZ));
    if (row.kind === 'plan' && cutZ != null) bits.push('cut ' + m(cutZ));
    if (row.scale) bits.push('1:' + Math.round(1 / row.scale));
    el.innerHTML = '<b style="font-size:14px">' + escAttr(row.kind === 'plan' && row.storey != null ? row.name + ' \u2014 Plan' : row.name) + '</b>' + (bits.length ? '<br>' + bits.join(' \u00b7 ') : '');
    log('§PLAN_CAPTION view=' + row.view_id + ' parts=' + (1 + bits.length) + ' level=' + (st ? st.floorSource : '-') + ' scale=' + (row.scale || 'not stated'));
  }

  /** Update active state on all view buttons */
  function updateViewButtons() {
    var av = GridViews.activeView();
    var btns = document.querySelectorAll('.grid-view-btn');
    for (var i = 0; i < btns.length; i++) {
      var v = btns[i].getAttribute('data-view');
      btns[i].style.cssText = (v === av) ? VIEW_BTN_ACTIVE : VIEW_BTN_DEFAULT;
    }
  }

  /** Handle a click on a view's button: lock to its row, draw its contours */
  function onViewBtnClick(e) {
    var id = e.currentTarget.getAttribute('data-view');
    if (!id) return;
    outlineRun++;

    // Clear previous contours + door arcs/window openings/labels
    if (typeof GridContours !== 'undefined') GridContours.clear(A);
    if (typeof DoorArcs !== 'undefined' && DoorArcs.clearSceneObjects) DoorArcs.clearSceneObjects(A);

    if (id === 'unlock') {
      GridViews.unlockView(A);
      showCaption(null);
      clampBubbleScales();
    } else {
      var row = rowById(id);
      if (!row) { log('§M2D_PANEL no row for the button "' + id + '" — nothing done'); return; }
      // A plan with a cut keeps the scissors alive (its slider moves the cut); any other view turns it off.
      var isPlan = ModelViews.styleKey(row) === 'plan';
      if (!isPlan && A.sectionOn && A.toggleSection) {
        log('§GRID_STOREY scissors off — view=' + id);
        A.toggleSection();
      }
      // The scissors' height, while it is on, replaces the row's own cut.
      var cutZ = row.cut_z;
      if (isPlan && A.sectionOn && A.sectionPlane) {
        cutZ = A.sectionPlane.constant + (A.modelOffset ? A.modelOffset.z : 0);
        log('§GRID_STOREY using scissors cutZ=' + cutZ.toFixed(2) + ' for view=' + id);
      }
      GridViews.lockView(A, row, envCache, cutZ);
      renderContoursForView(ModelViews.styleKey(row), ModelViews.faceOf(row), cutZ, id);
      clampBubbleScales();
      showCaption(row, cutZ);
      frameView();
      if (shownCount) log('§GRID_SHOWN view=' + id + ' axes=' + (shownCount.axes - shownCount.axesHidden) + '/' + shownCount.axes + ' marks=' + shownCount.marksShown + '/' + shownCount.marks);
    }
    updateViewButtons();
  }

  /** What lies below the cut of a plan, in slices so the page stays alive: common/plan_outline.js decides seen and hidden, GridContours draws. */
  function startOutline(row, cutZ) {
    if (typeof PlanOutline === 'undefined' || !A.db) return;
    var run = ++outlineRun, geo = A.libDb || A.db, range = ModelViews.planRange(viewStoreys, row.storey), C = PlanOutline.CLASSES;
    var above = ModelViews.storeysAbove(viewStoreys, row.storey), rows = A.dbQuery('SELECT m.guid, m.ifc_class, m.storey, t.center_x, t.center_y, t.center_z, i.geometry_hash FROM elements_meta m JOIN element_transforms t ON m.guid = t.guid JOIN element_instances i ON m.guid = i.guid WHERE m.ifc_class IN (' + C.map(function() { return '?'; }).join(',') + ') ' +
      'AND t.center_z - t.bbox_z / 2.0 < ? AND t.center_z + t.bbox_z / 2.0 > ?', C.concat([cutZ, range.lowZ == null ? -1e9 : range.lowZ - 0.05])).filter(function(r) { return !(above[r[2]] && /^Ifc(Beam|Member)/.test(r[1])); });
    var job = PlanOutline.start({ cutZ: cutZ, lowZ: range.lowZ, storey: row.storey, onGrade: range.onGrade, deep: range.deep, elements: rows.map(function(r) {
      return { guid: r[0], cls: r[1], storey: r[2], cx: r[3], cy: r[4], cz: r[5], geom: function() { return SectionCut.geometryOf(A.db, geo, r[6]); } };
    }) });
    var go = function() {
      if (run !== outlineRun || !active) { log('§PLAN_OUTLINE dropped view=' + row.view_id + ' (the view changed)'); return; }
      if (!job.step(40)) { setTimeout(go, 0); return; }
      var verts = GridContours.renderOutline(A, job.result(), cutZ);
      if (GridViews.framed(A)) frameView(); else clampBubbleScales();   // the reader has not moved the view: fit it again with the outlines in
      log('§PLAN_OUTLINE_DRAWN view=' + row.view_id + ' verts_added=' + verts + ' bytes=' + verts * 12);
    };
    setTimeout(go, 0);
  }

  /** Orchestrate: read contourMode from config, call engine, pass to renderer.
   *  @param {string} key   what the view is (ModelViews.styleKey: 'plan' / 'elevation' / 'roof')
   *  @param {?string} face the side it looks at (ModelViews.faceOf), for an elevation
   *  @param {?number} cutZ the cut height of a plan, IFC Z
   *  @param {string} mode  the view's id, for the log */
  function renderContoursForView(key, face, cutZ, mode) {
    if (typeof GridConfig === 'undefined') return;
    var contourMode = GridConfig.contourModeFor(key);
    if (!contourMode) return; // null = no contours (e.g. roof)
    if ((contourMode === 'section' || contourMode === 'elevation') && A.needGeoDb &&
        !A.needGeoDb('grid_' + contourMode, function() { renderContoursForView(key, face, cutZ, mode); })) return;   // §GEO_DB

    if (contourMode === 'section' && typeof SectionCut !== 'undefined' && typeof GridContours !== 'undefined') {
      // Floor plan: section cut → contours + door arcs
      if (cutZ == null) { log('§GRID_VIEW contours=none view=' + mode + ' — a plan with no cut height'); return; }

      // Implementing 2D_028 §2.3 — Witness: W-2D28
      var rules = window._gridRules || {};
      var results = SectionCut.sectionCut(A.db, A.libDb, cutZ, null, { rules: rules });
      // G14 (SPEC M2D-ROSETTA part 2): a beam or member that hangs down from a storey well above is on its own storey's plan, not on this one
      var cutRow = rowById(mode), above = cutRow ? ModelViews.storeysAbove(viewStoreys, cutRow.storey) : {}, nAll = results.length;
      results = results.filter(function(r) { return !(above[r.storey] && /^Ifc(Beam|Member)/.test(r.ifcClass)); });
      if (results.length < nAll) log('§PLAN_ABOVE view=' + mode + ' beams and members of a storey above left out=' + (nAll - results.length));
      GridContours.renderContours(A, results, mode, cutZ);

      // Door arcs + window openings
      // IFC2x3 uses IfcDoor/IfcWindow/IfcStair; IFC4 adds StandardCase variants.
      // Both forms must be matched so SampleCastle and other IFC4 buildings get arcs.
      if (typeof DoorArcs !== 'undefined') {
        // Diagnostic: log all distinct IFC classes present in this section cut result.
        // If doors=0 on a building that should have them, look here for the actual class names.
        var classMap = {};
        for (var ci = 0; ci < results.length; ci++) { classMap[results[ci].ifcClass] = (classMap[results[ci].ifcClass] || 0) + 1; }
        log('§DOOR_ARC_CLASSES cutZ=' + cutZ.toFixed(2) + ' classes=' + JSON.stringify(classMap));

        var doors   = results.filter(function(r) {
          return r.ifcClass === 'IfcDoor' || r.ifcClass === 'IfcDoorStandardCase';
        });
        var walls   = results.filter(function(r) {
          return r.ifcClass === 'IfcWall' || r.ifcClass === 'IfcWallStandardCase';
        });
        var arcs = DoorArcs.generateArcs(doors, walls);
        GridContours.addDoorArcs(A, arcs, mode, cutZ);

        // Implementing 2D_027 §5.4 — Witness: W-2D27
        // IfcStairFlight = IFC4 sub-element of IfcStair; both must be checked.
        var stairElements  = results.filter(function(r) {
          return r.ifcClass === 'IfcStair' || r.ifcClass === 'IfcStairFlight';
        });
        var windowElements = results.filter(function(r) {
          return r.ifcClass === 'IfcWindow' || r.ifcClass === 'IfcWindowStandardCase';
        });
        // All 2D-only objects (stairs, windows, labels) go into the contour group
        // so GridContours.clear() disposes them on card switch or grid exit.
        var cGroup = GridContours.activeGroup ? GridContours.activeGroup() : null;
        DoorArcs.generateStairSymbol(stairElements, A, cutZ, cGroup);
        DoorArcs.generateWindowOpenings(windowElements, A, cutZ, cGroup);

        // Implementing 2D_029 §1.3 — Witness: W-2D29
        // Opening callout labels for doors and windows
        if (DoorArcs.addOpeningLabel && cGroup) {
          var openings = doors.concat(windowElements);
          for (var oi = 0; oi < openings.length; oi++) {
            var el = openings[oi];
            var b = el.bbox2d;
            if (!b) continue;
            var bw = b[2] - b[0], bd = b[3] - b[1];
            var openW = Math.max(bw, bd);
            var wallAxis = bw >= bd ? 'X' : 'Y';
            var ocx = (b[0] + b[2]) / 2, ocy = (b[1] + b[3]) / 2;
            var elName = el.element_name || el.elementName || '';
            var tag = elName.split(':')[0] || (el.ifcClass || '').replace('Ifc', '').toUpperCase();
            DoorArcs.addOpeningLabel(cGroup, A.ifc2three, ocx, ocy, cutZ, wallAxis, openW, tag, el.guid, rules);
          }
        }

        log('§DOOR_ARC_STOREY mode=' + mode + ' doors=' + doors.length + ' stairs=' + stairElements.length + ' windows=' + windowElements.length);
      }

      // Implementing 2D_031 §Next — Witness: W-2D31-FURNITURE
      // Furniture footprints: query furniture elements within Z-band, render as 2D rectangles
      if (typeof GridContours !== 'undefined' && GridContours.renderFurniture) {
        var furnBand = 1.5; // same band as section cut
        try {
          var furnRows = A.dbQuery(
            "SELECT m.guid, m.ifc_class, m.element_name, t.center_x, t.center_y, t.bbox_x, t.bbox_y " +
            "FROM elements_meta m JOIN element_transforms t ON m.guid = t.guid " +
            "WHERE m.ifc_class IN ('IfcFurniture','IfcFurnishingElement') " +
            "AND t.center_z >= ? AND t.center_z <= ?",
            [cutZ - 0.5, cutZ + furnBand]
          );
          if (furnRows.length > 0) {
            var furnData = furnRows.map(function(r) {
              return { guid: r[0], ifcClass: r[1], elementName: r[2], cx: r[3], cy: r[4], bx: r[5], by: r[6] };
            });
            GridContours.renderFurniture(A, furnData, cutZ);
            log('§FURNITURE_QUERY cutZ=' + cutZ.toFixed(2) + ' found=' + furnRows.length);
          } else {
            log('§FURNITURE_QUERY cutZ=' + cutZ.toFixed(2) + ' found=0');
          }
        } catch (e) {
          log('§FURNITURE_QUERY_ERR ' + e.message);
        }
      }

      // Type marks of the columns, beams, slabs and footings the plan shows: cut by it, or of its own storey and below the cut (SPEC M2D-ROSETTA F5)
      var pRow = rowById(mode), MC = GridContours.MARK_CLASSES;
      if (pRow) {
        var mr = A.dbQuery('SELECT m.guid, m.ifc_class, m.element_name, t.center_x, t.center_y, m.storey FROM elements_meta m JOIN element_transforms t ON m.guid = t.guid WHERE m.ifc_class IN (' + MC.map(function() { return '?'; }).join(',') + ') ' +
          'AND ((t.center_z - t.bbox_z / 2.0 < ? AND t.center_z + t.bbox_z / 2.0 > ?) OR (m.storey = ? AND t.center_z + t.bbox_z / 2.0 <= ?)) ' +
          "AND NOT (m.ifc_class IN ('IfcBeam','IfcBeamStandardCase','IfcMember','IfcMemberStandardCase') AND t.bbox_x * t.bbox_x + t.bbox_y * t.bbox_y < 1.0) " +   // F8: under 1 m on plan (10 mm at 1:100) no tag fits it
          'ORDER BY MAX(t.bbox_x, t.bbox_y) DESC', MC.concat([cutZ, cutZ, pRow.storey, cutZ]));
        GridContours.renderMarks(A, mr.filter(function(r) { return !(above[r[5]] && /^Ifc(Beam|Member)/.test(r[1])); }).map(function(r) { return { guid: r[0], ifcClass: r[1], elementName: r[2], x: r[3], y: r[4] }; }), cutZ);
        clampBubbleScales();
        startOutline(pRow, cutZ);
      }

      log('§GRID_VIEW contours=section mode=' + mode + ' cutZ=' + cutZ.toFixed(2));

    } else if (contourMode === 'elevation' && typeof Elevation !== 'undefined' && typeof GridContours !== 'undefined') {
      // Elevation: projected edges + level markers. viewer/elevation.js draws the four sides of the model's own axes.
      if (face !== 'front' && face !== 'rear' && face !== 'left' && face !== 'right') {
        log('§GRID_VIEW contours=none view=' + mode + ' — its look is not on a side of the model\'s axes (face=' + face + ')');
        return;
      }
      var edgeData = Elevation.generateElevation(A.db, A.libDb, face);
      GridContours.renderEdges(A, edgeData, face, envCache);

      // Level markers
      if (typeof SectionCut !== 'undefined') {
        // every level the file states has its line, also one that holds no element of its own
        var storeys = SectionCut.detectStoreys(A.db), have = Object.create(null);
        storeys.forEach(function(s) { have[s.name] = 1; });
        if (storeys.some(function(s) { return s.floorSource === 'stated'; })) {
          try { var se = A.db.exec('SELECT name, COALESCE(placement_z_m, elevation_attr_m) FROM storey_elevation'); if (se.length) se[0].values.forEach(function(r) { if (r[0] != null && r[1] != null && !have[r[0]]) { have[r[0]] = 1; storeys.push({ name: r[0], floorZ: Number(r[1]), floorSource: 'stated' }); } }); } catch (e) { /* no such table: the storeys of the elements are all there is */ }
          storeys = storeys.filter(function(s) { return s.floorSource === 'stated'; });   // a file that states its levels: no line for a name it gives no level
        }
        GridContours.renderLevelMarkers(A, storeys, face, envCache);
      }
      clampBubbleScales();   // the level names take their size
      log('§GRID_VIEW contours=elevation mode=' + mode + ' face=' + face + ' edges=' + edgeData.length);
    }
  }

  // ── Dimension Chains (delegated to DimChains module) ───────────────

  function buildDimChains(grids, env) {
    if (typeof DimChains !== 'undefined') {
      DimChains.build(A, gridGroup, grids, env, { bubbleScale: bubbleScale });
      clampBubbleScales();   // new figures take their size, their place, their storey and their ink
    }
  }

  function removeDimChains() {
    if (typeof DimChains !== 'undefined') {
      DimChains.remove(gridGroup);
    }
  }

  // ── Saved Sections (D2) ──────────────────────────────────────────

  /** localStorage key scoped to building name */
  function lsKey() { return 'bim_saved_sections_' + (A.activeBuilding || 'default'); }

  /** Ensure saved_sections table exists in current building DB */
  function ensureSavedSectionsTable(db) {
    try {
      db.run(
        'CREATE TABLE IF NOT EXISTS saved_sections (' +
        '  id INTEGER PRIMARY KEY, name TEXT, cut_value REAL,' +
        '  plane_normal TEXT, crop_bbox TEXT, detected_grids TEXT, timestamp TEXT)'
      );
      // P1: Add view_state column (backward-compatible — NULL for legacy cards)
      try { db.run('ALTER TABLE saved_sections ADD COLUMN view_state TEXT'); } catch (e2) { /* already exists */ }
    } catch (e) { log('§SAVE_SECTION table error: ' + e.message); }
  }

  // Implementing 2D_031 §P1 — Witness: W-CARD-VIEW
  /** Capture current view state as JSON for card persistence */
  function captureViewState() {
    var mode = GridViews.activeView() || 'c:roof';   // the row's view_id (cards saved before the rows hold a preset's name)
    var hidden = Object.keys(GridViews.HIDE_IN_FLOOR || {});
    var cam = GridViews.getCameraState(A);
    // Look up storey name from DB using current cut height
    var storey = '';
    if (A.db && A.sectionPlane && typeof SectionCut !== 'undefined' && SectionCut.detectStoreys) {
      var cutZ = A.sectionPlane.constant + (A.modelOffset ? A.modelOffset.z : 0);
      var storeys = SectionCut.detectStoreys(A.db);
      for (var si = 0; si < storeys.length; si++) {
        if (storeys[si].floorZ <= cutZ && cutZ <= storeys[si].floorZ + 10) {
          storey = storeys[si].name;
          break;
        }
      }
    }
    var state = {
      hidden_classes: hidden,
      camera: cam,
      storey: storey,
      mode: mode
    };
    log('§VIEW_CARD capture mode=' + mode + ' hidden=' + hidden.length +
        ' cam=' + (cam ? 'zoom=' + cam.zoom.toFixed(2) : 'null'));
    return state;
  }

  /** Load saved sections. localStorage (per-building) is AUTHORITATIVE; the DB is a cache. */
  function loadSavedSections() {
    savedSections = [];
    if (!A.db) return;
    ensureSavedSectionsTable(A.db);

    // §BLANK_IDLE-sibling fix (CARD-DELETE-DURABLE): localStorage is written synchronously on
    // every save/delete, so it is the authoritative card set. The building DB is only a cache —
    // and with kernel-op IDB persistence (now working, see kernel_ops §KRN_PERSIST_FIX), a card
    // DELETED but not followed by a kernel-op flush still LINGERS in the persisted DB and would
    // resurrect on reload if we trusted the DB first. So: prefer localStorage when present and
    // reconcile the in-memory DB to it (a later kernel flush then persists the correct set).
    // Fall back to the DB only when no localStorage record exists yet (legacy / first run).
    var lsRows = null;
    try {
      var lsData = localStorage.getItem(lsKey());
      if (lsData != null) lsRows = JSON.parse(lsData);   // NOTE: "[]" is a valid AUTHORITATIVE empty
    } catch (e) { log('§SAVE_SECTION ls parse error: ' + e.message); lsRows = null; }

    if (lsRows) {
      savedSections = lsRows;
      try {
        DictSave.clear(A.db, 'saved_sections');
        for (var k = 0; k < lsRows.length; k++) {
          var s = lsRows[k];
          DictSave.replace(A.db, 'saved_sections', {
            id: s.id, name: s.name, cut_value: s.cut_value, plane_normal: s.plane_normal,
            detected_grids: (s.dwells && s.dwells.length) ? JSON.stringify(s.dwells) : null,
            timestamp: s.timestamp || '',
            view_state: s.view_state ? JSON.stringify(s.view_state) : null
          });
        }
      } catch (e) { log('§SAVE_SECTION reconcile error: ' + e.message); }
      log('§SAVE_SECTION loaded=' + savedSections.length + ' src=localStorage');
      return;
    }

    // No localStorage record yet → read from the DB (legacy DBs / first entry before any save)
    try {
      var r = A.db.exec('SELECT id, name, cut_value, plane_normal, detected_grids, view_state FROM saved_sections ORDER BY id');
      if (r.length && r[0].values.length) {
        for (var i = 0; i < r[0].values.length; i++) {
          var row = r[0].values[i];
          var dwells = null;
          try { if (row[4]) dwells = JSON.parse(row[4]); } catch (e) { /* not JSON */ }
          var vs = null;
          try { if (row[5]) vs = JSON.parse(row[5]); } catch (e) { /* not JSON */ }
          savedSections.push({ id: row[0], name: row[1], cut_value: row[2], plane_normal: row[3], dwells: dwells, view_state: vs });
        }
      }
    } catch (e) { log('§SAVE_SECTION load db error: ' + e.message); }
    log('§SAVE_SECTION loaded=' + savedSections.length + ' src=db');
  }

  /** Save current scissors cut to DB and localStorage.
   *  @param {string} name
   *  @param {Array}  [dwells] — dwell_points from smart save (optional)
   */
  function saveSectionToDb(name, dwells, viewStateOverride) {
    if (!A.db) return;
    ensureSavedSectionsTable(A.db);
    var cutVal = A.sectionPlane ? A.sectionPlane.constant : 0;
    var axis = A.sectionAxis || 'Y';
    var normal = axis === 'X' ? '[-1,0,0]' : axis === 'Z' ? '[0,0,-1]' : '[0,-1,0]';
    var ts = new Date().toISOString().slice(0, 10);
    // Store dwell points in detected_grids column (reused — was always null)
    var dwellJson = (dwells && dwells.length > 0) ? JSON.stringify(dwells) : null;
    // P1: capture view state (card-first persistence)
    var vs = viewStateOverride || captureViewState();
    var vsJson = JSON.stringify(vs);
    try {
      DictSave.insert(A.db, 'saved_sections',
        { name: name, cut_value: cutVal, plane_normal: normal, detected_grids: dwellJson, timestamp: ts, view_state: vsJson });
      // Get the ID of what we just inserted
      try {
        var lastId = A.db.exec('SELECT last_insert_rowid()');
        if (lastId.length && lastId[0].values.length) latestSavedId = lastId[0].values[0][0];
      } catch (e2) { /* ignore */ }
      // CARD-DELETE-DURABLE: clear localStorage BEFORE the (now ls-authoritative) reload so
      // loadSavedSections reads the fresh DB (incl. this new row) rather than the stale ls set;
      // we re-write ls from the fresh savedSections immediately after.
      try { localStorage.removeItem(lsKey()); } catch (e) { /* no-op */ }
      loadSavedSections();
      try { localStorage.setItem(lsKey(), JSON.stringify(savedSections)); } catch (e) { /* no-op */ }
      // User saved a card manually — re-enable auto-create for future
      try { localStorage.removeItem(lsKey() + '_noauto'); } catch (e) { /* no-op */ }
      log('§SAVE_SECTION saved name=' + name + ' cutVal=' + cutVal.toFixed(2) +
          ' axis=' + axis + ' dwells=' + (dwells ? dwells.length : 0) +
          ' latestId=' + latestSavedId);
    } catch (e) { log('§SAVE_SECTION save error: ' + e.message); }
  }

  /** Delete a saved section by id */
  function deleteSavedSection(id) {
    if (!A.db) return;
    try {
      DictSave.remove(A.db, 'saved_sections', { id: id });
      // Clear localStorage backup so zombie re-import doesn't bring it back
      try { localStorage.removeItem(lsKey()); } catch (e) { /* no-op */ }
      loadSavedSections();
      // Update localStorage with whatever remains (may be empty)
      try { localStorage.setItem(lsKey(), JSON.stringify(savedSections)); } catch (e) { /* no-op */ }
      // If all cards deleted, suppress auto-create on next entry
      if (!savedSections.length) {
        try { localStorage.setItem(lsKey() + '_noauto', '1'); } catch (e) { /* no-op */ }
        log('§SAVE_SECTION all deleted — auto-create suppressed');
      }
      log('§SAVE_SECTION deleted id=' + id + ' remaining=' + savedSections.length);
    } catch (e) { log('§SAVE_SECTION delete error: ' + e.message); }
  }

  // Implementing 2D_031 §Card-First — Witness: W-CARD-COMPOSE
  /** Query DB for GUIDs belonging to a storey. One SQL, returns a lookup object.
   *  Uses storey name if available (exact), falls back to Z-band (spatial). */
  function queryStoreyGuids(ifcZ, storeyName) {
    var set = {};
    if (!A.db) return set;
    var t0 = performance.now();
    try {
      var r;
      if (storeyName) {
        r = A.db.exec(
          "SELECT m.guid FROM elements_meta m WHERE m.storey = '" +
          storeyName.replace(/'/g, "''") + "'"
        );
      } else {
        var lo = ifcZ - 2.0, hi = ifcZ + 3.5;
        r = A.db.exec(
          'SELECT guid FROM element_transforms WHERE center_z BETWEEN ' + lo + ' AND ' + hi
        );
      }
      if (r.length && r[0].values.length) {
        for (var i = 0; i < r[0].values.length; i++) set[r[0].values[i][0]] = 1;
      }
      // Include "Unknown" storey elements at same height — IFC often misassigns furniture storey.
      // Without this, IfcFurniture on storey "Unknown" is invisible in 2D cards.
      if (storeyName) {
        var lo2 = ifcZ - 2.0, hi2 = ifcZ + 3.5;
        var r2 = A.db.exec(
          "SELECT m.guid FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid " +
          "WHERE m.storey IN ('Unknown','unknown','') AND t.center_z BETWEEN " + lo2 + " AND " + hi2
        );
        var unknownCount = 0;
        if (r2.length && r2[0].values.length) {
          for (var j = 0; j < r2[0].values.length; j++) { set[r2[0].values[j][0]] = 1; unknownCount++; }
        }
        if (unknownCount) log('§CARD_QUERY +unknown=' + unknownCount + ' (storey=Unknown in Z range)');
      }
    } catch (e) { log('§CARD_QUERY error: ' + e.message); }
    var ms = (performance.now() - t0).toFixed(1);
    log('§CARD_QUERY storey=' + (storeyName || 'z-band') +
        ' guids=' + Object.keys(set).length + ' ms=' + ms);
    return set;
  }

  /** Card-first restore. One DB query → one scene pass → contours.
   *  The card is a self-contained lens: it decides what is visible. */
  function restoreSection(sec) {
    var cutVal = sec.cut_value;
    var vs = sec.view_state || null;
    var cardMode = (vs && vs.mode) ? vs.mode : 'floor';
    // The card's camera is a row's: the view it was saved on, by id; a card saved before the rows names a side ('front') or a plan ('floor', 'floor1': from above).
    var cardRow = rowById(cardMode) || rowById('c:' + cardMode) || rowById('c:roof');
    var ifcZ = cutVal + (A.modelOffset ? A.modelOffset.z : 0);

    showCaption(null);             // the card's own name stands in the status line
    if (A.sectionOn && A.toggleSection) A.toggleSection();
    if (A.status) A.status.textContent = 'Card: ' + sec.name;
    log('§CARD_RESTORE id=' + sec.id + ' name=' + sec.name +
        ' cutVal=' + cutVal.toFixed(2) + ' mode=' + cardMode);

    // 1. Camera — ortho top-down, no clip (card handles visibility itself)
    if (envCache) GridViews.lockView(A, cardRow, envCache, ifcZ, null, true);

    // 2. Query DB — one SQL gets all GUIDs for this storey.
    //    If view_state has no storey (legacy card), detect it from cutZ to avoid
    //    Z-band fallback which leaks elements from adjacent storeys.
    var storeyName = (vs && vs.storey) ? vs.storey : null;
    if (!storeyName && A.db && typeof SectionCut !== 'undefined' && SectionCut.detectStoreys) {
      var allStoreys = SectionCut.detectStoreys(A.db);
      var closest = null, closestDist = Infinity;
      for (var si = 0; si < allStoreys.length; si++) {
        var dist = Math.abs(allStoreys[si].floorZ - (ifcZ - 1.2));
        if (dist < closestDist) { closestDist = dist; closest = allStoreys[si].name; }
      }
      if (closest) {
        storeyName = closest;
        log('§CARD_RESTORE storey inferred from cutZ=' + ifcZ.toFixed(2) + ' → "' + closest + '"');
      }
    }
    var guidSet = queryStoreyGuids(ifcZ, storeyName);

    // 3. One pass — card decides each mesh's fate
    //    Not in storey → hide. In storey → classify by IFC class.
    var hideClasses = (vs && vs.hidden_classes) || ['IfcRoof', 'IfcRoofing'];
    var hideSet = {};
    for (var hi = 0; hi < hideClasses.length; hi++) hideSet[hideClasses[hi]] = 1;
    var fadeSet = { 'IfcSlab': 1, 'IfcPlate': 1 };
    var retainSet = (typeof GridConfig !== 'undefined')
      ? GridConfig.retainSet('plan')
      : { 'IfcFurnishingElement': 1, 'IfcFurniture': 1 };

    var cutY = ifcZ - A.modelOffset.z;
    var clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), cutY);
    A.renderer.localClippingEnabled = true;

    // Restore previous card's faded meshes before starting fresh
    for (var pf = 0; pf < _cardFadedMeshes.length; pf++) {
      var pfm = _cardFadedMeshes[pf];
      if (pfm.userData._origOpacity != null) {
        pfm.material.opacity = pfm.userData._origOpacity;
        pfm.material.transparent = pfm.userData._origTransparent;
        pfm.material.needsUpdate = true;
        delete pfm.userData._origOpacity;
        delete pfm.userData._origTransparent;
      }
    }

    var counts = { shown: 0, hidden: 0, clipped: 0, faded: 0, retained: 0 };
    _cardHiddenMeshes = [];
    _cardFadedMeshes = [];

    A.collectMeshes(function(o) { return o.isMesh; }).forEach(function(obj) {
      // Skip contour overlay meshes — 2D lines rendered after this pass
      if (obj.userData && obj.userData.isContour) return;

      var guid = (obj.userData && obj.userData.guid) || '';
      var cls  = (obj.userData && obj.userData.ifcClass) || '';

      // No guid (ground plane, helpers, InstancedMesh batches) → hide
      if (!guid) {
        obj.visible = false;
        obj.material.clippingPlanes = null;
        obj.material.clipShadows = false;
        obj.material.needsUpdate = true;
        counts.hidden++;
        return;
      }

      // Not in this storey → hide + clear all stale state from previous card
      if (!guidSet[guid]) {
        obj.visible = false;
        obj.material.clippingPlanes = null;
        obj.material.clipShadows = false;
        obj.material.needsUpdate = true;
        counts.hidden++;
        return;
      }

      // In storey but class-excluded (roof) → hide
      if (hideSet[cls]) {
        obj.visible = false;
        obj.material.clippingPlanes = null;
        obj.material.clipShadows = false;
        obj.material.needsUpdate = true;
        _cardHiddenMeshes.push(obj);
        counts.hidden++;
        return;
      }

      // Slab → clip + near-transparent
      if (fadeSet[cls]) {
        obj.visible = true;
        obj.material.clippingPlanes = [clipPlane];
        obj.material.clipShadows = true;
        if (obj.userData._origOpacity == null) {
          obj.userData._origOpacity = obj.material.opacity;
          obj.userData._origTransparent = obj.material.transparent;
        }
        obj.material.opacity = 0.08;
        obj.material.transparent = true;
        obj.material.needsUpdate = true;
        _cardFadedMeshes.push(obj);
        counts.faded++;
        return;
      }

      // Furniture/equipment → show as-is, clear all stale state
      if (retainSet[cls]) {
        obj.visible = true;
        obj.material.clippingPlanes = null;
        obj.material.clipShadows = false;
        obj.material.needsUpdate = true;
        counts.retained++;
        return;
      }

      // Everything else (walls, columns, beams) → clip at cutZ
      obj.visible = true;
      obj.material.clippingPlanes = [clipPlane];
      obj.material.clipShadows = true;
      obj.material.needsUpdate = true;
      counts.clipped++;
    });

    log('§CARD_RESTORE mesh pass: shown=' + (counts.clipped + counts.retained + counts.faded) +
        ' hidden=' + counts.hidden + ' clipped=' + counts.clipped +
        ' faded=' + counts.faded + ' retained=' + counts.retained);

    // 4. Contours (clear disposes all: fills, strokes, arcs, stairs, windows, labels)
    if (typeof GridContours !== 'undefined') GridContours.clear(A);
    try { renderContoursForView('plan', null, ifcZ, 'card:' + sec.id); } catch (e) {
      log('§CARD_RESTORE contour error: ' + e.message);
    }

    // 5. Camera restore
    if (vs && vs.camera) GridViews.applyCameraState(A, vs.camera);

    clampBubbleScales();
    updateViewButtons();
    log('§CARD_RESTORE done guids=' + Object.keys(guidSet).length);
  }

  // Card cleanup state — restored by clearStoreyBandVisibility (all visible=true)
  // and by toggleGridOverlay exit path
  var _cardHiddenMeshes = [];
  var _cardFadedMeshes = [];

  /** Undo card mesh treatment (called on grid mode exit) */
  function clearCardView() {
    for (var i = 0; i < _cardHiddenMeshes.length; i++) {
      _cardHiddenMeshes[i].visible = true;
    }
    for (var f = 0; f < _cardFadedMeshes.length; f++) {
      var fm = _cardFadedMeshes[f];
      if (fm.userData._origOpacity != null) {
        fm.material.opacity = fm.userData._origOpacity;
        fm.material.transparent = fm.userData._origTransparent;
        fm.material.needsUpdate = true;
        delete fm.userData._origOpacity;
        delete fm.userData._origTransparent;
      }
    }
    // Clear clip planes on all meshes
    A.collectMeshes(function(o) { return o.isMesh; }).forEach(function(obj) {
      obj.visible = true;
      obj.material.clippingPlanes = null;
      obj.material.clipShadows = false;
      obj.material.needsUpdate = true;
    });
    A.renderer.localClippingEnabled = false;
    _cardHiddenMeshes = [];
    _cardFadedMeshes = [];
  }

  // Implementing 2D_031 §P3 — Witness: W-CARD-AUTO
  /** Auto-create GF + L1 cards on first grid mode entry if no cards exist */
  function autoCreateCards() {
    if (!A.db || savedSections.length > 0) return;
    // If user manually deleted all cards, don't re-create (flag in localStorage)
    try {
      if (localStorage.getItem(lsKey() + '_noauto') === '1') {
        log('§VIEW_CARD auto-create suppressed (user cleared all)');
        return;
      }
    } catch(e) {}
    if (typeof SectionCut === 'undefined' || !SectionCut.detectStoreys) return;
    var storeys = SectionCut.detectStoreys(A.db);
    if (!storeys.length) return;
    var CUT_ABOVE = 1.2;
    // Filter significant storeys (≥5 elements)
    var significant = storeys.filter(function(s) { return s.elementCount >= 5; });
    if (!significant.length) return;

    // Door-count ranking (the cards' own copy; it goes when the cards fold into the view rows: MODELLER_MASTER §MODELLER-2D, M2D-CARDS).
    // Habitable storeys have doors. Foundation/basement usually has zero.
    var storeyDoorCounts = {};
    try {
      var dr = A.db.exec(
        "SELECT m.storey, COUNT(*) FROM elements_meta m " +
        "WHERE m.ifc_class IN ('IfcDoor','IfcDoorStandardCase') AND m.storey IS NOT NULL " +
        "GROUP BY m.storey"
      );
      if (dr.length && dr[0].values.length) {
        for (var di = 0; di < dr[0].values.length; di++) {
          storeyDoorCounts[dr[0].values[di][0]] = Number(dr[0].values[di][1]);
        }
      }
    } catch (e) { /* no door metadata — fall back to floorZ order */ }

    significant.sort(function(a, b) {
      var da = storeyDoorCounts[a.name] || 0;
      var db2 = storeyDoorCounts[b.name] || 0;
      if (da !== db2) return db2 - da;                         // more doors first
      return Math.abs(a.floorZ) - Math.abs(b.floorZ);         // then closest to z=0
    });
    log('§VIEW_CARD storey ranking: ' + significant.map(function(s) {
      return s.name + '(doors=' + (storeyDoorCounts[s.name] || 0) + ',z=' + s.floorZ.toFixed(1) + ')';
    }).join(', '));

    // GF card
    var gfZ = significant[0].floorZ + CUT_ABOVE;
    var gfState = {
      hidden_classes: Object.keys(GridViews.HIDE_IN_FLOOR || {}),
      camera: null,
      storey: significant[0].name || 'Ground Floor',
      mode: 'floor'
    };
    ensureSavedSectionsTable(A.db);
    var ts = new Date().toISOString().slice(0, 10);
    var gfCutVal = gfZ - (A.modelOffset ? A.modelOffset.z : 0);
    try {
      DictSave.insert(A.db, 'saved_sections',
        { name: 'GF', cut_value: gfCutVal, plane_normal: '[0,-1,0]', timestamp: ts, view_state: JSON.stringify(gfState) });
    } catch (e) { log('§VIEW_CARD auto GF error: ' + e.message); }

    // L1 card — only if building has >1 significant storey
    if (significant.length > 1) {
      var l1Z = significant[1].floorZ + CUT_ABOVE;
      var l1State = {
        hidden_classes: Object.keys(GridViews.HIDE_IN_FLOOR || {}),
        camera: null,
        storey: significant[1].name || 'Level 1',
        mode: 'floor1'
      };
      var l1CutVal = l1Z - (A.modelOffset ? A.modelOffset.z : 0);
      try {
        DictSave.insert(A.db, 'saved_sections',
          { name: 'L1', cut_value: l1CutVal, plane_normal: '[0,-1,0]', timestamp: ts, view_state: JSON.stringify(l1State) });
      } catch (e) { log('§VIEW_CARD auto L1 error: ' + e.message); }
    }

    loadSavedSections();
    log('§VIEW_CARD auto-created cards=' + savedSections.length +
        ' storeys=' + significant.length);
  }

  function buildPanel(grids) {
    currentPanelGrids = grids;
    if (gridPanel) gridPanel.remove();

    gridPanel = document.createElement('div');
    gridPanel.id = PANEL_ID;
    // Position below HUD so it doesn't cover building list/tools
    var _hudEl = document.getElementById('hud');
    var _gridTop = _hudEl ? (Math.round(_hudEl.getBoundingClientRect().bottom) + 8) : 56;
    gridPanel.style.cssText = 'position:fixed;top:' + _gridTop + 'px;left:16px;z-index:25;background:' + panelBg() + ';border-radius:8px;padding:0;border:1px solid ' + panelBorder() + ';backdrop-filter:blur(8px);min-width:180px;max-width:260px';
    gridPanel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px">' +
      '<b style="color:' + panelText() + ';font-size:12px;font-weight:bold;cursor:grab" onclick="togglePanel(\'grid-panel-body\')">Plan Grid</b>' +
      '<span id="grid-panel-close" style="color:#888;font-size:16px;cursor:pointer;padding:0 4px;line-height:1" title="Close grid panel">&times;</span></div>' +
      '<div id="grid-panel-body" class="panel-body" style="max-height:300px;overflow-y:auto;padding:4px 10px"></div>';
    document.body.appendChild(gridPanel);

    // Close button
    var closeBtn = document.getElementById('grid-panel-close');
    if (closeBtn) {
      closeBtn.addEventListener('pointerup', function(e) {
        e.stopPropagation();
        if (gridPanel) gridPanel.style.display = 'none';
      });
    }
    if (A._makeDraggable) A._makeDraggable(gridPanel);

    // S251: Register grid panel for Tab/arrow navigation
    // View preset buttons auto-activate on cursor move (no Space needed)
    if (typeof window._registerPanel === 'function' && typeof window.makeListKeyNav === 'function') {
      var _gridGetItems = function() { return Array.from(gridPanel.querySelectorAll('button, .panel-toggle, input[type="range"]')); };
      var _gridNav = window.makeListKeyNav(
        _gridGetItems,
        function() {},
        function(idx) {
          var items = _gridGetItems();
          if (items[idx]) {
            // BUG-4 fix: view buttons listen on pointerup, not click
            items[idx].dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
            console.log('§GRID_ACTIVATE idx=' + idx + ' label="' + (items[idx].textContent || '').trim() + '"');
          }
        }
      );
      // Esc exits 2D overlay entirely (back to 3D)
      var _gridClose = function() { A.toggleGridOverlay(); };
      // Remove old grid registration before re-adding (buildPanel is called multiple times)
      if (window._panels) {
        for (var _pi = window._panels.length - 1; _pi >= 0; _pi--) {
          if (window._panels[_pi].id === 'grid') { window._panels.splice(_pi, 1); break; }
        }
      }
      window._registerPanel('grid', gridPanel, _gridNav, _gridClose);
      // Auto-focus grid panel when it opens
      if (typeof window._focusPanel === 'function') {
        setTimeout(function() { window._focusPanel('grid'); }, 100);
      }
      log('§LISTNAV_WIRE panel=grid');
    }

    var body = document.getElementById('grid-panel-body');
    if (!body) return;

    // The views, one button per listed row of model_views, grouped as a project browser groups them
    var av = GridViews.activeView();
    var btnOf = function(r) {
      var nm = String(r.name == null ? r.view_id : r.name), shown = nm.length > 14 ? nm.slice(0, 12) + '\u2026' : nm;
      return '<button class="grid-view-btn" data-view="' + escAttr(r.view_id) + '" title="' + escAttr(nm) + '" style="' + (r.view_id === av ? VIEW_BTN_ACTIVE : VIEW_BTN_DEFAULT) + '">' + escAttr(shown) + '</button>';
    };
    var groups = [
      { title: 'Plans', rows: viewRows.filter(function(r) { return r.kind === 'plan'; }).sort(function(a, b) {   // lowest cut first, the roof (no cut) last
          return (a.cut_z == null ? Infinity : a.cut_z) - (b.cut_z == null ? Infinity : b.cut_z); }) },
      { title: 'Elevations', rows: viewRows.filter(function(r) { return r.kind === 'elevation'; }) }
    ];
    var viewHtml = '';
    for (var gi = 0; gi < groups.length; gi++) {
      if (!groups[gi].rows.length) continue;
      viewHtml += '<div class="grid-view-group" style="color:' + panelSubText() + ';font-size:10px;margin:4px 0 2px;border-bottom:1px solid ' + panelDivider() + '">' + groups[gi].title + '</div>' +
        '<div style="display:flex;gap:3px;margin:2px 0 4px;flex-wrap:wrap">' + groups[gi].rows.map(btnOf).join('') + '</div>';
    }
    viewHtml += '<div style="display:flex;gap:3px;margin:2px 0 6px"><button class="grid-view-btn" data-view="unlock" style="' + VIEW_BTN_DEFAULT + '">\uD83D\uDD13</button></div>';

    // Saved Cuts removed — scissors is for grid detection only.

    // Saved section buttons (below view presets)
    if (savedSections.length > 0) {
      viewHtml += '<div style="display:flex;gap:3px;margin:0 0 4px;flex-wrap:wrap;align-items:center">';
      for (var si = 0; si < savedSections.length; si++) {
        var ss = savedSections[si];
        var sName = ss.name.length > 14 ? ss.name.slice(0, 12) + '\u2026' : ss.name;
        var ssStyle = (ss.id === latestSavedId) ? VIEW_BTN_LATEST : VIEW_BTN_SAVED;
        viewHtml += '<button class="saved-section-btn" data-id="' + ss.id + '" style="' +
          ssStyle + ';border-style:dashed" title="' + ss.name + '">' + sName + '</button>';
        viewHtml += '<button class="saved-section-del" data-id="' + ss.id +
          '" style="background:#a00;color:#fff;border:none;border-radius:3px;padding:1px 5px;font-size:10px;cursor:pointer;margin-left:-2px" title="Delete">&#x2715;</button>';
      }
      viewHtml += '</div>';
    }
    // BUG-2 fix: Save ✚ button — lets user save current view as a card from 2D mode
    // (section-slider-panel is hidden in 2D, so this is the only save path)
    viewHtml += '<button id="grid-save-section-btn" style="' + VIEW_BTN_DEFAULT +
      ';width:100%;margin:2px 0" title="Save current view as a card">Save ✚</button>';

    var html = viewHtml;

    // A stated grid: one block per family of parallel lines, wing by wing (its chains), each pair with its true distance
    (grids.chains || []).forEach(function(f) {
      html += '<div style="color:' + panelSubText() + ';font-size:10px;margin:4px 0 2px;border-bottom:1px solid ' + panelDivider() + '">Grid ' + escAttr(f.lines[0].label + '\u2013' + f.lines[f.lines.length - 1].label) + '</div>' +
        f.pairs.map(function(p) {
          return '<div class="grid-row" data-label="' + escAttr(p.from.key) + '" data-label-end="' + escAttr(p.to.key) + '" style="padding:3px 4px;cursor:pointer;border-radius:3px;font-size:12px;display:flex;justify-content:space-between"><span>' +
            escAttr(p.from.label + '\u2013' + p.to.label) + '</span><span style="color:' + panelDimText() + '">' + (p.dist * 1000).toFixed(0) + ' mm</span></div>';
        }).join('');
    });

    var xLines = grids.chains ? [] : grids.xLines || [];
    if (xLines.length > 1) {
      html += '<div style="color:' + panelSubText() + ';font-size:10px;margin:4px 0 2px;border-bottom:1px solid ' + panelDivider() + '">X-Axis (1,2,3…)</div>';
      for (var i = 0; i < xLines.length - 1; i++) {
        var dist = Math.abs(xLines[i + 1].position - xLines[i].position);
        var lbl = xLines[i].label + '–' + xLines[i + 1].label;
        html += '<div class="grid-row" data-label="' + xLines[i].label + '" data-label-end="' + xLines[i + 1].label + '" style="padding:3px 4px;cursor:pointer;border-radius:3px;font-size:12px;display:flex;justify-content:space-between">' +
          '<span>' + lbl + '</span><span style="color:' + panelDimText() + '">' + (dist * 1000).toFixed(0) + ' mm</span></div>';
      }
      var totalX = Math.abs(xLines[xLines.length - 1].position - xLines[0].position);
      html += '<div style="padding:3px 4px;font-size:11px;color:' + panelTotalText() + ';display:flex;justify-content:space-between"><span>' +
        xLines[0].label + '–' + xLines[xLines.length - 1].label + ' total</span><span>' + (totalX * 1000).toFixed(0) + ' mm</span></div>';
    }

    var yLines = grids.chains ? [] : grids.yLines || [];
    if (yLines.length > 1) {
      html += '<div style="color:' + panelSubText() + ';font-size:10px;margin:8px 0 2px;border-bottom:1px solid ' + panelDivider() + '">Y-Axis (A,B,C…)</div>';
      for (var j = 0; j < yLines.length - 1; j++) {
        var dist2 = Math.abs(yLines[j + 1].position - yLines[j].position);
        var lbl2 = yLines[j].label + '–' + yLines[j + 1].label;
        html += '<div class="grid-row" data-label="' + yLines[j].label + '" data-label-end="' + yLines[j + 1].label + '" style="padding:3px 4px;cursor:pointer;border-radius:3px;font-size:12px;display:flex;justify-content:space-between">' +
          '<span>' + lbl2 + '</span><span style="color:' + panelDimText() + '">' + (dist2 * 1000).toFixed(0) + ' mm</span></div>';
      }
      var totalY = Math.abs(yLines[yLines.length - 1].position - yLines[0].position);
      html += '<div style="padding:3px 4px;font-size:11px;color:' + panelTotalText() + ';display:flex;justify-content:space-between"><span>' +
        yLines[0].label + '–' + yLines[yLines.length - 1].label + ' total</span><span>' + (totalY * 1000).toFixed(0) + ' mm</span></div>';
    }

    if (!html) html = '<div style="color:#888;font-size:11px;padding:8px">No grids detected</div>';

    body.innerHTML = html;

    var rows = body.querySelectorAll('.grid-row');
    for (var r = 0; r < rows.length; r++) {
      rows[r].addEventListener('pointerup', onPanelRowClick);
    }

    // View preset button listeners
    var vBtns = body.querySelectorAll('.grid-view-btn');
    for (var vb = 0; vb < vBtns.length; vb++) {
      vBtns[vb].addEventListener('pointerup', onViewBtnClick);
    }

    // Saved Cut buttons removed — scissors is for grid detection only.

    // Saved section restore buttons — pointerdown stops panel drag capture
    var ssBtns = body.querySelectorAll('.saved-section-btn');
    for (var ssb = 0; ssb < ssBtns.length; ssb++) {
      ssBtns[ssb].addEventListener('pointerdown', function(e) { e.stopPropagation(); });
      ssBtns[ssb].addEventListener('pointerup', function(e) {
        e.stopPropagation();
        var id = parseInt(e.currentTarget.getAttribute('data-id'), 10);
        var sec = null;
        for (var si2 = 0; si2 < savedSections.length; si2++) {
          if (savedSections[si2].id === id) { sec = savedSections[si2]; break; }
        }
        if (sec) {
          log('§SAVE_SECTION restore clicked id=' + id + ' name=' + (sec.name || '?'));
          restoreSection(sec);
        }
      });
    }

    // Saved section delete buttons
    // pointerdown stopPropagation prevents _makeDraggable from calling setPointerCapture
    // on the panel when the delete button is within the drag strip — without this,
    // the pointer is captured by the panel and the button's pointerup never fires.
    var ssDels = body.querySelectorAll('.saved-section-del');
    for (var ssd = 0; ssd < ssDels.length; ssd++) {
      ssDels[ssd].addEventListener('pointerdown', function(e) { e.stopPropagation(); });
      ssDels[ssd].addEventListener('pointerup', function(e) {
        e.stopPropagation();
        var id = parseInt(e.currentTarget.getAttribute('data-id'), 10);
        deleteSavedSection(id);
        clearCardView();  // undo card mesh state if the active card was deleted
        if (GridViews.activeView()) GridViews.clearFloorClip(A);
        buildPanel(currentPanelGrids || gridData);
      });
    }

    // Save ✚ button — saves current 2D view as a card
    var saveSBtn = body.querySelector('#grid-save-section-btn');
    if (saveSBtn) {
      saveSBtn.addEventListener('pointerup', function(e) {
        e.stopPropagation();
        // In 2D mode scissors is OFF, so use storey-aware cutZ instead of sectionPlane
        var aRow = GridViews.activeRow(), mode = aRow ? aRow.name : null;
        var cutZ = aRow ? aRow.cut_z : null;
        var cutVal;
        if (cutZ != null) {
          cutVal = cutZ - (A.modelOffset ? A.modelOffset.z : 0);
        } else {
          cutVal = A.sectionPlane ? A.sectionPlane.constant : 0;
        }
        var defaultName = (mode || 'Section') + ' @' + cutVal.toFixed(1) + 'm';
        var name = window.prompt('Section name:', defaultName);
        if (!name) return;

        // Set sectionPlane so saveSectionToDb captures the right value
        if (A.sectionPlane) A.sectionPlane.constant = cutVal;
        saveSectionToDb(name, null);
        buildPanel(currentPanelGrids || gridData);
        log('§SAVE_SECTION from grid panel mode=' + mode + ' cutVal=' + cutVal.toFixed(2) + ' name=' + name);
      });
    }
  }

  // ── Click-to-Zoom + Orange Highlight ──────────────────────────────

  function onPanelRowClick(e) {
    var label = e.currentTarget.getAttribute('data-label');
    var labelEnd = e.currentTarget.getAttribute('data-label-end');
    if (!label) return;
    highlightGrid(label, labelEnd);
    zoomToGrid(label);
  }

  function highlightGrid(label, labelEnd) {
    // Reset all lines to theme-aware default
    var defColor = lineColor();
    for (var key in lineMeshes) {
      if (lineMeshes[key].line) {
        lineMeshes[key].line.material.color.setHex(defColor);
        lineMeshes[key].line.material.linewidth = 1;
      }
    }

    // Reset panel row highlights
    if (gridPanel) {
      var rows = gridPanel.querySelectorAll('.grid-row');
      for (var i = 0; i < rows.length; i++) {
        rows[i].style.background = '';
        rows[i].style.color = '';
      }
    }

    // Remove previous slab
    if (gridGroup) {
      var toRemove = [];
      gridGroup.traverse(function(obj) {
        if (obj.userData && obj.userData.isHighlightSlab) toRemove.push(obj);
      });
      for (var r = 0; r < toRemove.length; r++) {
        if (toRemove[r].geometry) toRemove[r].geometry.dispose();
        if (toRemove[r].material) toRemove[r].material.dispose();
        gridGroup.remove(toRemove[r]);
      }
    }

    selectedLabel = label;
    var highlightSet = {};
    highlightSet[label] = true;
    if (labelEnd) highlightSet[labelEnd] = true;

    // Highlight BOTH grid lines — bright orange, thicker
    for (var hl in highlightSet) {
      if (lineMeshes[hl] && lineMeshes[hl].line) {
        lineMeshes[hl].line.material.color.setHex(COLOR_HIGHLIGHT);
        lineMeshes[hl].line.material.linewidth = 3;
      }
    }

    // Orange transparent slab between the two grid lines
    if (labelEnd && lineMeshes[label] && lineMeshes[labelEnd] && gridGroup) {
      var a = lineMeshes[label];
      var b = lineMeshes[labelEnd];
      // Build quad from the 4 corners: a.v0, a.v1, b.v1, b.v0
      var slabGeo = new THREE.BufferGeometry();
      var positions = new Float32Array([
        a.v0.x, a.v0.y, a.v0.z,
        a.v1.x, a.v1.y, a.v1.z,
        b.v1.x, b.v1.y, b.v1.z,
        a.v0.x, a.v0.y, a.v0.z,
        b.v1.x, b.v1.y, b.v1.z,
        b.v0.x, b.v0.y, b.v0.z
      ]);
      slabGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      var slabMat = new THREE.MeshBasicMaterial({
        color: 0xff6600,
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
        depthTest: false
      });
      var slab = new THREE.Mesh(slabGeo, slabMat);
      slab.renderOrder = 998;
      slab.userData.isHighlightSlab = true;
      gridGroup.add(slab);
    }

    // Highlight matching panel rows
    if (gridPanel) {
      var matching = gridPanel.querySelectorAll('.grid-row[data-label="' + label + '"]');
      for (var j = 0; j < matching.length; j++) {
        matching[j].style.background = 'rgba(255,102,0,0.25)';
        matching[j].style.color = '#ff6600';
      }
    }

    // Rebuild bubbles with highlight state
    if (gridGroup) {
      gridGroup.traverse(function(obj) {
        if (obj.isSprite && obj.userData.gridLabel) {
          if (obj.material.map) obj.material.map.dispose();
          obj.material.dispose();
          var isHL = !!highlightSet[obj.userData.gridLabel];
          var fresh = createBubble(obj.userData.gridText === undefined ? obj.userData.gridLabel : obj.userData.gridText, obj.position, isHL);
          obj.material = fresh.material;
        }
      });
    }
    clampBubbleScales();

    A.markDirty();
    log('§GRID_ZOOM highlight=' + label + (labelEnd ? '+' + labelEnd : '') + ' slab=' + !!labelEnd);
  }

  function zoomToGrid(label) {
    var entry = lineMeshes[label];
    if (!entry) { log('§GRID_ZOOM FAIL label=' + label + ' not found'); return; }

    // Cancel any running zoom animation
    if (zoomAnim) { cancelAnimationFrame(zoomAnim); zoomAnim = null; }

    // Line midpoint (where we look at)
    var mid = new THREE.Vector3().addVectors(entry.v0, entry.v1).multiplyScalar(0.5);

    // Line length determines how far the camera should be
    var lineLen = entry.v0.distanceTo(entry.v1);

    // Camera: position slightly above and to the side, at a distance that frames the line
    // Keep roughly current viewing angle but re-target to grid midpoint
    var camDir = A.camera.position.clone().sub(A.controls.target).normalize();
    var dist = lineLen * 1.2;
    // Ensure minimum distance so we don't clip into the model
    dist = Math.max(dist, 10);
    var targetCamPos = mid.clone().add(camDir.multiplyScalar(dist));

    log('§GRID_ZOOM label=' + label +
        ' mid=(' + mid.x.toFixed(1) + ',' + mid.y.toFixed(1) + ',' + mid.z.toFixed(1) + ')' +
        ' lineLen=' + lineLen.toFixed(1) + ' camDist=' + dist.toFixed(1));

    // Animate (20 frames ≈ 330ms)
    var startPos = A.camera.position.clone();
    var startTarget = A.controls.target.clone();
    var frame = 0;
    var totalFrames = 20;

    function step() {
      frame++;
      var t = frame / totalFrames;
      t = t * (2 - t); // ease-out quadratic
      A.camera.position.lerpVectors(startPos, targetCamPos, t);
      A.controls.target.lerpVectors(startTarget, mid, t);
      A.controls.update();
      A.markDirty();
      if (frame < totalFrames) {
        zoomAnim = requestAnimationFrame(step);
      } else {
        zoomAnim = null;
      }
    }
    zoomAnim = requestAnimationFrame(step);
  }

  // ── Undo/Redo — RETIRED (HISTORY_SCRUB_FIX §5) ─────────────────────────
  // The grid-only #undo-redo-btns bar (and its doUndo/doRedo/UNDOABLE_OPS skip-audit walk) is
  // GONE. There is now ONE undo path: the universal timeline (universal_history.js,
  // #universal-hist-btns) which spans the whole signed kernel_ops log AND all panels, opened via
  // the pill or Ctrl+Z. GRID_MOVE replay flows through it (KernelOps.undoOp/redoOp +
  // A.replayGridMove). Hard no-ops kept so existing call sites stay valid
  // (showUndoRedo() at grid-activate, hideUndoRedo() at grid-exit).
  function showUndoRedo() { /* retired — the universal timeline owns undo/redo */ }
  function hideUndoRedo() { var d = document.getElementById('undo-redo-btns'); if (d) d.remove(); }

  // ── Toggle ────────────────────────────────────────────────────────

  A.toggleGridOverlay = function() {
    if (active) {
      active = false;
      outlineRun++;
      if (zoomAnim) { cancelAnimationFrame(zoomAnim); zoomAnim = null; }
      if (typeof GridContours !== 'undefined') GridContours.clear(A);
      GridViews.clearFloorClip(A);
      if (GridViews.activeView()) GridViews.unlockView(A);
      showCaption(null);
      // S250 §6: Dispose all canvas textures (bubbles + dim labels) to free GPU memory
      if (gridGroup) {
        var texCount = 0;
        gridGroup.traverse(function(obj) {
          if (obj.material && obj.material.map) {
            obj.material.map.dispose();
            texCount++;
          }
          if (obj.material) obj.material.dispose();
          if (obj.geometry) obj.geometry.dispose();
        });
        A.scene.remove(gridGroup);
        console.log('§GRID_TEARDOWN disposing ' + texCount + ' textures');
        gridGroup = null;
        gridData = null;
        lineMeshes = {};
      }
      if (gridPanel) { gridPanel.style.display = 'none'; }
      hideUndoRedo();
      // Restore all mesh visibility — card view + band filter hide meshes, must undo on exit
      clearCardView();
      clearStoreyBandVisibility();
      // Un-highlight 2D button, un-grey Measure button
      var btn2d = document.getElementById('grid-2d-btn');
      if (btn2d) { btn2d.style.background = '#444'; btn2d.style.borderColor = '#666'; }
      var mBtn = document.getElementById('measure-btn');
      if (mBtn) { mBtn.style.opacity = '1'; }
      A.markDirty();
      log('§GRID_MODE state=exit');
      return;
    }

    active = true;
    // Highlight 2D button, grey out Measure button
    var btn2d = document.getElementById('grid-2d-btn');
    if (btn2d) { btn2d.style.background = '#4fc3f7'; btn2d.style.borderColor = '#4fc3f7'; }
    var mBtn = document.getElementById('measure-btn');
    if (mBtn) { mBtn.style.opacity = '0.3'; }
    log('§GRID_MODE state=enter');

    // If already built, just show
    if (gridGroup && gridData) {
      gridGroup.visible = true;
      if (gridPanel) gridPanel.style.display = '';
      A.markDirty();
      return;
    }

    // Preflight
    if (typeof GridDims === 'undefined' || !GridDims.detectGrids) {
      log('§GRID_DETECT ERROR: GridDims not available');
      A.status.textContent = 'Grid detection unavailable';
      active = false;
      return;
    }
    if (!A.db) {
      log('§GRID_DETECT ERROR: no database loaded');
      A.status.textContent = 'Load a building first';
      active = false;
      return;
    }

    // Implementing 2D_028 §5.1 — Witness: W-2D28
    // Pass loaded rules to opportunity-vote algorithm
    // SPEC M2D-ROSETTA F1 (bim-compiler prompts/MODELLER_MASTER.md §MODELLER-2D) — Witness: W-2D-ROSETTA. The grid the file states; inferred from the elements only when it states none.
    var rules = window._gridRules || {}, stated = typeof GridAxes !== 'undefined' ? GridAxes.lines(A.db) : [];
    if (stated.length) { var chains = GridAxes.chains(stated); gridData = GridAxes.xy(stated, chains); gridData.stated = stated; gridData.chains = chains; }
    else gridData = GridDims.detectGrids(A.db, null, rules);
    log('§GRID_DETECT source=' + (stated.length ? 'stated lines=' + stated.length : 'inferred') + ' xLines=' + (gridData.xLines || []).length + ' yLines=' + (gridData.yLines || []).length);

    // Implementing 2D_029 §2.4 — Witness: W-2D29
    // Session boundary + compact + replay saved ops
    if (window.KernelOps && A.db) {
      try {
        // Mark session start — compact uses these to prune old sessions
        KernelOps.sessionStart(A.db);
        // Compact: collapse duplicate GRID_MOVEs, prune undone ops, trim old sessions
        var compactResult = KernelOps.compact(A.db);
        log('§KERNEL_OP compact collapsed=' + compactResult.collapsed +
            ' pruned=' + compactResult.pruned + ' remaining=' + compactResult.total);
        // Replay saved GRID_MOVE ops to restore positions from previous session
        var savedMoves = KernelOps.replayOps(A.db, 'GRID_MOVE');
        savedMoves.forEach(function (op) {
          var p = op.parameters;
          // Update gridData positions first (needed before shiftLine)
          var lines = p.axis === 'X' ? gridData.xLines : gridData.yLines;
          if (!lines) return;
          var line = lines.find(function (l) { return l.label === p.label; });
          if (line) { line.position = p.to; line.rawPosition = p.to; }
          // Apply cascade element DB positions (meshes re-created from DB on load, so positions correct)
          if (p.cascade && p.cascade.length) {
            for (var ci = 0; ci < p.cascade.length; ci++) {
              var cm = p.cascade[ci];
              try {
                DictSave.update(A.db, 'element_transforms', { center_x: cm.newX, center_y: cm.newY }, { guid: cm.guid });
              } catch (e) { /* element may not exist after re-extract */ }
            }
            log('§KERNEL_REPLAY_CASCADE op=' + op.id + ' elements=' + p.cascade.length);
          }
        });
        log('§KERNEL_OP replay moves=' + savedMoves.length);
      } catch (e) {
        log('§KERNEL_OP replay ERROR: ' + e.message);
      }
    } else {
      log('§KERNEL_OP skip — KernelOps=' + (!!window.KernelOps) + ' db=' + (!!A.db));
    }

    if (!stated.length && (!gridData.xLines || !gridData.xLines.length) && (!gridData.yLines || !gridData.yLines.length)) {
      A.status.textContent = 'No grid lines detected (need ≥2 columns)';
      active = false;
      return;
    }

    dimsData = GridDims.generateDimensions(gridData);

    // Get building envelope from DB — not from scene (scene has 50km ground plane)
    envCache = getBuildingEnvelopeIFC();
    buildGridScene(gridData, envCache);
    loadViewRows(envCache);        // the rows the panel lists (model_views)
    loadSavedSections();           // fill savedSections[] before buildPanel renders them
    autoCreateCards();             // P3: auto GF + L1 cards on first entry
    buildPanel(gridData);
    buildDimChains(gridData, envCache);
    showUndoRedo();
    askFloorsFromRooms();          // no stated or compiled floor on any storey: the room routine is asked, the plans relisted when it answers

    A.status.textContent = 'Grid mode — ' + (stated.length || (gridData.xLines || []).length + (gridData.yLines || []).length) + ' grid lines';
  };

  window.toggleGridOverlay = A.toggleGridOverlay;

  /** Public: save current scissors cut as a section card, rebuild panel.
   *  Called by tools.js Save Cut button when in 2D + scissors mode. */
  A.saveSectionFromScissors = function() {
    if (!A.db || !A.sectionOn) return;
    var cutVal = A.sectionPlane ? A.sectionPlane.constant : 0;
    var name = 'Section @' + cutVal.toFixed(1) + 'm';
    saveSectionToDb(name, null);
    buildPanel(currentPanelGrids || gridData);
    log('§SAVE_SECTION from scissors cutVal=' + cutVal.toFixed(2));
  };

  /** Public: is a 2D floor view currently active? */
  A.isIn2DView = function() {
    return GridViews.isCutPlan();
  };

  // React to theme changes (sunglasses toggle) — update line/bubble/panel colors
  var _origToggleTheme = A.toggleTheme;
  A.toggleTheme = function() {
    _origToggleTheme.call(A);
    if (!active || !gridGroup) return;
    var def = lineColor();
    for (var key in lineMeshes) {
      if (lineMeshes[key].line) {
        lineMeshes[key].line.material.color.setHex(key === selectedLabel ? COLOR_HIGHLIGHT : def);
      }
    }
    // Rebuild bubbles with new theme colors
    gridGroup.traverse(function(obj) {
      if (obj.isSprite && obj.userData.gridLabel) {
        if (obj.material.map) obj.material.map.dispose();
        obj.material.dispose();
        var isHL = (obj.userData.gridLabel === selectedLabel);
        var fresh = createBubble(obj.userData.gridText === undefined ? obj.userData.gridLabel : obj.userData.gridText, obj.position, isHL);
        obj.material = fresh.material;
      }
    });
    // Update panel colors — rebuild to pick up new theme text colors
    if (gridPanel && gridData) {
      gridPanel.style.background = panelBg();
      gridPanel.style.borderColor = panelBorder();
      buildPanel(gridData);
    }
    // Rebuild dimension text sprites with new theme colors
    if (gridGroup && gridData && envCache) {
      removeDimChains();
      buildDimChains(gridData, envCache);
    }
    clampBubbleScales();   // the new bubbles and figures take their size, their place and their ink
    A.markDirty();
  };

  // ── §6 Storey Band Visibility Filter ────────────────────────────
  // Implementing 2D_029 §6.1 — Witness: W-2D29
  function applyStoreyBandVisibility(bandMin, bandMax) {
    var shown = 0, hidden = 0;
    // Batch-load center_z for all elements — one query, not per-mesh
    var czMap = {};
    if (A.db) {
      try {
        var r = A.db.exec('SELECT guid, center_z FROM element_transforms');
        if (r.length && r[0].values.length) {
          for (var qi = 0; qi < r[0].values.length; qi++) {
            czMap[r[0].values[qi][0]] = Number(r[0].values[qi][1]);
          }
        }
      } catch (e) { log('§GRID_3D_BAND_VIS batch query error: ' + e.message); }
    }
    A.scene.traverse(function (obj) {
      if (!obj.isMesh || !obj.userData.guid) return;
      var cz = obj.userData.center_z;
      if (cz === undefined) {
        cz = czMap[obj.userData.guid];
        if (cz !== undefined) obj.userData.center_z = cz;
      }
      if (cz === undefined) return;
      if (cz >= bandMin && cz <= bandMax) {
        obj.visible = true;
        shown++;
      } else {
        obj.visible = false;
        hidden++;
      }
    });
    A.markDirty();
    log('§GRID_3D_BAND_VIS bandMin=' + bandMin.toFixed(2) +
        ' bandMax=' + bandMax.toFixed(2) + ' shown=' + shown + ' hidden=' + hidden);

    if (window.KernelOps && A.db) {
      KernelOps.commitOp(A.db, 'VIEW_FILTER', {
        mode: 'storey_band', bandMin: bandMin, bandMax: bandMax,
        shown: shown, hidden: hidden
      });
    }
  }

  function clearStoreyBandVisibility() {
    A.scene.traverse(function (obj) {
      if (obj.isMesh && obj.userData.guid) obj.visible = true;
    });
    A.markDirty();
    log('§GRID_3D_BAND_VIS cleared');
  }

  // ── State accessor for GridScissors ──────────────────────────────
  // Exposes closure variables as a live-read object so grid_scissors.js
  // can access scene state without coupling to internals.
  A._gridOverlayState = {
    get active()      { return active; },
    get gridGroup()   { return gridGroup; },
    get gridData()    { return gridData; },
    get envCache()    { return envCache; },
    get lineMeshes()  { return lineMeshes; },
    get bubbleScale() { return bubbleScale; },
    rebuildPanel:     function(grids) { buildPanel(grids); },
    createBubble:     createBubble,
    lineColor:        lineColor,
    removeDimChains:  removeDimChains,
    buildDimChains:   function(grids, env) { buildDimChains(grids, env); },
    LINE_OVERSHOOT_MIN:   LINE_OVERSHOOT_MIN,
    LINE_OVERSHOOT_RATIO: LINE_OVERSHOOT_RATIO,
    applyStoreyBandVisibility: applyStoreyBandVisibility,
    clearStoreyBandVisibility: clearStoreyBandVisibility
  };

  // ── A grid move saved by an earlier version (SPEC_MOVE_GRID §11, W-GRID-SAVED-MOVES) ──
  // Nothing here makes such a move any more; the timeline still steps one back and forth.

  /** Move what draws the cascaded elements (visual sync with DB): a slot of a batch, an instance, or an object of its own (a mesh, and the plan's footprint of it).
   *  An instance hidden by zero scale keeps its true matrix in _origMatrix (helpers.js, dlod.js, ghostglass.js): that one moves too.
   *  direction: +1 = apply (forward), -1 = revert (undo) */
  function moveSceneMeshes(moves, direction) {
    if (!A.scene) return;
    // Build guid→delta map in IFC coords
    var deltas = {};
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i];
      deltas[m.guid] = {
        dx: (m.newX - m.oldX) * direction,
        dy: (m.newY - m.oldY) * direction
      };
    }
    // ifc2three: dx_ifc → dx_three, dy_ifc → -dz_three
    var drawn = {}, m4 = new THREE.Matrix4();
    var moveSlots = function(obj, meta, slotOf) {
      var hit = false;
      meta.forEach(function(e, i) {
        var d = deltas[e.guid];
        if (!d) return;
        if (e._origMatrix) { e._origMatrix.elements[12] += d.dx; e._origMatrix.elements[14] -= d.dy; }
        obj.getMatrixAt(slotOf(e, i), m4);
        m4.elements[12] += d.dx; m4.elements[14] -= d.dy;
        obj.setMatrixAt(slotOf(e, i), m4);
        drawn[e.guid] = hit = true;
      });
      if (hit) { obj.boundingBox = null; obj.boundingSphere = null; if (obj.instanceMatrix) obj.instanceMatrix.needsUpdate = true; }   // culling and picking measure it again
    };
    A.scene.traverse(function(obj) {
      if (obj.isBatchedMesh) { moveSlots(obj, (A._batchMeta && A._batchMeta[obj.id]) || [], function(e) { return e.slotId; }); return; }
      if (obj.isInstancedMesh) { moveSlots(obj, (A._instanceMeta && A._instanceMeta[obj.id]) || [], function(e, i) { return i; }); return; }
      var d = (obj.isMesh || obj.isLine) && obj.userData && deltas[obj.userData.guid];
      if (!d) return;
      obj.position.x += d.dx;
      obj.position.z -= d.dy;
      if (!obj.matrixAutoUpdate) obj.updateMatrix();
      drawn[obj.userData.guid] = true;
    });
    log('§GRID_REPLAY_SCENE drawn_moved=' + Object.keys(drawn).length + ' elements=' + Object.keys(deltas).length +
        ' direction=' + (direction > 0 ? 'forward' : 'revert'));
  }

  /** Shift a grid line + its bubbles by an IFC delta along its axis */
  function shiftLine(label, axis, delta) {
    var entry = lineMeshes[label];
    if (!entry) return;

    var dx = 0, dz = 0;
    if (axis === 'X') { dx = delta; } else { dz = -delta; }

    // Update line geometry
    var posAttr = entry.line.geometry.getAttribute('position');
    var arr = posAttr.array;
    arr[0] += dx; arr[2] += dz;
    arr[3] += dx; arr[5] += dz;
    posAttr.needsUpdate = true;

    entry.v0.x += dx; entry.v0.z += dz;
    entry.v1.x += dx; entry.v1.z += dz;
    entry.line.userData.gridPos += delta;

    // Shift bubbles
    if (gridGroup) {
      gridGroup.traverse(function(obj) {
        if (obj.isSprite && obj.userData.gridLabel === label) {
          obj.position.x += dx;
          obj.position.z += dz;
        }
      });
    }
  }

  /** One step of the timeline over a saved GRID_MOVE: the elements first (plans open or not), then the line and its figures when the plans are open.
   *  cascade: [{guid, oldX, oldY, newX, newY}] from the op; direction: +1 = redo, -1 = undo. */
  A.replayGridMove = function(axis, label, targetPos, cascade, direction) {
    cascade = cascade || [];
    cascade.forEach(function(cm) {
      try {
        DictSave.update(A.db, 'element_transforms', { center_x: direction > 0 ? cm.newX : cm.oldX, center_y: direction > 0 ? cm.newY : cm.oldY }, { guid: cm.guid });
      } catch (e) { log('§REPLAY_PERSIST_ERR guid=' + cm.guid + ' ' + e.message); }
    });
    if (cascade.length) moveSceneMeshes(cascade, direction);
    var lines = active && gridData && (axis === 'X' ? gridData.xLines : axis === 'Y' ? gridData.yLines : null);
    var line = lines && lines.find(function(l) { return l.label === label; });
    if (line) {
      var delta = targetPos - line.position;
      shiftLine(label, axis, delta);
      if (line.rawPosition !== undefined) line.rawPosition += delta;   // the figures of an inferred grid are read from it
      line.position = targetPos;
      buildPanel(gridData);
      if (gridGroup && envCache) { removeDimChains(); buildDimChains(gridData, envCache); }
      if (window.CostPanel) CostPanel.refresh(A, gridData);
    }
    A.markDirty();
    log('§GRID_REPLAY label=' + label + ' axis=' + axis + ' direction=' + direction + ' elements=' + cascade.length + ' line=' + (line ? targetPos.toFixed(3) : 'plans closed or no such line'));
  };

  // The grid rules, shared with the line finder and the scissors; Settings edits (json_grid_rules) apply.
  var rulesUrl = 'grid_rules.json?v=0966a8b4';
  (typeof window.loadJsonWithOverrides === 'function' ? window.loadJsonWithOverrides(rulesUrl, 'json_grid_rules') : fetch(rulesUrl).then(function(resp) {
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    return resp.json();
  })).then(function(json) {
    window._gridRules = json;
    log('§GRID_RULES loaded — shared to window._gridRules');
  }).catch(function(e) { log('§GRID_RULES WARN: could not load grid_rules.json — ' + e.message); });

  // Clamp bubble sizes on every camera change (zoom/pan in ortho views)
  A.controls.addEventListener('change', clampBubbleScales);

  // Wire GridScissors if available (adaptive grids at cut plane)
  if (typeof GridScissors !== 'undefined' && GridScissors.init) {
    GridScissors.init(A, A._gridOverlayState);
    log('§GRID_INIT GridScissors wired');
  }

  log('§GRID_INIT ready');
}

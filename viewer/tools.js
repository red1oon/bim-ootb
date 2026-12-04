// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// tools.js — X-Ray, wireframe, section cut, screenshot, fullscreen, theme, 4D/5D export
function setupTools(A) {
  // §S260c: Ground Y calculation — shared by shadow + night mode
  // Strategy: find the ground-floor slab by storey name, fall back to lowest-storey largest slab.
  // Never picks roof/upper slabs. Ground = bottom face of the GF slab.
  A._calcGroundY = function() {
    // §S285: city mode anchors every building's ground floor to y=0 (offZ = modelOffset.z
    // - arcGroundZ in city.js). The per-building slab probe below uses the old
    // (z - modelOffset.z) convention, which would place the shadow/night ground plane at
    // the wrong height → buildings float above it. In city mode the plane is just y=0.
    if (A.CITY_URL) {
      if (A.ground) A.ground.position.y = 0;
      console.log('§GROUND_Y city y=0 (ground-anchored)');
      return;
    }
    if (!A.db || !A.ground) return;
    var _gLvl = 0, _gSrc = '?';
    try {
      // §GROUND_CIVIL (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §FB ground): a model holding civil disciplines
      // (codes = rates.js SEQUENCE_CIVIL keys, the viewer's one civil list) takes Step 4 directly. Steps 1-3 are
      // BUILDING rules: a bridge merged into a road has a "Level 1" slab at 56.58 m that buried 1,394 road pieces
      // under the Night/Shadow ground plane; Step 4 over all elements = 43.46 m, below the road (p2 51.74).
      // Fleet: 0 civil-discipline rows in every buildings/*.db → gate false → Steps 1-3 unchanged.
      if (window.SEQUENCE_CIVIL) {
        var _cq = A.db.exec("SELECT COUNT(*) FROM elements_meta WHERE discipline IN ('" + Object.keys(window.SEQUENCE_CIVIL).join("','") + "')");
        var _cn = (_cq.length && _cq[0].values[0][0]) || 0;
        if (_cn > 0) { _gSrc = 'civil'; console.log('§GROUND_CIVIL civilRows=' + _cn + ' → p2-bottom over all elements (building slab steps skipped)'); }
      }
      // §CIVIL_REF_LOOK G1 (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md, user 2026-10-06: "our new ground level will be
      // using the new one. Old is default in lieu of such ground terrain IFC"): a civil model carrying an EARTHWORK terrain
      // solid sets the plane at the earthworks' lowest TRUE vertex (center_z + local min z — center is the vertex centroid,
      // so center − bbox/2 is off by ~1 m, §W.2). Only rotation_x/y = 0 (a Z-rotation keeps heights). No terrain → Step 4.
      if (_gSrc === 'civil') {
        try {
          var _ew = A.db.exec("SELECT t.center_z, t.rotation_x, t.rotation_y, i.geometry_hash FROM elements_meta m JOIN element_transforms t ON t.guid=m.guid" +
            " JOIN element_instances i ON i.guid=m.guid WHERE m.discipline='EARTHWORK' AND i.geometry_hash IS NOT NULL");
          var _ewRows = _ew.length ? _ew[0].values : [], _ewMin = Infinity, _ewN = 0;
          for (var _ei = 0; _ei < _ewRows.length; _ei++) {
            var _er = _ewRows[_ei]; if (_er[1] || _er[2]) continue;
            var _gdb = A.db, _gr = _gdb.exec('SELECT vertices FROM component_geometries WHERE geometry_hash = ?', [_er[3]]);
            if ((!_gr.length || !_gr[0].values.length) && A.libDb && A.libDb !== A.db) _gr = A.libDb.exec('SELECT vertices FROM component_geometries WHERE geometry_hash = ?', [_er[3]]);
            var _blob = _gr.length && _gr[0].values.length ? _gr[0].values[0][0] : null;
            if (!_blob || _blob.byteLength < 12) continue;
            var _v = new Float32Array(_blob.buffer.slice(_blob.byteOffset, _blob.byteOffset + (_blob.byteLength - _blob.byteLength % 4)));
            var _lz = Infinity; for (var _k = 2; _k < _v.length; _k += 3) if (_v[_k] < _lz) _lz = _v[_k];
            if (isFinite(_lz)) { _ewMin = Math.min(_ewMin, _er[0] + _lz); _ewN++; }
          }
          if (_ewN) { _gLvl = _ewMin; _gSrc = 'earthwork-bottom'; console.log('§GROUND_EARTHWORK terrain=' + _ewN + ' bottom=' + _ewMin.toFixed(2) + ' (true mesh, replaces p2-bottom)'); }
        } catch (eEw) { console.log('§GROUND_EARTHWORK_SKIP ' + eEw.message); }
      }
      // Step 1: Try storey name matching for ground floor slabs.
      // §GROUND_Y_LOWEST_GF (2026-07-17): among the largest few GF-named slabs, take the LOWEST,
      // not simply the largest-area one. A "ground floor" name can appear at multiple elevations
      // in federated / mixed-datum models — BimWhale_Advanced's "Level 1" slabs sit at z=27.85,
      // two-thirds up a building spanning -8..46, so the old largest-area pick placed the ground
      // plane mid-building and the model rendered half-buried (user-reported). Ground = the LOWEST
      // floor plate bearing a ground-floor name. Mirrors Step 2's lowest-of-top5 selection, just
      // scoped to the storey-name filter; identical result for normal buildings (their GF plate is
      // both largest AND lowest), only differs — correctly — in the mixed-datum case.
      var gfNames = "('Ground Floor','Ground','First Floor','1st Floor','Level 0','Level 00','Level 1','GF','L0','L00','L1','00','0','1F','EG','Erdgeschoss','Storey 1','Plan 1','VÅN 1','VÅNING 1','1. OG','Rez-de-chaussée','RC','Planta Baja','PB','Piso 0','Begane grond','BG','GROUND FLOOR LEVEL','Ground Lev','Aras Tanah','u.etg')";
      var zr = _gSrc !== '?' ? [] : A.db.exec(
        "SELECT t.center_z - t.bbox_z/2 AS bottom, t.bbox_x * t.bbox_y AS area, t.center_z, m.storey " +
        "FROM element_transforms t JOIN elements_meta m ON t.guid=m.guid " +
        "WHERE m.ifc_class='IfcSlab' AND t.bbox_z IS NOT NULL AND t.bbox_z < 1.0 " +
        "AND t.bbox_x IS NOT NULL AND t.bbox_y IS NOT NULL " +
        "AND m.storey IN " + gfNames + " ORDER BY area DESC LIMIT 5"
      );
      if (zr.length && zr[0].values.length > 0) {
        var gfBottom = null, gfCz = Infinity, gfStorey = '';
        for (var gi = 0; gi < zr[0].values.length; gi++) {
          var gfr = zr[0].values[gi];
          if (gfr[2] < gfCz) { gfCz = gfr[2]; gfBottom = gfr[0]; gfStorey = gfr[3]; }
        }
        if (gfBottom !== null) { _gLvl = gfBottom; _gSrc = 'gf-storey-slab(' + gfStorey + ')'; }
      }

      // Step 2: If no storey match, find ground-level slab.
      // §S260c: Strategy — get the top 5 largest slabs (floor plates), then pick the one
      // with the lowest center_z. Large slabs exist at every level; the lowest is most
      // likely ground. This avoids false positives from upper-floor slabs that happen
      // to be slightly larger than the GF slab.
      if (_gSrc === '?') {
        zr = A.db.exec(
          "SELECT t.center_z - t.bbox_z/2 AS bottom, t.bbox_x * t.bbox_y AS area, t.center_z, m.storey " +
          "FROM element_transforms t JOIN elements_meta m ON t.guid=m.guid " +
          "WHERE m.ifc_class='IfcSlab' AND t.bbox_z IS NOT NULL AND t.bbox_z < 1.0 " +
          "AND t.bbox_x IS NOT NULL AND t.bbox_y IS NOT NULL " +
          "ORDER BY area DESC LIMIT 5"
        );
        if (zr.length && zr[0].values.length > 0) {
          // Among the top 5 largest slabs, pick the one with lowest center_z
          var bestBottom = null, bestCz = Infinity;
          for (var si = 0; si < zr[0].values.length; si++) {
            var row = zr[0].values[si];
            if (row[2] < bestCz) { bestCz = row[2]; bestBottom = row[0]; _gSrc = 'lowest-of-top5(' + row[3] + ')'; }
          }
          if (bestBottom !== null) _gLvl = bestBottom;
        }
      }

      // §GROUND_DOOR_CHECK (Z24, 2026-09-28, red1 HITOS "ground level is miscalculated"): the picked slab must be one the picked
      // storey's own doors stand on. The storey's door-sill mode (0.25 m bins of door bbox bottoms) BELOW the picked slab by more than
      // the slab-thickness bound (1.0 m, the same bound the slab filter uses) = the name bucket bled a higher slab into the storey
      // (HITOS: u.etg slabs at 27.6-28.0 = 1.etg's own level; its 62 doors stand at 24.25). Then ground = the largest slab of that
      // storey whose bottom lies within one slab-thickness below the door level. Fleet (sqlite3, 10 buildings): only HITOS changes
      // (27.63 -> 24.15); Clinic/Duplex/HHS/Hospital/JKR/LTU/Terminal/Castle/SampleHouse keep their value.
      var _gStorey = (/\((.*)\)$/.exec(_gSrc) || [])[1];
      if (_gStorey && _gSrc !== '?') {
        var _gSq = "'" + _gStorey.replace(/'/g, "''") + "'";
        var _dz = A.db.exec("SELECT ROUND((t.center_z - t.bbox_z/2)*4)/4.0 AS b, COUNT(*) AS n FROM element_transforms t JOIN elements_meta m ON t.guid=m.guid " +
          "WHERE m.ifc_class='IfcDoor' AND t.bbox_z IS NOT NULL AND m.storey=" + _gSq + " GROUP BY b ORDER BY n DESC, b ASC LIMIT 1");
        var _dm = (_dz.length && _dz[0].values.length) ? _dz[0].values[0] : null, _dChk = 'no doors';
        if (_dm) {
          _dChk = 'doorMode=' + _dm[0].toFixed(2) + ' (' + _dm[1] + ' doors)';
          if (_dm[0] < _gLvl - 1.0) {
            var _ds = A.db.exec("SELECT t.center_z - t.bbox_z/2 AS bottom, t.bbox_x * t.bbox_y AS area FROM element_transforms t JOIN elements_meta m ON t.guid=m.guid " +
              "WHERE m.ifc_class='IfcSlab' AND t.bbox_z IS NOT NULL AND t.bbox_z < 1.0 AND t.bbox_x IS NOT NULL AND t.bbox_y IS NOT NULL AND m.storey=" + _gSq + " " +
              "AND (t.center_z - t.bbox_z/2) BETWEEN " + (_dm[0] - 1.0) + " AND " + _dm[0] + " ORDER BY area DESC LIMIT 1");
            if (_ds.length && _ds[0].values.length) { _dChk += ' below picked ' + _gLvl.toFixed(2) + ' -> slab under the doors ' + _ds[0].values[0][0].toFixed(2) + ' (area ' + _ds[0].values[0][1].toFixed(0) + ')'; _gLvl = _ds[0].values[0][0]; _gSrc += '+doors'; }
            else _dChk += ' below picked, no slab under them — kept';
          } else _dChk += ' consistent';
        }
        console.log('§GROUND_DOOR_CHECK storey=' + _gStorey + ' ' + _dChk);
      }

      // Step 3: Fallback — average bottom of all elements on named ground floor
      if (_gSrc === '?') {
        zr = A.db.exec("SELECT AVG(t.center_z - COALESCE(t.bbox_z/2, 0)) FROM element_transforms t JOIN elements_meta m ON t.guid=m.guid WHERE m.storey='Ground Floor'");
        if (zr.length && zr[0].values[0][0] != null) { _gLvl = zr[0].values[0][0]; _gSrc = 'GF-avg'; }
      }

      // Step 4: Last resort — lowest element bottoms, stray-robust.
      // §GROUND_ROBUST (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §M): only models with no slab /
      // storey match reach here (roads, MEP-only). MIN(center_z) let a handful of strays set the plane:
      // JELAPANG road bottoms 51–79 m, 16 lighting strays down to −18 m → plane at −11 m, road ~62 m
      // above it. Take the 2nd percentile of element BOTTOMS instead (≥50 elements; else MIN as before).
      if (_gSrc === '?' || _gSrc === 'civil') {
        zr = A.db.exec('SELECT center_z - COALESCE(bbox_z, 0) / 2 FROM element_transforms WHERE center_z IS NOT NULL ORDER BY 1');
        var _zb = (zr.length ? zr[0].values : []).map(function(r) { return r[0]; });
        if (_zb.length >= 50) {
          _gLvl = _zb[Math.floor(_zb.length * 0.02)]; _gSrc = 'p2-bottom';
          console.log('§GROUND_ROBUST n=' + _zb.length + ' min=' + _zb[0].toFixed(2) + ' p2=' + _gLvl.toFixed(2) +
            ' below_p2=' + _zb.filter(function(z) { return z < _gLvl; }).length + ' below_min+1m=' + _zb.filter(function(z) { return z < _zb[0] + 1; }).length);
        } else if (_zb.length) {
          _gLvl = _zb[0]; _gSrc = 'min-bottom';
        }
      }
      var p = A.ifc2three(0, 0, _gLvl);
      A.ground.position.y = p.y;
      // §CPE_GHOST_GROUND: the plane's own IFC datum, published so the buildup can ask "is anything
      // placed at or above the ground yet?" against the SAME number that positioned the plane. A
      // second, independently-derived ground height would be a way for the ghost to disagree with
      // what it is ghosting.
      A.groundIfcZ = _gLvl;
      console.log('§GROUND_Y src=' + _gSrc + ' z=' + _gLvl.toFixed(2) + ' y=' + p.y.toFixed(2));
    } catch(e) { console.warn('§GROUND_Y error', e); }
  };

  // §S280g: Ground texture engine — config-driven (ground_config.json), selectable in the
  // Palette/Sunglass panel. Default applies when Shadow is turned ON. Static photo on the
  // existing ground plane → zero per-frame cost. See docs/GROUND_SHADOW_BAKING.md §2.A.
  // §GROUND_DETAIL (2026-08-16, user: "suggest something about the ground surface material. It is
  // not that realistic"): the ground was a single 1k diffuse tiled 64x over the 50km plane —
  // ~0.8m per texel underfoot, no normal/roughness response, visible 780m tiling. Three additions,
  // all data-driven from this config: (1) matching Poly Haven nor_gl/rough 1k maps per option
  // (same CC0 source the diffuse came from — textures/ground/NOTICE.txt) so sunlight shows
  // relief; (2) a fine second sample of the SAME diffuse multiplied in as luminance detail
  // (~3m tile; detailMean is the diffuse's measured LINEAR luminance mean — §TRINORM_LINEAR
  // lesson, never normalize by sRGB means — so the multiply is brightness-neutral);
  // (3) a §PHOTO_PAINT-style two-scale blotch (90m patch + 7m freckle, subtle 0.86..1.10) to
  // break the tile repetition. (2)+(3) live in one onBeforeCompile on the ground material
  // (_installGroundShader below).
  A._groundCfgDefault = {
    default: 'grass', repeat: 64, anisotropy: 8,
    options: [
      { key: 'none',  label: 'None',  src: null },
      { key: 'grass', label: 'Grass', src: 'textures/ground/grass_1k.jpg', nor: 'textures/ground/grass_nor_1k.jpg', rough: 'textures/ground/grass_rough_1k.jpg', detailMean: 0.1262 },
      { key: 'earth', label: 'Earth', src: 'textures/ground/earth_1k.jpg', nor: 'textures/ground/earth_nor_1k.jpg', rough: 'textures/ground/earth_rough_1k.jpg', detailMean: 0.1599 },
      { key: 'paved', label: 'Paved', src: 'textures/ground/paved_1k.jpg', nor: 'textures/ground/paved_nor_1k.jpg', rough: 'textures/ground/paved_rough_1k.jpg', detailMean: 0.1629 }
    ]
  };
  A._groundConfig = null;
  A._groundTexCache = {};        // key -> THREE.Texture (lazy, cached after first load)
  A._groundTexKey = 'none';      // active option
  A._groundUserPicked = false;   // true once user clicks a Ground option (suppresses auto-default)
  A._groundSolidColor = 0x222233;// last mode-intended flat color (for 'none' / night dimming)

  A._loadGroundConfig = function() {
    if (A._groundConfig) return Promise.resolve(A._groundConfig);
    return fetch('ground_config.json?v=3b6a7ad9')
      .then(function(r) { return r.json(); })
      .then(function(j) { A._groundConfig = j; return j; })
      .catch(function(e) {
        console.warn('§GROUND_CFG fallback (fetch failed: ' + (e && e.message) + ')');
        A._groundConfig = A._groundCfgDefault; return A._groundConfig;
      });
  };

  // Set ground flat color, but respect an active photo texture: color MULTIPLIES the map,
  // so keep it white (photo true) and only dim — never blacken — for night-dark targets.
  //
  // §GROUND_ALBEDO (bim-compiler prompts/PHOTOREAL_STILL_RENDER.md §GROUND_DARK_RETHINK idea 1,
  // 2026-07-28) — Witness: W-GROUND-ALBEDO. White here is the multiplicative IDENTITY, not a
  // ceiling: `diffuseColor = diffuse * map`, `diffuse` is a plain vec3 uniform and THREE.Color is
  // not clamped to 1, so a value above 1 raises the ground's ALBEDO. That matters because the
  // ground map's own measured linear-average luminance is 0.155 (paved_1k.jpg = Poly Haven
  // concrete_floor_01) while every Layer-3 material texture is renormalized to ~1.0 by its
  // TRIPLANAR_MAT.normFactor — so the ground is ~5.5x darker in albedo than the wall standing on
  // it, on top of the 9.5x from the 6-degree dusk sun. 0.155 is asphalt; the scene wants a plaza
  // (real dry concrete is 0.25-0.40).
  //
  // WHY A GAIN AND NOT MORE FILL LIGHT — this is the whole point, and both previous attempts got
  // it backwards. The emissive add (§PHOTO_GROUND_WHITE_REVERTED) and the hemi/ambient boost
  // (§PHOTO_CONTRAST_DIALBACK, 1.6/1.3 -> 1.25/1.15) are ADDITIVE: they add the same constant to
  // lit and shadowed pixels, so the shadow's contrast RATIO collapses — that is "Shadows? None on
  // the ground", reported both times. Albedo is MULTIPLICATIVE: lit and shadowed ground scale by
  // the SAME factor, so lit/shadow is algebraically unchanged (exactly, pre-tonemap; ACES then
  // compresses the top end, which softens the high values but never flattens the ratio).
  // Default 1.0 — navigation and day render byte-identical to before; only the photoshoot lifts it.
  A._groundAlbedoGain = 1.0;
  A._setGroundColor = function(hex) {
    if (!A.ground) return;
    A._groundSolidColor = hex;   // remember the mode's intended flat color (for 'none')
    var hasMap = A._groundTexKey && A._groundTexKey !== 'none';
    // §GROUND_NOMAP_ALBEDO (2026-09-28, diagnostic press red1 …549015779: §METER_STATE ground=ffffff gain=2.30 map=0 groundShare=0.777):
    // the white x gain branch is only right when the map IS on the material (diffuse = colour x map, map mean ~0.16). Before the
    // texture has loaded the ground drew white x 2.3 = albedo 2.3 (reflects more than it receives), the meter exposed for it and
    // the building went black. Intended-but-unloaded map -> the map's own measured mean albedo (opt.detailMean, else 0.16) x gain,
    // flat; applyTex re-calls this when the texture lands.
    if (hasMap && !A.ground.material.map) {
      var sum0 = (hex & 0xff) + ((hex >> 8) & 0xff) + ((hex >> 16) & 0xff);
      if (sum0 < 0x60) A.ground.material.color.setHex(0x555566);
      else { var cfg0 = A._groundConfig || A._groundCfgDefault, op0 = ((cfg0 && cfg0.options) || []).filter(function(o) { return o.key === A._groundTexKey; })[0];
        var m0 = (op0 && op0.detailMean) || A._groundDetailMean || 0.16, g0 = A._groundAlbedoGain || 1; A.ground.material.color.setRGB(m0 * g0, m0 * g0, m0 * g0); }
      console.log('§GROUND_NOMAP_ALBEDO key=' + A._groundTexKey + ' map not loaded yet -> flat albedo ' + A.ground.material.color.r.toFixed(3));
    } else if (hasMap) {
      var sum = (hex & 0xff) + ((hex >> 8) & 0xff) + ((hex >> 16) & 0xff);
      A.ground.material.color.setHex(sum < 0x60 ? 0x555566 : 0xffffff);  // dim at night, else true
      // multiplyScalar, never a >1 hex: setHex runs the sRGB->linear transfer, so scaling AFTER it
      // is unambiguous linear gain. Only lifts the photo-true (white) branch — the night-dim
      // branch stays dim, since a dark ground at night is deliberate, not the complaint.
      var g = A._groundAlbedoGain;
      if (g && g !== 1.0 && sum >= 0x60) A.ground.material.color.multiplyScalar(g);
    } else {
      A.ground.material.color.setHex(hex);
    }
    A.ground.material.needsUpdate = true;
  };

  // §GROUND_DETAIL shader patch — installed ONCE on the ground material; #ifdef USE_MAP so the
  // 'none' (map=null) compile is untouched. Plain property for the shader ref, never userData
  // (§TRIPLANAR_CLONE_BOMB). detailMean is re-pushed on every texture switch from live state, so
  // a silent recompile self-heals exactly like §TRIPLANAR_RECOMPILE_FIX.
  A._groundDetailMean = 0.16;
  A._installGroundShader = function() {
    var mat = A.ground && A.ground.material;
    if (!mat || mat._groundShaderInstalled) return;
    mat._groundShaderInstalled = true;
    mat.onBeforeCompile = function(shader) {
      shader.uniforms.uGndDetailMean = { value: A._groundDetailMean };
      shader.uniforms.uGndDetailStr = { value: 0.5 };
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', [
          '#include <common>',
          'uniform float uGndDetailMean;',
          'uniform float uGndDetailStr;'
        ].join('\n'))
        .replace('#include <map_fragment>', [
          '#include <map_fragment>',
          '#ifdef USE_MAP',
          '{',
          // fine second sample of the same diffuse: ~3m tile (base tile 50000/64 = 781m, x256).
          // Luminance-only, normalized by the texture's measured LINEAR mean -> brightness-neutral.
          '  vec3 gndD = texture2D(map, vMapUv * 256.0).rgb;',
          '  float gndLum = dot(gndD, vec3(0.2126, 0.7152, 0.0722)) / max(uGndDetailMean, 1e-4);',
          '  diffuseColor.rgb *= mix(1.0, gndLum, uGndDetailStr);',
          // two-scale blotch to break the 781m tiling: 90m weathering patch + 7m freckle, subtle.
          '  vec2 gndM = vMapUv * 781.25;',
          '  float gndPa = fract(sin(dot(floor(gndM / 90.0), vec2(12.9898, 78.233))) * 43758.5453);',
          '  float gndPb = fract(sin(dot(floor(gndM / 7.0), vec2(39.201, 61.789))) * 24634.6345);',
          '  float gndB = mix(gndPa, gndPb, 0.35);',
          '  diffuseColor.rgb *= mix(vec3(0.86, 0.86, 0.85), vec3(1.10, 1.09, 1.06), gndB);',
          '}',
          '#endif'
        ].join('\n'));
      mat._groundShader = shader;
      shader.uniforms.uGndDetailMean.value = A._groundDetailMean;
    };
    mat.needsUpdate = true;
  };

  A._applyGroundTexture = function(key) {
    if (!A.ground) return;
    A._groundTexKey = key;
    var cfg = A._groundConfig || A._groundCfgDefault;
    var opt = (cfg.options || []).filter(function(o) { return o.key === key; })[0];
    if (!opt || !opt.src) {                 // 'none' → clear map, restore flat color
      A.ground.material.map = null;
      A.ground.material.normalMap = null;
      A.ground.material.roughnessMap = null;
      A.ground.material.needsUpdate = true;
      A._setGroundColor(A._groundSolidColor);
      console.log('§GROUND_MAP key=none map=cleared color=0x' + A._groundSolidColor.toString(16));
      if (A._refreshGroundBtns) A._refreshGroundBtns();
      if (A.markDirty) A.markDirty();
      return;
    }
    var repeat = cfg.repeat || 64, aniso = cfg.anisotropy || 8;
    // §GROUND_DETAIL: nor/rough are linear data maps — same wrap/repeat as the diffuse, NO
    // SRGBColorSpace (that transfer is for colour only; §TRINORM_LINEAR class of mistake).
    function _dataTex(cacheKey, src, cb) {
      if (!src) { cb(null); return; }
      if (A._groundTexCache[cacheKey]) { cb(A._groundTexCache[cacheKey]); return; }
      new THREE.TextureLoader().load(src, function(t) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(repeat, repeat);
        try { t.anisotropy = Math.min(aniso, A.renderer.capabilities.getMaxAnisotropy()); } catch(e) {}
        A._groundTexCache[cacheKey] = t; cb(t);
      }, undefined, function() { console.warn('§GROUND_MAP data-map load FAIL ' + src); cb(null); });
    }
    function applyTex(tex) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeat, repeat);
      if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
      else if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
      try { tex.anisotropy = Math.min(aniso, A.renderer.capabilities.getMaxAnisotropy()); } catch(e) {}
      A._installGroundShader();
      A.ground.material.map = tex;
      A._groundDetailMean = opt.detailMean || 0.16;
      if (A.ground.material._groundShader) A.ground.material._groundShader.uniforms.uGndDetailMean.value = A._groundDetailMean;
      _dataTex(key + ':nor', opt.nor, function(nt) {
        A.ground.material.normalMap = nt;
        _dataTex(key + ':rough', opt.rough, function(rt) {
          A.ground.material.roughnessMap = rt;
          A._setGroundColor(A._groundSolidColor);  // photo true (or dimmed at night)
          A.ground.material.needsUpdate = true;
          A.ground.visible = true;                 // preview even if shadow is off
          A._calcGroundY();
          console.log('§GROUND_MAP key=' + key + ' src=' + opt.src + ' repeat=' + repeat + ' aniso=' + (tex.anisotropy || 0) +
            ' nor=' + (nt ? 'ok' : 'none') + ' rough=' + (rt ? 'ok' : 'none') + ' detailMean=' + A._groundDetailMean);
          if (A._refreshGroundBtns) A._refreshGroundBtns();
          if (A.markDirty) A.markDirty();
        });
      });
    }
    if (A._groundTexCache[key]) { applyTex(A._groundTexCache[key]); return; }
    var loader = new THREE.TextureLoader();
    loader.load(opt.src, function(tex) { A._groundTexCache[key] = tex; applyTex(tex); },
      undefined, function() { console.warn('§GROUND_MAP load FAIL key=' + key + ' src=' + opt.src); });
  };

  // Public: pick a ground texture by key (Palette panel buttons call this).
  A.setGroundTexture = function(key) {
    A._groundUserPicked = (key != null);
    A._loadGroundConfig().then(function() { A._applyGroundTexture(key); });
  };

  // Apply config default (called when Shadow turns ON, unless user already picked).
  A.applyDefaultGroundTexture = function() {
    A._loadGroundConfig().then(function(cfg) {
      if (A._groundUserPicked) return;
      A._applyGroundTexture(cfg.default || 'grass');
    });
  };

  // Wireframe
  A.wireOn = false;
  A.toggleWireframe = function() {
    A.wireOn = !A.wireOn;
    const btn = document.getElementById('wire-btn');
    btn.style.background = A.wireOn ? '#4fc3f7' : '#444';
    btn.style.color = A.wireOn ? '#000' : '#fff';
    A.collectMeshes(o => o.isMesh).forEach(obj => {
      obj.material.wireframe = A.wireOn;
      obj.material.needsUpdate = true;
    });
    if (A.markDirty) A.markDirty();
  };

  // X-Ray — transparent blending on all materials
  // §S271b: Optimized — update unique materials via _matCache, disable sortObjects during X-Ray.
  A.xrayOn = false;
  A.toggleXray = function() {
    A.xrayOn = !A.xrayOn;
    var cache = A._matCache || {};
    var keys = Object.keys(cache);
    if (keys.length) {
      for (var i = 0; i < keys.length; i++) {
        var mat = cache[keys[i]];
        if (!mat) continue;
        if (A.xrayOn) {
          mat._origTransparent = mat.transparent;
          mat._origOpacity = mat.opacity;
          mat._origSide = mat.side;
          mat.transparent = true;
          mat.opacity = 0.3;
          mat.side = THREE.DoubleSide;
        } else {
          // §XRAY_RESTORE_USERDATA_FIX: mat._origTransparent/_origOpacity/_origSide are only
          // captured for materials that already existed in _matCache at the moment xray turned ON
          // (the loop above). A material first created WHILE xray was already active
          // (streaming.js:850 sets opacity=0.3 unconditionally at creation time, no _orig* ever
          // recorded for it) restored here to the hardcoded default (opaque, FrontSide) instead of
          // its real material — permanently flattening any such material transparent (e.g. glass)
          // opaque for the rest of the session, since it then sits cached in A._matCache and is
          // reused for every future element sharing the same cacheKey. streaming.js:848-849 already
          // records the true per-material value in userData.origOpacity/origSide for EVERY material
          // at creation time, xray-on-or-not — prefer that over the hardcoded default.
          var _ud = mat.userData || {};
          mat.transparent = mat._origTransparent !== undefined ? mat._origTransparent
            : (_ud.origOpacity !== undefined ? _ud.origOpacity < 1.0 : false);
          mat.opacity = mat._origOpacity !== undefined ? mat._origOpacity
            : (_ud.origOpacity !== undefined ? _ud.origOpacity : 1);
          mat.side = mat._origSide !== undefined ? mat._origSide
            : (_ud.origSide !== undefined ? _ud.origSide : THREE.FrontSide);
        }
        mat.needsUpdate = true;
      }
    }
    if (!keys.length && A.scene) {
      A.scene.traverse(function(obj) {
        if (!obj.isMesh || !obj.material) return;
        var m = obj.material;
        if (A.xrayOn) {
          m._origTransparent = m.transparent;
          m._origOpacity = m.opacity;
          m._origSide = m.side;
          m.transparent = true; m.opacity = 0.3; m.side = THREE.DoubleSide;
        } else {
          // Same §XRAY_RESTORE_USERDATA_FIX as above, applied to the scene.traverse fallback path.
          var _mud = m.userData || {};
          m.transparent = m._origTransparent !== undefined ? m._origTransparent
            : (_mud.origOpacity !== undefined ? _mud.origOpacity < 1.0 : false);
          m.opacity = m._origOpacity !== undefined ? m._origOpacity
            : (_mud.origOpacity !== undefined ? _mud.origOpacity : 1);
          m.side = m._origSide !== undefined ? m._origSide
            : (_mud.origSide !== undefined ? _mud.origSide : THREE.FrontSide);
        }
        m.needsUpdate = true;
      });
    }
    if (A.renderer) A.renderer.sortObjects = !A.xrayOn;
    if (A.markDirty) A.markDirty();
    A.status.textContent = A.xrayOn ? 'X-Ray ON' : 'X-Ray OFF';
    console.log('§XRAY on=' + A.xrayOn + ' mats=' + (keys.length || 'scene'));
  };

  // Alt+Z 3-state cycle: Off → X-Ray → Bbox(ghost) → Off. Replaces the old separate Alt+X
  // (deleted — X-Ray and Bbox are mutually exclusive views of the same "see through" concept,
  // no reason both could be on independently). toggleGhostXray lives in the lazy-loaded
  // navigate_find.js — same load-on-demand fallback as the old Alt+X handler used.
  A.cycleXrayBboxMode = function() {
    if (A.walkModeActive) A._walkXrayUserChanged = true;   // §WALK_XRAY_AUTO: a choice made during Walk is kept at stop
    // §XRAY_CYCLE_PENDING (W-FIELD-OPS): Bbox lives in lazy navigate_find.js. A second tap while it is still loading read
    // "ghost off" and went Off→X-Ray, then the late load switched Bbox on as well (X-Ray + Bbox together). A pending Bbox
    // counts as Bbox, and queued toggles run in tap order once the module is in.
    var _ghostNow = typeof window.ghostXrayOn === 'function' && window.ghostXrayOn();
    var ghostOn = ((A._ghostPending || 0) % 2 === 1) ? !_ghostNow : _ghostNow;   // effective state once queued toggles land
    var _toggleGhost = function() {
      if (typeof window.toggleGhostXray === 'function') window.toggleGhostXray();
      else if (A.loadNavigate) { A._ghostPending = (A._ghostPending || 0) + 1;
        A.loadNavigate().then(function() { A._ghostPending--; if (window.toggleGhostXray) window.toggleGhostXray(); }); }
    };
    if (!A.xrayOn && !ghostOn) {
      A.toggleXray();                       // Off → X-Ray
      console.log('§XRAY_CYCLE off→xray');
    } else if (A.xrayOn && !ghostOn) {
      A.toggleXray();                       // X-Ray → Bbox
      _toggleGhost();
      console.log('§XRAY_CYCLE xray→bbox');
    } else {
      if (A.xrayOn) A.toggleXray();         // Bbox (or any stray combo) → Off
      if (ghostOn) _toggleGhost();
      console.log('§XRAY_CYCLE →off');
    }
  };

  // Section Cut
  A.sectionOn = false;
  A.sectionAxis = 'Y';
  A.sectionPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  A.sectionMin = -100;
  A.sectionMax = 200;

  // §SECTION_CIVIL_MODES — generic extra axis modes (registered by civil_sections.js: Long/Cross). Each mode =
  // {label, avail(), enter(), scrub(v), exit()}; buttons appear only while avail() is true, so buildings keep X/Y/Z.
  A.sectionModes = {};
  A._secMode = null;
  function _secExit() { var m = A._secMode && A.sectionModes[A._secMode]; A._secMode = null; if (m) m.exit(); }
  function _sn(id) { if (window.PanelControls) PanelControls.notify('section', id); }
  A.refreshSectionModes = function() {
    var box = document.getElementById('sec-axes'); if (!box) return;
    Object.keys(A.sectionModes).forEach(function(id) {
      var m = A.sectionModes[id], b = document.getElementById('sec-axis-' + id.toLowerCase()), ok = false;
      try { ok = !!m.avail(); } catch (e) {}
      if (ok && !b) {
        b = document.createElement('button'); b.id = 'sec-axis-' + id.toLowerCase(); b.textContent = m.label;
        b.style.cssText = document.getElementById('sec-axis-x').style.cssText; b.onclick = function() { A.setSectionAxis(id); };
        box.appendChild(b);
      } else if (!ok && b) { if (A._secMode === id) A.setSectionAxis('Y'); b.remove(); }
    });
  };

  A.toggleSection = function() {
    A.sectionOn = !A.sectionOn;
    const btn = document.getElementById('section-btn');
    btn.style.background = A.sectionOn ? '#4fc3f7' : '#444';
    btn.style.color = A.sectionOn ? '#000' : '#fff';
    const panel = document.getElementById('section-slider-panel');
    panel.style.display = A.sectionOn ? 'block' : 'none';
    if (!A.sectionOn) _secExit();
    if (A.sectionOn) {
      A.refreshSectionModes();
      A.applySectionAxis();
      // No Save button on section slider — scissors in 3D is just cut + Esc.
      // Save lives in the 2D grid panel (grid-save-section-btn) only.
    } else {
      A.renderer.localClippingEnabled = false;
      A.collectMeshes(o => o.isMesh).forEach(obj => {
        obj.material.clippingPlanes = [];
        obj.material.needsUpdate = true;
      });
      console.log('[S205] §SECTION OFF');
      if (A.onSectionOff) A.onSectionOff();
    }
    if (A.markDirty) A.markDirty();
    _sn('axis'); _sn('position');
  };

  A.setSectionAxis = function(axis) {
    _secExit();
    A.sectionAxis = axis;
    ['X', 'Y', 'Z'].concat(Object.keys(A.sectionModes)).forEach(a => {
      const b = document.getElementById('sec-axis-' + a.toLowerCase());
      if (!b) return;
      b.style.background = (a === axis) ? '#4fc3f7' : '#444';
      b.style.color = (a === axis) ? '#000' : '#fff';
    });
    if (A.sectionModes[axis]) { A._secMode = axis; A.sectionModes[axis].enter(); if (A.markDirty) A.markDirty(); _sn('axis'); return; }
    if (axis === 'Y') A.sectionPlane.normal.set(0, -1, 0);
    else if (axis === 'X') A.sectionPlane.normal.set(-1, 0, 0);
    else A.sectionPlane.normal.set(0, 0, -1);
    if (A.sectionOn) A.applySectionAxis();
    _sn('axis');
  };

  A.applySectionAxis = function() {
    let axMin = Infinity, axMax = -Infinity;
    // §S277c: Use building centres envelope for section range — reliable, no ground/sky contamination
    var _bc = Object.values(A.buildingCentres || {})[0];
    if (_bc) {
      var _ctr = A.ifc2three(_bc.ix, _bc.iy, _bc.iz);
      var _env = _bc.envelope || 50;
      if (A.sectionAxis === 'Y') { axMin = _ctr.y - _env * 0.3; axMax = _ctr.y + _env * 0.6; }
      else if (A.sectionAxis === 'X') { axMin = _ctr.x - _env; axMax = _ctr.x + _env; }
      else { axMin = _ctr.z - _env; axMax = _ctr.z + _env; }
    } else {
      // Fallback: scan meshes, exclude ground/sky
      A.collectMeshes(o => o.isMesh && o !== A.ground && o.visible).forEach(obj => {
        if (obj.geometry && obj.geometry.parameters && obj.geometry.parameters.width >= 10000) return;
        const box = new THREE.Box3().setFromObject(obj);
        if (!isFinite(box.min.x)) return;
        if (A.sectionAxis === 'Y') { axMin = Math.min(axMin, box.min.y); axMax = Math.max(axMax, box.max.y); }
        else if (A.sectionAxis === 'X') { axMin = Math.min(axMin, box.min.x); axMax = Math.max(axMax, box.max.x); }
        else { axMin = Math.min(axMin, box.min.z); axMax = Math.max(axMax, box.max.z); }
      });
    }
    if (!isFinite(axMin)) { axMin = -100; axMax = 200; }
    A.sectionMin = axMin;
    A.sectionMax = axMax;
    const slider = document.getElementById('section-slider');
    slider.min = axMin.toFixed(1);
    slider.max = axMax.toFixed(1);
    slider.step = ((axMax - axMin) / 500).toFixed(3);
    slider.value = axMax.toFixed(1);
    A.sectionPlane.constant = axMax;
    A.renderer.localClippingEnabled = true;
    A.collectMeshes(o => o.isMesh).forEach(obj => {
      obj.material.clippingPlanes = [A.sectionPlane];
      obj.material.clipShadows = true;
      obj.material.needsUpdate = true;
    });
    document.getElementById('section-val').textContent = axMax.toFixed(1) + ' m';
    console.log(`[S205] §SECTION ON axis=${A.sectionAxis} range=[${axMin.toFixed(1)}, ${axMax.toFixed(1)}]`);
    // Implementing HISTORY_SESSION_EVENTS.md §RESUME — Witness: W-Z-EVENTS. The COMMON section path
    // (key 'x' / section-btn → toggleSection → here) never recorded; only saveCut did. One dot per real
    // toggle/axis apply; scrub-restores reach here too but are gated inside recordEvent (isApplying).
    if (window.UniversalHistory && UniversalHistory.recordEvent) {
      UniversalHistory.recordEvent('SECTION_CUT', 'Section ' + A.sectionAxis, { axis: A.sectionAxis });
    }
  };

  A.updateSectionPlane = function(val) {
    const v = parseFloat(val);
    if (A._secMode) { A.sectionModes[A._secMode].scrub(v); _sn('position'); return; }
    A.sectionPlane.constant = v;
    document.getElementById('section-val').textContent = v.toFixed(1) + ' m';
    if (A.onSectionSliderChange) A.onSectionSliderChange(v);
    if (A.markDirty) A.markDirty();
    _sn('position');
  };
  if (window.PanelControls) {
    PanelControls.declare('section', { id: 'axis', label: 'Axis', type: 'choice', options: [{ value: 'Y', label: 'Y axis (vertical)' }, { value: 'X', label: 'X axis (lateral)' }, { value: 'Z', label: 'Z axis (depth)' }],
      get: function() { return A.sectionAxis; }, set: function(v) { A.setSectionAxis(v); } });
    PanelControls.declare('section', { id: 'position', label: 'Cut position', type: 'range', min: function() { return A.sectionMin; }, max: function() { return A.sectionMax; }, step: function() { return (A.sectionMax - A.sectionMin) / 500; },
      available: function() { return !!A.sectionOn; }, get: function() { return A.sectionPlane.constant; },
      set: function(v) { var sl = document.getElementById('section-slider'); if (sl) sl.value = String(v); A.updateSectionPlane(v); } });
  }

  // 4D/5D Export
  // opts.exportKind ('5d', from the Export menu, prompts/VIEWER_IFC_EXPORT_BY_DISCIPLINE.md §(b2)) adds &export=5d so boq_charts.html writes the cost workbook itself; no argument = today's behaviour.
  A.export4D5D = function(opts) {
    if (!A.db || !A.activeBuilding) { A.status.textContent = typeof _TRL!=='undefined'&&_TRL.ui_select_building||'Select a building first.'; return; }
    const bld = A.activeBuilding;
    const dbParam = new URLSearchParams(location.search).get('db') || 'yourproject_extracted.db';
    // S224: pass diffdb to boq_charts when viewer has diff data
    // boq_charts.html is a sibling in the same directory (sandbox/ on OCI, deploy/dev/ locally)
    var diffParam = '';
    var diffDbUrl = new URLSearchParams(location.search).get('diffdb');
    if (diffDbUrl) diffParam = '&diffdb=' + encodeURIComponent(diffDbUrl);

    var cacheBust = '&v=' + Date.now();
    var exportParam = (opts && opts.exportKind) ? '&export=' + encodeURIComponent(opts.exportKind) : '';
    var chartsUrl = 'boq_charts.html?db=' + encodeURIComponent(dbParam) + '&bld=' + bld + diffParam + exportParam + cacheBust;
    window.open(chartsUrl, '_blank');
    A.status.textContent = (typeof _TRL!=='undefined'&&_TRL.ui_analytics_opened||'4D/5D analytics opened for {name}').replace('{name}', bld);
  };

  // Screenshot — in 2D grid mode, produces A3 print sheet with title block
  A.screenshot = function() {
    // If in 2D view and PrintSheet is available, use A3 print sheet
    if (typeof GridViews !== 'undefined' && GridViews.activeView() &&
        typeof PrintSheet !== 'undefined') {
      PrintSheet.capture(A);
      return;
    }
    // Fallback: regular screenshot
    A.renderer.render(A.scene, A.camera);
    const link = document.createElement('a');
    link.download = `BIM_OOTB_${new Date().toISOString().slice(0,19).replace(/:/g,'-')}.png`;
    link.href = A.canvas.toDataURL('image/png');
    link.click();
    const flash = document.createElement('div');
    flash.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;background:white;opacity:0.7;z-index:999;pointer-events:none';
    document.body.appendChild(flash);
    setTimeout(() => { flash.style.opacity = '0'; flash.style.transition = 'opacity 0.3s'; }, 50);
    setTimeout(() => document.body.removeChild(flash), 400);
    A.status.textContent = typeof _TRL!=='undefined'&&_TRL.ui_screenshot_saved||'Screenshot saved to Downloads/';
  };

  // Fullscreen
  A.toggleFullscreen = function() {
    // §FULLSCREEN: requestFullscreen()/exitFullscreen() return promises. F11 is
    // browser-reserved (Firefox does native fullscreen), so the programmatic request
    // from that same handler is denied → unhandled rejection ("Uncaught (in promise)
    // TypeError: Fullscreen request denied"). Swallow it — native F11 still works.
    try {
      var p = !document.fullscreenElement
        ? document.documentElement.requestFullscreen()
        : document.exitFullscreen();
      if (p && p.catch) p.catch(function(e) { console.warn('§FULLSCREEN denied: ' + (e && e.message)); });
    } catch (e) { console.warn('§FULLSCREEN error: ' + (e && e.message)); }
  };

  // Theme — reverse background (light/dark)
  A.lightTheme = false;
  A.toggleTheme = function() {
    A.lightTheme = !A.lightTheme;
    const bg = A.lightTheme ? 0xf0f0f0 : 0x1a1a2e;
    const textColor = A.lightTheme ? '#222' : '#e0e0e0';
    const panelBg = A.lightTheme ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.3)';
    const statColor = A.lightTheme ? '#555' : '#ccc';
    const boldColor = A.lightTheme ? '#000' : '#fff';
    document.body.style.background = '#' + bg.toString(16).padStart(6, '0');
    document.body.style.color = textColor;
    A.renderer.setClearColor(bg);
    if (!A._whiteBg) A._setGroundColor(A.lightTheme ? 0xdddddd : 0x222233);
    document.querySelectorAll('#hud,#search-box,#icon-pill,#info-panel,#status').forEach(el => {
      el.style.background = panelBg;
      el.style.borderColor = A.lightTheme ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.08)';
    });
    document.querySelectorAll('.stat').forEach(el => el.style.color = statColor);
    document.querySelectorAll('.stat b').forEach(el => el.style.color = boldColor);
    document.querySelectorAll('#info-panel .label').forEach(el => el.style.color = A.lightTheme ? '#666' : '#888');
    document.querySelectorAll('#info-panel .value').forEach(el => el.style.color = A.lightTheme ? '#000' : '#fff');
    document.getElementById('status').style.color = A.lightTheme ? '#0077cc' : '#4fc3f7';
    document.querySelector('#hud h2').style.color = A.lightTheme ? '#0077cc' : '#4fc3f7';
    A.collectMeshes(o => o.isLineSegments && o.userData.building).forEach(obj => {
      obj.visible = !A.lightTheme;
    });
  };

  // Sunglasses — click: toggle slider, slider: recolor whites by IFC class
  A.sunglassOn = false;
  A._sunglassBackups = [];  // [{mesh, origMat}]

  A.toggleSunglass = function() {
    // §S259: toggle just shows/hides panel — settings persist
    var panel = document.getElementById('sunglass-slider-panel');
    var visible = panel.style.display !== 'none';
    panel.style.display = visible ? 'none' : 'block';
    // §S281: legacy toolbar btn removed — pill registry now owns highlight (isActive→A.sunglassOn). Guard for null.
    var btn = document.getElementById('sunglass-btn');
    if (btn) {
      btn.style.background = visible ? '#444' : '#ff8c00';
      btn.style.color = visible ? '#fff' : '#000';
    }
    A.sunglassOn = !visible;
  };

  A._sunglassBackups = [];
  A._restoreSunglass = function() {
    A._sunglassBackups.forEach(b => { b.mesh.material = b.origMat; });
    A._sunglassBackups = [];
  };

  A._isWhiteMat = function(mat) {
    if (!mat || !mat.color) return false;
    return mat.color.r > 0.75 && mat.color.g > 0.75 && mat.color.b > 0.75;
  };

  // Generate a color for class index at given intensity
  // Uses golden-angle hue spacing so adjacent classes always contrast
  // Golden-angle hue for index — max contrast between neighbors
  A._goldenHue = function(idx) { return ((idx * 137.508) % 360) / 360; };

  A._collectAllMeshes = function() {
    var all = [];
    A.collectMeshes(function(o) { return o.isMesh && !o.userData.isInstanced; }).forEach(function(m) { all.push(m); });
    A.collectMeshes(function(o) { return o.isInstancedMesh; }).forEach(function(m) { all.push(m); });
    return all;
  };

  A._recolorMesh = function(mesh, color) {
    if (!mesh.material || !mesh.material.color) return;  // §S280f: restore S279 guard — skip ShaderMaterial (Sky), lines, colorless mats
    A._sunglassBackups.push({ mesh: mesh, origMat: mesh.material });
    var newMat = mesh.material.clone();
    newMat.color.copy(color);
    newMat.needsUpdate = true;
    mesh.material = newMat;
  };

  // Group helper
  A._groupBy = function(meshes, key) {
    var g = {};
    meshes.forEach(function(m) {
      var k = m.userData[key] || 'Unknown';
      if (!g[k]) g[k] = [];
      g[k].push(m);
    });
    return g;
  };

  // §SUNGLASS_GROUPING_RULES (2026-09-01, bim-compiler prompts/CINEMA_PATH_EDITOR.md
  // §SESSION_2026-09-01C): ordinal groupings (storey) are coloured by ORDINAL POSITION on a
  // monotonic ramp, never by the alphabetic/size rank the categorical bands use. The ordinal is
  // EXTRACTED from geometry — world bbox-centre Y per mesh, median per group — not parsed from
  // storey names (which sort "First Floor" before "TOF Footing" on Clinic).
  A._paletteMeshY = function(mesh) {
    if (mesh.__paletteY !== undefined) return mesh.__paletteY;
    var box = null;
    try {
      if (mesh.isInstancedMesh || mesh.isBatchedMesh) {
        if (!mesh.boundingBox) mesh.computeBoundingBox();   // unions all instances, local space
        box = mesh.boundingBox;
      } else if (mesh.geometry) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        box = mesh.geometry.boundingBox;
      }
    } catch (e) { box = null; }
    if (!box || !isFinite(box.min.y) || !isFinite(box.max.y)) { mesh.__paletteY = null; return null; }
    var c = box.getCenter(new THREE.Vector3());
    mesh.updateWorldMatrix(true, false);
    mesh.localToWorld(c);
    mesh.__paletteY = c.y;
    return mesh.__paletteY;
  };

  // Keys of `groups` sorted by real vertical position (median member centre-Y), ascending.
  // Deterministic: name tiebreak; groups with no measurable geometry sort last.
  A._storeyOrdinalKeys = function(groups) {
    var keys = Object.keys(groups);
    var elev = {};
    keys.forEach(function(k) {
      var ys = [];
      groups[k].forEach(function(m) { var y = A._paletteMeshY(m); if (y !== null) ys.push(y); });
      ys.sort(function(a, b) { return a - b; });
      elev[k] = ys.length ? ys[Math.floor(ys.length / 2)] : Infinity;
    });
    keys.sort(function(a, b) { return (elev[a] - elev[b]) || (a < b ? -1 : 1); });
    return { keys: keys, elev: elev };
  };

  A.updateAmbience = function(val) {
    var tick = Math.round(Number(val));
    A._ambienceTick = tick;   // §-tap palette field reads this (one scalar = the whole palette state)
    A._restoreSunglass();
    if (tick === 0) {
      document.getElementById('sunglass-val').textContent = (typeof _trl === 'function') ? _trl('ui_off', null, 'Off') : 'Off';
      console.log('[S200] §SUNGLASS off');
      return;
    }
    var allMeshes = A._collectAllMeshes();
    var label = document.getElementById('sunglass-val');
    var strategy, phase;

    // ── Professional warm/cool palettes (no purple) ──
    var warmPastel = [
      [0.05, 0.25, 0.82], [0.12, 0.25, 0.78], [0.08, 0.30, 0.75],  // peach, sand, cream
      [0.55, 0.20, 0.80], [0.42, 0.25, 0.76], [0.15, 0.22, 0.84],  // sage, olive, wheat
      [0.02, 0.20, 0.70], [0.58, 0.28, 0.72], [0.10, 0.35, 0.68],  // coral, teal, amber
      [0.48, 0.22, 0.78]                                              // moss
    ];
    var coolPastel = [
      [0.55, 0.30, 0.78], [0.62, 0.25, 0.75], [0.50, 0.35, 0.72],  // sky, steel, seafoam
      [0.45, 0.28, 0.80], [0.58, 0.32, 0.70], [0.68, 0.22, 0.76],  // mint, teal, slate
      [0.52, 0.25, 0.68], [0.60, 0.30, 0.74], [0.48, 0.35, 0.66],  // ocean, mist, stone
      [0.65, 0.28, 0.72]                                              // ice
    ];
    var earthTone = [
      [0.08, 0.45, 0.65], [0.05, 0.50, 0.55], [0.10, 0.40, 0.70],  // terracotta, sienna, tan
      [0.12, 0.55, 0.50], [0.15, 0.38, 0.60], [0.03, 0.48, 0.58],  // rust, clay, bronze
      [0.07, 0.42, 0.62], [0.55, 0.35, 0.58], [0.20, 0.50, 0.52],  // copper, olive, khaki
      [0.02, 0.60, 0.45]                                              // mahogany
    ];

    function applyPalette(groups, keys, palette, sub) {
      keys.forEach(function(k, i) {
        var p = palette[i % palette.length];
        var color = new THREE.Color().setHSL(p[0], p[1] + sub * 0.05, p[2] - sub * 0.03);
        groups[k].forEach(function(m) { A._recolorMesh(m, color); });
      });
    }

    // ══ §MEP_DISC_PALETTE (2026-09-02) ══════════════════════════════════════════════════════════
    // Spec: bim-compiler prompts/RESUME_2026-09-02_FILM_REVIEW.md §MEP_SYNTHETIC_PALETTE.
    // User, 2026-09-02: "On Hospital or any building having zero usable material_name, can the
    // synthetic colouring be more MEP standard? ... All i want is minimalist better coluring
    // surface rules."
    //
    // ⚠ THIS MAPPING IS AN AUTHORED CHOICE, NOT AN INDUSTRY STANDARD. Saying otherwise would be
    // invention (PRIME RULE). No MEP colour convention exists anywhere in the model data: Hospital's
    // 6,664 `material_name` rows are 100% `≈`-prefixed synthetic approximations (`≈ Grey`), and
    // there is no IfcSystem / `system` column on ANY shipped building DB (grepped, 2026-09-02).
    // So the KEY is EXTRACTED — `elements_meta.discipline`, non-null on 100% of rows on all six
    // shipped buildings — while the discipline→colour ASSIGNMENT is authored. It is not authored
    // HERE, though: it reuses `A.DISC_COLORS` (config.js) VERBATIM, the same map the discipline HUD
    // bars (panels.js), the bbox placeholders (streaming.js) and city/measure already paint with.
    // The win is CONSISTENCY, not novelty — a discipline now gets the same colour in the film that
    // the viewer's own legend gives it.
    //
    // MINIMALIST, and checkable rather than asserted: ONE hue per discipline. No cycling, no
    // per-element hue, no per-class subdivision. A building's palette is therefore exactly as large
    // as its discipline count (measured: Hospital 6, LTU_AHouse 8, Clinic 6, JKR 7, HHS 3, Duplex 5)
    // — never a 40-hue soup. `sub` (0-9 across the band) keeps the in-band meaning it has in
    // applyPalette: deepen saturation, darken lightness. It shifts no hue, so the hue COUNT is
    // invariant across the whole band and the witness can assert it at any tick.
    // A discipline outside A.DISC_COLORS (VALID_DISCS carries 29 codes, the colour map 12) falls
    // back to the existing earthTone cycle rather than going uncoloured — counted in the log.
    function applyDiscPalette(groups, keys, sub) {
      var used = {}, mapped = 0, fell = 0, shown = [];
      keys.forEach(function(k) {
        var hex = (A.DISC_COLORS && A.DISC_COLORS[k] != null) ? A.DISC_COLORS[k] : null;
        var color = new THREE.Color();
        if (hex != null) { color.setHex(hex); mapped++; }
        else { var p = earthTone[fell % earthTone.length]; color.setHSL(p[0], p[1], p[2]); fell++; }
        var hsl = { h: 0, s: 0, l: 0 };
        color.getHSL(hsl);
        color.setHSL(hsl.h, Math.min(1, hsl.s + sub * 0.05), Math.max(0, hsl.l - sub * 0.03));
        var hexStr = '#' + color.getHexString();
        used[hexStr] = (used[hexStr] || 0) + 1;
        shown.push(k + '=' + hexStr + (hex == null ? '(fallback)' : ''));
        groups[k].forEach(function(m) { A._recolorMesh(m, color); });
      });
      var hues = Object.keys(used).length;
      // Self-failure: a VACUOUS population and a hue COLLISION are different failures and must read
      // differently. Neither may print as a quiet success.
      console.log('[S200] §MEP_DISC_PALETTE discs=' + keys.length + ' distinctHues=' + hues +
        ' fromLegend=' + mapped + ' fallback=' + fell + ' sub=' + sub +
        (keys.length === 0 ? ' ⚠ VACUOUS — no discipline group to colour, nothing judged'
          : hues === keys.length ? ' — one hue per discipline, no collision'
          : ' ⚠ COLLISION ' + keys.length + ' discs share only ' + hues + ' hues') +
        ' [' + shown.join(' ') + ']');
    }

    // §SUNGLASS_GROUPING_RULES: monotonic RAMP for ORDINAL groupings — the colour index is the
    // ordinal position (lowest storey darkest), not the alphabetic rank + cycling palette that
    // applyPalette keeps for categorical groupings. Hue h0→h1 and lightness 0.36→0.78 both
    // strictly increase with elevation; `sub` keeps its in-band meaning as saturation depth.
    function applyRamp(groups, ord, h0, h1, sub) {
      var n = Math.max(ord.keys.length - 1, 1);
      ord.keys.forEach(function(k, i) {
        var t = ord.keys.length === 1 ? 0.5 : i / n;
        var color = new THREE.Color().setHSL(h0 + (h1 - h0) * t,
                                             Math.min(0.45 + sub * 0.02, 0.9),
                                             0.36 + 0.42 * t);
        groups[k].forEach(function(m) { A._recolorMesh(m, color); });
      });
      console.log('[S200] §SUNGLASS_ORDINAL ' + ord.keys.map(function(k) {
        return k + '@' + (isFinite(ord.elev[k]) ? ord.elev[k].toFixed(2) : 'inf');
      }).join(' < '));
    }

    if (tick <= 10) {
      // ── 1-10: Warm pastels by IFC class, subtle contrast growing ──
      phase = 'Warm';
      var g = A._groupBy(allMeshes, 'ifcClass');
      var keys = Object.keys(g).sort(function(a, b) { return g[b].length - g[a].length; });
      applyPalette(g, keys, warmPastel, tick - 1);
      strategy = keys.length + ' types';

    } else if (tick <= 20) {
      // ── 11-20: Cool pastels by IFC class ──
      phase = 'Cool';
      var g = A._groupBy(allMeshes, 'ifcClass');
      var keys = Object.keys(g).sort(function(a, b) { return g[b].length - g[a].length; });
      applyPalette(g, keys, coolPastel, tick - 11);
      strategy = keys.length + ' types';

    } else if (tick <= 30) {
      // ── 21-30: Earth tones by IFC class ──
      phase = 'Earth';
      var g = A._groupBy(allMeshes, 'ifcClass');
      var keys = Object.keys(g).sort(function(a, b) { return g[b].length - g[a].length; });
      applyPalette(g, keys, earthTone, tick - 21);
      strategy = keys.length + ' types';

    } else if (tick <= 45) {
      // ── 31-45: Warm RAMP by storey ORDINAL (§SUNGLASS_GROUPING_RULES — was alphabetic cycle) ──
      phase = 'Storey warm';
      var g = A._groupBy(allMeshes, 'storey');
      var ord = A._storeyOrdinalKeys(g);
      applyRamp(g, ord, 0.02, 0.13, tick - 31);
      strategy = ord.keys.length + ' storeys';

    } else if (tick <= 55) {
      // ── 46-55: Cool RAMP by storey ORDINAL (§SUNGLASS_GROUPING_RULES) ──
      phase = 'Storey cool';
      var g = A._groupBy(allMeshes, 'storey');
      var ord = A._storeyOrdinalKeys(g);
      applyRamp(g, ord, 0.50, 0.66, tick - 46);
      strategy = ord.keys.length + ' storeys';

    } else if (tick <= 65) {
      // ── 56-65: discipline, painted with the viewer's OWN legend (§MEP_DISC_PALETTE) ──
      // Was: applyPalette(g, keys, earthTone, tick - 56) — an alphabetic-rank cycle through a
      // generic 10-entry earth ramp, so a discipline's colour depended on which OTHER disciplines
      // happened to be in the building and never matched the HUD's own discipline bars.
      phase = 'Discipline';
      var g = A._groupBy(allMeshes, 'disc');
      var keys = Object.keys(g).sort();
      applyDiscPalette(g, keys, tick - 56);
      strategy = keys.length + ' discs';

    } else if (tick <= 80) {
      // ── 66-80: Zebra — IFC class alternates warm/cool ──
      phase = 'Zebra';
      var g = A._groupBy(allMeshes, 'ifcClass');
      var keys = Object.keys(g).sort(function(a, b) { return g[b].length - g[a].length; });
      var t = (tick - 66) / 14;
      keys.forEach(function(k, i) {
        var w = warmPastel[i % warmPastel.length];
        var c = coolPastel[i % coolPastel.length];
        var warm = new THREE.Color().setHSL(w[0], w[1] + t * 0.15, w[2] - t * 0.05);
        var cool = new THREE.Color().setHSL(c[0], c[1] + t * 0.15, c[2] - t * 0.05);
        g[k].forEach(function(m, j) {
          A._recolorMesh(m, j % 2 === 0 ? warm : cool);
        });
      });
      strategy = keys.length + ' types';

    } else if (tick <= 90) {
      // ── 81-90: Monochrome — single hue, IFC class by lightness ──
      phase = 'Mono';
      var g = A._groupBy(allMeshes, 'ifcClass');
      var keys = Object.keys(g).sort(function(a, b) { return g[b].length - g[a].length; });
      var hue = ((tick - 81) / 9) * 0.15;  // cycle through warm hues only
      keys.forEach(function(k, i) {
        var l = 0.35 + (i / Math.max(keys.length - 1, 1)) * 0.45;
        var color = new THREE.Color().setHSL(hue, 0.4, l);
        g[k].forEach(function(m) { A._recolorMesh(m, color); });
      });
      strategy = keys.length + ' types';

    } else if (tick <= 97) {
      // ── 91-97: Random pastel per mesh ──
      phase = 'Random';
      allMeshes.forEach(function(m) {
        var h = Math.random();
        var color = new THREE.Color().setHSL(h, 0.3, 0.65 + Math.random() * 0.15);
        A._recolorMesh(m, color);
      });
      strategy = allMeshes.length + ' meshes';

    } else {
      // ── 98-100: HARD — full saturation, dark, punchy ──
      phase = 'HARD';
      var g = A._groupBy(allMeshes, 'ifcClass');
      var keys = Object.keys(g).sort(function(a, b) { return g[b].length - g[a].length; });
      keys.forEach(function(k, i) {
        var h = A._goldenHue(i);
        var color = new THREE.Color().setHSL(h, 1.0, 0.35);
        g[k].forEach(function(m) { A._recolorMesh(m, color); });
      });
      strategy = keys.length + ' types';
    }

    label.textContent = phase + ' — ' + strategy;
    if (A.markDirty) A.markDirty();  // §S287: palette recolor must wake the on-demand render gate (S286)
    console.log('[S200] §SUNGLASS tick=' + tick + ' phase=' + phase + ' ' + strategy);
  };

  // §S259: Lighting sliders in Sunglass panel
  A.updateLighting = function(which, val) {
    val = parseFloat(val);
    if (!A.renderer || !A.sun || !A.ambient || !A.hemi) return;
    if (which === 'exposure') {
      A.renderer.toneMappingExposure = val;
      document.getElementById('sl-exposure-val').textContent = val.toFixed(2);
    } else if (which === 'sun') {
      A.sun.intensity = val;
      document.getElementById('sl-sun-val').textContent = val.toFixed(2);
    } else if (which === 'ambient') {
      A.ambient.intensity = val;
      document.getElementById('sl-ambient-val').textContent = val.toFixed(2);
    } else if (which === 'hemi') {
      A.hemi.intensity = val;
      document.getElementById('sl-hemi-val').textContent = val.toFixed(2);
    }
    if (A.markDirty) A.markDirty();
    console.log('§LIGHTING ' + which + '=' + val.toFixed(2));
  };

  // §S259: Shadow toggle — user-controlled in Sunglass panel
  // §SHADOW-GROUND MERGE (PILL_DRAWER_REORGANIZATION.md, 2026-07-05): A.toggleShadow is now a
  // 4-state cycle Off→Grass→Earth→Paved→Off — replaces the old boolean Shadow toggle AND the 4
  // separate Ground buttons with ONE function + one visual swatch (panels.js
  // _buildShadowGroundRow). id/key('h')/isActive wiring in panels.js is UNCHANGED — only this
  // function's BODY changed, so the 'h' shortcut keeps working untouched. The renderer/sun/sky/
  // SSAO/frustum/shadow-traverse setup below is verbatim from the old boolean version, just
  // gated to run on the Off→On and On→Off EDGES only (not on every Grass/Earth/Paved re-tint,
  // which only needs to swap the ground texture — shadow map itself doesn't change).
  A._shadowOn = false;
  A._shadowGroundKey = 'off';                 // 'off' | 'grass' | 'earth' | 'paved'
  // §GROUND_EARTH_DEFAULT (2026-08-16, user: "more realistic even surface feel" — 'earth' has no
  // rectangular slab-joint relief the way 'paved' does): 'earth' is now the first real choice the
  // Shadow toggle lands on, matching the same default the Alt+S/Alt+C bake staging switched to
  // (effects.js _applyPhotoStaging). Was ['off','grass','earth','paved'].
  var _SG_CYCLE = ['off', 'earth', 'grass', 'paved'];
  A.toggleShadow = function() {
    var prev = A._shadowGroundKey || 'off';
    var next = _SG_CYCLE[(_SG_CYCLE.indexOf(prev) + 1) % _SG_CYCLE.length];
    A._shadowGroundKey = next;
    var turningOn = (prev === 'off' && next !== 'off');
    var turningOff = (prev !== 'off' && next === 'off');
    A._shadowOn = (next !== 'off');

    if (turningOn) {
      // §S260: Full shadow setup on first enable — r160 needs this before any shadow render
      if (!A._shadowInited) {
        A.renderer.shadowMap.enabled = true;
        A.renderer.shadowMap.type = THREE.PCFShadowMap;
        // §S288 STATIC-SHADOW GATE: sun + building are static, yet THREE's default
        // shadowMap.autoUpdate=true re-rendered the 4096² shadow map as a full extra
        // geometry pass EVERY awake frame (orbit/damping/fly) → the CPU/GPU fan. Gate it
        // OFF so shadows render only when needsUpdate fires (toggle-on traverse §690,
        // TM sun-move/scene-step). window._shadowAutoUpdate=true restores the old
        // per-frame behavior for A/B measurement (§SHADOW_PERF).
        A.renderer.shadowMap.autoUpdate = (window._shadowAutoUpdate === true);
        A._shadowInited = true;
        console.log('§SHADOW_INIT shadowMap enabled + PCF autoUpdate=' + A.renderer.shadowMap.autoUpdate);
      }
      A.sun.castShadow = true;
      // §S276b: Show Sky shader when shadows enabled
      if (A._sky) { A._sky.visible = true; if (A.updateSky) A.updateSky(45, 180); }
      // §S277c: Enable SSAO with shadows
      if (A.toggleSSAO) A.toggleSSAO(true);
      // §S276b: Scale shadow frustum to full building envelope — no reduction.
      // LTU is 426m wide — 0.7x was clipping shadow edges.
      var _env = 300;
      var _bc = Object.values(A.buildingCentres)[0];
      if (_bc && _bc.envelope) _env = Math.ceil(_bc.envelope);
      _env = Math.max(_env, 50);  // minimum 50m frustum
      // Position sun relative to building centre — high enough for full coverage
      var _ctr = A.controls.target;
      A.sun.position.set(_ctr.x + _env * 0.8, _ctr.y + _env * 2, _ctr.z + _env * 0.6);
      A.sun.target.position.copy(_ctr);
      A.sun.target.updateMatrixWorld();
      var _sunDist = A.sun.position.distanceTo(_ctr);
      // §S288: 2048² — quarters the texel cost of every shadow render (toggle-on +
      // TM sun-cycle, where the sun moves each tick so the map DOES re-render per frame).
      // Architecturally indistinguishable from 4096² at building scale.
      A.sun.shadow.mapSize.width = 2048;
      A.sun.shadow.mapSize.height = 2048;
      A.sun.shadow.camera.near = _sunDist * 0.05;
      A.sun.shadow.camera.far = _sunDist * 4;
      A.sun.shadow.camera.left = -_env;
      A.sun.shadow.camera.right = _env;
      A.sun.shadow.camera.top = _env;
      A.sun.shadow.camera.bottom = -_env;
      A.sun.shadow.bias = -0.0005;
      A.sun.shadow.camera.updateProjectionMatrix();
      console.log('§SHADOW_FRUSTUM env=' + _env + ' sunDist=' + _sunDist.toFixed(0) + ' near=' + (A.sun.shadow.camera.near).toFixed(0) + ' far=' + (A.sun.shadow.camera.far).toFixed(0));
      // §SHADOW_FOLLOW (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §P): one 2048² map over a whole large
      // site is too coarse for thin casters — JELAPANG env 2114 m → 2.06 m/texel, so 0.2 m lamp poles cast
      // nothing (and the depth range made bias ≈ metres). When the full-site texel exceeds 0.25 m
      // (env > 256 m), fit the shadow box to the camera's neighbourhood instead and refit after each camera
      // move, keeping the sun's current DIRECTION (TM sun-cycle keeps owning that). Buildings ≤ 256 m: unchanged.
      A._shadowFollowEnv = _env;
      if (2 * _env / A.sun.shadow.mapSize.width > 0.25) {
        if (!A._shadowFollowFn) {
          // §SHADOW_FOLLOW_THROTTLE (user 2026-10-05: lamp shadows "take long time to appear"): the first
          // cut DEBOUNCED 150 ms after the last controls 'change' — OrbitControls damping keeps firing
          // 'change' for the whole glide, so the refit waited for full stop. Now: refit immediately when
          // shadows turn on, then at most every 250 ms while moving (+ one trailing refit), and skip a refit
          // when the view barely moved (target shift < 10% of the box and size change < 20%) — each refit
          // is a full shadow-map pass, so no needless re-renders.
          var _sfT = null, _sfLast = 0, _sfPrev = null;
          var _sfFit = function (force) {
            if (!A._shadowOn || !A.sun.castShadow) return;
            var tgt = A.controls.target, envF = A._shadowFollowEnv || 300;
            var half = Math.min(envF, Math.max(40, A.camera.position.distanceTo(tgt) * 1.2));
            if (!force && _sfPrev && tgt.distanceTo(_sfPrev.t) < 0.1 * _sfPrev.half &&
                Math.abs(half - _sfPrev.half) < 0.2 * _sfPrev.half) return;
            _sfPrev = { t: tgt.clone(), half: half };
            var dir = A.sun.position.clone().sub(A.sun.target.position);
            if (dir.lengthSq() < 1e-6) dir.set(0.8, 2, 0.6);
            dir.normalize();
            var dist = half * 2.24;
            A.sun.target.position.copy(tgt); A.sun.target.updateMatrixWorld();
            A.sun.position.copy(tgt).addScaledVector(dir, dist);
            var sc = A.sun.shadow.camera;
            sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half;
            sc.near = dist * 0.05; sc.far = dist * 4; sc.updateProjectionMatrix();
            A.renderer.shadowMap.needsUpdate = true;
            if (A.markDirty) A.markDirty();
            console.log('§SHADOW_FOLLOW half=' + half.toFixed(0) + 'm texel=' + (2 * half / A.sun.shadow.mapSize.width).toFixed(3) + 'm env=' + envF + (force ? ' (immediate)' : ''));
          };
          A._shadowFollowFn = function (force) {
            var now = performance.now();
            if (force === true) { _sfLast = now; _sfFit(true); return; }
            if (now - _sfLast >= 250) { _sfLast = now; _sfFit(false); }
            if (_sfT) clearTimeout(_sfT);
            _sfT = setTimeout(function () { _sfT = null; _sfLast = performance.now(); _sfFit(false); }, 250);
          };
          A.controls.addEventListener('change', A._shadowFollowFn);
        }
        A._shadowFollowFn(true);
      } else {
        console.log('§SHADOW_FOLLOW off env=' + _env + ' texel=' + (2 * _env / A.sun.shadow.mapSize.width).toFixed(3) + 'm (whole-site map is fine)');
      }
      // Show ground plane at building base
      if (A.ground) {
        A.ground.visible = true;
        A.ground.receiveShadow = true;
        A._calcGroundY();
      }
      // §S277b: Chunked shadow traverse — don't block main thread on 122K scenes
      var _shadowList = [];
      A.scene.traverse(function(o) { if (o.isMesh || o.isInstancedMesh || o.isBatchedMesh) _shadowList.push(o); });
      var _si = 0;
      (function _shadowChunk() {
        var end = Math.min(_si + 5000, _shadowList.length);
        for (; _si < end; _si++) { var o = _shadowList[_si]; if (o.visible) { o.castShadow = true; o.receiveShadow = true; } }
        // §S288b: refresh the static shadow map after EVERY chunk, not just the last.
        // With autoUpdate=false the depth texture is only (re)rendered on needsUpdate;
        // a frame that renders mid-traverse — casters already tagged castShadow, materials
        // compiled with a shadow sampler — would otherwise sample an unrendered shadow map
        // ("not a depth texture with TEXTURE_COMPARE_MODE" WebGL warning, one frame of bad
        // shading). Setting needsUpdate per chunk guarantees the texture exists before sampling.
        A.renderer.shadowMap.needsUpdate = true;
        if (A.markDirty) A.markDirty();
        if (_si < _shadowList.length) setTimeout(_shadowChunk, 0);
        else { console.log('§SHADOW_TRAVERSE done count=' + _shadowList.length); }
      })();
    }
    if (turningOff) {
      A.sun.castShadow = false;
      if (A._shadowFollowFn) { A.controls.removeEventListener('change', A._shadowFollowFn); A._shadowFollowFn = null; }
      // §S276b: Hide Sky when shadows off (unless TM sun cycle active)
      if (A._sky && !A._sunCycleActive) A._sky.visible = false;
      // §S277c: Disable SSAO with shadows
      if (A.toggleSSAO) A.toggleSSAO(false);
      var _unshadowList = [];
      A.scene.traverse(function(o) { if (o.isMesh || o.isInstancedMesh || o.isBatchedMesh) _unshadowList.push(o); });
      var _ui = 0;
      (function _unshadowChunk() {
        var end = Math.min(_ui + 5000, _unshadowList.length);
        for (; _ui < end; _ui++) { _unshadowList[_ui].castShadow = false; _unshadowList[_ui].receiveShadow = false; }
        if (_ui < _unshadowList.length) setTimeout(_unshadowChunk, 0);
      })();
      if (A.ground) A.ground.visible = false;
    }
    // §SHADOW-GROUND MERGE: apply this cycle state's ground texture — Grass/Earth/Paved on,
    // or clear back to None on Off (matches the spec's "OFF = Ground=None + Shadow off").
    if (A.setGroundTexture) A.setGroundTexture(next === 'off' ? 'none' : next);
    var btn = document.getElementById('shadow-btn');
    if (btn) { btn.style.background = A._shadowOn ? '#ff8c00' : '#333'; btn.style.color = A._shadowOn ? '#000' : '#aaa'; }
    if (A.markDirty) A.markDirty();
    console.log('§SHADOW_GROUND cycle=' + next + ' shadow=' + A._shadowOn);
  };

  // §S260: Background toggle — white background for print/presentation
  A._whiteBg = false;
  A._savedClearColor = null;
  A.toggleBackground = function() {
    A._whiteBg = !A._whiteBg;
    if (A._whiteBg) {
      A._savedClearColor = A.renderer.getClearColor(new THREE.Color()).getHex();
      A.renderer.setClearColor(0xffffff);
      // §S260b: Ground also white for seamless print look, shadow still visible
      if (A.ground) {
        A._savedGroundColor = A.ground.material.color.getHex();
        A._setGroundColor(0xffffff);
      }
    } else {
      A.renderer.setClearColor(A._savedClearColor != null ? A._savedClearColor : 0x1a1a2e);
      if (A.ground) {
        A._setGroundColor(A._savedGroundColor != null ? A._savedGroundColor : 0x222233);
      }
    }
    var btn = document.getElementById('bg-btn');
    btn.style.background = A._whiteBg ? '#fff' : '#333';
    btn.style.color = A._whiteBg ? '#000' : '#aaa';
    if (A.markDirty) A.markDirty();
    console.log('§BACKGROUND toggle=' + A._whiteBg);
  };

  // §S259: Night Mode — moonlight outside, IFC light fixtures inside
  A._nightMode = false;
  A._nightLights = [];       // active THREE.PointLight objects
  A._nightFixtures = [];     // [{x,y,z}] from DB — IFC coordinates
  A._nightSaved = null;      // saved day settings
  // §NIGHT_STILL_LIGHTS (2026-07-27, user: "alt-s is quite impressive if more lights chances").
  // 12 is a NAVIGATION budget — every point light costs per-pixel work on every lit material every
  // frame, so 12 is what a 60fps orbit can carry. A frozen still has no frame budget to protect: it
  // renders once and then sits there. So the cap is a variable the still can raise, not a constant.
  // Read through A._nightMaxLights everywhere below so raising it and re-running _nightUpdateLights
  // is all that is needed.
  // §NIGHT_LIGHT_BUDGET_UP (2026-08-07, user: "can we increase them since we got speed? 24 be
  // good" / "during alt-s throw all in, up to 50 as it is baking") — raised from 12/48. Also
  // RE-ARMS A._nightStillBoost, which shipped OFF by default (§NIGHT_STILL_LIGHTS below in
  // effects.js — measured +2064ms on Hospital, judged not worth it at the time). User directive
  // this session explicitly accepts that cost ("we got speed... without DLOD we can scale with
  // some more cost") — so the still budget bump below is only real if this is also true.
  // §NIGHT_MOBILE_MIN_PL (2026-08-08, user: mobile hangs, "maybe just one set of PL") — mobile CPUs
  // pay the same per-light shader-recompile-on-count-change cost as desktop (see §RAM section above)
  // with far less headroom. One light (following the camera via the existing nearest-fixture
  // selection in _nightUpdateLights) instead of 24 removes 23/24 of that cost on mobile specifically;
  // desktop nav is unaffected. A._isMobile is set by setupStreaming, which runs before setupTools
  // (see main.js _mods order), so it's already valid here.
  A._nightMaxLightsNav = A._isMobile ? 1 : 30;   // navigation budget — the RESET target (effects.js
                                    // reads this, not a literal, so tuning this one number can't
                                    // silently break the still's nav-budget handback)
  A._nightMaxLights = A._nightMaxLightsNav;  // CURRENT budget — swapped to the still value during Alt+S
  A._nightMaxLightsStill = 50;     // frozen-still budget — paid once, no 60fps constraint
  A._nightStillBoost = true;       // re-armed 2026-08-07 — see effects.js §NIGHT_STILL_LIGHTS
  A._nightNearFadeFloor = 0.3;     // navigation: a light at the eye dims to 30% (anti-blowout)
  A._nightNearFadeFloorStill = 1.0;// still: no proximity penalty at all
  // §STAGED_PL_CUT (2026-08-16, user directive: staged lighting "too bright … reduce PLs or
  // intensity. As it also wipe out the ground slab shadow play during alt-c movie baking"):
  // point lights never cast shadows (NIGHT_AND_FIXTURE_LIGHTING.md §RAM), so during Alt+S/Alt+C
  // staging their light is pure additive shadow-fill on every slab in range — additive light is
  // exactly what collapses the lit/shadow ratio (§GROUND_ALBEDO's own multiplicative-vs-additive
  // analysis). NIGHT_LIGHT_INTENSITY's history is all "too bright" cuts (8.0→6.5→4.5→2.5→2.0)
  // yet nav Night Mode is now tuned and liked — so this cut is STAGING-SCOPED only: 0.5× during
  // the still/bake boost, reset to 1.0 at teardown. Nav Night Mode is byte-identical.
  A._nightPLScale = 1.0;           // CURRENT multiplier on every night PL's intensity
  A._nightPLScaleStill = 1.0;      // staging value — §STAGED_PL_CUT RETIRED (§LIGHT_ONE_SCALE L1, audit #37: a 0.5 cut after the lux
                                   // calibration left room-less lamps at 250 lx vs the cited 500; lamps now carry their calibrated output)
  // §NIGHT_LIGHT_MIX (2026-07-27, user: "if we can have a mix of amber, and bluish etc").
  // One flat 0xffe4b5 for every fixture is what makes a lit building read as a single lamp repeated
  // N times. Real interiors mix colour temperature by FITTING TYPE, so derive it from the fitting
  // rather than randomising: fluorescent/LED troffers and battens are cool, downlights/sconces/
  // pendants are warm, exit signage is its own green. Where the model states the temperature —
  // Terminal's families carry "cw" and "ww" in the name — that wins over the type default, because
  // stated data beats a convention. These are STATED constants, in Kelvin-ish sRGB, not tuned per
  // building; a fitting type that matches nothing keeps the original amber.
  var NIGHT_COOL   = 0xdce8ff;   // ~5000K, fluorescent/LED troffer
  var NIGHT_WARM   = 0xffdca8;   // ~2900K, downlight / sconce / pendant
  var NIGHT_AMBER  = 0xffe4b5;   // the original, and the fallback
  var NIGHT_EXIT   = 0x9bffc0;   // running-man signage green
  // §NIGHT_MIX_RATIO (2026-07-27, user: "and can we have say 20%/20% blue/amber?"). The type-derived
  // mix above follows the model, which on the Clinic lands ~71% cool / 28% warm — accurate, but a
  // corridor of identical troffers still reads uniform. This lays a DELIBERATE ratio over it: a
  // stated share of fixtures get a distinctly blue or amber cast regardless of type, which is what
  // gives an interior the mixed-temperature look real photographs have.
  //
  // Assignment is a stable hash of the fixture's own name+position, NOT Math.random and NOT the
  // query's row order: the same building must light the same way on every run, or two bakes of one
  // film disagree frame to frame and the whole thing shimmers. Set either share to 0 to switch that
  // colour off and fall back entirely to the type-derived mix.
  A._nightMixBlue  = 0.20;   // share of fixtures forced distinctly blue
  A._nightMixAmber = 0.20;   // share forced distinctly amber
  var NIGHT_MIX_BLUE  = 0xa8c8ff;   // cold cast, clearly blue against the warm
  var NIGHT_MIX_AMBER = 0xffb45c;   // strong amber, warmer than NIGHT_WARM
  // §NIGHT_MIX_WHITE (2026-07-27, user: "can we have 20/20/60 - amber/blue/white lighting?").
  // The 20/20 buckets already existed; the remaining 60% fell through to the TYPE-derived cool/warm
  // tints, so the mix was never actually 20/20/60 — it was 20/20/(a spread of warm and cool). This
  // makes the majority bucket explicitly white, which is also what a modern LED building looks like:
  // mostly neutral, with amber and blue as character rather than as the base note.
  // Pure 0xffffff reads clinical, and it would throw away temperature the model actually STATES
  // (Terminal's family names carry cw/ww), so the white bucket is neutral by default and tinted a
  // few points when the model says which it is. The 20/20/60 SHARES stay exact either way — the
  // stated data changes the shade of the white bucket, never which bucket a fixture lands in.
  var NIGHT_MIX_WHITE = 0xffffff;   // neutral — the 60%
  var NIGHT_WHITE_COOL = 0xf2f6ff;  // stated cw/cool — white with a touch of blue
  var NIGHT_WHITE_WARM = 0xfff4e4;  // stated ww/warm — white with a touch of amber
  function _mixHash(key) {
    // FNV-1a, then to [0,1). Deterministic across sessions and machines.
    var h = 2166136261;
    for (var i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 100000) / 100000;
  }
  // ONE test for "is this an exit sign", shared by every rule that treats signage differently
  // (colour, §LAMP_SHAPE_COLOUR's exit count) — they must never disagree about which fittings are signage.
  A.nightIsExitSign = function(name) {
    var n = String(name || '').toLowerCase();
    return n.indexOf('exit') >= 0 || n.indexOf('keluar') >= 0 || n.indexOf('signage') >= 0;
  };
  A.nightLightColor = function(name, key) {
    var n = String(name || '').toLowerCase();
    // Exit signage keeps its own colour whatever the ratio says — a green running-man sign that
    // came out blue would be wrong, not stylish.
    if (A.nightIsExitSign(n)) return NIGHT_EXIT;
    if (key !== undefined) {
      var h = _mixHash(String(key));
      if (h < A._nightMixBlue) return NIGHT_MIX_BLUE;                      // 20%
      if (h < A._nightMixBlue + A._nightMixAmber) return NIGHT_MIX_AMBER;  // 20%
      // §NIGHT_MIX_WHITE — the remaining 60%. FLAT white, user's call: the cw/ww tinting was offered
      // and declined, so stated temperature no longer changes the shade here either. 20/20/60 exact.
      return NIGHT_MIX_WHITE;
    }
    if (!n) return NIGHT_AMBER;
    if (/\bcw\b|cool/.test(n)) return NIGHT_COOL;      // stated in the model — outranks the type default
    if (/\bww\b|warm/.test(n)) return NIGHT_WARM;
    if (n.indexOf('troffer') >= 0 || n.indexOf('batten') >= 0 || n.indexOf('t8') >= 0 ||
        n.indexOf('recessed_mprl') >= 0 || n.indexOf('low bay') >= 0) return NIGHT_COOL;
    if (n.indexOf('downlight') >= 0 || n.indexOf('sconce') >= 0 || n.indexOf('pendant') >= 0 ||
        n.indexOf('surface mounted') >= 0) return NIGHT_WARM;
    return NIGHT_AMBER;
  };
  // §LAMP_SHAPE_COLOUR (2026-09-24, red1 via watcher: "round lights soft amber, rectangular ones white; it gives
  // good reflective play on the surfaces"). Alt+S only (A._stillShapeColour, set by effects.js staging); films and
  // nav keep §NIGHT_LIGHT_MIX. Shape from the fixture's OWN mesh, never its name: plan = local X/Z (local Y is up,
  // same convention as §GLOW_TRUE_BOTTOM); fill = convex-hull area / bbox area (disc 0.785, rectangle 1.0).
  var LAMP_ROUND_FILL_MIN = 0.70, LAMP_ROUND_FILL_MAX = 0.86, LAMP_ROUND_ASPECT_MAX = 1.25, LAMP_RECT_FILL_MIN = 0.93;
  var LAMP_BODY_SLICE = 0.25, LAMP_LINEAR_ASPECT = 2.0;   // §LAMP_SHAPE_FACE
  var _lampShapeByHash = {};
  // §MIN_AREA_RECT — tightest rectangle at ANY angle around a 2-D point set: convex hull + rotating calipers.
  // Shared by the lamp shape test (_hullFill, §LAMP_SHAPE_FACE) and Measure item size (measure.js §MEASURE_ITEM).
  // Returns { w, d, ux, uy, u0, u1, v0, v1, hullArea }: w along unit axis (ux,uy), d along its normal (−uy,ux);
  // u/v bounds in that frame. Sorts `pts` in place.
  A.minAreaRect = function(pts) {
    if (pts.length < 3) return null;
    pts.sort(function(a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], up = [];
    for (var k = 0; k < pts.length; k++) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], pts[k]) <= 0) lo.pop(); lo.push(pts[k]); }
    for (var j = pts.length - 1; j >= 0; j--) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], pts[j]) <= 0) up.pop(); up.push(pts[j]); }
    var hull = lo.slice(0, -1).concat(up.slice(0, -1)); if (hull.length < 3) return null;
    var area = 0; for (var h = 0; h < hull.length; h++) { var q = hull[h], r = hull[(h + 1) % hull.length]; area += q[0] * r[1] - r[0] * q[1]; }
    area = Math.abs(area) / 2;
    var best = null;
    for (var e = 0; e < hull.length; e++) {
      var p0 = hull[e], p1 = hull[(e + 1) % hull.length], ex = p1[0] - p0[0], ey = p1[1] - p0[1], L = Math.hypot(ex, ey);
      if (L < 1e-9) continue; ex /= L; ey /= L;
      var u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (var t = 0; t < hull.length; t++) { var u = hull[t][0] * ex + hull[t][1] * ey, v = -hull[t][0] * ey + hull[t][1] * ex;
        if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
      var w = u1 - u0, d = v1 - v0;
      if (w > 1e-4 && d > 1e-4 && (!best || w * d < best.w * best.d)) best = { w: w, d: d, ux: ex, uy: ey, u0: u0, u1: u1, v0: v0, v1: v1 };
    }
    if (!best) return null;
    best.hullArea = area;
    return best;
  };
  // Convex-hull fill of a 2-D point set: hull area / bbox area, plus aspect and the hull area itself.
  // Tightest box at ANY angle, not the axis-aligned one: Hospital's fixture meshes carry their yaw in the vertices,
  // and a rotated rectangle in an axis box reads 0.5-0.9 fill, i.e. "round". A disc is 0.785 at every angle; a
  // rectangle is 1.0 at every angle.
  function _hullFill(pts) {
    var best = A.minAreaRect(pts);
    if (!best) return null;
    return { fill: best.hullArea / (best.w * best.d), aspect: Math.max(best.w, best.d) / Math.min(best.w, best.d), area: best.hullArea };
  }
  // §LAMP_SHAPE_FACE (watcher go, 2026-09-24). Measured on HHS: "biggest face" picks the wrong face (a linear
  // pendant's side, a round downlight's side), so the rule is PLAN FIRST, then the elevations:
  //  1. plan (X/Z) of the lamp BODY only — vertices in the bottom LAMP_BODY_SLICE of the height, so a pendant's
  //     rods and hangers drop out. Round / rect by the fill+aspect bands; a long body (aspect >= LAMP_LINEAR_ASPECT,
  //     fill >= LAMP_ROUND_FILL_MIN) is a linear fitting = rect.
  //  2. plan undecided -> the two elevations (X/Y, Z/Y), full mesh — a wall sconce's disc faces sideways. Round/rect
  //     bands only; if they disagree, ambiguous.
  function _fixtureFaceFill(geo) {
    var pos = geo.attributes && geo.attributes.position; if (!pos || pos.count < 3) return null;
    var minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < pos.count; i++) { var y = pos.getY(i); if (y < minY) minY = y; if (y > maxY) maxY = y; }
    var cut = minY + (maxY - minY) * LAMP_BODY_SLICE;
    var plan = [], xy = [], zy = [];
    for (var n = 0; n < pos.count; n++) {
      var x = pos.getX(n), yy = pos.getY(n), z = pos.getZ(n);
      if (yy <= cut + 1e-6) plan.push([x, z]);
      xy.push([x, yy]); zy.push([z, yy]);
    }
    var faces = { plan: _hullFill(plan), xy: _hullFill(xy), zy: _hullFill(zy) };
    function band(f, linear) {
      if (!f) return null;
      if (f.fill >= LAMP_RECT_FILL_MIN) return 'rect';
      if (f.fill >= LAMP_ROUND_FILL_MIN && f.fill <= LAMP_ROUND_FILL_MAX && f.aspect <= LAMP_ROUND_ASPECT_MAX) return 'round';
      if (linear && f.aspect >= LAMP_LINEAR_ASPECT && f.fill >= LAMP_ROUND_FILL_MIN) return 'rect';
      return null;
    }
    var shape = band(faces.plan, true), face = 'plan';
    // An elevation counts only when it is BIGGER than the plan (a wall sconce): a thin ceiling disc's side view is
    // always a flat rectangle, so a smaller side face says nothing about its shape.
    var planA = faces.plan ? faces.plan.area : 0;
    if (!shape) {
      var a = (faces.xy && faces.xy.area > planA) ? band(faces.xy, false) : null, b = (faces.zy && faces.zy.area > planA) ? band(faces.zy, false) : null;
      shape = (a && b && a !== b) ? null : (a || b); face = a ? 'xy' : (b ? 'zy' : '-');
    }
    var pf = faces.plan || {};
    return { shape: shape || 'ambiguous', face: face, fill: pf.fill, aspect: pf.aspect, faces: faces };
  }
  // Witness hook: the raw plan metrics behind a fixture's shape call (fill, aspect, plan w/d, height, verts).
  A._lampShapeMetrics = function(p) {
    var gh = p && p.__ghash, g = gh && A.meshCache && A.meshCache[gh]; if (!g) return null;
    var f = _fixtureFaceFill(g); if (!g.boundingBox) g.computeBoundingBox(); var bb = g.boundingBox;
    return f && { fill: f.fill, aspect: f.aspect, face: f.face, faces: f.faces, w: bb.max.x - bb.min.x, d: bb.max.z - bb.min.z, h: bb.max.y - bb.min.y,
      verts: g.attributes.position.count, shape: A.nightFixtureShape(p) };
  };
  // 'round' | 'rect' | 'ambiguous' | 'nomesh' — cached per geometry hash.
  A.nightFixtureShape = function(p) {
    var gh = p && p.__ghash; if (!gh || !A.meshCache || !A.meshCache[gh]) return 'nomesh';
    if (_lampShapeByHash[gh]) return _lampShapeByHash[gh];
    var f = _fixtureFaceFill(A.meshCache[gh]);
    return (_lampShapeByHash[gh] = f ? f.shape : 'ambiguous');
  };
  // ══ §FIXTURE_FACE (Z25, 2026-09-28 — bim-compiler prompts/PHOTOREAL_STILL_RENDER.md "Z25 SPEC", audit #43) ═══════
  // MEASURED (HHS pose …583845329, §FIXTURE_PIXELS): every fixture pixel = emissive ffe4b5 x 0.3 = 6818 cd/m2 at the still's
  // exposure (meter 51 cd/m2) -> 944/955 samples clipped white; faces down 539 / side 379 / up 37 ALL glow — the whole mesh
  // emits, housing included. HOW FIXTURES ARE DRAWN (§FIXTURE_DRAW probe, HHS): 410/416 lamps drawn — 345 in 9 BatchedMesh
  // (one addGeometry range PER ELEMENT, 342 geometry hashes) + 65 in 1 InstancedMesh (one hash, 65 instances) — all 10
  // objects on ONE shared MeshStandardMaterial (emissive ffe4b5 x 0.3). So the material cannot say which face emits (that is
  // per GEOMETRY: the §LAMP_SHAPE_FACE call per hash) nor how bright (that is per LAMP: its own I). Hence:
  //  (a) a per-vertex attribute aFixFace on the DRAWN geometry — 0 = no data (drawn as today), 1 = housing (emissive 0),
  //      1 + s = the emitting face at s x the material's emissive. BatchedMesh: written over the element's own vertex range
  //      (_geometryInfo[_instanceInfo[slot].geometryIndex], r186) so s is per lamp; InstancedMesh: the mask on the shared
  //      geometry (1 / 2) and s per instance in aFixInst (InstancedBufferAttribute); a single Mesh: 1 / 1 + s. Triangle rule
  //      from the face §LAMP_SHAPE_FACE picked for the hash: plan -> horizontal triangles (|n.y| > FIXFACE_COS, sign-free:
  //      IFC meshes wind either way) whose centroid lies in the body slice (bottom LAMP_BODY_SLICE of the height, local -Y);
  //      xy -> |n.z| > FIXFACE_COS either sign; zy -> |n.x| > FIXFACE_COS either sign. Ambiguous shape / no mesh -> the whole
  //      mesh as today (value 2), counted. A vertex on both a face and a housing triangle takes the face (max).
  //  (b) L = Phi / (pi A_face): Phi = the lamp's own flux exactly as the shader lights the room with it — an omni point source
  //      (audit #40) of intensity I = A._lampData.lamps[].I after §LAMP_EN, I x luxPer = cd, so Phi = 4 pi I luxPer lm and
  //      emissive = L / luxPer = 4 I / A_face (luxPer cancels; the calibration is the same one the lamps use). A_face = the
  //      hull area _fixtureFaceFill computes for the picked face. s = emissive / the material's emissiveIntensity. A lamp with
  //      no I (not in the lamp data: pool path, capped, film) keeps s = 1 (the 0.3, face only) and is counted UNSOURCED.
  //  (c) §FIXTURE_FACE per press. Alt+S only: uFixFace (ONE shared uniform) = 1 for the still, 0 at teardown — navigation and
  //      films draw the whole mesh exactly as before (the attribute is inert at 0, no recompile either way: the patch is
  //      installed when night glow first touches the material, which recompiles it anyway).
  var FIXFACE_COS = 0.7;
  A._fixFaceU = { value: 0 };   // shared by every patched lamp material's program (sourced_light's uniform pattern)
  var _fixFaceByHash = {};      // ghash -> { face, area, mask: Uint8Array, faceTris, tris } | null (ambiguous / no face area)
  A._fixFacePatch = function(m) {
    if (!m || m.__fixFace || !m.emissive) return false;
    m.__fixFace = true;
    var prev = m.onBeforeCompile, prevKeyFn = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null;
    // the default program key is onBeforeCompile.toString(): wrapping every material with the same wrapper would key two
    // different inner hooks (triplanar vs grain) to ONE program — keep the inner hook's own key text under ours
    var innerKey = prevKeyFn ? null : (prev ? prev.toString() : '');
    m.customProgramCacheKey = function() { return (prevKeyFn ? prevKeyFn.call(m) : innerKey) + '|fixface'; };
    m.onBeforeCompile = function(sh, renderer) {
      if (prev) prev.call(this, sh, renderer);
      sh.uniforms.uFixFace = A._fixFaceU;
      var v0 = sh.vertexShader, f0 = sh.fragmentShader;
      sh.vertexShader = v0
        .replace('#include <common>', '#include <common>\nattribute float aFixFace;\n#ifdef USE_INSTANCING\nattribute float aFixInst;\n#endif\nvarying float vFixEmit;\nvarying float vFixDome;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float _ff = aFixFace; float _fi = 1.0;\n#ifdef USE_INSTANCING\n_fi = aFixInst;\n#endif\nvFixDome = ( _ff > 999.5 ) ? 1.0 : 0.0; if ( _ff > 999.5 ) _ff -= 1000.0;\nvFixEmit = ( _ff <= 0.0 ) ? 1.0 : max( 0.0, _ff - 1.0 ) * _fi; }');
      sh.fragmentShader = f0
        .replace('#include <common>', '#include <common>\nuniform float uFixFace;\nvarying float vFixEmit;\nvarying float vFixDome;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif ( uFixFace > 1.5 ) totalEmissiveRadiance = vec3( 0.0 ); else if ( uFixFace > 0.5 ) { totalEmissiveRadiance *= vFixEmit; if ( vFixDome > 0.5 ) totalEmissiveRadiance *= 0.55 + 0.45 * abs( dot( normalize( normal ), normalize( vViewPosition ) ) ); }');   // 2 = §METER_FIXFACE (meter pass only)
      if (sh.vertexShader.indexOf('vFixEmit =') < 0 || sh.fragmentShader.indexOf('*= vFixEmit') < 0) {
        console.warn('§FIXTURE_FACE_PATCH_MISS mat=' + (m.name || m.type) + ' vert=' + (sh.vertexShader.indexOf('vFixEmit =') >= 0) + ' frag=' + (sh.fragmentShader.indexOf('*= vFixEmit') >= 0) + ' (anchors not found — this material keeps whole-mesh emissive)');
      }
    };
    return true;
  };
  // per hash: the face + its hull area (from _fixtureFaceFill) and the per-vertex mask by the triangle rule above
  function _fixtureFaceInfo(gh, geo) {
    if (Object.prototype.hasOwnProperty.call(_fixFaceByHash, gh)) return _fixFaceByHash[gh];
    var out = null, ff = geo ? _fixtureFaceFill(geo) : null, pos = geo && geo.attributes && geo.attributes.position;
    if (ff && pos && ff.shape !== 'ambiguous' && (ff.face === 'plan' || ff.face === 'xy' || ff.face === 'zy') && ff.faces[ff.face] && ff.faces[ff.face].area > 0) {
      var idx = geo.index, nV = pos.count, nT = Math.floor((idx ? idx.count : nV) / 3), mask = new Uint8Array(nV), faceTris = 0, face = ff.face;
      var minY = Infinity, maxY = -Infinity;
      for (var i = 0; i < nV; i++) { var y = pos.getY(i); if (y < minY) minY = y; if (y > maxY) maxY = y; }
      var cut = minY + (maxY - minY) * LAMP_BODY_SLICE;
      for (var t = 0; t < nT; t++) {
        var ia = idx ? idx.getX(t * 3) : t * 3, ib = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, ic = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
        var ax = pos.getX(ia), ay = pos.getY(ia), az = pos.getZ(ia);
        var bx = pos.getX(ib) - ax, by = pos.getY(ib) - ay, bz = pos.getZ(ib) - az, cx = pos.getX(ic) - ax, cy = pos.getY(ic) - ay, cz = pos.getZ(ic) - az;
        var nx = by * cz - bz * cy, ny = bz * cx - bx * cz, nz = bx * cy - by * cx, l = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (!(l > 0)) continue;
        nx /= l; ny /= l; nz /= l;
        var hit = false;
        if (face === 'plan') hit = Math.abs(ny) > FIXFACE_COS && (ay + pos.getY(ib) + pos.getY(ic)) / 3 <= cut + 1e-6;
        else if (face === 'xy') hit = Math.abs(nz) > FIXFACE_COS;
        else hit = Math.abs(nx) > FIXFACE_COS;
        if (hit) { faceTris++; mask[ia] = 1; mask[ib] = 1; mask[ic] = 1; }
      }
      out = faceTris > 0 ? { face: face, area: ff.faces[face].area, mask: mask, faceTris: faceTris, tris: nT } : null;
      // §DOME_GLOW (red1 2026-10-02 via the Alt+C session: "the wall lamps need to smooth over or all proper lighted glowing but still
      // retain its half sphere … confused to divide between its casing and light bulb"): on a ROUND fixture the axis rule above lights
      // only the triangles within 45 deg of the face axis — a disc plus a jagged ring on a dome, the rest dark. A round fixture now emits
      // from its WHOLE mesh (no casing/bulb guess), its flux spread over the dome (area = 2 x the face disc, a hemisphere's 2 pi r^2
      // over pi r^2), and the shader keeps the dome readable by limb darkening (0.55 + 0.45 |n.v|, AUTHORED). &domeglow=0 = the axis rule.
      if (out && ff.shape === 'round' && !/[?&]domeglow=0/.test(location.search)) { for (var dv = 0; dv < nV; dv++) mask[dv] = 1; out.dome = true; out.area = 2 * ff.faces[face].area; out.faceTris = nT; }
    }
    return (_fixFaceByHash[gh] = out);
  }
  function _pq(a) { if (!a.length) return '-'; a = a.slice().sort(function(x, y) { return x - y; }); var f = function(v) { return v >= 100 ? Math.round(v) : +v.toPrecision(3); }; return f(a[0]) + '/' + f(a[a.length >> 1]) + '/' + f(a[a.length - 1]); }
  // Alt+S: write the attributes for every drawn lamp and switch the faces on. Returns the §FIXTURE_FACE record (null = not applied).
  A._fixtureFaceApply = function() {
    var t0 = performance.now();
    if (!A._nightGlowMats || !A.scene || !A.guidMap) { console.log('§FIXTURE_FACE INCONCLUSIVE — no night glow materials (night mode off?)'); return null; }
    if (A._stillLampsOff) { console.log('§FIXTURE_FACE skipped — lamps off for this still (§STILL_GLOW), fixture emissive is 0'); return null; }
    if (A._stillFixFace === false || /[?&]fixface=0/.test(location.search)) { console.log('§FIXTURE_FACE off (&fixface=0 / APP._stillFixFace=false) — whole-mesh emissive as before (A/B)'); return null; }
    var lamps = A._nightFixtureWorldPositions() || [];
    var lp = (window.LightLaw && LightLaw.luxPer) ? LightLaw.luxPer(A._stillCalibSunLux, A._stillCalibSunI) : ((A._stillCalibSunI > 0) ? (A._stillCalibSunLux || 0) / A._stillCalibSunI : null);
    var glow = new Set(), eIs = [];
    A._nightGlowMats.forEach(function(g) { if (g && g.mat && !g.win) { glow.add(g.mat); if (eIs.indexOf(g.mat.emissiveIntensity) < 0) eIs.push(g.mat.emissiveIntensity); } });
    var byGuid = {}, k;
    for (k in A.guidMap) { var g0 = A.guidMap[k]; if (g0) (byGuid[g0] || (byGuid[g0] = [])).push(k); }
    var IbyGuid = {}, LD = A._lampData && A._lampData.lamps;
    if (LD) for (var li = 0; li < LD.length; li++) if (LD[li].guid) IbyGuid[LD[li].guid] = LD[li].I;
    var R = { fixtures: 0, faceEmit: 0, housingDark: 0, ambiguous: 0, unsourced: 0, synthetic: 0, notDrawn: 0, noGlowMat: 0, misaligned: 0, hashes: 0,
      byFace: { plan: 0, xy: 0, zy: 0 }, byType: { batched: 0, instanced: 0, mesh: 0 }, faceTris: 0, tris: 0, L: [], phi: [], area: [], s: [] };
    var touched = new Set(), seenHash = {};
    lamps.forEach(function(p) {
      if (!p.__guid) { R.synthetic++; return; }
      var ks = byGuid[p.__guid]; if (!ks) { R.notDrawn++; return; }
      R.fixtures++;
      var gh = p.__ghash, ff = null, wrote = 0;
      ks.forEach(function(key) {
        var us = key.indexOf('_'), oid = parseInt(us >= 0 ? key.slice(0, us) : key, 10), slot = us >= 0 ? parseInt(key.slice(us + 1), 10) : -1;
        var o = A.scene.getObjectById(oid); if (!o || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
        var ms = Array.isArray(o.material) ? o.material : [o.material];
        if (!ms.some(function(m) { return glow.has(m); })) { R.noGlowMat++; return; }
        var eI = 0; ms.forEach(function(m) { if (glow.has(m) && m.emissiveIntensity > eI) eI = m.emissiveIntensity; });
        var G = o.geometry, nVg = G.attributes.position.count, attr = G.getAttribute('aFixFace'), v;
        if (!attr || attr.count !== nVg) { attr = new THREE.BufferAttribute(new Float32Array(nVg), 1); G.setAttribute('aFixFace', attr); }
        var arr = attr.array;
        // the face from the fixture's own geometry: the instanced mesh's geometry IS the hash; batched/mesh read the hash's cache
        var src = o.isInstancedMesh ? G : (gh && A.meshCache ? A.meshCache[gh] : null), hk = o.isInstancedMesh ? (o.userData && o.userData.hash) || gh : gh;
        ff = (src && hk) ? _fixtureFaceInfo(hk, src) : null;
        if (hk && !seenHash[hk]) { seenHash[hk] = 1; R.hashes++; }
        var I = IbyGuid[p.__guid], s = 1, sourced = !!(ff && I != null && I > 0 && lp > 0 && eI > 0);
        if (sourced) { var em = 4 * I / ff.area; s = em / eI; R.L.push(em * lp); R.phi.push(4 * Math.PI * I * lp); R.area.push(ff.area); R.s.push(s); }
        if (o.isBatchedMesh) {
          var ii = o._instanceInfo && o._instanceInfo[slot], gi = ii && o._geometryInfo && o._geometryInfo[ii.geometryIndex];
          if (!gi || !(gi.vertexStart >= 0) || !(gi.vertexCount > 0) || gi.vertexStart + gi.vertexCount > nVg) { R.misaligned++; return; }
          var vs = gi.vertexStart, vc = gi.vertexCount;
          if (ff && vc !== ff.mask.length) { R.misaligned++; ff = null; }
          if (!ff) { for (v = 0; v < vc; v++) arr[vs + v] = 2; }
          else { var dk = ff.dome ? 1000 : 0; for (v = 0; v < vc; v++) arr[vs + v] = ff.mask[v] ? dk + 1 + s : 1; }
          R.byType.batched++; touched.add(attr); wrote++;
        } else if (o.isInstancedMesh) {
          if (!attr.__fixFilled) {   // the mask once per shared geometry
            attr.__fixFilled = true;
            if (!ff || nVg !== ff.mask.length) { for (v = 0; v < nVg; v++) arr[v] = 2; } else { for (v = 0; v < nVg; v++) arr[v] = ff.mask[v] ? (ff.dome ? 1002 : 2) : 1; }
            touched.add(attr);
          }
          var ia = G.getAttribute('aFixInst');
          if (!ia || ia.count < o.count) { var fa = new Float32Array(o.count); fa.fill(1); ia = new THREE.InstancedBufferAttribute(fa, 1); G.setAttribute('aFixInst', ia); }
          if (slot >= 0 && slot < ia.count) { ia.array[slot] = ff ? s : 1; touched.add(ia); }
          R.byType.instanced++; wrote++;
        } else if (o.isMesh) {
          if (!ff || nVg !== ff.mask.length) { if (ff) R.misaligned++; ff = null; for (v = 0; v < nVg; v++) arr[v] = 2; }
          else { var dk2 = ff.dome ? 1000 : 0; for (v = 0; v < nVg; v++) arr[v] = ff.mask[v] ? dk2 + 1 + s : 1; }
          R.byType.mesh++; touched.add(attr); wrote++;
        }
        if (ff && !sourced) R.unsourced++;
      });
      if (!wrote) return;
      if (ff) { R.faceEmit++; if (ff.dome) R.dome = (R.dome || 0) + 1; if (ff.faceTris < ff.tris) R.housingDark++; R.byFace[ff.face]++; R.faceTris += ff.faceTris; R.tris += ff.tris; }
      else R.ambiguous++;
    });
    // §FIXTURE_FACE_NONLUM — MEASURED at the same HHS pose (GREEN 1): 515 of the 539 down-facing emissive pixels sat on elements
    // that are NOT in the fixture list at all (HHS has no IfcLightFixture, so the glow is keyed to '|IfcFlowTerminal': ceiling
    // diffusers and grilles glow at 0.3 — the pre-existing "others got accidentally lighted" spill named at
    // _applyNightGlowToMatCache). §NIGHT_FIXTURE_VOCAB is the ONE selector of luminaires; the shared material cannot apply it,
    // the per-element attribute can: every element drawn with a lamp glow material that the vocabulary did not select is drawn
    // with emissive 0 (attribute 1) for the still — lit like any surface. Counted (nonLuminaire=). &fixnonlum=0 = the spill as before.
    var nonLum = 0, nonLumObjs = 0, nonLumOn = !(A._stillFixNonLum === false || /[?&]fixnonlum=0/.test(location.search));
    if (nonLumOn) {
      var lampGuid = {}; lamps.forEach(function(p) { if (p.__guid) lampGuid[p.__guid] = 1; });
      A.scene.traverse(function(o) {
        if (!(o.isMesh || o.isInstancedMesh || o.isBatchedMesh) || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
        var ms = Array.isArray(o.material) ? o.material : [o.material];
        if (!ms.some(function(m) { return glow.has(m); })) return;
        var G = o.geometry, nVg = G.attributes.position.count, attr = G.getAttribute('aFixFace'), v, n0 = nonLum;
        if (!attr || attr.count !== nVg) { attr = new THREE.BufferAttribute(new Float32Array(nVg), 1); G.setAttribute('aFixFace', attr); }
        var arr = attr.array;
        if (o.isBatchedMesh) {
          var II = o._instanceInfo || [], GI = o._geometryInfo || [];
          for (var si = 0; si < II.length; si++) {
            if (!II[si] || II[si].active === false) continue;
            if (lampGuid[A.guidMap[o.id + '_' + si]]) continue;
            var gi2 = GI[II[si].geometryIndex]; if (!gi2 || !(gi2.vertexStart >= 0) || !(gi2.vertexCount > 0) || gi2.vertexStart + gi2.vertexCount > nVg) continue;
            for (v = 0; v < gi2.vertexCount; v++) arr[gi2.vertexStart + v] = 1;
            nonLum++;
          }
          if (nonLum > n0) touched.add(attr);
        } else if (o.isInstancedMesh) {
          var ia2 = G.getAttribute('aFixInst');
          if (!ia2 || ia2.count < o.count) { var fa2 = new Float32Array(o.count); fa2.fill(1); ia2 = new THREE.InstancedBufferAttribute(fa2, 1); G.setAttribute('aFixInst', ia2); }
          if (!attr.__fixFilled) { attr.__fixFilled = true; for (v = 0; v < nVg; v++) arr[v] = 2; touched.add(attr); }   // no lamp of this hash: whole mesh x aFixInst
          for (var ii2 = 0; ii2 < o.count && ii2 < ia2.count; ii2++) { if (lampGuid[A.guidMap[o.id + '_' + ii2]]) continue; ia2.array[ii2] = 0; nonLum++; }
          if (nonLum > n0) touched.add(ia2);
        } else if (o.isMesh) {
          if (lampGuid[A.guidMap[o.id]] || lampGuid[o.userData && o.userData.guid]) return;
          for (v = 0; v < nVg; v++) arr[v] = 1;
          nonLum++; touched.add(attr);
        }
        if (nonLum > n0) nonLumObjs++;
      });
    }
    R.nonLuminaire = nonLum; R.nonLuminaireObjs = nonLumObjs; R.nonLumOn = nonLumOn;
    touched.forEach(function(a) { a.needsUpdate = true; });
    A._fixFaceU.value = 1;
    if (A.markDirty) A.markDirty();
    R.ms = Math.round(performance.now() - t0);
    var line = '§FIXTURE_FACE fixtures=' + R.fixtures + ' faceEmit=' + R.faceEmit + ' domeGlow(round, whole mesh, limb-darkened)=' + (R.dome || 0) + ' housingDark=' + R.housingDark + ' ambiguous(wholeMesh)=' + R.ambiguous +
      ' unsourced(0.3 kept)=' + R.unsourced + ' byFace=plan:' + R.byFace.plan + '/xy:' + R.byFace.xy + '/zy:' + R.byFace.zy +
      ' byType=batched:' + R.byType.batched + '/instanced:' + R.byType.instanced + '/mesh:' + R.byType.mesh + ' hashes=' + R.hashes +
      ' faceTris/tris=' + R.faceTris + '/' + R.tris + ' L(cd/m2) min/p50/max=' + _pq(R.L) + ' Phi(lm)=' + _pq(R.phi) + ' A_face(m2)=' + _pq(R.area) + ' s=' + _pq(R.s) +
      ' luxPer=' + (lp ? lp.toFixed(1) : '-') + ' eI=' + eIs.join(',') + ' glowMats=' + glow.size + ' synthetic=' + R.synthetic + ' notDrawn=' + R.notDrawn + ' noGlowMat=' + R.noGlowMat +
      ' misaligned=' + R.misaligned + ' nonLuminaire(glow material, not in the fixture list -> emissive 0)=' + (nonLumOn ? R.nonLuminaire + ' in ' + R.nonLuminaireObjs + ' objs' : 'off (&fixnonlum=0)') +
      ' lampData=' + (LD ? LD.length + (A._lampData.enDone ? ' (EN applied)' : ' (EN NOT applied)') : 'none') + ' ms=' + R.ms +
      ' (Phi = 4 pi I luxPer: the omni point source the shader lights with, audit #40; L = Phi/(pi A); emissive = L/luxPer = 4I/A)';
    if (!R.fixtures) line = '§FIXTURE_FACE VACUOUS ' + line.slice('§FIXTURE_FACE '.length);
    console.log(line);
    A._fixtureFaceLast = R;
    return R;
  };
  A._fixtureFaceRestore = function() {
    if (!A._fixFaceU.value) return;
    A._fixFaceU.value = 0;
    if (A.markDirty) A.markDirty();
    console.log('§FIXTURE_FACE restored uFixFace=0 (whole-mesh emissive as before; attributes stay, inert)');
  };
  // The one colour for a fixture's light (see _nightFixtureWorldPositions).
  A.nightFixtureColor = function(p) {
    var base = (p && p.__color !== undefined) ? p.__color : NIGHT_AMBER;
    if (!A._stillShapeColour || !p || p.__exit) return base;
    var sh = A.nightFixtureShape(p);
    return sh === 'round' ? NIGHT_WARM : sh === 'rect' ? NIGHT_MIX_WHITE : base;
  };
  // §NIGHT_PL_INTENSITY_HEURISTIC (2026-09-05) — NOT extracted/real photometric data; a STYLE
  // CONVENTION, same shape and same rank as A.nightLightColor above. Do not mistake this for
  // "_MEASURED" wattage/lumen data — it is not, and must never be logged or documented as such.
  //
  // Investigated first, per this project's Prime Directive (extract, never invent): the shipped
  // elements_meta schema (guid, ifc_class, element_name, storey, discipline, material_name,
  // material_rgba, building — verified live against TerminalHi4D.db and Hospital_extracted.db) has
  // NO property-set table of any kind, and extractIFCtoDB.py's own IsDefinedBy walk
  // (DAGCompiler/python/extractIFCtoDB.py ~L2246) only ever reads IfcRelDefinesByType for a type NAME
  // string — it never reads IfcRelDefinesByProperties, so no Pset_LightFixtureTypeCommon/*General
  // wattage or luminous-flux value is extracted anywhere in this pipeline, for any shipped building.
  // There is nothing real to join on. See prompts/MEP_CLASH_REVEAL_MOVIE.md's dated §STEP2 section
  // for the full investigation.
  //
  // User directive, 2026-09-05: since no real data exists, unblock a type-based heuristic instead of
  // leaving every fixture flat — REUSING A.nightLightColor's EXACT SAME name categories, not a new
  // taxonomy. The troffer/batten/t8/recessed_mprl/low-bay group (today's NIGHT_COOL colour bucket —
  // larger-format, general-illumination fixture types) reads a MODEST amount brighter than the flat
  // baseline; the downlight/sconce/pendant/surface-mounted group (today's NIGHT_WARM bucket —
  // smaller accent/domestic-scale fixture types) reads a MODEST amount dimmer. Everything else
  // (unmatched names, exit signage) stays at exactly today's flat baseline, unchanged.
  //
  // Deliberately excludes nightLightColor's stated cw/ww override: a fixture's colour-temperature
  // LABEL says nothing about its physical size/output, so it is not reused for intensity.
  //
  // Multipliers are small and reasoned off THIS FILE'S OWN tuning history, not invented from
  // nothing: NIGHT_LIGHT_INTENSITY's own comment below records a -20% step as one real tuning
  // increment ("2.5->2.0, -20%, indoor MEP-reveal bake still reads too bright"). ±15% here is
  // deliberately smaller than that already-live step, so adding per-type variance cannot swing the
  // room brighter/dimmer overall than the existing tuned baseline already sits at.
  var NIGHT_PL_INTENSITY_COOL_MULT = 1.15;   // troffer/batten/t8/recessed_mprl/low-bay — +15%, heuristic
  var NIGHT_PL_INTENSITY_WARM_MULT = 0.85;   // downlight/sconce/pendant/surface-mounted — -15%, heuristic
  A.nightLightIntensityMult = function(name) {
    var n = String(name || '').toLowerCase();
    if (!n) return 1;
    if (n.indexOf('troffer') >= 0 || n.indexOf('batten') >= 0 || n.indexOf('t8') >= 0 ||
        n.indexOf('recessed_mprl') >= 0 || n.indexOf('low bay') >= 0) return NIGHT_PL_INTENSITY_COOL_MULT;
    if (n.indexOf('downlight') >= 0 || n.indexOf('sconce') >= 0 || n.indexOf('pendant') >= 0 ||
        n.indexOf('surface mounted') >= 0) return NIGHT_PL_INTENSITY_WARM_MULT;
    return 1;   // everything else (including exit signage) — unchanged flat baseline
  };
  var NIGHT_LIGHT_RANGE = 0; // §S277d: 0 = infinite range — no artificial cutoff, inverse-square does the physics (restores overhang/doorway/corridor spillover when outside)
  A.NIGHT_LIGHT_INTENSITY_BASE = 2.0;   // §SOURCED_LIGHT_CALIB reads the lamp base (kept equal to NIGHT_LIGHT_INTENSITY below)
  var NIGHT_LIGHT_INTENSITY = 2.0; // §S277d, reduced 8.0->6.5->4.5->2.5 2026-08-08, ->2.0 2026-08-14 (user: -20%, indoor MEP-reveal bake still reads too bright)
  // §NIGHT_LIGHT_NEARFIELD (2026-08-13, user: "bright lighting up surrounding when afar, but when
  // near not evident"). Confirmed against three.module.min.js's own shader (not guessed):
  // `getDistanceAttenuation` = 1 / max(pow(lightDistance, decayExponent), 0.01) — no lower
  // distance clamp beyond that 0.01 floor (~4.6cm). At decay=1.5, falloff hits ~11.2x base
  // intensity at 0.2m and ~2.8x at 0.5m; under ACESFilmic tonemapping (exposure=0.45) that's
  // enough to clip a close surface to a flat/blown highlight instead of a readable graded glow —
  // reading as "nothing visible" up close for the opposite reason of being too dim. Lowered
  // 1.5->1.0 (linear): same maths at 0.2m/0.5m falls to ~5x/2x instead of ~11.2x/2.8x, AND at long
  // range decay=1.0 falls off SLOWER than 1.5 (reaches further, not less), so the "bright from
  // afar" character this is deliberately NOT trading away. First-pass value, like every other
  // constant in this file — verify live, no pixel-level A/B run (would need a real close-up bake).
  var NIGHT_LIGHT_DECAY = 1.0; // was 1.5 — between linear (1) and quadratic (2), reaches further than physics
  // §STILL_DIALS (2026-09-24, red1: "indoor lighting is not throwing enough, so it is a knob") — Alt+S-only lamp
  // strength and fall-off, set by effects.js per press (null outside an Alt+S still). typeof, never ||: 0 means 0.
  A._nightLightDecayDefault = NIGHT_LIGHT_DECAY;
  // §LAMP_CAP_FADE (watchdog: nearest-N changes as the camera moves, so a lamp at the boundary would pop on/off): while
  // the cap cuts the set, a kept lamp fades out over the last LAMP_CAP_FADE_M before the farthest kept distance, so it
  // is ~0 when it leaves the set and ramps in when it enters. 1 when not capping.
  var LAMP_CAP_FADE_M = 6;
  function _lampCapFade(d) { return (typeof A._lampCapFarM === 'number') ? Math.max(0, Math.min(1, (A._lampCapFarM - d) / LAMP_CAP_FADE_M)) : 1; }
  function _stillLampMul() { return (typeof A._stillLampMul === 'number') ? A._stillLampMul : 1; }
  function _stillLampDecay() { return (typeof A._stillLampDecayNow === 'number') ? A._stillLampDecayNow : NIGHT_LIGHT_DECAY; }
  function _stillLampRange() { return (typeof A._stillLampRangeNow === 'number') ? A._stillLampRangeNow : NIGHT_LIGHT_RANGE; }   // §LIGHT_STACK arm: &lamprange=

  // §NIGHT_GLOW_REASSERT: extracted from toggleNightMode() so it can be re-called every frame
  // while night mode / photo-staging is active — see the comment at its call site below for why.
  // No-op (cheap) once every current matCache key has already been processed.
  A._applyNightGlowToMatCache = function() {
    if (!A._nightMode || !A._matCache || !A._nightGlowMatKeys) return;
    var mc = A._matCache;
    var _glowCount = 0, _windowGlowCount = 0;
    // KNOWN, PRE-EXISTING, DELIBERATELY NOT FIXED HERE: this asks "does the key contain one of the
    // glow CLASSES", and on the Clinic that list falls back to IfcFlowTerminal (the building has no
    // IfcLightFixture). IfcFlowTerminal is a grab-bag, so the '≈ Off-White|IfcFlowTerminal' material
    // — 1974 elements across 20 families: grab bars, towel dispensers, duplex receptacles, supply
    // diffusers, shower seats, an elevator — gets emissive 0xffe4b5 at 0.8 every night. That is the
    // "others got accidentally lighted" report, and it predates all of this work.
    // A fix was built (§LUM_VARIANT: split luminaires into their own materials by name, then key the
    // glow on that) and has been REMOVED along with everything else here that reshaped or wrote to
    // scene materials — the diffuser built on the same machinery turned 1151 Hospital fixtures into
    // black boxes. Worth redoing on its own, deliberately, not as a rider on a lighting change.
    for (var mk in mc) {
      if (A._nightGlowMatKeys[mk]) continue;
      A._nightGlowMatKeys[mk] = true;
      var m = mc[mk];
      if (!m || !m.emissive) continue;
      var isLight = false;
      for (var gi = 0; gi < A._nightGlowClasses.length; gi++) {
        if (mk.indexOf(A._nightGlowClasses[gi]) >= 0) { isLight = true; break; }
      }
      var isWindow = !isLight && A._nightWindowGlowClasses.some(function(c) { return mk.indexOf(c) >= 0; });
      if (!isLight && !isWindow && mk.indexOf('IfcPlate') >= 0 && m.transparent) isWindow = true;
      if (!isLight && !isWindow) continue;
      // §129.48 (2026-09-19, red1: "the HHS lights does not return during orbit ... perhaps some
      // custom code not meant to be was fixing") — origE/origEI are the material's values BEFORE
      // night glow is applied, i.e. the DARK ones. §118's relight restores origE/origEI, so it
      // faithfully restores DARKNESS and logs "emissive -> restored" while meaning it. The witness
      // caught it in both films: emissiveMatsLit=0/4 on HHS and 0/8 on Hospital, on frames the same
      // witness calls lit. Hospital only LOOKS lit because it stages 57 glow sprites; HHS stages 0,
      // so on HHS there is nothing else and the windows stay dark — which is exactly the difference
      // red1 saw between the two buildings.
      // So record the GLOW values too, at the moment they are set, and let the relight put THOSE
      // back. origE/origEI are kept: they are still the right thing to restore when night mode is
      // switched off altogether, which is a different question from the film's own relight.
      var _lp = A._nightGlowMats.push({ mat: m, origE: m.emissive.getHex(), origEI: m.emissiveIntensity,
                                        glowE: 0, glowEI: 0 }) - 1;
      if (isLight) { m.emissive.setHex(0xffe4b5); m.emissiveIntensity = 0.3; _glowCount++; A._fixFacePatch(m); } // reduced 0.8->0.65->0.45->0.3 2026-08-08; §FIXTURE_FACE patch rides the recompile below
      else { m.emissive.setHex(0xfff8ec); m.emissiveIntensity = 0.55; _windowGlowCount++; }
      // §129.48 — captured AFTER the set, so it is whatever night glow actually chose, not a second
      // copy of those constants that could drift from them.
      A._nightGlowMats[_lp].glowE = m.emissive.getHex();
      A._nightGlowMats[_lp].glowEI = m.emissiveIntensity;
      A._nightGlowMats[_lp].win = !isLight;   // §STILL_GLOW — window glazing, not a fixture
      // §STILL_GLOW (2026-09-24, red1): a daylight Alt+S still carries no window glow; glazing streamed in
      // during the still is held dark too. The glow values above are still recorded, so teardown restores them.
      if (!isLight && A._stillWindowGlowOff) m.emissiveIntensity = 0;
      if (isLight && A._stillLampsOff) m.emissiveIntensity = 0;   // §STILL_GLOW — lamps off (daylight, camera outside)
      m.needsUpdate = true;
    }
    if (_glowCount || _windowGlowCount) {
      console.log('§NIGHT_GLOW_REASSERT +glowMeshes=' + _glowCount + ' +windowGlowMats=' + _windowGlowCount +
        ' totalGlowMats=' + A._nightGlowMats.length);
    }
  };
  // §NIGHT_FIXTURE_VOCAB — the ONE place luminaire POSITIONS are extracted.
  // Extracted out of toggleNightMode (2026-07-27) so every consumer (point lights, the still's
  // §LAMP_SHAPE_COLOUR / §FIXTURE_EMISSIVE) reads the same positions. The spec's standing rule is that every path selecting
  // luminaires must share one vocabulary — two copies of this SQL is exactly how the '%light%'
  // filter ended up living in one query as a test and never as the selector. Returns the source
  // string ('IFC' | 'synthetic (N storeys)' | 'none') that §NIGHT_MODE reports.
  // force=true re-queries even when a list is already cached — what toggleNightMode does, because
  // more models may have streamed in since the last toggle. Other readers pass nothing and
  // reuse whatever night mode already extracted.
  A._loadNightFixtures = function(force) {
    if (!force && A._nightFixtures && A._nightFixtures.length) return A._nightFixtureSource || 'IFC';
    A._nightFixtures = [];
    A._nightFixturePositions = null;   // world-space cache is derived from this list — invalidate together
    var source = 'none';
    if (A.db) {
      try {
        // §S277c: Include IfcFlowTerminal + IfcElectricAppliance — most models lack IfcLightFixture
        // §NIGHT_FIXTURE_VOCAB (2026-07-27): class alone is far too wide — on the Clinic,
        // IfcFlowTerminal covers 961 M_Duplex Receptacle and 236 M_Lighting Switches as well as
        // the real luminaires, so every power socket in the building became a light source.
        // Keep the class net (it is what finds luminaires in models with no IfcLightFixture) but
        // require the NAME to look like a luminaire and not like an accessory — the same
        // vocabulary §PHOTO_EMBER uses, and the "filter for 'light'" the user asked for. Measured
        // on the Clinic: 1105 naive name matches -> 841 real luminaires, 264 rejected.
        var r = A.db.exec(
          // bbox_x/bbox_y/rotation_z (2026-08-07): the REAL fixture footprint + yaw — MODEL data,
          // kept for the follow-up emissive shapes of lamps with no emissive mesh (§FIXTURE_EMISSIVE K).
          // m.guid feeds the buildup gate (§NIGHT_BUILDUP_GATE) and §FIXTURE_EMISSIVE.
          // i.geometry_hash: the fixture's own mesh (§LAMP_SHAPE_COLOUR reads its shape from it).
          "SELECT t.center_x, t.center_y, t.center_z, m.element_name, t.bbox_z, t.bbox_x, t.bbox_y, t.rotation_z, m.guid, i.geometry_hash FROM elements_meta m " +
          "JOIN element_transforms t ON m.guid=t.guid " +
          "LEFT JOIN element_instances i ON m.guid=i.guid " +
          // §NIGHT_NAME_NOT_CLASS (2026-07-27, user: "anything that has 'light' name", "i dunno why
          // we keep missing 'light' in names"). THE ANSWER IS THE CLASS GATE, which used to read
          //     m.ifc_class IN ('IfcLightFixture','IfcFlowTerminal','IfcElectricAppliance') AND ...
          // and silently dropped any luminaire filed under a different class. Measured over all five
          // shipped buildings, removing it adds exactly 12 elements: 9 real (Terminal's
          // 'jkrME_fir-al_Flashing Light_Red & Green', class IfcAlarm) and 3 substring accidents
          // ('Life_FLIGHT_Helicopter', 'M_SkyLIGHT' x2) which the NOT clause below now names.
          // The class was never doing useful work anyway: inside those three classes, every family
          // the vocabulary rejects is a receptacle, diffuser, sink, grab bar, data outlet or
          // sprinkler — verified per family on all five DBs — so the NAME was always the selector
          // and the class was only ever hiding luminaires that lived elsewhere.
          // UNION, not intersection (user: "its easy to spot.. they are in ceilings, overheads,
          // walls as individual elements"). `IfcLightFixture` is unambiguous BY ITSELF — an element
          // of that class is a luminaire whatever it is called, so a model that names its fittings
          // 'Type A' still lights up. The name vocabulary then catches everything filed under some
          // OTHER class. The old query ANDed these two and so needed BOTH to be true, which is what
          // made a luminaire invisible if either its class or its name was unusual.
          "WHERE (m.ifc_class = 'IfcLightFixture' " +
          "  OR LOWER(m.element_name) LIKE '%light%' OR LOWER(m.element_name) LIKE '%troffer%' " +
          "  OR LOWER(m.element_name) LIKE '%downlight%' OR LOWER(m.element_name) LIKE '%luminaire%' " +
          "  OR LOWER(m.element_name) LIKE '%lamp%' OR LOWER(m.element_name) LIKE '%sconce%' " +
          "  OR LOWER(m.element_name) LIKE '%pendant%' " +
          // §NIGHT_EXIT_SIGNS (2026-07-27): an exit sign is a lit fixture and was ALWAYS intended to
          // be one — A.nightLightColor has carried an `exit 0x9bffc0` branch for exit/keluar/signage
          // since §NIGHT_LIGHT_MIX. It was never in the SELECTOR, so that branch could not fire and
          // the signs were dark. Same bug class as the '%light%' filter that existed only as a test.
          // Measured over all five shipped buildings: Clinic 841 -> 884 (+43 Exit Sign Ceiling/End
          // Mount), Hospital 1215 -> 1272 (+57 Exit Sign Ceiling Based, class IfcLightFixture),
          // Terminal/Duplex/HHS unchanged (their signs already carry the word 'Light'). ZERO false
          // positives: every element matching these three words in all five DBs is already in a
          // luminaire class. 'exit sign' not bare 'exit' — bare would reach exit corridors and doors.
          "  OR LOWER(m.element_name) LIKE '%exit sign%' OR LOWER(m.element_name) LIKE '%keluar%' " +
          "  OR LOWER(m.element_name) LIKE '%signage%') " +
          // The exclusions. First five are ACCESSORIES that carry the word 'lighting' but emit
          // nothing. Last two are SUBSTRING ACCIDENTS — 'flight' and 'skylight' both contain the
          // letters l-i-g-h-t and neither is a lamp; they are the only two found across all five
          // shipped buildings, and they are the price of selecting on the name, which is the right
          // price to pay.
          "AND NOT (LOWER(m.element_name) LIKE '%switch%' OR LOWER(m.element_name) LIKE '%receptacle%' " +
          "  OR LOWER(m.element_name) LIKE '%panelboard%' OR LOWER(m.element_name) LIKE '%socket%' " +
          "  OR LOWER(m.element_name) LIKE '%outlet%' " +
          "  OR LOWER(m.element_name) LIKE '%flight%' OR LOWER(m.element_name) LIKE '%skylight%' " +
          // §NIGHT_ROLE_EXCLUDE (2026-07-27, user: "others got accidentally lighted so look out for
          // those without semblance to lighting and clearly assigned other role"). Two guards:
          //
          // BY NAME — role words that a lighting word can collide with. '%lamp%' matches CLAMP,
          // which would turn every pipe clamp in a model into a luminaire; alarm/detector/sprinkler
          // are devices that live on the same ceiling and get named alongside lights. None of these
          // currently hit in the five shipped buildings — they are the latent traps, blocked before
          // the model that contains one arrives.
          "  OR LOWER(m.element_name) LIKE '%clamp%' OR LOWER(m.element_name) LIKE '%alarm%' " +
          "  OR LOWER(m.element_name) LIKE '%detector%' OR LOWER(m.element_name) LIKE '%sprinkler%') " +
          // BY ROLE — the class is not used to FIND luminaires any more (§NIGHT_NAME_NOT_CLASS), but
          // it is still the best statement of what an element IS FOR, so it is used to REJECT.
          // The live case: Terminal's 'jkrME_fir-al_Flashing Light_Red & Green' (IfcAlarm, 9) is a
          // fire-alarm beacon. It genuinely contains "Light" and it genuinely emits, but it is
          // assigned a fire-detection role and lighting a building by its alarm beacons is wrong.
          // Structural/opening/plumbing classes are here for the same reason skylight is excluded by
          // name — they can only ever match by accident. IfcBuildingElementProxy is deliberately NOT
          // in this list: it is the catch-all a model may legitimately file its luminaires under.
          "AND m.ifc_class NOT IN ('IfcAlarm','IfcSensor','IfcFireSuppressionTerminal'," +
          "  'IfcProtectiveDevice','IfcProtectiveDeviceTrippingUnit','IfcSanitaryTerminal'," +
          "  'IfcDuctSegment','IfcPipeSegment','IfcDuctFitting','IfcPipeFitting'," +
          "  'IfcWindow','IfcDoor','IfcSlab','IfcWall','IfcWallStandardCase'," +
          "  'IfcStair','IfcStairFlight','IfcMember','IfcBeam','IfcColumn','IfcRailing')");
        if (r.length && r[0].values.length > 0) {
          r[0].values.forEach(function(row) {
            A._nightFixtures.push({ x: row[0], y: row[1], z: row[2], name: row[3] || '', h: row[4] || 0,
              bw: row[5] || 0, bd: row[6] || 0, rz: row[7] || 0, guid: row[8] || null, ghash: row[9] || null });
          });
          source = 'IFC';
        }
      } catch(e) {}
      // §NIGHT_CIVIL_LAMPS (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §W, user 2026-10-05: "Night lighting feature
      // to consider road street/traffic lights"). A civil import names its elements 'IfcBuildingElementProxy_<id>', so
      // the name vocabulary above finds nothing; its DISCIPLINE (from the file name, import_worker CIVIL_DISCS) says
      // LIGHTING. Same owner, one more selector — gated on that civil-only discipline, so a building never enters here.
      // The light sits at the LAMP HEAD read from the element's own mesh (top band, farthest from the pole = arm end;
      // a double-arm column gives two heads), never the box centre (1.3–3.7 m off on JELAPANG's 4 m / 7.5 m arms).
      // Rejected and counted: STRAYS — sort the bottoms of all LIGHTING elements; if the largest jump between consecutive
      // bottoms is taller than the tallest of them, nothing standing on real ground explains it, so the SMALLER group
      // below the jump is buried (export error). No datum, no tuned number: a road climbs gradually (JELAPANG 47→68 m —
      // one ground height rejected 67 real poles there) and an isolated junction has no near neighbours to compare to.
      // And boxes shorter than CIVIL_COLUMN_MIN_M (bases / junction boxes) — presentation rule, not data: a luminaire
      // stands on a column. No project label (pset name/value) is read: discipline + geometry only.
      try {
        var CIVIL_COLUMN_MIN_M = 2.5;
        var cr = A.db.exec("SELECT m.guid, t.center_x, t.center_y, t.center_z, t.bbox_x, t.bbox_y, t.bbox_z, t.rotation_z, i.geometry_hash " +
          "FROM elements_meta m JOIN element_transforms t ON t.guid=m.guid LEFT JOIN element_instances i ON i.guid=m.guid " +
          "WHERE m.discipline='LIGHTING' AND t.center_x IS NOT NULL");
        if (cr.length && cr[0].values.length) {
          var cLit = {}; A._nightFixtures.forEach(function(f) { if (f.guid) cLit[f.guid] = 1; });
          var cStray = 0, cLow = 0, cCols = 0, cHeads = 0, cMesh = 0, cBox = 0, cRot = 0, geoMemo = {};
          var headsOf = function(hash) {
            if (!hash) return null;
            if (geoMemo[hash] !== undefined) return geoMemo[hash];
            var res = null;
            try {
              var gr = A.db.exec("SELECT vertices FROM component_geometries WHERE geometry_hash='" + String(hash).replace(/'/g, "''") + "'");
              var blob = gr.length && gr[0].values.length ? gr[0].values[0][0] : null;
              if (blob && blob.byteLength >= 12) {
                var v = new Float32Array(blob.buffer.slice(blob.byteOffset, blob.byteOffset + (blob.byteLength - blob.byteLength % 4)));
                var mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity], k, j;
                for (k = 0; k + 2 < v.length; k += 3) for (j = 0; j < 3; j++) { if (v[k + j] < mn[j]) mn[j] = v[k + j]; if (v[k + j] > mx[j]) mx[j] = v[k + j]; }
                var px = 0, py = 0, pn2 = 0, top = [];
                for (k = 0; k + 2 < v.length; k += 3) {
                  if (v[k + 2] < mn[2] + 1) { px += v[k]; py += v[k + 1]; pn2++; }
                  if (v[k + 2] > mx[2] - 0.5) top.push([v[k], v[k + 1]]);
                }
                if (pn2 && top.length) {
                  px /= pn2; py /= pn2;
                  var far = null, dMax = 0;
                  top.forEach(function(q) { var d = Math.hypot(q[0] - px, q[1] - py); if (d > dMax) { dMax = d; far = q; } });
                  var heads = [];
                  if (dMax < 0.8) heads.push([px, py]);   // lantern on top of the column, no arm
                  else {
                    var ux = (far[0] - px) / dMax, uy = (far[1] - py) / dMax;
                    [1, -1].forEach(function(sg) {
                      var side = top.filter(function(q) { return sg * ((q[0] - px) * ux + (q[1] - py) * uy) > 0.8; });
                      if (!side.length) return;
                      var sMax = 0; side.forEach(function(q) { sMax = Math.max(sMax, Math.hypot(q[0] - px, q[1] - py)); });
                      var end = side.filter(function(q) { return Math.hypot(q[0] - px, q[1] - py) > sMax - 0.5; });
                      var hx = 0, hy = 0; end.forEach(function(q) { hx += q[0]; hy += q[1]; });
                      heads.push([hx / end.length, hy / end.length]);
                    });
                  }
                  res = { botZ: mn[2], topZ: mx[2], heads: heads };
                }
              }
            } catch (e) { res = null; }
            geoMemo[hash] = res;
            return res;
          };
          var bottomOf = {}, cApprox = 0;
          cr[0].values.forEach(function(r) {
            var g0 = headsOf(r[8]);
            if (g0) bottomOf[r[0]] = r[3] + g0.botZ; else { bottomOf[r[0]] = r[3] - (r[6] || 0) / 2; cApprox++; }
          });
          var bots = cr[0].values.map(function(r) { return bottomOf[r[0]]; }).sort(function(a, b) { return a - b; });
          var maxH = 0; cr[0].values.forEach(function(r) { if ((r[6] || 0) > maxH) maxH = r[6] || 0; });
          var gapLo = null, gapHi = null, gapM = 0, buriedBelow = null;
          for (var gi = 1; gi < bots.length; gi++) if (bots[gi] - bots[gi - 1] > gapM) { gapM = bots[gi] - bots[gi - 1]; gapLo = bots[gi - 1]; gapHi = bots[gi]; }
          if (gapM > maxH && bots.filter(function(b) { return b <= gapLo; }).length < bots.length / 2) buriedBelow = (gapLo + gapHi) / 2;
          cr[0].values.forEach(function(r) {
            var guid = r[0], cx = r[1], cy = r[2], cz = r[3], bz = r[6] || 0, rz = r[7] || 0;
            if (cLit[guid]) return;
            if (bz < CIVIL_COLUMN_MIN_M) { cLow++; return; }
            if (buriedBelow !== null && bottomOf[guid] < buriedBelow) { cStray++; return; }
            cCols++;
            var nm = 'civil lighting column';
            var g = headsOf(r[8]), pts;
            if (g && g.heads.length) {
              cMesh++;
              if (rz) cRot++;
              var cs = Math.cos(rz), sn = Math.sin(rz);
              // DB center = the vertex CENTROID and the stored vertices are centroid-relative (import_worker
              // "compute centroid → re-center at origin"), so world = center + R(local) — never center ± bbox/2.
              pts = g.heads.map(function(h) {
                return [cx + h[0] * cs - h[1] * sn, cy + h[0] * sn + h[1] * cs, cz + g.topZ];
              });
            } else { cBox++; pts = [[cx, cy, cz + bz / 2]]; }   // no mesh: box top (centroid ± half-extent, approximate)
            pts.forEach(function(q, hi) {
              A._nightFixtures.push({ x: q[0], y: q[1], z: q[2], name: nm, h: 0.3, bw: 0, bd: 0, rz: rz,
                guid: hi === 0 ? guid : null, ghash: null, civil: true,
                mountH: Math.max(0, q[2] - bottomOf[guid]) });   // §CIVIL_LAMP_THROW — head height above its own column base
              cHeads++;
            });
          });
          console.log('§NIGHT_CIVIL_LAMPS lightingElements=' + cr[0].values.length + ' columns=' + cCols + ' heads=' + cHeads +
            ' fromMesh=' + cMesh + ' boxTopFallback=' + cBox + ' strayBuried=' + cStray + ' (largest bottom gap ' + gapM.toFixed(1) + 'm vs tallest ' + maxH.toFixed(1) + 'm → ' + (buriedBelow === null ? 'no split' : 'below z=' + buriedBelow.toFixed(1)) + ')' +
            ' shorterThanColumn=' + cLow + ' bottomFromBoxApprox=' + cApprox + ' rotated=' + cRot + (cRot ? '' : ' VACUOUS(rotation)'));
          if (cHeads) source = (source === 'none' ? '' : source + '+') + 'civil-lighting(' + cCols + ' columns, ' + cHeads + ' heads)';
        }
      } catch (e) { console.warn('§NIGHT_CIVIL_LAMPS query failed', e); }
      // §NIGHT_ROOM_FALLBACK (2026-08-07, user cascade: "1. fixtures on ceiling 2. any fixtures
      // 3. just per square empty per PL", refined same session after LTU corridors still read too
      // dark: "in rooms u can use flow terminal as been the only fixture around"). Uses REAL
      // room-containment data (rel_contained_in_space, already extracted — 181 real rooms on
      // LTU_AHouse) — for a ROOM with no real named/classed luminaire:
      //   a) if the room contains any IfcFlowTerminal (vents/diffusers/sprinklers — a plausible
      //      ceiling fixture class, and LTU has thousands: 4090 VENT + 1431 PLB), light EVERY ONE
      //      of them, not just one per room — a long corridor has several spaced along its
      //      ceiling, and one light for the whole corridor was exactly why it stayed dark at both
      //      ends. A._nightMaxLights culling (nearest-N to camera) already handles the resulting
      //      larger candidate pool, same as it does for real luminaires.
      //   b) otherwise, the single HIGHEST real element in the room (any class) — unchanged from
      //      before.
      // Tier 3 ("per square empty") stays moot: every room here has >=1 real member by construction.
      try {
        var litGuids = {};
        A._nightFixtures.forEach(function(f) { if (f.guid) litGuids[f.guid] = 1; });
        var rm = A.db.exec(
          "SELECT r.space_guid, r.element_guid, t.center_x, t.center_y, t.center_z, t.bbox_z, m.ifc_class " +
          "FROM rel_contained_in_space r JOIN element_transforms t ON r.element_guid = t.guid " +
          "JOIN elements_meta m ON r.element_guid = m.guid"
        );
        var byRoom = {};
        if (rm.length) {
          rm[0].values.forEach(function(row) {
            (byRoom[row[0]] = byRoom[row[0]] || []).push(
              { guid: row[1], x: row[2], y: row[3], z: row[4], bz: row[5] || 0, cls: row[6] || '' });
          });
        }
        var roomsLit = 0, ftLit = 0;
        for (var room in byRoom) {
          var members = byRoom[room];
          if (members.some(function(m) { return litGuids[m.guid]; })) continue;
          var flowTerms = members.filter(function(m) { return m.cls === 'IfcFlowTerminal'; });
          if (flowTerms.length) {
            flowTerms.forEach(function(ft) {
              A._nightFixtures.push({ x: ft.x, y: ft.y, z: ft.z, name: 'room-flowterm ' + room,
                h: ft.bz || 0.2, guid: null });
              ftLit++;
            });
          } else {
            var top = members[0];
            for (var mi = 1; mi < members.length; mi++) {
              if (members[mi].z + members[mi].bz / 2 > top.z + top.bz / 2) top = members[mi];
            }
            A._nightFixtures.push({ x: top.x, y: top.y, z: top.z, name: 'room-proxy ' + room,
              h: top.bz || 0.2, guid: null });
          }
          roomsLit++;
        }
        if (roomsLit) {
          source = (source === 'IFC' ? 'IFC+room-fallback(' : 'room-fallback(') +
            roomsLit + ' rooms, ' + ftLit + ' via flow-terminal)';
        }
      } catch(e) { console.warn('§NIGHT_ROOM_FALLBACK query failed', e); }
      // §NIGHT_CEILING_PLANT (2026-08-07, user: "if completely no fixture. then plant a quad and
      // PL on ceiling. This is not hurting IFC integrity but effect same as having night or sky or
      // ground mode" — explicitly sanctioned as PRESENTATION layer, same category as the ground
      // plane / procedural sky, not asserted as real extracted IFC data. Fires only when tiers 1+2
      // above found LITERALLY NOTHING — no real named luminaire anywhere, no room-containment data
      // (or a building with rooms but somehow zero elements in any of them, which tier 2 above
      // already can't produce given rel_contained_in_space's construction). One point per STOREY —
      // its centroid + near-top Z, not the old removed 15m grid — explicitly tagged
      // `presentation: true` (§GLOW_LAYERS_OFF 2026-09-25: its only reader, the still-render glow
      // quad, was deleted; the flag stays on the row as tier data).
      if (A._nightFixtures.length === 0) {
        try {
          var sr2 = A.db.exec(
            "SELECT m.storey, AVG(t.center_x), AVG(t.center_y), MAX(t.center_z + t.bbox_z/2) " +
            "FROM elements_meta m JOIN element_transforms t ON m.guid=t.guid " +
            "WHERE m.storey IS NOT NULL GROUP BY m.storey"
          );
          var storeysLit = 0;
          if (sr2.length) {
            sr2[0].values.forEach(function(row) {
              A._nightFixtures.push({ x: row[1], y: row[2], z: row[3] - 0.3, name: 'ceiling-plant ' + row[0],
                h: 0.2, guid: null, presentation: true });
              storeysLit++;
            });
          }
          if (storeysLit) source = 'ceiling-plant(' + storeysLit + ' storeys)';
        } catch(e) { console.warn('§NIGHT_CEILING_PLANT query failed', e); }
      }
    }
    A._nightFixtureSource = source;
    return source;
  };

  // §CIVIL_LAMP_GLOW (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §NL step 1): only 30 nearest heads are point lights,
  // so on a km road the other ~190 heads were invisible — "no street lamps get lighted". Every civil head gets a fixed
  // screen-size point (sizeAttenuation off → reads at any distance), built ONCE per night-on, never restaged per frame
  // (the §GLOW_LAYERS_OFF cost), colour <= 1 so the Alt+S bloom (threshold 1.2) never flares it. Depth-tested: a bridge
  // deck hides the heads behind it. Civil heads only → buildings never take this path.
  A._civilLampGlow = function(on) {
    if (A._civilGlowPts) { A.scene.remove(A._civilGlowPts); A._civilGlowPts.geometry.dispose(); A._civilGlowPts.material.dispose(); A._civilGlowPts = null; }
    if (!on) return;
    var pos = (A._nightFixtureWorldPositions() || []).filter(function(p) { return p.__civil; });
    if (!pos.length) { console.log('§CIVIL_LAMP_GLOW heads=0 VACUOUS (no civil heads)'); return; }
    var arr = new Float32Array(pos.length * 3), col = new Float32Array(pos.length * 3), c = new THREE.Color();
    pos.forEach(function(p, i) {
      arr[3 * i] = p.x; arr[3 * i + 1] = p.y; arr[3 * i + 2] = p.z;
      c.set(p.__color || 0xffe4b5); col[3 * i] = c.r; col[3 * i + 1] = c.g; col[3 * i + 2] = c.b;
    });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // §GLOW_DAY: a soft round dot (radial sprite), not the bare 6 px square that read as a "ghost" by day.
    if (!A._civilGlowDotTex) {
      var cv = document.createElement('canvas'); cv.width = cv.height = 32;
      var cx = cv.getContext('2d'), gr = cx.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
      A._civilGlowDotTex = new THREE.CanvasTexture(cv);
    }
    var m = new THREE.PointsMaterial({ size: 6, sizeAttenuation: false, vertexColors: true, transparent: true, map: A._civilGlowDotTex,
      opacity: 0.95, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    A._civilGlowPts = new THREE.Points(g, m);
    A._civilGlowPts.renderOrder = 5;
    A._civilGlowPts.userData.civilLampGlow = true;
    A._civilGlowPts.visible = !A._stillWindowGlowOff;   // §GLOW_DAY: built during a daylight still/film → born hidden
    A.scene.add(A._civilGlowPts);
    var mh = pos.map(function(p) { return p.__intensityMult; }).sort(function(a, b) { return a - b; });
    console.log('§CIVIL_LAMP_GLOW heads=' + pos.length + ' sizePx=6 throwMult min=' + mh[0].toFixed(2) +
      ' median=' + mh[mh.length >> 1].toFixed(2) + ' max=' + mh[mh.length - 1].toFixed(2));
    if (A.markDirty) A.markDirty();
  };
  // §GLOW_DAY (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §GLOW_DAY): the civil glow follows the ONE daylight flag
  // A._stillWindowGlowOff (effects.js owns it: Alt+S still sets it, film parity rewrites it per frame, teardown resets it).
  // Called right after each of those writes. No civil heads → no _civilGlowPts → no-op on every building.
  A._civilGlowSync = function(src) {
    var p = A._civilGlowPts; if (!p) return;
    var want = !A._stillWindowGlowOff;
    if (p.visible === want) return;
    p.visible = want;
    console.log('§CIVIL_LAMP_GLOW_DAY visible=' + (want ? 1 : 0) + ' src=' + src + ' heads=' + p.geometry.getAttribute('position').count);
    if (A.markDirty) A.markDirty();
  };
  A.toggleNightMode = function() {
    A._nightMode = !A._nightMode;
    var btn = document.getElementById('night-btn');
    var label = document.getElementById('night-val');

    if (A._nightMode) {
      // Save current lighting
      A._nightSaved = {
        sunI: A.sun.intensity, ambI: A.ambient.intensity, hemiI: A.hemi.intensity,
        exposure: A.renderer.toneMappingExposure,
        clearColor: A.renderer.getClearColor(new THREE.Color()).getHex(),
        sunColor: A.sun.color.getHex(), hemiSky: A.hemi.color.getHex(),
        ambColor: A.ambient.color.getHex()
      };
      // Moonlight: original values — worked well for SH
      A.sun.intensity = 0.15;
      A.sun.color.setHex(0x8899cc);
      A.ambient.intensity = 0.2;  // §S277d: brighter moonlight — walls/floors visible everywhere
      A.hemi.intensity = 0.08;
      A.hemi.color.setHex(0x222244);
      A.renderer.toneMappingExposure = 0.8;
      A.renderer.setClearColor(0x080818);
      // §S277c: Night fog — dark blue
      if (A.scene.fog) A.scene.fog.color.setRGB(0.03, 0.03, 0.09);
      // Show ground plane for night scene
      if (A.ground) {
        A.ground.visible = true;
        if (!A._whiteBg) A._setGroundColor(0x0a0a15);
        A._calcGroundY();
      }
      // Update sliders to reflect
      document.getElementById('sl-sun').value = 0.15;
      document.getElementById('sl-sun-val').textContent = '0.2';
      document.getElementById('sl-ambient').value = 0.2;
      document.getElementById('sl-ambient-val').textContent = '0.2';
      document.getElementById('sl-hemi').value = 0.08;
      document.getElementById('sl-hemi-val').textContent = '0.1';
      document.getElementById('sl-exposure').value = 0.8;
      document.getElementById('sl-exposure-val').textContent = '0.8';
      // Load IFC light fixtures from DB — fallback to storey centroids if none.
      // The extraction itself lives in A._loadNightFixtures() (above) so every still-staging reader
      // reads the same list from the same vocabulary.
      var source = A._loadNightFixtures(true);
      // §S277d: Make light fixture materials emissive — glow at any distance, zero cost.
      // Uses matCache keys (rgba|ifcClass) — catches ALL material surfaces per fixture.
      A._nightGlowMats = [];
      A._nightGlowMatKeys = {};  // §NIGHT_GLOW_REASSERT below — tracks which matCache keys are done
      // Determine which IFC classes to glow
      A._nightGlowClasses = ['IfcLightFixture'];
      // Check if building has any IfcLightFixture — if not, fallback to FlowTerminal
      // §NIGHT_GLOW_CLASS_GATE (2026-07-27, user: "In Night mode, these were not identified, thus
      // the Alt-s also didn't pick it up nor alt-c" — reporting M_Troffer Light on the Clinic).
      // THE BUG: this test used to read
      //     ifc_class='IfcLightFixture' OR LOWER(element_name) LIKE '%light%' OR ...
      // which mixes two different questions. The Clinic HAS named lights (1105 rows match on name)
      // but ZERO IfcLightFixture — its luminaires are IfcFlowTerminal. So the gate came back true,
      // the IfcFlowTerminal widening was SKIPPED, _nightGlowClasses stayed ['IfcLightFixture'], and
      // nothing at all glowed. Having named lights disabled the very fallback that would have
      // caught them. The only question this gate should ask is whether the CLASS is present, since
      // the class list is all it controls.
      var _hasClassLights = false;
      if (A.db) {
        try {
          var lr = A.db.exec("SELECT COUNT(*) FROM elements_meta WHERE ifc_class='IfcLightFixture'");
          _hasClassLights = lr.length && lr[0].values[0][0] > 0;
        } catch(e) {}
      }
      if (!_hasClassLights) {
        A._nightGlowClasses.push('IfcFlowTerminal', 'IfcElectricAppliance');
        source += '+fallback';
      }
      // §NIGHT-WINDOW-GLOW (2026-07-15, user ask): facade glazing reads as "lit up from inside"
      // when viewed from outside at night — whitish emissive, distinct from the warm fixture
      // glow above. Class-based (IfcWindow/IfcCurtainWall), NOT a per-GUID exterior filter — same
      // zero-added-geometry _matCache mechanism as the fixture glow. Known imprecision: a building
      // with genuine INTERIOR glazed partitions tagged IfcCurtainWall would glow those too
      // (materials are shared by class+color, not by placement) — acceptable per user call.
      // §GLAZING-INFILL (verified live, HHS_Office_Federated): some curtain-wall systems author
      // the glass panels as IfcPlate (mullion+plate pattern), not IfcWindow/IfcCurtainWall — HHS
      // has ZERO materials of either class; its actual glass is `...,0.250|IfcPlate` (25% alpha).
      // IfcPlate alone is too ambiguous to glow unconditionally (also used for opaque steel
      // elsewhere) — gate it on the material's OWN real alpha (straight from the IFC rgba, "trust
      // IFC data" per §S265c above): only a genuinely transparent IfcPlate reads as glass.
      A._nightWindowGlowClasses = ['IfcWindow', 'IfcCurtainWall'];
      // §NIGHT_GLOW_REASSERT (2026-07-16, real bug found live — "cannot see the building lights
      // yet"): this used to be a ONE-TIME loop over A._matCache at the instant toggleNightMode()
      // fires. A._matCache is populated PROGRESSIVELY as streaming.js decodes real geometry — on
      // a still-loading building, toggleNightMode() firing early (the normal case: it's called
      // from _applyPhotoStaging() right after Alt+S, streaming can easily take 20s+) only ever
      // saw a handful of materials, most of the building's real glass/light materials hadn't been
      // created yet and were silently never glowed — confirmed live: 1 window-glow material at
      // trigger time on a building whose real curtain-wall/window count is far higher. Same bug
      // class already found+fixed twice this session for other systems (triplanar shader uniform
      // recompile, shadow/envMap streaming race) — extracted into A._applyNightGlowToMatCache()
      // so effects.js can re-call it every accumulation/orbit frame (see _reassertPhotoGlow),
      // same discipline. Cheap re-scan: skips any matCache key already processed.
      A._applyNightGlowToMatCache();
      console.log('§NIGHT_MODE on fixtures=' + A._nightFixtures.length + ' source=' + source +
        ' glowMats=' + A._nightGlowMats.length);
      // §S277d: 4 POL follow camera — subtle ambient on nearby walls/floor
      A._nightUpdateLights();
      A._civilLampGlow(true);
      // §NIGHT_MEM_WITNESS (2026-08-08, moved AFTER _nightUpdateLights() — placing it before, as
      // the first version did, made nightLights read 0 on every toggle-on since the light Map
      // hadn't been populated yet. Real numbers now.
      console.log('§NIGHT_MEM_WITNESS heapMB=' +
        (performance.memory ? (performance.memory.usedJSHeapSize / 1048576).toFixed(1) : 'n/a') +
        ' matCacheKeys=' + Object.keys(A._matCache || {}).length +
        ' glowMatKeys=' + Object.keys(A._nightGlowMatKeys || {}).length +
        ' nightLights=' + (A._nightLightByPos ? A._nightLightByPos.size : 0));
      // §GLOW_SPRITE_NAV_OFF (2026-08-07, user: "remove the others, no more those flimsy night
      // lights" — the round decorative sprite, not A._nightLights). Live nav now runs on the real
      // point lights ONLY (A._nightLights, bumped to 24 below) — no more static round dots. The
      // sprite mechanism itself was later deleted outright (§GLOW_LAYERS_OFF, 2026-09-25).
      if (A.controls && !A._nightControlsListener) {
        var _nightLastCamPos = A.camera.position.clone();
        // §57.3 (2026-09-11) — PARTIAL MITIGATION ONLY, re-baked and MEASURED, do not re-claim
        // this as the flicker's fix. Guarding this listener during a bake (A._maxqActive) reduced
        // same-frame `§NIGHT_BUILDUP_GATE lit=X` disagreements from 1079 to 935 on a like-for-like
        // HHS re-bake (out/HHS_lowres_storeyreveal_2026-09-10.log vs out/HHS_lowres_v2_2026-09-11.log,
        // both 854x480@15fps) — a real but modest effect — and probe_film_flicker.py's own jump
        // count on the cruise beat was UNCHANGED (24-25 jumps, same ~74-76s cluster, both runs).
        // The DOMINANT source is NOT this listener: it is effects.js's OWN deliberate architecture —
        // `_teardownStillRefine` (effects.js ~L4551) and `A.startStillRefine` (effects.js ~L5273)
        // EACH call A._nightUpdateLights() once, back to back, every single baked frame (stop with
        // the NAV light budget as the camera is about to move, restart with the STILL/bake budget
        // once it lands) — by design, not a leak. The remaining ~935 disagreements are this
        // intentional round-trip; whether the CAPTURED frame consistently lands on the settled
        // "restarted" state (or sometimes catches the torn-down "nav" one) is the open question for
        // whoever picks this back up — not yet traced against _captureFrame's own exact timing.
        // Kept this guard anyway: same anti-pattern class as §19 (a per-frame markDirty stalling a
        // bake), same fix shape (an interactive-only convenience must not fire during a deterministic
        // bake that already drives this itself), real (if partial) measured improvement, zero
        // regression on the verification bake (unconverged=0, fileOk=true).
        A._nightControlsListener = function() {
          if (A._maxqActive) return;
          var d2 = A.camera.position.distanceToSquared(_nightLastCamPos);
          if (d2 < 25) return;
          _nightLastCamPos.copy(A.camera.position);
          A._nightUpdateLights();
        };
        A.controls.addEventListener('change', A._nightControlsListener);
      }
      btn.style.background = '#ff8c00';
      btn.style.color = '#000';
      label.textContent = (typeof _trl === 'function') ? _trl('ui_night_on', { n: A._nightFixtures.length }, 'On — {n} fixtures') : 'On — ' + A._nightFixtures.length + ' fixtures';
    } else {
      // §S277d: Restore fixture emissive glow
      if (A._nightGlowMats) {
        A._nightGlowMats.forEach(function(g) {
          g.mat.emissive.setHex(g.origE);
          g.mat.emissiveIntensity = g.origEI;
          g.mat.needsUpdate = true;
        });
        A._nightGlowMats = null;
        A._nightGlowMatKeys = null;
        A._nightGlowMatsDimmed = null;   // §118 — or a later re-arm would think it had already run
      }
      // Restore day
      if (A._nightSaved) {
        A.sun.intensity = A._nightSaved.sunI;
        A.sun.color.setHex(A._nightSaved.sunColor);
        A.ambient.intensity = A._nightSaved.ambI;
        A.ambient.color.setHex(A._nightSaved.ambColor);
        A.hemi.intensity = A._nightSaved.hemiI;
        A.hemi.color.setHex(A._nightSaved.hemiSky);
        A.renderer.toneMappingExposure = A._nightSaved.exposure;
        A.renderer.setClearColor(A._nightSaved.clearColor);
        // §S277c: Restore fog color to default
        if (A.scene.fog) A.scene.fog.color.setHex(0x1a1a2e);
        // Restore sliders
        document.getElementById('sl-sun').value = A._nightSaved.sunI;
        document.getElementById('sl-sun-val').textContent = A._nightSaved.sunI.toFixed(1);
        document.getElementById('sl-ambient').value = A._nightSaved.ambI;
        document.getElementById('sl-ambient-val').textContent = A._nightSaved.ambI.toFixed(1);
        document.getElementById('sl-hemi').value = A._nightSaved.hemiI;
        document.getElementById('sl-hemi-val').textContent = A._nightSaved.hemiI.toFixed(1);
        document.getElementById('sl-exposure').value = A._nightSaved.exposure;
        document.getElementById('sl-exposure-val').textContent = A._nightSaved.exposure.toFixed(1);
      }
      // Remove point lights
      A._nightLights.forEach(function(l) {
        A.scene.remove(l);
        if (l.shadow && l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; }
        l.dispose();
      });
      A._nightLights = [];
      A._nightLightByPos = null;   // stale pos-object keys otherwise survive the next toggle-on
      A._nightFixturePositions = null;
      // Unhook
      if (A.controls && A._nightControlsListener) {
        A.controls.removeEventListener('change', A._nightControlsListener);
        A._nightControlsListener = null;
      }
      // Restore ground
      if (A.ground && !A._shadowOn) {
        A.ground.visible = false;
        A._setGroundColor(A._whiteBg ? 0xffffff : 0x222233);
      }
      console.log('§NIGHT_MEM_WITNESS heapMB=' +
        (performance.memory ? (performance.memory.usedJSHeapSize / 1048576).toFixed(1) : 'n/a') +
        ' matCacheKeys=' + Object.keys(A._matCache || {}).length +
        ' glowMatKeys=' + Object.keys(A._nightGlowMatKeys || {}).length +
        ' nightLights=' + (A._nightLightByPos ? A._nightLightByPos.size : 0));
      A._civilLampGlow(false);
      console.log('§NIGHT_MODE off');
      btn.style.background = '#1a1a3e';
      btn.style.color = '#aac';
      label.textContent = (typeof _trl === 'function') ? _trl('ui_off', null, 'Off') : 'Off';
    }
    if (A.markDirty) A.markDirty();
  };

  // Fixture positions in WORLD space, with their §NIGHT_LIGHT_MIX colour attached. Cached after the
  // first call and invalidated by A._loadNightFixtures(true). Consumers: the point lights below and
  // effects.js's still staging (§LAMP_SHAPE_COLOUR, §FIXTURE_EMISSIVE) — one list, one position per lamp.
  // A.ifc2three is the ONLY DB->world mapping; three attempts to reinvent it put a probe camera
  // inside walls (see NIGHT_AND_FIXTURE_LIGHTING.md).
  A._nightFixtureWorldPositions = function() {
    if (!A._nightFixturePositions) {
      A._loadNightFixtures();
      if (!A._nightFixtures.length) return [];
      A._nightFixturePositions = A._nightFixtures.map(function(f) {
        var p = A.ifc2three(f.x, f.y, f.z);
        // Key the ratio on name+position so it is stable per fixture and independent of row order.
        p.__color = A.nightLightColor(f.name, f.name + '|' + f.x.toFixed(2) + ',' + f.y.toFixed(2) + ',' + f.z.toFixed(2));
        p.__exit = A.nightIsExitSign(f.name);   // §GLOW_EXIT_SOFT — a sign is not a troffer
        // §NIGHT_PL_INTENSITY_HEURISTIC — style-convention multiplier by name-pattern, NOT real
        // photometric data (see A.nightLightIntensityMult for the full investigation/framing).
        p.__intensityMult = A.nightLightIntensityMult(f.name);
        // §CIVIL_LAMP_THROW (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §NL): NIGHT_LIGHT_INTENSITY was tuned on
        // interiors (fixture ~3 m over the floor, one storey). Decay is 1 (E ∝ I/d), so a road head mounted mountH m up
        // delivers 3/mountH of that at the carriageway — ~0.2 for JELAPANG's 10-15 m columns, i.e. unlit. Scale the
        // civil head by mountH/3 so the pool under it matches an interior fixture's floor. Presentation only; civil
        // fixtures exist only on models with a LIGHTING discipline (never a building).
        p.__civil = !!f.civil;
        if (f.civil && f.mountH > 3) p.__intensityMult *= f.mountH / 3;
        // Real fixture footprint + yaw (MODEL data bbox_x/bbox_y/rotation_z) — kept for the
        // §FIXTURE_EMISSIVE follow-up (emissive shapes for lamps with no emissive mesh).
        p.__bw = f.bw || 0; p.__bd = f.bd || 0; p.__rz = f.rz || 0;
        // §NIGHT_BUILDUP_GATE — null for synthetic per-storey fallback fixtures (no real element to
        // gate against); real IFC rows carry the guid so a buildup bake can withhold the light until
        // Time Machine has actually placed that fixture (see effects.js A._tmIsVisible).
        p.__guid = f.guid || null;
        p.__ghash = f.ghash || null;   // §LAMP_SHAPE_COLOUR — shape read from the fixture's own mesh
        return p;
      });
    }
    return A._nightFixturePositions;
  };

  // §NIGHT_PICK_NEAREST (extracted 2026-09-04 by §BAKE_INTERIOR_TOPUP from the nav branch of
  // _nightUpdateLights below, VERBATIM) — the navigation selection rule, moved out so a second
  // caller can reuse it instead of growing a parallel one: score every candidate by distance to a
  // point HALFWAY between the eye and the look-at (§S277d), take them nearest-first while skipping
  // anything within NIGHT_SPREAD_MIN_M of one already picked (§NIGHT_SPREAD), then fill any
  // remainder ignoring spacing so the budget is always fully used. `already` is the set the caller
  // has ALREADY placed (the still/bake in-frustum set) — its members are excluded from the pick,
  // counted against `limit`, and honoured by the spread test, so a top-up lands AWAY from the
  // lights that are already there. Nav passes `already` empty and is behaviourally identical to
  // the inline code this replaces. Lifted from the parked bim-ootb PR #1327 (§BAKE_INTERIOR_LIGHTS).
  var NIGHT_SPREAD_MIN_M = 4;
  function _nightPickNearest(pool, limit, already) {
    var picked = already ? already.slice() : [];
    if (picked.length >= limit) return picked;
    var camPos = A.camera.position;
    var _tgt = A.controls ? A.controls.target : camPos;
    var _aim = {
      x: camPos.x + (_tgt.x - camPos.x) * 0.5,
      y: camPos.y + (_tgt.y - camPos.y) * 0.5,
      z: camPos.z + (_tgt.z - camPos.z) * 0.5
    };
    var have = new Set(picked);
    var sorted = [];
    for (var pi = 0; pi < pool.length; pi++) {
      var p = pool[pi];
      if (have.has(p)) continue;
      var dx = p.x - _aim.x, dy = p.y - _aim.y, dz = p.z - _aim.z;
      sorted.push({ pos: p, dist2: dx * dx + dy * dy + dz * dz });
    }
    sorted.sort(function(a, b) { return a.dist2 - b.dist2; });
    for (var si = 0; si < sorted.length && picked.length < limit; si++) {
      var cand = sorted[si].pos;
      var tooClose = picked.some(function(pk) {
        var ddx = pk.x - cand.x, ddy = pk.y - cand.y, ddz = pk.z - cand.z;
        return (ddx * ddx + ddy * ddy + ddz * ddz) < NIGHT_SPREAD_MIN_M * NIGHT_SPREAD_MIN_M;
      });
      if (!tooClose) { picked.push(cand); have.add(cand); }
    }
    for (var si2 = 0; si2 < sorted.length && picked.length < limit; si2++) {
      if (!have.has(sorted[si2].pos)) { picked.push(sorted[si2].pos); have.add(sorted[si2].pos); }
    }
    return picked;
  }
  // ══ §LAMP_ZONE_PICK (2026-09-25, spec PHOTOREAL_STILL_RENDER.md §LAMP_ZONE_PICK; zero-list FLYIN_DARK; ALTC_SHOWSTOPPERS S5:
  // every lighting function = BUILD per building, cached + DECIDE per camera/frame, ray-free, ms-scale) ════════════════════
  // BUILD — A._lampZoneTable(): every fixture's light zone (LightZones.atLamp, the §SOURCED_LIGHT binding rule) stored on the
  // fixture position object (p.__slz; A._nightFixturePositions is persistent) plus zone -> fixture count. Rebuilt only when the
  // building, the zone grid or the fixture count changes.
  A._lampZoneTable = function() {
    var LZ = window.LightZones, Z = LZ && LZ.get(); if (!Z) return null;
    var all = A._nightFixtureWorldPositions(), key = Z.bld + ':' + Z.nx + 'x' + Z.ny + 'x' + Z.nz + ':' + Z.zones + ':' + all.length;
    var T = A._lampZoneTableCache; if (T && T.key === key && T.ref === all) return T;   // ref: A._nightFixturePositions is rebuilt (new objects, no __slz) when night mode toggles
    var t0 = performance.now(), byZone = {};
    for (var i = 0; i < all.length; i++) { var p = all[i], v = LZ.atLamp(p); p.__slz = (v > 0 && v !== LZ.SOLID) ? v : 0; if (p.__slz) byZone[p.__slz] = (byZone[p.__slz] || 0) + 1; }
    // zone bounding boxes (world) from ONE pass over the zone grid — DECIDE tests them against the frustum, no rays, no GPU
    var boxes = (T && T.gridKey === Z.bld + ':' + Z.nx + 'x' + Z.ny + 'x' + Z.nz + ':' + Z.zones) ? T.boxes : null, bMs = 0;
    if (!boxes) { var t1 = performance.now(), g = Z.zone, nx = Z.nx, ny = Z.ny, nxy = Z.nx * Z.ny, MASK = LZ.ZONE_MASK, SOL = LZ.SOLID, mn = {}, mx = {};
      for (var c = 0, n = g.length; c < n; c++) { var v = g[c]; if (v === 0 || v === SOL) continue; v &= MASK; if (!v) continue;
        var k = (c / nxy) | 0, r = c - k * nxy, j = (r / nx) | 0, ii = r - j * nx, a = mn[v], b = mx[v];
        if (!a) { mn[v] = [ii, j, k]; mx[v] = [ii, j, k]; continue; }
        if (ii < a[0]) a[0] = ii; if (j < a[1]) a[1] = j; if (k < a[2]) a[2] = k; if (ii > b[0]) b[0] = ii; if (j > b[1]) b[1] = j; if (k > b[2]) b[2] = k; }
      boxes = {}; Object.keys(mn).forEach(function(z) { var a = mn[z], b = mx[z]; boxes[z] = new THREE.Box3(new THREE.Vector3(Z.org.x + a[0] * Z.cell, Z.org.y + a[1] * Z.cell, Z.org.z + a[2] * Z.cell),
        new THREE.Vector3(Z.org.x + (b[0] + 1) * Z.cell, Z.org.y + (b[1] + 1) * Z.cell, Z.org.z + (b[2] + 1) * Z.cell)); });
      bMs = performance.now() - t1; }
    T = A._lampZoneTableCache = { key: key, ref: all, gridKey: Z.bld + ':' + Z.nx + 'x' + Z.ny + 'x' + Z.nz + ':' + Z.zones, byZone: byZone, boxes: boxes, fixtures: all.length, zones: Object.keys(byZone).length, ms: performance.now() - t0 };
    console.log('§LAMP_ZONE_PICK BUILD fixtures=' + all.length + ' zonesWithLamps=' + T.zones + ' unzoned=' + all.filter(function(q) { return !q.__slz; }).length + ' zoneBoxes=' + Object.keys(boxes).length + ' boxMs=' + bMs.toFixed(0) + ' ms=' + T.ms.toFixed(0));
    return T;
  };
  // DECIDE input, ray-free — A._lampZoneView(camera[, mode]): camera zone = ONE zone lookup at the camera (LightZones.at, a
  // solid cell falls back to atSurface as SourcedLight.prepare does); visible zones per mode below. Mode 'depth' = a 64x36
  // depth readback (MeshDepthMaterial, RGBADepthPacking) -> world point 0.3 m toward the eye -> LightZones.at; share = pixels
  // per zone; renderer target and scene.overrideMaterial are restored.
  // DEFAULT mode 'box' (S5's "zone bboxes vs the frustum"): visible zones = zones WITH LAMPS whose bounding box (BUILD table)
  // intersects the camera frustum; share = 1 / (1 + distance from the eye to the box), a nearer zone fills more of the frame.
  // Measured on Hospital: the depth readback costs 220-650 ms per press (a full-scene draw at 64x36 + the GPU sync of
  // readRenderTargetPixels), far over the 50 ms target; the box test is < 5 ms. mode 'depth' stays callable for a comparison.
  var _lzvRT = null, _lzvMat = null, _lzvBuf = null, _LZV_W = 64, _LZV_H = 36;
  A._lampZoneView = function(camera, mode) {
    var LZ = window.LightZones, Z = LZ && LZ.get(); if (!Z || !A.renderer || !A.scene) return null;
    var t0 = performance.now(), cam = camera.position, cz = LZ.at(cam); if (cz === LZ.SOLID) cz = LZ.atSurface(cam, { x: 0, y: 1, z: 0 });
    var camZone = (cz > 0 && cz !== LZ.SOLID) ? cz : 0, vis = new Map(), hits = 0, solid = 0, r = A.renderer;
    if (mode !== 'depth') {
      var T = A._lampZoneTable(); if (!T) return null;
      camera.updateMatrixWorld(); var fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), tested = 0;
      Object.keys(T.byZone).forEach(function(z) { var bx = T.boxes[z]; if (!bx) return; tested++; if (!fr.intersectsBox(bx)) return; hits++; vis.set(+z, 1 / (1 + bx.distanceToPoint(cam))); });
      return { camZone: camZone, vis: vis, px: tested, hits: hits, solid: 0, ms: performance.now() - t0, mode: 'box' };
    }
    if (!_lzvRT) { _lzvRT = new THREE.WebGLRenderTarget(_LZV_W, _LZV_H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: false });
      _lzvMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); _lzvBuf = new Uint8Array(_LZV_W * _LZV_H * 4); }
    var prevRT = r.getRenderTarget(), prevOv = A.scene.overrideMaterial, prevBg = A.scene.background, prevAuto = r.autoClear, prevXR = r.xr && r.xr.enabled;
    var prevSky = A._sky ? A._sky.visible : null; if (A._sky) A._sky.visible = false;
    try {
      camera.updateMatrixWorld(); A.scene.overrideMaterial = _lzvMat; A.scene.background = null; r.autoClear = true; if (r.xr) r.xr.enabled = false;
      r.setRenderTarget(_lzvRT); r.setClearColor(0x000000, 1); r.clear(); r.render(A.scene, camera);
      r.readRenderTargetPixels(_lzvRT, 0, 0, _LZV_W, _LZV_H, _lzvBuf);
    } finally { r.setRenderTarget(prevRT); A.scene.overrideMaterial = prevOv || null; A.scene.background = prevBg; r.autoClear = prevAuto; if (r.xr) r.xr.enabled = !!prevXR; if (A._sky) A._sky.visible = prevSky; }
    var w = new THREE.Vector3(), d = new THREE.Vector3();
    for (var j = 0; j < _LZV_H; j++) for (var i = 0; i < _LZV_W; i++) {
      var o = (j * _LZV_W + i) * 4, depth = (_lzvBuf[o] * 65536 + _lzvBuf[o + 1] * 256 + _lzvBuf[o + 2] + _lzvBuf[o + 3] / 255) / 16777216;   // three r16x packDepthToRGBA: R = MSB byte (floor(v*256)), G, B, A = sub-byte fraction
      if (depth <= 0 || depth >= 0.9999) continue;   // cleared / far plane = nothing drawn
      w.set(((i + 0.5) / _LZV_W) * 2 - 1, ((j + 0.5) / _LZV_H) * 2 - 1, depth * 2 - 1).unproject(camera);
      d.copy(w).sub(cam); var L = d.length(); if (!(L > 0.31)) continue; d.multiplyScalar(0.3 / L); w.sub(d); hits++;
      var v = LZ.at(w); if (v === LZ.SOLID) { w.sub(d); v = LZ.at(w); }   // 0.6 m: a fragment on a rasterised wall column
      if (v === LZ.SOLID) { solid++; continue; }
      if (v > 0) vis.set(v, (vis.get(v) || 0) + 1);
    }
    return { camZone: camZone, vis: vis, px: _LZV_W * _LZV_H, hits: hits, solid: solid, ms: performance.now() - t0, mode: 'depth' };
  };
  // DECIDE — A._lampZonePick(camPos, camZone, visZones[, fixtures, cap]): ONE pick function of (camera, visible zones); the still
  // calls it now, a film calls it per frame (the film adds only continuity: fade a lamp entering/leaving the kept set, no
  // 0<->full step). Lamps are picked by the ZONES THEY LIGHT (§SOURCED_LIGHT binds a lamp to its zone, so a lamp reaches
  // nothing outside it), not by whether the fixture's centre sits in the frustum: a troffer behind the eye lights the wall in
  // front. Candidates = every lamp in the camera zone, then lamps in the zones the frame shows (visZones: zone -> pixels of
  // A._lampZoneView), ordered camera zone first, then by the zone's share of the frame, within a zone nearest-to-camera first.
  // Cap = the uniform budget. No frustum test, no zone-blind top-up: a lamp in a zone the frame never shows is not a candidate
  // at all (red1's pose 5: 20 zone-1 lamps + ~50 lamps of 23 unseen zones left the left wall at 0). fixtures defaults to the
  // placed fixtures (§NIGHT_BUILDUP_GATE), cap to A._stillLampCap. Zones come from the BUILD table (no lookup per press).
  // Returns { picked, zoneLamps (camera-zone lamps available), perZone: [[zone, kept, available]...], dropped }.
  A._lampZonePick = function(camPos, camZone, visZones, fixtures, cap) {
    var T = A._lampZoneTable(); if (!T) return null;
    if (!fixtures) fixtures = A._nightFixtureWorldPositions().filter(function(p) { return p.__guid == null || (typeof A._tmIsVisible === 'function' ? A._tmIsVisible(p.__guid) : true); });
    if (typeof cap !== 'number') cap = (typeof A._stillLampCap === 'number') ? A._stillLampCap : 200;
    var cand = [], avail = {}, kept = {};
    for (var i = 0; i < fixtures.length; i++) {
      var p = fixtures[i]; if (!p.__slz) continue;
      var share = (p.__slz === camZone) ? 1e9 : (visZones && visZones.get(p.__slz)) || 0;   // camera zone outranks any frame share
      if (!(share > 0)) continue;
      p.__slshare = share;
      p.__sld2 = (p.x - camPos.x) * (p.x - camPos.x) + (p.y - camPos.y) * (p.y - camPos.y) + (p.z - camPos.z) * (p.z - camPos.z);
      cand.push(p); avail[p.__slz] = (avail[p.__slz] || 0) + 1;
    }
    cand.sort(function(a, b) { return (b.__slshare - a.__slshare) || (a.__sld2 - b.__sld2); });
    var picked = cand.slice(0, Math.max(0, cap | 0)), order = [];
    picked.forEach(function(p) { if (!kept[p.__slz]) { kept[p.__slz] = 0; order.push(p.__slz); } kept[p.__slz]++; });
    Object.keys(avail).forEach(function(z) { if (!kept[+z]) order.push(+z); });
    return { picked: picked, zoneLamps: avail[camZone] || 0, dropped: cand.length - picked.length, cap: cap,
             perZone: order.map(function(z) { return [z, kept[z] || 0, avail[z]]; }) };
  };
  var _ntuLastLine = null;   // §BAKE_INTERIOR_TOPUP — run-length guard, this runs once per baked frame
  var _nbgLastTotal = -1, _nbgLastPlaced = -1, _nbgLastLit = -1;   // §NIGHT_BUILDUP_GATE dedup

  // §LAMP_SHADOW_TOPK (bim-compiler prompts/PHOTOREAL_STILL_RENDER.md §CONTACT_BRIGHT (a)) — the data lamps (§LAMP_UNCAPPED) cast
  // no shadows, so the floor under seats/tables is lit through them. Alt+S only: the K lamps that light the eye's zone most
  // (I x three's getDistanceAttenuation at the eye) leave the data list and become real PointLights with a cube shadow map,
  // rendered once per pick (shadow.autoUpdate false); they stay in the data list at shader colour 0. &lampshadow=K (default 0 = off, max 16), &lampshadowmap=px (default 512).
  A._lampShadowLights = [];
  A._lampShadowKey = '';
  A._lampShadowClear = function() {
    if (!A._lampShadowLights.length) return;
    A._lampShadowLights.forEach(function(l) { A.scene.remove(l); if (l.shadow && l.shadow.map) l.shadow.map.dispose(); l.dispose(); });
    console.log('§LAMP_SHADOW cleared k=' + A._lampShadowLights.length);
    A._lampShadowLights = []; A._lampShadowKey = '';
  };
  A._lampShadowPick = function(L, camPos) {
    var m = /[?&]lampshadow=([0-9]+)/.exec(location.search), K = typeof A._stillLampShadow === 'number' ? A._stillLampShadow : (m ? +m[1] : 0);
    K = Math.max(0, Math.min(16, K | 0));
    if (!K || !L.length) { A._lampShadowClear(); return L; }
    var t0 = performance.now(), dec = _stillLampDecay(), LZ = window.LightZones, ez = 0;
    var zAt = function(p) { try { var v = LZ && LZ.get() ? LZ.atLamp(p) : 0; return v > 0 && v < 0xFFFF ? v : 0; } catch (e) { return 0; } };
    ez = zAt(camPos);
    var W = L.map(function(q, i) {
      var d = Math.sqrt((q.x - camPos.x) * (q.x - camPos.x) + (q.y - camPos.y) * (q.y - camPos.y) + (q.z - camPos.z) * (q.z - camPos.z));
      var att = 1 / Math.max(Math.pow(d, dec), 0.01);   // three getDistanceAttenuation (range cutoff below)
      if (q.range > 0) { var f = Math.max(0, Math.min(1, 1 - Math.pow(d / q.range, 4))); att *= f * f; }
      return { i: i, w: q.I > 0 ? q.I * att : 0 };
    }).filter(function(e) { return e.w > 0 && (!ez || zAt(new THREE.Vector3(L[e.i].x, L[e.i].y, L[e.i].z)) === ez); });
    W.sort(function(a, b) { return b.w - a.w; });
    var pick = W.slice(0, K), tot = W.reduce(function(s, e) { return s + e.w; }, 0);
    var key = pick.map(function(e) { var q = L[e.i]; return q.x.toFixed(2) + ',' + q.y.toFixed(2) + ',' + q.z.toFixed(2); }).join('|');
    var px = (function() { var mm = /[?&]lampshadowmap=([0-9]+)/.exec(location.search); return mm ? Math.max(64, Math.min(2048, +mm[1])) : 512; })();
    if (key !== A._lampShadowKey) {
      A._lampShadowClear();
      pick.forEach(function(e) { var q = L[e.i];
        var pl = new THREE.PointLight(0xffffff, 1, q.range > 0 ? q.range : 0, dec);
        pl.position.set(q.x, q.y, q.z); pl.castShadow = true; pl.shadow.mapSize.set(px, px);
        pl.shadow.camera.near = 0.05; pl.shadow.camera.far = q.range > 0 ? q.range : 60;
        pl.shadow.autoUpdate = false; pl.shadow.needsUpdate = true; pl.name = 'lamp_shadow'; pl.userData.lampShadow = true;
        A.scene.add(pl); A._lampShadowLights.push(pl); });
      A._lampShadowKey = key;
      if (pick.length && A.renderer && A.renderer.shadowMap) A.renderer.shadowMap.needsUpdate = true;   // renderer autoUpdate is off (§SHADOW_INIT): the new maps render on the next frame
    }
    // colour x intensity every call (the data lamps' own values; §LAMP_UNCAPPED r,g,b already carry I)
    pick.forEach(function(e, j) { var q = L[e.i], pl = A._lampShadowLights[j]; if (pl) { pl.color.setRGB(q.r, q.g, q.b); pl.intensity = 1; pl.decay = dec; } });
    var line = '§LAMP_SHADOW k=' + pick.length + '/' + K + ' map=' + px + ' eyeZone=' + ez + ' cands=' + W.length + ' share=' +
      (tot > 0 ? (pick.reduce(function(s, e) { return s + e.w; }, 0) / tot).toFixed(3) : 0) + ' picked=' +
      pick.map(function(e) { return (L[e.i].guid || '?') + ':' + (e.w / (tot || 1)).toFixed(3); }).join(',') + ' ms=' + (performance.now() - t0).toFixed(1);
    if (line.replace(/ ms=.*/, '') !== A._lampShadowLast) { A._lampShadowLast = line.replace(/ ms=.*/, ''); console.log(line); }
    // the picked lamps STAY in the data list (§LAMP_EN room scaling + the lux check see them); sourced_light.js lampBuild writes
    // their shader colour 0 and hands their post-EN colour to q.__shadowLight
    pick.forEach(function(e, j) { L[e.i].__shadowLight = A._lampShadowLights[j] || null; });
    return L;
  };
  var _sclLast = null, _ilOffLast = null;   // §115/§116 dedupe — module scope (W3(B))
  A._nightUpdateLights = function() {
    // §NIGHT_BAKE_POOL teardown — first update after a bake releases the frozen pool. Checked
    // BEFORE the _nightMode gate so a night-off session still cleans up.
    if (A._nightBakePool && !A._maxqActive) {
      for (var _di = 0; _di < A._nightBakePool.length; _di++) {
        A.scene.remove(A._nightBakePool[_di]); A._nightBakePool[_di].dispose();
      }
      console.log('§NIGHT_BAKE_POOL disposed n=' + A._nightBakePool.length + ' — bake over, nav path restored');
      A._nightBakePool = null;
      A._nightBakeSlotByPos = null;   // §57.3-FIX — stale slot assignments must not leak into the next bake
    }
    if (A._lampShadowLights.length && !(A._lampDataOn && A._stillRefineActive && !A._maxqActive)) A._lampShadowClear();   // §LAMP_SHADOW_TOPK teardown
    if (!A._nightMode || !A._nightFixtures.length) return;
    var allPos = A._nightFixtureWorldPositions();
    // §NIGHT_BUILDUP_GATE (2026-09-05): a fixture
    // with no guid (synthetic per-storey fallback, no real element to gate against) is always
    // eligible; a real fixture is only eligible to contribute a PointLight once Time Machine has
    // actually placed it (the decorative glow sprite that once shared this predicate was deleted by
    // §GLOW_LAYERS_OFF, 2026-09-25). A._tmIsVisible defaults to true when TM is not driving the scene at all, so
    // plain Night Mode/navigation with no buildup active is unaffected (visPos === allPos).
    // `allPos` itself stays UNFILTERED below — it also sizes the frozen §NIGHT_BAKE_POOL, which
    // must have enough slots for fixtures placed LATER in the buildup, not just those placed now.
    var visPos = allPos.filter(function(p) { return p.__guid == null || (typeof A._tmIsVisible === 'function' ? A._tmIsVisible(p.__guid) : true); });
    var camPos = A.camera.position;
    var needed;
    // W3(B) 2026-10-03: the §115/§116 dedupe state lives OUTSIDE this function now. As a `var` in here it was re-created
    // (undefined -> null) on every call, so the dedupe never held: 5,530 identical §INTERIOR_LIGHTS_OFF lines in one Hospital film.
    // §NIGHT_STILL_BOOST_GATE_FIX (2026-08-08): A._nightStillBoost is set true ONCE at init and
    // never reset — it's a static "is the still-boost feature enabled" flag (effects.js reads it
    // the same way, correctly, to decide whether Alt+S is ALLOWED to raise the cap). Reading it
    // alone here as "are we in a still capture right now" meant plain navigation ALWAYS took the
    // frustum/200-cap branch below, never the nearest-N nav budget a few lines down — found via
    // live witness data: a bare 'n' toggle (no Alt+S) logged nightLights=200. A._stillRefineActive
    // (effects.js, true only between startStillRefine/stopStillRefine) is the actual per-session
    // state — AND it in alongside the feature flag.
    if (A._nightStillBoost && A._stillRefineActive && A._lampDataOn && !A._maxqActive) {
      // §LAMP_UNCAPPED — every placed fixture is lit (as DATA, sourced_light.js): no frustum, no zone pick, no cap
      A._lampCapFarM = null;
      needed = visPos.map(function(p) { return { pos: p }; });
    } else if (A._nightStillBoost && A._stillRefineActive) {
      // §NIGHT_STILL_FRUSTUM (2026-08-07, user: "during Alt-S and movie baking, place quads and
      // PLs on every noticeable source in the frame") — frustum-cull to what's actually in view
      // rather than a flat count cap; a still pays this cost once, not every frame. 200 is a
      // sanity ceiling against a pathological wide aerial shot with hundreds in frame at once —
      // not a deliberate creative limit.
      // §BAKE_FRUSTUM_STALE (from PR #1327) — refresh the camera's world matrix BEFORE reading
      // matrixWorldInverse. cinema_maxq.js's bake loop sets camera.position/controls.target for the
      // new pose and calls startStillRefine() BEFORE any render of that pose, so an unrefreshed
      // matrixWorldInverse culls this frame's fixtures against the PREVIOUS frame's view.
      A.camera.updateMatrixWorld();
      // §LAMP_ZONE_PICK — with light zones and the camera inside one, the pick is by the zones the lamps light; the frustum
      // test and the zone-blind top-up below are NOT run. Without zones (LightZones missing, &sourced=0, camera outside every
      // zone) today's behaviour is kept exactly. Film path: calls DECIDE per frame + needs fade (next step).
      // Ray-free (S5): camera zone + visible zones from A._lampZoneView (one zone lookup + a 64x36 depth readback), never
      // from prepare's 84-ray grid; A._sourcedCap is only compared in the log. Zones must exist (LightZones built by
      // SourcedLight.prepare/stage; a film builds them once via LightZones.build, cached per building).
      var _zpZ = window.LightZones && window.LightZones.get() && !/[?&]lampcap=list/.test(location.search) ? A._lampZoneView(A.camera) : null;
      var _zpOn = _zpZ && _zpZ.camZone > 0;
      if (_zpOn) {
        A._lampCapFarM = null;
        var _zp = A._lampZonePick(A.camera.position, _zpZ.camZone, _zpZ.vis, visPos);
        var _zpTop = Array.from(_zpZ.vis.entries()).sort(function(a, b) { return b[1] - a[1]; }).slice(0, 6).map(function(e) { return e[0] + ':' + (+e[1]).toFixed(3); }).join(',');
        console.log('§LAMP_ZONE_PICK camZone=' + _zpZ.camZone + ' zoneLamps=' + _zp.zoneLamps + ' kept=' + _zp.picked.length + ' cap=' + _zp.cap +
          ' perZone=[' + _zp.perZone.map(function(e) { return e[0] + ':' + e[1] + '/' + e[2]; }).join(',') + '] dropped=' + _zp.dropped + ' (= §LAMP_CAP_DROPPED) eligible(placed)=' + visPos.length +
          ' decideMs=' + (_zpZ.ms).toFixed(1) + ' mode=' + _zpZ.mode + ' visibleZones=' + _zpZ.vis.size + ' (' + _zpTop + ') ' + (_zpZ.mode === 'box' ? 'boxesInFrustum=' + _zpZ.hits + '/' + _zpZ.px : 'px=' + _zpZ.hits + '/' + _zpZ.px + ' solid=' + _zpZ.solid) +
          ' prepareCamZone=' + (A._sourcedCap ? A._sourcedCap.camZone : 'n/a'));
        needed = _zp.picked.map(function(p) { return { pos: p }; });
      } else {
        if (_zpZ) console.log('§LAMP_ZONE_PICK camera outside every zone (camZone=0, decideMs=' + _zpZ.ms.toFixed(1) + ') — frustum path kept');
      var frustum = new THREE.Frustum();
      var vpMatrix = new THREE.Matrix4().multiplyMatrices(A.camera.projectionMatrix, A.camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(vpMatrix);
      var inView = visPos.filter(function(p) {
        return frustum.containsPoint(new THREE.Vector3(p.x, p.y, p.z));
      });
      // ══ §BAKE_INTERIOR_TOPUP (2026-09-04, user: "the indoor is gloomy and not lively" on a live
      // Hospital Alt+C bake; same defect the parked PR #1327 §BAKE_INTERIOR_LIGHTS measured on a
      // headless Duplex bake — 18 fixture lights at frame 0, 0 from frame 1 on) ═══════════════════
      // The frustum test asks whether a fixture's CENTRE falls inside the view. An interior pose is
      // exactly the case it answers wrong: the troffers lighting the room you stand in are overhead
      // or behind the eye, so the set comes back short — or empty, and then EVERY pool slot below
      // rides at intensity 0 and the room is lit by flat fill alone. That is structural, not a tuning
      // question: §STAGED_PL_CUT scales this set, and scaling zero is zero.
      // FIX: the in-frustum set is never truncated — it is TOPPED UP to the still budget with the
      // same nearest-to-aim + §NIGHT_SPREAD rule navigation already uses (_nightPickNearest above),
      // which is why Fly/handsfree always looked right while the bake did not. One selection rule,
      // not a second mechanism. A frame whose frustum already fills the budget is unchanged.
      var _tuLimit = Math.max(0, A._nightMaxLights || 0);
      if (typeof A._stillLampCap === 'number') _tuLimit = Math.min(_tuLimit, A._stillLampCap);   // §LIGHT_UNIFORM_BUDGET
      // §LAMP_CAP_NEAREST (2026-09-25, watchdog: the cap kept the first N in LIST order, so lamps in view near the camera
      // could drop while far ones stayed). When more are in view than the cap, keep the NEAREST to the camera.
      var _capN = (typeof A._stillLampCap === 'number') ? A._stillLampCap : 200;
      A._lampCapFarM = null;   // §LAMP_CAP_FADE — set only while the cap is cutting the in-view set
      // Default OFF (watchdog for red1, 2026-09-25: the approved ref4 hall is the list-order look; nearest read brighter and
      // harsher). &lampcap=nearest / APP._stillLampCapNearest=true turns it on for later comparison.
      // §ALTC_HIGHWAY: a road has ~220 heads strung over km — list order would light the first 200 along the export, not
      // the ones by the camera. Civil models take the nearest-first rule (same switch as &lampcap=nearest).
      var _nearestOn = A._stillLampCapNearest === true || /[?&]lampcap=nearest/.test(location.search) || !!(A.isCivilModel && A.isCivilModel());
      // §SOURCED_LIGHT_CAP — with light zones (Alt+S), keep camera-zone lamps first, then lamps in zones the frame shows,
      // then the nearest. &lampcap=list keeps the old list order for red1's A/B.
      var _zoneCap = inView.length > _capN && A._sourcedCap && window.LightZones && window.LightZones.get() && !/[?&]lampcap=list/.test(location.search);
      if (_zoneCap) {
        var _LZ = window.LightZones, _cz = A._sourcedCap.camZone, _vz = A._sourcedCap.vis, _cp2 = A.camera.position, _rk = [0, 0, 0];
        inView.forEach(function(p) { if (p.__slz === undefined) { var v = _LZ.atLamp(p); p.__slz = (v > 0 && v !== _LZ.SOLID) ? v : 0; }
          p.__slrank = (p.__slz && p.__slz === _cz) ? 0 : (p.__slz && _vz.has(p.__slz) ? 1 : 2);
          p.__sld2 = (p.x - _cp2.x) * (p.x - _cp2.x) + (p.y - _cp2.y) * (p.y - _cp2.y) + (p.z - _cp2.z) * (p.z - _cp2.z); });
        inView.sort(function(a, b) { return (a.__slrank - b.__slrank) || (a.__sld2 - b.__sld2); });
        inView.forEach(function(p) { _rk[p.__slrank]++; });
        var _kept = [0, 0, 0]; for (var _ki = 0; _ki < Math.min(_capN, inView.length); _ki++) _kept[inView[_ki].__slrank]++;
        console.log('§LAMP_CAP_ZONE inView=' + inView.length + ' cap=' + _capN + ' camZone=' + _cz + ' inCamZone=' + _rk[0] + ' inVisibleZones=' + _rk[1] + ' other=' + _rk[2] +
          ' kept camZone/visible/nearest=' + _kept.join('/'));
        _nearestOn = false;
      }
      if (inView.length > _capN && !_nearestOn && !_zoneCap && !A._lampCapListLogged) { A._lampCapListLogged = true; console.log('§LAMP_CAP_NEAREST off (list order, the approved look) inView=' + inView.length + ' kept=' + _capN); }
      if (inView.length > _capN && _nearestOn) {
        var _cp = A.camera.position;
        inView.sort(function(a, b) { return ((a.x - _cp.x) * (a.x - _cp.x) + (a.y - _cp.y) * (a.y - _cp.y) + (a.z - _cp.z) * (a.z - _cp.z)) -
                                           ((b.x - _cp.x) * (b.x - _cp.x) + (b.y - _cp.y) * (b.y - _cp.y) + (b.z - _cp.z) * (b.z - _cp.z)); });
        var _dK = Math.sqrt(Math.pow(inView[_capN - 1].x - _cp.x, 2) + Math.pow(inView[_capN - 1].y - _cp.y, 2) + Math.pow(inView[_capN - 1].z - _cp.z, 2));
        A._lampCapFarM = _dK;
        var _capLine = '§LAMP_CAP_NEAREST inView=' + inView.length + ' kept=' + _capN + ' (nearest) farthestKeptM=' + _dK.toFixed(1);
        if (_capLine.replace(/farthestKeptM=[0-9.]+/, '') !== (A._lampCapLast || '').replace(/farthestKeptM=[0-9.]+/, '')) { A._lampCapLast = _capLine; console.log(_capLine); }
      }
      var _picked = inView.slice(0, _capN);   // §LIGHT_UNIFORM_BUDGET (sky_portal.js)
      var _inViewN = _picked.length;
      if (_picked.length < _tuLimit) _picked = _nightPickNearest(visPos, _tuLimit, _picked);
      if (_picked.length !== _inViewN || _inViewN === 0) {
        var _tuLine = '§BAKE_INTERIOR_TOPUP inFrustum=' + _inViewN + ' toppedUpTo=' + _picked.length +
          ' budget=' + _tuLimit + ' eligible(placed)=' + visPos.length +
          (_inViewN === 0 ? ' — frustum found NO fixture centre at this pose; without the top-up this frame had zero fixture light' : '');
        if (_tuLine !== _ntuLastLine) { _ntuLastLine = _tuLine; console.log(_tuLine); }
      }
      needed = _picked.map(function(p) { return { pos: p }; });
      }   // end of the frustum + top-up path (§LAMP_ZONE_PICK replaces it when zones exist)
    } else if (visPos.length <= A._nightMaxLights) {
      // Small building (or few fixtures placed so far) — place ALL currently-eligible fixtures, no culling
      needed = visPos.map(function(p) { return { pos: p }; });
    } else {
      // §S277d: MIXED selection — score by a point BETWEEN the eye and the look-at, so the
      // active lights sit near you AND extend down the hall you're flying toward (they
      // transfer ahead as you move). Pure camera-nearest clustered them all at the eye; pure
      // orbit-target clustered them at building centre. Debounced by the controls 'change'
      // listener (>5m move) so small orbits don't thrash the set.
      // §NIGHT_SPREAD (2026-08-07, user: "not in dense area, if two sources nearby spread out to
      // cover further line of sight") — greedy nearest-first, skipping a candidate within
      // NIGHT_SPREAD_MIN_M of one already picked, then a second pass fills the rest ignoring
      // spacing: the budget is always fully used, spacing is a preference, not a hard cutoff.
      // §BAKE_INTERIOR_TOPUP (2026-09-04): this rule now lives in _nightPickNearest above, called
      // with an EMPTY `already` set here — behaviourally identical to the inline code it replaces —
      // so the bake top-up and navigation cannot drift into two different selection rules.
      needed = _nightPickNearest(visPos, A._nightMaxLights, []).map(function(p) { return { pos: p }; });
    }
    // ══ §115 STOREY-REVEAL LIGHT GATE (2026-09-13, user: "Lighting should not be on own, not grouped
    // with storeys as their appearance clutters") ═══════════════════════════════════════════════
    // The interior fixtures are gated by the BUILDUP schedule (§NIGHT_BUILDUP_GATE, right below) but
    // never by the storey reveal, so through the whole closing beat every storey's lights burn at
    // once — MEASURED `poolLit=200` on every frame of Hospital's window — while the cut has removed
    // the geometry they belong to. The result is pools of light hanging in empty air above the cut,
    // which is the clutter. A PointLight is not a mesh, so cpe_storey_reveal.js never sees it: its
    // clipping planes and its per-object visibility both apply to meshes alone. Gate the SELECTION
    // instead, on the one number the reveal already computes — the ceiling it is cutting at.
    // A fixture lights with the storey it sits in, and not before.
    // §116 — the absolute rule, ahead of §115's per-storey cap: from the last stick onward there are
    // no interior fixture lights at all. The camera is outside and climbing by then.
    // §118 — the fixture MESHES glow by emissive material (§NIGHT_MODE ... glowMats=N), which is a
    // light source with no PointLight and no sprite behind it. Held at 0 while the interior lights
    // are off, and put back to the stored original the moment they are not.
    if (A._nightGlowMats && !(typeof window !== 'undefined' && window.__noEmisGate)) {
      var _want = A._interiorLightsOff ? 0 : 1;
      // Act only on a REAL transition. Without the `!= null` test the first frame of every film ran
      // the restore branch, writing each material's original emissive back onto itself and setting
      // needsUpdate — two pointless shader recompiles mid-film, logged under a tag that read OFF
      // while the lights were on. Measured on a Hospital clip entirely BEFORE the last stick.
      if (A._nightGlowMatsDimmed !== _want &&
          !(_want === 1 && A._nightGlowMatsDimmed == null)) {
        A._nightGlowMatsDimmed = _want;
        A._nightGlowMats.forEach(function (g) {
          // §129.48 — relight to the GLOW values when we have them. Falling back to origE/origEI
          // keeps any entry recorded before this change working, and a fallback that restores dark
          // is still better than throwing here mid-film.
          if (_want) {
            var _e = (g.glowE != null) ? g.glowE : g.origE;
            var _i = (g.glowEI != null) ? g.glowEI : g.origEI;
            g.mat.emissive.setHex(_e); g.mat.emissiveIntensity = _i;
          }
          else { g.mat.emissive.setHex(0x000000); g.mat.emissiveIntensity = 0; }
          g.mat.needsUpdate = true;
        });
        console.log((_want ? '§INTERIOR_LIGHTS_ON' : '§INTERIOR_LIGHTS_OFF') +
          ' glowMats=' + A._nightGlowMats.length + ' emissive -> ' +
          (_want ? ('glow(' + A._nightGlowMats.filter(function (g) { return g.glowEI > 0; }).length + '/' +
                    A._nightGlowMats.length + ' have a glow value; the rest fall back to their pre-glow original)') : '0') +
          ' (§118 — the emissive fixture materials are a light source of their own)');
      }
    }
    if (A._interiorLightsOff && needed && needed.length) {
      if (_ilOffLast !== needed.length) {
        _ilOffLast = needed.length;
        console.log('§INTERIOR_LIGHTS_OFF pointLights ' + needed.length + ' -> 0' +
          ' (§116 — from beats.out to TOPOUT — §129.41 relights from there; supersedes the §115 per-storey cap)');
      }
      needed = [];
    } else if (!A._interiorLightsOff) _ilOffLast = null;   // W3(B): a later off-span logs again
    if (needed && needed.length && A._storeyCutCeilY != null) {
      var _preCut = needed.length;
      needed = needed.filter(function (f) { return f.pos && f.pos.y <= A._storeyCutCeilY; });
      if (_sclLast !== _preCut + '/' + needed.length) {
        _sclLast = _preCut + '/' + needed.length;
        console.log('§STOREY_CUT_LIGHT_GATE ceilY=' + A._storeyCutCeilY.toFixed(2) +
          ' fixturesLitBefore=' + _preCut + ' after=' + needed.length +
          ' droppedAboveCut=' + (_preCut - needed.length) +
          ' (§115 — a fixture lights with the storey it belongs to; above the cut its geometry is' +
          ' not there and neither is its light)');
      }
    }
    // §NIGHT_BUILDUP_GATE witness (2026-09-05) — deduped so navigation doesn't spam a line per
    // frame; logs whenever any of the three counts changes. Invariant asserted every time:
    // lit(needed) <= placed(visPos) <= total(allPos) — a fixture cannot light before it is placed,
    // and cannot be placed if it doesn't exist.
    if (allPos.length !== _nbgLastTotal || visPos.length !== _nbgLastPlaced || needed.length !== _nbgLastLit) {
      _nbgLastTotal = allPos.length; _nbgLastPlaced = visPos.length; _nbgLastLit = needed.length;
      console.log('§NIGHT_BUILDUP_GATE total=' + allPos.length + ' placed=' + visPos.length +
        ' lit=' + needed.length + ' invariantOK=' +
        (needed.length <= visPos.length && visPos.length <= allPos.length));
      // §NIGHT_PL_INTENSITY_HEURISTIC witness — distribution of the (style-convention, NOT real
      // photometric) intensity multiplier across the fixtures currently lit, proving real variance
      // (min < mean < max, or all three equal only when every currently-lit fixture happens to share
      // one category — never a repeated single number by construction).
      if (needed.length) {
        var _imMin = Infinity, _imMax = -Infinity, _imSum = 0;
        for (var _imI = 0; _imI < needed.length; _imI++) {
          var _im = (needed[_imI].pos.__intensityMult != null) ? needed[_imI].pos.__intensityMult : 1;
          if (_im < _imMin) _imMin = _im;
          if (_im > _imMax) _imMax = _im;
          _imSum += _im;
        }
        // W7: print on CHANGE only, and say VACUOUS when every multiplier is the same (it then proves no variance at all —
        // the line printed `min=1.00 max=1.00` 5,530 times in one Hospital film).
        var _imLine = '§NIGHT_PL_INTENSITY_HEURISTIC n=' + needed.length + ' min=' + _imMin.toFixed(2) +
          ' max=' + _imMax.toFixed(2) + ' mean=' + (_imSum / needed.length).toFixed(3) +
          ' (style convention, NOT extracted wattage/lumen data)' + (_imMin === _imMax ? ' VACUOUS — one multiplier for every fixture' : '');
        if (_imLine !== A._imHeurLast) { A._imHeurLast = _imLine; console.log(_imLine); }
      }
    }
    // ══ §NIGHT_BAKE_POOL (2026-09-01, found by the first headless CLI bake — bim-compiler
    // prompts/CINEMA_PATH_EDITOR.md §CLI_SILENT_BAKE stage 4): during a MaxQ bake the in-frustum
    // fixture census changes nearly every frame (the camera flies the path while the buildup keeps
    // placing fixtures), and EVERY add/remove changes the scene's point-light COUNT — a shader
    // DEFINE, so three.js recompiles every program in the scene. MEASURED (s4_300.log, Hospital
    // 1854x963, RTX 4060 headless): count-stable frames fold in 0.8-1.3 s — even at the full 200
    // lights — while every count-changed frame costs 13-53 s (21 §MAXQ_FRAME_TIMEOUTs, per-frame
    // climbing to 26.4 s, a 9 h projection for a film whose budget is 2 h). §NIGHT_LIGHT_CHURN_FIX
    // above already named this exact recompile cost but its delta reuse still lets the COUNT move.
    // FIX, bake-only (gate A._maxqActive): the pool size is FROZEN at the still cap for the whole
    // bake — created once, assigned per frame by slot (position/color/intensity are uniform
    // updates, no recompile), unused slots dim to intensity 0 (contributes nothing — quality-
    // identical). Interactive navigation and Alt+S keep the churn-fix path below, untouched.
    // §LAMP_UNCAPPED — the still's lamps become data (colour x intensity with the pool's own formula below, range, decay); the
    // point-light path then runs with nothing needed, so every pool light is removed (no pads either: A._nightSyncPads)
    // §FILM_LAMP_DATA (bim-compiler prompts/ALTC_FOUNDATION.md "§FILM_INHERIT" item 1): a parity film on a whole-building frame
    // (A._filmFieldOn, effects.js A._filmParityStep, set before this runs) takes the SAME lamp-data path; the frozen bake pool below
    // then gets needed=[] and rides at intensity 0 (count unchanged, no recompile). Camera-FREE in films (no near fade, no cap fade):
    // the data then changes only when the placed set or the lamps-off state changes, so SourcedLight.lampSync rebuilds rarely.
    var _filmLD = !!(A._maxqActive && A._filmFieldOn);
    if (A._lampDataOn && A._stillRefineActive && (!A._maxqActive || _filmLD)) {
      var _ldL = [], _ldC = new THREE.Color();
      needed.forEach(function(f) {
        var _d = camPos.distanceTo(f.pos), _fl = A._nightNearFadeFloor, _fd = _filmLD ? 1 : Math.min(1.0, _d / 15);
        var _I = NIGHT_LIGHT_INTENSITY * (_fl + (1 - _fl) * _fd) * (A._stillLampsOff ? 0 : (A._nightPLScale || 1)) * _stillLampMul() * (f.pos.__intensityMult || 1) * (_filmLD ? 1 : _lampCapFade(_d));
        _ldC.set(A.nightFixtureColor(f.pos));   // same Color path as PointLight.color (sRGB hex -> working space)
        _ldL.push({ guid: f.pos.__guid || null, x: f.pos.x, y: f.pos.y, z: f.pos.z, r: _ldC.r * _I, g: _ldC.g * _I, b: _ldC.b * _I, I: _I, range: _stillLampRange() });
      });
      _ldL = A._lampShadowPick(_ldL, camPos);
      A._lampDataUsed = true;
      var _ldKey = _filmLD ? _ldL.map(function (q) { return (q.guid || (q.x.toFixed(2) + ',' + q.y.toFixed(2) + ',' + q.z.toFixed(2))) + ':' + q.I.toFixed(4); }).join('|') : null;
      if (!_filmLD || !A._lampData || A._lampDataKey !== _ldKey) {   // films: a new version only when the lamp data really changed
        A._lampDataKey = _ldKey;
        A._lampData = { lamps: _ldL, decay: _stillLampDecay(), range: _stillLampRange(), ver: (A._lampData ? A._lampData.ver : 0) + 1 };
      }
      if (_filmLD) A._filmLampDataN = _ldL.length;
      var _ldLine = '§LAMP_DATA' + (_filmLD ? ' film=1' : '') + ' lamps=' + _ldL.length + ' lit=' + _ldL.filter(function(q) { return q.I > 0; }).length + ' placed=' + visPos.length + ' total=' + allPos.length + ' range=' + _stillLampRange() + ' decay=' + _stillLampDecay() +
        ' plScale=' + (A._stillLampsOff ? 0 : (A._nightPLScale || 1)) + ' lampMul=' + _stillLampMul();
      if (_ldLine !== A._lampDataLastLine) { A._lampDataLastLine = _ldLine; console.log(_ldLine + ' ver=' + A._lampData.ver); }
      needed = [];
    } else A._lampShadowClear();
    if (A._maxqActive) {
      if (!A._nightBakePool) {
        var _poolN = Math.min(200, Math.max(1, allPos.length));
        if (typeof A._stillLampCap === 'number') _poolN = Math.max(1, Math.min(_poolN, A._stillLampCap));   // §LIGHT_UNIFORM_BUDGET (parity films: lamps + portals fit the shader's uniforms)
        A._nightBakePool = [];
        for (var _bi = 0; _bi < _poolN; _bi++) {
          var _bl = new THREE.PointLight(0xffe4b5, 0, NIGHT_LIGHT_RANGE, NIGHT_LIGHT_DECAY);
          A.scene.add(_bl);
          A._nightBakePool.push(_bl);
        }
        console.log('§NIGHT_BAKE_POOL created n=' + _poolN +
          ' — point-light COUNT frozen for the bake; unused slots ride at intensity 0');
      }
      var _pool = A._nightBakePool;
      // §NIGHT_BAKE_POOL_REATTACH (2026-09-24, found by §FILM_PARITY's light dump: HHS film frame, pool 200 / lit 113 /
      // IN SCENE 0 — parity on AND off). A bake stages, tears night mode down (toggleNightMode off removes every
      // A._nightLights entry, which IS this pool, from the scene) and stages again; the pool survives in A._nightBakePool,
      // so the create branch above is skipped and the lamps were never re-added: films baked with NO interior lamps.
      // Re-attach on reuse (adding the same count back = the count the shaders were compiled for; no churn).
      var _re = 0;
      if (!window.__noPoolReattach) for (var _ra = 0; _ra < _pool.length; _ra++) if (!_pool[_ra].parent) { A.scene.add(_pool[_ra]); _re++; }   // __noPoolReattach: dev A/B only (cost split)
      if (_re) console.log('§NIGHT_BAKE_POOL_REATTACH re-added=' + _re + ' of ' + _pool.length + ' (night mode had been toggled off mid-bake-prep)');
      // §FILM_PARITY — the Alt+S lamp reach/fall-off (§STILL_DIALS 25 m / 1.5) on the film's pool too; nav values otherwise.
      var _rng = A._filmParity ? _stillLampRange() : NIGHT_LIGHT_RANGE, _dec = A._filmParity ? _stillLampDecay() : NIGHT_LIGHT_DECAY;
      for (var _rd = 0; _rd < _pool.length; _rd++) { _pool[_rd].distance = _rng; _pool[_rd].decay = _dec; }
      // §57.3-FIX (2026-09-11) — STABLE SLOT ASSIGNMENT, the same technique §NIGHT_LIGHT_CHURN_FIX
      // already ships below for the interactive/nav path (A._nightLightByPos), applied here for
      // the bake-only frozen pool too. MEASURED root cause of the HHS cruise-beat flicker (§55.7/
      // §57.3): `needed` is rebuilt fresh every frame — the frustum+topup SELECTION legitimately
      // reshuffles as the camera pans (MEASURED: §BAKE_INTERIOR_TOPUP's own inFrustum count swept
      // 49->21->44 smoothly over ~2s in the flagged window — real camera motion, not noise in the
      // selection itself) — but it was being assigned to `_pool[_pi]` by RAW POSITIONAL INDEX. So
      // even when the overall LIT SET barely changed frame to frame, individual PointLight objects
      // teleported between physically different fixture positions every single frame, because
      // `needed[3]` this frame is rarely the same fixture as `needed[3]` last frame — a real,
      // visible light-position discontinuity, independent of the (correctly stable) total count.
      // Fix: key each fixture's position object (stable references — A._nightFixtureWorldPositions
      // memoizes them, the exact assumption A._nightLightByPos below already relies on) to a FIXED
      // pool slot, reassigning a slot only once its previous fixture actually drops out of `needed`.
      // Changes WHICH POOL SLOT holds a fixture's data, never which fixtures get lit or how many.
      if (!A._nightBakeSlotByPos) A._nightBakeSlotByPos = new Map();   // fixture pos -> pool slot index
      var _slotMap = A._nightBakeSlotByPos;
      var _wantedPos = new Set(needed.map(function(f) { return f.pos; }));
      _slotMap.forEach(function(slot, pos) { if (!_wantedPos.has(pos)) _slotMap.delete(pos); });
      var _usedSlots = new Set(_slotMap.values());
      var _freeSlots = [];
      for (var _si = 0; _si < _pool.length; _si++) if (!_usedSlots.has(_si)) _freeSlots.push(_si);
      var _freeI = 0;
      needed.forEach(function(f) {
        if (!_slotMap.has(f.pos) && _freeI < _freeSlots.length) _slotMap.set(f.pos, _freeSlots[_freeI++]);
      });
      var _slotToPos = new Array(_pool.length).fill(null);
      _slotMap.forEach(function(slot, pos) { _slotToPos[slot] = pos; });
      for (var _pi = 0; _pi < _pool.length; _pi++) {
        var _posObj = _slotToPos[_pi];
        if (_posObj) {
          var _dist = camPos.distanceTo(_posObj);
          var _fade = Math.min(1.0, _dist / 15);
          var _floor = A._nightNearFadeFloor;
          _pool[_pi].position.copy(_posObj);
          _pool[_pi].color.set(_posObj.__color || 0xffe4b5);
          _pool[_pi].intensity = NIGHT_LIGHT_INTENSITY * (_floor + (1 - _floor) * _fade) * (A._stillLampsOff ? 0 : (A._nightPLScale || 1)) * _stillLampMul() *
            (_posObj.__intensityMult || 1) * _lampCapFade(_dist);   // §STAGED_PL_CUT · §NIGHT_PL_INTENSITY_HEURISTIC · §LAMP_CAP_FADE
        } else {
          _pool[_pi].intensity = 0;
        }
      }
      // §LAMP_CAP_CHURN — per bake frame: fixtures that entered/left the lit set and the largest per-fixture intensity step
      // (target: no lamp goes 0 -> full or full -> 0 in one frame). Logged every frame the cap is active or anything moved.
      {
        var _now = new Map(); for (var _ci = 0; _ci < _pool.length; _ci++) if (_slotToPos[_ci]) _now.set(_slotToPos[_ci], _pool[_ci].intensity);
        var _prev = A._lampChurnPrev || new Map(), _ent = 0, _left = 0, _step = 0, _full = 0;
        _now.forEach(function(v, k) { if (!_prev.has(k)) _ent++; var pv = _prev.has(k) ? _prev.get(k) : 0; _step = Math.max(_step, Math.abs(v - pv)); _full = Math.max(_full, v); });
        _prev.forEach(function(v, k) { if (!_now.has(k)) { _left++; _step = Math.max(_step, v); } });
        A._lampChurnPrev = _now;
        if (typeof A._lampCapFarM === 'number' || _ent || _left) console.log('§LAMP_CAP_CHURN entered=' + _ent + ' left=' + _left + ' maxStep=' + _step.toFixed(2) +
          ' maxLamp=' + _full.toFixed(2) + ' stepPctOfMax=' + (_full ? (100 * _step / _full).toFixed(0) : 0) + '% farthestKeptM=' + (typeof A._lampCapFarM === 'number' ? A._lampCapFarM.toFixed(1) : '-') + ' lit=' + _now.size);
      }
      A._nightLights = _pool.slice();
      if (A.markDirty) A.markDirty();
      return;
    }
    // §NIGHT_LIGHT_CHURN_FIX (2026-08-08): this used to dispose EVERY light and rebuild the whole
    // set from scratch on every call — called on every 5m of camera travel while night mode is on,
    // so a normal orbit/fly repeatedly churned three.js's per-material light-uniform list (the
    // exact "shader recompile on light count change" cost this doc's own §RAM section already
    // named as the expensive part). Root cause of the "hiccups when lighting is on, smooth when
    // off" report — see §NIGHT_LIGHT_CHURN. Fix: `allPos` entries are stable object references
    // (memoized by A._nightFixtureWorldPositions), so a Map keyed on that reference tracks which
    // light belongs to which fixture across calls — reuse the light (just refresh its distance-fade
    // intensity) when a fixture is still wanted, only dispose/create the delta.
    if (!A._nightLightByPos) A._nightLightByPos = new Map();
    var stillWanted = new Set();
    // §S277d: camera-distance fade — lights near the eye (you're inside, next to them) dim to
    // 30%; lights far away (you're outside looking in) stay full strength for façade throw.
    // Fixes "inside too bright" without losing the exterior overhang/doorway spillover.
    needed.forEach(function(f) {
      var dist = camPos.distanceTo(f.pos);
      var fade = Math.min(1.0, dist / 15);              // 0 at the light, full at 15m+
      // §NIGHT_NEAR_FADE (2026-07-27, user: "They dont catch even lights right near to cam").
      // This fade cuts a light to 30% as you approach it — added to fix "inside too bright", and it
      // is exactly backwards for the complaint now being made: standing under a fixture gives the
      // WEAKEST light in the scene. Kept for navigation (it is what stops an interior orbit
      // blowing out) but lifted to full strength for the frozen still, where there is no exposure
      // to protect and where the whole point is that the fixture you are standing under reads as
      // lit. A._nightNearFadeFloor is raised by startStillRefine alongside the light count.
      var floor = A._nightNearFadeFloor;
      var intensity = NIGHT_LIGHT_INTENSITY * (floor + (1 - floor) * fade) * (A._stillLampsOff ? 0 : (A._nightPLScale || 1)) * _stillLampMul() *
        (f.pos.__intensityMult || 1) * _lampCapFade(dist);   // §STAGED_PL_CUT · §NIGHT_PL_INTENSITY_HEURISTIC · §LAMP_CAP_FADE
      stillWanted.add(f.pos);
      var light = A._nightLightByPos.get(f.pos);
      if (light) {
        light.intensity = intensity;   // position/colour are fixed per fixture — only fade moves
        light.decay = _stillLampDecay();   // §STILL_DIALS — Alt+S &lampdecay=, else NIGHT_LIGHT_DECAY
        light.distance = _stillLampRange();
        light.color.set(A.nightFixtureColor(f.pos));   // §LAMP_SHAPE_COLOUR — Alt+S shape colour, else the mix colour
      } else {
        light = new THREE.PointLight(A.nightFixtureColor(f.pos), intensity, _stillLampRange(), _stillLampDecay());
        light.position.copy(f.pos);
        A.scene.add(light);
        A._nightLightByPos.set(f.pos, light);
      }
    });
    A._nightLightByPos.forEach(function(light, pos) {
      if (stillWanted.has(pos)) return;
      A.scene.remove(light);
      if (light.shadow && light.shadow.map) { light.shadow.map.dispose(); light.shadow.map = null; }
      light.dispose();
      A._nightLightByPos.delete(pos);
    });
    A._nightLights = Array.from(A._nightLightByPos.values());
    // §STILL_LIGHT_PAD (§STILL_LAG, measured 2026-09-24: a still whose light COUNT differs from the last one recompiles
    // every lit material — 40-108 s headless, 42-47 s on red1's desktop; the same count again costs ~3.4 s). During an
    // Alt+S the lamp count is padded to A._stillLampCap with intensity-0 lights, so every still has one count.
    A._nightSyncPads();
    if (A.markDirty) A.markDirty();
  };
  A._nightPadLights = [];
  A._nightSyncPads = function() {
    var want = (A._stillRefineActive && !A._maxqActive && !A._lampDataOn && typeof A._stillLampCap === 'number' && A._nightLightByPos)
      ? Math.max(0, A._stillLampCap - A._nightLightByPos.size) : 0;
    while (A._nightPadLights.length < want) {
      var pl = new THREE.PointLight(0xffffff, 0, NIGHT_LIGHT_RANGE, NIGHT_LIGHT_DECAY); pl.userData.lampPad = true;
      A.scene.add(pl); A._nightPadLights.push(pl);
    }
    while (A._nightPadLights.length > want) { var r = A._nightPadLights.pop(); A.scene.remove(r); r.dispose(); }
    return want;
  };

  // Hover highlight
  A.hoverHighlight = null;
  const hoverMouse = new THREE.Vector2();
  let lastHoverTime = 0;
  function onMouseMove(e) {
    const now = performance.now();
    if (now - lastHoverTime < 100) return;
    lastHoverTime = now;

    hoverMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    hoverMouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    A.raycaster.setFromCamera(hoverMouse, A.camera);

    const meshes = A.collectMeshes(o => o.isMesh && o.visible);
    const hits = A.raycaster.intersectObjects(meshes, false);

    if (A.hoverHighlight) {
      // S240: restore 4D phase colour if active, otherwise reset to black
      var _restoreHex = A.hoverHighlight._4dColor !== undefined ? A.hoverHighlight._4dColor : 0x000000;
      A.hoverHighlight.material.emissive.setHex(_restoreHex);
      A.hoverHighlight = null;
    }

    if (hits.length > 0 && A.guidMap[hits[0].object.id]) {
      A.hoverHighlight = hits[0].object;
      A.hoverHighlight.material.emissive.setHex(0x222222);
      A.canvas.style.cursor = 'pointer';
    } else {
      A.canvas.style.cursor = 'default';
    }
  }
  A.canvas.addEventListener('mousemove', onMouseMove);
}

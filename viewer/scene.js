/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
// scene.js — Three.js scene, camera, controls, lighting, ground
// §S276: async for WebGPURenderer.init()
async function setupScene(A) {
  const canvas = document.getElementById('canvas');
  A.canvas = canvas;

  // §S258: ColorManagement.enabled=false set in loader.js (before any THREE.Color created)
  // §S271b: Suppress WEBGL_multi_draw warning spam — r160 BatchedMesh logs it per draw call.
  // Cache the null result so console.warn fires only once, not 117K times per frame.
  var _origWarn = console.warn;
  var _multiDrawWarned = false;
  console.warn = function() {
    if (!_multiDrawWarned && arguments[0] && typeof arguments[0] === 'string' &&
        arguments[0].indexOf('WEBGL_multi_draw') !== -1) {
      _multiDrawWarned = true;
      _origWarn.apply(console, arguments);
      return;
    }
    if (_multiDrawWarned && arguments[0] && typeof arguments[0] === 'string' &&
        arguments[0].indexOf('WEBGL_multi_draw') !== -1) return;
    _origWarn.apply(console, arguments);
  };

  // §S283: beforeinstallprompt captured in viewer.html (early). Read from window._installPrompt.
  var _isStandalone = window.matchMedia('(display-mode: standalone)').matches || !!navigator.standalone;

  // §S271: Mobile — disable antialias (4x MSAA fill cost), cap DPR at 1
  var _isMobileRenderer = window._caps.phone;   // §CAPS owner: config.js
  // §S277b: WebGL only — WebGPU deferred to future (unsafe usage warnings, canvas poisoning, compileAsync hangs).
  // Firefox and Chrome both run smooth on WebGL r184. No adapter probing needed.
  var _isWebGPU = false;
  var renderer;
  // Load standard WebGL build — WebGPU build's PMREMGenerator/Scene expect WebGPURenderer internals
  var _std = await import('./lib/three.module.min.js');
  for (var _k of Object.keys(_std)) THREE[_k] = _std[_k];
  // §SKY_OCCLUSION — patch the WebGL lighting chunks ONCE, here (ShaderChunk arrives with this build), before any
  // material compiles. Inert until an Alt+S sets uSkyOcc.
  // MOBILE_PERF WO-6: the `still` group (these three patches + the Alt+S files) is never requested on a phone (viewer.html `_desk`), so a missing file is the phone's NORMAL state there — no warning; on any other device it still is one.
  var _noStill = !!(window._caps && window._caps.phone);
  if (window.SkyOcc) { try { window.SkyOcc.install(THREE); } catch (eSO) { console.warn('§SKY_OCCLUSION install failed: ' + eSO.message); } }
  else if (!_noStill) console.warn('§SKY_OCCLUSION not loaded — Alt+S sky occlusion disabled');
  // §SOURCED_LIGHT — zone-bound lamps/portals + no sourceless sky indoors; same once-only chunk patch, inert until an Alt+S.
  if (window.SourcedLight) { try { window.SourcedLight.install(THREE); } catch (eSL) { console.warn('§SOURCED_LIGHT install failed: ' + eSL.message); } }
  else if (!_noStill) console.warn('§SOURCED_LIGHT not loaded — Alt+S sourced light disabled');
  // §STILL_SHADOW_CASCADE — the sun's shadow line + the once-per-fragment cascade pick; inert until an Alt+S sets uCsm.
  if (window.ShadowCascade) { try { window.ShadowCascade.install(THREE); } catch (eSC) { console.warn('§STILL_SHADOW_CASCADE install failed: ' + eSC.message); } }
  else if (!_noStill) console.warn('§STILL_SHADOW_CASCADE not loaded — Alt+S keeps one sun shadow map');
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !_isMobileRenderer,
    preserveDrawingBuffer: true,
    // §129 OPEN ITEM (2026-09-17) — the load-path section-cut's solid cap face needs a real stencil
    // buffer for the standard clip-plane-cap technique (mark stencil on the clipped solid's back/
    // front faces, draw the cap only where it's non-zero). A real bake (`§LOADPATH_CUT_CAP
    // stencilBuffer=false`) proved the context did not have one without this flag — never assumed.
    stencil: true
  });
  console.log('§S277b_RENDERER WebGLRenderer r184 (WebGPU deferred)');
  // §S281b: report multi_draw fast-path + GPU at startup. BatchedMesh collapses a bucket to ONE draw
  // call only when WEBGL_multi_draw is present; without it = per-draw fallback = slower final render.
  try {
    var _capGl = renderer.getContext();
    var _md = !!_capGl.getExtension('WEBGL_multi_draw');
    var _dbg = _capGl.getExtension('WEBGL_debug_renderer_info');
    var _gpu = _dbg ? _capGl.getParameter(_dbg.UNMASKED_RENDERER_WEBGL) : 'unknown';
    console.log('§RENDERER_CAPS multi_draw=' + (_md ? 'on (fast batched path)' : 'off (slow — per-draw fallback)') + ' gpu=' + _gpu);
    // §MERGED_GUID (MOBILE_PERF.md §SPEC 2026-07-28 Part 4): PERSIST the capability — S280c's
    // `_hasMultiDraw` was computed and thrown away here, which is why the merged low-draw fallback
    // has been dead since 68bd9a7 (2026-05-27). streaming.js reads this to decide merge routing.
    // Default TRUE on probe failure = keep the BatchedMesh path (never merge on unknown caps).
    A._hasMultiDraw = _md;
  } catch(_e) {
    A._hasMultiDraw = true;
    console.log('§RENDERER_CAPS probe failed: ' + (_e && _e.message));
  }
  // ── Implementing FLY_TOUR_DLOD_SCALE.md §14 (bim-compiler prompts/Viewer/) — GPU capability
  // warning. Witnesses: W-GPU-WARN-FIRSTRUN / -DEGRADED / -RECOVERED / -NONAG.
  // Compares the caps just probed above against the "last known good" signature in localStorage
  // (key bim_gpu_lastgood) and shows ONE dismissible toast if it looks like a real degradation
  // (silent iGPU fallback / lost multi_draw — both real incidents were 100% silent before this).
  // Cheap by construction: one localStorage read + conditional write, zero extra GPU queries.
  // Decision logic lives in gpuBaselineCheck() (end of this file) so node witnesses can drive it
  // with a mocked storage. _gpu/_md are var-hoisted from the try above; undefined (probe failed)
  // → gpuBaselineCheck no-ops.
  function _showGpuWarnToast(msg) {
    // Amber warning toast, modeled on error_reporter.js's dismissible toast + main.js's
    // net-status-toast. NOT routed through A.reportError — that styles it as a red app error
    // ("Something went wrong" + Report button) and burns its 3-toasts-per-session error budget.
    var old = document.getElementById('_gpu_warn_toast');
    if (old) old.remove();
    var t = document.createElement('div');
    t.id = '_gpu_warn_toast';
    t.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:9999;' +
      'background:rgba(45,32,5,0.95);border:1px solid #e6a817;border-radius:10px;padding:12px 20px;' +
      'font-family:"Segoe UI",sans-serif;color:#e0e0e0;font-size:13px;max-width:520px;width:90%;' +
      'box-shadow:0 4px 20px rgba(0,0,0,0.5);display:flex;align-items:center;gap:12px;';
    var m = document.createElement('div');
    m.style.cssText = 'flex:1;line-height:1.4;word-break:break-word';
    m.textContent = msg;
    var x = document.createElement('button');
    x.textContent = '✕';
    x.title = 'Dismiss';
    x.style.cssText = 'padding:6px 10px;background:transparent;color:#888;border:1px solid #555;' +
      'border-radius:6px;font-size:11px;cursor:pointer;flex-shrink:0';
    x.onclick = function() { t.remove(); };
    t.appendChild(m); t.appendChild(x);
    document.body.appendChild(t);
    // Auto-fade after 30s — it's a warning, not a modal; the don't-nag flag (see gpuBaselineCheck)
    // keeps it from returning on the next load for the same degraded state.
    setTimeout(function() { if (t.parentNode) t.remove(); }, 30000);
  }
  try { gpuBaselineCheck(_gpu, _md, window.localStorage, _showGpuWarnToast); }
  catch (_egpu) { console.log('§GPU_WARN_CHECK failed: ' + (_egpu && _egpu.message)); }
  A._isWebGPU = _isWebGPU;
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(_isMobileRenderer ? 1 : Math.min(window.devicePixelRatio, 2));  // §S271: mobile=1x, desktop=cap 2x
  renderer.setClearColor(0x1a1a2e);
  renderer.shadowMap.enabled = false;
  // §S260: shadow setup deferred entirely to toggleShadow() in tools.js
  // §S260c: ACESFilmic tone mapping — preserves color saturation, adds cinematic contrast.
  // NoToneMapping was flat/grey. ACES gives "crisp vibrant" look like Bonsai/Autodesk.
  const LLS = window.LightLaw.SCENE;   // §LIGHT_LAW_MODULE: scene source values + tone curve from light_law.js
  renderer.toneMapping = window.LightLaw.toneConst(THREE);
  // §PHOTO_EXPOSURE — 0.45 is DELIBERATE and stays. It has been the daytime value since the initial
  // migration, and the user recalls overexposure problems from raising it ("AFAIR before we may have
  // issue of overexposure"). Briefly set to 1.0 this session to fix "too dark drab" and reverted:
  // doubling the base brightens DAY NAVIGATION too, which is not what was being complained about.
  // The lift is applied to the frozen still ONLY — see PHOTO_EXPOSURE_LIFT in effects.js — matching
  // how bloom, ember and the 48-light budget are all still-only.
  renderer.toneMappingExposure = LLS.exposure;
  console.log('§TONEMAPPING type=' + LLS.toneMapping + ' exposure=' + LLS.exposure);
  renderer.localClippingEnabled = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;  // §S259: proper gamma curve for web display
  // §S276: r184 uses physically-correct lights by default (useLegacyLights removed in r165).
  // Intensities re-tuned: legacy I × π = physically-correct equivalent.
  A.renderer = renderer;

  const scene = new THREE.Scene();
  // §S277c: Distance fog — atmospheric depth on large buildings. Near-zero GPU cost.
  scene.fog = new THREE.FogExp2(0x1a1a2e, 0.00015);  // default: very light, auto-scaled on building load
  // §S277c: Auto-scale fog density after building loads — called from streaming.js
  A._updateFogDensity = function() {
    var env = 100;
    var bc = Object.values(A.buildingCentres || {})[0];
    if (bc && bc.envelope) env = bc.envelope;
    // Larger envelope = lighter fog (LTU 426m→0.0004, Castle 23m→0.003)
    scene.fog.density = Math.max(0.00015, Math.min(0.004, 1.5 / env));
    // §FOG_LARGE_SITE (bim-compiler prompts/CIVIL_HIGHWAY_JELAPANG.md §U): past ~375 m the 1.5/env branch leaves the
    // 0.004 cap and hides the model from its OWN framing distance (camera = 1.5 x env, streaming.js §CAMERA): at env
    // 2114 m transmittance there is exp(-(1.5/env * 1.5 env)^2) = exp(-5.06) = 0.6%. For those sites only, size the fog
    // so the model stays >= 50% visible from the framing distance: density = sqrt(ln 2) / (1.5 env). Every building
    // that stays on the 0.004 cap (env < 375 m: Hospital, LTU, Terminal, Duplex) is unchanged.
    if (1.5 / env < 0.004) scene.fog.density = Math.max(0.00015, Math.min(scene.fog.density, Math.sqrt(Math.LN2) / (1.5 * env)));
    console.log('§FOG_DENSITY env=' + env.toFixed(0) + 'm density=' + scene.fog.density.toFixed(5));
  };
  A.scene = scene;

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 50000);  // §S277c: near=0.1m (was 0.5) — get within 10cm of surfaces without clipping
  camera.position.set(300, 200, 400);
  A.camera = camera;

  const controls = new THREE.OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxDistance = 20000;
  controls.minPolarAngle = 0;
  controls.maxPolarAngle = Math.PI;  // Full vertical range (0=top, π=bottom)
  controls.mouseButtons = {
    LEFT: THREE.MOUSE.ROTATE,
    MIDDLE: THREE.MOUSE.DOLLY,
    RIGHT: THREE.MOUSE.PAN
  };
  controls.touches = {
    ONE: THREE.TOUCH.ROTATE,
    TWO: THREE.TOUCH.DOLLY_PAN
  };
  controls.enablePan = true;
  controls.panSpeed = 1.5;
  controls.screenSpacePanning = true;
  controls.zoomSpeed = 1.2;
  controls.rotateSpeed = 0.8;
  controls.keyPanSpeed = 20;
  A.controls = controls;

  // Shift+Left = pan (for trackpad users without middle/right mouse)
  canvas.addEventListener('pointerdown', (e) => {
    if (e.shiftKey && e.button === 0) {
      controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
    }
  });
  canvas.addEventListener('pointerup', () => {
    controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
  });

  // Lighting
  // §S276: Physically-correct intensities (legacy × π). Tuned with ACESFilmic @ exposure 0.45.
  // §WALL_SIDE_AND_LIGHT_FLOOR (2026-09-01, PHOTOREAL_STILL_RENDER.md): ambient 0.785->0.386 and
  // hemi 1.257->0.617 — NOT hand-tuned. Derived: the old non-directional fill measured 1.756
  // ambient-equivalent units on a vertical wall (in-page single-light probe renders, linear:
  // hemi contributes 0.611/unit at horizontal N, envMap 0.203 at intensity 0.6) against a sun
  // term of 2.820 (4.4 x 0.958 x the 0.669 max horizontal N·L of this sun vector), so an
  // away-facing wall held 38% of a sun-facing one's light and could never read dark. Target
  // contrast 0.25 wants k=0.475 on (ambient, hemi); the interior floor (p25 fill retention
  // >= 0.55) binds first at k=0.491 — declared conflict, clamped at the floor: achieved
  // contrast 0.255. One k scales both lights jointly to preserve the colour balance; sun and
  // envMapIntensity untouched. Witness: witness_wall_side_light_floor.js (§WWSLF_DERIVE line).
  const ambient = new THREE.AmbientLight(LLS.ambient.color, LLS.ambient.intensity);
  scene.add(ambient);
  A.ambient = ambient;

  const sun = new THREE.DirectionalLight(LLS.sun.color, LLS.sun.intensity);
  sun.position.set(200, 400, 300);
  sun.castShadow = false;
  scene.add(sun);
  A.sun = sun;

  const hemi = new THREE.HemisphereLight(LLS.hemi.sky, LLS.hemi.ground, LLS.hemi.intensity);
  scene.add(hemi);
  A.hemi = hemi;

  // §S276b: r184 Sky shader (Preetham atmospheric scattering) — realistic sky + env map.
  // Replaces vertex-color gradient sphere. Near-zero GPU cost (single fullscreen quad).
  // Drives env map reflections on all PBR materials via PMREMGenerator.fromScene(sky).
  var _pmrem = new THREE.PMREMGenerator(renderer);
  _pmrem.compileCubemapShader();
  var _sky = null;
  var _sunVec = new THREE.Vector3();
  // §VAC V3 — both arms of §ENVMAP_STOMP_GUARD are counted, so "100% skips" has a denominator.
  // The sampled line prints every 100th call; the EXACT totals are always readable here, so the
  // in-flight tail (< 100 calls since the last line) is compressed, never dropped. Same pattern as
  // time_machine.js's window.__tmTrav — a diagnostic hook a probe or witness can read directly.
  var _envSkips = 0, _envRegens = 0;
  A._envmapStompStats = function() { return { skips: _envSkips, regens: _envRegens }; };
  // §MEMLEAK_PMREM_DISPOSE (2026-08-14): _pmrem.fromScene() allocates a brand-new
  // WebGLRenderTarget (backing texture + framebuffer) on every call — it is NOT reused/pooled
  // internally by THREE.PMREMGenerator, and three.js never garbage-collects WebGL resources on
  // its own. Every prior caller here did `A._envMap = envRT.texture` with no reference kept to
  // `envRT` itself, so the old render target was silently orphaned on the GPU every time. Measured
  // via renderer.info.memory.textures in a live headless run (8 calls to A.updateSky(), 2s throttle
  // apart): texture count climbed 2->10, i.e. +1 leaked GPU texture per call, unbounded — see
  // prompts/VIEWER_MEMORY_LEAK.md in bim-compiler for the full before/after numbers. Track the
  // current render target here (not just its .texture) so every future regen can dispose the
  // previous one first.
  var _envRT = null;
  function _setEnvMap(newRT) {
    if (_envRT && _envRT !== newRT) _envRT.dispose();
    _envRT = newRT;
    A._envMap = newRT ? newRT.texture : null;
  }
  try {
    var _skyMod = await import('./lib/Sky.js');
    if (!_skyMod.Sky) throw new Error('Sky class not exported');
    _sky = new _skyMod.Sky();
    _sky.scale.setScalar(100000);
    scene.add(_sky);
    var _skyUni = _sky.material.uniforms;
    _skyUni['turbidity'].value = 4;
    _skyUni['rayleigh'].value = 2;
    _skyUni['mieCoefficient'].value = 0.005;
    _skyUni['mieDirectionalG'].value = 0.8;
    _sky.visible = false;  // §S276b: Sky hidden by default — shown on Shadow toggle (H) or Time Machine sun cycle
    console.log('§SKY_SHADER loaded — Preetham r184 (hidden until Shadow H or TM sun)');
  } catch(e) {
    console.warn('§SKY_SHADER_FAIL ' + e.message);
    _sky = null;
  }
  A._sky = _sky;  // expose for tools.js shadow toggle

  // §S276b: updateSky(elevation, azimuth) — call from Time Machine or UI.
  // elevation: degrees (0=horizon, 90=zenith, negative=below horizon for night)
  // azimuth: degrees (0=north, 180=south)
  A.updateSky = function(elevation, azimuth) {
    var phi = THREE.MathUtils.degToRad(90 - elevation);
    var theta = THREE.MathUtils.degToRad(azimuth);
    _sunVec.setFromSphericalCoords(1, phi, theta);
    // §S276b: Update sky shader — never hide, Preetham darkens naturally below horizon.
    // §SKY_SUNPOS_INIT (2026-08-16): the uniform copy must NOT be gated on _sky.visible. The
    // Sky shader ships with a default sunPosition of (0,0,0), and the init-time
    // A.updateSky(45,180) call runs while the sky is still hidden — with the old
    // `if (_sky && _sky.visible)` guard that skipped the copy, so any path that later flips
    // _sky.visible=true WITHOUT calling updateSky (Alt+S non-dusk staging since #1379) rendered
    // the Preetham shader with a zero sun vector: fully black sky, live-reproduced (sky band
    // 192/192 black px, uniform read back [0,0,0]). Copying a uniform on a hidden object is
    // free — keep it unconditionally in sync so "make visible" is always safe.
    if (_sky) {
      _sky.material.uniforms['sunPosition'].value.copy(_sunVec);
    }
    // Update directional light to match sky sun
    sun.position.copy(_sunVec).multiplyScalar(5000);
    // §S277f: Lensflare tracks sun position — visible when sun above horizon + in camera view
    if (_lensflare) {
      var _sunPos = sun.position;
      _lensflare.position.copy(_sunPos);
      if (_lensflare.userData._halo) _lensflare.userData._halo.position.copy(_sunPos);
      // Sun is above horizon if y > 0, and check angle to camera
      var _sunDir = _sunPos.clone().sub(camera.position).normalize();
      var _camDir = new THREE.Vector3();
      camera.getWorldDirection(_camDir);
      var _sunDot = _sunDir.dot(_camDir);
      var _sunAbove = _sunPos.y > 50;
      var _lfVisible = _sunAbove && _sunDot > 0.3 && _sky && _sky.visible;
      // Intensity: strongest near horizon (sunrise/sunset), fade at zenith
      var _sunElev = Math.max(0, Math.min(1, _sunPos.y / 5000));
      var _lfIntensity = _lfVisible ? (1 - _sunElev * 0.6) * Math.max(0, (_sunDot - 0.3) / 0.7) : 0;
      _lensflare.material.opacity = _lfIntensity * 0.9;
      _lensflare.visible = _lfIntensity > 0.01;
      if (_lensflare.userData._halo) {
        _lensflare.userData._halo.material.opacity = _lfIntensity * 0.4;
        _lensflare.userData._halo.visible = _lensflare.visible;
      }
    }
    // §S276b: Update env map from sky — apply per-material, NOT scene.environment.
    // scene.environment overrides ALL MeshStandardMaterial (including ground → white flash).
    // Instead: store texture in A._envMap, streaming.js applies it to building materials only.
    if (_sky && _sky.visible && !A._envMapThrottle) {
      A._envMapThrottle = true;
      setTimeout(function() {
        try {
          // §ALT_FRAME_LUMINANCE (2026-07-25): while a photoshoot/MaxQ bake has swapped A._envMap
          // to the real photographed HDRI (effects.js _applyPhotoStaging, A._envMapHdriActive),
          // this throttled callback must NOT stomp it back to the procedural sky-only PMREM — it
          // fires up to 2000ms after the updateSky() call that scheduled it, which lands mid-frame
          // on any capture loop (Alt+S/Alt+C) whose own cadence is close to that same 2000ms window,
          // silently swapping every material's reflection source frame-to-frame and reading as an
          // alternating bright/dark movie. Every OTHER updateSky() caller (plain nav, Time Machine)
          // is unaffected — this flag is only ever true during a staged photoshoot.
          // §VAC V2+V3 / §R14.1 (bim-compiler prompts/CPE_4D_PERF_MEM_STUDY.md): MEASURED on
          // s5_hospital.log — 906 firings, 100% of them the identical `skipped procedural regen`,
          // and the regen arm two lines up logged NOTHING. "100% skips" with no denominator cannot
          // distinguish "the guard saved us 906 times" from "the regen arm was never reachable."
          // Both arms are counted now, and the skip line is run-length reported: printed on the
          // first skip of a run and then every 100th, always carrying the running skip/regen split
          // so the ratio is readable without grepping the whole log. Nothing is dropped — the
          // counters ARE the signal. (906 over a 2,680 s bake is the 2,000 ms A._envMapThrottle
          // firing roughly every 3 s, not per frame; the volume was honest, the denominator was not.)
          if (!A._envMapHdriActive) {
            _envRegens++;
            _setEnvMap(_pmrem.fromScene(_sky));
            if (_envRegens === 1 || _envRegens % 100 === 0)
              console.log('§ENVMAP_STOMP_GUARD regen ran (HDRI inactive) — regens=' + _envRegens + ' skips=' + _envSkips);
          } else {
            _envSkips++;
            if (_envSkips === 1 || _envSkips % 100 === 0)
              console.log('§ENVMAP_STOMP_GUARD skipped procedural regen — HDRI active; skips=' + _envSkips +
                ' regens=' + _envRegens + ' (1-in-100 sample; every call is counted, only the line is sampled)');
          }
        } catch(e) {}
        A._envMapThrottle = false;
      }, 2000);
    }
    // §S277c: Fog color follows sky — blend from dark (night) to light blue (day)
    if (scene.fog) {
      var dayT = Math.max(0, Math.min(1, (elevation + 10) / 55));  // 0 at -10°, 1 at 45°
      var fogR = 0.10 + dayT * 0.55;  // 0.10→0.65
      var fogG = 0.10 + dayT * 0.60;  // 0.10→0.70
      var fogB = 0.18 + dayT * 0.55;  // 0.18→0.73
      scene.fog.color.setRGB(fogR, fogG, fogB);
    }
  };

  // Initial sky: mid-afternoon
  A.updateSky(45, 180);
  // Also generate initial env map synchronously
  try {
    if (_sky) {
      _setEnvMap(_pmrem.fromScene(_sky));
      // §S276b: Don't set scene.environment — it overrides ground material.
      // Building materials get envMap via streaming.js _getMaterial().
      console.log('§ENV_MAP Sky-based atmospheric env map ready (per-material, not scene.environment)');
    } else {
      // Fallback: simple gradient env map (no Sky shader)
      var envScene2 = new THREE.Scene();
      var envGeo = new THREE.SphereGeometry(500, 32, 16);
      var posAttr = envGeo.attributes.position;
      var colors = new Float32Array(posAttr.count * 3);
      for (var vi = 0; vi < posAttr.count; vi++) {
        var ny = posAttr.getY(vi) / 500;
        var t2 = ny * 0.5 + 0.5;
        colors[vi * 3] = 0.7 - t2 * 0.3;
        colors[vi * 3 + 1] = 0.65 + t2 * 0.1;
        colors[vi * 3 + 2] = 0.55 + t2 * 0.35;
      }
      envGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      envScene2.add(new THREE.Mesh(envGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
      envScene2.add(new THREE.AmbientLight(0xffffff, 1));
      _setEnvMap(_pmrem.fromScene(envScene2, 0.04));
      envGeo.dispose();
      console.log('§ENV_MAP vertex-color gradient fallback applied');
    }
  } catch(e) {
    console.warn('§ENV_MAP_FAIL ' + e.message);
  }

  // §S277b: Cloud layer removed — blocky shadows detracted from sky beauty.
  // Dawn/dusk Preetham sky transitions are the real spectacle.
  A._cloudPlane = null;
  A._cloudTex = null;

  // ── §S277f: Lensflare — billboard sprite on sun position ──
  var _lensflare = null;
  try {
    // Generate lensflare texture on canvas — radial gradient disc
    var _lfCanvas = document.createElement('canvas');
    _lfCanvas.width = 128; _lfCanvas.height = 128;
    var _lfCtx = _lfCanvas.getContext('2d');
    var _lfGrad = _lfCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
    _lfGrad.addColorStop(0, 'rgba(255,250,230,1.0)');
    _lfGrad.addColorStop(0.15, 'rgba(255,220,150,0.8)');
    _lfGrad.addColorStop(0.4, 'rgba(255,180,80,0.3)');
    _lfGrad.addColorStop(1, 'rgba(255,150,50,0)');
    _lfCtx.fillStyle = _lfGrad;
    _lfCtx.fillRect(0, 0, 128, 128);
    var _lfTex = new THREE.CanvasTexture(_lfCanvas);
    // Main sun disc
    _lensflare = new THREE.Sprite(new THREE.SpriteMaterial({
      map: _lfTex, transparent: true, depthWrite: false, depthTest: false,
      blending: THREE.AdditiveBlending
    }));
    _lensflare.scale.set(800, 800, 1);
    _lensflare.visible = false;
    _lensflare.renderOrder = 999;
    scene.add(_lensflare);
    // Secondary halo — larger, softer
    var _haloCanvas = document.createElement('canvas');
    _haloCanvas.width = 64; _haloCanvas.height = 64;
    var _haloCtx = _haloCanvas.getContext('2d');
    var _haloGrad = _haloCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    _haloGrad.addColorStop(0, 'rgba(255,200,100,0.15)');
    _haloGrad.addColorStop(0.5, 'rgba(255,180,80,0.05)');
    _haloGrad.addColorStop(1, 'rgba(255,150,50,0)');
    _haloCtx.fillStyle = _haloGrad;
    _haloCtx.fillRect(0, 0, 64, 64);
    var _haloTex = new THREE.CanvasTexture(_haloCanvas);
    var _halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: _haloTex, transparent: true, depthWrite: false, depthTest: false,
      blending: THREE.AdditiveBlending
    }));
    _halo.scale.set(2000, 2000, 1);
    _halo.visible = false;
    _halo.renderOrder = 998;
    scene.add(_halo);
    _lensflare.userData._halo = _halo;
    console.log('§LENSFLARE loaded — disc + halo sprites');
  } catch(e) { console.warn('§LENSFLARE_FAIL ' + e.message); }
  A._lensflare = _lensflare;

  // Ground plane — positioned after DB load to sit below the lowest building
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(50000, 50000),
    // §GROUND_METALLIC_REVERT (2026-07-17, user: "We have to contain what we want only within S
    // and J" — a permanent base metallic material was the wrong shape for this ask; superseded by
    // the wetness-override mechanism (effects.js §GROUND_WETNESS_OVERRIDE), auto-applied when Alt+S
    // stages and tunable via Alt+J's dial. Reverted to the original earth-brown matte default.
    new THREE.MeshStandardMaterial({ color: 0x5C4033, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.15, side: THREE.DoubleSide })  // §S276b: earth brown, subtle sky reflection (0.15)
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.visible = false;
  scene.add(ground);
  A.ground = ground;

  // §S278 Phase 3: EffectComposer extracted to effects.js
  // setupEffects(A, renderer, scene, camera) — loads SSAO/Outline/Output on desktop, skips on mobile
  if (typeof setupEffects === 'function') await setupEffects(A, renderer, scene, camera);
  // §GI_POC (sandbox spike, feat/ssgi-composer-poc): N8AO via pmndrs/postprocessing, Alt+G gated
  if (typeof setupGIPoc === 'function') await setupGIPoc(A, renderer, scene, camera);

  // State
  A.db = null;
  A.libDb = null;
  A.buildingCentres = {};
  A.discCounts = {};
  A.meshCache = {};
  A._dlodBboxGeo = new THREE.BoxGeometry(1, 1, 1);  // §S261: shared bbox for DLOD slots (24 verts, 36 idx)
  A.streamedCount = 0;
  A.totalElements = 0;
  A.modelOffset = { x: 0, y: 0, z: 0 };
  A.activeBuilding = null;
  A.activeBuildingTotal = 0;
  A.buildingsRendered = new Set();
  A.status = document.getElementById('status');
  A.guidMap = {};
  A.pointerDownPos = { x: 0, y: 0 };

  // §S266: Recover from Chrome background-tab WebGL context kill (idle throttling)
  // Don't auto-reload — user loses Red Pill / Doc context. Just show a banner to tap.
  canvas.addEventListener('webglcontextlost', function(e) {
    e.preventDefault();
    // §MAXQ_CONTEXT_LOSS (2026-07-26, real user repro — Hospital, ~7min single-tab bake): a long
    // MaxQ capture keeps rendering "successfully" after context loss — WebGL calls become silent
    // no-ops rather than throwing, so every frame from this point on captures a blank/black canvas
    // with zero error. Expose the flag on A so cinema_maxq.js's per-frame loop can detect it and
    // stop+salvage, the same way it already handles a lost IndexedDB connection mid-bake.
    A._webglContextLost = true;
    console.log('§WEBGL_CONTEXT_LOST — tap banner to reload');
    var banner = document.createElement('div');
    banner.id = 'webgl-lost-banner';
    banner.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999;background:#cc0000;color:#fff;text-align:center;padding:14px;font-size:15px;font-weight:bold;cursor:pointer';
    banner.textContent = '3D view lost (Chrome idle throttle) — tap here to reload';
    banner.onclick = function() { location.reload(); };
    document.body.appendChild(banner);
  });
  canvas.addEventListener('webglcontextrestored', function() {
    A._webglContextLost = false;
    var banner = document.getElementById('webgl-lost-banner');
    if (banner) banner.remove();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.render(scene, camera);
    if (A.markDirty) A.markDirty();
    console.log('§WEBGL_CONTEXT_RESTORED');
  });

  // Raycaster
  A.raycaster = new THREE.Raycaster();
  A.mouse = new THREE.Vector2();

  // IFC (X=east, Y=north, Z=up) → Three.js (X=east, Y=up, Z=south)
  A.ifc2three = function(ix, iy, iz) {
    return { x: ix - A.modelOffset.x, y: iz - A.modelOffset.z, z: -(iy - A.modelOffset.y) };
  };
  // Exact inverse. Anything PERSISTED must be stored in IFC space, never three.js space:
  // A.modelOffset is established at load time, so a three.js coordinate written into a .db is only
  // meaningful to the session that wrote it. This is why staffage_instances stores ifc_* columns,
  // and §CINEMA_PATH_EDITOR's cinema_path table follows it.
  A.three2ifc = function(x, y, z) {
    return { ix: x + A.modelOffset.x, iy: -z + A.modelOffset.y, iz: y + A.modelOffset.z };
  };
  // Direction vectors carry NO offset — only the axis swap. Running a direction through the point
  // converters would add the model offset to it and silently rotate/scale it into nonsense.
  A.three2ifcDir = function(x, y, z) { return { ix: x, iy: -z, iz: y }; };
  A.ifc2threeDir = function(ix, iy, iz) { return { x: ix, y: iz, z: -iy }; };

  // IndexedDB cache
  A.CACHE_DB_NAME = 'bim_ootb_cache';
  A.CACHE_STORE = 'dbs';

  // LARGE_DB_BAKE.md §2 L2 — a CLI bake profile is disposable: nothing it renders is ever reopened
  // from cache, so writing a 400-900MB blob into IndexedDB during a bake buys nothing and cost a
  // real hang (§CACHE_WRITE_HANG) and a write-loop race (§8.6/§KRN_PERSIST) on LTU/Hospital.
  // window.__MAXQ_SILENT is set by cli_silent_bake.js via evaluateOnNewDocument BEFORE this page's
  // own scripts run (cli_silent_bake.js §CLI_BAKE_FLAG_OVERRIDE block), so it is already true here,
  // long before Time Machine ever activates — the one signal early enough to gate the DB fetch's
  // own cache write, not just later kernel_ops/gantt persistence.
  A._bakeOwned = !!window.__MAXQ_SILENT;

  // §S260b: Log storage quota at init — diagnoses private browsing / low-quota environments
  if (navigator.storage && navigator.storage.estimate) {
    navigator.storage.estimate().then(function(e) {
      var qMB = (e.quota / 1024 / 1024).toFixed(0);
      var uMB = (e.usage / 1024 / 1024).toFixed(0);
      console.log('[S203] §QUOTA available=' + qMB + 'MB used=' + uMB + 'MB');
      if (e.quota < 100 * 1024 * 1024) {
        console.warn('[S203] §QUOTA_LOW — possible private/incognito mode. IDB cache disabled.');
        A._cacheDisabled = true;
      }
      // §S271b: Log quota but do NOT auto-delete — usage includes all sites, not just ours.
      // Old code nuked our IDB at 95% total quota, killing imported IFCs unnecessarily.
      if (e.usage > 0 && e.usage >= e.quota * 0.95) {
        console.warn('[S203] §QUOTA_HIGH usage=' + uMB + '/' + qMB + 'MB — browser storage nearly full (other sites). Our cache preserved.');
      }
    }).catch(function() {});
  }

  // §PERSIST (W-DB-CACHE-KEY F2 — prompts/HISTORY_PERSIST_RECALL.md §VERIFY-FIRST ITEM 1): ask ONCE per
  // load for durable storage. Until this, persist() was only ever called from the PWA-install overlay
  // (_ensureBuildingCached), so a normal viewer session ran on best-effort storage — the browser is then
  // free to silently evict the whole origin's IndexedDB, and a 251MB building blob is the first thing it
  // drops. Nothing in the log said so; you just saw §CACHE_MISS_READ and a fresh 251MB download next time.
  // Cheap, idempotent (already-granted resolves true without a prompt), and never blocks the boot.
  if (navigator.storage && navigator.storage.persisted && navigator.storage.persist) {
    navigator.storage.persisted().then(function(already) {
      if (already) { console.log('[S203] §PERSIST already=true'); return; }
      return navigator.storage.persist().then(function(granted) {
        console.log('[S203] §PERSIST granted=' + granted + (granted ? '' : ' — cache is best-effort, browser may evict'));
      });
    }).catch(function() {});
  }

  // §IDB_VERSION_FALLBACK (2026-07-18): a browser profile whose bim_ootb_cache is ALREADY at a
  // version higher than 2 (another tab/build that bumped it further, dev/test residue — IndexedDB
  // versions only ever increase, never reopen at a LOWER version) makes the explicit
  // indexedDB.open(name, 2) below throw VersionError on EVERY call, forever, for that profile —
  // silently breaking ALL caching routed through this opener (buildings, schedules, ad_seed.db —
  // confirmed live: user report "reopening the 4D schedule panel still shows initial stage" +
  // repeated §CACHE_SKIP reason=IDB_unavailable for every DB, not just schedules). kernel_ops.js
  // already proved the fix for this exact class of drift in its own fallback opener (unversioned
  // open — whatever version is actually stored, never throws VersionError); this applies the same
  // fallback to the app's SINGLE opener so every caller (buildings, kernel_ops, schedule_author)
  // benefits without touching their own code.
  function _openCacheDbUnversioned(resolve) {
    try {
      var req2 = indexedDB.open(A.CACHE_DB_NAME);   // no version → whatever's actually stored
      req2.onupgradeneeded = function() {
        var db = req2.result;
        if (!db.objectStoreNames.contains(A.CACHE_STORE)) db.createObjectStore(A.CACHE_STORE);
        if (!db.objectStoreNames.contains('timestamps')) db.createObjectStore('timestamps');
        if (!db.objectStoreNames.contains('revalidation')) db.createObjectStore('revalidation');
      };
      req2.onsuccess = function() {
        console.log('[S203] §IDB_VERSION_FALLBACK_OK opened at stored version (unversioned)');
        resolve(req2.result);
      };
      req2.onerror = function() {
        console.warn('[S203] §IDB_OPEN_ERR (unversioned) err=' + (req2.error || 'unknown'));
        resolve(null);
      };
      req2.onblocked = function() { resolve(null); };
    } catch (e) { resolve(null); }
  }
  A.openCacheDB = function() {
    return new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open(A.CACHE_DB_NAME, 3);
        req.onupgradeneeded = function(e) {
          var db = req.result;
          if (!db.objectStoreNames.contains(A.CACHE_STORE)) db.createObjectStore(A.CACHE_STORE);
          // v2: timestamps store for LRU eviction
          if (!db.objectStoreNames.contains('timestamps')) db.createObjectStore('timestamps');
          // v3 (CPE_4D_PERF_MEM_STUDY.md §R6a): etag/content-length per cached key, so cachedFetch
          // can tell a stale cache entry from a fresh one instead of trusting it forever.
          if (!db.objectStoreNames.contains('revalidation')) db.createObjectStore('revalidation');
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = function() {
          if (req.error && req.error.name === 'VersionError') {
            console.warn('[S203] §IDB_VERSION_MISMATCH stored version > 3 — falling back to unversioned open');
            _openCacheDbUnversioned(resolve);
            return;
          }
          console.warn('[S203] §IDB_OPEN_ERR name=' + A.CACHE_DB_NAME + ' err=' + (req.error || 'unknown'));
          resolve(null);
        };
        req.onblocked = function() {
          console.warn('[S203] §IDB_BLOCKED — another tab has this DB open');
          resolve(null);
        };
      } catch(e) {
        console.warn('[S203] §IDB_EXCEPTION ' + e.name + ': ' + e.message);
        resolve(null);
      }
    });
  };

  // §S260b: LRU eviction — keep max 80 entries (~25 buildings × 3 files). Evict oldest on write.
  A._MAX_CACHE_ENTRIES = 80;
  // §CACHE_EVICT_LRU_FORCE (W-DB-CACHE-KEY F3): `forceN` drops the N oldest entries even when the
  // count is under the cap — the quota-abort path calls it that way. It used to .clear() the WHOLE
  // store instead, so one over-quota write threw away every other building that was fitting fine.
  // §SEAM-W2 F4 (SEAM_IDENTITY_AUDIT): eviction may ONLY remove re-downloadable / derived entries.
  // import:// blobs, edit snapshots, Time-Machine json, kanban/walk progress are the user's work — default-deny.
  // SEAM-W3A F4 tail: `edited` = { key:1 } from A._editedKeys — a key a saver marked as holding USER EDITS is never evictable.
  A._cacheEvictable = function(key, edited) {
    if (typeof key !== 'string' || !key) return false;
    if (edited && edited[key]) return false;
    if (key.indexOf('import://') === 0) return false;
    if (/::tip$/.test(key)) return false;
    return /^(https?:)?\/\//.test(key) || /^\.{0,2}\//.test(key) || /^(buildings|modeller)\//.test(key) ||
           /^(mrooms_|rw_|occlStruct:)/.test(key);
  };
  // revalidation records carry {etag, contentLength[, edited:<ts>]}; this reads ONLY the edited marks.
  A._editedKeys = async function(cacheDb) {
    var out = {};
    try {
      if (!cacheDb || !cacheDb.objectStoreNames.contains('revalidation')) return out;
      var st = cacheDb.transaction('revalidation', 'readonly').objectStore('revalidation');
      var ks = await new Promise(function(r) { try { var q = st.getAllKeys(); q.onsuccess = function() { r(q.result || []); }; q.onerror = function() { r([]); }; } catch (e) { r([]); } });
      for (var i = 0; i < ks.length; i++) {
        var rec = await new Promise(function(r) { try { var q = st.get(ks[i]); q.onsuccess = function() { r(q.result); }; q.onerror = function() { r(null); }; } catch (e) { r(null); } });
        if (rec && rec.edited) out[ks[i]] = 1;
      }
    } catch (e) {}
    return out;
  };
  // The ONE writer of the mark (savers: erp/kernel_ops.js _idbPersist, schedule_author.js persistDb, nf_tree_lens). Merges — etag/contentLength untouched.
  A.markEdited = async function(key) {
    try {
      if (!key) return false;
      var cacheDb = await A.openCacheDB();
      if (!cacheDb || !cacheDb.objectStoreNames.contains('revalidation')) return false;   // fail soft: behaviour as before
      var rec = await new Promise(function(r) { try { var q = cacheDb.transaction('revalidation', 'readonly').objectStore('revalidation').get(key); q.onsuccess = function() { r(q.result); }; q.onerror = function() { r(null); }; } catch (e) { r(null); } });
      var next = Object.assign({}, (rec && typeof rec === 'object') ? rec : {}, { edited: Date.now() });
      return await new Promise(function(r) {
        try { var tx = cacheDb.transaction('revalidation', 'readwrite'); tx.objectStore('revalidation').put(next, key);
              tx.oncomplete = function() { console.log('[S203] §CACHE_MARK_EDITED key=' + key); r(true); }; tx.onerror = tx.onabort = function() { r(false); };
        } catch (e) { r(false); }
      });
    } catch (e) { return false; }
  };
  A._evictOldest = async function(cacheDb, forceN) {
    try {
      var getKeys = function(name) { return new Promise(function(r) {
        try { var rq = cacheDb.transaction(name, 'readonly').objectStore(name).getAllKeys();
              rq.onsuccess = function() { r(rq.result || []); }; rq.onerror = function() { r([]); };
        } catch (e) { r([]); } }); };
      var tsKeys = await getKeys('timestamps');
      var dbKeys = await getKeys(A.CACHE_STORE);   // §SEAM-W2: dbs-only entries are part of the inventory too
      var seen = {}, allKeys = [];
      tsKeys.concat(dbKeys).forEach(function(k) { if (!seen[k]) { seen[k] = 1; allKeys.push(k); } });
      // Open building is never evicted (canonical key + raw url).
      var openKeys = {};
      if (A.DB_URL) {
        openKeys[A.DB_URL] = 1;
        try { if (window.DbResolve && window.DbResolve.cacheKey) openKeys[window.DbResolve.cacheKey(A.DB_URL, A.PROD_BASE)] = 1; } catch (e0) {}
      }
      var edited = await A._editedKeys(cacheDb);
      var eligible = [], skipped = [];
      allKeys.forEach(function(k) {
        if (openKeys[k]) { skipped.push('§CACHE_EVICT_SKIP_OPEN key=' + k); return; }
        if (edited[k]) { skipped.push('§CACHE_EVICT_SKIP_EDITED key=' + k); return; }
        if (!A._cacheEvictable(k)) { skipped.push('§CACHE_EVICT_SKIP_USERDATA key=' + k); return; }
        eligible.push(k);
      });
      if (!forceN && eligible.length < A._MAX_CACHE_ENTRIES) return 0;
      if (forceN && !eligible.length) return 0;
      skipped.forEach(function(l) { console.log('[S203] ' + l); });   // only when an eviction is actually being weighed
      var tsSet = {}; tsKeys.forEach(function(k) { tsSet[k] = 1; });
      var entries = [];
      var store2 = cacheDb.transaction('timestamps', 'readonly').objectStore('timestamps');
      for (var i = 0; i < eligible.length; i++) {
        var ts = 0;
        if (tsSet[eligible[i]]) ts = await new Promise(function(r) {
          var req = store2.get(eligible[i]); req.onsuccess = function() { r(req.result || 0); }; req.onerror = function() { r(0); };
        });
        entries.push({ key: eligible[i], ts: ts });
      }
      entries.sort(function(a, b) { return a.ts - b.ts; });
      // Remove oldest until we're under limit (or the forced count, for the quota-abort retry).
      var toRemove = forceN ? entries.slice(0, Math.min(forceN, entries.length))
                            : entries.slice(0, entries.length - A._MAX_CACHE_ENTRIES + 1);
      if (toRemove.length > 0) {
        // §R6a: drop the revalidation comparator alongside the evicted blob, or it's an orphaned
        // record forever (harmless to correctness — a stale-keyed comparator is just never read
        // again — but still cleanup debt). Same store-existence guard as the write path.
        var _hasRevalStore2 = cacheDb.objectStoreNames.contains('revalidation');
        await new Promise(function(done) {
          var stores2 = _hasRevalStore2 ? [A.CACHE_STORE, 'timestamps', 'revalidation'] : [A.CACHE_STORE, 'timestamps'];
          var tx3 = cacheDb.transaction(stores2, 'readwrite');
          for (var j = 0; j < toRemove.length; j++) {
            tx3.objectStore(A.CACHE_STORE).delete(toRemove[j].key);
            tx3.objectStore('timestamps').delete(toRemove[j].key);
            if (_hasRevalStore2) tx3.objectStore('revalidation').delete(toRemove[j].key);
          }
          tx3.oncomplete = done; tx3.onerror = done; tx3.onabort = done;
        });
        toRemove.forEach(function(e) {
          console.log('[S203] §CACHE_EVICT_LRU key=' + e.key + ' reason=' + (forceN ? 'forced' : 'cap') + (e.ts ? '' : ' no_timestamp=yes'));
        });
        console.log('[S203] §CACHE_EVICT_LRU removed=' + toRemove.length + ' forced=' + (forceN ? 'yes' : 'no') +
          ' keys=' + toRemove.map(function(e){return String(e.key).split('/').pop();}).join(','));
      }
      return toRemove.length;
    } catch(e) { /* eviction is best-effort */ return 0; }
  };

  // §S260b: Check if URL is in cache (returns buffer or null, no network)
  // §CACHE_KEY (W-DB-CACHE-KEY): must use the SAME canonical key as cachedFetch, and must fall back to
  // the legacy raw-url key for profiles cached before the fix. Missing this here re-opened the exact
  // §OFFLINE-GATEWAY-LEAK that streaming.js:2051 warns about: streaming's diagnostic size check calls
  // _checkCache(A.DB_URL) and, on a miss, fires a HEAD at the network for a building already in IDB —
  // visible in the field as `§DB_SIZE_CHECK size=0MB src=network` on a cached building.
  A._checkCache = async function(url) {
    try {
      const cacheDb = await A.openCacheDB();
      if (!cacheDb) return null;
      const key = (window.DbResolve && window.DbResolve.cacheKey) ? window.DbResolve.cacheKey(url, A.PROD_BASE) : url;
      const get = function(k) {
        return new Promise((resolve) => {
          const tx = cacheDb.transaction(A.CACHE_STORE, 'readonly');
          const req = tx.objectStore(A.CACHE_STORE).get(k);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        });
      };
      const cached = await get(key);
      if (cached) { (A._cachedOk || (A._cachedOk = {}))[url] = true; return cached; }   // §GEO_DB: re-open can be local
      var legacy = (key !== url) ? await get(url) : null;   // legacy raw-url entry, pre-fix profiles
      if (legacy) (A._cachedOk || (A._cachedOk = {}))[url] = true;
      return legacy;
    } catch(e) { return null; }
  };

  // ── Save Building → native Save As… (FSA), fallback download. Writes one self-contained .db. ──
  // Monolith (A.libDb === A.db): A.db already holds meta+geometry → export directly.
  // Split (A.db=meta, A.libDb=geometry): fold the geometry tables into a meta clone so the saved
  // single file re-opens WITH geometry (no-cubes gate — never save a geometry-less stub).
  // §STAFFAGE_PERSIST (2026-07-18, user: "only when save that last scene is stored in DB. If not,
  // discarded"): staffage (effects.js) lives only in the THREE.js scene graph — write it into
  // whichever sql.js DB is about to be exported so a reopen can rehydrate the exact placed set.
  // Decoupled via A._getStaffageInstances so this module doesn't need to know effects.js internals.
  function _writeStaffageTable(db) {
    var rows = (A._getStaffageInstances && A._getStaffageInstances()) || [];
    if (!rows.length) return;
    try {
      db.run("DROP TABLE IF EXISTS staffage_instances");
      db.run("CREATE TABLE staffage_instances (kind TEXT, file TEXT, ifc_x REAL, ifc_y REAL, ifc_z REAL, rot_y REAL)");
      var stmt = db.prepare("INSERT INTO staffage_instances VALUES (?,?,?,?,?,?)");
      rows.forEach(function(r) { stmt.run(r); });
      stmt.free();
      console.log('§STAFFAGE_SAVE rows=' + rows.length);
    } catch (e) { console.warn('§STAFFAGE_SAVE_FAIL ' + e.message); }
  }
  // §CINEMA_PATH_EDITOR (prompts/CINEMA_PATH_EDITOR.md, guardrail 5 + §CINEMA_PATH_EDITOR_MODEL):
  // an edited cinema path is AUTHORED data, so under the prime rule it must be STORED, never
  // re-guessed. Mirrors staffage_instances exactly — same explicit-action model: "Save this path"
  // stages the edit into memory, the user's normal Ctrl+S is what writes it to the file. Adjusting
  // and proceeding stays ephemeral, so a user experimenting with waypoints can walk away without
  // having changed the building.
  // Positions only, plus the beat seconds — camera ANGLE is never stored because it is never
  // authored (it is LOS to the next waypoint, re-derived on load).
  // §CPE_BANDS rule 6 — store BANDS, not the six loose waypoints they expand to. Rigidity then
  // survives a save/reload STRUCTURALLY: six free points would just be six points, with nothing
  // stopping them drifting apart or bending on the next session. One row per band: anchor, unit
  // direction, length. Both in IFC space, for the same reason staffage_instances is — A.modelOffset
  // is established at load time, so three.js coordinates are only meaningful to the session that
  // wrote them.
  function _writeCinemaPathTable(db) {
    var ov = (A._getCinemaPathEdit && A._getCinemaPathEdit()) || null;
    // §CPE_PATH_NOT_PORTABLE fix, part 2 (prompts/CINEMA_PATH_EDITOR.md): this guard used to `return`
    // silently — the only route that makes an authored path portable, dropping it with no trace. A
    // save that drops the path must be visible, not silent.
    if (!ov) { console.log('§CINEMA_PATH_WRITE skipped reason=no-staged-path'); return; }
    if (!ov.bands || ov.bands.length < 2) {
      console.log('§CINEMA_PATH_WRITE skipped reason=bands=' + (ov.bands ? ov.bands.length : 0) + '<2');
      return;
    }
    try {
      db.run("DROP TABLE IF EXISTS cinema_path");
      // §CPE_STICK_HOLD: hold_sec is APPENDED as the last column, never inserted among the existing
      // ones — a table written by an older build has 13 columns and the reader selects by NAME with
      // a fallback, so both directions of the version skew stay readable (§CPE_PATH_NOT_PORTABLE
      // only just made these files portable at all; do not break that in the next release).
      // ══ §CPE_FLAGS_PORTABLE (2026-09-04, user: "the HHS silent i have set a stored path which are
      // all those [buildup/label/reveal ON]" — but the CLI bake of that very .db resolved
      // `§CLI_BAKE_RESOLVED source=db:cinema_path bands=4 total=61.0s buildup=0 roomTitle=0 reveal=0`).
      // MEASURED CAUSE, not guessed: the table above stored the path's GEOMETRY and its BEAT SECONDS
      // and nothing else. The four film flags live on the same `_buildOverride()` object the bands
      // come from, and the IndexedDB working store keeps them — but the PORTABLE table dropped them,
      // so a path that travels with the .db arrived with every feature off. The file was not wrong
      // about the path; it never carried the answer at all.
      // Appended as columns, never inserted among the existing ones — the same version-skew rule
      // §CPE_STICK_HOLD's hold_sec already follows, and the reader (effects.js _cpeLoadFromDb)
      // probes PRAGMA table_info and falls back, so an older .db still opens and a .db written here
      // still opens in an older build.
      // ══ §CPE_FLAGS_PORTABLE_2 (2026-09-14, user: "it seems that the latest features are not
      // included in the path saving") — §CPE_FLAGS_PORTABLE persisted FOUR of the override's film
      // flags. `_buildOverride()` carries SIX: clash (§CLASH_FILM_P1), measure (§FLYTHRU_DATUM) and
      // storeyReveal (§STOREY_HIGHLIGHT_REVEAL) were added to the panel afterwards and were left out
      // of the portable table, so a saved path travelled with those three silently off and a CLI bake
      // of that .db had to be told each one on the command line. Same failure §CPE_FLAGS_PORTABLE
      // already fixed once, one panel revision later.
      // Appended after day_counter, never inserted among the existing columns — the version-skew rule
      // §CPE_STICK_HOLD and §CPE_FLAGS_PORTABLE both follow, and the reader probes PRAGMA table_info
      // per optional column, so an older .db still opens here and a .db written here still opens in
      // an older build.
      db.run("CREATE TABLE cinema_path (seq INTEGER, ifc_x REAL, ifc_y REAL, ifc_z REAL, " +
             "dir_x REAL, dir_y REAL, dir_z REAL, len REAL, " +
             "total_sec REAL, dive_sec REAL, spin_sec REAL, out_sec REAL, rise_sec REAL, " +
             "hold_sec REAL, buildup INTEGER, room_title INTEGER, reveal INTEGER, day_counter TEXT, " +
             "clash INTEGER, measure INTEGER, storey_reveal INTEGER, " +
             // §CPE_CHECKBOX_SAVE (2026-10-06, user: "it does not save new boxes") — the rest of the panel,
             // appended after storey_reveal under the same version-skew rule. The table is rebuilt on every
             // save, so an older .db upgrades to this shape the first time it is saved from this build.
             "load_path INTEGER, visual_panel INTEGER, audio_panel INTEGER, escape_route INTEGER, " +
             "sun_compass INTEGER, sun_date TEXT, bake_res TEXT, film_bounce INTEGER)");
      var stmt = DictSave.prepare(db, 'insert', 'cinema_path', ['seq', 'ifc_x', 'ifc_y', 'ifc_z', 'dir_x', 'dir_y', 'dir_z', 'len',
        'total_sec', 'dive_sec', 'spin_sec', 'out_sec', 'rise_sec', 'hold_sec', 'buildup', 'room_title', 'reveal', 'day_counter',
        'clash', 'measure', 'storey_reveal', 'load_path', 'visual_panel', 'audio_panel', 'escape_route', 'sun_compass', 'sun_date', 'bake_res', 'film_bounce']);
      ov.bands.forEach(function(b, i) {
        var p = A.three2ifc(b.c.x, b.c.y, b.c.z);
        var d = A.three2ifcDir(b.d.x, b.d.y, b.d.z);
        stmt.run([i, p.ix, p.iy, p.iz, d.ix, d.iy, d.iz, b.len,
                  ov._total, ov.diveSec, ov.spinSec, ov.outSec, ov.riseSec,
                  +(b.hold || 0),
                  // §CPE_FLAGS_PORTABLE — the film flags, per row (constant across rows, exactly
                  // like total_sec/dive_sec above; the reader takes them from row 0).
                  ov.buildup ? 1 : 0, ov.roomTitle ? 1 : 0, ov.reveal ? 1 : 0,
                  ov.dayCounter == null ? null : String(ov.dayCounter),
                  // §CPE_FLAGS_PORTABLE_2 — the other three the panel tracks.
                  ov.clash ? 1 : 0, ov.measure ? 1 : 0, ov.storeyReveal ? 1 : 0,
                  // §CPE_CHECKBOX_SAVE — the remaining boxes + sun date + bake size + bounce (default ON).
                  ov.loadPath ? 1 : 0, ov.visualPanel ? 1 : 0, ov.audioPanel ? 1 : 0, ov.escapeRoute ? 1 : 0,
                  ov.sunCompass ? 1 : 0, ov.sunDate ? String(ov.sunDate) : '', ov.bakeRes ? String(ov.bakeRes) : '',
                  ov.filmBounce === false ? 0 : 1]);
      });
      stmt.free();
      // §CPE_FLAGS_PORTABLE — the flags are now part of what a save CLAIMS to have written, so a
      // path that goes out with every feature off says so here rather than being discovered a bake
      // later. `dayCounter` absent means the reader's own default, not "off".
      console.log('§CINEMA_PATH_SAVE bands=' + ov.bands.length + ' total=' + ov._total.toFixed(1) + 's' +
        ' buildup=' + (ov.buildup ? 1 : 0) + ' roomTitle=' + (ov.roomTitle ? 1 : 0) +
        ' reveal=' + (ov.reveal ? 1 : 0) + ' dayCounter=' + (ov.dayCounter || 'default') +
        ' clash=' + (ov.clash ? 1 : 0) + ' measure=' + (ov.measure ? 1 : 0) +
        ' storeyReveal=' + (ov.storeyReveal ? 1 : 0) +
        ' loadPath=' + (ov.loadPath ? 1 : 0) + ' visualPanel=' + (ov.visualPanel ? 1 : 0) + ' audioPanel=' + (ov.audioPanel ? 1 : 0) +
        ' escapeRoute=' + (ov.escapeRoute ? 1 : 0) + ' sunCompass=' + (ov.sunCompass ? 1 : 0) +
        ' sunDate=' + (ov.sunDate || '-') + ' bakeRes=' + (ov.bakeRes || '-') + ' filmBounce=' + (ov.filmBounce === false ? 0 : 1) +
        ' (§CPE_CHECKBOX_SAVE cols=28; §CPE_FLAGS_PORTABLE — these travel with the .db now)');
    } catch (e) { console.warn('§CINEMA_PATH_SAVE_FAIL ' + e.message); }
  }
  // prompts/Viewer/SAVE_DB_SCENE_STATE.md §1-4 — camera/display/nav/panel/Find-selection/Time-Machine
  // state, one row per building, same choke point as staffage_instances/cinema_path above so a single
  // Ctrl+S carries all three together. Camera stored in IFC space (A.three2ifc) for the same reason
  // cinema_path is: A.modelOffset is only meaningful to the session that wrote it, not a reopen on a
  // different machine. Every field below reads a real, already-public flag — none invented for this.
  function _writeSceneStateTable(db) {
    if (!A.camera || !A.controls) return;
    try {
      var p = A.three2ifc(A.camera.position.x, A.camera.position.y, A.camera.position.z);
      var t = A.three2ifc(A.controls.target.x, A.controls.target.y, A.controls.target.z);
      var fp = (window._getFocusedPanel && window._getFocusedPanel()) || null;
      var findGuids = (A.activeGuidFilter && A.activeGuidFilter.size) ? Array.from(A.activeGuidFilter).join(',') : '';
      db.run("DROP TABLE IF EXISTS scene_state");
      db.run("CREATE TABLE scene_state (cam_ifc_x REAL, cam_ifc_y REAL, cam_ifc_z REAL, " +
             "tgt_ifc_x REAL, tgt_ifc_y REAL, tgt_ifc_z REAL, xray_on INTEGER, dlod_on INTEGER, " +
             "walk_mode INTEGER, focused_panel TEXT, find_guids TEXT, tm_on INTEGER)");
      var stmt = DictSave.prepare(db, 'insert', 'scene_state', ['cam_ifc_x', 'cam_ifc_y', 'cam_ifc_z', 'tgt_ifc_x', 'tgt_ifc_y', 'tgt_ifc_z',
        'xray_on', 'dlod_on', 'walk_mode', 'focused_panel', 'find_guids', 'tm_on']);
      stmt.run([p.ix, p.iy, p.iz, t.ix, t.iy, t.iz, A.xrayOn ? 1 : 0, A._dlodEnabled ? 1 : 0,
                A.walkModeActive ? 1 : 0, fp ? fp.id : null, findGuids, A._tmOn ? 1 : 0]);
      stmt.free();
      console.log('§SCENE_STATE_SAVE cam=' + p.ix.toFixed(1) + ',' + p.iy.toFixed(1) + ',' + p.iz.toFixed(1) +
        ' xray=' + (A.xrayOn ? 1 : 0) + ' dlod=' + (A._dlodEnabled ? 1 : 0) + ' walk=' + (A.walkModeActive ? 1 : 0) +
        ' panel=' + (fp ? fp.id : 'none') + ' findGuids=' + (findGuids ? findGuids.split(',').length : 0) +
        ' tm=' + (A._tmOn ? 1 : 0));
    } catch (e) { console.warn('§SCENE_STATE_SAVE_FAIL ' + e.message); }
  }
  // ⚠ §SAVE_CARRIES_BUT_NEVER_BUILDS_THE_RASTER (noted 2026-09-20 at red1's instruction, while
  // speccing bim-compiler prompts/ESCAPE_ROUTE_REVEAL.md §12) — READ THIS BEFORE ASSUMING A SAVED
  // DB CAN PATHFIND.
  // This function writes three tables of its own (staffage, cinema_path, scene_state) and exports
  // everything else VERBATIM out of A.db. `storey_walkable_raster` is therefore CARRIED when the
  // source already had it — which is exactly why the _silent DBs have one (Hospital_silent 7 rows,
  // HHS_Office_Federated_silent 4): their source did, via the buildings/patches/<db>.sql self-heal
  // that A._applyPendingPatch runs at load. It is NEVER BUILT here. Save a building whose source
  // has no raster and the saved copy has none either, permanently.
  // WHAT BREAKS WITHOUT IT: room_graph.js's §G3-REVISED chord-legality degrades to room rects, and
  // EXIT DETECTION needs the raster outright — so escapeRoute() returns null for every room, and
  // with it the whole escape-route beat plus §12's common_path_of_egress_travel and exit_remoteness
  // rules go inert. Silently: they report zero findings, which reads like a clean building.
  // COVERAGE, MEASURED 2026-09-20 (in-db OR via its patch): Hospital_meta/_extracted, Terminal_meta,
  // HHS_Office_Federated_extracted and JKR_extracted are covered. NOT covered, and they have real
  // rooms: Clinic (118 spaces), LTU_AHouse_extracted (369), Terminal_extracted (53), Duplex.
  // THE FIX IS A PATCH, NOT CODE HERE. scripts/build_storey_walkable_raster.js already emits exactly
  // the CREATE TABLE IF NOT EXISTS + INSERT OR REPLACE fragment those patch files carry, and
  // Hospital_extracted.db.sql is 1.4 MB of precisely that. Generating it at SAVE time was considered
  // and rejected: it needs component_geometries (the mesh), and it was MEASURED at 1.0-1.4 s for
  // Terminal/JKR/Clinic but 166.8 s for LTU_AHouse_extracted — a three-minute stall inside Ctrl+S.
  // Offline patch generation costs the user nothing and makes the raster a property of the building
  // rather than of whoever last saved it.
  // §LIGHT_FIELD_DB (light_zones.js SPEC S1/S5, red1 2026-09-29 "put it as part of the one time DB save"): the Alt+S light-zone
  // field (zone grid + sky field + ground field + the Z26 glass table), gzip-packed by LightZones.dbPack (awaited in saveModelDb,
  // the export here is synchronous) — the same choke point and the same viewer-authored-derived-data pattern as the three tables
  // above. No field in memory => skipped and logged, never built here (Hospital: 16 s shell + 67 s glass). A row carried in from
  // the source file is kept only while its key (light_zones.js code hash) is current, else dropped: a stale row is never re-shipped.
  function _writeLightFieldTable(db) {
    var LZ = window.LightZones, rec = (LZ && LZ.dbRecord) ? LZ.dbRecord(true) : null, cur = (LZ && LZ.cacheKey) ? LZ.cacheKey() : null;
    try {
      // MOBILE_PERF WO-6: light_zones.js is not loaded on a phone, so `cur` is unknown: the table is carried as the source file has it (never judged stale, never dropped) — what a phone with the file does for a current row
      if (!LZ && window._caps && window._caps.phone) { console.log('§LIGHT_FIELD_DB save kept (phone: light_zones.js is not loaded, the table is carried unchanged)'); return; }
      if (!rec) {
        var row = null; try { var r0 = db.exec("SELECT key, bytes FROM light_field_cache LIMIT 1"); row = r0 && r0[0] && r0[0].values[0]; } catch (eR) {}
        if (row && row[0] === cur) { console.log('§LIGHT_FIELD_DB save kept existing row key=' + row[0] + ' bytes=' + row[1] + ' (nothing newer in memory)'); return; }
        if (row) { db.run("DROP TABLE IF EXISTS light_field_cache"); console.log('§LIGHT_FIELD_DB save dropped stale row key=' + row[0] + ' now=' + cur); return; }
        console.log('§LIGHT_FIELD_DB save skipped reason=no-field-in-memory (press Alt+S once before saving; the save never builds it)'); return;
      }
      db.run("DROP TABLE IF EXISTS light_field_cache");
      db.run("CREATE TABLE light_field_cache (key TEXT, bld TEXT, fp TEXT, bytes INTEGER, raw_bytes INTEGER, blob BLOB, created TEXT)");
      var stmt = DictSave.prepare(db, 'insert', 'light_field_cache', ['key', 'bld', 'fp', 'bytes', 'raw_bytes', 'blob', 'created']);
      stmt.run([rec.key, rec.bld, rec.fp, rec.bytes, rec.rawBytes, rec.blob, rec.created]); stmt.free();
      console.log('§LIGHT_FIELD_DB save key=' + rec.key + ' bld=' + rec.bld + ' bytes=' + rec.bytes + ' raw=' + rec.rawBytes + ' src=' + rec.src + ' packMs=' + rec.packMs + ' gzipMs=' + rec.gzipMs + ' created=' + rec.created);
    } catch (e) { console.warn('§LIGHT_FIELD_DB_SAVE_FAIL ' + e.message); }
  }
  // §MESH_SLIM save: a civil model drops its stored normals (derived on load, fleet format) and compacts, so the
  // saved file — and every reload/IDB copy of it — is light. Fleet / building DBs: isCivilModel() false → untouched.
  function _meshSlim(db) {
    if (!(A.isCivilModel && A.isCivilModel())) return;
    try {
      var r = db.exec("SELECT COUNT(*), COALESCE(SUM(LENGTH(normals)),0) FROM component_geometries WHERE normals IS NOT NULL");
      var n = r.length ? r[0].values[0][0] : 0, b = r.length ? r[0].values[0][1] : 0;
      if (!n) { console.log('§MESH_SLIM_SAVE normals=0 (already slim)'); }
      var t0 = performance.now();
      if (n) db.run('UPDATE component_geometries SET normals = NULL WHERE normals IS NOT NULL');
      // §VERT_WELD (M4-A, CIVIL_HIGHWAY_JELAPANG.md §MEM_GROWTH): merge duplicate corners at data level, look-neutral. Needs normals gone
      // (stored normals would no longer match the welded vertex list), so it runs only after the drop above.
      if (window.VertexWeld) { var W = window.VertexWeld.weldDb(db);
        console.log('§VERT_WELD_SAVE rows=' + W.rows + ' changed=' + W.changed + ' vertsBefore=' + W.vertsBefore + ' vertsAfter=' + W.vertsAfter + ' ms=' + W.ms + (W.changed ? '' : ' INCONCLUSIVE(nothing welded)')); }
      else console.warn('§VERT_WELD_SAVE skipped: vertex_weld.js not loaded');
      db.run('VACUUM');
      console.log('§MESH_SLIM_SAVE normalsDropped=' + n + ' bytes=' + b + ' ms=' + (performance.now() - t0).toFixed(0));
    } catch (e) { console.warn('§MESH_SLIM_SAVE_ERR ' + e.message); }
  }
  A._exportBuildingDb = function() {
    if (!A.db) return null;
    if (!A.libDb || A.libDb === A.db) {
      console.log('§SAVE_EXPORT monolith (A.db holds geometry)');
      _meshSlim(A.db);
      _writeStaffageTable(A.db);
      _writeCinemaPathTable(A.db);
      _writeSceneStateTable(A.db);
      _writeLightFieldTable(A.db);
      return A.db.export();
    }
    // Split → build a monolith: clone meta, copy every geometry table not already present.
    var Database = A.db.constructor;
    var mono = new Database(A.db.export());
    var have = {};
    var mres = mono.exec("SELECT name FROM sqlite_master WHERE type='table'");
    if (mres[0]) mres[0].values.forEach(function(r){ have[r[0]] = 1; });
    var copied = 0, rows = 0;
    var gres = A.libDb.exec("SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
    if (gres[0]) gres[0].values.forEach(function(r){
      var tname = r[0], tsql = r[1];
      if (have[tname]) return;            // meta already owns it — don't clobber
      mono.run(tsql);
      var data = A.libDb.exec("SELECT * FROM " + tname);
      if (data[0] && data[0].values.length) {
        var cols = data[0].columns, ph = cols.map(function(){ return '?'; }).join(',');
        var stmt = mono.prepare("INSERT INTO " + tname + " VALUES (" + ph + ")");
        data[0].values.forEach(function(v){ stmt.run(v); rows++; });
        stmt.free();
      }
      copied++;
    });
    console.log('§SAVE_FOLD split→monolith geoTablesCopied=' + copied + ' rows=' + rows);
    _meshSlim(mono);
    _writeStaffageTable(mono);
    _writeCinemaPathTable(mono);
    _writeSceneStateTable(mono);
    _writeLightFieldTable(mono);
    var bytes = mono.export();
    mono.close();
    return bytes;
  };

  A.saveModelDb = async function() {
    if (!A.db) { if (A.status) A.status.textContent = 'Open a building first'; console.log('§SAVE_SKIP no A.db'); return; }
    var name = (A.activeBuilding || 'building').replace(/\.(ifc|db)$/i, '') + '.db';
    var bytes;
    // §SAVE_PICKER_FIRST (user 2026-10-09: "it should let me choose where to save to. It seems to auto save now"): showSaveFilePicker needs a LIVE user gesture
    //   (~5 s of transient activation after the click). The export below takes seconds (light-field pack, civil weld + VACUUM ~13 s on Civil Works), so a picker
    //   opened AFTER it threw SecurityError and the catch fell through to the silent <a download> = straight into Downloads. Open the picker FIRST, export after.
    var handle = null;
    if (window.showSaveFilePicker) {
      try {
        handle = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: 'Building database', accept: { 'application/x-sqlite3': ['.db'] } }] });
        console.log('§SAVE_PICKER first name=' + handle.name + ' userActive=' + (navigator.userActivation ? navigator.userActivation.isActive : 'n/a'));
      } catch (e) {
        if (e.name === 'AbortError') { console.log('§SAVE_CANCEL user'); return; }
        console.warn('§SAVE_PICKER_FAIL ' + e.name + ': ' + e.message + ' -> download fallback');
      }
    }
    var _saveT0 = performance.now();   // W-RVT-MERGE-SAVEDB-REOPEN: the film shows the seconds this line records
    // §RVT-FILM-V2 F3 (owner 2026-12-20: "can give progress bar during Save"): the ONE bar of the .rvt reads (rvt_saved_params.js bar), four real steps,
    // each painted BEFORE its blocking work (the export is synchronous: a bar set and not yielded to would never be seen). No percentage is invented: step k of 4.
    var _bar = function() {}, _barN = 0;
    try { if (!window.RvtSavedParams) { await A._loadRvtOpen(); if (A._rvtSavedParamsLib) await A._rvtSavedParamsLib(); }   // the bar lives in rvt_saved_params.js; its ONE load site stays rvt_open.js
      if (!window.RvtSavedParams) throw new Error('rvt_saved_params.js not loaded');
      _bar = function(t, k) { _barN++; window.RvtSavedParams.bar(t === null ? null : 'Saving ' + (handle ? handle.name : name) + ': ' + t + ' · step ' + k + ' of 4', t === null ? false : k / 4);
        return new Promise(function(r) { var d = 0, f = function() { if (!d) { d = 1; r(); } }; requestAnimationFrame(function() { setTimeout(f, 30); }); setTimeout(f, 300); }); };   // a paint when the tab can paint; NEVER wait on one (a hidden tab gets no animation frame: the save must not hang on its bar)
    } catch (eBar) { console.warn('§SAVE_BAR unavailable ' + (eBar && eBar.message || eBar)); }
    await _bar('packing the light', 1);
    // §LIGHT_FIELD_DB S5: pack + gzip the light field first (async, ~1-2 s on Hospital); _exportBuildingDb writes it synchronously
    if (window.LightZones && window.LightZones.dbPack) { try { await window.LightZones.dbPack(A); } catch (eLF) { console.warn('§LIGHT_FIELD_DB pack failed: ' + eLF.message); } }
    if (A.ensureLibDb) await A.ensureLibDb('save');   // §GEO_DB: the save folds the geometry tables in
    await _bar('gathering the model (the long step)', 2);
    try { bytes = A._exportBuildingDb(); }
    catch (e) { _bar(null); if (A.status) A.status.textContent = 'Save failed: ' + e.message; console.log('§SAVE_ERR ' + e.message); return; }
    if (!bytes) { _bar(null); console.log('§SAVE_SKIP export null'); return; }
    await _bar('writing ' + Math.round(bytes.byteLength / 1048576) + ' MB to the file', 3);
    var blob = new Blob([bytes], { type: 'application/x-sqlite3' });
    // Native Save As… (Chromium FSA) — the traditional desktop dialog. Fallback = download.
    if (handle) {
      try {
        var w = await handle.createWritable(); await w.write(blob); await w.close();
        await _bar('done', 4); setTimeout(function() { _bar(null); }, 1500); console.log('§SAVE_BAR steps=' + _barN);   // the last step stays readable for a moment
        if (A.status) A.status.textContent = 'Saved ' + handle.name;
        console.log('§SAVE_DONE mode=fsa name=' + handle.name + ' bytes=' + bytes.byteLength + ' ms=' + Math.round(performance.now() - _saveT0));
        return;
      } catch (e) { console.warn('§SAVE_WRITE_FAIL ' + e.name + ': ' + e.message + ' -> download fallback'); }
    }
    await _bar('done', 4); setTimeout(function() { _bar(null); }, 1500); console.log('§SAVE_BAR steps=' + _barN);   // the last step stays readable for a moment
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function(){ document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
    if (A.status) A.status.textContent = 'Saved ' + name + ' (download)';
    console.log('§SAVE_DONE mode=download name=' + name + ' bytes=' + bytes.byteLength + ' ms=' + Math.round(performance.now() - _saveT0));
  };

  // ── §SCENE_MERGE — the merge-or-replace prompt ────────────────────────────────────────────────
  // Implementing prompts/LANDING_MULTIMERGE_SAVEOPEN_RESURRECT.md §SM-3 / §SM-7 — Witness: W-SCENE-MERGE
  // PORT of archive/gallery.html:1045 showMergeModal(): same two-button shape, same copy, Enter=merge,
  // Esc=new. Two forced deltas, both because viewer.html has none of gallery's modal elements:
  //   (a) the DOM is built once here and reused, and
  //   (b) gallery's ">1 target → <select>" branch is DROPPED — a Viewer scene has exactly one active
  //       building, so there is never a target list. NO card / NO list surface (HARD CONSTRAINT).
  A._showMergeModal = function(fileName, targetName) {
    return new Promise(function(resolve) {
      var modal = document.getElementById('merge-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'merge-modal';
        modal.style.cssText = 'position:fixed;inset:0;z-index:100000;display:none;align-items:center;' +
          'justify-content:center;background:rgba(0,0,0,0.62);font:14px system-ui,sans-serif';
        modal.innerHTML =
          '<div style="background:#1b1e24;border:1px solid rgba(255,255,255,0.14);border-radius:10px;' +
          'padding:22px 24px;max-width:440px;color:#e8e8e8;box-shadow:0 10px 40px rgba(0,0,0,0.6)">' +
          '<div id="merge-target" style="font-size:15px;line-height:1.45;margin-bottom:6px"></div>' +
          '<div style="font-size:12px;opacity:0.65;margin-bottom:18px">Merge keeps the current scene and ' +
          'adds this file alongside it. New replaces the scene with just this file.</div>' +
          '<div style="display:flex;gap:10px;justify-content:flex-end">' +
          '<button id="merge-new-btn" style="padding:8px 16px;border-radius:6px;cursor:pointer;' +
          'background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.18);color:#ddd">New (Esc)</button>' +
          '<button id="merge-btn" style="padding:8px 16px;border-radius:6px;cursor:pointer;' +
          'background:rgba(79,195,247,0.18);border:1px solid rgba(79,195,247,0.5);color:#4fc3f7;' +
          'font-weight:600">Merge (Enter)</button>' +
          '</div></div>';
        document.body.appendChild(modal);
      }
      document.getElementById('merge-target').textContent =
        'Merge "' + fileName + '" into "' + targetName + '"?';
      modal.style.display = 'flex';
      console.log('§MERGE_PROMPT file=' + fileName + ' target=' + targetName);

      function cleanup() { modal.style.display = 'none'; document.removeEventListener('keydown', onKey, true); }
      function done(action) { cleanup(); resolve({ action: action }); }
      function onKey(e) {
        if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); done('merge'); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done('new'); }
      }
      document.addEventListener('keydown', onKey, true);
      document.getElementById('merge-btn').onclick = function() { done('merge'); };
      document.getElementById('merge-new-btn').onclick = function() { done('new'); };
    });
  };

  // WHICH tables a merge folds is declared beside the schema (import_tables.js IMPORT_TABLE_MERGE), not listed here.
  function _carried(geo) {
    var d = window.IMPORT_TABLE_MERGE;
    return Object.keys(d).filter(function(t) { return d[t].how === 'carry' && !!d[t].geo === geo; });
  }
  // Fold every `carry` table: the metadata from srcMeta, the geometry from srcGeo (the same source for a single DB).
  function _foldTables(srcMeta, srcGeo, newGuids) {
    var stats = {}, d = window.IMPORT_TABLE_MERGE;
    _carried(false).forEach(function(t) { var s = _mergeTable(srcMeta, A.db, t, d[t].guidRows ? newGuids : undefined); if (s) stats[t] = s; });
    _carried(true).forEach(function(t) {
      // A.libDb is null in several streaming modes (streaming.js): the geometry then goes into A.db.
      var s = _mergeTable(srcGeo, A.libDb || A.db, t);
      if (!s && A.libDb && A.libDb !== A.db) s = _mergeTable(srcGeo, A.db, t);
      if (s) stats[t] = s;
    });
    return stats;
  }
  // The one line per merge. `undeclared` = a table of the incoming model the declaration does not know: it was NOT carried.
  function _logTables(tag, srcs, stats) {
    var d = window.IMPORT_TABLE_MERGE, seen = {}, n = { carry: 0, rebuild: 0, skip: 0 }, undeclared = [], failed = [];
    srcs.forEach(function(src) {
      try {
        ((src.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'")[0] || { values: [] }).values).forEach(function(v) {
          var t = v[0]; if (seen[t]) return; seen[t] = 1;
          if (!d[t]) { undeclared.push(t); return; }
          if (d[t].how === 'carry' && !stats[t]) failed.push(t); else n[d[t].how]++;
        });
      } catch (e) { undeclared.push('unreadable(' + e.message + ')'); }
    });
    console.log(tag + ' folded=' + JSON.stringify(Object.keys(stats)) + ' carried=' + n.carry + ' rebuilt=' + n.rebuild + ' skipped=' + n.skip +
      ' undeclared=' + JSON.stringify(undeclared) + ' failed=' + JSON.stringify(failed));
  }
  // The file's rooms of a merged model become real rooms, as at load (streaming.js §ROOM-OUTLINE); compiled rooms over them go.
  function _mergeRooms(stats) {
    if (!stats.ifc_spaces || !window.RoomOutline) return;
    try { window.RoomOutline.materialise(A.db); } catch (e) { console.warn('§ROOM_RECORD_ERR ' + e.message); }
    if (A._invalidateRoomGraph) A._invalidateRoomGraph();
  }
  // The incoming rooms move into the live frame with their elements. An outline is not moved: that room falls back to its (moved) box.
  function _rebaseRooms(src, dx, dy, dz) {
    var cols = _mergeCols(src, 'ifc_spaces');
    if (!cols) return;
    src.run('UPDATE ifc_spaces SET center_x = center_x + ?, center_y = center_y + ?, center_z = center_z + ?', [dx, dy, dz]);
    if (cols.indexOf('outline_json') >= 0) src.run('UPDATE ifc_spaces SET outline_json = NULL');
  }

  // ⚠ sql.js `exec` returns ONLY statements that produced rows, so `SELECT * … LIMIT 0` yields `[]`
  // and NOT a columns list — the first cut of this used that and silently merged nothing
  // (§MERGE_DONE newBuildings=0 with zero §MERGE_ROWS lines). PRAGMA table_info returns real rows.
  function _mergeCols(db, table) {
    try {
      var r = db.exec('PRAGMA table_info("' + table.replace(/"/g, '') + '")');
      if (!r || !r.length || !r[0].values.length) return null;
      return r[0].values.map(function(v) { return v[1]; });
    } catch (e) { return null; }
  }

  // §SM-7.0 landmine 3: real DBs disagree on columns (Duplex.component_geometries has `normals`,
  // Clinic's does not). Insert on the INTERSECTION, driven by the DESTINATION's schema so the
  // destination schema never changes — which is also what keeps the once-probed, cached
  // A._libHasNormals (streaming.js:868) honest after a merge.
  // onlyGuids (optional Set): fold only rows whose `guid` is in it — for a table with NO unique key (element_psets), where
  // INSERT OR IGNORE cannot dedupe and a re-merge would duplicate every row (§MERGE_PSETS).
  function _mergeTable(src, dst, table, onlyGuids) {
    var sCols = _mergeCols(src, table), dCols = _mergeCols(dst, table);
    if (!sCols) return null;
    // §MERGE_CREATE 2026-08-30 — "fold only when the table exists on BOTH sides" silently threw away
    // every incoming geometry BLOB whenever the two sides name that table differently: a server
    // split geo.db carries `base_geometries`, a client-side IFC import carries
    // `component_geometries` (import_db_builder.js:66). Neither name was ever on both sides, so
    // the geo fold took NOTHING and the merged building saved with no geometry at all
    // (W-MERGE-SAVE-ROUNDTRIP). The readers already accept either name (streaming.js:1162,1212), so
    // materialising the source's own table in the destination is what makes the fold lossless.
    // Only ever reached for a table declared `carry` (import_tables.js IMPORT_TABLE_MERGE).
    if (!dCols) {
      var ddl = null;
      try {
        var dr = src.exec("SELECT sql FROM sqlite_master WHERE type='table' AND name='" +
          table.replace(/'/g, "''") + "'");
        if (dr && dr.length && dr[0].values.length) ddl = dr[0].values[0][0];
      } catch (e) {}
      if (!ddl) return null;
      try { dst.run(ddl); } catch (e) {
        console.warn('§MERGE_CREATE_FAIL table=' + table + ' ' + e.message); return null;
      }
      dCols = _mergeCols(dst, table);
      if (!dCols) return null;
      console.log('§MERGE_CREATE table=' + table + ' cols=' + dCols.length +
        ' — destination had no such table, created from source schema');
    }
    var cols = dCols.filter(function(c) { return sCols.indexOf(c) >= 0; });
    if (!cols.length) return null;
    var q = cols.map(function(c) { return '"' + c + '"'; }).join(',');
    var before = 0, after = 0;
    try { before = dst.exec('SELECT COUNT(*) FROM "' + table + '"')[0].values[0][0]; } catch (e) {}
    // Stream row-by-row rather than materialising the whole table first — component_geometries is
    // ~100MB of BLOBs on Clinic and 311MB-class on KUL070 (§SM-5 memory is the real ceiling).
    var srcRows = 0, errs = 0, skipped = 0;
    try {
      var st = src.prepare('SELECT ' + q + ' FROM "' + table + '"');
      var ins = dst.prepare('INSERT OR IGNORE INTO "' + table + '" (' + q + ') VALUES (' +
        cols.map(function() { return '?'; }).join(',') + ')');
      var gi = onlyGuids ? cols.indexOf('guid') : -1;
      while (st.step()) { srcRows++; var row = st.get(); if (gi >= 0 && !onlyGuids.has(row[gi])) { skipped++; continue; } try { ins.run(row); } catch (e2) { errs++; } }
      st.free(); ins.free();
    } catch (e) { console.warn('§MERGE_READ_FAIL table=' + table + ' ' + e.message); return null; }
    try { after = dst.exec('SELECT COUNT(*) FROM "' + table + '"')[0].values[0][0]; } catch (e) {}
    var added = after - before, dup = srcRows - added - (skipped || 0);
    console.log('§MERGE_ROWS table=' + table + ' src=' + srcRows + ' before=' + before +
      ' after=' + after + ' added=' + added + ' dup=' + dup + ' errs=' + errs + (onlyGuids ? ' skippedHeld=' + skipped : '') +
      ' cols=' + cols.length + '/src' + sCols.length + '/dst' + dCols.length);
    return { src: srcRows, before: before, after: after, added: added, dup: dup, errs: errs };
  }

  // §MERGE_BLDCOL 2026-08-30 — LTU_AHouse_meta.db's elements_meta has NO `building` column
  // (streaming.js:26-31, CPE_4D_PERF_MEM_FINDINGS §R6). Two consequences, both live bugs:
  //   1. _mergeTable's destination-driven column intersection DROPS the incoming building name, so
  //      a merged DB cannot say which rows are the new building.
  //   2. the `GROUP BY m.building` centres query below throws (§HELPERS_QUERY_ERR), gets swallowed
  //      by dbQuery, and leaves added=[] — the merged building is never registered, never streams.
  // Add the column once, backfilling existing rows with the label the scene is ALREADY using for
  // them (read off buildingCentres — extracted from live state, never invented), so both the live
  // scene and every DB saved from it can name both buildings.
  function _ensureBuildingCol(dst, src) {
    var sCols = _mergeCols(src, 'elements_meta'), dCols = _mergeCols(dst, 'elements_meta');
    if (!sCols || !dCols) return false;
    if (dCols.indexOf('building') >= 0) return true;
    if (sCols.indexOf('building') < 0) return false;   // neither side has it — nothing to preserve
    var keys = Object.keys(A.buildingCentres || {});
    var label = (keys.length === 1) ? keys[0]
      : (A._singleBuildingName ? A._singleBuildingName() : 'building');
    try {
      dst.run('ALTER TABLE elements_meta ADD COLUMN building TEXT');
      dst.run('UPDATE elements_meta SET building = ? WHERE building IS NULL', [label]);
      var n = 0;
      try { n = dst.exec("SELECT COUNT(*) FROM elements_meta WHERE building = ?", [label])[0].values[0][0]; } catch (e) {}
      // streaming.js probes this ONCE and caches — a stale `false` would keep every m.building
      // query on the single-building fallback for the rest of the session.
      A._buildingCol = true;
      console.log('§MERGE_BLDCOL added=building backfill="' + label + '" rows=' + n);
      return true;
    } catch (e) { console.warn('§MERGE_BLDCOL_FAIL ' + e.message); return false; }
  }

  // The centres re-query both merge paths run in their step 6. Mirrors streaming.js:2501's
  // _hasBuildingCol guard, which the merge copies were written without.
  function _mergeCentresRows() {
    var ok = A._hasBuildingCol ? A._hasBuildingCol(A.db) : true;
    if (ok) {
      return A.dbQuery('SELECT m.building, COUNT(*), AVG(t.center_x), AVG(t.center_y), AVG(t.center_z) ' +
        'FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid GROUP BY m.building');
    }
    var label = (A._singleBuildingName ? A._singleBuildingName() : 'building');
    console.log('§MERGE_CENTRES_FALLBACK no building column — one building, one centre name="' + label + '"');
    return A.dbQuery("SELECT '" + label.replace(/'/g, "''") + "', COUNT(*), " +
      'AVG(t.center_x), AVG(t.center_y), AVG(t.center_z) ' +
      'FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid');
  }

  function _georefPin(db) {
    if (!db) return null;
    try {
      var r = db.exec("SELECT key, value FROM project_metadata WHERE key IN " +
        "('georef_offset_x','georef_offset_y','georef_offset_z')");
      if (!r || !r.length) return null;
      var o = {};
      r[0].values.forEach(function(v) { o[v[0]] = parseFloat(v[1]); });
      if (isNaN(o.georef_offset_x) && isNaN(o.georef_offset_y) && isNaN(o.georef_offset_z)) return null;
      return [o.georef_offset_x || 0, o.georef_offset_y || 0, o.georef_offset_z || 0];
    } catch (e) { return null; }
  }

  // Merge an opened .db into the LIVE scene instead of navigating. §SM-7.1.
  // §MERGE_FOLD_TOPUP (CIVIL_HIGHWAY_JELAPANG.md §MERGED_DB): rows folded into a building name that is ALREADY drawn
  // (the BIM partner's GEOTECH/CHAINAGE/... files carry the road's name "JELAPANG") left `added` empty → nothing streamed
  // and the open Find tree kept its pre-merge counts. Queue those buildings for a guid-filtered top-up stream.
  A._mergeNewGuids = function(guids) {
    var out = [];
    try {
      var st = A.db.prepare('SELECT 1 FROM elements_meta WHERE guid = ?');
      for (var i = 0; i < guids.length; i++) { st.bind([guids[i]]); if (!st.step()) out.push(guids[i]); st.reset(); }
      st.free();
    } catch (e) { return []; }
    return out;
  };
  A._mergeQueueTopUp = function(srcGuids, before) {
    var byBld = {};
    try {
      var st = A.db.prepare('SELECT building FROM elements_meta WHERE guid = ?');
      for (var i = 0; i < srcGuids.length; i++) {
        st.bind([srcGuids[i]]);
        if (st.step()) { var b = st.get()[0]; if (before.indexOf(b) >= 0 && A.buildingsRendered && A.buildingsRendered.has(b)) (byBld[b] = byBld[b] || new Set()).add(srcGuids[i]); }
        st.reset();
      }
      st.free();
    } catch (e) { console.log('§MERGE_FOLD_TOPUP_FAIL ' + e.message); return []; }
    var names = Object.keys(byBld);
    A._mergeTopUp = A._mergeTopUp || {};
    names.forEach(function(n) { A._mergeTopUp[n] = byBld[n]; A.buildingsRendered.delete(n); });
    console.log('§MERGE_FOLD_TOPUP_QUEUE ' + JSON.stringify(names.map(function(n) { return n + ':' + byBld[n].size; })));
    return names;
  };

  A._mergeDbIntoScene = async function(fileName, bytes) {
    if (A.ensureLibDb) await A.ensureLibDb('merge');   // §GEO_DB
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0;
    var SQL = A._SQL || A.citySQL || A._citySQL;
    if (!SQL) { console.log('§MERGE_FAIL reason=no_sql_factory'); if (A.status) A.status.textContent = 'Merge failed — sql.js not ready'; return false; }
    if (!A.db) { console.log('§MERGE_FAIL reason=no_live_db'); return false; }
    if (!window.IMPORT_TABLE_MERGE) { console.log('§MERGE_FAIL reason=no_table_declaration'); return false; }
    var src;
    try { src = new SQL.Database(new Uint8Array(bytes)); }
    catch (e) { console.log('§MERGE_FAIL reason=open_src ' + e.message); return false; }

    var before = Object.keys(A.buildingCentres || {});
    var srcBlds = [];
    try {
      var br = src.exec('SELECT DISTINCT building FROM elements_meta');
      if (br && br.length) srcBlds = br[0].values.map(function(v) { return v[0]; });
    } catch (e) {}
    var srcGuids = [];   // §MERGE_FOLD_TOPUP: which rows this merge brings (they may join an already-drawn building)
    try { var gr = src.exec('SELECT guid FROM elements_meta'); if (gr && gr.length) srcGuids = gr[0].values.map(function(v) { return v[0]; }); } catch (e) {}
    srcGuids = A._mergeNewGuids(srcGuids);   // only rows the live DB does not hold yet — a re-merge must never redraw
    console.log('§MERGE_START file=' + fileName + ' bytes=' + bytes.byteLength +
      ' srcBuildings=' + JSON.stringify(srcBlds) + ' sceneBuildings=' + JSON.stringify(before));

    // ── §SM-7.1 step 2: frame rebase. The ALREADY-OPEN building's georef pins the frame; the
    // incoming DB rebases into it. Same rule as import.js:299-310's sessionGeorefOffset, applied to
    // a live scene instead of the first file of a drop. A.modelOffset is deliberately NOT touched —
    // building A's meshes are already placed against it (§SM-7.0 landmine 4).
    var pin = _georefPin(A.db), inc = _georefPin(src);
    if (pin && inc) {
      var dx = inc[0] - pin[0], dy = inc[1] - pin[1], dz = inc[2] - pin[2];
      if (dx || dy || dz) {
        try {
          src.run('UPDATE element_transforms SET center_x = center_x + ?, center_y = center_y + ?, center_z = center_z + ?', [dx, dy, dz]);
          _rebaseRooms(src, dx, dy, dz);
          console.log('§MERGE_GEOREF mode=rebase pin=(' + pin.join(',') + ') inc=(' + inc.join(',') + ') delta=(' + dx + ',' + dy + ',' + dz + ')');
        } catch (e) { console.log('§MERGE_GEOREF mode=rebase_fail ' + e.message); }
      } else {
        console.log('§MERGE_GEOREF mode=same pin=(' + pin.join(',') + ')');
      }
    } else {
      console.log('§MERGE_GEOREF mode=none pin=' + (pin ? '(' + pin.join(',') + ')' : 'absent') +
        ' inc=' + (inc ? '(' + inc.join(',') + ')' : 'absent') + ' — each DB keeps its own coordinates');
    }

    // ── §SM-7.1 step 3: fold the tables
    _ensureBuildingCol(A.db, src);
    var stats = _foldTables(src, src, new Set(srcGuids));
    _logTables('§MERGE_TABLES', [src], stats);
    if (!stats.elements_meta) {
      console.error('§MERGE_FAIL reason=elements_meta_not_folded — schema read failed, nothing merged');
      try { src.close(); } catch (e) {}
      if (A.status) A.status.textContent = 'Merge failed — could not read ' + fileName;
      return false;
    }
    if (!stats.elements_meta.added) {
      console.log('§MERGE_WARN elements_meta added=0 — nothing new (all GUIDs already present)');
    }
    try { src.close(); } catch (e) {}   // §SM-5 memory: free the source DB immediately
    _mergeRooms(stats);

    // ── §SM-7.1 step 5: register in the City shape for API symmetry (one DB now holds both)
    A.cityBuildingDbs = A.cityBuildingDbs || {};
    srcBlds.forEach(function(n) { A.cityBuildingDbs[n] = { db: A.db, libDb: A.libDb }; });

    // ── §SM-7.1 step 6: add ONLY the new building names to buildingCentres (same GROUP BY query as
    // streaming.js:2119). Existing centres are left exactly as they are.
    var env = null;
    for (var k0 in A.buildingCentres) { if (A.buildingCentres[k0].envelope) { env = A.buildingCentres[k0].envelope; break; } }
    var added = [];
    try {
      var centres = _mergeCentresRows();
      for (var ci = 0; ci < centres.length; ci++) {
        var row = centres[ci];
        if (A.buildingCentres[row[0]]) { A.buildingCentres[row[0]].count = row[1]; continue; }
        A.buildingCentres[row[0]] = { ix: row[2], iy: row[3], iz: row[4], count: row[1] };
        if (env) A.buildingCentres[row[0]].envelope = env;
        added.push(row[0]);
      }
    } catch (e) { console.log('§MERGE_CENTRES_FAIL ' + e.message); }
    console.log('§MERGE_CENTRES before=' + before.length + ' after=' + Object.keys(A.buildingCentres).length +
      ' added=' + JSON.stringify(added));

    try {
      var er = A.dbQuery('SELECT ' + ProvTotals.count(A.db, 'guid', 'scene.totalElements') + ' FROM elements_meta');
      A.totalElements = er.length ? er[0][0] : A.totalElements;
      var dr = A.dbQuery('SELECT discipline, ' + ProvTotals.count(A.db, 'guid', 'scene.discCounts') + ' FROM elements_meta GROUP BY discipline');
      A.discCounts = {};
      for (var di = 0; di < dr.length; di++) A.discCounts[dr[di][0]] = dr[di][1];
    } catch (e) {}
    if (A.updateHUD) A.updateHUD();
    if (A.populateBuildingList) A.populateBuildingList();
    if (A._updateFogDensity) A._updateFogDensity();

    var ms = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : 0) - t0;
    console.log('§MERGE_DONE file=' + fileName + ' newBuildings=' + added.length +
      ' totalElements=' + A.totalElements + ' ms=' + ms.toFixed(0));
    if (A.status) A.status.textContent = 'Merged ' + fileName + ' — ' + added.length + ' building(s) added';

    // ── §SM-7.1 step 7: stream the new names sequentially (drained at stream-complete)
    A._mergePending = (A._mergePending || []).concat(added).concat(A._mergeQueueTopUp(srcGuids, before));
    if (A._findRefreshTree) A._findRefreshTree('merge-fold');   // tree reads A.db, which already holds the folded rows
    A._mergeStreamNext();
    return true;
  };

  // Split-DB sibling of _mergeDbIntoScene — for a meta.db + geo.db pair opened as TWO separate
  // blobs (a large/split-mode building has no single monolithic byte buffer to hand _mergeDbIntoScene).
  // §BUG 2026-08-29: nothing called this before — split results were funnelled through the monolithic
  // _openDbBytes/_mergeDbIntoScene path, which opens ONE SQL.Database and therefore only ever saw
  // whichever single blob got passed in (see _openIfcFiles' old metaDb-only fallback). Same merge
  // logic as _mergeDbIntoScene line-for-line, just META_TABLES read from srcMeta and GEO_TABLES from
  // srcGeo instead of one shared src — _mergeTable/_georefPin are already source-agnostic, reused as-is.
  A._mergeSplitDbIntoScene = async function(fileName, metaBytes, geoBytes) {
    if (A.ensureLibDb) await A.ensureLibDb('merge');   // §GEO_DB
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0;
    var SQL = A._SQL || A.citySQL || A._citySQL;
    if (!SQL) { console.log('§MERGE_SPLIT_FAIL reason=no_sql_factory'); if (A.status) A.status.textContent = 'Merge failed — sql.js not ready'; return false; }
    if (!A.db) { console.log('§MERGE_SPLIT_FAIL reason=no_live_db'); return false; }
    if (!window.IMPORT_TABLE_MERGE) { console.log('§MERGE_SPLIT_FAIL reason=no_table_declaration'); return false; }
    var srcMeta, srcGeo;
    try { srcMeta = new SQL.Database(new Uint8Array(metaBytes)); }
    catch (e) { console.log('§MERGE_SPLIT_FAIL reason=open_meta ' + e.message); return false; }
    try { srcGeo = new SQL.Database(new Uint8Array(geoBytes)); }
    catch (e) { console.log('§MERGE_SPLIT_FAIL reason=open_geo ' + e.message); try { srcMeta.close(); } catch (e2) {} return false; }

    var before = Object.keys(A.buildingCentres || {});
    var srcBlds = [];
    try {
      var br = srcMeta.exec('SELECT DISTINCT building FROM elements_meta');
      if (br && br.length) srcBlds = br[0].values.map(function(v) { return v[0]; });
    } catch (e) {}
    var srcGuids = [];   // §MERGE_FOLD_TOPUP: which rows this merge brings (they may join an already-drawn building)
    try { var gr = srcMeta.exec('SELECT guid FROM elements_meta'); if (gr && gr.length) srcGuids = gr[0].values.map(function(v) { return v[0]; }); } catch (e) {}
    srcGuids = A._mergeNewGuids(srcGuids);   // only rows the live DB does not hold yet — a re-merge must never redraw
    console.log('§MERGE_SPLIT_START file=' + fileName + ' metaBytes=' + metaBytes.byteLength +
      ' geoBytes=' + geoBytes.byteLength + ' srcBuildings=' + JSON.stringify(srcBlds) +
      ' sceneBuildings=' + JSON.stringify(before));

    // Frame rebase — same rule as _mergeDbIntoScene step 2, pinned off the META source
    // (project_metadata/georef_offset_* lives with the metadata, not the geometry).
    var pin = _georefPin(A.db), inc = _georefPin(srcMeta);
    if (pin && inc) {
      var dx = inc[0] - pin[0], dy = inc[1] - pin[1], dz = inc[2] - pin[2];
      if (dx || dy || dz) {
        try {
          srcMeta.run('UPDATE element_transforms SET center_x = center_x + ?, center_y = center_y + ?, center_z = center_z + ?', [dx, dy, dz]);
          _rebaseRooms(srcMeta, dx, dy, dz);
          console.log('§MERGE_SPLIT_GEOREF mode=rebase pin=(' + pin.join(',') + ') inc=(' + inc.join(',') + ') delta=(' + dx + ',' + dy + ',' + dz + ')');
        } catch (e) { console.log('§MERGE_SPLIT_GEOREF mode=rebase_fail ' + e.message); }
      } else {
        console.log('§MERGE_SPLIT_GEOREF mode=same pin=(' + pin.join(',') + ')');
      }
    } else {
      console.log('§MERGE_SPLIT_GEOREF mode=none pin=' + (pin ? '(' + pin.join(',') + ')' : 'absent') +
        ' inc=' + (inc ? '(' + inc.join(',') + ')' : 'absent') + ' — each DB keeps its own coordinates');
    }

    // Fold tables: metadata from srcMeta, geometry from srcGeo — same _foldTables, two sources.
    _ensureBuildingCol(A.db, srcMeta);
    var stats = _foldTables(srcMeta, srcGeo, new Set(srcGuids));
    _logTables('§MERGE_SPLIT_TABLES', [srcMeta, srcGeo], stats);
    if (!stats.elements_meta) {
      console.error('§MERGE_SPLIT_FAIL reason=elements_meta_not_folded — schema read failed, nothing merged');
      try { srcMeta.close(); } catch (e) {}
      try { srcGeo.close(); } catch (e) {}
      if (A.status) A.status.textContent = 'Merge failed — could not read ' + fileName;
      return false;
    }
    if (!stats.elements_meta.added) {
      console.log('§MERGE_SPLIT_WARN elements_meta added=0 — nothing new (all GUIDs already present)');
    }
    try { srcMeta.close(); } catch (e) {}
    try { srcGeo.close(); } catch (e) {}
    _mergeRooms(stats);

    A.cityBuildingDbs = A.cityBuildingDbs || {};
    srcBlds.forEach(function(n) { A.cityBuildingDbs[n] = { db: A.db, libDb: A.libDb }; });

    var env = null;
    for (var k0 in A.buildingCentres) { if (A.buildingCentres[k0].envelope) { env = A.buildingCentres[k0].envelope; break; } }
    var added = [];
    try {
      var centres = _mergeCentresRows();
      for (var ci = 0; ci < centres.length; ci++) {
        var row = centres[ci];
        if (A.buildingCentres[row[0]]) { A.buildingCentres[row[0]].count = row[1]; continue; }
        A.buildingCentres[row[0]] = { ix: row[2], iy: row[3], iz: row[4], count: row[1] };
        if (env) A.buildingCentres[row[0]].envelope = env;
        added.push(row[0]);
      }
    } catch (e) { console.log('§MERGE_SPLIT_CENTRES_FAIL ' + e.message); }
    console.log('§MERGE_SPLIT_CENTRES before=' + before.length + ' after=' + Object.keys(A.buildingCentres).length +
      ' added=' + JSON.stringify(added));

    try {
      var er = A.dbQuery('SELECT ' + ProvTotals.count(A.db, 'guid', 'scene.totalElements') + ' FROM elements_meta');
      A.totalElements = er.length ? er[0][0] : A.totalElements;
      var dr = A.dbQuery('SELECT discipline, ' + ProvTotals.count(A.db, 'guid', 'scene.discCounts') + ' FROM elements_meta GROUP BY discipline');
      A.discCounts = {};
      for (var di = 0; di < dr.length; di++) A.discCounts[dr[di][0]] = dr[di][1];
    } catch (e) {}
    if (A.updateHUD) A.updateHUD();
    if (A.populateBuildingList) A.populateBuildingList();
    if (A._updateFogDensity) A._updateFogDensity();

    var ms = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : 0) - t0;
    console.log('§MERGE_SPLIT_DONE file=' + fileName + ' newBuildings=' + added.length +
      ' totalElements=' + A.totalElements + ' ms=' + ms.toFixed(0));
    if (A.status) A.status.textContent = 'Merged ' + fileName + ' — ' + added.length + ' building(s) added';

    A._mergePending = (A._mergePending || []).concat(added).concat(A._mergeQueueTopUp(srcGuids, before));
    if (A._findRefreshTree) A._findRefreshTree('merge-fold');   // tree reads A.db, which already holds the folded rows
    A._mergeStreamNext();
    return true;
  };

  // Sequential drain, mirroring city.js's _cityStreamNext. Chained from the stream-complete hook in
  // streaming.js (right beside the existing City drain) — streamBuilding() handles ONE building, and
  // a real merged package (Clinic = 5 discipline buildings) has N.
  A._mergeStreamNext = function() {
    if (!A._mergePending || !A._mergePending.length) return;
    if (A.streaming) return;                     // re-chained at next stream-complete
    var next = null;
    while (A._mergePending.length) {
      var n = A._mergePending.shift();
      if (n && !(A.buildingsRendered && A.buildingsRendered.has(n))) { next = n; break; }
    }
    if (!next) { console.log('§MERGE_STREAM_DONE queue=empty'); return; }
    console.log('§MERGE_STREAM bld=' + next + ' remaining=' + A._mergePending.length);
    A.streamBuilding(next);
  };

  // ── Open Building → native Open… (FSA / file input). ──
  // §SCENE_MERGE: a building already open → ASK (merge into this scene / replace). Replace is
  // today's path, byte-for-byte: stash bytes in the cache store, navigate with ?db=import://…
  A._openDbBytes = async function(fileName, bytes) {
    var _openT0 = Date.now();
    var open = Object.keys(A.buildingCentres || {});
    if (A.db && open.length) {
      var target = (A.activeBuilding && A.buildingCentres[A.activeBuilding]) ? A.activeBuilding : open[0];
      var choice = await A._showMergeModal(fileName, target);
      console.log('§MERGE_CHOICE file=' + fileName + ' target=' + target + ' action=' + choice.action);
      if (choice.action === 'merge') { await A._mergeDbIntoScene(fileName, bytes); return; }
    } else {
      console.log('§MERGE_SKIP reason=no_building_open — replace path');
    }
    // §IMPORT_DB_TOO_LARGE_FOR_IDB (LargeRVT.md §4d): the same limit as the URL path's §CACHE_WRITE_HANG_GATE —
    // a put() this large froze the renderer (726 MB); never attempt it, say so instead of wedging the tab.
    if (A._CACHE_MAX_BLOB_BYTES == null) A._CACHE_MAX_BLOB_BYTES = 400 * 1024 * 1024;
    if (bytes.byteLength > A._CACHE_MAX_BLOB_BYTES) {
      var mb = (bytes.byteLength / 1024 / 1024).toFixed(1), maxMb = (A._CACHE_MAX_BLOB_BYTES / 1024 / 1024).toFixed(0);
      console.warn('§IMPORT_DB_TOO_LARGE_FOR_IDB file=' + fileName + ' size=' + mb + 'MB max=' + maxMb + 'MB — not written, not opened');
      if (A.status) A.status.textContent = 'This model\'s database is ' + mb + ' MB, more than the browser can keep (' + maxMb +
        ' MB). Opening it needs the store on your machine, which is planned but not built yet.';
      return;
    }
    var key = fileName.replace(/\.(db|sqlite)$/i, '') + '.db';
    var dbUrl = window.ImportKey.importUrl(key, 'monolith');   // SEAM-W3A: ImportKey owns the shape (== import://key/v0)
    var cacheDb = await A.openCacheDB();
    if (!cacheDb) { if (A.status) A.status.textContent = 'Cache unavailable'; return; }
    await new Promise(function(resolve){
      var tx = cacheDb.transaction(A.CACHE_STORE, 'readwrite');
      tx.objectStore(A.CACHE_STORE).put(bytes, dbUrl);
      tx.oncomplete = resolve; tx.onerror = resolve;
    });
    try { sessionStorage.setItem('bim_open_db_t0', JSON.stringify({ t: _openT0, key: key })); } catch (e) {}   // read by streaming.js §DB_REOPEN
    console.log('§OPEN_DB cached key=' + key + ' bytes=' + bytes.byteLength + ' → navigate');
    location.assign('viewer.html?db=' + encodeURIComponent(dbUrl) + '&lib=' + encodeURIComponent(dbUrl) + '&ghost=1' + A._erpParams());
  };

  // Split-DB sibling of _openDbBytes — for a meta.db + geo.db pair (from a local file-pair open, or
  // a split-mode importMultiIFC result). Mirrors _openDbBytes' merge/replace branching exactly; the
  // only difference is TWO source blobs, cached under the _meta.db/_geo.db naming convention
  // streaming.js's §DB_SPLIT_DETECT already expects (same convention import.js's openImported already
  // uses successfully for split records — this extends it to the file-picker/Open door and to
  // _openIfcFiles' split branch below, neither of which had any split-aware path before).
  A._openSplitDbBytes = async function(fileName, metaBytes, geoBytes) {
    var open = Object.keys(A.buildingCentres || {});
    if (A.db && open.length) {
      var target = (A.activeBuilding && A.buildingCentres[A.activeBuilding]) ? A.activeBuilding : open[0];
      var choice = await A._showMergeModal(fileName, target);
      console.log('§MERGE_CHOICE file=' + fileName + ' target=' + target + ' action=' + choice.action);
      if (choice.action === 'merge') { await A._mergeSplitDbIntoScene(fileName, metaBytes, geoBytes); return; }
    } else {
      console.log('§MERGE_SKIP reason=no_building_open — replace path');
    }
    var key = fileName.replace(/_meta\.db$/i, '').replace(/\.(db|sqlite)$/i, '');
    // SEAM-W3A: owner shapes import://K/K_{extracted,meta,geo}.db (streaming.js derives meta/geo by suffix swap → same urls).
    var extractedUrl = window.ImportKey.importUrl(key, 'extracted');
    var metaUrl = window.ImportKey.importUrl(key, 'meta');
    var geoUrl = window.ImportKey.importUrl(key, 'geo');
    var cacheDb = await A.openCacheDB();
    if (!cacheDb) { if (A.status) A.status.textContent = 'Cache unavailable'; return; }
    await new Promise(function(resolve) {
      var tx = cacheDb.transaction(A.CACHE_STORE, 'readwrite');
      var store = tx.objectStore(A.CACHE_STORE);
      store.put(metaBytes, metaUrl);
      store.put(geoBytes, geoUrl);
      store.put(metaBytes, extractedUrl);   // meta as primary — fast load, same as import.js's openImported
      tx.oncomplete = resolve; tx.onerror = resolve;
    });
    // USER DATA (R4): entries under the old `import://K_<part>.db/v0` shape move only when byte-identical (put→verify→delete); else kept.
    try {
      var _st = window.ImportKey.importIdbStore(cacheDb, A.CACHE_STORE);
      var _parts = ['extracted', 'meta', 'geo'];
      for (var _pi = 0; _pi < _parts.length; _pi++) await window.ImportKey.importRekey(_st, key, _parts[_pi]);
    } catch (eRk) { console.warn('§IMPORT_KEY_REKEY_ERR ' + (eRk && eRk.message)); }
    console.log('§OPEN_DB_SPLIT cached key=' + key + ' meta=' + metaBytes.byteLength + ' geo=' + geoBytes.byteLength + ' → navigate');
    location.assign('viewer.html?db=' + encodeURIComponent(extractedUrl) + '&lib=' + encodeURIComponent(extractedUrl) + '&ghost=1' + A._erpParams());
  };

  // §SM-7.1 step 5 — source IFC in the SAME door. No new import path: route to the existing
  // A.importMultiIFC (import.js:267), take the DB it produced, feed it into the same merge/replace
  // flow. §SM-5 named the ceiling and it is measured, not theoretical: a single ~1GB+ source file
  // silently imports PARTIAL against the wasm32 4GB budget (IFC_LARGE_PRIVATE_STRESS_TEST §KUL009),
  // so say so out loud rather than hiding it behind a merge prompt.
  A._openIfcFiles = async function(files) {
    if (!A.importMultiIFC) { console.log('§OPEN_IFC_FAIL reason=no_importMultiIFC'); if (A.status) A.status.textContent = 'IFC import unavailable'; return; }
    // §RVT-VAULT-HELPER (trial flag on): an IFC over 100 MB gets the Vault dialog; over 900 MB the browser no longer imports a PARTIAL model.
    // A file converted from a .rvt (_fromRvt) already passed its own gate.
    if (A.rvtOpenOn && Array.prototype.some.call(files, function(f) { return !f._fromRvt && f.size > 100 * 1048576; })) {
      var gate = (await A._loadRvtOpen()) && A._vaultGateIfc ? await A._vaultGateIfc(files) : 'browser';
      if (gate !== 'browser') { console.log('§OPEN_IFC_VAULT choice=' + gate); if (A.status) A.status.textContent = gate === 'cancel' ? 'Cancelled.' : ''; return; }
    }
    var big = [];
    for (var i = 0; i < files.length; i++) if (files[i].size > 900 * 1048576) big.push(files[i].name + '=' + (files[i].size / 1048576).toFixed(0) + 'MB');
    if (big.length) {
      console.warn('§OPEN_IFC_WASM_RISK files=' + big.join(',') + ' — wasm32 4GB ceiling (§KUL009): this may import PARTIAL');
      if (A.status) A.status.textContent = 'Large IFC (' + big.join(',') + ') — may import partially (4GB wasm limit)';
    }
    console.log('§OPEN_IFC files=' + files.length + ' names=' + Array.prototype.map.call(files, function(f){ return f.name; }).join(','));
    var out = await A.importMultiIFC(files);
    var bar = document.getElementById('import-progress-bar'); if (bar) bar.parentElement.style.display = 'none';   // §IMPORT_BAR: the read is over (the Viewer never hid it)
    if (!out || !out.record) { console.log('§OPEN_IFC_FAIL reason=no_record_returned'); return; }
    // §BUG 2026-08-29: a split-mode result (large building, e.g. LTU_AHouse 8-file merge) carries
    // metaDb+geoDb as SEPARATE blobs — this used to take metaDb alone (`extractedDb || metaDb`) and
    // silently drop geoDb, opening a metadata-only DB with zero mesh geometry. Route split results
    // through _openSplitDbBytes instead, which keeps both halves.
    if (out.split && out.record.metaDb && out.record.geoDb) {
      console.log('§OPEN_IFC_DB building=' + out.buildingName + ' meta=' + out.record.metaDb.byteLength +
        ' geo=' + out.record.geoDb.byteLength + ' split=true');
      await A._openSplitDbBytes(out.buildingName + '_meta.db', new Uint8Array(out.record.metaDb), new Uint8Array(out.record.geoDb));
      return;
    }
    var bytes = out.record.extractedDb || out.record.metaDb;
    if (!bytes) { console.log('§OPEN_IFC_FAIL reason=no_db_bytes split=' + !!out.record.metaDb); return; }
    console.log('§OPEN_IFC_DB building=' + out.buildingName + ' bytes=' + bytes.byteLength + ' split=' + !!out.split);
    await A._openDbBytes(out.buildingName + '.db', new Uint8Array(bytes));
  };

  // bim-compiler prompts/MODELLER_MASTER.md §RVT-OPEN-VIEWER (W-RVT-OPEN): "Open .rvt". ON since §RVT-ROUNDTRIP-TOUR T-G2 (2026-12-16); kill switch:
  // ?rvt=0, or localStorage rvt_off=1 (the owner's switch with no deploy). The reader and the
  // conversion live in rvt_open.js, fetched only when a .rvt is picked; here only the switch, the route, and the YELLOW line that has
  // to survive the reload opening a model does (rvt_open.js keeps it in sessionStorage; shown once, within 15 min).
  A.rvtOpenOn = (function () { var q = new URLSearchParams(location.search).get('rvt'); var off = false; try { off = localStorage.getItem('rvt_off') === '1'; } catch (e) { } return q !== '0' && !off; })();
  A._loadRvtOpen = function() {
    if (A._rvtOpenLoaded) return A._rvtOpenLoaded;
    A._rvtOpenLoaded = new Promise(function(resolve) {
      var sc = document.createElement('script'); sc.src = 'rvt_open.js?v=4c5eca6f';
      sc.onload = function() { resolve(true); };
      sc.onerror = function() { console.warn('§LOAD_FAIL rvt_open.js'); if (A.status) A.status.textContent = 'Could not load the Revit reader'; A._rvtOpenLoaded = null; resolve(false); };
      document.head.appendChild(sc);
    });
    return A._rvtOpenLoaded;
  };
  A._openRvtFiles = function(files) {
    var stub = A._openRvtFiles;
    return A._loadRvtOpen().then(function(ok) { return ok && A._openRvtFiles !== stub ? A._openRvtFiles(files) : undefined; });
  };
  A._rvtRefuseOff = function(f) {
    console.log('§RVT_OPEN_REFUSE reason=flag_off name=' + f.name + ' bytes=' + f.size);
    if (A.status) A.status.textContent = 'Revit (.rvt) files cannot be opened here yet. Export an IFC from Revit and open that.';
  };
  A._rvtShowPendingYellow = function(where) {
    var raw = null, p = null;
    try { raw = sessionStorage.getItem('rvt_yellow_pending'); sessionStorage.removeItem('rvt_yellow_pending'); } catch (e) { return; }
    if (!raw) return;
    try { p = JSON.parse(raw); } catch (e) { p = null; }
    if (!p || !(Date.now() - p.t < 15 * 60000)) { console.log('§RVT_OPEN_YELLOW_STALE'); return; }
    var el = document.getElementById('rvt-yellow') || document.createElement('div');
    el.id = 'rvt-yellow';
    el.style.cssText = 'position:fixed;left:12px;bottom:12px;max-width:min(720px,90vw);z-index:9000;background:#fff3b0;color:#3a3000;' +
      'border:1px solid #d9b300;border-radius:6px;padding:8px 32px 8px 10px;font:13px/1.4 system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.25)';
    el.textContent = p.text;
    var x = document.createElement('button'); x.textContent = '×'; x.title = 'Close';
    x.style.cssText = 'position:absolute;right:6px;top:4px;border:0;background:none;font-size:16px;cursor:pointer;color:#3a3000';
    x.onclick = function() { el.remove(); };
    el.appendChild(x);
    document.body.appendChild(el);
    if (A._standinNotes || A._refusedStandins) A._rvtYellowStandins();
    console.log('§RVT_OPEN_YELLOW_SHOWN where=' + (where || 'after_reload') + ' stem=' + p.stem + ' chars=' + p.text.length);
  };
  // §RVT-FILM-V3 F6 (prompts/RVT_LANE.md): stand-in boxes are SAID on the card (they are not drawn: viewer/standin_box.js). Streaming knows them only
  // after the card was written, so the note is kept per building and added whenever the card is on screen (now, or when it appears later).
  A._rvtYellowStandins = function(bld, list) {
    if (bld && list) (A._standinNotes || (A._standinNotes = {}))[bld] = list;
    var el = document.getElementById('rvt-yellow'), notes = A._standinNotes || {}, keys = Object.keys(notes).filter(function(k) { return notes[k].length; });
    // §RVT-REFUSE-STANDIN: the refused stand-ins are said in RED on the same card (a fault, not a note)
    var rf = A._refusedStandins || {}, rn = 0; Object.keys(rf).forEach(function(k) { rn += rf[k].n; });
    if (el && rn) {
      var rs = el.querySelector('.rvt-refused') || el.insertBefore(document.createElement('span'), el.querySelector('button'));
      rs.className = 'rvt-refused'; rs.style.color = '#ff5a5a'; rs.style.fontWeight = '600';
      rs.textContent = ' ' + rn + ' element' + (rn === 1 ? ' is' : 's are') + ' NOT drawn: the file holds ' + (rn === 1 ? 'its' : 'their') + ' shape but the reader could not read it (a fault to fix, see the console).';
      console.log('§RVT_REFUSED_STANDIN_CARD refused=' + rn + ' chars=' + rs.textContent.length);
    }
    if (!el || !keys.length) return;
    var n = 0, names = [];
    keys.forEach(function(k) { n += notes[k].length; notes[k].forEach(function(s) { if (names.indexOf(s.name) < 0) names.push(s.name); }); });
    var sp = el.querySelector('.rvt-standins') || el.insertBefore(document.createElement('span'), el.querySelector('button'));
    sp.className = 'rvt-standins';
    sp.textContent = ' ' + n + ' element' + (n === 1 ? ' has' : 's have') + ' no shape in this file and ' + (n === 1 ? 'is' : 'are') + ' not drawn (their boxes would hide the model): ' + names.slice(0, 6).join(', ') + (names.length > 6 ? ', …' : '') + '.';
    console.log('§RVT_YELLOW_STANDINS buildings=' + keys.length + ' standins=' + n + ' chars=' + sp.textContent.length);
  };
  if (new URLSearchParams(location.search).get('db')) setTimeout(function() { A._rvtShowPendingYellow('after_reload'); }, 0);
  // §RVT-ROUNDTRIP-TOUR T-G7 (bim-compiler MODELLER_MASTER — W-RVT-REOPEN): a building opened from a .rvt keeps the reader's Mark / Comments
  // (element_psets, pset RvtSavedParameters); the info panel shows them for the picked element. Any other building: no table rows, nothing shown.
  A._rvtInfo = function(guid) {
    var old = document.getElementById('info-rvt'); if (old) old.remove();
    var rows = [];
    try { rows = A.dbQuery("SELECT name, value FROM element_psets WHERE guid = ? AND pset = 'RvtSavedParameters' ORDER BY name", [guid]); } catch (e) { return null; }
    if (!rows.length) return null;
    var box = document.createElement('div'); box.id = 'info-rvt'; box.style.cssText = 'margin-top:6px;padding-top:4px;border-top:1px solid rgba(255,255,255,.12)';
    box.innerHTML = '<div style="font-size:10px;letter-spacing:.12em;opacity:.65">REVIT (read from the .rvt)</div>' + rows.map(function(r) {
      return '<div data-rvt-info="' + String(r[0]).replace(/"/g, '') + '"><span style="opacity:.7">' + String(r[0]).replace(/</g, '&lt;') + ':</span> <b>' + String(r[1]).replace(/</g, '&lt;') + '</b></div>'; }).join('');
    var P = document.getElementById('info-panel'); if (P) P.appendChild(box);
    var out = {}; rows.forEach(function(r) { out[r[0]] = r[1]; });
    console.log('§RVT_INFO guid=' + String(guid).slice(0, 12) + ' ' + rows.map(function(r) { return r[0] + '=' + JSON.stringify(r[1]); }).join(' '));
    return out;
  };

  // bim-compiler prompts/FILM_UAT_GUIDE.md §5.18 L4: opening a file reloads the Viewer at ?db=…; the iDempiere sign-in context it was opened with (erp, erpUser, erpClient,
  // erpRole, erpOrg, erpWarehouse: config.js LEGACY_ERP_CTX, never the password) is carried across, else › ERP asks for ids nobody knows (measured: the window came up empty).
  A._erpParams = function() {
    var p = new URLSearchParams(location.search), out = '', n = 0;
    ['erp', 'erpUser', 'erpClient', 'erpRole', 'erpOrg', 'erpWarehouse'].forEach(function(k) { var v = p.get(k); if (v != null && v !== '') { out += '&' + k + '=' + encodeURIComponent(v); n++; } });
    if (n) console.log('§OPEN_DB_ERP_CTX carried=' + n);
    return out;
  };
  A.openModelDb = async function() {
    // Native Open… (Chromium FSA). Fallback = hidden <input type=file>.
    if (window.showOpenFilePicker) {
      try {
        var picks = await window.showOpenFilePicker({ multiple: true,
          types: [{ description: 'Building database or IFC' + (A.rvtOpenOn ? ', or a Revit file (trial)' : ''), accept: Object.assign({ 'application/x-sqlite3': ['.db', '.sqlite'], 'application/x-step': ['.ifc'] },
            A.rvtOpenOn ? { 'application/octet-stream': ['.rvt'] } : {}) }] });
        var fsaFiles = [];
        for (var pi = 0; pi < picks.length; pi++) fsaFiles.push(await picks[pi].getFile());
        console.log('§OPEN_PICK mode=fsa n=' + fsaFiles.length + ' name=' + fsaFiles[0].name + ' bytes=' + fsaFiles[0].size);
        if (/\.ifc$/i.test(fsaFiles[0].name)) { await A._openIfcFiles(fsaFiles); return; }
        if (/\.rvt$/i.test(fsaFiles[0].name)) { if (A.rvtOpenOn) await A._openRvtFiles(fsaFiles); else A._rvtRefuseOff(fsaFiles[0]); return; }
        // §BUG 2026-08-29: selecting a meta.db + geo.db pair together used to silently drop everything
        // past fsaFiles[0] — picker return order isn't guaranteed alphabetical-by-role, so "geo.db"
        // (no elements_meta at all) could load ALONE while meta.db (the actual data) was discarded.
        // Detect the pair by name first, before falling into the single-file path.
        var metaFile = fsaFiles.filter(function(f) { return /_meta\.db$/i.test(f.name); })[0];
        var geoFile = fsaFiles.filter(function(f) { return /_geo\.db$/i.test(f.name); })[0];
        if (fsaFiles.length >= 2 && metaFile && geoFile) {
          console.log('§OPEN_PICK_SPLIT meta=' + metaFile.name + ' geo=' + geoFile.name);
          var metaBuf = new Uint8Array(await metaFile.arrayBuffer());
          var geoBuf = new Uint8Array(await geoFile.arrayBuffer());
          await A._openSplitDbBytes(metaFile.name, metaBuf, geoBuf);
          return;
        }
        var buf = await fsaFiles[0].arrayBuffer();
        await A._openDbBytes(fsaFiles[0].name, new Uint8Array(buf));
        return;
      } catch (e) { if (e.name === 'AbortError') { console.log('§OPEN_CANCEL user'); return; } /* fall through */ }
    }
    var input = document.createElement('input'); input.type = 'file'; input.accept = '.db,.sqlite,.ifc' + (A.rvtOpenOn ? ',.rvt' : '');
    input.multiple = true; input.style.display = 'none';
    input.addEventListener('change', async function(){
      if (!input.files.length) return;
      var file = input.files[0];
      console.log('§OPEN_PICK mode=input n=' + input.files.length + ' name=' + file.name + ' bytes=' + file.size);
      if (/\.ifc$/i.test(file.name)) { await A._openIfcFiles(input.files); }
      else if (/\.rvt$/i.test(file.name)) { if (A.rvtOpenOn) await A._openRvtFiles(input.files); else A._rvtRefuseOff(file); }
      else {
        var files2 = Array.prototype.slice.call(input.files);
        var metaFile2 = files2.filter(function(f) { return /_meta\.db$/i.test(f.name); })[0];
        var geoFile2 = files2.filter(function(f) { return /_geo\.db$/i.test(f.name); })[0];
        if (files2.length >= 2 && metaFile2 && geoFile2) {
          console.log('§OPEN_PICK_SPLIT mode=input meta=' + metaFile2.name + ' geo=' + geoFile2.name);
          var metaBuf2 = new Uint8Array(await metaFile2.arrayBuffer());
          var geoBuf2 = new Uint8Array(await geoFile2.arrayBuffer());
          await A._openSplitDbBytes(metaFile2.name, metaBuf2, geoBuf2);
        } else {
          var buf2 = await file.arrayBuffer(); await A._openDbBytes(file.name, new Uint8Array(buf2));
        }
      }
      if (input.parentNode) document.body.removeChild(input);
    });
    document.body.appendChild(input); input.click();
  };

  // §R6a (CPE_4D_PERF_MEM_STUDY.md): a cache HIT alone is not proof the cached blob is still
  // current — cachedFetch used to trust it forever, so a re-uploaded building DB never reached a
  // returning user. Compares a cheap HEAD's ETag/Content-Length against what was stored at cache
  // write time. Fails OPEN on every uncertain path (no stored comparator, network error, timeout,
  // missing headers) — "skip revalidation, trust the cache" is the same behaviour this file had
  // before this function existed, never a regression, only ever a stale-cache correction.
  A._revalidateCache = async function(url, key, cacheDb) {
    var fname = url.split('/').pop();
    var stored;
    try {
      stored = await new Promise(function(resolve) {
        var tx = cacheDb.transaction('revalidation', 'readonly');
        var req = tx.objectStore('revalidation').get(key);
        req.onsuccess = function() { resolve(req.result); };
        req.onerror = function() { resolve(null); };
      });
    } catch (e) { stored = null; }
    if (!stored || (!stored.etag && !stored.contentLength)) {
      console.log(`[S203] §CACHE_REVALIDATE_SKIP url=${fname} reason=no-stored-comparator`);
      return true;
    }
    var controller = new AbortController();
    var timer = setTimeout(function() { controller.abort(); }, 4000);
    var resp;
    try {
      resp = await fetch(url, { method: 'HEAD', signal: controller.signal });
    } catch (e) {
      clearTimeout(timer);
      console.log(`[S203] §CACHE_REVALIDATE_SKIP url=${fname} reason=${e.name === 'AbortError' ? 'timeout' : 'network-fail'}`);
      return true;
    }
    clearTimeout(timer);
    if (!resp.ok) {
      console.log(`[S203] §CACHE_REVALIDATE_SKIP url=${fname} reason=head-status-${resp.status}`);
      return true;
    }
    var liveEtag = resp.headers.get('ETag');
    var liveLen = resp.headers.get('Content-Length');
    if (stored.etag && liveEtag) {
      if (stored.etag === liveEtag) { console.log(`[S203] §CACHE_REVALIDATE_OK url=${fname} etag=match`); return true; }
      console.log(`[S203] §CACHE_REVALIDATE_STALE url=${fname} old=${stored.etag} new=${liveEtag}`);
      return false;
    }
    if (stored.contentLength && liveLen) {
      if (String(stored.contentLength) === String(liveLen)) { console.log(`[S203] §CACHE_REVALIDATE_OK url=${fname} contentLength=match`); return true; }
      console.log(`[S203] §CACHE_REVALIDATE_STALE url=${fname} old=${stored.contentLength} new=${liveLen}`);
      return false;
    }
    console.log(`[S203] §CACHE_REVALIDATE_SKIP url=${fname} reason=no-comparable-header`);
    return true;
  };

  // Augmented Display finding 3: is `url` already in the device's big-file store? Same key rule as cachedFetch, a count() read — no blob is loaded, no network is touched.
  A.cacheHas = async function(url) {
    var key = (window.DbResolve && window.DbResolve.cacheKey) ? window.DbResolve.cacheKey(url, A.PROD_BASE) : url, db = await A.openCacheDB();
    if (!db) return false;
    return new Promise(function(resolve) { try { var r = db.transaction(A.CACHE_STORE, 'readonly').objectStore(A.CACHE_STORE).count(key); r.onsuccess = function() { resolve(r.result > 0); }; r.onerror = function() { resolve(false); }; } catch (e) { resolve(false); } });
  };

  A.cachedFetch = async function(url) {
    // §CACHE_KEY (W-DB-CACHE-KEY — prompts/HISTORY_PERSIST_RECALL.md §VERIFY-FIRST ITEM 1): look the
    // blob up under the CANONICAL key, not the raw url. The landing opens a building with the absolute
    // OCI url and the ERP red pill opens the SAME building with '../buildings/<file>' — keyed raw, the
    // second one missed and re-downloaded 251MB every time. db_resolve.cacheKey folds the production
    // buildings/ set onto one key and leaves dev/deploy paths verbatim. Network still uses the real url.
    const key = (window.DbResolve && window.DbResolve.cacheKey) ? window.DbResolve.cacheKey(url, A.PROD_BASE) : url;
    if (key !== url) console.log(`[S203] §CACHE_KEY url=${url.split('/').pop()} key=${key}`);
    const cacheDb = await A.openCacheDB();
    if (cacheDb) {
      try {
        const cached = await new Promise((resolve, reject) => {
          const tx = cacheDb.transaction(A.CACHE_STORE, 'readonly');
          const req = tx.objectStore(A.CACHE_STORE).get(key);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        });
        if (cached) {
          // §R6a: a cache hit is provisional until revalidated — a STALE verdict falls through to
          // the normal fetch+write path below exactly as a cache miss would.
          var _fresh = await A._revalidateCache(url, key, cacheDb);
          if (_fresh) {
            // §PERF: log a cache hit ONCE per url, not on every call. A per-tick caller (e.g. the
            // dashboard's ad_seed.db read) turned this into 25.8MB-labelled console spam every tick.
            A._cacheHitLogged = A._cacheHitLogged || {};
            if (!A._cacheHitLogged[key]) {
              A._cacheHitLogged[key] = 1;
              console.log(`[S203] §CACHE_HIT ${url.split('/').pop()} size=${(cached.byteLength/1024/1024).toFixed(1)}MB`);
            }
            // Update LRU timestamp on hit
            try { var tx2 = cacheDb.transaction('timestamps', 'readwrite'); tx2.objectStore('timestamps').put(Date.now(), key); } catch(e2) {}
            return cached;
          }
        }
        // §CACHE_KEY_LEGACY (W-DB-CACHE-KEY): profiles that cached BEFORE this fix hold the blob under
        // the raw url. Adopt it in place rather than making every existing user pay one more 251MB
        // download for the privilege of the fix. Re-key is best-effort; if it fails the legacy entry
        // is still found next load.
        if (key !== url) {
          var legacy = await new Promise(function(resolve) {
            try {
              var txL = cacheDb.transaction(A.CACHE_STORE, 'readonly');
              var reqL = txL.objectStore(A.CACHE_STORE).get(url);
              reqL.onsuccess = function() { resolve(reqL.result); };
              reqL.onerror = function() { resolve(null); };
            } catch(e3) { resolve(null); }
          });
          if (legacy) {
            console.log(`[S203] §CACHE_KEY_LEGACY_HIT url=${url.split('/').pop()} size=${(legacy.byteLength/1024/1024).toFixed(1)}MB → re-keying to ${key} (no re-download)`);
            try {
              await new Promise(function(resolve) {
                var txR = cacheDb.transaction([A.CACHE_STORE, 'timestamps'], 'readwrite');
                txR.objectStore(A.CACHE_STORE).put(legacy, key);
                txR.objectStore('timestamps').put(Date.now(), key);
                txR.objectStore(A.CACHE_STORE).delete(url);
                txR.objectStore('timestamps').delete(url);
                txR.oncomplete = function() { console.log(`[S203] §CACHE_KEY_REKEY_OK key=${key}`); resolve(); };
                txR.onerror = function() { resolve(); };
                txR.onabort = function() { console.warn(`[S203] §CACHE_KEY_REKEY_SKIP key=${key} — legacy entry left in place`); resolve(); };
              });
            } catch(e4) {}
            return legacy;
          }
        }
        console.log(`[S203] §CACHE_MISS_READ url=${url.split('/').pop()} — not in IDB, will fetch`);
      } catch(e) { console.log(`[S203] §CACHE_READ_ERR ${e.message}`); }
    } else {
      console.warn('[S203] §CACHE_DB_OPEN_FAIL — IDB unavailable');
    }

    // import:// URLs live only in IndexedDB — no network fallback
    if (url.startsWith('import://')) {
      // §IMPORT_KEY_ALIAS (SEAM-W2 R4): a legacy monolith url (K/extracted, K/library) whose blob was re-keyed to K/v0
      // by ImportKey.importRekey — an old ?db= link, restored tab or pwa_last_db must still open the user's file.
      var _cur = (window.ImportKey && window.ImportKey.currentUrlFor) ? window.ImportKey.currentUrlFor(url) : null;
      if (_cur && _cur !== url && cacheDb) {
        var _aliased = await new Promise(function (resolve) {
          try {
            var txA = cacheDb.transaction(A.CACHE_STORE, 'readonly');
            var reqA = txA.objectStore(A.CACHE_STORE).get(_cur);
            reqA.onsuccess = function () { resolve(reqA.result || null); };
            reqA.onerror = function () { resolve(null); };
          } catch (e) { resolve(null); }
        });
        if (_aliased) { console.log('§IMPORT_KEY_ALIAS url=' + url + ' → ' + _cur); return _aliased; }
      }
      A.status.textContent = 'Imported IFC not found — browser storage was cleared. Please re-import the file.';
      console.log('§IMPORT_CACHE_MISS url=' + url + ' — IDB cleared or quota reclaimed');
      throw new Error('DB not found in cache: ' + url);
    }

    let resp = await fetch(url);
    // §DB_404_OCI_RETRY (W-DB-404-OCI-RETRY): on GH-Pages the building DBs live on OCI (A.PROD_BASE),
    // not the relative buildings/ tree. A stale/relative db url (resumed pwa_last_db, old share link)
    // 404s here — rewrite the failing buildings/<file> to the OCI base and retry ONCE before giving up,
    // so a dead relative link self-heals instead of bricking the viewer boot. Pure decision in db_resolve.js.
    if (!resp.ok && window.DbResolve) {
      var _ociUrl = window.DbResolve.ociRetryUrl(url, A.PROD_BASE);
      if (_ociUrl) {
        console.warn(`[S203] §DB_404_OCI_RETRY status=${resp.status} orig=${url} → ${_ociUrl}`);
        var _ociResp = await fetch(_ociUrl);
        if (_ociResp.ok) { resp = _ociResp; console.log(`[S203] §DB_404_OCI_OK url=${_ociUrl.split('/').pop()}`); }
        else console.warn(`[S203] §DB_404_OCI_FAIL url=${_ociUrl} status=${_ociResp.status}`);
      }
    }
    if (!resp.ok) throw new Error(`Failed to fetch ${url}: ${resp.status}`);
    const contentLength = parseInt(resp.headers.get('Content-Length') || '0', 10);
    let buf;
    if (contentLength > 0 && resp.body) {
      const reader = resp.body.getReader();
      const chunks = []; let received = 0;
      const fileName = url.split('/').pop();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); received += value.length;
        // §S-PROGRESS-META — clamp ≤100%: gzip/transfer-encoding makes Content-Length (compressed)
        // smaller than received (decompressed) bytes, so the raw ratio can exceed 1.0.
        const pct = Math.min(100, Math.round((received / contentLength) * 100));
        if (A.status) A.status.textContent = (typeof _TRL!=='undefined'&&_TRL.ui_downloading_pct||'Downloading {name}... {pct}% ({a}/{b}MB)')   // S226 §R2b
          .replace('{name}',fileName).replace('{pct}',pct).replace('{a}',(received/1024/1024).toFixed(0)).replace('{b}',(contentLength/1024/1024).toFixed(0));
        // drive the visible bar during cachedFetch (meta.db phase), not just the status text
        var _sp = document.getElementById('s-progress');
        if (_sp) _sp.style.width = pct + '%';
      }
      const full = new Uint8Array(received);
      let offset = 0;
      for (const chunk of chunks) { full.set(chunk, offset); offset += chunk.length; }
      buf = full.buffer;
    } else {
      buf = await resp.arrayBuffer();
    }

    if (A._CACHE_WRITE_TIMEOUT_MS == null) A._CACHE_WRITE_TIMEOUT_MS = 60000;   // §CACHE_WRITE_HANG
    // §CACHE_WRITE_HANG_GATE (2026-09-14, found on LTU_AHouse's 761MB DB): the timeout above only
    // helps a write that is genuinely pending on a free event loop. Measured live: on this size, the
    // page's own event loop never ran again either — no setTimeout fired even 8 minutes later — so
    // whatever IndexedDB is doing with a buffer this large (most likely structured-clone
    // serialization of the ArrayBuffer for storage) is blocking the renderer itself, past the point
    // any JS-level recovery can reach. Every building tried today up to 315MB (Hospital) completed
    // its write normally; only LTU's 725.7MB one wedged. Never attempt the put() at all above this
    // size — return the already-downloaded buffer uncached instead of risking the whole load.
    if (A._CACHE_MAX_BLOB_BYTES == null) A._CACHE_MAX_BLOB_BYTES = 400 * 1024 * 1024;
    if (cacheDb && !A._cacheDisabled && !A._bakeOwned && buf.byteLength > A._CACHE_MAX_BLOB_BYTES) {
      console.warn(`[S203] §CACHE_WRITE_SKIP_TOO_LARGE url=${url.split('/').pop()} size=${(buf.byteLength/1024/1024).toFixed(1)}MB` +
        ` max=${(A._CACHE_MAX_BLOB_BYTES/1024/1024).toFixed(0)}MB — put() itself risks wedging the renderer past any JS-level recovery (§CACHE_WRITE_HANG); proceeding uncached`);
    } else if (cacheDb && !A._cacheDisabled && !A._bakeOwned) {
      try {
        // §S260b: LRU evict before write to keep under max entries
        await A._evictOldest(cacheDb);
        // §R6a: store the comparator ALONGSIDE the blob, same transaction — a write and its own
        // freshness marker must never disagree. Profiles stuck on the unversioned-fallback open
        // (VersionError path, §IDB_VERSION_MISMATCH) never got the 'revalidation' store created —
        // guard with objectStoreNames.contains, since listing a non-existent store in
        // db.transaction([...]) throws synchronously and would break the whole write.
        var _hasRevalStore = cacheDb.objectStoreNames.contains('revalidation');
        // One write attempt under `key`. Resolves { ok, name, err } — the abort REASON, not just a
        // boolean, because only ONE class of failure (a genuine quota shortfall) can be helped by
        // throwing other entries away. See §CACHE_EVICT_ONLY_ON_QUOTA below.
        var _attemptWrite = function() {
          return new Promise(function(resolve) {
            var _writeOk = false, _settled = false;
            const stores = _hasRevalStore ? [A.CACHE_STORE, 'timestamps', 'revalidation'] : [A.CACHE_STORE, 'timestamps'];
            const tx = cacheDb.transaction(stores, 'readwrite');
            tx.objectStore('timestamps').put(Date.now(), key);
            if (_hasRevalStore) {
              tx.objectStore('revalidation').put({ etag: resp.headers.get('ETag') || null, contentLength: resp.headers.get('Content-Length') || null }, key);
            }
            const req = tx.objectStore(A.CACHE_STORE).put(buf, key);
            req.onsuccess = function() { _writeOk = true; (A._cachedOk || (A._cachedOk = {}))[url] = true; console.log(`[S203] §CACHE_WRITE_OK url=${url.split('/').pop()} size=${(buf.byteLength/1024/1024).toFixed(1)}MB`); };
            req.onerror = function() {
              console.warn(`[S203] §CACHE_WRITE_ERR url=${url.split('/').pop()} err=${req.error}`);
            };
            function _settle(result) { if (_settled) return; _settled = true; clearTimeout(_hangGuard); resolve(result); }
            tx.oncomplete = function() {
              if (!_writeOk) console.warn('[S203] §CACHE_TX_COMPLETE_BUT_NO_WRITE — data NOT persisted');
              _settle({ ok: _writeOk });
            };
            // Read tx.error. The old handler discarded it and every caller then ASSUMED "quota" —
            // which is how a non-quota abort came to be reported as `quota too small` for months.
            tx.onabort = function() {
              var e = tx.error;
              _settle({ ok: false, name: e ? e.name : '', err: e ? (e.name + ': ' + e.message) : '(tx.error was null)' });
            };
            // §CACHE_WRITE_HANG (2026-09-14, found on LTU_AHouse's 761MB single-file DB,
            // MEP_CLASH_REVEAL_MOVIE.md §128 lane): req.onsuccess firing ("§CACHE_WRITE_OK") only
            // means the individual put() succeeded — it is NOT the same as the transaction
            // committing. Observed live: onsuccess fires, then neither oncomplete nor onabort ever
            // fires again — 15+ minutes, near-zero CPU, no error surfaced. Every caller of
            // cachedFetch awaits it before opening the DB, so a stuck transaction here used to hang
            // the entire load pipeline forever with nothing to blame in the log. Bound the wait: on
            // timeout, best-effort abort the stuck transaction and resolve not-ok so the existing
            // §CACHE_WRITE_UNFIXABLE path below reports it and returns the already-downloaded buffer
            // uncached — the load proceeds; only "instant reload from cache" is lost for this write.
            var _hangGuard = setTimeout(function() {
              console.warn(`[S203] §CACHE_WRITE_TIMEOUT url=${url.split('/').pop()} size=${(buf.byteLength/1024/1024).toFixed(1)}MB` +
                ` after=${A._CACHE_WRITE_TIMEOUT_MS}ms — tx.oncomplete/onabort never fired; proceeding without caching this write`);
              try { tx.abort(); } catch (eAb) {}   // best-effort release; onabort may still fire and no-ops via _settled
              _settle({ ok: false, name: 'timeout', err: 'tx.oncomplete/onabort never fired within ' + A._CACHE_WRITE_TIMEOUT_MS + 'ms' });
            }, A._CACHE_WRITE_TIMEOUT_MS);
          });
        };
        // §CACHE_EVICT_ONLY_ON_QUOTA (bim-compiler 4D_GANTT_TM_REFACTOR.md §5b) — THE DATA-LOSS FIX.
        // This ladder used to force-evict the 4 oldest entries after ANY abort and retry, up to 4
        // times. MEASURED on Hospital: Hospital_geo.db is 239,702,016 bytes and Chrome caps a SINGLE
        // IndexedDB value at 133,169,152 bytes (~127MiB), so its write aborts with
        //   UnknownError: The serialized keys and/or value are too large (size=239702104, max=133169152)
        // — a failure NO amount of eviction can fix. The ladder ran anyway and, with only 2 entries in
        // the store, "drop the 4 oldest" dropped EVERYTHING — including buildings/Hospital_meta.db,
        // the slot the Time Machine had just persisted a user's Gantt edit into. persistDb had
        // correctly reported ok=true and logged §SCHED_PERSIST; the bytes were then deleted out from
        // under it by this loop, and the next reload silently refetched the pristine network copy.
        // So: evict ONLY for QuotaExceededError, the one failure eviction can actually relieve.
        var _res = await _attemptWrite();
        var _ok = _res.ok;
        // §CACHE_EVICT_ONLY_ON_QUOTA_STRICT: require the POSITIVE match before evicting. A blank/
        // missing name — tx.onabort firing with tx.error null, or tx.oncomplete firing with
        // _writeOk still false (neither is provably a quota shortfall) — must default to "leave the
        // cache intact", not fall through to eviction. The previous form
        // (`_res.name && _res.name !== 'QuotaExceededError'`) only excluded ONE named non-quota case
        // and let every UNNAMED failure reach the evict branch below — the same blind-evict-on-any-
        // abort defect §CACHE_EVICT_ONLY_ON_QUOTA was written to retire, just narrowed to a smaller
        // trigger set instead of closed.
        if (!_ok && _res.name === 'QuotaExceededError') {
          for (var _try = 0; !_ok && _try < 4; _try++) {
            var _dropped = await A._evictOldest(cacheDb, 4);
            if (!_dropped) break;                     // nothing left to give up — stop, don't spin
            console.log(`[S203] §CACHE_EVICT_LRU_RETRY attempt=${_try + 1} dropped=${_dropped}`);
            _res = await _attemptWrite();
            _ok = _res.ok;
          }
          if (!_ok) console.warn(`[S203] §CACHE_EVICT_WRITE_FAIL url=${url.split('/').pop()} err=${_res.err || 'unknown'} — still failing after LRU eviction`);
        } else if (!_ok) {
          console.warn(`[S203] §CACHE_WRITE_UNFIXABLE url=${url.split('/').pop()} size=${(buf.byteLength/1024/1024).toFixed(1)}MB` +
            ` err=${_res.err || '(no error name — treated as unfixable, not evicted)'} — eviction cannot help this; cache left INTACT`);
        }
      } catch(e) { console.log(`[S203] §CACHE_WRITE_ERR ${e.message}`); }
    }

    if (!cacheDb || A._cacheDisabled || A._bakeOwned) {
      console.log(`[S203] §CACHE_SKIP url=${url.split('/').pop()} reason=${A._bakeOwned ? 'bake' : (!cacheDb ? 'IDB_unavailable' : 'quota_low')}`);
    }
    return buf;
  };

  // §PATCH-SELFHEAL (Viewer side — ported from the Modeller's proven modeller/patches/ +
  // str_walker_outliner.js _applyPendingPatch convention, same LFS-blocked-until-2026-08-01
  // rationale: a shipped buildings/*.db can be stale relative to a small, real, already-witnessed
  // SQL fix that never crossed the network as a binary commit — VIEWER_FIND_PANEL_ROOM_ACCURACY.md
  // §2b, e.g. buildings/HHS_Office_Federated_extracted.db's spatial_structure). Convention:
  // `buildings/patches/<dbFile>.sql` names its target by the db's own filename (last path segment
  // of `url`), fetched from the SAME directory the db itself was fetched from (so it works whether
  // A.DB_URL is a relative `buildings/X.db` or an absolute OCI/GH-Pages URL). Applied on EVERY
  // load — cache-hit or fresh fetch — since a cached copy may itself predate the fix; the IDB cache
  // always stores the RAW server bytes, only the buffer handed to SQL.Database is patched. Every
  // patch script MUST be idempotent (DELETE-then-INSERT or INSERT OR IGNORE) so a repeat apply on
  // an already-current db is a safe no-op. Best-effort: a missing patch (404, the common case) or
  // any exec failure is swallowed and the ORIGINAL buffer returned untouched — never blocks an open.
  // §PATCH_CHUNK (2026-08-10): a single db.run() over one giant multi-thousand-statement
  // string crashes THIS project's bundled sql-wasm.wasm ("memory access out of bounds") —
  // confirmed live, reproduced in a real headless browser AND in isolation against the exact
  // shipped .wasm binary with a 9,465-statement patch. This is a DIFFERENT WASM build from the
  // npm sql.js package (different byte size, different md5) — a Node-only sql.js verification
  // does not catch this class of bug; only testing against the real bundled binary does. Run
  // in bounded batches instead — statement-aware, not raw-line-count: most lines in every
  // patch file are one complete statement, but at least two existing patches
  // (Terminal_extracted.db.sql, Terminal_meta.db.sql) have a multi-line `CREATE TABLE
  // spatial_structure (...)` — a naive "500 raw lines per batch" split could cut that
  // statement in half if it ever landed on a chunk boundary (it doesn't today, but that's
  // luck, not correctness). Accumulate lines into a statement until one ends in `;`, THEN
  // batch ~500 statements per db.run() — multi-line statements always stay whole.
  // Shared by _applyPendingPatch (pre-load buffer patch) AND navigate_find.js's needle path
  // (same patch applied to the LIVE A.db) — the needle path shipped un-chunked and bricked the
  // whole sql.js heap on Hospital's 9,466-statement patch (every later query, the geo.db load
  // and streaming init all died "memory access out of bounds"). One chunker, both callers.
  A._runSqlChunked = function(db, sql) {
    var rawLines = sql.split('\n');
    var statements = [];
    var stBuf = [];
    for (var li = 0; li < rawLines.length; li++) {
      var ln = rawLines[li];
      if (!ln.trim().length) continue;
      stBuf.push(ln);
      if (/;\s*$/.test(ln)) { statements.push(stBuf.join('\n')); stBuf = []; }
    }
    if (stBuf.length) statements.push(stBuf.join('\n'));  // trailing content with no `;` (comment-only tail, etc.)
    // §OBJ_DICT (NEURO_SYMBOLIC_ORDER_CONTRACT.md §0.8): ALTER TABLE .. ADD COLUMN has no IF NOT EXISTS, so a patch that adds a column is not idempotent by itself.
    // Run each such statement on its own and skip exactly "duplicate column name" (the column is already there = the patch is already applied); any other error still throws.
    // §PATCH_CHUNK_BYTES (bim-compiler prompts/4D_MODEL_INTEGRITY.md §Q.55): a chunk is bounded by BYTES as well as by count. db.run hands the
    // text to the engine through its stack; 500 statements of a generated block (multi-row INSERTs, ~18 KB each) made one 1.5 MB string and
    // the engine died with "memory access out of bounds" — the whole patch rolled back (LTU, measured in node on the shipped engine).
    var CHUNK = 500, CHUNK_BYTES = 262144, batch = [], batchBytes = 0, chunks = 0, skipped = 0, flush = function() { if (batch.length) { db.run(batch.join('\n')); chunks++; batch = []; batchBytes = 0; } };
    for (var i = 0; i < statements.length; i++) {
      if (/^\s*(--[^\n]*\n\s*)*ALTER\s+TABLE\s+\S+\s+ADD\s+COLUMN\b/i.test(statements[i])) {
        flush();
        try { db.run(statements[i]); chunks++; } catch (e) { if (/duplicate column name/i.test(e && e.message)) skipped++; else throw e; }
      } else { if (batch.length && batchBytes + statements[i].length > CHUNK_BYTES) flush(); batch.push(statements[i]); batchBytes += statements[i].length; if (batch.length >= CHUNK) flush(); }
    }
    flush();
    if (skipped) console.log('§PATCH_ADDCOL_SKIP ' + skipped + ' ALTER .. ADD COLUMN already applied (idempotent re-apply)');
    return { statements: statements.length, chunks: chunks };
  };

  // §LIGHT_FIELD_PATCH (bim-compiler PHOTOREAL_STILL_RENDER.md, red1 2026-09-29 "can the initial glass data be injected into the DB
  // ... so my own testing will be faster"): the §LIGHT_FIELD_DB row (light_field_cache: zone grid + sky / ground field + Z26 glass
  // table, gzip) ships as an optional BINARY sidecar patches/<db>.lightfield.bin, baked headless per light-code version (its key is
  // the light_zones.js hash; primeDb ignores a stale row). Format 'LFP1' + u32 header length + JSON header {key,bld,fp,bytes,
  // raw_bytes,created} + the gzip blob, inserted with a prepared statement: derived data, not a hand-written SQL patch (a multi-MB
  // hex literal is what the bundled sql-wasm cannot take, and SQLite || turns blobs into text). 404 = nothing to add (logged).
  // §FILM_FIELD_BY_BUILDING (bim-compiler prompts/ALTC_FOUNDATION.md "§FILM_INHERIT"): a film opens its PATH db (HospitalAjaibPath.db,
  // Hospital_silent.db) — that file name has no sidecar, the baked field is keyed on the building's own db (patches/Hospital_meta.db
  // .lightfield.bin). §POC_BAKE measured §LIGHT_FIELD_PATCH none (404) + §LIGHT_FIELD_DB skip reason=no-table on the film. So, when the
  // opened db has no light_field_cache row, look the sidecar up by BUILDING (A.activeBuilding) and put the row into the live A.db
  // before LightZones.primeDb reads it. Same LFP1 container as _applyLightFieldPatch; light_zones.js still checks key (its code hash)
  // and fp (geometry) — a sidecar for other geometry is rejected there and the build runs as before. light_zones.js is NOT edited
  // (an edit re-keys every baked sidecar).
  // §PREBAKE (bim-compiler prompts/ALTC_FOUNDATION.md "§PREBAKE spec"): pure-data setup results cached per db in
  // patches/<db>.prebake.json (load-path shot PB1, window sides PB2). Loaded once, never blocks; each consumer checks its own key
  // and falls back to computing. A._prebakeOut collects what this session COMPUTED (cli_silent_bake.js --write-prebake saves it).
  A._prebakeFnv = function (str) { var h = 0x811c9dc5; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16) + ':' + str.length; };
  A._prebake = null; A._prebakeOut = {};
  A._loadPrebake = async function() {
    var t0 = performance.now();
    try {
      if (/[?&]prebake=0/.test(location.search)) { console.log('§PREBAKE sidecar ignored (&prebake=0)'); return; }
      var url = A.DB_URL || ''; if (!url) { console.log('§PREBAKE sidecar skip (no DB_URL)'); return; }
      var dir = url.slice(0, url.lastIndexOf('/') + 1), own = url.slice(url.lastIndexOf('/') + 1).split('?')[0], u = dir + 'patches/' + own + '.prebake.json';
      var r = await fetch(u); if (!r.ok) { console.log('§PREBAKE sidecar none ' + own + ' (' + r.status + ')'); return; }
      var j = await r.json();
      if (!j || j.v !== 1 || typeof j !== 'object') { console.warn('§PREBAKE sidecar bad format ' + u); return; }
      A._prebake = j;
      console.log('§PREBAKE sidecar loaded ' + own + ' parts=[' + Object.keys(j).filter(function (k) { return k !== 'v' && k !== 'created'; }).join(',') + '] created=' + j.created + ' ms=' + Math.round(performance.now() - t0));
    } catch (e) { A._prebake = null; console.warn('§PREBAKE sidecar failed ' + (e && e.message) + ' — computing as usual'); }
  };
  // merged with the loaded sidecar: parts served from it are kept, parts computed this session replace theirs (never drop a part)
  A._prebakeRecord = function () { var o = { v: 1, created: new Date().toISOString() }, n = 0;
    if (A._prebake) Object.keys(A._prebake).forEach(function (k) { if (k !== 'v' && k !== 'created') o[k] = A._prebake[k]; });
    Object.keys(A._prebakeOut || {}).forEach(function (k) { o[k] = A._prebakeOut[k]; n++; }); return n ? JSON.stringify(o) : null; };
  A._lightFieldByBuilding = async function() {
    var t0 = performance.now();
    try {
      if (!A.db) return;
      var has = A.db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='light_field_cache'");
      if (has && has[0] && has[0].values.length) return;
      for (var w = 0; !A.activeBuilding && w < 40; w++) await new Promise(function (r) { setTimeout(r, 250); });
      var bld = A.activeBuilding, url = A.DB_URL || '';
      if (!bld || !url) { console.log('§LIGHT_FIELD_BY_BUILDING skip bld=' + bld + ' url=' + (url ? 'yes' : 'none')); return; }
      var dir = url.slice(0, url.lastIndexOf('/') + 1), own = url.slice(url.lastIndexOf('/') + 1).split('?')[0];
      var names = [bld + '_meta.db', bld + '_extracted.db'].filter(function (n) { return n !== own; });
      for (var i = 0; i < names.length; i++) {
        var u = dir + 'patches/' + names[i] + '.lightfield.bin', r = await fetch(u); if (!r.ok) continue;
        var ab = await r.arrayBuffer(), dv = new DataView(ab);
        if (ab.byteLength < 8 || String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'LFP1') { console.warn('§LIGHT_FIELD_BY_BUILDING bad magic ' + u); continue; }
        var hl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 8, hl))), blob = new Uint8Array(ab, 8 + hl);
        if (blob.byteLength !== H.bytes) { console.warn('§LIGHT_FIELD_BY_BUILDING blob ' + blob.byteLength + ' != header ' + H.bytes); continue; }
        A.db.run("CREATE TABLE IF NOT EXISTS light_field_cache (key TEXT, bld TEXT, fp TEXT, bytes INTEGER, raw_bytes INTEGER, blob BLOB, created TEXT)");
        var st = DictSave.prepare(A.db, 'insert', 'light_field_cache', ['key', 'bld', 'fp', 'bytes', 'raw_bytes', 'blob', 'created']); st.run([H.key, H.bld, H.fp, H.bytes, H.raw_bytes, blob, H.created]); st.free();
        console.log('§LIGHT_FIELD_BY_BUILDING found bld=' + bld + ' opened=' + own + ' sidecar=' + names[i] + ' key=' + H.key + ' bytes=' + H.bytes + ' ms=' + Math.round(performance.now() - t0) + ' (row put into the live db; LightZones.primeDb checks key + fp)');
        return;
      }
      console.log('§LIGHT_FIELD_BY_BUILDING none bld=' + bld + ' opened=' + own + ' tried=' + names.join(',') + ' ms=' + Math.round(performance.now() - t0));
    } catch (e) { console.warn('§LIGHT_FIELD_BY_BUILDING failed ' + (e && e.message)); }
  };
  // §PATCH_QTO (prompts/FIND_ASK_ANSWERS.md §K.1) — the main <db>.sql patch is applied exactly as
  // before; THEN an optional, separately-owned <db>.qto.sql (the building's own cost rows, copied from
  // its live _extracted.db — split-mode _meta.db never carried qto_cache). Independent: a missing main
  // patch does not skip the cost patch, a missing cost patch changes nothing.
  // §A1 (prompts/CODE_HYGIENE_REVIEW_2026-11.md): ONE open, ONE export for the whole patch chain. Order and skip rules are
  // exactly the old three-step chain: main .sql -> .lightfield.bin (reached if main was 404 or applied; a main FAILURE skips
  // it) -> .qto.sql (independent). All payloads are fetched first (no DB), then patches are applied inside a single
  // sql.js Database, each wrapped in a SAVEPOINT so a failing patch is rolled back without losing the earlier ones and without
  // a re-open. No applicable patch => the original buffer is returned untouched, opens=0.
  A._applyPendingPatch = async function(buf, url) {
    var dir = url.slice(0, url.lastIndexOf('/') + 1);
    var dbFile = url.slice(url.lastIndexOf('/') + 1).split('?')[0];
    var patchUrl = dir + 'patches/' + dbFile + '.sql', lfUrl = dir + 'patches/' + dbFile + '.lightfield.bin', qUrl = dir + 'patches/' + dbFile + '.qto.sql';
    var P = { main: null, lf: null, qto: null };
    // ── phase 1: fetch only (no DB, no logs except main's, which precede everything as before)
    try {
      console.log('§DB_LOAD_STEP patch-fetch ' + patchUrl);
      var r = await fetch(patchUrl);
      console.log('§DB_LOAD_STEP patch-response status=' + r.status);
      P.main = r.ok ? { text: await r.text() } : { none: r.status };
    } catch (e) { P.main = { err: e }; }
    try { var r2 = await fetch(lfUrl); P.lf = r2.ok ? { ab: await r2.arrayBuffer() } : { none: r2.status }; } catch (e) { P.lf = { err: e }; }
    try { var r3 = await fetch(qUrl); P.qto = r3.ok ? { text: await r3.text() } : { none: r3.status }; } catch (e) { P.qto = { err: e }; }
    // ── phase 2: lazy single open
    var SQLFactory = A._SQL || window.SQL || window._SQL_CACHED;   // viewer caches the sql.js factory as A._SQL (streaming.js)
    var db = null, opens = 0, nApplied = 0, done = [], bytesIn = buf.byteLength;
    var ensure = function() { if (!db) { db = new SQLFactory.Database(new Uint8Array(buf)); opens++; } return db; };
    // run fn inside a savepoint; true = applied, {err} = rolled back. If the rollback itself fails (a patch that
    // COMMITs/RELEASEs its own transaction), recover by re-opening from the untouched input and replaying the winners.
    var step = function(fn) {
      try { ensure().run('SAVEPOINT a1_patch'); var res = fn(db); db.run('RELEASE a1_patch'); done.push(fn); nApplied++; return { ok: true, res: res }; }
      catch (e) {
        if (!db) return { err: e };   // the open itself failed
        try { db.run('ROLLBACK TO a1_patch'); db.run('RELEASE a1_patch'); }
        catch (e2) {
          try { db.close(); } catch (e3) {}
          db = null; ensure();
          for (var i = 0; i < done.length; i++) { db.run('SAVEPOINT a1_patch'); done[i](db); db.run('RELEASE a1_patch'); }
        }
        return { err: e };
      }
    };
    var skipLF = false;
    // main
    if (P.main.err) { console.warn(`[S203] §PATCH_APPLY_FAIL ${url} — using unpatched db`, P.main.err && P.main.err.message); skipLF = true; }
    else if (P.main.none !== undefined) console.log(`[S203] §PATCH_NONE ${dbFile} (${P.main.none})`);
    else if (!SQLFactory) { console.warn(`[S203] §PATCH_APPLY_FAIL ${url} — sql.js factory not loaded yet`); skipLF = true; }
    else {
      var sql = P.main.text, mr = step(function(d) { return A._runSqlChunked(d, sql); });   // §PATCH_CHUNK — see comment above _runSqlChunked
      if (mr.err) { console.warn(`[S203] §PATCH_APPLY_FAIL ${url} — using unpatched db`, mr.err && mr.err.message); skipLF = true; }
      else console.log(`[S203] §PATCH_APPLY ${dbFile} applied (${sql.length} bytes, ${mr.res.statements} statements, ${mr.res.chunks} chunk(s)) from ${patchUrl}`);
    }
    // light field (binary sidecar, see §LIGHT_FIELD_PATCH above)
    if (!skipLF) {
      try {
        if (P.lf.err) throw P.lf.err;
        if (P.lf.none !== undefined) console.log('§LIGHT_FIELD_PATCH none ' + dbFile + ' (' + P.lf.none + ')');
        else {
          var ab = P.lf.ab, dv = new DataView(ab), t0 = performance.now(), H = null, blob = null, bad = null;
          if (ab.byteLength < 8 || String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'LFP1') bad = 'bad magic';
          else if (!SQLFactory) bad = 'sql.js factory not loaded';
          else {
            var hl = dv.getUint32(4, true); H = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 8, hl))); blob = new Uint8Array(ab, 8 + hl);
            if (blob.byteLength !== H.bytes) bad = 'blob ' + blob.byteLength + ' != header ' + H.bytes;
          }
          if (bad) console.warn('§LIGHT_FIELD_PATCH_FAIL ' + (bad === 'sql.js factory not loaded' ? bad : dbFile + ' ' + bad));
          else {
            var lr = step(function(d) {
              d.run("DROP TABLE IF EXISTS light_field_cache"); d.run("CREATE TABLE light_field_cache (key TEXT, bld TEXT, fp TEXT, bytes INTEGER, raw_bytes INTEGER, blob BLOB, created TEXT)");
              var st = DictSave.prepare(d, 'insert', 'light_field_cache', ['key', 'bld', 'fp', 'bytes', 'raw_bytes', 'blob', 'created']); try { st.run([H.key, H.bld, H.fp, H.bytes, H.raw_bytes, blob, H.created]); } finally { st.free(); }
            });
            if (lr.err) throw lr.err;
            console.log('§LIGHT_FIELD_PATCH applied ' + dbFile + ' key=' + H.key + ' bytes=' + H.bytes + ' raw=' + H.raw_bytes + ' created=' + H.created + ' ms=' + Math.round(performance.now() - t0) + ' from ' + lfUrl);
          }
        }
      } catch (e) { console.warn('§LIGHT_FIELD_PATCH_FAIL ' + dbFile + ' — ' + (e && e.message)); }
    }
    // §PATCH_QTO (prompts/FIND_ASK_ANSWERS.md §K.1) — optional, separately-owned <db>.qto.sql (the building's own cost rows,
    // copied from its live _extracted.db — split-mode _meta.db never carried qto_cache). Independent of the main patch.
    if (P.qto.err) console.warn('§PATCH_QTO_FAIL ' + url + ' — using db without the cost patch', P.qto.err && P.qto.err.message);
    else if (P.qto.none !== undefined) console.log('§PATCH_QTO_NONE ' + dbFile + ' (' + P.qto.none + ')');
    else if (!SQLFactory) console.warn('§PATCH_QTO_FAIL ' + url + ' — sql.js factory not loaded yet');
    else {
      var qsql = P.qto.text, qr = step(function(d) {
        var ch = A._runSqlChunked(d, qsql), n = 0; try { n = d.exec('SELECT count(*) FROM qto_cache')[0].values[0][0]; } catch (e) { n = -1; }
        return { ch: ch, n: n };
      });
      if (qr.err) console.warn('§PATCH_QTO_FAIL ' + url + ' — using db without the cost patch', qr.err && qr.err.message);
      else console.log('§PATCH_QTO ' + dbFile + ' applied (' + qr.res.ch.statements + ' statements) qto_cache rows=' + qr.res.n + ' from ' + qUrl);
    }
    // ── ONE export
    var out = buf, exports = 0;
    if (db) {
      if (nApplied) { out = db.export().buffer; exports = 1; }
      db.close();
    }
    console.log('§PATCH_CHAIN opens=' + opens + ' exports=' + exports + ' patches=' + nApplied + ' bytesIn=' + bytesIn + ' bytesOut=' + out.byteLength);
    return out;
  };

  // §NOGEO_COMPOSE (2026-08-09, prompts/4D_SCHEDULE_PERFECTION.md) — ONE shared function, ONE
  // trigger (called from streaming.js right after `A.db = new SQL.Database(...)`, both load
  // paths — this covers an OCI sample load, a fresh drop-your-own-IFC import, and reopening a
  // previously-imported building from bim_ootb_imports IndexedDB alike, since all three build
  // `A.db` through this exact same streaming.js code, confirmed by reading it (import:// URLs
  // route through A.cachedFetch → the same `new SQL.Database()` lines as any OCI URL). There used
  // to be a SECOND copy of this logic in import_worker.js, running at import time instead of load
  // time — dropped; redundant once every load (including the first one right after an import)
  // goes through this one function anyway.
  //
  // A geometry-less element is often an IFC aggregate-parent container (IfcCurtainWall/IfcStair/
  // IfcRoof — no own Representation; real geometry lives on its IfcRelAggregates children). The
  // real parent→child GUID pairs (IfcRelAggregates, nothing computed) live in one of two tables
  // depending on where this DB came from: `rel_aggregates` (server-side
  // DAGCompiler/python/extractIFCtoDB.py, AGGREGATES-only — already written for any current
  // extraction, missing only from older-vintage shipped DBs, backfilled per-building via a tiny
  // relationship-only patch, buildings/patches/*.sql, no computed values) or `bom_tree`
  // (client-side import_worker.js, §S267 — mixed VOIDS/FILLS/AGGREGATES via `rel_type`, filtered
  // to AGGREGATES here). Same real relationship fact either way; the compose algorithm itself is
  // one copy, not two.
  //
  // Runs on the in-memory sql.js db ONLY — never writes back to the fetched buffer or the served
  // file/OCI. Guards: never touches a guid that already has a real transform (the ghost set is
  // built from a LEFT JOIN ... WHERE t.guid IS NULL, and the INSERT is OR IGNORE besides); a ghost
  // with no geometric children found stays a ghost, named in the §NOGEO_COMPOSE_UNRESOLVED log
  // rather than silently falling through to time_machine.js's §4D_NOGEO project-end park
  // unlabeled. Fixpoint over passes for multi-level aggregates (a composed parent can itself feed
  // a higher-level parent on a later pass).
  //
  // Every row this writes is marked `transform_source='composed_aggregate'` — the project's
  // existing provenance convention (see extractIFCtoDB.py's 'void_anchor' rows) — so it stays
  // distinguishable from real extracted geometry later, not just a console log line. Currently
  // shipped DBs (and the fresh-import schema in import_db_builder.js) predate that column, so the
  // ALTER runs here, in-memory, guarded for a DB that already has it.
  A.composeGhostsFromAggregates = function(db) {
    var _t0 = Date.now();
    try {
      try { db.run("ALTER TABLE element_transforms ADD COLUMN transform_source TEXT"); }
      catch (eAlter) { /* column already exists on this db — fine, nothing to do */ }

      var ghostRows = db.exec(
        "SELECT m.guid, m.ifc_class FROM elements_meta m " +
        "LEFT JOIN element_transforms t ON t.guid = m.guid WHERE t.guid IS NULL");
      if (!ghostRows.length) {
        // Paid this LEFT JOIN scan on every load, even for a building with zero ghosts (measured
        // ~30-60ms on Hospital/Terminal's 48k-63k row elements_meta — negligible against the
        // multi-second DB fetch/parse it runs alongside, but logged so that claim is a number,
        // not an assumption, and stays checkable if this table ever grows an order of magnitude).
        console.log(`[S203] §NOGEO_COMPOSE_SKIP no ghosts, ms=${Date.now() - _t0}`);
        return { composed: 0, unresolved: 0 };
      }
      var ghostClass = {};   // guid -> ifc_class; shrinks to the truly-unresolved set below
      ghostRows[0].values.forEach(function(r) { ghostClass[r[0]] = r[1]; });

      var xformByGuid = {};  // guid -> [guid,cx,cy,cz,bx,by,bz]
      var xr = db.exec("SELECT guid,center_x,center_y,center_z,bbox_x,bbox_y,bbox_z FROM element_transforms");
      if (xr.length) xr[0].values.forEach(function(v) { if (v[4] != null) xformByGuid[v[0]] = v; });

      var childrenOf = {};
      var haveTables = db.exec(
        "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('rel_aggregates','bom_tree')");
      var tableNames = haveTables.length ? haveTables[0].values.map(function(r) { return r[0]; }) : [];
      if (tableNames.indexOf('rel_aggregates') >= 0) {
        var ar = db.exec("SELECT parent_guid, child_guid FROM rel_aggregates");
        if (ar.length) ar[0].values.forEach(function(r) {
          (childrenOf[r[0]] = childrenOf[r[0]] || []).push(r[1]);
        });
      }
      if (tableNames.indexOf('bom_tree') >= 0) {
        var bt = db.exec("SELECT parent_guid, child_guid FROM bom_tree WHERE rel_type='AGGREGATES'");
        if (bt.length) bt[0].values.forEach(function(r) {
          (childrenOf[r[0]] = childrenOf[r[0]] || []).push(r[1]);
        });
      }

      var stmt = db.prepare(
        "INSERT OR IGNORE INTO element_transforms " +
        "(guid,center_x,center_y,center_z,rotation_x,rotation_y,rotation_z,bbox_x,bbox_y,bbox_z,transform_source) " +
        "VALUES (?,?,?,?,0,0,0,?,?,?,'composed_aggregate')");
      var composed = 0;
      for (var pass = 0; pass < 10; pass++) {
        var progressed = false;
        for (var guid in ghostClass) {
          var kids = childrenOf[guid] || [];
          var minX = Infinity, minY = Infinity, minZ = Infinity;
          var maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
          var found = 0;
          for (var ki = 0; ki < kids.length; ki++) {
            var v = xformByGuid[kids[ki]];
            if (!v) continue;
            found++;
            if (v[1] - v[4] / 2 < minX) minX = v[1] - v[4] / 2;
            if (v[2] - v[5] / 2 < minY) minY = v[2] - v[5] / 2;
            if (v[3] - v[6] / 2 < minZ) minZ = v[3] - v[6] / 2;
            if (v[1] + v[4] / 2 > maxX) maxX = v[1] + v[4] / 2;
            if (v[2] + v[5] / 2 > maxY) maxY = v[2] + v[5] / 2;
            if (v[3] + v[6] / 2 > maxZ) maxZ = v[3] + v[6] / 2;
          }
          if (!found) continue;
          var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
          var bx = maxX - minX, by = maxY - minY, bz = maxZ - minZ;
          stmt.run([guid, cx, cy, cz, bx, by, bz]);
          xformByGuid[guid] = [guid, cx, cy, cz, bx, by, bz];  // feeds a later pass (multi-level)
          delete ghostClass[guid];
          composed++;
          progressed = true;
        }
        if (!progressed) break;
      }
      stmt.free();

      var unresolvedGuids = Object.keys(ghostClass);
      if (composed) console.log(`[S203] §NOGEO_COMPOSE composed=${composed} ms=${Date.now() - _t0} (aggregate-parent elements, transform_source=composed_aggregate, union bbox of real AGGREGATES children)`);
      if (unresolvedGuids.length) {
        var byClass = {};
        unresolvedGuids.forEach(function(g) { byClass[ghostClass[g]] = (byClass[ghostClass[g]] || 0) + 1; });
        console.log(`[S203] §NOGEO_COMPOSE_UNRESOLVED count=${unresolvedGuids.length} classes=${JSON.stringify(byClass)} (no geometric AGGREGATES children found in rel_aggregates/bom_tree — stays a ghost, falls to time_machine.js's §4D_NOGEO project-end park)`);
      }
      return { composed: composed, unresolved: unresolvedGuids.length };
    } catch (e) {
      console.warn('[S203] §NOGEO_COMPOSE_FAIL', e && e.message);
      return { composed: 0, unresolved: 0 };
    }
  };

  // BLOB → Three.js BufferGeometry (optional precomputed normals BLOB)
  // §WIND_FLIP baked table (patch SQL geometry_wind_flip, rule-checked): hash -> flipped-edge count; null = absent / other rule
  A._windTableGet = function() {
    if (A._windTable !== undefined) return A._windTable; A._windTable = null;
    try { var R = window.WindFlip && A.db && A.db.exec("SELECT geometry_hash, conflict_edges, rule FROM geometry_wind_flip");
      if (R && R[0]) { var m = new Map(), ok = false; R[0].values.forEach(function (r) { if (r[0] === '__census__') ok = (r[2] === window.WindFlip.RULE); else m.set(r[0], r[1]); });
        if (ok) A._windTable = m; console.log('§WIND_FLIP table ' + (ok ? 'used rows=' + m.size : 'IGNORED (rule mismatch or no census row)')); }
    } catch (e) { /* no table: live count */ }
    return A._windTable;
  };
  A.blobToGeometry = function(vBlob, fBlob, nBlob, knownFlip, silMode) {   // silMode: undefined = stream rule · 'replay' = refine, no budget · 'skip' (WI-1 §MC_SLOT)
    try {
      const vArr = new Float32Array(vBlob.buffer, vBlob.byteOffset, vBlob.byteLength / 4);
      const fArr = new Uint32Array(fBlob.buffer, fBlob.byteOffset, fBlob.byteLength / 4);

      if (vArr.length < 9 || fArr.length < 3) return null;

      const positions = new Float32Array(vArr.length);
      for (let i = 0; i < vArr.length; i += 3) {
        positions[i]     = vArr[i];
        positions[i + 1] = vArr[i + 2];
        positions[i + 2] = -vArr[i + 1];
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      // §IDX16 (2026-08-30) — the per-element build site. The merged path got this first, and the
      // witness caught that it was the WRONG one to fix alone: 300 of 448 Clinic geometries were
      // still Uint32 while addressing fewer than 65,536 vertices, so the saving measured 0.0 MB.
      // MEASURED on Terminal (§MEM_PROBE): index = 71.8 MB of a 469 MB geometry footprint against a
      // 1,226 MB heap. Guard is exact — vertex count, from the buffer just built — so a geometry
      // that genuinely needs 32-bit keeps it and an index can never be truncated.
      var _vCount = positions.length / 3, _fIdx = fArr;
      if (_vCount < 65536 && !(fArr instanceof Uint16Array)) {
        _fIdx = new Uint16Array(fArr.length);
        for (var _fi = 0; _fi < fArr.length; _fi++) _fIdx[_fi] = fArr[_fi];
      }
      geo.setIndex(new THREE.BufferAttribute(_fIdx, 1));
      // §WIND_FLIP (bim-compiler PHOTOREAL_STILL_RENDER.md "§WIND_FLIP — SPEC", 2026-10-02): flipped-winding edges per geometry
      // (rule in wind_flip.js). MEASURED: Clinic 748 / 3,126 FRONT_SIDE-class elements carry them (the 92 mm partitions: one face
      // wound like the other -> culled from one side, the wall invisible; red1 …881490077), Hospital 3 / 37,249. streaming.js gives a
      // bucket holding one DoubleSide. knownFlip = the baked geometry_wind_flip value (patch SQL) -> no live count.
      if (A && A._windFlip !== false && !/[?&]windflip=0/.test(location.search)) {
        A._windStat = A._windStat || { geos: 0, flagged: 0, edges: 0, ms: 0, baked: 0 };
        var _wf;
        if (knownFlip != null) { _wf = knownFlip; A._windStat.baked++; }
        else if (window.WindFlip) { var _wt0 = performance.now(); _wf = window.WindFlip.count(positions, fArr); A._windStat.ms += performance.now() - _wt0; }
        if (_wf != null) { geo.userData.windFlip = _wf; A._windStat.geos++; if (_wf) { A._windStat.flagged++; A._windStat.edges += _wf; } }
      }
      if (nBlob && nBlob.byteLength >= 12) {
        // Precomputed normals — apply same Y↔Z swap as positions
        const nArr = new Float32Array(nBlob.buffer, nBlob.byteOffset, nBlob.byteLength / 4);
        const normals = new Float32Array(nArr.length);
        for (let i = 0; i < nArr.length; i += 3) {
          normals[i]     = nArr[i];
          normals[i + 1] = nArr[i + 2];
          normals[i + 2] = -nArr[i + 1];
        }
        geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
        if (A) { A._normalsPrecomputed = (A._normalsPrecomputed || 0) + 1; }
      } else {
        geo.computeVertexNormals();
        if (A) { A._normalsComputed = (A._normalsComputed || 0) + 1; }
      }
      // §DUCT_SILHOUETTE — the ONE choke point every streamed element passes through, and the only
      // place refinement can happen: both batch paths in streaming.js size their BatchedMesh from
      // `item.geo` at flush time (:2055 totalVerts, :2412 rv/ri reservation), so a geometry that is
      // already refined HERE is reserved for correctly with no batch change at all. Refining after
      // the batch is built is impossible — the slot's vertex range is fixed.
      // Declines silently and leaves `geo` untouched for everything that does not qualify, which is
      // the overwhelming majority; see viewer/silhouette_refine.js for the gate and W-DUCT-SIL for
      // the proof that a non-curve surface is not moved.
      // §P3 SPEC 2 (bim-compiler MOBILE_PERF): not on a phone — outline-only refinement (+ vertices) cost ~0.3 s at
      // CPU 4x before the first frame, and it cannot run later (the batch slot is sized here). Shading is untouched.
      if (window.SilhouetteRefine && !(window._caps && window._caps.phone) && silMode !== 'skip') {
        try { if (window.SilhouetteRefine.refineGeometry(geo, THREE, silMode === 'replay' ? { replay: true } : undefined)) geo.userData.silRefined = true; } catch (e) { /* never block a load */ }
      } else if (window.SilhouetteRefine && !window.__silSkipLogged) { window.__silSkipLogged = true; console.log('§DUCT_SILHOUETTE_SKIP phone'); }
      geo.computeBoundingSphere();
      // §S258: BVH deferred — don't build during streaming (86K builds = ~9s lag).
      // acceleratedRaycast falls back to normal raycast when boundsTree is absent.
      // BVH built lazily in background after streaming completes (see streaming.js).
      return geo;
    } catch (e) {
      return null;
    }
  };

  // Resize handler
  A._onResize = () => {
    A.camera.aspect = window.innerWidth / window.innerHeight;
    A.camera.updateProjectionMatrix();
    A.renderer.setSize(window.innerWidth, window.innerHeight);
    // §S277c: Resize EffectComposer
    if (A._composer) A._composer.setSize(window.innerWidth, window.innerHeight);
    if (A._ssaoPass) { A._ssaoPass.width = window.innerWidth; A._ssaoPass.height = window.innerHeight; }
    // §BLANK_IDLE: setSize() reallocates+CLEARS the WebGL drawing buffer. With the §IDLE-PARK
    // self-parking loop, a resize while parked leaves a cleared (blank) buffer until the next
    // pointer/wheel/key. markDirty() draws ONE frame at the new size; the gate re-parks at 0
    // GPU frames immediately after — idle-CPU savings untouched. (cf. webglcontextrestored:352)
    if (A.markDirty) A.markDirty();
  };
  window.addEventListener('resize', A._onResize);

  // ══════════════════════════════════════════════════════════════
  // S251: Key Sequence Engine + Command Palette + Panel Focus
  // Implementing S251_keyboard_modes.md — Witness: W-KBD
  // ══════════════════════════════════════════════════════════════

  // §1 — Sequence engine: buffer + debounce for multi-key shortcuts (SC, SU, etc.)
  var _seq = '';
  var _seqTimer = null;
  var _SEQ_MS = 600;

  // §RP-ZOOM-TIER — global "+ / −" context-zoom stepper (keyboard; consistent everywhere so users
  // build muscle memory). A feature PUBLISHES an ordered stack of framing thunks via
  // window.zoomTierSet (tightest→widest); "+" steps OUT a context ring, "−" steps IN. With no
  // stack (general context) +/− fall back to a plain camera dolly, so the keys ALWAYS do the same
  // gesture. Owner = scene.js (camera-level global); consumers call the window.* fns — same
  // convention as the other shortcuts (behaviour in owner, _shortcuts just dispatches).
  function _zoomStep(dir) {                          // +/- = standard zoom in/out (dolly to target)
    if (!A.camera || !A.controls || typeof THREE === 'undefined') return;
    var off = A.camera.position.clone().sub(A.controls.target);
    off.multiplyScalar(dir > 0 ? 0.8 : 1.25);        // + = in (closer), − = out (farther)
    A.camera.position.copy(A.controls.target.clone().add(off));
    A.controls.update();
    if (A.markDirty) A.markDirty();
    console.log('§ZOOM dir=' + dir + ' ' + (dir > 0 ? 'in' : 'out'));
  }

  // §CAM_MOVE (bim-ootb NLP_GUIDED_CATEGORIES.md "Talk camera MOTION"): the spoken camera words move the view CONTINUOUSLY until stopped.
  // zoom in / out · rotate left / right (20°/s) and up / down (15°/s) · move = 15 % of the view height per second. The VIEW goes the way said.
  // It ends by itself (CAM_MAX_MS, a limit, a touch of the model, walking, flying) so a missed "stop" never loses the building.
  var _cm = null, _cmTouch = false, CAM_MAX_MS = 12000;
  function _camApply(family, dir, dt) {
    var off = A.camera.position.clone().sub(A.controls.target), d = off.length();
    if (family === 'zoom') {
      var next = d * Math.pow(0.75, dir === 'in' ? dt : -dt), lim = Math.max(1, Math.min(A.controls.maxDistance || 20000, next));
      A.camera.position.copy(A.controls.target).add(off.setLength(lim));
      return lim === next;
    }
    if (family === 'rotate') {
      if (dir === 'left' || dir === 'right') { off.applyAxisAngle(A.camera.up.clone().normalize(), (dir === 'left' ? -1 : 1) * Math.PI / 9 * dt); A.camera.position.copy(A.controls.target).add(off); return true; }
      var s = new THREE.Spherical().setFromVector3(off), phi = s.phi + (dir === 'up' ? -1 : 1) * Math.PI / 12 * dt;   // view up = the camera climbs
      s.phi = Math.max(0.05, Math.min(Math.PI - 0.05, phi)); A.camera.position.copy(A.controls.target).add(off.setFromSpherical(s));
      return s.phi === phi;
    }
    A.camera.updateMatrixWorld();
    var len = 0.15 * 2 * d * Math.tan((A.camera.fov || 60) * Math.PI / 360) * dt;
    var axis = new THREE.Vector3().setFromMatrixColumn(A.camera.matrixWorld, dir === 'up' || dir === 'down' ? 1 : 0).multiplyScalar((dir === 'left' || dir === 'down' ? -1 : 1) * len);
    A.camera.position.add(axis); A.controls.target.add(axis);
    return true;
  }
  A.camMoving = function() { return _cm ? { family: _cm.family, dir: _cm.dir } : null; };
  A.camMoveStop = function(why) {
    if (!_cm) return false;
    cancelAnimationFrame(_cm.raf);
    console.log('§CAM_MOVE stop ' + _cm.family + ' ' + _cm.dir + ' why=' + (why || 'stop') + ' s=' + ((performance.now() - _cm.t0) / 1000).toFixed(1));
    _cm = null;
    return true;
  };
  A.camMove = function(family, dir) {
    if (!A.camera || !A.controls || typeof THREE === 'undefined') return false;
    A.camMoveStop('change');
    A._camFlyId = (A._camFlyId || 0) + 1;   // a spoken move wins over a clash flight still running
    if (!_cmTouch && A.canvas) { A.canvas.addEventListener('pointerdown', function() { A.camMoveStop('touch'); }, true); _cmTouch = true; }
    var me = _cm = { family: family, dir: dir, t0: performance.now(), last: performance.now(), raf: 0 };
    console.log('§CAM_MOVE start ' + family + ' ' + dir);
    (function frame() {
      me.raf = requestAnimationFrame(function() {
        if (_cm !== me) return;
        var now = performance.now(), dt = Math.min(0.5, (now - me.last) / 1000); me.last = now;
        if (A.walkModeActive) return A.camMoveStop('walk');
        if (A.flyActive) return A.camMoveStop('fly');
        var free = _camApply(family, dir, dt);
        A.controls.update();
        if (A.markDirty) A.markDirty();
        if (!free) return A.camMoveStop('limit');
        if (now - me.t0 >= CAM_MAX_MS) return A.camMoveStop('time');
        frame();
      });
    })();
    return true;
  };

  // ══════════════════════════════════════════════════════════════
  // ROOM_CYCLE_HOME_SHORTCUTS.md — plain R cycles to progressively smaller rooms by real area;
  // plain Home resets the cycle + fits a tight exterior view. Fully independent of Alt+C
  // Cinema/MaxQ (no shared state, never calls startMaxQualityOrbit/startCinemaOrbit).
  // ══════════════════════════════════════════════════════════════
  var _roomCycleList = null;   // [{guid,area,name,cx,cy,cz,sx,sy}] sorted area DESC — IFC-space centers
  var _roomCycleIdx = -1;      // -1 = fresh/reset; 0 = largest; clamps at list.length-1
  var _roomCycleBld = null;    // building the list was built for — a building switch forces a rebuild

  // "Largest" per ROOM_CYCLE_HOME_SHORTCUTS.md §Spec: SUM(size_x*size_y) GROUP BY room_guid over
  // spatial_structure (existing columns — no schema change), excluding SUSPECT_* (compiler's own
  // low-confidence flag, same filter class as Alt+C's §CINEMA_SPACE_ENCLOSED_SKIP). `room_guid` is
  // only present after room_walker.js's writeRooms() ALTERs it in (§MULTI-RECT compiled rooms) —
  // real/un-compiled IfcSpace data has no such column, same schema-tolerance fallback (bare `guid`)
  // navigate_find.js/room_graph.js/hallway_backbone.js already use everywhere else.
  function _buildRoomAreaList() {
    if (!A.dbQuery) return [];
    var hasRoomGuid = false;
    try {
      var cols = A.dbQuery('PRAGMA table_info(spatial_structure)');
      hasRoomGuid = cols.some(function(c) { return c[1] === 'room_guid'; });
    } catch (e) { /* table missing — rows below will just come back empty */ }
    var rg = hasRoomGuid ? 'room_guid' : 'guid';
    var rows = A.dbQuery(
      'SELECT ' + rg + ' AS rg, SUM(size_x * size_y) AS area FROM spatial_structure ' +
      "WHERE type='IfcSpace' AND " + rg + ' IS NOT NULL ' +
      "AND (predefined_type IS NULL OR predefined_type NOT LIKE 'SUSPECT\\_%' ESCAPE '\\') " +
      'GROUP BY ' + rg + ' ORDER BY area DESC');
    var list = [];
    for (var i = 0; i < rows.length; i++) {
      var guid = rows[i][0], area = rows[i][1];
      if (!guid || !(area > 0)) continue;
      // Primary rect row (§MULTI-RECT: guid === room_guid is the un-suffixed first sub-rect) —
      // its own center/size is the room's anchor position, not an average across sub-rects.
      var pr = A.dbQuery('SELECT name, center_x, center_y, center_z, size_x, size_y ' +
        "FROM spatial_structure WHERE type='IfcSpace' AND guid = ?", [guid]);
      if (!pr.length) continue;
      list.push({ guid: guid, area: area, name: pr[0][0] || guid,
        cx: pr[0][1], cy: pr[0][2], cz: pr[0][3], sx: pr[0][4], sy: pr[0][5] });
    }
    return list;
  }

  // The building's main entrance = the lowest-cz 'exit' node of the room/corridor graph — reused
  // verbatim from tour.js's own entrance pick (never reimplemented, per the spec's Confirmed facts).
  function _graphEntrance(graph) {
    if (!graph || !graph.nodesByGuid) return null;
    var entrance = null;
    for (var k in graph.nodesByGuid) {
      var n = graph.nodesByGuid[k];
      if (n.kind === 'exit' && (!entrance || n.cz < entrance.cz)) entrance = n;
    }
    return entrance ? { cx: entrance.cx, cy: entrance.cy, cz: entrance.cz } : null;
  }

  // A specific room's OWN doorway — any graph edge touching this room's guid that carries a real
  // doorGuid (E1/E2/E4), reusing the door-carrying-room routing tag (bim-ootb#03a6cb7) rather than
  // reinventing door detection. Every such door is registered in graph.nodesByGuid (kind 'doorwp'/
  // 'exit') with its own real measured position — never a storey centroid.
  function _roomOwnDoor(graph, roomGuid) {
    if (!graph || !graph.edges) return null;
    for (var i = 0; i < graph.edges.length; i++) {
      var e = graph.edges[i];
      if (!e.doorGuid) continue;
      if (e.a === roomGuid || e.b === roomGuid) {
        var dn = graph.nodesByGuid && graph.nodesByGuid[e.doorGuid];
        if (dn) return { cx: dn.cx, cy: dn.cy, cz: dn.cz };
      }
    }
    return null;
  }

  // Point the camera at `room` (controls.target = room's own center, per spec) so its view
  // direction leans toward `facing` (entrance for the largest room, own doorway for the rest) —
  // i.e. the camera is positioned on the OPPOSITE side of the room from `facing`, so continuing
  // forward from the camera through the room center points at the facing point's bearing.
  function _faceRoom(room, facing, facingSrc) {
    var roomC3 = A.ifc2three(room.cx, room.cy, room.cz);
    var roomSpan = Math.max(room.sx || 0, room.sy || 0, 4);
    var dist = Math.max(4, roomSpan * 1.5); // same 1.5 fit-margin convention as streaming.js §CAMERA
    var camPos;
    if (facing) {
      var facing3 = A.ifc2three(facing.cx, facing.cy, facing.cz);
      var dx = facing3.x - roomC3.x, dz = facing3.z - roomC3.z;
      var horiz = Math.hypot(dx, dz);
      var ux = horiz > 1e-6 ? dx / horiz : 1, uz = horiz > 1e-6 ? dz / horiz : 0;
      camPos = { x: roomC3.x - ux * dist * 0.6, y: roomC3.y + dist * 0.8, z: roomC3.z - uz * dist * 0.6 };
    } else {
      facingSrc = 'none';
      camPos = { x: roomC3.x + dist * 0.6, y: roomC3.y + dist * 0.8, z: roomC3.z + dist * 0.6 };
    }
    A.camera.position.set(camPos.x, camPos.y, camPos.z);
    A.controls.target.set(roomC3.x, roomC3.y, roomC3.z);
    A.controls.update();
    if (A.markDirty) A.markDirty();
    return facingSrc;
  }

  async function _cycleRoom() {
    if (!A.camera || !A.controls || typeof THREE === 'undefined' || !A.dbQuery) {
      console.log('§ROOM_CYCLE no-op reason=no-engine'); return;
    }
    // Lazy-load the Navigate bundle — A.ensureRooms/A.getRoomGraph live there (78KB saved on first
    // paint; same warm-up pattern effects.js's §CINEMA_ROOMS already uses for the same reason).
    if (typeof A.loadNavigate === 'function' && !A._navigateLoaded) {
      try { await A.loadNavigate(); } catch (e) { console.log('§ROOM_CYCLE loadNavigate_err=' + e.message); return; }
    }
    if (typeof A.ensureRooms === 'function') {
      try { await A.ensureRooms({}); } catch (e) { console.log('§ROOM_CYCLE ensureRooms_err=' + e.message); }
    }
    if (_roomCycleIdx < 0 || _roomCycleBld !== A.activeBuilding) {
      _roomCycleList = _buildRoomAreaList();
      _roomCycleBld = A.activeBuilding;
      _roomCycleIdx = -1;
    }
    if (!_roomCycleList || !_roomCycleList.length) { console.log('§ROOM_CYCLE no-op reason=no-rooms'); return; }
    if (_roomCycleIdx < _roomCycleList.length - 1) _roomCycleIdx++;  // clamp at the smallest, never wrap
    var room = _roomCycleList[_roomCycleIdx];
    var graph = (typeof A.getRoomGraph === 'function') ? A.getRoomGraph() : null;
    var isFirst = _roomCycleIdx === 0;
    // §JUDGMENT-CALL (spec "Out of scope", flagged not user-confirmed): room #2+ faces its OWN
    // doorway rather than the global entrance — falls back to the entrance if the room has no
    // tagged door edge (e.g. an isolated/no-door compiled room) so a facing is still attempted.
    var facing = isFirst ? _graphEntrance(graph) : (_roomOwnDoor(graph, room.guid) || _graphEntrance(graph));
    var facingSrc = isFirst ? 'entrance' : (_roomOwnDoor(graph, room.guid) ? 'own-door' : 'entrance-fallback');
    facingSrc = _faceRoom(room, facing, facing ? facingSrc : 'none');
    console.log('§ROOM_CYCLE press=' + (_roomCycleIdx + 1) + ' guid=' + room.guid +
      ' area=' + room.area.toFixed(1) + ' name=' + room.name + ' facing=' + facingSrc);
  }

  // Fit the camera to a TIGHT (zero-margin) exterior view of the whole building's
  // element_transforms bbox — byte-identical elevation/azimuth ratio (0.6,0.8,0.6) and buildingCentres
  // target as the initial-load §CAMERA framing (streaming.js, confirmed via grep before copying),
  // just with the padding multiplier dropped from 1.5 to 1.0 (the 80m floor is a degenerate-envelope
  // safety clamp, not "margin", so it stays).
  function _homeFillFrame() {
    if (!A.camera || !A.controls || !A.dbQuery || typeof THREE === 'undefined') {
      console.log('§ROOM_HOME no-op reason=no-engine'); return;
    }
    var bboxQ = A.dbQuery(A._hasBbox
      ? 'SELECT MAX(bbox_x), MAX(bbox_y), MAX(bbox_z), MIN(center_x), MAX(center_x), MIN(center_y), MAX(center_y), MIN(center_z), MAX(center_z) FROM element_transforms'
      : 'SELECT NULL, NULL, NULL, MIN(center_x), MAX(center_x), MIN(center_y), MAX(center_y), MIN(center_z), MAX(center_z) FROM element_transforms');
    var envW = 500, envD = 500, envH = 100;
    if (bboxQ.length > 0 && bboxQ[0][3] != null) {
      var xMin = bboxQ[0][3], xMax = bboxQ[0][4], yMin = bboxQ[0][5], yMax = bboxQ[0][6], zMin = bboxQ[0][7], zMax = bboxQ[0][8];
      envW = xMax - xMin; envD = yMax - yMin; envH = zMax - zMin;
    }
    if (envW < 1 && A.buildingCentres && Object.keys(A.buildingCentres).length > 0) {
      var bc0 = Object.values(A.buildingCentres)[0];
      envW = Math.max(50, Math.sqrt(bc0.count) * 2); envD = envW; envH = envW * 0.5;
    }
    var envelope = Math.max(envW, envD, envH);
    var dist = Math.max(80, envelope * 1.0);  // §ZERO_MARGIN: was envelope*1.5 at load time
    var firstBc = (A.buildingCentres && Object.keys(A.buildingCentres).length) ? Object.values(A.buildingCentres)[0] : null;
    var ctr = firstBc ? A.ifc2three(firstBc.ix, firstBc.iy, firstBc.iz) : A.ifc2three(0, 0, 0);
    A.camera.position.set(ctr.x + dist * 0.6, ctr.y + dist * 0.8, ctr.z + dist * 0.6);
    A.controls.target.set(ctr.x, ctr.y, ctr.z);
    A.controls.update();
    if (A.markDirty) A.markDirty();
    console.log('§ROOM_HOME reset=cycle+frame bbox=' + envW.toFixed(0) + 'x' + envD.toFixed(0) + 'x' + envH.toFixed(0) + 'm dist=' + dist.toFixed(0) + 'm');
  }

  function _homeResetAndFrame() {
    _roomCycleIdx = -1;   // next R press goes back to the largest room
    _homeFillFrame();
  }
  A._roomCycle = { list: function() { return _roomCycleList; }, idx: function() { return _roomCycleIdx; } }; // exposed for tests

  // §14.7 (bim-compiler prompts/VOCAB_MESSAGE_CATALOG.md): a key that opens a pill's tool runs THE PILL'S OWN fn, read from the live pill list at press time, so the key,
  // the pill and the F1 chip cannot diverge (Sanity's printed key was once the screenshot's). On A so InputReg.checkShortcuts resolves it; the audits read `A._pillRun('<id>')` in the handler's source.
  A._pillRun = function(id, via) { var acts = window._mainPillActions || []; for (var i = 0; i < acts.length; i++) { if (acts[i].id === id) { if (typeof acts[i].fn === 'function') acts[i].fn(via); return; } } console.warn('§PILLKEY_RUN no pill id=' + id); };

  var _shortcuts = {
    '+':  function() { _zoomStep(1); },             // zoom in
    '-':  function() { _zoomStep(-1); },            // zoom out
    '2':  function() {
      if (A.measureActive || A._clashMatrixDiv) {
        A.status.textContent = 'Close Measure/Clash first'; return;
      }
      if (typeof window.open2DPlans === 'function') window.open2DPlans();
    },
    'x':  function() {
      // In 2D grid mode, scissors is managed by grid_overlay — don't toggle raw section
      if (A._gridOverlayState && A._gridOverlayState.active) {
        console.log('§KBD_X grid active — toggling section within 2D');
        if (A.toggleSection) A.toggleSection();
        return;
      }
      // §S281 fix: section-btn is display:none + empty (dead) — call the real toggle directly
      // (clicking the hidden button was a no-op, same class as the '.' bug).
      if (A.toggleSection) A.toggleSection();
    },
    '4':  function() { if (typeof A.export4D5D === 'function') A.export4D5D(); },
    'f':  function() { if (typeof A.openFindPanel === 'function') { A.openFindPanel(''); } else if (A.loadNavigate) { A.loadNavigate().then(function() { if (A.openFindPanel) A.openFindPanel(''); }); } },
    'j':  function() { A._pillRun('roadstd'); },   // §SIGN_CHECK: Road standards (civil-only; the opener gates itself). MOBILE_PERF WO-8: the pill's own fn (panels.js: A.toggleRoadStandards, guarded) — road_standards.js is not loaded on a phone, so the key audit must not name it (same as 't' / 'v')
    'p':  function() { if (typeof window.toggleSunglass === 'function') window.toggleSunglass(); },
    't':  function() { A._pillRun('tm'); },   // MOBILE_PERF WO-5: the Time Machine pill's own fn (panels.js: toggleTimeMachine, guarded) — time_machine.js is not loaded on a phone, so the key audit must not call it a dead key there (same route as Sanity / Egress / Sound FX); desktop: the same call
    'z':  function() { if (window.UniversalHistory && UniversalHistory.toggleOpen) UniversalHistory.toggleOpen(); }, // §UHIST: open/close the per-page timeline bar (Ctrl+Z = undo, bound in universal_history.js)
    'w':  function() { if (window.WholeHistory && WholeHistory.toggleOpen) WholeHistory.toggleOpen(); }, // §WHIST: open/close the cross-page World-history overlay (HISTORY_KNOB_DIAL.md)
    'l':  function() { if (typeof window.toggleFlyAround === 'function') window.toggleFlyAround(); },
    'o':  function() { if (typeof window.toggleDlodNav === 'function') window.toggleDlodNav(); }, // FLY_TOUR_DLOD_SCALE.md §9: nav LOD boxes (bOx; plain o — Ctrl+O stays open-model)
    'v':  function() { A._pillRun('audio'); },   // MOBILE_PERF WO-4: the Sound FX pill's own fn (panels.js: toggleSfx, guarded) — sfx.js is not loaded on a phone, so the key audit must not call it a dead key there (same route as Sanity / Egress)
    's':  function() { if (typeof A.screenshot === 'function') A.screenshot(); },
    'n':  function() { if (typeof window.toggleNightMode === 'function') window.toggleNightMode(); },
    'b':  function() { if (typeof window.toggleBackground === 'function') window.toggleBackground(); },
    'i':  function() { if (typeof toggleIssues === 'function') toggleIssues(); },
    'h':  function() { if (typeof window.toggleShadow === 'function') window.toggleShadow(); },
    'c':  function() {
      // Block in 2D mode — Measure (parent of Clash) is greyed out
      if (A._gridOverlayState && A._gridOverlayState.active) {
        A.status.textContent = 'Exit 2D first'; return;
      }
      if (A._clashMatrixDiv) {
        A._clashMatrixDiv.remove(); A._clashMatrixDiv = null;
        // §BUG116: tear down panel registration + focus so a stale nav callback
        // can't fire against the now-null _clashMatrixDiv (TypeError at the getter).
        for (var _ci = _panels.length - 1; _ci >= 0; _ci--) {
          if (_panels[_ci].id === 'clash') { _panels.splice(_ci, 1); break; }
        }
        if (_focusedPanel && _focusedPanel.id === 'clash') _blurPanel();
        console.log('§CLASH_CLOSE_C unregistered, focus cleared');
        return;
      }
      console.log('§CLASH_KEY_C loadClashRules=' + !!A._loadClashRules);
      if (A._loadClashRules) A._loadClashRules(function(r) {
        A._currentClashRules = r;
        A._showClashMatrix(r, document.body);
        // Register matrix for Tab/arrow navigation after DOM is created
        setTimeout(function() {
          if (A._clashMatrixDiv && typeof window.makeListKeyNav === 'function') {
            var matNav = window.makeListKeyNav(
              // §BUG116: guard against a stale nav callback firing after the matrix
              // div was removed/nulled (e.g. closed by another path) — return empty.
              function() { return A._clashMatrixDiv ? Array.from(A._clashMatrixDiv.querySelectorAll('[data-pair]')) : []; },
              function() {},
              function(idx) {
                if (!A._clashMatrixDiv) return;
                var cells = Array.from(A._clashMatrixDiv.querySelectorAll('[data-pair]'));
                if (cells[idx]) cells[idx].click();
              }
            );
            var matClose = function() {
              if (A._clashRevealActive && A._dismissClashes) A._dismissClashes();
              if (A._clashMatrixDiv) { A._clashMatrixDiv.remove(); A._clashMatrixDiv = null; }
              if (A._clashModeActive && A._exitClashMode) A._exitClashMode();
              // §BUG116: unregister so reopen doesn't accumulate a duplicate 'clash' panel
              for (var _mi = _panels.length - 1; _mi >= 0; _mi--) {
                if (_panels[_mi].id === 'clash') { _panels.splice(_mi, 1); break; }
              }
            };
            _registerPanel('clash', A._clashMatrixDiv, matNav, matClose);
            _focusPanel('clash');
            // Watch for clash list popup — re-arms when list changes (new cell clicked)
            var _lastClashList = null;
            var _clashListWatcher = setInterval(function() {
              if (!A._clashMatrixDiv) { clearInterval(_clashListWatcher); return; }
              if (A._clashListDiv && A._clashListDiv !== _lastClashList) {
                _lastClashList = A._clashListDiv;
                A._clashListDiv._kbdWired = true;
                // Unregister old clashlist if exists
                for (var pi = _panels.length - 1; pi >= 0; pi--) {
                  if (_panels[pi].id === 'clashlist') { _panels.splice(pi, 1); break; }
                }
                var clashListNav = window.makeListKeyNav(
                  function() { return Array.from(A._clashListDiv.querySelectorAll('[data-clash-idx]')); },
                  function(indices) {
                    // Multi-select: highlight all selected, zoom to frame them all
                    if (indices.length > 1 && A._currentClashes && A.dbQuery && A.ifc2three) {
                      var cc = A._currentClashes;
                      // Map ListKeyNav cursor indices → actual data-clash-idx values
                      var rows = Array.from(A._clashListDiv.querySelectorAll('[data-clash-idx]'));
                      var clashIndices = [];
                      rows.forEach(function(r) { r.style.background = ''; });
                      indices.forEach(function(i) {
                        if (rows[i]) {
                          rows[i].style.background = 'rgba(79,195,247,0.25)';
                          var ci = parseInt(rows[i].getAttribute('data-clash-idx'));
                          if (!isNaN(ci)) clashIndices.push(ci);
                        }
                      });
                      if (!clashIndices.length) return;
                      // Clear previous highlights
                      if (A._clashHighlights) {
                        A._clashHighlights.forEach(function(h) { A.measureGroup.remove(h); });
                      }
                      A._clashHighlights = [];
                      // Query positions per clash pair for midpoint spheres
                      var minV = { x: Infinity, y: Infinity, z: Infinity };
                      var maxV = { x: -Infinity, y: -Infinity, z: -Infinity };
                      clashIndices.forEach(function(ci) {
                        if (!cc[ci]) return;
                        var pr = A.dbQuery(
                          'SELECT center_x, center_y, center_z FROM element_transforms WHERE guid IN (?, ?)',
                          [cc[ci][0], cc[ci][1]]
                        );
                        if (pr.length < 2) return;
                        var pA = A.ifc2three(pr[0][0], pr[0][1], pr[0][2]);
                        var pB = A.ifc2three(pr[1][0], pr[1][1], pr[1][2]);
                        var clashMid = new THREE.Vector3(
                          (pA.x + pB.x) / 2, (pA.y + pB.y) / 2, (pA.z + pB.z) / 2
                        );
                        // Highlight sphere at clash midpoint
                        var sGeo = new THREE.SphereGeometry(0.3, 8, 8);
                        var sMat = new THREE.MeshBasicMaterial({ color: 0xff4444, transparent: true, opacity: 0.7, depthTest: false });
                        var sphere = new THREE.Mesh(sGeo, sMat);
                        sphere.position.copy(clashMid);
                        A.measureGroup.add(sphere);
                        A._clashHighlights.push(sphere);
                        // Expand bounding box
                        if (clashMid.x < minV.x) minV.x = clashMid.x; if (clashMid.x > maxV.x) maxV.x = clashMid.x;
                        if (clashMid.y < minV.y) minV.y = clashMid.y; if (clashMid.y > maxV.y) maxV.y = clashMid.y;
                        if (clashMid.z < minV.z) minV.z = clashMid.z; if (clashMid.z > maxV.z) maxV.z = clashMid.z;
                      });
                      if (!A._clashHighlights.length) return;
                      // Fly camera to frame all selected clash dots (overview)
                      var mid = new THREE.Vector3(
                        (minV.x + maxV.x) / 2, (minV.y + maxV.y) / 2, (minV.z + maxV.z) / 2
                      );
                      var span = Math.max(maxV.x - minV.x, maxV.y - minV.y, maxV.z - minV.z, 2);
                      var camDir = A.camera.position.clone().sub(A.controls.target).normalize();
                      var dist = span * 1.5;
                      var targetPos = mid.clone().add(camDir.multiplyScalar(dist));
                      var startPos = A.camera.position.clone();
                      var startTarget = A.controls.target.clone();
                      var frame = 0;
                      function step() {
                        frame++;
                        var t = frame / 20;
                        t = t * (2 - t); // ease-out
                        A.camera.position.lerpVectors(startPos, targetPos, t);
                        A.controls.target.lerpVectors(startTarget, mid, t);
                        A.controls.update();
                        A.markDirty();
                        if (frame < 20) requestAnimationFrame(step);
                      }
                      requestAnimationFrame(step);
                      console.log('§CLASH_MULTI count=' + indices.length + ' span=' + span.toFixed(1));
                    } else if (indices.length === 1 && A._flyToClash) {
                      var sRows = Array.from(A._clashListDiv.querySelectorAll('[data-clash-idx]'));
                      var sIdx = sRows[indices[0]] ? parseInt(sRows[indices[0]].getAttribute('data-clash-idx')) : indices[0];
                      A._flyToClash(sIdx);
                    }
                  },
                  function(idx) {
                    var rows = Array.from(A._clashListDiv.querySelectorAll('[data-clash-idx]'));
                    if (rows[idx] && A._flyToClash) {
                      var ci = parseInt(rows[idx].getAttribute('data-clash-idx'));
                      if (!isNaN(ci)) A._flyToClash(ci);
                    }
                  }
                );
                var clashListClose = function() {
                  // BUG-5 fix: unregister panel + reset watcher ref on close
                  for (var _ri = _panels.length - 1; _ri >= 0; _ri--) {
                    if (_panels[_ri].id === 'clashlist') { _panels.splice(_ri, 1); break; }
                  }
                  _lastClashList = null;
                  if (A._clashListDiv) { A._clashListDiv.remove(); A._clashListDiv = null; }
                  console.log('§CLASHLIST_CLOSE unregistered, watcher reset');
                };
                _registerPanel('clashlist', A._clashListDiv, clashListNav, clashListClose);
                A._clashListNav = clashListNav;
                // BUG-5 fix: delay focus to allow DOM layout before offsetWidth check
                setTimeout(function() { _focusPanel('clashlist'); }, 50);
              }
            }, 100);
          }
        }, 200);
      });
    },
    'm':  function() {
      if (A._gridOverlayState && A._gridOverlayState.active) {
        A.status.textContent = 'Exit 2D first'; return;
      }
      if (typeof A.toggleMeasure === 'function') A.toggleMeasure();
    },
    // §S280: -/+/= panel toggle removed — [] button replaces (single=F11, double=toggle panels)
    // 'r' (Record/Movie Maker) removed — the pill button + its DOM ref (_recBtn) were deleted in
    // the pill-drawer reorg (§DELETIONS, e433ac4) but this binding + window.toggleRecord() were
    // left behind, throwing ReferenceError: _recBtn is not defined on every press. No live caller
    // left anywhere in the codebase — matches the reorg's own "no longer in use, delete" verdict.
    // ROOM_CYCLE_HOME_SHORTCUTS.md (2026-07-22): 'r' reused for Room Cycle — plain R is confirmed
    // free (grepped), unrelated to the retired Record binding above.
    // §ROAD_REPORT (user 2026-10-08 "for CW 'R' be for Road"): on a civil model R opens The Road Report; a building keeps Room Cycle
    'r':  function() { if (A.isCivilModel && A.isCivilModel() && typeof A.toggleRoadReport === 'function') { A.toggleRoadReport(); return; } _cycleRoom(); },
    'a':  function() { if (typeof window.resetCamOrbit === 'function') window.resetCamOrbit(); },   // Reset cam (Anchor) — precision-cam cluster w/ CapsLock+Q
    'q':  function() { if (typeof window.toggleCamPivot === 'function') window.toggleCamPivot(); },  // Auto-Pivot toggle
    'Ctrl+S': function() { if (A.saveModelDb) A.saveModelDb(); },   // Save Building → native Save As…
    'Ctrl+O': function() { if (A.openModelDb) A.openModelDb(); },   // Open Building → native Open…
    '=':  function() { // §S281: settings panel toggle — call action directly (pill wires
      // pointerup, so a synthetic btn.click() never reached it; don't depend on the DOM button).
      if (typeof window._openSettingsPanel === 'function') { window._openSettingsPanel(); console.log('§SETTINGS_TOGGLE via=keyboard'); }
      else if (A.status) A.status.textContent = 'UNDER CONSTRUCTION';
    },
    '/':  function() { if (A.quickShare) A.quickShare(); },
    // §HOVER_NAME (HOVER_NAME.md): verified free against this table 2026-07-29. Checkbox lives in
    // the Find panel; A.toggleHoverName exists from load (hover_name.js) regardless of whether the
    // panel was ever opened, so the key works standalone — same lazy-load-then-act shape as 'f'.
    "'": function() { if (A.toggleHoverName) A.toggleHoverName('key'); },
    '.':  function() { // §S281 P2: ⋯ toggle — prefer the live mobile pill, fall back to legacy overflow
      if (typeof window.toggleMobilePill === 'function') window.toggleMobilePill();
      else if (typeof window.toggleOverflow === 'function') window.toggleOverflow();
    },
    'y':  function() { A._pillRun('sanity'); },     // §14.7: Sanity (its printed key was 's' = screenshot)
    'e':  function() { A._pillRun('egress'); },      // §14.7: Egress (printed 'e', no handler)
    'd':  function() { A._pillRun('roleFilter'); },  // §14.7: Role View, discipline filter (printed 'r', which is Road report / room cycle)
    'u':  function() { A._pillRun('ew'); },          // §14.7: Earthworks (civil-only; printed 'u', no handler)
    'k':  function() { A._pillRun('rw'); }           // §14.7: Roadworks (civil-only; printed 'k', no handler)
  };

  // §S281 Layer 2: press-time shortcut firing — single place all dispatch routes through.
  // Announces what it fires, and if the handler throws it names the key loudly WITHOUT
  // taking down the keydown handler ("let it break so we know which"). Returns true if fired.
  function _fireShortcut(key) {
    var fn = _shortcuts[key];
    if (!fn) return false;
    console.log('§SHORTCUT_FIRE key=' + key);
    try {
      fn();
      return true;
    } catch (err) {
      console.error('§SHORTCUT_FAIL key=' + key + ' error=' + (err && err.message));
      return true; // it fired (and failed loudly) — don't fall through to other handling
    }
  }

  function _dispatchSeq(seq) {
    if (_shortcuts[seq]) {
      _fireShortcut(seq);
      console.log('§KBD_SEQ seq=' + seq);
      return true;
    }
    return false;
  }

  function _isPrefix(seq) {
    var keys = Object.keys(_shortcuts);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].length > seq.length && keys[i].indexOf(seq) === 0) return true;
    }
    return false;
  }

  // §1.2 — Sequence hint (transient label while waiting for second key)
  function _showSeqHint(text) {
    var el = document.getElementById('kbd-seq-hint');
    if (!el) {
      el = document.createElement('div');
      el.id = 'kbd-seq-hint';
      el.style.cssText = 'position:fixed;bottom:48px;right:16px;z-index:200;' +
        'background:rgba(0,0,0,0.7);color:#4fc3f7;font-family:monospace;font-size:18px;' +
        'padding:4px 10px;border-radius:6px;pointer-events:none;transition:opacity 0.2s';
      document.body.appendChild(el);
    }
    el.textContent = text ? text.toUpperCase() + '\u258C' : '';
    el.style.opacity = text ? '1' : '0';
  }

  // §5 — Command Palette (? key or 🛟 button)
  // §S282: _paletteEntries DELETED — Help reads from _mainPillActions (ONE source in panels.js)
  var _ic = function(d) { return '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };

  // bim-compiler VOCAB_MESSAGE_CATALOG §14.3 — How To per pill: its BIM User Guide section + the same answer at the CLI.
  // help/howto.json is GENERATED (viewer/tools/build_howto.js), fetched once on the first palette open; the palette renders
  // without it and re-renders when it lands. A failed load leaves the palette as it was (logged, never an error box).
  var _howto = null, _howtoLoading = false;
  // §14.4: the panel reopens as it was left (search text + opened entries), within this page session — no Back/Forward, no history entries
  var _helpState = { filter: '', open: {} };
  function _loadHowto(cb) {
    if (_howto) { cb(); return; }
    if (_howtoLoading) return; _howtoLoading = true;
    fetch('help/howto.json').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) { _howto = d; console.log('§HOWTO_LOAD pills=' + Object.keys(d.pills || {}).length); cb(); })
      .catch(function (e) { _howto = { pills: {} }; console.log('§HOWTO_LOAD fail ' + e.message); cb(); });
  }

  // §14.5: the panel itself is common/help/help_panel.js (shared with the Modeller). This is the VIEWER ADAPTER: its entries
  // (the pill registry + keyboard-only rows), its place (left, below the HUD), the install badge, the Report / Guide footer.
  // the keyboard-only rows (NOT pills): ONE list, read by the Help palette (showCommandPalette), the NL link's `run` (viewer/nlp.js _linkFeature, via window._keyRows)
  //   and the help index (viewer/tools/help_records.js keyRowsOf parses THIS function). A row here is a feature the NL tab can name and run.
  function _keyRows(_hT) {
    var all = [];
    // §ZOOM: keyboard-only shortcuts (NOT pills) — surfaced in the Help listing for discoverability
    all.push({ seq: '+', hkey: 'key:+', consequence: 'safe', name: _hT('ui_cmd_zoom_in', 'Zoom In'), icon: '', action: function () { _shortcuts['+'](); }, children: null });
    all.push({ seq: '-', hkey: 'key:-', consequence: 'safe', name: _hT('ui_cmd_zoom_out', 'Zoom Out'), icon: '', action: function () { _shortcuts['-'](); }, children: null });
    // §CINEMA_SHORTCUT (2026-07-17): Cinema Orbit lives as a row inside the Sunglass panel, not its own pill
    // MOBILE_PERF WO-4: not listed on a phone — the film's code (maxq_start.js) is not loaded there and the Alt+C key handler is dead there (the keydown handler below returns on _isMobile)
    if (!window._isMobile) all.push({ seq: 'ALT+C', hkey: 'key:ALT+C', consequence: 'changes', name: _hT('ui_cmd_maxq', 'MaxQ Movie'), icon: '', action: function () { if (typeof A.startMaxQualityOrbit === 'function') A.startMaxQualityOrbit(); else if (typeof A.startCinemaOrbit === 'function') A.startCinemaOrbit(); }, children: null });
    // §PHOTO_POPULATE (2026-07-17): Alt+P adds fabricated staffage (people + trees) for the presentation shot
    // MOBILE_PERF WO-6: not listed on a phone — Populate lives in fx_props_staffage.js (the `still` group, not loaded there; A.togglePopulate was never defined on a phone) and the Alt+P key handler is dead there
    if (!window._isMobile) all.push({ seq: 'ALT+P', hkey: 'key:ALT+P', consequence: 'safe', name: _hT('ui_cmd_populate', 'Populate (people + trees)'), icon: '', action: function () { if (typeof A.togglePopulate === 'function') A.togglePopulate(); }, children: null });
    // §HOVER_NAME: a Find-panel checkbox, not a pill. Dead key on some international layouts — fails harmlessly there.
    if (!window._isMobile) all.push({ seq: "'", hkey: "key:'", consequence: 'safe', name: _hT('ui_cmd_hover_name', 'Hover Name'), icon: '', action: function () { if (A.toggleHoverName) A.toggleHoverName('key'); }, children: null });
    return all;
  }
  window._keyRows = function () { return _keyRows(function (k, en) { return (typeof _trl === 'function') ? _trl(k, null, en) : en; }); };
  function showCommandPalette() {
    // S226 §R2d: the panel's own strings through the dictionary — rebuilt on every open, so always in the current language
    var _hT = function (k, en) { return (typeof _trl === 'function') ? _trl(k, null, en) : en; };
    var _hA = function (k, en) { return String(_hT(k, en)).replace(/&/g, '&amp;').replace(/"/g, '&quot;'); };   // into an attribute
    if (document.getElementById('cmd-palette')) { window.HelpPanel.toggle({ id: 'cmd-palette', state: _helpState }); return; }
    // §S283: Blue/Green triangle badge — always visible. Blue (#4fc3f7) = not installed, Green (#4caf50) = installed/standalone
    var _pwaInstalled = _isStandalone || window._pwaAccepted;
    var _badgeColor = _pwaInstalled ? '#4caf50' : '#4fc3f7';
    var _badgeTitle = _pwaInstalled ? _hA('ui_cmd_installed', 'Installed \u2714') : _hA('ui_cmd_download_offline', 'Download · Run Offline');
    var _badgeIcon = _pwaInstalled
      ? '<polyline points="20 6 9 17 4 12"/>'  // checkmark
      : '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>';  // download arrow
    console.log('§PWA_BADGE state=' + (_pwaInstalled ? 'green' : 'blue') + ' standalone=' + _isStandalone + ' accepted=' + !!window._pwaAccepted + ' prompt=' + !!window._installPrompt);
    var badgeHtml =
      '<div id="cmd-install-badge" title="' + _badgeTitle + '" style="position:absolute;top:0;right:0;' +
      'width:0;height:0;border-style:solid;border-width:0 48px 48px 0;' +
      'border-color:transparent ' + _badgeColor + ' transparent transparent;cursor:pointer;z-index:1;border-radius:0 12px 0 0">' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" ' +
      'stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="position:absolute;top:4px;right:-42px">' +
      _badgeIcon + '</svg></div>';
    var footer = '<div style="flex:0 0 auto;padding:8px 14px;border-top:1px solid rgba(255,183,77,0.25);text-align:center;display:flex;align-items:center;justify-content:center;gap:14px">' +
      '<span id="cmd-report" title="' + _hA('ui_report_bug', 'Report Bug') + '" style="color:#ff8a65;cursor:pointer;line-height:0">' + _ic(ICONS.circleHelp.svg) + '</span>' +
      '<a id="cmd-docs" href="https://red1oon.github.io/BIMCompiler/BIMUserGuide/" target="_blank" title="' + _hA('ui_cmd_user_guide', 'Viewer User Guide') + '" ' +
      'style="color:#4fc3f7;line-height:0">' + _ic(ICONS.lightbulb.svg) + '</a></div>';
    var cfg = {
      id: 'cmd-palette', T: _hT, icon: _ic, isMobile: !!window._isMobile, state: _helpState,
      place: function () {   // §14.4: a LEFT column below the HUD
        var hud = document.getElementById('hud'), hudB = hud && hud.offsetWidth ? Math.round(hud.getBoundingClientRect().bottom) : 0;
        var top = Math.max(16, hudB + 8);
        return { left: 16, top: top, width: 320, height: Math.max(240, window.innerHeight - top - 16) };
      },
      headerExtra: badgeHtml, footer: footer,
      guideBase: _howto && _howto.guide, guideIcon: ICONS.lightbulb.svg, howtoLoaded: !!_howto,
      // §19.4: the search runs through the ONE query core over this locale's index (built by viewer/tools/help_records.js; lazy, first typed query)
      index: { url: function () { var l = (window._TRL_LOADER && window._TRL_LOADER.detectLocale) ? window._TRL_LOADER.detectLocale() : 'en_MY'; return 'help/index/' + l + '.json'; } },
      // §19.6 step 6b: `#<GlobalId prefix>` — the panel builds the query (common/help/help_guid.js); this adapter only runs it over the open building and selects + frames through the ONE existing path (A._bimHighlight -> A.focusElement)
      doc: { query: function (sql, params) { return A.dbQuery(sql, params); }, select: function (guid) { return A._bimHighlight ? A._bimHighlight({ guid: guid }) : 0; } },
      makeDraggable: (typeof A._makeDraggable === 'function') ? A._makeDraggable : null, storageKey: 'bim_help_dock_pos',
      runSeq: function (seq) { if (_shortcuts[seq]) _shortcuts[seq](); },
      entries: function () {
        // §S282: ONE source — the pill registry (panels.js _actions), plus the keyboard-only rows
        var all = [];
        (window._mainPillActions || []).forEach(function (act) {
          if (act.platform === 'desktop' && window._isMobile) return;   // MOBILE_PERF WO-2: the drawer builder's own rule (panels.js) — a row whose code a phone does not load is not listed (Sanity, Egress, GI Preview)
          all.push({ seq: (act.key || '').toUpperCase(), name: act.name || (act.id.charAt(0).toUpperCase() + act.id.slice(1)),
            icon: act.icon ? _ic(act.icon) : (act.img ? '<img src="' + act.img + '" width="16" height="16">' : ''),
            action: act.fn, children: act.children || null, hkey: act.id, howto: (_howto && _howto.pills && _howto.pills[act.id]) || null });
        });
        _keyRows(_hT).forEach(function (r) { all.push(r); });   // the keyboard-only rows: ONE list (_keyRows, below the palette's opener's caller)
        return all;
      },
      onMount: function (pal, api) {
        // §S283: badge click — blue = About/DIY (ABOUT_BOX_CONSOLIDATE.md), green = check for an update
        var badge = pal.querySelector('#cmd-install-badge');
        if (badge) {
          badge.addEventListener('click', function (e) {
            e.stopPropagation(); pal.remove();
            if (_pwaInstalled) { console.log('§PWA_BADGE click=update (green)'); _checkUpdate(); }
            else { console.log('§PWA_BADGE click=about-diy (blue)'); if (window.AboutDIY) window.AboutDIY.open(); else _startOfflineDownload(); }
          });
          console.log('§PWA_BADGE rendered color=' + _badgeColor);
        }
        // Report Bug — calls the existing APP.reportBug() (helpers.js)
        pal.querySelector('#cmd-report').addEventListener('click', function () { pal.remove(); if (A.reportBug) A.reportBug(); });
        // §14.3: help/howto.json lands after the first render — then the How To rows appear
        _loadHowto(function () { cfg.guideBase = _howto && _howto.guide; cfg.howtoLoaded = !!_howto; api.rerender(); });
      }
    };
    window.HelpPanel.toggle(cfg);
  }

  // Expose for 🛟 button
  A.showCommandPalette = showCommandPalette;
  window.showCommandPalette = showCommandPalette;

  // ── §S283: PWA Offline Install + CI-Gated Update ──────────────────────────

  // §S283 1.3: Create progress overlay (reuses reportBug styling)
  function _createProgressOverlay() {
    var overlay = document.createElement('div');
    overlay.id = 'pwa-overlay';
    overlay.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:10000;' +
      'background:rgba(0,0,0,0.6);backdrop-filter:blur(4px);display:flex;justify-content:center;align-items:center';
    var dialog = document.createElement('div');
    dialog.style.cssText = 'background:rgba(10,10,30,0.97);border-radius:14px;padding:24px 28px;' +
      'border:1px solid rgba(79,195,247,0.4);font-family:\'Segoe UI\',sans-serif;color:#e0e0e0;' +
      'max-width:400px;width:90%;text-align:center';
    dialog.innerHTML =
      '<div style="font-size:16px;font-weight:700;color:#4fc3f7;margin-bottom:12px">Download \xB7 Run Offline</div>' +
      '<div id="pwa-status" style="color:#aaa;font-size:13px;margin-bottom:12px">Preparing...</div>' +
      '<div style="background:#333;border-radius:6px;height:8px;margin-bottom:12px;overflow:hidden">' +
      '<div id="pwa-bar" style="background:#4fc3f7;height:100%;width:0%;transition:width 0.3s;border-radius:6px"></div></div>' +
      '<div id="pwa-buttons" style="display:none"></div>';
    overlay.appendChild(dialog);
    overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
    return {
      setText: function(t) { document.getElementById('pwa-status').textContent = t; },
      setProgress: function(p) { document.getElementById('pwa-bar').style.width = Math.min(100, p) + '%'; },
      close: function() { overlay.remove(); },
      showButtons: function(html) {
        var el = document.getElementById('pwa-buttons');
        el.innerHTML = html;
        el.style.display = '';
      },
      el: overlay
    };
  }

  // §S283 1.3: Main offline download entry point
  function _startOfflineDownload() {
    if (_isStandalone) {
      if (A.status) A.status.textContent = 'Already installed';
      return;
    }
    var ov = _createProgressOverlay();
    ov.setText('Fetching asset list from service worker...');
    if (!navigator.serviceWorker) {
      ov.setText('Service worker not supported in this browser.');
      console.log('§OFFLINE_DL no_sw_api');
      return;
    }
    // Use serviceWorker.ready to get the active worker even when controller is null
    // (controller=null on first visit before clients.claim fires, but reg.active is the running SW)
    navigator.serviceWorker.ready.then(function(reg) {
      var ctrl = navigator.serviceWorker.controller || reg.active;
      if (!ctrl) {
        ov.setText('Service worker not ready. Reload and try again.');
        console.log('§OFFLINE_DL no_controller');
        return;
      }
      console.log('§OFFLINE_DL ctrl_via=' + (navigator.serviceWorker.controller ? 'controller' : 'active'));
      var ch = new MessageChannel();
      ch.port1.onmessage = function(ev) {
        var assets = (ev.data.assets || []).concat(ev.data.libs || []);
        var version = ev.data.version || 'v515';
        window._pwaVersion = version; // stash for cache name
        _cacheAllAssets(assets, ov);
      };
      ctrl.postMessage({ type: 'GET_PRECACHE' }, [ch.port2]);
    });
  }

  // §S283 1.4: Force-cache every asset with progress
  function _cacheAllAssets(assets, ov) {
    ov.setText('Downloading ' + assets.length + ' files...');
    var cacheName = 'bim-ootb-' + (window._pwaVersion || 'v515');
    var _skipped = [];
    caches.open(cacheName).then(function(cache) {
      var done = 0;
      var total = assets.length;
      var queue = assets.slice();
      function batch() {
        var chunk = queue.splice(0, 6);
        if (chunk.length === 0) {
          // §S283: Verify — read cache back, count actual entries
          _verifyCacheWrite(cacheName, total, _skipped, ov);
          return;
        }
        Promise.all(chunk.map(function(url) {
          return cache.add(url).then(function() {
            done++;
            ov.setProgress(done / total * 80);
            ov.setText('Cached ' + done + '/' + total + '  ' + url.split('/').pop());
          }).catch(function(err) {
            done++;
            _skipped.push(url.split('/').pop());
            console.warn('§PWA_CACHE skip ' + url, err.message);
          });
        })).then(batch);
      }
      batch();
    });
  }

  // §S283: Verify cache write — read back and count
  function _verifyCacheWrite(cacheName, expected, skipped, ov) {
    ov.setProgress(82);
    ov.setText('Verifying cache...');
    caches.open(cacheName).then(function(cache) {
      return cache.keys();
    }).then(function(keys) {
      var actual = keys.length;
      var ok = actual >= (expected - skipped.length);
      console.log('§PWA_VERIFY cache=' + cacheName + ' expected=' + expected +
        ' actual=' + actual + ' skipped=' + skipped.length + ' ok=' + ok);
      if (skipped.length > 0) {
        console.warn('§PWA_VERIFY skipped: ' + skipped.join(', '));
      }
      // Store result for display in the install overlay
      window._pwaCacheResult = { expected: expected, actual: actual, skipped: skipped, ok: ok };
      _ensureBuildingCached(ov);
    });
  }

  // §S283 1.5: Ensure current building DB is fully in IndexedDB
  function _ensureBuildingCached(ov) {
    ov.setProgress(85);
    ov.setText('Verifying building data...');
    // Building DBs are already cached in IndexedDB by A.cachedFetch() during normal viewing.
    // Just verify the current building exists in cache.
    var buildingName = '';
    try {
      if (A.db) {
        var r = A.dbQueryFirst("SELECT value FROM project_metadata WHERE key='building_name'");
        if (r) buildingName = r[0];
      }
    } catch(e) {}
    if (buildingName) {
      console.log('§PWA_CACHE building=' + buildingName);
    }
    ov.setProgress(95);
    // Request persistent storage
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().then(function(granted) {
        console.log('§PWA_PERSIST granted=' + granted);
      });
    }
    ov.setProgress(100);
    ov.setText('All files cached!');
    // Trigger install prompt after short delay
    setTimeout(function() { _triggerInstall(ov); }, 500);
  }

  // §S283 1.6: Trigger native install prompt or show iOS guide
  function _triggerInstall(ov) {
    if (window._installPrompt) {
      ov.setText('Confirm the install prompt to add to home screen.');
      window._installPrompt.prompt();
      window._installPrompt.userChoice.then(function(r) {
        console.log('§PWA_INSTALL choice=' + r.outcome);
        window._installPrompt = null;
        if (r.outcome === 'accepted') {
          window._pwaAccepted = true;  // §S283: badge turns green on next Help open
          ov.setText('Installed! Find it on your home screen.');
        } else {
          ov.setText('Cancelled. Files are still cached for offline use.');
        }
        ov.showButtons(
          '<button id="pwa-done-ok" style="padding:8px 24px;background:#4fc3f7;color:#000;border:none;' +
          'border-radius:8px;font-size:13px;font-weight:700;cursor:pointer">OK</button>'
        );
        document.getElementById('pwa-done-ok').addEventListener('click', function() { ov.close(); });
      });
      return;
    }
    // iOS — show guided overlay
    if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
      ov.close();
      _showIOSGuide();
      return;
    }
    // No prompt available — prompt was consumed or browser doesn't support install
    console.log('§PWA_INSTALL no_prompt available. consumed=' + !window._installPrompt + ' iOS=false');
    var cr = window._pwaCacheResult || {};
    var statusEl = document.getElementById('pwa-status');
    if (statusEl) {
      var verifyLine = cr.ok
        ? '<div style="color:#4caf50;font-size:11px;margin-bottom:8px">\u2714 ' + cr.actual + ' files cached' +
          (cr.skipped && cr.skipped.length ? ', ' + cr.skipped.length + ' skipped' : '') + '</div>'
        : (cr.actual != null
          ? '<div style="color:#ff8a65;font-size:11px;margin-bottom:8px">\u26A0 ' + cr.actual + '/' + cr.expected + ' files cached</div>'
          : '');
      var _isFirefox = /Firefox\//.test(navigator.userAgent);
      var instructionHtml = _isFirefox
        ? '<div style="color:#4caf50;font-weight:700;margin-bottom:8px">Works offline in this tab!</div>' +
          '<div style="font-size:12px;color:#ccc;line-height:1.6">' +
          'Firefox does not support home screen install.<br>' +
          'For home screen shortcut, open in <b style="color:#4fc3f7">Chrome</b> or <b style="color:#4fc3f7">Edge</b>.</div>'
        : '<div style="color:#4caf50;font-weight:700;margin-bottom:8px">Ready for offline use!</div>' +
          '<div style="font-size:12px;color:#ccc;line-height:1.6">' +
          'Look for the install icon <b style="color:#4fc3f7;font-size:16px">\u229E</b> in your browser\'s address bar.<br>' +
          'Or close this tab, wait 30 seconds, and revisit to get the install prompt.</div>';
      statusEl.innerHTML = verifyLine + instructionHtml;
    }
    ov.showButtons(
      '<button id="pwa-fallback-ok" style="padding:8px 24px;background:#4fc3f7;color:#000;border:none;' +
      'border-radius:8px;font-size:13px;font-weight:700;cursor:pointer">OK</button>'
    );
    document.getElementById('pwa-fallback-ok').addEventListener('click', function() { ov.close(); });
  }

  // §S283 1.7: iOS guided install overlay
  function _showIOSGuide() {
    var overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:10000;' +
      'background:rgba(0,0,0,0.6);backdrop-filter:blur(4px);display:flex;justify-content:center;align-items:center';
    overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
    overlay.innerHTML =
      '<div style="background:rgba(10,10,30,0.97);border-radius:14px;padding:24px 28px;' +
      'border:1px solid rgba(79,195,247,0.4);font-family:\'Segoe UI\',sans-serif;color:#e0e0e0;' +
      'max-width:340px;width:90%;text-align:left">' +
      '<div style="font-size:16px;font-weight:700;color:#4fc3f7;margin-bottom:16px;text-align:center">Add to Home Screen</div>' +
      '<div style="margin-bottom:12px;line-height:2">' +
      '<div><span style="background:#4fc3f7;color:#000;border-radius:50%;width:22px;height:22px;display:inline-flex;' +
      'align-items:center;justify-content:center;font-weight:700;font-size:12px;margin-right:8px">1</span>' +
      'Tap the <b style="color:#4fc3f7">Share</b> button <span style="font-size:18px">\u2B06\uFE0F</span></div>' +
      '<div><span style="background:#4fc3f7;color:#000;border-radius:50%;width:22px;height:22px;display:inline-flex;' +
      'align-items:center;justify-content:center;font-weight:700;font-size:12px;margin-right:8px">2</span>' +
      'Scroll down, tap <b style="color:#4fc3f7">"Add to Home Screen"</b></div>' +
      '<div><span style="background:#4fc3f7;color:#000;border-radius:50%;width:22px;height:22px;display:inline-flex;' +
      'align-items:center;justify-content:center;font-weight:700;font-size:12px;margin-right:8px">3</span>' +
      'Tap <b style="color:#4fc3f7">"Add"</b></div>' +
      '</div>' +
      '<div style="color:#888;font-size:11px;text-align:center">Your building is already cached. The app works offline once added.</div>' +
      '<div style="text-align:center;margin-top:14px"><button id="pwa-ios-ok" style="padding:8px 24px;' +
      'background:#333;color:#aaa;border:1px solid #555;border-radius:8px;font-size:12px;cursor:pointer">Got it</button></div>' +
      '</div>';
    document.body.appendChild(overlay);
    document.getElementById('pwa-ios-ok').addEventListener('click', function() { overlay.remove(); });
    console.log('§PWA_INSTALL ios_guide_shown');
  }

  // §S283 3.2: CI-gated update check
  function _checkUpdate() {
    var ov = _createProgressOverlay();
    ov.setText('Checking for updates...');
    ov.setProgress(10);

    // Step 1: Get local version from sw.js via MessageChannel, then fetch remote sw.js
    var localVerPromise;
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      localVerPromise = new Promise(function(resolve) {
        var ch = new MessageChannel();
        ch.port1.onmessage = function(ev) { resolve(ev.data.version || 'v0'); };
        navigator.serviceWorker.controller.postMessage({ type: 'GET_PRECACHE' }, [ch.port2]);
      });
    } else {
      localVerPromise = Promise.resolve('v0');
    }

    localVerPromise.then(function(localVersionStr) {
      // J6-L3 (bim-ootb #4243): CACHE_VERSION is 'v' + 8 hex derived from the files the worker serves (it was a counted number), so it is never compared as a number:
      // the same string = up to date, any other = an update.
      var localVer = String(localVersionStr || 'v0');
      return fetch('sw.js', { cache: 'no-store' })
        .then(function(r) { return r.text(); })
        .then(function(text) {
          var match = text.match(/CACHE_VERSION\s*=\s*['"](v[0-9a-z]+)['"]/);
          if (!match) throw new Error('Cannot read remote version');
          var remoteVer = match[1];
          ov.setProgress(30);

        if (remoteVer === localVer) {
          ov.setText('You are up to date (' + localVer + ')');
          ov.setProgress(100);
          setTimeout(function() { ov.close(); }, 2000);
          return;
        }

        // Step 2: Verify CI green on latest main commit
        ov.setText('Verifying CI status...');
        return fetch('https://api.github.com/repos/red1oon/bim-ootb/actions/runs?branch=main&status=success&per_page=1')
          .then(function(r) { return r.json(); })
          .then(function(data) {
            ov.setProgress(50);
            if (!data.workflow_runs || data.workflow_runs.length === 0) {
              ov.setText('Not Ready, Try Later');
              ov.setProgress(100);
              console.log('§PWA_UPDATE ci=no_success_runs');
              setTimeout(function() { ov.close(); }, 3000);
              return;
            }
            console.log('§PWA_UPDATE ci=success');
            // Step 3: Fetch changelog
            return _fetchChangelog(remoteVer, localVer, ov);
          });
      });
    }).catch(function(err) {
      ov.setText('Cannot check now. Try when online.');
      console.warn('§PWA_UPDATE error', err.message);
      setTimeout(function() { ov.close(); }, 2000);
    });
  }

  // §S283 3.4: Show commit changelog with OK/Cancel
  function _fetchChangelog(remoteVer, localVer, ov) {
    ov.setText('Fetching changelog...');
    return fetch('https://api.github.com/repos/red1oon/bim-ootb/commits?sha=main&per_page=20')
      .then(function(r) { return r.json(); })
      .then(function(commits) {
        ov.setProgress(70);
        var changes = [];
        for (var i = 0; i < commits.length; i++) {
          var msg = commits[i].commit.message.split('\n')[0]; // first line only
          changes.push(msg);
          // Stop at a commit that names our installed version (old numbered versions only; a derived one is named by no commit)
          if (msg.indexOf(localVer) !== -1) break;
        }
        console.log('§PWA_UPDATE changelog=' + changes.length + ' items');

        // Render changelog
        var statusEl = document.getElementById('pwa-status');
        statusEl.innerHTML = '<div style="color:#4fc3f7;font-weight:700;margin-bottom:8px">Update Available: ' +
          localVer + ' \u2192 ' + remoteVer + '</div>' +
          '<div style="text-align:left;max-height:180px;overflow-y:auto;margin-bottom:12px">' +
          changes.map(function(c) {
            return '<div style="font-size:12px;color:#ccc;padding:3px 0;border-bottom:1px solid #222">\u2022 ' +
              c.replace(/</g, '&lt;') + '</div>';
          }).join('') + '</div>';
        ov.setProgress(100);

        // OK / Cancel buttons
        ov.showButtons(
          '<button id="pwa-update-ok" style="padding:8px 24px;background:#4fc3f7;color:#000;border:none;' +
          'border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;margin-right:10px">OK</button>' +
          '<button id="pwa-update-cancel" style="padding:8px 24px;background:#333;color:#aaa;border:1px solid #555;' +
          'border-radius:8px;font-size:13px;cursor:pointer">Cancel</button>'
        );

        document.getElementById('pwa-update-ok').addEventListener('click', function() {
          console.log('§PWA_UPDATE confirmed ' + remoteVer);
          _applyUpdate(ov);
        });
        document.getElementById('pwa-update-cancel').addEventListener('click', function() {
          console.log('§PWA_UPDATE cancelled');
          ov.close();
        });
        // Esc to cancel
        var _escHandler = function(e) {
          if (e.key === 'Escape') { ov.close(); console.log('§PWA_UPDATE cancelled'); document.removeEventListener('keydown', _escHandler); }
        };
        document.addEventListener('keydown', _escHandler);
      });
  }

  // §S283 3.5: Apply update — re-cache all + reload
  function _applyUpdate(ov) {
    ov.setText('Updating...');
    ov.setProgress(0);
    // Tell new sw.js to take over
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' });
    }
    // Force sw.js re-register to pick up new CACHE_VERSION
    navigator.serviceWorker.register('sw.js').then(function(reg) {
      reg.update().then(function() {
        ov.setText('Updated! Reloading...');
        ov.setProgress(100);
        setTimeout(function() { window.location.reload(); }, 1000);
      });
    });
  }

  // §S283 4.1: Share Project (Web Share API or clipboard)
  function _shareProject() {
    var url = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: 'BIM OOTB',
        text: 'View this building in your browser. Install for offline use.',
        url: url
      }).then(function() {
        console.log('§PWA_SHARE native');
      }).catch(function() {});
    } else {
      navigator.clipboard.writeText(url).then(function() {
        if (A.status) A.status.textContent = 'Link copied';
        console.log('§PWA_SHARE clipboard');
      });
    }
  }

  // §S283: Handle ?action= params from PWA shortcuts
  (function() {
    var params = new URLSearchParams(window.location.search);
    var action = params.get('action');
    if (action === 'update') {
      // Delay until viewer is loaded
      setTimeout(_checkUpdate, 2000);
    } else if (action === 'share') {
      setTimeout(_shareProject, 1000);
    }
  })();

  // Expose for external access
  A.checkUpdate = _checkUpdate;
  A.shareProject = _shareProject;
  A.startOfflineDownload = _startOfflineDownload;

  // §2 — Panel Focus Model (Tab to cycle, arrows within, mouse steals focus)
  var _panels = [];
  var _focusedPanel = null;
  var _focusStack = [];  // Esc pops back to previous panel

  function _registerPanel(id, el, nav, closeFn) {
    _panels.push({ id: id, el: el, nav: nav, close: closeFn || null });
    console.log('§PANEL_REGISTER id=' + id + ' hasNav=' + !!nav + ' hasClose=' + !!closeFn + ' totalPanels=' + _panels.length + ' allIds=[' + _panels.map(function(p){return p.id;}).join(',') + ']');
    // Desktop only — no focus glow on mobile touch
    if (!window._isMobile) {
      el.addEventListener('pointerdown', function() { _focusPanel(id); });
    }
  }
  function _focusPanel(id) {
    // Push current to stack before switching — §G2 fix: deduplicate
    var prevId = _focusedPanel ? _focusedPanel.id : 'none';
    if (_focusedPanel) {
      var _di = _focusStack.indexOf(_focusedPanel.id);
      if (_di >= 0) _focusStack.splice(_di, 1);
      _focusStack.push(_focusedPanel.id);
      if (_focusStack.length > 8) _focusStack.shift();
      _focusedPanel.el.style.boxShadow = '';
    }
    _focusedPanel = null;
    var found = false, checkedIds = [];
    for (var i = 0; i < _panels.length; i++) {
      var p = _panels[i];
      if (p.id === id) {
        var vis = p.el.style.display !== 'none' && p.el.offsetWidth > 0;
        checkedIds.push(p.id + '(vis=' + vis + ',w=' + p.el.offsetWidth + ')');
        if (vis) { _focusedPanel = p; found = true; break; }
      }
    }
    if (_focusedPanel) {
      _focusedPanel.el.style.boxShadow = 'inset 3px 0 0 #4fc3f7';
      var body = _focusedPanel.el.querySelector('.panel-body');
      var expanded = false;
      if (body && body.classList.contains('collapsed')) {
        body.classList.remove('collapsed');
        expanded = true;
      }
      var hasNav = !!_focusedPanel.nav;
      var hasClose = !!_focusedPanel.close;
      console.log('§PANEL_FOCUS id=' + id + ' prev=' + prevId + ' hasNav=' + hasNav + ' hasClose=' + hasClose + ' expanded=' + expanded + ' stack=[' + _focusStack.join(',') + ']');
    } else {
      console.log('§PANEL_FOCUS_FAIL id=' + id + ' checked=[' + checkedIds.join(',') + '] totalPanels=' + _panels.length + ' allIds=[' + _panels.map(function(p){return p.id;}).join(',') + ']');
    }
  }
  function _blurPanel() {
    if (!_focusedPanel) { console.log('§PANEL_BLUR no-op (none focused)'); return; }
    var id = _focusedPanel.id;
    _focusedPanel.el.style.boxShadow = '';
    _focusedPanel = null;
    if (_focusStack.length) {
      var prevId = _focusStack.pop();
      console.log('§PANEL_BLUR id=' + id + ' → pop stack → ' + prevId + ' remaining=[' + _focusStack.join(',') + ']');
      _focusPanel(prevId);
    } else {
      console.log('§PANEL_BLUR id=' + id + ' → stack empty → unfocused');
    }
  }
  function _cyclePanel(dir) {
    var visible = _panels.filter(function(p) {
      return p.el.style.display !== 'none' && p.el.offsetWidth > 0;
    });
    if (!visible.length) { console.log('§PANEL_TAB no visible panels (total=' + _panels.length + ')'); return; }
    var idx = _focusedPanel ? visible.indexOf(_focusedPanel) : -1;
    var next = (idx + dir + visible.length) % visible.length;
    console.log('§PANEL_TAB dir=' + dir + ' from=' + (_focusedPanel ? _focusedPanel.id : 'none') + ' idx=' + idx + ' next=' + next + ' visible=[' + visible.map(function(p){return p.id;}).join(',') + ']');
    _focusPanel(visible[next].id);
  }

  A._registerPanel = _registerPanel;
  window._registerPanel = _registerPanel;
  window._focusPanel = _focusPanel;
  window._blurPanel = _blurPanel;
  window._cyclePanel = _cyclePanel;
  window._zoomStep = _zoomStep;   // §S281: audit-visible (was a +/- false "dead" — fn is closure-local)
  window._cycleRoom = _cycleRoom; // §S281: audit-visible (was an r false "dead" — fn is closure-local)
  window._shortcuts = _shortcuts; // §S281: exposed so InputReg.checkShortcuts() can self-audit
  window._panels = _panels;
  window._focusStack = _focusStack; // §S280: exposed for [] double-tap
  // §S281 P0: expose CURRENT focused panel (a reassigned var, so via getter) for the
  // input registry facade + focusOnlyLatest. _focusStack only holds PREVIOUS focuses.
  window._getFocusedPanel = function() { return _focusedPanel; };

  // §KBD_EDITABLE_BEGIN (prompts/VIEWER_ELEMENT_PARTS.md §S-G4b) — read as text by viewer/tests/witness_kbd_editable_route.js: keep this block self-contained.
  // A key aimed at an editable field is TEXT, not a command: a router must not consume it (typing `Fin plate` into Find lost the space).
  function _kbdEditable(t) {
    if (!t) return false;
    var n = t.tagName;
    return n === 'INPUT' || n === 'TEXTAREA' || n === 'SELECT' || t.isContentEditable === true;
  }
  // The panel-focused routing condition (arrows, space, ctrl+space, paging, Home/End, select-all, Enter). The ONLY change vs before: a plain space
  // typed into an editable field is not routed. Every other key keeps its routing.
  function _kbdPanelRouteConsumes(e, noMod) {
    if (e.key === ' ' && noMod && _kbdEditable(e.target)) return false;
    return ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.key) >= 0 ||
      (e.key === ' ' && noMod) ||
      (e.ctrlKey && e.key === ' ') ||
      (e.key === 'PageUp') || (e.key === 'PageDown') ||
      (e.key === 'Home') || (e.key === 'End') ||
      (e.shiftKey && ['ArrowUp', 'ArrowDown'].indexOf(e.key) >= 0) ||
      (e.ctrlKey && e.key === 'a') ||
      (e.key === 'Enter');
  }
  window._kbdEditable = _kbdEditable;
  // §KBD_EDITABLE_END

  // ── Keyboard handler ──────────────────────────────────────────
  // ORIGINAL shortcuts preserved. Sequence engine + panel focus added on top.
  window.addEventListener('keydown', function(e) {
    if (window._isMobile) return; // §5 mobile guard

    // Command palette open? Let it handle its own keys
    // §14.4: the help panel now stays open — only keys typed INSIDE it are its own; the viewer's shortcuts work beside it
    var _palEl = document.getElementById('cmd-palette');
    if (_palEl && _palEl.contains(document.activeElement)) { console.log('§KBD_ROUTE palette active, pass-through key=' + e.key); return; }

    // Always-on modifier shortcuts
    // Alt+Z = 3-state cycle Off→X-Ray→Bbox→Off (Blender Alt+Z convention, extended). Alt+X
    // deleted — merged into this single cycle, see A.cycleXrayBboxMode (tools.js).
    if (e.altKey && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); if (typeof A.cycleXrayBboxMode === 'function') A.cycleXrayBboxMode(); console.log('§KBD_ROUTE Alt+Z → xray-cycle'); if (window.S) window.S('KBD_ROUTE', 'Alt+Z → xray-cycle', { xray: true }); return; }
    // Alt+S = still-refine — progressive TAA supersample of the current camera view (2026-07-15,
    // user ask). Cancels itself on any interaction via the A.markDirty() wrap in effects.js.
    if (e.altKey && (e.key === 's' || e.key === 'S')) { e.preventDefault(); if (typeof A.toggleStillRefineUI === 'function') A.toggleStillRefineUI(); else if (typeof A.toggleStillRefine === 'function') A.toggleStillRefine(); console.log('§KBD_ROUTE Alt+S → still-refine'); return; }
    // §GI_POC (sandbox spike, feat/ssgi-composer-poc, isolated branch — not a shipped feature)
    if (e.altKey && (e.key === 'g' || e.key === 'G')) { e.preventDefault(); if (typeof A.toggleGIPreview === 'function') A.toggleGIPreview(); console.log('§KBD_ROUTE Alt+G → GI preview (N8AO POC)'); return; }
    if (e.altKey && (e.key === 'j' || e.key === 'J')) { e.preventDefault(); if (typeof A.toggleSSGIPreview === 'function') A.toggleSSGIPreview(); console.log('§KBD_ROUTE Alt+J → SSGI preview (realism-effects spike)'); return; }
    // §CINEMA_SHORTCUT (2026-07-17, user: "Cinema... no shortcut... What do u suggest?" — confirmed
    // Alt+C, distinct namespace from plain 'c' (Clash), no conflict). Previously only reachable via
    // the Sunglass panel's Cinema row (panels.js) — user separately confirmed Cinema Orbit works
    // fine without ever pressing Alt+S first, just adjust the starting camera view and go.
    if (e.altKey && (e.key === 'c' || e.key === 'C')) { e.preventDefault(); if (typeof A.startMaxQualityOrbit === 'function') A.startMaxQualityOrbit(); else if (typeof A.startCinemaOrbit === 'function') A.startCinemaOrbit(); console.log('§KBD_ROUTE Alt+C → MaxQ movie (toggle=cancel)'); return; }
    // §PHOTO_POPULATE (2026-07-17): Alt+P toggles the fabricated staffage layer (people + trees),
    // separate from Alt+S. Distinct namespace from plain 'p' — no conflict.
    if (e.altKey && (e.key === 'p' || e.key === 'P')) { e.preventDefault(); if (typeof A.togglePopulate === 'function') A.togglePopulate(); console.log('§KBD_ROUTE Alt+P → populate (staffage)'); return; }
    if (e.key === 'F1') { e.preventDefault(); console.log('§KBD_ROUTE F1 → help'); showCommandPalette(); return; }
    if (e.key === 'F11') { e.preventDefault(); console.log('§KBD_ROUTE F11 → fullscreen'); A.toggleFullscreen(); return; }
    // Ctrl/Cmd+S = Save Building, Ctrl/Cmd+O = Open Building — preventDefault suppresses the browser's
    // own Save-page / Open-file so the native app-style dialogs take over (traditional document verbs).
    if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { e.preventDefault(); console.log('§KBD_ROUTE Ctrl+S → save'); if (A.saveModelDb) A.saveModelDb(); return; }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'o' || e.key === 'O')) { e.preventDefault(); console.log('§KBD_ROUTE Ctrl+O → open'); if (A.openModelDb) A.openModelDb(); return; }

    var noMod = !e.ctrlKey && !e.altKey && !e.metaKey;
    var notInput = !_kbdEditable(e.target);

    // §S280 / §HSF-5b: Backspace = undo, \ = redo — now route through the ONE universal timeline
    // (skip-audit + replay + read-only picks), not the retired raw scene-undo.
    if (noMod && notInput && e.key === 'Backspace') {
      e.preventDefault();
      if (window.UniversalHistory) { UniversalHistory.open(); UniversalHistory.undo(); }
      else if (window._doSceneUndo) window._doSceneUndo();
      return;
    }
    if (noMod && notInput && e.key === '\\') {
      e.preventDefault();
      if (window.UniversalHistory) { UniversalHistory.open(); UniversalHistory.redo(); }
      else if (window._doSceneRedo) window._doSceneRedo();
      return;
    }

    // Tab — cycle panel focus (§2)
    if (e.key === 'Tab' && notInput) {
      e.preventDefault();
      console.log('§KBD_ROUTE tab shift=' + e.shiftKey + ' panels=' + _panels.length + ' focused=' + (_focusedPanel ? _focusedPanel.id : 'none'));
      _cyclePanel(e.shiftKey ? -1 : 1);
      return;
    }

    // Panel-focused keys: arrows, space, ctrl+space, escape, typeahead
    if (_focusedPanel && _focusedPanel.nav) {
      if (_kbdPanelRouteConsumes(e, noMod)) {
        e.preventDefault();
        console.log('§KBD_ROUTE panel=' + _focusedPanel.id + ' key=' + e.key + ' shift=' + e.shiftKey + ' ctrl=' + e.ctrlKey);
        _focusedPanel.nav.onKey(e);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        console.log('§KBD_ROUTE esc panel=' + _focusedPanel.id + ' hasClose=' + !!_focusedPanel.close);
        if (_focusedPanel.close) { _focusedPanel.close(); console.log('§PANEL_CLOSE id=' + _focusedPanel.id); }
        _blurPanel();
        return;
      }
      // §S277b: Shortcuts take priority over typeahead — h/n/etc must not be swallowed
      if (noMod && notInput && e.key.length === 1 && _shortcuts[e.key.toLowerCase()]) {
        // Fall through to shortcut engine below — don't consume as typeahead
      }
      // Typeahead within focused panel (single printable char, no modifier)
      else if (noMod && notInput && e.key.length === 1 && e.key !== '?' && _focusedPanel.nav.onTypeahead) {
        console.log('§KBD_ROUTE typeahead panel=' + _focusedPanel.id + ' char=' + e.key);
        _focusedPanel.nav.onTypeahead(e.key);
        return;
      }
    }

    // ROOM_CYCLE_HOME_SHORTCUTS.md — plain Home resets the R-cycle + fits a tight exterior frame,
    // but ONLY in the genuine gap where Home is otherwise unclaimed: placed AFTER the _focusedPanel
    // block above (so a focused list-nav panel keeps owning Home for jump-to-top, case 2 in the
    // spec's Confirmed facts) and guarded off whenever corridor-nav is active (navigate_engine.js's
    // own separate keydown listener already owns Home for route-reset via A._nav.active, case 1) —
    // NOT placed in the top "always-on modifiers" section, which runs before the panel-focus check
    // and would wrongly steal case 2.
    if (noMod && notInput && e.key === 'Home' && !(A._nav && A._nav.active) && !_focusedPanel) {
      e.preventDefault();
      _homeResetAndFrame();
      return;
    }

    if (!noMod || !notInput) { console.log('§KBD_ROUTE drop key=' + e.key + ' noMod=' + noMod + ' notInput=' + notInput); return; }

    // Arrow ←→ — step section slider when section panel is visible
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !_focusedPanel) {
      var secPanel = document.getElementById('section-slider-panel');
      var slider = document.getElementById('section-slider');
      if (secPanel && secPanel.style.display !== 'none' && slider) {
        e.preventDefault();
        var step = parseFloat(slider.step) || 0.1;
        var val = parseFloat(slider.value) + (e.key === 'ArrowRight' ? step : -step);
        val = Math.max(parseFloat(slider.min), Math.min(parseFloat(slider.max), val));
        slider.value = val;
        if (typeof A.updateSectionPlane === 'function') A.updateSectionPlane(val);
        console.log('§KBD_SLIDER key=' + e.key + ' val=' + val.toFixed(2) + ' min=' + slider.min + ' max=' + slider.max + ' step=' + slider.step);
        return;
      }
    }

    // ? — command palette
    if (e.key === '?') { e.preventDefault(); console.log('§KBD_ROUTE ? → palette'); showCommandPalette(); return; }

    // §S280: Esc universal — close pill, then close any visible panel
    if (e.key === 'Escape') {
      e.preventDefault();
      // Close pill if open
      if (document.getElementById('mobile-pill') && document.getElementById('mobile-pill').style.display !== 'none') {
        if (typeof window.toggleMobilePill === 'function') window.toggleMobilePill();
        console.log('§KBD_ESC → close pill');
        return;
      }
      // Close last visible dynamic panel (find, clash, issues, etc.)
      var _dynPanels = document.querySelectorAll('#find-panel, #issues-panel, .glass-panel, #cmd-palette');
      for (var _di = _dynPanels.length - 1; _di >= 0; _di--) {
        var _dp = _dynPanels[_di];
        if (_dp.style.display !== 'none' && _dp.offsetWidth > 0) {
          var closeBtn = _dp.querySelector('.bim-panel-close, .panel-toggle, [id$="-close"]');
          if (closeBtn) closeBtn.click();
          else _dp.style.display = 'none';
          console.log('§KBD_ESC → close ' + (_dp.id || 'panel'));
          return;
        }
      }
      console.log('§KBD_ESC no-op (nothing to close)');
      return;
    }

    // Key sequence engine
    clearTimeout(_seqTimer);
    var prevSeq = _seq;
    _seq += e.key.toLowerCase();

    var hasExact = !!_shortcuts[_seq];
    var hasLonger = _isPrefix(_seq);
    console.log('§KBD_SEQ_ENGINE input=' + e.key + ' prevSeq="' + prevSeq + '" seq="' + _seq + '" exact=' + hasExact + ' prefix=' + hasLonger);

    if (hasExact && !hasLonger) {
      e.preventDefault(); // §S280d: block keypress so char doesn't enter focused input (e.g. 'f' → Find)
      console.log('§KBD_SEQ_FIRE seq=' + _seq + ' (immediate, no longer prefix)');
      _dispatchSeq(_seq);
      _seq = '';
      _showSeqHint('');
      return;
    }
    if (hasLonger) {
      e.preventDefault();
      console.log('§KBD_SEQ_WAIT seq=' + _seq + ' (prefix of longer, waiting ' + _SEQ_MS + 'ms)');
      _showSeqHint(_seq);
      _seqTimer = setTimeout(function() {
        if (_shortcuts[_seq]) {
          console.log('§KBD_SEQ_FIRE seq=' + _seq + ' (timeout, exact match)');
          _shortcuts[_seq]();
        } else {
          console.log('§KBD_SEQ_TIMEOUT seq=' + _seq + ' (no match, discarded)');
        }
        _seq = '';
        _showSeqHint('');
      }, _SEQ_MS);
      return;
    }
    // No match, no prefix — reset
    console.log('§KBD_SEQ_DISCARD seq=' + _seq + ' (no match, no prefix)');
    _seq = '';
    _showSeqHint('');
  });

  // §S280: Undo/Redo — shared by keyboard + buttons
  var _undoBtn = document.getElementById('undo-btn');
  var _redoBtn = document.getElementById('redo-btn');

  function _updateUrButtons() {
    if (!A.db || !window.KernelOps) return;
    // Check if undo is available
    var hasUndo = false, hasRedo = false;
    try {
      var u = A.db.exec('SELECT id FROM kernel_ops WHERE undone = 0 ORDER BY id DESC LIMIT 1');
      hasUndo = u.length > 0 && u[0].values.length > 0;
      var r = A.db.exec('SELECT id FROM kernel_ops WHERE undone = 1 ORDER BY id ASC LIMIT 1');
      hasRedo = r.length > 0 && r[0].values.length > 0;
    } catch(e) {}
    if (_undoBtn) { _undoBtn.classList.toggle('active-undo', hasUndo); }
    if (_redoBtn) { _redoBtn.classList.toggle('active-redo', hasRedo); }
  }

  // §HSF-5b: delegate to the universal timeline (ONE undo path). Back-compat shim for any caller.
  window._doSceneUndo = function() {
    if (window.UniversalHistory) { UniversalHistory.open(); UniversalHistory.undo(); return; }
    if (!window.KernelOps || !A.db) { A.status.textContent = 'No ops to undo'; return; }
    var op = KernelOps.undoOp(A.db);
    if (op) {
      A.status.textContent = 'Undo: ' + op.op_type;
      console.log('§UNDO type=' + op.op_type + ' id=' + op.id);
    } else {
      A.status.textContent = 'Nothing to undo';
    }
    _updateUrButtons();
  };
  window._doSceneRedo = function() {
    if (window.UniversalHistory) { UniversalHistory.open(); UniversalHistory.redo(); return; }
    if (!window.KernelOps || !A.db) { A.status.textContent = 'No ops to redo'; return; }
    var op = KernelOps.redoOp(A.db);
    if (op) {
      A.status.textContent = 'Redo: ' + op.op_type;
      console.log('§REDO type=' + op.op_type + ' id=' + op.id);
    } else {
      A.status.textContent = 'Nothing to redo';
    }
    _updateUrButtons();
  };

  // Update button state when any kernel_op is committed
  var _origCommitOp = window.KernelOps ? KernelOps.commitOp : null;
  if (_origCommitOp) {
    KernelOps.commitOp = function() {
      var result = _origCommitOp.apply(this, arguments);
      _updateUrButtons();
      return result;
    };
  }
  // Initial state
  setTimeout(_updateUrButtons, 2000);
}

// ── Implementing FLY_TOUR_DLOD_SCALE.md §14 (bim-compiler prompts/Viewer/) — GPU degradation
// decision logic. Witnesses: W-GPU-WARN-FIRSTRUN / -DEGRADED / -RECOVERED / -NONAG.
// Pure logic, no DOM/GPU access — node witnesses drive it with a mocked localStorage-shaped
// `storage` ({getItem,setItem,removeItem}). `onWarn(msg)` fires ONLY when a toast should show.
// Returns 'skip' | 'init' | 'warn' | 'nonag' | 'update' (witness-readable outcome tag).
//
// DON'T-NAG MECHANISM (§14 left this open; pinned here): PERSISTED, via localStorage key
// `bim_gpu_warned` holding the exact degraded signature ("<renderer>|<multiDraw>") already warned
// about. A session-only dismissed-flag was rejected because every fresh page load is a new JS
// session — it would re-toast on every open, exactly the nagging §14 forbids. The toast re-shows
// only when the degraded signature CHANGES (degrades further, or recovers then re-degrades); the
// flag is cleared on any same-or-improved load so a future degradation warns again.
function gpuBaselineCheck(gpu, md, storage, onWarn) {
  if (typeof gpu !== 'string' || typeof md !== 'boolean' || !storage) return 'skip';
  var raw = storage.getItem('bim_gpu_lastgood');
  var nowSig = JSON.stringify({ renderer: gpu, multiDraw: md, ts: Date.now() });
  var last = null;
  if (raw) { try { last = JSON.parse(raw); } catch (e) { last = null; } }
  if (!last || typeof last.renderer !== 'string') {
    // First-ever run (or unreadable stored blob): nothing to compare against — just store.
    storage.setItem('bim_gpu_lastgood', nowSig);
    console.log('§GPU_BASELINE_INIT gpu=' + gpu + ' multi_draw=' + md);
    return 'init';
  }
  // §14 heuristic — EXACTLY this simple by spec ("do not over-engineer a full GPU classifier"):
  // DEGRADED = multiDraw true→false, OR renderer string moved discrete-looking → integrated-looking.
  var degraded = (last.multiDraw === true && md === false) ||
    (/nvidia|amd|radeon/i.test(last.renderer) && /intel|uhd|iris/i.test(gpu));
  if (degraded) {
    // Baseline deliberately NOT overwritten — last-known-good stays meaningful so the warning
    // still fires against the true baseline on later checks (W-GPU-WARN-DEGRADED semantics).
    console.log('§GPU_DEGRADED_WARN was=' + last.renderer + ' multi_draw=' + last.multiDraw +
      ' now=' + gpu + ' multi_draw=' + md);
    var sig = gpu + '|' + md;
    if (storage.getItem('bim_gpu_warned') === sig) {
      console.log('§GPU_DEGRADED_NONAG same degraded signature already warned, toast suppressed sig=' + sig);
      return 'nonag';
    }
    storage.setItem('bim_gpu_warned', sig);
    if (onWarn) onWarn('Rendering fell back to a slower GPU (' + gpu + ') — if this seems wrong, check GPU drivers or reboot.');
    return 'warn';
  }
  // Same or IMPROVED: silently refresh what "good" means (a fixed driver / back on the dGPU must
  // not stay pinned to a stale weaker baseline) and clear the warned flag so a future degrade warns.
  storage.setItem('bim_gpu_lastgood', nowSig);
  storage.removeItem('bim_gpu_warned');
  return 'update';
}

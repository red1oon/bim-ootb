// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-MODEL-EDGES. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-EDGE-LINES. model_edges.js: the ONE owner of "draw the model's edges as black lines" (a display style).
// One screen pass over the scene's depth, after the page's own render: black where the depth bends by more than BEND of a pixel's width. No geometry is made; nothing runs while it is off.
// ModelEdges.make(THREE, renderer) → { render(scene, camera), dispose() }. Only meshes make edges: lines, points and sprites are left out of the depth. Log: §MODEL_EDGES.
(function (root) {
  'use strict';
  var BEND = 0.72;   // measured on Revit's own pictures: 91.6 % of its lines, 98.6 % of ours are its lines
  var FRAG = [
    'precision highp float; uniform highp sampler2D tDepth; uniform vec2 px; uniform float near, far, pixel, bend; uniform bool ortho; varying vec2 vUv;',
    // the value that is straight across a plane: the distance itself (parallel view), one over it (perspective)
    'float lin(vec2 o) { float d = texture2D(tDepth, vUv + o * px).x; return ortho ? near + d * (far - near) : (1.0 - d) / near + d / far; }',
    'void main() {',
    '  if (texture2D(tDepth, vUv).x >= 1.0) discard;',
    '  float c = lin(vec2(0.0));',
    '  float h = abs(lin(vec2(1.0, 0.0)) + lin(vec2(-1.0, 0.0)) - 2.0 * c), v = abs(lin(vec2(0.0, 1.0)) + lin(vec2(0.0, -1.0)) - 2.0 * c);',
    '  float b = max(h, v);',   // in pixels of width at that distance: parallel, pixel = its width; perspective, a pixel is z * pixel wide and a change of 1/z is worth z * z
    '  if ((ortho ? b / pixel : b / (c * pixel)) <= bend) discard;',
    '  gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);',
    '}'].join('\n');
  function make(T, renderer) {
    var size = new T.Vector2(), target = null, cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), page = new T.Scene(), frames = 0;
    var flat = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false });
    var mat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: FRAG, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      uniforms: { tDepth: { value: null }, px: { value: new T.Vector2() }, near: { value: 1 }, far: { value: 2 }, pixel: { value: 1 }, ortho: { value: false }, bend: { value: BEND } } });
    var quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; page.add(quad);
    function render(scene, camera) {
      renderer.getDrawingBufferSize(size);
      if (!target || target.width !== size.x || target.height !== size.y) {
        if (target) { target.depthTexture.dispose(); target.dispose(); }
        target = new T.WebGLRenderTarget(size.x, size.y, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
        target.depthTexture = new T.DepthTexture(size.x, size.y, T.FloatType);
      }
      var hidden = [], u = mat.uniforms, was = { target: renderer.getRenderTarget(), auto: renderer.autoClear, over: scene.overrideMaterial, back: scene.background, shadow: renderer.shadowMap.autoUpdate };
      scene.traverseVisible(function (o) { if ((o.isLine || o.isPoints || o.isSprite || (o.userData && o.userData.noEdges)) && o.visible) hidden.push(o); });
      hidden.forEach(function (o) { o.visible = false; });
      try {
        scene.overrideMaterial = flat; scene.background = null; renderer.shadowMap.autoUpdate = false; renderer.autoClear = true;
        renderer.setRenderTarget(target); renderer.render(scene, camera);
      } finally {
        hidden.forEach(function (o) { o.visible = true; });
        scene.overrideMaterial = was.over; scene.background = was.back; renderer.shadowMap.autoUpdate = was.shadow; renderer.setRenderTarget(was.target);
      }
      u.tDepth.value = target.depthTexture; u.px.value.set(1 / size.x, 1 / size.y); u.near.value = camera.near; u.far.value = camera.far; u.ortho.value = !!camera.isOrthographicCamera;
      u.pixel.value = camera.isOrthographicCamera ? (camera.top - camera.bottom) / camera.zoom / size.y : 2 / camera.projectionMatrix.elements[5] / size.y;
      renderer.autoClear = false; renderer.render(page, cam); renderer.autoClear = was.auto;
      if (!frames++) console.log('§MODEL_EDGES on size=' + size.x + 'x' + size.y + ' view=' + (u.ortho.value ? 'parallel' : 'perspective') + ' bend=' + u.bend.value + ' left_out=' + hidden.length + ' (lines, points, sprites)');
    }
    return { render: render, uniforms: mat.uniforms, dispose: function () { if (target) { target.depthTexture.dispose(); target.dispose(); } mat.dispose(); flat.dispose(); quad.geometry.dispose(); console.log('§MODEL_EDGES off frames=' + frames); } };
  }
  var API = { make: make, BEND: BEND };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ModelEdges = API;
})(typeof self !== 'undefined' ? self : this);

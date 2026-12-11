// Implementing prompts/NL_VOICE.md §G17 (4) Part B — Witness: W-VOICE-VOSK (nl/tests/witness_voice_vosk.js), W-VOICE V7 (nl/tests/witness_voice.js)
// An ENGINE for nl/voice.js: offline speech recognition with vosk-browser (WebAssembly) and the per-turn phrase list as Vosk's grammar.
// The model is NEVER bundled: it downloads once, on the first time voice is turned on (never on page load), after the page has stated the size;
// vosk-browser's worker keeps it in IndexedDB (IDBFS, keyed on the model URL), so later visits are offline.
(function (root) {
  'use strict';
  var LS_URL = 'nlvoice.vosk_model', LS_OK = 'nlvoice.vosk_ok';
  var DEFAULT_MODEL_URL = 'https://objectstorage.ap-kulai-2.oraclecloud.com/n/ax3cp6tzwuy2/b/bim-ootb/o/voice/vosk-model-small-en-us-0.15.tar.gz', DEFAULT_LIB_URL = 'https://objectstorage.ap-kulai-2.oraclecloud.com/n/ax3cp6tzwuy2/b/bim-ootb/o/voice/vosk-browser-0.0.8.js';   // OCI, uploaded + verified 2026-12-05 (sha256 == the official model / the npm tarball, prompts/NL_VOICE.md)   // set by the deployer (OCI); ?vosk_model= / ?vosk_lib= / localStorage override
  function conf(w, search) {
    var q = new URLSearchParams(search != null ? search : (w && w.location ? w.location.search : '')), ls = w && w.localStorage;
    var get = function (k, ck) { return q.get(k) || (ls && ls.getItem(ck)) || ''; };
    return { modelUrl: get('vosk_model', LS_URL) || DEFAULT_MODEL_URL, libUrl: get('vosk_lib', 'nlvoice.vosk_lib') || DEFAULT_LIB_URL };
  }
  function mb(b) { return (b / 1048576).toFixed(b >= 10485760 ? 0 : 1) + ' MB'; }
  function create(o) {
    var w = o.window || (typeof window !== 'undefined' ? window : {}), spoken = o.spoken, ls = o.storage || w.localStorage;
    var cfg = o.modelUrl != null ? { modelUrl: o.modelUrl, libUrl: o.libUrl || '' } : conf(w), log = o.log || function () {};
    var consent = o.consent || function () { return Promise.resolve(true); };
    var E = { name: 'vosk', cfg: cfg, model: null, rec: null, ctx: null, stream: null, node: null, handlers: null, gen: 0 };
    function sget(k) { try { return ls ? ls.getItem(k) : null; } catch (e) { return null; } }
    function sset(k, v) { try { if (ls) ls.setItem(k, v); } catch (e) { /* private mode */ } }
    function loadLib() {
      if (w.Vosk) return Promise.resolve(true);
      if (!cfg.libUrl) return Promise.resolve(false);
      return new Promise(function (res) { var s = w.document.createElement('script'); s.src = cfg.libUrl; s.onload = function () { res(!!w.Vosk); }; s.onerror = function () { res(false); }; w.document.head.appendChild(s); });
    }
    async function download(onState) {   // first time only: the size is stated, the bytes are counted (this also warms the HTTP cache the library's own fetch then reads)
      var total = 0;
      try { var h = await w.fetch(cfg.modelUrl, { method: 'HEAD' }); total = +h.headers.get('Content-Length') || 0; } catch (e) { /* size unknown: stated as such */ }
      log('§NL_VOICE model_size url=' + cfg.modelUrl + ' bytes=' + total);
      var yes = await consent({ bytes: total, size: total ? mb(total) : 'an unknown size', url: cfg.modelUrl });
      if (!yes) return 'download-declined';
      var r = await w.fetch(cfg.modelUrl, { cache: 'force-cache' });
      if (!r.ok) return 'model-http-' + r.status;
      var len = +r.headers.get('Content-Length') || total, done = 0, rd = r.body.getReader(), lastLog = 0;
      for (;;) { var x = await rd.read(); if (x.done) break; done += x.value.length; onState({ kind: 'download', done: done, total: len }); if (done - lastLog >= 8388608) { lastLog = done; log('§NL_VOICE model_download done=' + done + ' of ' + len); } }
      log('§NL_VOICE model_download done=' + done + ' of ' + len + ' complete'); return true;
    }
    E.prepare = async function (ctl) {
      var onState = ctl.onState || function () {};
      if (!(w.navigator && w.navigator.mediaDevices && w.navigator.mediaDevices.getUserMedia)) return 'no-microphone-api';
      if (!(w.AudioContext || w.webkitAudioContext)) return 'no-audiocontext';
      if (typeof w.WebAssembly === 'undefined') return 'no-webassembly';
      if (!cfg.modelUrl) return 'no-model-url';
      if (E.model) return true;
      if (!(await loadLib())) return 'no-vosk-library';
      var cached = sget(LS_OK) === cfg.modelUrl;
      if (cached) log('§NL_VOICE model cached url=' + cfg.modelUrl);
      else { var d = await download(onState); if (d !== true) return d; }
      onState({ kind: 'model-loading' });
      try { E.model = await w.Vosk.createModel(cfg.modelUrl); } catch (e) { return 'model-load-failed:' + (e && e.message || e); }
      sset(LS_OK, cfg.modelUrl); log('§NL_VOICE model ready url=' + cfg.modelUrl); return true;
    };
    function build(phrases) {   // a recogniser whose grammar is the current list: [unk] absorbs everything else (snap then refuses it)
      if (E.rec) { try { E.rec.remove(); } catch (e) { /* gone */ } E.rec = null; }
      var g = []; (phrases || []).forEach(function (p) { var s = spoken(p); if (s && g.indexOf(s) < 0) g.push(s); }); g.push('[unk]');
      var rec = new E.model.KaldiRecognizer(E.ctx.sampleRate, o.noGrammar ? undefined : JSON.stringify(g));
      try { rec.setWords(true); } catch (e) { /* older library: no per-word confidence */ }   // Part D D5: result.result = [{word, conf, start, end}]
      rec.on('result', function (m) { var t = m && m.result && m.result.text; var h = E.handlers; if (t && h.final) h.final(t, m.result.result || null); });
      rec.on('partialresult', function (m) { var t = m && m.result && m.result.partial, h = E.handlers; if (t && h.interim) h.interim(t); });
      E.rec = rec; E.grammarN = g.length; log('§NL_VOICE grammar n=' + g.length + ' (incl. [unk])'); return rec;
    }
    E.setPhrases = async function (phrases) { if (E.rec) build(phrases); };
    E.start = async function (h) {
      E.handlers = h; var AC = w.AudioContext || w.webkitAudioContext;
      E.ctx = new AC();
      // echoCancellation OFF (prompts/NLP_GUIDED_CATEGORIES.md "VOLUME + HOLD WHILE SPEAKING"): an echo-cancelled capture puts Android Chrome in
      //   voice-CALL audio mode (volume keys on the call stream, speech at call level); Talk is half-duplex, so AEC buys nothing. ?aec=1 = the old way.
      var aec = /[?&]aec=1(&|$)/.test((w.location && w.location.search) || '');
      log('§NL_VOICE mic aec=' + (aec ? 1 : 0));
      try { E.stream = await w.navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: aec, noiseSuppression: true, channelCount: 1 } }); } catch (e) { throw new Error('microphone:' + (e && e.name || e)); }
      build(h.phrases);
      var src = E.ctx.createMediaStreamSource(E.stream), node = E.ctx.createScriptProcessor(4096, 1, 1);   // ScriptProcessor: one code path in every browser; the chunk is posted to the recogniser as-is
      node.onaudioprocess = function (e) { var ch = e.inputBuffer.getChannelData(0), q = 0; for (var i = 0; i < ch.length; i += 16) q += ch[i] * ch[i]; E.lvl = Math.min(1, 4 * Math.sqrt(q / (ch.length / 16)));   // G18 (5): the mic level (RMS, every 16th sample, x4 so speech fills the range) drives the Talk pill's waveform
        if (E.rec) { try { E.rec.acceptWaveformFloat(ch, E.ctx.sampleRate); } catch (err) { /* recogniser swapped */ } } };
      src.connect(node); node.connect(E.ctx.destination); E.node = node;
    };
    // feed a decoded recording instead of the microphone (the witness: Kokoro-spoken phrases). Returns when the audio and a flush are done.
    E.feed = async function (h, samples, sampleRate, keep) {   // keep = reuse the recogniser built for the same grammar (the measurement witness feeds hundreds of clips)
      E.handlers = h; E.ctx = E.ctx || { sampleRate: sampleRate }; E.ctx.sampleRate = sampleRate; if (!(keep && E.rec)) build(h.phrases);
      for (var i = 0; i < samples.length; i += 4096) E.rec.acceptWaveformFloat(samples.subarray(i, Math.min(samples.length, i + 4096)), sampleRate);
    };
    E.flush = function () { if (E.rec) E.rec.retrieveFinalResult(); };   // Part D D7: releasing the Talk pill sends what was said now (the recogniser's final result), not after the next silence
    E.audioState = function () { return E.ctx && E.ctx.state ? E.ctx.state : null; };   // §TALK_DEFAULT: 'suspended' = the browser holds the AudioContext until a gesture (autoplay policy): the recogniser gets no audio yet
    E.resume = function () { return E.ctx && E.ctx.resume ? E.ctx.resume() : Promise.resolve(); };
    E.level = function () { return E.lvl || 0; };   // G18 (5): 0..1, read by the Talk pill each frame
    E.stop = function () { E.lvl = 0; E.gen++; try { if (E.node) E.node.disconnect(); } catch (e) { /* already */ } if (E.stream) E.stream.getTracks().forEach(function (t) { t.stop(); }); if (E.ctx && E.ctx.close) { try { E.ctx.close(); } catch (e) { /* already */ } } if (E.rec) { try { E.rec.remove(); } catch (e) { /* gone */ } } E.rec = E.node = E.stream = null; };
    return E;
  }
  var api = { create: create, conf: conf, mb: mb, DEFAULT_MODEL_URL: DEFAULT_MODEL_URL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.NLVoiceVosk = api;
})(typeof window !== 'undefined' ? window : null);

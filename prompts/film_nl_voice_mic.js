// ⚠ DO NOT REMOVE — the FAKE MICROPHONE of the NL-tab Part 2 film (prompts/FILM_NL_TALKBOX.md PART 2, "How to feed the third voice"). READ THE TAKE LOG: every spoken command must show a real `§NL_VOICE snap heard=…`.
// `--use-file-for-fake-audio-capture` plays ONE file for a whole session; a take with ten commands needs audio per command. So, in the NL tab's frame only, navigator.mediaDevices.getUserMedia returns the stream of a WebAudio
// MediaStreamDestination (silence until a clip is played into it), and window.__fakeMicPlay(base64 WAV) plays a clip into it: the page's own recogniser (Vosk) hears exactly that clip at that moment.
// usage: ctx.addInitScript(INIT) before any page loads · play(frame, wavPath) → { startEpochMs, dur }   (epoch ms of src.start(): the recorder maps it to the take clock)
'use strict';
const fs = require('fs');
const INIT = `(() => { if (!/\\/nl\\/index\\.html$/.test(location.pathname)) return; let ac = null, dest = null, n = 0;
  const ensure = () => { if (!ac) { ac = new AudioContext(); dest = ac.createMediaStreamDestination(); } return ac; };
  navigator.mediaDevices.getUserMedia = async c => { ensure(); if (ac.state === 'suspended') await ac.resume(); console.log('§FAKE_MIC getUserMedia -> WebAudio destination (ctx ' + ac.sampleRate + ' Hz)'); return dest.stream; };
  window.__fakeMicPlay = async b64 => { ensure(); await ac.resume(); const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const buf = await ac.decodeAudioData(u8.buffer), src = ac.createBufferSource(); src.buffer = buf; src.connect(dest); const t0 = performance.timeOrigin + performance.now(); src.start(); n++;
    console.log('§FAKE_MIC play #' + n + ' dur=' + buf.duration.toFixed(3) + ' s'); return { startEpochMs: t0, dur: buf.duration }; };
})();`;
async function play(frame, wavPath) { return frame.evaluate(b64 => window.__fakeMicPlay(b64), fs.readFileSync(wavPath).toString('base64')); }
module.exports = { INIT, play };

/**
 * JamHero Web Audio Sound Engine (v3 — Beat Rush Audition SFX + MP3 Deck + 6 Studio Instruments)
 *
 * Includes:
 * - MP3 / WAV / OGG AudioBuffer deck routed through backing mixer + strict DISPLAY_MODE=MINIMIZED mute
 * - Audition Beat Rush SFX Suite:
 *     - playArrowTick(isMine): crisp tactile Audition arrow key sound
 *     - playWrongKey(): distinct low buzz/error tick on wrong arrow or wrong Duet color
 *     - playPerfectSfx(chain): Audition Perfect cue
 *     - playJudgeSfx(judge): distinct chimes for GREAT / COOL / BAD / MISS
 *     - previewMp3Metronome(audioBuffer, bpm, beatOffsetSec): 4-second BPM alignment test in Lobby
 * - 6 Studio Instruments (Concert Grand Piano, Karplus-Strong Acoustic Guitar, Tube-Amp Electric Guitar,
 *   Electric Bass, Supersaw Synth, Studio Drums) for Built-in songs, MIDI files, Quick Jam & instrument previews!
 */
(function (root) {
  const JH = (root.JamHero = root.JamHero || {});

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function createAudioEngine() {
    let ctx = null;
    let masterGain = null;
    let compressor = null;
    let reverbNode = null;
    let reverbWet = null;
    let channels = {};
    let noiseBuffer = null;
    let tubeDistCurve = null;
    let pianoWave = null;
    let ksCache = new Map();
    let systemMuted = false;

    // Active MP3 playback handles (supports both AudioBufferSourceNode & HTML5 <audio> fallback)
    let activeMp3Source = null;
    let activeHtmlAudio = null;
    let previewMp3Source = null;
    let previewHtmlAudio = null;
    let previewTimers = [];

    const volumes = {
      backing: 0.78,
      mine: 0.94,
      partner: 0.72,
    };

    function buildReverbImpulse(c, seconds = 1.35, decay = 3.2) {
      const len = Math.floor(c.sampleRate * seconds);
      const impulse = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const env = Math.pow(1 - t, decay);
          data[i] = (Math.random() * 2 - 1) * env * (i < 350 ? i / 350 : 1);
        }
      }
      return impulse;
    }

    function buildTubeCurve() {
      const n = 4096;
      const curve = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const x = (i * 2) / n - 1;
        const driven = x * 7.5;
        curve[i] = driven >= 0 ? Math.tanh(driven * 1.15) : Math.tanh(driven * 0.85) * 0.92;
      }
      return curve;
    }

    function buildPianoWave(c) {
      const real = new Float32Array(13);
      const imag = new Float32Array([0, 1.0, 0.58, 0.34, 0.2, 0.13, 0.08, 0.05, 0.03, 0.018, 0.012, 0.008, 0.005]);
      return c.createPeriodicWave(real, imag, { disableNormalization: false });
    }

    function getKarplusStrongBuffer(c, midi, durSec) {
      const m = Math.max(40, Math.min(84, Math.round(midi)));
      const dKey = durSec > 1.0 ? 2 : 1;
      const key = `${m}:${dKey}`;
      if (ksCache.has(key)) return ksCache.get(key);

      const sr = c.sampleRate;
      const freq = midiToFreq(m);
      const totalDur = dKey === 2 ? 2.2 : 1.3;
      const len = Math.floor(sr * totalDur);
      const buf = c.createBuffer(1, len, sr);
      const out = buf.getChannelData(0);

      const period = Math.max(8, Math.round(sr / freq));
      const ring = new Float32Array(period);
      let prevN = 0;
      for (let i = 0; i < period; i++) {
        const rnd = Math.random() * 2 - 1;
        const smooth = 0.55 * rnd + 0.45 * prevN;
        prevN = smooth;
        ring[i] = smooth * (0.65 + 0.35 * Math.sin((Math.PI * i) / period));
      }

      const damp = 0.9965 - Math.max(0, (m - 52) * 0.00014);
      let idx = 0;
      let dcX = 0;
      let dcY = 0;
      for (let i = 0; i < len; i++) {
        const nextIdx = (idx + 1) % period;
        const cur = ring[idx];
        ring[idx] = (0.52 * cur + 0.48 * ring[nextIdx]) * damp;
        const y = cur - dcX + 0.995 * dcY;
        dcX = cur;
        dcY = y;
        out[i] = y * 0.92;
        idx = nextIdx;
      }

      if (ksCache.size > 96) ksCache.clear();
      ksCache.set(key, buf);
      return buf;
    }

    function ensureContext() {
      if (typeof window === 'undefined') return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC({ latencyHint: 'interactive' });

        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -13;
        compressor.knee.value = 16;
        compressor.ratio.value = 5.5;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.12;

        masterGain = ctx.createGain();
        masterGain.gain.value = systemMuted ? 0 : 0.92;

        reverbNode = ctx.createConvolver();
        reverbNode.buffer = buildReverbImpulse(ctx, 1.35, 3.2);
        reverbWet = ctx.createGain();
        reverbWet.gain.value = 0.24;
        reverbNode.connect(reverbWet);
        reverbWet.connect(compressor);

        compressor.connect(masterGain);
        masterGain.connect(ctx.destination);

        channels = {
          backing: ctx.createGain(),
          mine: ctx.createGain(),
          partner: ctx.createGain(),
        };
        channels.backing.gain.value = volumes.backing * 0.68;
        channels.mine.gain.value = volumes.mine * 0.95;
        channels.partner.gain.value = volumes.partner * 0.78;

        channels.backing.connect(compressor);
        channels.mine.connect(compressor);
        channels.partner.connect(compressor);

        const sr = ctx.sampleRate;
        noiseBuffer = ctx.createBuffer(1, sr, sr);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < sr; i++) data[i] = Math.random() * 2 - 1;

        tubeDistCurve = buildTubeCurve();
        pianoWave = buildPianoWave(ctx);
      }
      if (ctx.state === 'suspended' && !systemMuted) {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function setVolumes({ backing, mine, partner }) {
      if (backing !== undefined) volumes.backing = Math.max(0, Math.min(1, backing / 100));
      if (mine !== undefined) volumes.mine = Math.max(0, Math.min(1, mine / 100));
      if (partner !== undefined) volumes.partner = Math.max(0, Math.min(1, partner / 100));
      if (activeHtmlAudio && !systemMuted) {
        activeHtmlAudio.volume = Math.max(0, Math.min(1, volumes.backing));
      }
      if (ctx && channels.backing) {
        const now = ctx.currentTime;
        channels.backing.gain.setTargetAtTime(volumes.backing * 0.68, now, 0.02);
        channels.mine.gain.setTargetAtTime(volumes.mine * 0.95, now, 0.02);
        channels.partner.gain.setTargetAtTime(volumes.partner * 0.78, now, 0.02);
      }
    }

    function setSystemMuted(muted) {
      systemMuted = Boolean(muted);
      if (systemMuted) stopMp3Preview();
      if (activeHtmlAudio) {
        activeHtmlAudio.muted = systemMuted;
        if (systemMuted) {
          try { activeHtmlAudio.pause(); } catch (_) {}
        } else {
          activeHtmlAudio.volume = Math.max(0, Math.min(1, volumes.backing));
          activeHtmlAudio.play().catch(() => {});
        }
      }
      if (!ctx || !masterGain) return;
      const now = ctx.currentTime;
      if (systemMuted) {
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(0, now);
        if (ctx.state === 'running') ctx.suspend().catch(() => {});
      } else {
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(0.92, now, 0.03);
      }
    }

    let smoothedOutLag = 0;
    let hasOutLag = false;

    function getCurrentTime() {
      const c = ensureContext();
      return c ? c.currentTime : performance.now() / 1000;
    }

    /**
     * Hardware-compensated speaker output clock:
     * Uses Web Audio `getOutputTimestamp()` / `outputLatency + baseLatency` so visual Beat Ball,
     * falling arrows, and keypress judgements align to the exact moment sound waves leave the DAC!
     */
    function getOutputTime() {
      const c = ensureContext();
      if (!c) return performance.now() / 1000;
      let lag = (Number(c.outputLatency) || 0) + (Number(c.baseLatency) || 0);
      if (typeof c.getOutputTimestamp === 'function') {
        try {
          const ts = c.getOutputTimestamp();
          if (ts && ts.performanceTime > 0 && ts.contextTime > 0) {
            const estOut = ts.contextTime + (performance.now() - ts.performanceTime) / 1000;
            const measured = c.currentTime - estOut;
            if (Number.isFinite(measured) && measured >= 0 && measured <= 0.45) {
              lag = measured;
            }
          }
        } catch (_) {}
      }
      lag = Math.max(0, Math.min(0.35, lag));
      smoothedOutLag = hasOutLag ? smoothedOutLag * 0.88 + lag * 0.12 : lag;
      hasOutLag = true;
      return c.currentTime - smoothedOutLag;
    }

    function getOutputLatencyMs() {
      getOutputTime();
      return Math.round(smoothedOutLag * 1000);
    }

    function getHtmlAudioTime() {
      return activeHtmlAudio ? activeHtmlAudio.currentTime : null;
    }

    function getDest(channelName) {
      return channels[channelName] || channels.mine;
    }

    // =========================================================================
    // MP3 / AudioBuffer Playback + HTML5 <audio> Fallback & Lobby Metronome Check
    // =========================================================================
    function decodeAudioFile(arrayBuffer) {
      const c = ensureContext();
      if (!c) return Promise.reject(new Error('Trình duyệt không hỗ trợ Web Audio API.'));
      const copy = arrayBuffer.slice(0);
      return new Promise((resolve, reject) => {
        try {
          const maybePromise = c.decodeAudioData(copy, resolve, reject);
          if (maybePromise && typeof maybePromise.then === 'function') {
            maybePromise.then(resolve, reject);
          }
        } catch (err) {
          reject(err);
        }
      });
    }

    function readFileAsArrayBuffer(file) {
      if (file && typeof file.arrayBuffer === 'function') {
        return file.arrayBuffer();
      }
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error || new Error('Không thể đọc tệp'));
        reader.readAsArrayBuffer(file);
      });
    }

    function loadHtmlAudioDuration(objectUrl) {
      return new Promise((resolve, reject) => {
        const el = new Audio();
        el.preload = 'metadata';
        el.onloadedmetadata = () => resolve(Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 180);
        el.onerror = () => reject(new Error('Trình duyệt không hỗ trợ định dạng âm thanh này.'));
        el.src = objectUrl;
      });
    }

    function startMp3Track(songObj, whenAudioTime = null, fromSec=0, onError=()=>{}) {
      stopMp3Track();
      if (!songObj) return;
      const c = ensureContext();

      if (songObj.audioBuffer && c) {
        const src = c.createBufferSource();
        src.buffer = songObj.audioBuffer;
        const mp3Gain = c.createGain();
        mp3Gain.gain.value = 1.05;
        src.connect(mp3Gain);
        mp3Gain.connect(channels.backing);
        const startAt = whenAudioTime !== null ? Math.max(c.currentTime, whenAudioTime) : c.currentTime;
        src.start(startAt, fromSec);
        activeMp3Source = src;
        src.onended = () => {
          if (activeMp3Source === src) activeMp3Source = null;
        };
        return;
      }

      if (songObj.objectUrl) {
        const el = new Audio(songObj.objectUrl);
        el.volume = systemMuted ? 0 : Math.max(0, Math.min(1, volumes.backing));
        el.currentTime = fromSec;
        const failed=()=>{if(activeHtmlAudio===el)onError()};
        const delayMs = whenAudioTime !== null && c ? Math.max(0, (whenAudioTime - c.currentTime) * 1000) : 0;
        activeHtmlAudio = el;
        if (delayMs > 15) {
          setTimeout(() => {
            if (activeHtmlAudio === el && !systemMuted) el.play().catch(failed);
          }, delayMs);
        } else {
          el.play().catch(failed);
        }
      }
    }

    function stopMp3Track() {
      if (activeMp3Source) {
        try { activeMp3Source.stop(); } catch (_) {}
        activeMp3Source = null;
      }
      if (activeHtmlAudio) {
        try { activeHtmlAudio.pause(); activeHtmlAudio.currentTime = 0; } catch (_) {}
        activeHtmlAudio = null;
      }
    }

    const previewClicks = new Set();
    function stopMp3Preview() {
      for (const osc of previewClicks) { try {osc.stop()} catch (_) {} }
      previewClicks.clear();
      if (previewMp3Source) {
        try { previewMp3Source.stop(); } catch (_) {}
        previewMp3Source = null;
      }
      if (previewHtmlAudio) {
        try { previewHtmlAudio.pause(); } catch (_) {}
        previewHtmlAudio = null;
      }
      for (const id of previewTimers) clearTimeout(id);
      previewTimers = [];
    }

    /**
     * Play ~6.5 seconds of an uploaded MP3 right at its energetic chorus drop with crisp
     * audible 1-2-3-4 metronome clicks locked to `beatGrid` (or manual BPM + beatOffsetSec)!
     */
    function previewMp3Metronome(songObj, bpm, beatOffsetSec = 0, auditionBars = null) {
      stopMp3Preview();
      if (systemMuted || !songObj) return;
      const c = ensureContext();
      if (!c) return;

      const durTotal = songObj.audioBuffer ? songObj.audioBuffer.duration : (songObj.duration || 60);
      const beatSec = 60 / Math.max(50, Math.min(240, bpm || 120));
      const defaultJump = durTotal > 30 ? Math.min(durTotal - 8, Math.max(8, songObj.chorusStartSec || durTotal * 0.28)) : 0;
      const previewStartInSong = auditionBars ? Math.max(0,auditionBars[0].startTime-.6) : Math.max(0, defaultJump);
      const previewDur = Math.min(6.5, Math.max(2, durTotal - previewStartInSong));
      const now = c.currentTime + 0.05;

      if (songObj.audioBuffer) {
        const src = c.createBufferSource();
        src.buffer = songObj.audioBuffer;
        const g = c.createGain();
        g.gain.value = 0.84;
        src.connect(g);
        g.connect(channels.backing);
        src.start(now, previewStartInSong, previewDur);
        previewMp3Source = src;
      } else if (songObj.objectUrl) {
        const el = new Audio(songObj.objectUrl);
        el.volume = Math.max(0, Math.min(1, volumes.backing * 0.84));
        el.currentTime = previewStartInSong;
        el.play().catch(() => {});
        previewHtmlAudio = el;
      }

      const grid = Array.isArray(songObj.beatGrid) && songObj.beatGrid.length >= 4 ? songObj.beatGrid : null;
      if (auditionBars) {
        for (const bar of auditionBars) {
          if (bar.startTime>=previewStartInSong+previewDur) break;
          bar.beatTimes.slice(0,4).forEach((t,i)=>{
            const rel=t-previewStartInSong;
            if(rel>=0 && rel<previewDur) scheduleClickAt(now+rel,i===3,true);
          });
        }
      } else if (grid && !songObj.manualBpmOverride) {
        for (let i = 0; i < grid.length; i++) {
          const rel = grid[i] - previewStartInSong;
          if (rel >= previewDur) break;
          if (rel >= 0) {
            const inBar = i % 4;
            scheduleClickAt(now + rel, inBar === 0 || inBar === 3,true);
            if (inBar === 3) scheduleClickAt(now + rel + 0.045, true); // unmistakable Beat 4 SPACE cue!
          }
        }
      } else {
        const firstK = Math.ceil((previewStartInSong - beatOffsetSec) / beatSec);
        for (let k = firstK; ; k++) {
          const songT = beatOffsetSec + k * beatSec;
          const rel = songT - previewStartInSong;
          if (rel >= previewDur) break;
          if (rel >= 0) {
            const inBar = ((k % 4) + 4) % 4;
            scheduleClickAt(now + rel, inBar === 0 || inBar === 3,true);
          }
        }
      }

      previewTimers.push(setTimeout(() => stopMp3Preview(), previewDur * 1000 + 150));
    }

    function scheduleClickAt(when, accent = false, preview = false) {
      if (systemMuted) return;
      const c = ensureContext();
      if (!c) return;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(accent ? 1560 : 1040, when);
      g.gain.setValueAtTime(accent ? 0.42 : 0.26, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.055);
      osc.connect(g);
      g.connect(masterGain);
      if(preview){previewClicks.add(osc);osc.onended=()=>previewClicks.delete(osc)}
      osc.start(when);
      osc.stop(when + 0.06);
    }

    // =========================================================================
    // Audition Beat Rush SFX Suite (Arrow Tick, Wrong Key, Escalating Perfect xN!)
    // =========================================================================
    let keyGain = 0.35;
    function setKeyVolume(value) {
      keyGain = Math.max(0, Math.min(100, Number(value) || 0)) / 100;
    }

    // Original synthetic arcade clap. Noise resonators share one cached buffer.
    let keySound='snap',snapBuffer=null;
    function setKeySound(name){keySound=name==='soft'?'soft':'snap'}
    function makeSnap(rate){
      const samples=new Float32Array(Math.round(rate*.154));
      let seed=9163;
      const bands=[[870,360,.47],[1110,180,.41],[1580,410,.49],[1990,310,.43],[2600,820,.34],[4100,1450,.36],[5480,1400,.35],[7200,1600,.20]];
      for(const [hz,bw,amp] of bands){
        const r=Math.exp(-Math.PI*bw/rate),a=2*r*Math.cos(2*Math.PI*hz/rate),b=r*r;
        let x=0,y=0,sum=0;
        const layer=new Float32Array(samples.length);
        for(let i=0;i<samples.length;i++){
          seed=(Math.imul(1664525,seed)+1013904223)>>>0;
          const z=seed/2147483648-1+a*x-b*y;
          layer[i]=z-y;sum+=layer[i]**2;y=x;x=z;
        }
        const scale=amp/Math.sqrt(sum/samples.length);
        for(let i=0;i<samples.length;i++){
          const t=i/rate;
          const mix=hz<1000 ? .24+.88*Math.min(1,t/.043):hz>=1800?1.12-.5*Math.min(1,t/.05):1;
          samples[i]+=layer[i]*scale*mix;
        }
      }
      for(let i=0;i<samples.length;i++){
        const t=i/rate;
        const strike=Math.min(1,t/.00065)*(.83+.21*Math.exp(-t/.013)+.085*Math.cos(2*Math.PI*87*t));
        const tail=Math.exp(-Math.max(0,t-.062)*31)*Math.min(1,(samples.length-1-i)/(.025*rate));
        samples[i]=Math.tanh(samples[i]*1.22)*strike*tail;
      }
      return samples;
    }
    // Beat Up Space: short kick with a wider, airy cymbal tail.
    let spaceBuffer;
    function makeSpace(rate) {
      const data=new Float32Array(Math.round(rate*.48));
      let phase=0,slow=0,fast=0,seed=7031;
      for(let i=0;i<data.length;i++){
        const t=i/rate;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const white=seed/2147483648-1;
        slow+=(white-slow)*(1-Math.exp(-2*Math.PI*2400/rate));
        fast+=(white-fast)*(1-Math.exp(-2*Math.PI*11200/rate));
        const air=(fast-slow)*(.62+.38*Math.exp(-t*36))*Math.exp(-t*7.4);
        const shimmer=.044*(Math.sin(t*23911)+Math.sin(t*30012)+Math.sin(t*34789)+Math.sin(t*40902))*Math.exp(-t*11);
        phase+=2*Math.PI*(58+143*Math.exp(-t*58))/rate;
        const thump=.84*Math.sin(phase)*Math.exp(-t*17);
        const envelope=Math.min(1,t/.0016,(.48-t)/.033);
        data[i]=Math.tanh((air*1.32+shimmer+thump)*1.38)*envelope;
      }
      return data;
    }
    function playSpaceHit(){
      if(systemMuted||!keyGain)return;
      const c=ensureContext();if(!c)return;
      if(!spaceBuffer||spaceBuffer.sampleRate!==c.sampleRate){
        const data=makeSpace(c.sampleRate);
        spaceBuffer=c.createBuffer(1,data.length,c.sampleRate);
        spaceBuffer.copyToChannel(data,0);
      }
      const voice=c.createBufferSource(),gain=c.createGain();
      voice.buffer=spaceBuffer;gain.gain.value=keyGain*1.16;
      voice.connect(gain);gain.connect(channels.mine);voice.start();
    }

    function playSnap(c,mine){
      if(!snapBuffer||snapBuffer.sampleRate!==c.sampleRate){
        const data=makeSnap(c.sampleRate);
        snapBuffer=c.createBuffer(1,data.length,c.sampleRate);snapBuffer.copyToChannel(data,0);
      }
      const source=c.createBufferSource(),gain=c.createGain();
      source.buffer=snapBuffer;gain.gain.value=keyGain*(mine ? .88:.34);
      source.connect(gain);gain.connect(mine?channels.mine:channels.partner);source.start();
    }

    function playArrowTick(isMine = true, stepIdx = 0, wrong = false) {
      if (systemMuted) return;
      if (!keyGain) return;
      const c = ensureContext();
      if (!c) return;
      if(!wrong&&keySound==='snap')return playSnap(c,isMine);
      const o = c.createOscillator();
      const g = c.createGain();
      const t = c.currentTime;
      o.type = wrong ? 'triangle' : 'sine';
      const baseFreq = wrong ? 155 : 370 * Math.pow(1.03, stepIdx % 8);
      o.frequency.setValueAtTime(baseFreq, t);
      o.frequency.exponentialRampToValueAtTime(wrong ? 86 : baseFreq * 0.65, t + 0.036);
      const amp = wrong ? 0.18 : keyGain * (isMine ? 0.16 : 0.08);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      o.connect(g);
      g.connect(isMine ? channels.mine : channels.partner);
      o.start(t);
      o.stop(t + 0.06);
    }

    function playWrongKey() {
      playArrowTick(true, 0, true);
    }

    let lastGrade=-Infinity;
    function playJudgeSfx(judge, chain=1, rapid=false) {
      if (systemMuted) return;
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime;
      // Limit overlapping tails on dense Beat Up charts.
      if (rapid && now-lastGrade < .085) return;
      if (rapid) lastGrade=now;
      // Quick pitch attack and a longer resonant tail, timed from one clock.
      function hit(delay, from, to, glide, life, level, type='sine', pan=0) {
        if (rapid) { life*=.56; level*=.64; delay*=.62; }
        const t=now+delay, osc=c.createOscillator(), amp=c.createGain();
        osc.type=type;
        osc.frequency.setValueAtTime(from,t);
        osc.frequency.exponentialRampToValueAtTime(to,t+glide);
        amp.gain.setValueAtTime(0,t);
        amp.gain.linearRampToValueAtTime(level,t+.002);
        amp.gain.exponentialRampToValueAtTime(level*.001,t+life);
        osc.connect(amp);
        if (pan && c.createStereoPanner) {
          const p=c.createStereoPanner();
          p.pan.value=pan;
          amp.connect(p); p.connect(channels.mine);
        } else amp.connect(channels.mine);
        osc.start(t); osc.stop(t+life+.003);
      }
      if (judge==='MISS' || judge==='BAD') {
        const miss=judge==='MISS';
        hit(0,miss ? 255:390,miss ? 68:196,miss ? .16:.075,miss ? .39:.21,.29,'triangle');
        hit(.008,720,miss ? 112:275,.07,.135,.105);
        return;
      }
      if (judge==='PK') {
        hit(0,480,86,.12,.42,.27,'triangle');
        for(let i=0;i<3;i++) hit(i*.048,1780,520/(1+i*.4),.095,.245,.113,'sine',i*.55-.55);
        return;
      }
      const perfect=judge==='PERFECT', great=judge==='GREAT';
      if (!perfect && !great && judge!=='COOL') return;
      const streak=perfect?Math.max(0,Math.min(8,chain-1)):0;
      const f=perfect?784*2**(Math.floor(streak/2)/12):great?659:494;
      hit(0,390,110,.045,.148,.23,'triangle');
      hit(0,f*.61,f,.024,.29,.193);
      hit(.009,f*2.19,f*2,.019,.185,.078,'triangle',-.22);
      if (great || perfect) hit(.033,f*1.42,f*1.5,.014,.33,.146,'sine',.25);
      if (!perfect) return;
      // A wide, rising chord gives Perfect its own attack.
      hit(0,f*.25,f*.5,.055,.43,.23,'triangle');
      hit(.016,f*.48,f*.75,.058,.39,.19,'triangle',-.3);
      hit(.028,f*.81,f*1.25,.055,.35,.143,'triangle',.3);
      hit(.056,f*2.02,f*2,.04,.46,.116);
      hit(.062,f*1.99,f*2,.07,.39,.059,'sine',-.38);
      if (streak) {
        hit(.102,f*2.55,f*2.5,.022,.36,.091,'sine',.42);
        hit(.139,f*3.01,f*3,.03,.32,.067,'sine',-.42);
      }
      if (streak>=4) hit(.185,f*1.48,f*2,.04,.47,.11,'triangle');
    }
    function playPerfectSfx(chain=1){playJudgeSfx('PERFECT',chain)}


    // Studio Drum Kit & 6 Instruments (for Built-in, MIDI, Quick Jam & Preview)
    // =========================================================================
    function playMetallicCymbal(c, dest, when, dur, gainAmt, hpFreq) {
      const ratios = [1, 1.342, 1.618, 2.091, 2.534, 3.162];
      const mix = c.createGain();
      mix.gain.setValueAtTime(gainAmt, when);
      mix.gain.exponentialRampToValueAtTime(0.0008, when + dur);
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(hpFreq, when);
      mix.connect(hp);
      hp.connect(dest);
      for (const r of ratios) {
        const osc = c.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(310 * r, when);
        const og = c.createGain();
        og.gain.value = 0.14;
        osc.connect(og);
        og.connect(mix);
        osc.start(when);
        osc.stop(when + dur + 0.02);
      }
      const nSrc = c.createBufferSource();
      nSrc.buffer = noiseBuffer;
      const ng = c.createGain();
      ng.gain.value = 0.45;
      nSrc.connect(ng);
      ng.connect(mix);
      nSrc.start(when);
      nSrc.stop(when + dur + 0.02);
    }

    function playDrum(c, dest, rawMidi, vel, when) {
      const midi = rawMidi > 59 ? [36, 38, 42, 47][rawMidi % 4] : rawMidi;
      const g = c.createGain();
      g.connect(dest);

      if (midi <= 36) {
        const osc = c.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(165, when);
        osc.frequency.exponentialRampToValueAtTime(44, when + 0.09);
        g.gain.setValueAtTime(vel * 1.05, when);
        g.gain.exponentialRampToValueAtTime(0.001, when + 0.28);
        osc.connect(g);
        osc.start(when);
        osc.stop(when + 0.3);
        return { stop() {} };
      }
      if (midi === 38 || midi === 40 || midi === 37) {
        const src = c.createBufferSource();
        src.buffer = noiseBuffer;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2300, when);
        bp.Q.value = 0.65;
        const ng = c.createGain();
        ng.gain.setValueAtTime(vel * 0.72, when);
        ng.gain.exponentialRampToValueAtTime(0.001, when + 0.19);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(dest);
        src.start(when);
        src.stop(when + 0.21);

        const body = c.createOscillator();
        body.type = 'triangle';
        body.frequency.setValueAtTime(215, when);
        body.frequency.exponentialRampToValueAtTime(125, when + 0.075);
        g.gain.setValueAtTime(vel * 0.58, when);
        g.gain.exponentialRampToValueAtTime(0.001, when + 0.12);
        body.connect(g);
        body.start(when);
        body.stop(when + 0.13);
        return { stop() {} };
      }
      if (midi === 42 || midi === 44 || midi === 46) {
        playMetallicCymbal(c, dest, when, midi === 46 ? 0.32 : 0.07, vel * 0.38, 7200);
        return { stop() {} };
      }
      if (midi >= 49) {
        playMetallicCymbal(c, dest, when, midi === 49 ? 0.95 : 0.48, vel * 0.42, 4600);
        return { stop() {} };
      }
      const tomFreq = midiToFreq(Math.max(41, Math.min(56, midi + 2)));
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(tomFreq * 1.4, when);
      osc.frequency.exponentialRampToValueAtTime(tomFreq * 0.78, when + 0.15);
      g.gain.setValueAtTime(vel * 0.78, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.26);
      osc.connect(g);
      osc.start(when);
      osc.stop(when + 0.28);
      return { stop() {} };
    }

    function playNote({ instrument, midi, duration = 0.35, velocity = 0.8, channel = 'mine', when = null }) {
      if (systemMuted) return { stop() {} };
      const c = ensureContext();
      if (!c) return { stop() {} };

      const start = when !== null ? Math.max(c.currentTime, when) : c.currentTime;
      const dest = getDest(channel);
      const vel = Math.max(0.12, Math.min(1, velocity));
      const dur = Math.max(0.1, Math.min(3.8, duration));

      if (instrument === 'Drums') return playDrum(c, dest, midi, vel, start);

      const env = c.createGain();
      env.connect(dest);
      const stoppables = [];

      if (instrument === 'Acoustic Guitar') {
        const ksBuf = getKarplusStrongBuffer(c, midi, dur);
        const src = c.createBufferSource();
        src.buffer = ksBuf;
        const bodyPeak = c.createBiquadFilter();
        bodyPeak.type = 'peaking';
        bodyPeak.frequency.value = 195;
        bodyPeak.Q.value = 1.4;
        bodyPeak.gain.value = 4.5;
        const ringDur = Math.max(0.75, Math.min(2.1, dur + 0.5));
        env.gain.setValueAtTime(vel * 0.95, start);
        env.gain.setTargetAtTime(vel * 0.45, start + 0.14, 0.25);
        env.gain.exponentialRampToValueAtTime(0.0008, start + ringDur);
        src.connect(bodyPeak);
        bodyPeak.connect(env);
        const revSend = c.createGain();
        revSend.gain.value = 0.22;
        env.connect(revSend);
        revSend.connect(reverbNode);
        src.start(start);
        src.stop(start + ringDur + 0.04);
        stoppables.push(src);
      } else if (instrument === 'Electric Guitar') {
        const freq = midiToFreq(Math.max(40, Math.min(84, midi)));
        const osc1 = c.createOscillator();
        const osc2 = c.createOscillator();
        osc1.type = 'sawtooth';
        osc2.type = 'sawtooth';
        osc1.frequency.setValueAtTime(freq, start);
        osc2.frequency.setValueAtTime(freq * 1.0045, start);
        const preMid = c.createBiquadFilter();
        preMid.type = 'peaking';
        preMid.frequency.value = 1050;
        preMid.gain.value = 8.5;
        const drive = c.createGain();
        drive.gain.value = 0.72;
        const shaper = c.createWaveShaper();
        shaper.curve = tubeDistCurve;
        shaper.oversample = '2x';
        const cabLp = c.createBiquadFilter();
        cabLp.type = 'lowpass';
        cabLp.frequency.setValueAtTime(3200, start);
        cabLp.frequency.exponentialRampToValueAtTime(2100, start + dur + 0.2);
        const relDur = Math.max(0.28, dur + 0.14);
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(vel * 0.34, start + 0.005);
        env.gain.setTargetAtTime(vel * 0.25, start + 0.04, 0.12);
        env.gain.exponentialRampToValueAtTime(0.0008, start + relDur);
        osc1.connect(preMid);
        osc2.connect(preMid);
        preMid.connect(drive);
        drive.connect(shaper);
        shaper.connect(cabLp);
        cabLp.connect(env);
        osc1.start(start);
        osc2.start(start);
        osc1.stop(start + relDur + 0.03);
        osc2.stop(start + relDur + 0.03);
        stoppables.push(osc1, osc2);
      } else if (instrument === 'Bass') {
        let bMidi = midi;
        while (bMidi > 55) bMidi -= 12;
        while (bMidi < 28) bMidi += 12;
        const freq = midiToFreq(bMidi);
        const sub = c.createOscillator();
        const body = c.createOscillator();
        sub.type = 'sine';
        body.type = 'triangle';
        sub.frequency.setValueAtTime(freq, start);
        body.frequency.setValueAtTime(freq * 2, start);
        const bodyG = c.createGain();
        bodyG.gain.value = 0.35;
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1100, start);
        lp.frequency.exponentialRampToValueAtTime(220, start + Math.min(0.24, dur));
        const relDur = Math.max(0.24, dur + 0.12);
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(vel * 0.88, start + 0.007);
        env.gain.exponentialRampToValueAtTime(vel * 0.45, start + Math.min(0.18, relDur * 0.45));
        env.gain.exponentialRampToValueAtTime(0.0008, start + relDur);
        sub.connect(lp);
        body.connect(bodyG);
        bodyG.connect(lp);
        lp.connect(env);
        sub.start(start);
        body.start(start);
        sub.stop(start + relDur + 0.03);
        body.stop(start + relDur + 0.03);
        stoppables.push(sub, body);
      } else if (instrument === 'Synth') {
        const freq = midiToFreq(midi);
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(Math.min(8200, freq * 10), start);
        lp.frequency.exponentialRampToValueAtTime(Math.max(650, freq * 2.4), start + Math.min(0.35, dur));
        lp.Q.value = 4.8;
        const relDur = Math.max(0.22, dur + 0.16);
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(vel * 0.32, start + 0.015);
        env.gain.exponentialRampToValueAtTime(0.0008, start + relDur);
        for (const det of [-12, 0, 12]) {
          const o = c.createOscillator();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(freq, start);
          o.detune.setValueAtTime(det, start);
          o.connect(lp);
          o.start(start);
          o.stop(start + relDur + 0.03);
          stoppables.push(o);
        }
        lp.connect(env);
      } else {
        // Grand Piano
        const freq = midiToFreq(midi);
        const osc1 = c.createOscillator();
        const osc2 = c.createOscillator();
        osc1.setPeriodicWave(pianoWave);
        osc2.setPeriodicWave(pianoWave);
        osc1.frequency.setValueAtTime(freq, start);
        osc2.frequency.setValueAtTime(freq, start);
        osc2.detune.setValueAtTime(2.6, start);
        const g2 = c.createGain();
        g2.gain.value = 0.65;
        const toneLp = c.createBiquadFilter();
        toneLp.type = 'lowpass';
        toneLp.frequency.setValueAtTime(Math.min(7200, freq * 9), start);
        toneLp.frequency.exponentialRampToValueAtTime(Math.max(850, freq * 2.3), start + Math.min(0.85, dur + 0.35));
        const ringDur = Math.max(0.75, Math.min(2.6, dur + 0.6));
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(vel * 0.66, start + 0.004);
        env.gain.exponentialRampToValueAtTime(vel * 0.32, start + 0.14);
        env.gain.exponentialRampToValueAtTime(0.0008, start + ringDur);
        osc1.connect(toneLp);
        osc2.connect(g2);
        g2.connect(toneLp);
        toneLp.connect(env);
        const revSend = c.createGain();
        revSend.gain.value = 0.36;
        env.connect(revSend);
        revSend.connect(reverbNode);
        osc1.start(start);
        osc2.start(start);
        osc1.stop(start + ringDur + 0.04);
        osc2.stop(start + ringDur + 0.04);
        stoppables.push(osc1, osc2);
      }

      let stopped = false;
      return {
        stop() {
          if (stopped || !ctx) return;
          stopped = true;
          const now = ctx.currentTime;
          try {
            env.gain.cancelScheduledValues(now);
            env.gain.setValueAtTime(Math.max(0.0001, env.gain.value), now);
            env.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
            for (const o of stoppables) {
              try { o.stop(now + 0.055); } catch (_) {}
            }
          } catch (_) {}
        },
      };
    }

    function playClick(accent = false) {
      if (systemMuted) return;
      const c = ensureContext();
      if (!c) return;
      scheduleClickAt(c.currentTime, accent);
    }

    function previewInstrument(instrument) {
      if (systemMuted) return;
      const c = ensureContext();
      if (!c) return;
      const now = c.currentTime + 0.02;
      const riffs = {
        'Electric Guitar': [[64, 0, 0.24], [67, 0.18, 0.24], [71, 0.36, 0.24], [74, 0.54, 0.22], [76, 0.72, 0.65]],
        'Acoustic Guitar': [[55, 0, 0.7], [59, 0.14, 0.7], [62, 0.28, 0.7], [67, 0.42, 0.7], [71, 0.56, 0.9]],
        'Bass': [[40, 0, 0.24], [43, 0.22, 0.22], [45, 0.44, 0.22], [47, 0.64, 0.5]],
        'Piano': [[60, 0, 0.85], [64, 0.16, 0.85], [67, 0.32, 0.85], [71, 0.48, 0.85], [72, 0.64, 1.1]],
        'Synth': [[69, 0, 0.22], [72, 0.18, 0.22], [76, 0.36, 0.22], [81, 0.54, 0.65]],
        'Drums': [[36, 0, 0.2], [42, 0.14, 0.1], [38, 0.28, 0.2], [42, 0.42, 0.1], [36, 0.56, 0.2], [49, 0.68, 0.75]],
      };
      const seq = riffs[instrument] || riffs.Piano;
      for (const [m, dt, dur] of seq) {
        playNote({ instrument, midi: m, duration: dur, velocity: 0.88, channel: 'mine', when: now + dt });
      }
    }

    return {
      ensureContext,
      setVolumes,
      setSystemMuted,
      getCurrentTime,
      getOutputTime,
      getOutputLatencyMs,
      getHtmlAudioTime,
      decodeAudioFile,
      readFileAsArrayBuffer,
      loadHtmlAudioDuration,
      startMp3Track,
      stopMp3Track,
      previewMp3Metronome,
      stopMp3Preview,
      setKeyVolume,setKeySound,playArrowTick,playSpaceHit,
      playWrongKey,
      playPerfectSfx,
      playJudgeSfx,
      playNote,
      scheduleClickAt,playClick,
      previewInstrument,
      isMuted: () => systemMuted,
    };
  }

  JH.createAudioEngine = createAudioEngine;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { createAudioEngine, midiToFreq };
  }
})(typeof window !== 'undefined' ? window : globalThis);

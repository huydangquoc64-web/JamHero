/**
 * Built-in 100% Copyright-Free Original / Public-Domain Multi-Track MIDI-style Songs
 * + Procedural Quick Jam Generator (Rock / Pop / Lo-fi / Funk in any BPM & Key).
 *
 * Every song contains separated musical tracks (Electric Guitar, Acoustic Guitar,
 * Bass, Piano, Synth, Drums) so missing a note truly silences that instrument's note!
 */
(function (root) {
  const JH = (root.JamHero = root.JamHero || {});

  const NOTE_SEMITONES = {
    C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5,
    'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11,
  };

  function chordNotes(rootMidi, type) {
    if (type === 'm') return [rootMidi, rootMidi + 3, rootMidi + 7];
    if (type === 'm7') return [rootMidi, rootMidi + 3, rootMidi + 7, rootMidi + 10];
    if (type === 'maj7') return [rootMidi, rootMidi + 4, rootMidi + 7, rootMidi + 11];
    if (type === '5') return [rootMidi, rootMidi + 7, rootMidi + 12];
    return [rootMidi, rootMidi + 4, rootMidi + 7];
  }

  /**
   * Pattern compiler: turns musical bars, progressions, melodies, basslines & drum grooves
   * into exact timestamped note arrays matching JamHero's MIDI song format.
   */
  function composeSong({
    id,
    title,
    bpm,
    stars,
    coverIdx,
    bars = 32,
    progression, // [{ root, type }] length 4
    melodyInst = 'Electric Guitar',
    melodyPattern, // array of [beatOffsetInBar, scaleDegOrOffset, durBeats, vel]
    counterInst = 'Piano',
    counterStyle = 'arp', // 'arp' | 'chords' | 'offbeat' | 'lofi'
    bassStyle = 'drive', // 'drive' | 'octave' | 'walk' | 'funk'
    drumStyle = 'rock', // 'rock' | 'lofi' | 'metal' | 'pop' | 'synthwave'
    extraInst = null,
    scaleOffsets = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17],
    baseKeyMidi = 60,
    isBuiltIn = true,
  }) {
    const beatSec = 60 / bpm;
    const leadIn = 2.2;
    const tracks = {};
    function push(inst, beat, durBeats, midi, vel = 0.82) {
      if (!tracks[inst]) tracks[inst] = [];
      tracks[inst].push({
        t: Number((leadIn + beat * beatSec).toFixed(3)),
        d: Number(Math.max(0.08, durBeats * beatSec).toFixed(3)),
        m: Math.max(28, Math.min(96, Math.round(midi))),
        v: Number(vel.toFixed(2)),
      });
    }

    for (let bar = 0; bar < bars; bar++) {
      const barStart = bar * 4;
      const chord = progression[bar % progression.length];
      const cRoot = chord.root;
      const cTriad = chordNotes(cRoot, chord.type);
      const section = Math.floor(bar / 8) % 4; // 0 intro/verse, 1 chorus, 2 bridge, 3 climax
      const intensity = section === 1 || section === 3 ? 1.0 : section === 2 ? 0.82 : 0.88;

      // 1. Drums
      if (drumStyle === 'rock' || drumStyle === 'synthwave') {
        for (let step = 0; step < 8; step++) {
          const b = barStart + step * 0.5;
          if (step === 0 && bar % 4 === 0) push('Drums', b, 0.5, 49, 0.72 * intensity);
          else push('Drums', b, 0.25, step % 2 === 0 ? 42 : 44, 0.45);
          if (step === 0 || step === 4 || (drumStyle === 'rock' && step === 5 && bar % 2 === 1)) {
            push('Drums', b, 0.3, 36, 0.9);
          }
          if (step === 2 || step === 6) {
            push('Drums', b, 0.3, 38, 0.86);
          }
        }
        if (bar % 8 === 7) {
          push('Drums', barStart + 3.0, 0.25, 48, 0.78);
          push('Drums', barStart + 3.25, 0.25, 45, 0.78);
          push('Drums', barStart + 3.5, 0.25, 43, 0.82);
          push('Drums', barStart + 3.75, 0.25, 38, 0.9);
        }
      } else if (drumStyle === 'metal') {
        for (let step = 0; step < 8; step++) {
          const b = barStart + step * 0.5;
          if (step === 0 && bar % 2 === 0) push('Drums', b, 0.5, 49, 0.8);
          else push('Drums', b, 0.2, 46, 0.55);
          if (step === 0 || step === 1 || step === 4 || step === 5) push('Drums', b, 0.25, 36, 0.95);
          if (step === 2 || step === 6) push('Drums', b, 0.25, 38, 0.92);
        }
      } else if (drumStyle === 'lofi') {
        push('Drums', barStart + 0, 0.3, 36, 0.85);
        push('Drums', barStart + 1.0, 0.3, 38, 0.76);
        push('Drums', barStart + 2.5, 0.3, 36, 0.8);
        push('Drums', barStart + 3.0, 0.3, 38, 0.78);
        for (let s = 0; s < 8; s++) {
          push('Drums', barStart + s * 0.5 + (s % 2 ? 0.04 : 0), 0.18, 42, s % 2 ? 0.32 : 0.48);
        }
      } else {
        // pop / funk
        push('Drums', barStart + 0, 0.3, 36, 0.88);
        push('Drums', barStart + 1.0, 0.3, 38, 0.84);
        push('Drums', barStart + 1.75, 0.25, 36, 0.75);
        push('Drums', barStart + 2.0, 0.3, 36, 0.85);
        push('Drums', barStart + 3.0, 0.3, 38, 0.86);
        for (let s = 0; s < 8; s++) {
          push('Drums', barStart + s * 0.5, 0.2, s === 7 ? 46 : 42, 0.45);
        }
      }

      // 2. Bass
      const bRoot = cRoot - 12;
      if (bassStyle === 'drive') {
        for (let s = 0; s < 8; s++) {
          const note = s === 7 ? bRoot + 7 : bRoot;
          push('Bass', barStart + s * 0.5, 0.42, note, s % 2 === 0 ? 0.86 : 0.68);
        }
      } else if (bassStyle === 'octave') {
        for (let s = 0; s < 8; s++) {
          push('Bass', barStart + s * 0.5, 0.4, s % 2 === 0 ? bRoot : bRoot + 12, 0.82);
        }
      } else if (bassStyle === 'funk') {
        const pats = [[0, 0, 0.5], [0.75, 0, 0.35], [1.5, 7, 0.45], [2.0, 12, 0.5], [2.75, 10, 0.4], [3.5, 7, 0.45]];
        for (const [bo, semi, db] of pats) push('Bass', barStart + bo, db, bRoot + semi, 0.84);
      } else {
        // walk / ballad
        push('Bass', barStart + 0, 1.4, bRoot, 0.84);
        push('Bass', barStart + 1.5, 0.5, bRoot + 7, 0.72);
        push('Bass', barStart + 2.0, 1.4, bRoot + 5, 0.8);
        push('Bass', barStart + 3.5, 0.5, bRoot + 7, 0.75);
      }

      // 3. Counter / Harmony Track (Piano, Acoustic Guitar, or Synth)
      if (counterStyle === 'arp') {
        const seq = [cTriad[0], cTriad[1], cTriad[2], cTriad[1], cTriad[0] + 12, cTriad[2], cTriad[1], cTriad[2]];
        for (let s = 0; s < 8; s++) {
          push(counterInst, barStart + s * 0.5, 0.46, seq[s], 0.72 * intensity);
        }
      } else if (counterStyle === 'chords') {
        const hits = [0, 1.5, 2.5, 3.5];
        for (let h = 0; h < hits.length; h++) {
          const dur = h === 0 ? 1.2 : 0.75;
          for (const n of cTriad) push(counterInst, barStart + hits[h], dur, n, 0.68 * intensity);
        }
      } else if (counterStyle === 'lofi') {
        for (const n of cTriad) push(counterInst, barStart + 0, 1.85, n, 0.65);
        for (const n of cTriad) push(counterInst, barStart + 2.0, 1.85, n + (bar % 2 ? 0 : 12 > 84 ? 0 : 0), 0.62);
      } else {
        // offbeat / rhythmic strums
        for (let s = 0; s < 4; s++) {
          push(counterInst, barStart + s + 0.5, 0.42, cTriad[0], 0.7);
          push(counterInst, barStart + s + 0.5, 0.42, cTriad[2], 0.66);
        }
      }

      // 4. Main Lead Melody Track (varies per bar & section for engaging Guitar Hero highway)
      const phrase = melodyPattern[(bar + section) % melodyPattern.length];
      const octaveLift = section === 1 || section === 3 ? 12 : 0;
      for (const [bo, deg, durB, vel] of phrase) {
        const idx = ((deg % scaleOffsets.length) + scaleOffsets.length) % scaleOffsets.length;
        const oct = Math.floor(deg / scaleOffsets.length) * 12;
        const pitch = baseKeyMidi + scaleOffsets[idx] + oct + octaveLift;
        push(melodyInst, barStart + bo, durB, pitch, (vel || 0.88) * intensity);
      }

      // 5. Optional Extra Track (e.g. Synth pad / Acoustic strums)
      if (extraInst) {
        push(extraInst, barStart + 0, 1.9, cTriad[2] + 12, 0.66);
        push(extraInst, barStart + 2.0, 1.8, cTriad[1] + 12, 0.64);
      }
    }

    const totalSec = Math.ceil(leadIn + bars * 4 * beatSec + 2.5);
    for (const k of Object.keys(tracks)) {
      tracks[k].sort((a, b) => a.t - b.t || a.m - b.m);
    }

    return {
      id,
      title,
      bpm,
      beatOffsetSec: leadIn,
      duration: totalSec,
      stars,
      coverIdx,
      isBuiltIn,
      isCustom: false,
      availableTracks: Object.keys(tracks),
      tracks,
    };
  }

  // ===========================================================================
  // 5 Built-in Multi-Track Songs (matching JamHero UI Library)
  // ===========================================================================
  const BUILTIN_SONGS = [
    composeSong({
      id: 'neon-drive',
      title: 'Neon Drive',
      bpm: 128,
      stars: 3,
      coverIdx: 0,
      bars: 32,
      baseKeyMidi: 60, // C minor synth-rock
      scaleOffsets: [0, 2, 3, 5, 7, 8, 10, 12],
      progression: [
        { root: 48, type: 'm' },
        { root: 44, type: 'maj7' },
        { root: 46, type: '5' },
        { root: 43, type: 'm' },
      ],
      melodyInst: 'Electric Guitar',
      counterInst: 'Piano',
      extraInst: 'Synth',
      bassStyle: 'octave',
      drumStyle: 'synthwave',
      counterStyle: 'arp',
      melodyPattern: [
        [[0, 0, 0.45], [0.5, 2, 0.45], [1, 4, 0.9], [2, 3, 0.45], [2.5, 2, 0.45], [3, 0, 0.85]],
        [[0, 4, 0.45], [0.5, 5, 0.45], [1, 7, 0.9], [2, 5, 0.45], [2.5, 4, 0.45], [3, 2, 0.9]],
        [[0, 2, 0.45], [0.5, 3, 0.45], [1, 4, 0.45], [1.5, 5, 0.45], [2, 7, 1.4], [3.5, 5, 0.45]],
        [[0, 4, 0.9], [1, 2, 0.45], [1.5, 3, 0.45], [2, 4, 0.45], [2.5, 2, 0.45], [3, 0, 0.95]],
      ],
    }),
    composeSong({
      id: 'midnight-bloom',
      title: 'Midnight Bloom',
      bpm: 102,
      stars: 2,
      coverIdx: 1,
      bars: 28,
      baseKeyMidi: 62, // D minor chill lo-fi / neo-soul
      scaleOffsets: [0, 2, 3, 5, 7, 9, 10, 12],
      progression: [
        { root: 50, type: 'm7' },
        { root: 46, type: 'maj7' },
        { root: 48, type: 'maj7' },
        { root: 45, type: 'm7' },
      ],
      melodyInst: 'Piano',
      counterInst: 'Acoustic Guitar',
      extraInst: 'Synth',
      bassStyle: 'walk',
      drumStyle: 'lofi',
      counterStyle: 'lofi',
      melodyPattern: [
        [[0, 4, 0.9], [1, 2, 0.45], [1.5, 3, 0.9], [2.5, 4, 0.45], [3, 7, 0.9]],
        [[0, 6, 0.9], [1, 4, 0.9], [2, 3, 0.45], [2.5, 2, 0.45], [3, 0, 0.95]],
        [[0, 0, 0.45], [0.5, 2, 0.45], [1, 4, 0.9], [2, 5, 0.9], [3, 4, 0.9]],
        [[0, 3, 0.9], [1, 2, 0.9], [2, 0, 1.4], [3.5, 2, 0.45]],
      ],
    }),
    composeSong({
      id: 'overdrive',
      title: 'Overdrive',
      bpm: 162,
      stars: 5,
      coverIdx: 2,
      bars: 36,
      baseKeyMidi: 64, // E minor shred metal
      scaleOffsets: [0, 2, 3, 5, 7, 8, 10, 12],
      progression: [
        { root: 40, type: '5' },
        { root: 43, type: '5' },
        { root: 45, type: '5' },
        { root: 47, type: '5' },
      ],
      melodyInst: 'Electric Guitar',
      counterInst: 'Synth',
      bassStyle: 'drive',
      drumStyle: 'metal',
      counterStyle: 'arp',
      melodyPattern: [
        [[0, 0, 0.25], [0.5, 2, 0.25], [1, 3, 0.25], [1.5, 4, 0.25], [2, 7, 0.45], [2.5, 5, 0.25], [3, 4, 0.45], [3.5, 3, 0.25]],
        [[0, 4, 0.25], [0.5, 5, 0.25], [1, 7, 0.25], [1.5, 5, 0.25], [2, 4, 0.25], [2.5, 3, 0.25], [3, 2, 0.45], [3.5, 0, 0.45]],
        [[0, 7, 0.45], [0.5, 6, 0.25], [1, 4, 0.45], [1.5, 3, 0.25], [2, 4, 0.25], [2.5, 5, 0.25], [3, 7, 0.85]],
        [[0, 0, 0.25], [0.5, 4, 0.25], [1, 2, 0.25], [1.5, 5, 0.25], [2, 3, 0.25], [2.5, 7, 0.25], [3, 5, 0.45], [3.5, 4, 0.45]],
      ],
    }),
    composeSong({
      id: 'golden-hour',
      title: 'Golden Hour',
      bpm: 116,
      stars: 3,
      coverIdx: 3,
      bars: 32,
      baseKeyMidi: 62, // D major Canon-inspired uplifting acoustic/piano anthem (public-domain harmonic feel)
      scaleOffsets: [0, 2, 4, 5, 7, 9, 11, 12],
      progression: [
        { root: 50, type: 'maj7' },
        { root: 45, type: '5' },
        { root: 47, type: 'm' },
        { root: 43, type: 'maj7' },
      ],
      melodyInst: 'Acoustic Guitar',
      counterInst: 'Piano',
      extraInst: 'Electric Guitar',
      bassStyle: 'walk',
      drumStyle: 'pop',
      counterStyle: 'arp',
      melodyPattern: [
        [[0, 2, 0.9], [1, 4, 0.45], [1.5, 5, 0.45], [2, 4, 0.9], [3, 2, 0.45], [3.5, 0, 0.45]],
        [[0, 4, 0.9], [1, 7, 0.9], [2, 6, 0.45], [2.5, 5, 0.45], [3, 4, 0.9]],
        [[0, 5, 0.45], [0.5, 4, 0.45], [1, 2, 0.9], [2, 0, 0.45], [2.5, 2, 0.45], [3, 4, 0.9]],
        [[0, 7, 0.9], [1, 5, 0.45], [1.5, 4, 0.45], [2, 2, 0.9], [3, 0, 0.95]],
      ],
    }),
    composeSong({
      id: 'skyline',
      title: 'Skyline',
      bpm: 144,
      stars: 4,
      coverIdx: 4,
      bars: 32,
      baseKeyMidi: 65, // F major anime/j-rock energy
      scaleOffsets: [0, 2, 4, 5, 7, 9, 11, 12],
      progression: [
        { root: 53, type: 'maj7' },
        { root: 55, type: '5' },
        { root: 52, type: 'm7' },
        { root: 57, type: 'm7' },
      ],
      melodyInst: 'Synth',
      counterInst: 'Electric Guitar',
      extraInst: 'Piano',
      bassStyle: 'funk',
      drumStyle: 'rock',
      counterStyle: 'offbeat',
      melodyPattern: [
        [[0, 4, 0.45], [0.5, 5, 0.45], [1, 7, 0.45], [1.5, 4, 0.45], [2, 5, 0.9], [3, 4, 0.45], [3.5, 2, 0.45]],
        [[0, 0, 0.45], [0.5, 2, 0.45], [1, 4, 0.9], [2, 7, 0.45], [2.5, 6, 0.45], [3, 4, 0.9]],
        [[0, 5, 0.45], [0.5, 7, 0.45], [1, 9, 0.9], [2, 7, 0.45], [2.5, 5, 0.45], [3, 4, 0.45], [3.5, 5, 0.45]],
        [[0, 4, 0.45], [0.5, 2, 0.45], [1, 0, 0.9], [2, 2, 0.45], [2.5, 4, 0.45], [3, 7, 0.9]],
      ],
    }),
  ];

  /**
   * Procedural Quick Jam Generator: creates a full multi-track playable song on the fly!
   */
  function generateJamSong({ style = 'Rock', bpm = 120, tone = 'C' }) {
    const semi = NOTE_SEMITONES[tone] ?? 0;
    const baseKeyMidi = 60 + semi;
    const rootLow = 48 + semi;

    const presets = {
      Rock: {
        stars: 3,
        scaleOffsets: [0, 2, 3, 5, 7, 8, 10, 12],
        progression: [
          { root: rootLow, type: '5' },
          { root: rootLow - 4, type: '5' },
          { root: rootLow - 2, type: '5' },
          { root: rootLow - 5, type: '5' },
        ],
        melodyInst: 'Electric Guitar',
        counterInst: 'Acoustic Guitar',
        extraInst: 'Synth',
        bassStyle: 'drive',
        drumStyle: 'rock',
        counterStyle: 'chords',
        melodyPattern: [
          [[0, 0, 0.45], [0.5, 2, 0.45], [1, 4, 0.9], [2, 3, 0.45], [2.5, 2, 0.45], [3, 0, 0.9]],
          [[0, 4, 0.45], [0.5, 5, 0.45], [1, 7, 0.9], [2, 5, 0.45], [2.5, 4, 0.45], [3, 2, 0.9]],
          [[0, 7, 0.9], [1, 5, 0.45], [1.5, 4, 0.45], [2, 3, 0.9], [3, 4, 0.9]],
          [[0, 2, 0.45], [0.5, 3, 0.45], [1, 4, 0.9], [2, 2, 0.45], [2.5, 0, 0.45], [3, 0, 0.95]],
        ],
      },
      Pop: {
        stars: 2,
        scaleOffsets: [0, 2, 4, 5, 7, 9, 11, 12],
        progression: [
          { root: rootLow, type: 'maj7' },
          { root: rootLow - 5, type: '5' },
          { root: rootLow - 3, type: 'm7' },
          { root: rootLow - 7, type: 'maj7' },
        ],
        melodyInst: 'Piano',
        counterInst: 'Acoustic Guitar',
        extraInst: 'Synth',
        bassStyle: 'octave',
        drumStyle: 'pop',
        counterStyle: 'arp',
        melodyPattern: [
          [[0, 4, 0.9], [1, 2, 0.45], [1.5, 4, 0.45], [2, 5, 0.9], [3, 4, 0.9]],
          [[0, 2, 0.9], [1, 0, 0.45], [1.5, 2, 0.45], [2, 4, 1.4], [3.5, 2, 0.45]],
          [[0, 0, 0.45], [0.5, 2, 0.45], [1, 4, 0.45], [1.5, 5, 0.45], [2, 7, 0.9], [3, 5, 0.9]],
          [[0, 4, 0.9], [1, 2, 0.9], [2, 0, 1.8]],
        ],
      },
      'Lo-fi': {
        stars: 2,
        scaleOffsets: [0, 2, 3, 5, 7, 9, 10, 12],
        progression: [
          { root: rootLow, type: 'm7' },
          { root: rootLow + 5, type: 'm7' },
          { root: rootLow - 2, type: 'maj7' },
          { root: rootLow - 4, type: 'maj7' },
        ],
        melodyInst: 'Piano',
        counterInst: 'Synth',
        extraInst: 'Acoustic Guitar',
        bassStyle: 'walk',
        drumStyle: 'lofi',
        counterStyle: 'lofi',
        melodyPattern: [
          [[0, 4, 0.9], [1, 3, 0.9], [2, 2, 0.9], [3, 0, 0.9]],
          [[0, 2, 0.9], [1, 4, 0.45], [1.5, 5, 0.9], [2.5, 4, 0.45], [3, 2, 0.9]],
          [[0, 0, 0.9], [1, 2, 0.9], [2, 4, 1.4], [3.5, 3, 0.45]],
          [[0, 2, 0.9], [1, 0, 0.9], [2, 4, 0.9], [3, 2, 0.9]],
        ],
      },
      Funk: {
        stars: 4,
        scaleOffsets: [0, 2, 3, 5, 7, 9, 10, 12],
        progression: [
          { root: rootLow, type: 'm7' },
          { root: rootLow + 5, type: 'm7' },
          { root: rootLow, type: 'm7' },
          { root: rootLow + 7, type: 'm7' },
        ],
        melodyInst: 'Synth',
        counterInst: 'Electric Guitar',
        extraInst: 'Piano',
        bassStyle: 'funk',
        drumStyle: 'pop',
        counterStyle: 'offbeat',
        melodyPattern: [
          [[0, 0, 0.35], [0.5, 3, 0.35], [1, 4, 0.45], [1.75, 5, 0.35], [2.5, 7, 0.45], [3, 5, 0.35], [3.5, 4, 0.35]],
          [[0, 3, 0.35], [0.75, 4, 0.35], [1.5, 5, 0.45], [2, 7, 0.45], [2.75, 6, 0.35], [3.5, 4, 0.45]],
          [[0, 7, 0.45], [0.5, 5, 0.35], [1, 4, 0.35], [1.5, 3, 0.35], [2, 0, 0.85], [3, 3, 0.45], [3.5, 4, 0.45]],
          [[0, 5, 0.35], [0.5, 4, 0.35], [1, 3, 0.45], [2, 2, 0.45], [2.5, 3, 0.35], [3, 0, 0.9]],
        ],
      },
    };

    const p = presets[style] || presets.Rock;
    return composeSong({
      id: `jam-${style.toLowerCase()}-${bpm}-${tone}`,
      title: `${style} Jam · ${bpm} BPM · ${tone}`,
      bpm: Math.max(60, Math.min(200, Number(bpm) || 120)),
      coverIdx: 0,
      bars: 24,
      baseKeyMidi,
      isBuiltIn: false,
      ...p,
    });
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  JH.Songs = {
    BUILTIN_SONGS,
    generateJamSong,
    formatDuration,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = JH.Songs;
  }
})(typeof window !== 'undefined' ? window : globalThis);

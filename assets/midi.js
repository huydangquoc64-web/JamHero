/**
 * Zero-dependency Standard MIDI File (.mid) Binary Parser,
 * Multi-track Rhythm Chart Builder (4K/5K + Easy/Normal/Hard/Expert + Duet),
 * and <12KB Chunked TCP Transfer helper for Free4Talk rooms.
 */
(function (root) {
  const tr = globalThis.JamHeroI18n?.text || (s => s);
  const JH = (root.JamHero = root.JamHero || {});

  const INSTRUMENTS = [
    { id: 'Electric Guitar', icon: 'guitar-electric', short: 'E.Guitar' },
    { id: 'Acoustic Guitar', icon: 'guitar', short: 'A.Guitar' },
    { id: 'Bass', icon: 'music-2', short: 'Bass' },
    { id: 'Piano', icon: 'piano', short: 'Piano' },
    { id: 'Synth', icon: 'keyboard-music', short: 'Synth' },
    { id: 'Drums', icon: 'drum', short: 'Drums' },
  ];

  // Map General MIDI program (0..127) + channel to one of JamHero's 6 instruments
  function classifyGmInstrument(program, channel) {
    if (channel === 9) return 'Drums';
    if (program >= 24 && program <= 25) return 'Acoustic Guitar';
    if (program >= 26 && program <= 31) return 'Electric Guitar';
    if (program >= 32 && program <= 39) return 'Bass';
    if (program >= 0 && program <= 7) return 'Piano';
    if (program >= 8 && program <= 23) return 'Piano';
    if (program >= 80 && program <= 103) return 'Synth';
    if (program >= 40 && program <= 79) return 'Synth';
    return 'Piano';
  }

  function readUint32(view, offset) {
    return (
      ((view[offset] << 24) >>> 0) +
      (view[offset + 1] << 16) +
      (view[offset + 2] << 8) +
      view[offset + 3]
    );
  }

  function readUint16(view, offset) {
    return (view[offset] << 8) | view[offset + 1];
  }

  function readVarLen(view, posRef) {
    let val = 0;
    let guard = 0;
    while (posRef.pos < view.length && guard < 4) {
      const b = view[posRef.pos++];
      val = (val << 7) | (b & 0x7f);
      guard++;
      if ((b & 0x80) === 0) break;
    }
    return val;
  }

  /**
   * Parse Standard MIDI File (SMF Type 0 or Type 1) ArrayBuffer/Uint8Array into a JamHero Song object.
   */
  function parseMidiBinary(buffer, fallbackTitle = 'Custom MIDI') {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    if (bytes.length < 14) {
      throw new Error(tr('File MIDI quá ngắn hoặc không hợp lệ.'));
    }
    const headerTag = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    if (headerTag !== 'MThd') {
      throw new Error(tr('Không đúng định dạng Standard MIDI (thiếu MThd header).'));
    }

    const headerLen = readUint32(bytes, 4);
    const format = readUint16(bytes, 8);
    const numTracks = readUint16(bytes, 10);
    const division = readUint16(bytes, 12);

    if (division & 0x8000) {
      throw new Error(tr('Không hỗ trợ định dạng SMPTE MIDI timecode.'));
    }
    const ticksPerBeat = division || 480;

    let offset = 8 + headerLen;
    const tempoEvents = [{ tick: 0, usPerBeat: 500000 }]; // default 120 BPM
    const globalChannelPrograms = {};
    const rawTracks = [];

    for (let t = 0; t < numTracks && offset + 8 <= bytes.length; t++) {
      const chunkTag = String.fromCharCode(
        bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]
      );
      const chunkLen = readUint32(bytes, offset + 4);
      offset += 8;
      const trackEnd = Math.min(bytes.length, offset + chunkLen);

      if (chunkTag !== 'MTrk') {
        offset = trackEnd;
        continue;
      }

      const posRef = { pos: offset };
      let absTick = 0;
      let runningStatus = 0;
      let trackName = '';
      const channelPrograms = {};
      const activeNotes = new Map(); // `${ch}:${pitch}` -> { tick, pitch, vel, ch }
      const notes = [];

      while (posRef.pos < trackEnd) {
        const delta = readVarLen(bytes, posRef);
        absTick += delta;
        if (posRef.pos >= trackEnd) break;

        let status = bytes[posRef.pos];
        if (status < 0x80) {
          status = runningStatus;
        } else {
          posRef.pos++;
          if (status < 0xf0) runningStatus = status;
        }

        if (status === 0xff) {
          // Meta event
          const metaType = bytes[posRef.pos++];
          const len = readVarLen(bytes, posRef);
          const dataStart = posRef.pos;
          posRef.pos = Math.min(trackEnd, posRef.pos + len);

          if (metaType === 0x51 && len === 3 && dataStart + 3 <= bytes.length) {
            const us =
              (bytes[dataStart] << 16) |
              (bytes[dataStart + 1] << 8) |
              bytes[dataStart + 2];
            if (us > 0) tempoEvents.push({ tick: absTick, usPerBeat: us });
          } else if (metaType === 0x03 && len > 0) {
            let s = '';
            for (let k = 0; k < len && dataStart + k < bytes.length; k++) {
              s += String.fromCharCode(bytes[dataStart + k]);
            }
            if (!trackName) trackName = s.trim();
          } else if (metaType === 0x2f) {
            break; // End of Track
          }
        } else if (status === 0xf0 || status === 0xf7) {
          // SysEx
          const len = readVarLen(bytes, posRef);
          posRef.pos = Math.min(trackEnd, posRef.pos + len);
        } else {
          const type = status & 0xf0;
          const ch = status & 0x0f;
          if (type === 0xc0 || type === 0xd0) {
            const d1 = bytes[posRef.pos++] || 0;
            if (type === 0xc0) {
              channelPrograms[ch] = d1;
              if (globalChannelPrograms[ch] === undefined) globalChannelPrograms[ch] = d1;
            }
          } else {
            const d1 = bytes[posRef.pos++] || 0;
            const d2 = bytes[posRef.pos++] || 0;
            if (type === 0x90 && d2 > 0) {
              const key = `${ch}:${d1}`;
              if (activeNotes.has(key)) {
                const prev = activeNotes.get(key);
                notes.push({
                  tick: prev.tick,
                  durTicks: Math.max(1, absTick - prev.tick),
                  midi: prev.pitch,
                  vel: prev.vel,
                  ch: prev.ch,
                });
              }
              activeNotes.set(key, { tick: absTick, pitch: d1, vel: d2, ch });
            } else if (type === 0x80 || (type === 0x90 && d2 === 0)) {
              const key = `${ch}:${d1}`;
              if (activeNotes.has(key)) {
                const prev = activeNotes.get(key);
                activeNotes.delete(key);
                notes.push({
                  tick: prev.tick,
                  durTicks: Math.max(1, absTick - prev.tick),
                  midi: prev.pitch,
                  vel: prev.vel,
                  ch: prev.ch,
                });
              }
            }
          }
        }
      }

      // Close any unclosed notes
      for (const prev of activeNotes.values()) {
        notes.push({
          tick: prev.tick,
          durTicks: Math.max(ticksPerBeat / 4, absTick - prev.tick),
          midi: prev.pitch,
          vel: prev.vel,
          ch: prev.ch,
        });
      }

      if (notes.length > 0) {
        rawTracks.push({ trackName, channelPrograms, notes });
      }

      offset = trackEnd;
    }

    if (!rawTracks.length) {
      throw new Error(tr('Không tìm thấy nốt nhạc nào trong tệp MIDI này.'));
    }

    // Build sorted tempo map to convert ticks -> seconds accurately
    tempoEvents.sort((a, b) => a.tick - b.tick);
    const mergedTempos = [];
    for (const te of tempoEvents) {
      if (mergedTempos.length && mergedTempos[mergedTempos.length - 1].tick === te.tick) {
        mergedTempos[mergedTempos.length - 1].usPerBeat = te.usPerBeat;
      } else {
        mergedTempos.push({ ...te });
      }
    }

    let accumSec = 0;
    for (let i = 0; i < mergedTempos.length; i++) {
      if (i === 0) {
        mergedTempos[i].sec = 0;
      } else {
        const prev = mergedTempos[i - 1];
        const dticks = mergedTempos[i].tick - prev.tick;
        accumSec += (dticks / ticksPerBeat) * (prev.usPerBeat / 1e6);
        mergedTempos[i].sec = accumSec;
      }
    }

    function tickToSec(tick) {
      let idx = 0;
      for (let i = mergedTempos.length - 1; i >= 0; i--) {
        if (tick >= mergedTempos[i].tick) {
          idx = i;
          break;
        }
      }
      const seg = mergedTempos[idx];
      return seg.sec + ((tick - seg.tick) / ticksPerBeat) * (seg.usPerBeat / 1e6);
    }

    const bpm = Math.round(60000000 / mergedTempos[0].usPerBeat);

    // Group notes by instrument bucket, preserving secondary same-instrument tracks
    // (e.g. Piano Left Hand or Rhythm Guitar) cleanly in extraBacking so no note is ever lost!
    const groupedCandidates = new Map(); // instName -> Array<{ avgPitch, list }>
    for (const rt of rawTracks) {
      const byCh = new Map();
      for (const n of rt.notes) {
        if (!byCh.has(n.ch)) byCh.set(n.ch, []);
        byCh.get(n.ch).push(n);
      }
      for (const [ch, chNotes] of byCh.entries()) {
        const prog = rt.channelPrograms[ch] !== undefined
          ? rt.channelPrograms[ch]
          : (globalChannelPrograms[ch] || 0);
        const instName = classifyGmInstrument(prog, ch);
        const converted = chNotes.map((n) => {
          const t = tickToSec(n.tick);
          const d = Math.max(0.06, tickToSec(n.tick + n.durTicks) - t);
          return {
            t: Number(t.toFixed(3)),
            d: Number(Math.min(4.0, d).toFixed(3)),
            m: n.midi,
            v: Number(Math.max(0.2, Math.min(1, n.vel / 127)).toFixed(2)),
          };
        });
        converted.sort((a, b) => a.t - b.t || a.m - b.m);
        const avgPitch = converted.reduce((sum, x) => sum + x.m, 0) / Math.max(1, converted.length);
        if (!groupedCandidates.has(instName)) groupedCandidates.set(instName, []);
        groupedCandidates.get(instName).push({ avgPitch, list: converted });
      }
    }

    const tracks = {};
    const extraBacking = [];
    for (const [instName, candidates] of groupedCandidates.entries()) {
      // Highest average pitch track becomes playable lead for this instrument;
      // any secondary accompaniment tracks (e.g. left hand piano, rhythm guitar) stay in extraBacking
      candidates.sort((a, b) => b.avgPitch - a.avgPitch || b.list.length - a.list.length);
      tracks[instName] = candidates[0].list;
      for (let c = 1; c < candidates.length; c++) {
        for (const n of candidates[c].list) {
          extraBacking.push({ ...n, inst: instName });
        }
      }
    }

    // Shift song start to clean 2.2s lead-in so first notes are always fair to hit
    let minTime = Infinity;
    let maxTime = 0;
    for (const list of Object.values(tracks)) {
      if (list.length) {
        minTime = Math.min(minTime, list[0].t);
        for (const n of list) maxTime = Math.max(maxTime, n.t + n.d);
      }
    }
    for (const n of extraBacking) {
      minTime = Math.min(minTime, n.t);
      maxTime = Math.max(maxTime, n.t + n.d);
    }

    const leadIn = 2.2;
    const shift = Number.isFinite(minTime) ? leadIn - minTime : leadIn;
    for (const instName of Object.keys(tracks)) {
      tracks[instName] = tracks[instName]
        .map((n) => ({
          t: Number((n.t + shift).toFixed(3)),
          d: n.d,
          m: n.m,
          v: n.v,
        }))
        .filter((n) => n.t <= 360); // cap at 6 min for smooth room sync
    }
    const shiftedExtraBacking = extraBacking
      .map((n) => ({
        t: Number((n.t + shift).toFixed(3)),
        d: n.d,
        m: n.m,
        v: n.v,
        inst: n.inst,
      }))
      .filter((n) => n.t <= 360)
      .sort((a, b) => a.t - b.t);

    const duration = Math.min(362, Math.max(15, Math.ceil(maxTime + shift + 2)));
    const cleanTitle = String(fallbackTitle || 'Custom MIDI')
      .replace(/\.mid$/i, '')
      .replace(/[<>&"'`]/g, '')
      .slice(0, 48);

    const availableTracks = Object.keys(tracks);
    return {
      id: 'custom-' + cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24) + '-' + duration,
      title: cleanTitle,
      bpm: Math.max(50, Math.min(240, bpm || 120)),
      beatOffsetSec: leadIn,
      duration,
      stars: estimateStars(tracks, duration),
      isBuiltIn: false,
      isCustom: true,
      availableTracks,
      tracks,
      extraBacking: shiftedExtraBacking,
      format,
    };
  }

  function estimateStars(tracks, duration) {
    let maxDensity = 0;
    for (const list of Object.values(tracks)) {
      const d = list.length / Math.max(1, duration);
      if (d > maxDensity) maxDensity = d;
    }
    if (maxDensity >= 5.5) return 5;
    if (maxDensity >= 3.8) return 4;
    if (maxDensity >= 2.4) return 3;
    if (maxDensity >= 1.3) return 2;
    return 1;
  }

  /**
   * Build playable Rhythm Chart from a Song with 100% LOSSLESS note preservation:
   * - Never discards chord harmony notes: extra notes in a chord attach to `extraNotes` so hitting
   *   the lane rings out the FULL chord, while missing silences the entire chord.
   * - Never discards fast sub-notes thinned by difficulty: they attach to the preceding playable
   *   note as `followNotes` (with relative `dt`) so hitting without misses plays 100% of original notes,
   *   while missing silences them cleanly.
   *
   * Returns:
   * - notes: [{ id, t, d, m, v, lane, owner: 'p1'|'p2'|'both', isHold, inst, extraNotes, followNotes }]
   * - backingNotes: [{ t, d, m, v, inst }]  (all other tracks + extraBacking that auto-play)
   */
  function buildChart(song, {
    p1Track,
    p2Track,
    p1Sound,
    p2Sound,
    lanes = 4,
    difficulty = 'Normal',
    isDuet = false,
  }) {
    const trackNames = Object.keys(song.tracks || {});
    if (!trackNames.length) return { notes: [], backingNotes: [], duration: song.duration || 60 };

    const chosenP1 = song.tracks[p1Track] ? p1Track : trackNames[0];
    const chosenP2 = isDuet
      ? (song.tracks[p2Track] ? p2Track : (trackNames[1] || trackNames[0]))
      : null;

    // Deemo-style playable difficulty pacing:
    // - Max 1 key at a time on Easy/Normal; max 2 keys on Hard/Expert (NEVER 3-key chords -> zero keyboard ghosting!)
    // - All chord harmony notes & rapid sub-notes stay 100% preserved via extraNotes & followNotes!
    const diffCfg = {
      Easy:   { minGap: 0.34, maxChord: 1, holdMin: 0.65 },
      Normal: { minGap: 0.19, maxChord: 1, holdMin: 0.45 },
      Hard:   { minGap: 0.11, maxChord: 2, holdMin: 0.35 },
      Expert: { minGap: 0.065, maxChord: 2, holdMin: 0.30 },
    }[difficulty] || { minGap: 0.19, maxChord: 1, holdMin: 0.45 };

    function filterAndMapTrack(rawNotes, ownerTag, soundName) {
      if (!rawNotes || !rawNotes.length) return [];
      const pitches = rawNotes.map((n) => n.m);
      const minP = Math.min(...pitches);
      const maxP = Math.max(...pitches);
      const span = Math.max(1, maxP - minP);

      // Group near-simultaneous notes (within 32ms) as chords
      const groups = [];
      for (const n of rawNotes) {
        const last = groups[groups.length - 1];
        if (last && Math.abs(n.t - last[0].t) <= 0.032) {
          last.push(n);
        } else {
          groups.push([n]);
        }
      }

      const mapped = [];
      let lastTime = -10;
      let lastLane = -1;

      for (const grp of groups) {
        const t = grp[0].t;
        // Sort chord notes highest pitch first so lead melody is always the primary lane note
        grp.sort((a, b) => b.m - a.m);

        // If this group is closer than difficulty minGap, DO NOT drop its notes:
        // attach them as followNotes on the preceding playable note so playing accurately = 100% full audio,
        // and missing the preceding note silences them!
        if (mapped.length > 0 && t - lastTime < diffCfg.minGap) {
          const prevPlayable = mapped[mapped.length - 1];
          for (const sub of grp) {
            prevPlayable.followNotes.push({
              dt: Number(Math.max(0.005, sub.t - prevPlayable.t).toFixed(3)),
              m: sub.m,
              d: sub.d,
              v: sub.v,
            });
          }
          continue;
        }

        const keep = grp.slice(0, diffCfg.maxChord);
        const overflow = grp.slice(diffCfg.maxChord);
        const usedLanes = new Set();

        for (let kIdx = 0; kIdx < keep.length; kIdx++) {
          const n = keep[kIdx];
          let lane = Math.min(lanes - 1, Math.max(0, Math.floor(((n.m - minP) / span) * lanes)));
          if (soundName === 'Drums') {
            if (n.m <= 36) lane = 0;
            else if (n.m <= 40) lane = 1;
            else if (n.m <= 46) lane = Math.min(lanes - 1, 2);
            else lane = lanes - 1;
          }
          while (usedLanes.has(lane) && usedLanes.size < lanes) {
            lane = (lane + 1) % lanes;
          }
          if (keep.length === 1 && lane === lastLane && t - lastTime < diffCfg.minGap * 1.4 && n.m !== (mapped[mapped.length - 1]?.m)) {
            lane = (lane + 1) % lanes;
          }
          usedLanes.add(lane);
          lastLane = lane;

          mapped.push({
            t: n.t,
            d: n.d,
            m: n.m,
            v: n.v,
            lane,
            owner: ownerTag,
            isHold: n.d >= diffCfg.holdMin && soundName !== 'Drums',
            inst: soundName,
            // Attach all overflow chord tones to the lead note so the full chord rings on hit!
            extraNotes: kIdx === 0
              ? overflow.map((o) => ({ m: o.m, d: o.d, v: o.v }))
              : [],
            followNotes: [],
          });
        }
        lastTime = t;
      }
      return mapped;
    }

    let playableNotes = [];

    if (!isDuet) {
      playableNotes = filterAndMapTrack(song.tracks[chosenP1], 'p1', p1Sound || chosenP1);
    } else if (chosenP1 !== chosenP2) {
      const p1Notes = filterAndMapTrack(song.tracks[chosenP1], 'p1', p1Sound || chosenP1);
      const p2Notes = filterAndMapTrack(song.tracks[chosenP2], 'p2', p2Sound || chosenP2);
      playableNotes = [...p1Notes, ...p2Notes].sort((a, b) => a.t - b.t || a.lane - b.lane);
      for (let i = 0; i < playableNotes.length - 1; i++) {
        const a = playableNotes[i];
        const b = playableNotes[i + 1];
        if (a.owner !== b.owner && Math.abs(a.t - b.t) <= 0.03) {
          a.harmony = true;
          b.harmony = true;
          if (a.lane === b.lane) {
            b.lane = (b.lane + 1) % lanes;
          }
        }
      }
    } else {
      const raw = filterAndMapTrack(song.tracks[chosenP1], 'p1', p1Sound || chosenP1);
      const phraseSec = (60 / (song.bpm || 120)) * 4;
      playableNotes = raw.map((n, idx) => {
        const phraseIdx = Math.floor(n.t / Math.max(1.5, phraseSec));
        const mod = phraseIdx % 4;
        if (mod === 3 && idx % 2 === 0) {
          return { ...n, owner: 'both', harmony: true, inst: p1Sound || chosenP1, inst2: p2Sound || chosenP2 };
        }
        const isP2 = mod % 2 === 1;
        return {
          ...n,
          owner: isP2 ? 'p2' : 'p1',
          inst: isP2 ? (p2Sound || chosenP2) : (p1Sound || chosenP1),
        };
      });
    }

    playableNotes.forEach((n, idx) => {
      n.id = idx;
    });

    // Backing tracks: all tracks NOT actively played by a human player + secondary accompaniment tracks
    const playedTracks = new Set([chosenP1]);
    if (isDuet && chosenP2) playedTracks.add(chosenP2);

    const backingNotes = [];
    for (const [tName, list] of Object.entries(song.tracks)) {
      if (playedTracks.has(tName)) continue;
      for (const n of list) {
        backingNotes.push({ t: n.t, d: n.d, m: n.m, v: n.v, inst: tName });
      }
    }
    if (Array.isArray(song.extraBacking)) {
      for (const n of song.extraBacking) {
        backingNotes.push({ t: n.t, d: n.d, m: n.m, v: n.v, inst: n.inst });
      }
    }
    backingNotes.sort((a, b) => a.t - b.t);

    return {
      notes: playableNotes,
      backingNotes,
      duration: song.duration || 120,
      p1Track: chosenP1,
      p2Track: chosenP2,
    };
  }

  // ===========================================================================
  // Chunked TCP transfer (<10 KB chunks, safely under Free4Talk's ~16 KB split)
  // ===========================================================================
  function packSongChunks(song, maxChunkChars = 9500) {
    const compactTracks = {};
    for (const [name, list] of Object.entries(song.tracks || {})) {
      compactTracks[name] = list.map((n) => [n.t, n.d, n.m, n.v]);
    }
    const compactExtra = Array.isArray(song.extraBacking)
      ? song.extraBacking.map((n) => [n.t, n.d, n.m, n.v, n.inst])
      : [];

    const payload = JSON.stringify({
      id: song.id,
      format: song.format,
      beatOffsetSec: song.beatOffsetSec ?? 0,
      title: song.title,
      bpm: song.bpm,
      duration: song.duration,
      stars: song.stars,
      isBuiltIn: Boolean(song.isBuiltIn),
      isCustom: Boolean(song.isCustom),
      availableTracks: song.availableTracks,
      tracks: compactTracks,
      extraBacking: compactExtra,
    });

    const transferId = 'tx-' + Math.random().toString(36).slice(2, 8);
    const total = Math.max(1, Math.ceil(payload.length / maxChunkChars));
    const chunks = [];
    for (let i = 0; i < total; i++) {
      chunks.push({
        type: 'SONG_CHUNK',
        txId: transferId,
        index: i,
        total,
        chunk: payload.slice(i * maxChunkChars, (i + 1) * maxChunkChars),
      });
    }
    return { transferId, total, chunks, byteLength: payload.length };
  }

  function createChunkReassembler() {
    const buffers = new Map();
    return function pushChunk(msg) {
      if (!msg || msg.type !== 'SONG_CHUNK') return null;
      const { txId, index, total, chunk } = msg;
      if (!buffers.has(txId)) {
        buffers.set(txId, { parts: new Array(total), received: 0, total });
      }
      const entry = buffers.get(txId);
      if (entry.parts[index] === undefined) {
        entry.parts[index] = chunk;
        entry.received++;
      }
      const progress = entry.received / Math.max(1, entry.total);
      if (entry.received < entry.total) {
        return { done: false, progress };
      }
      buffers.delete(txId);
      const raw = JSON.parse(entry.parts.join(''));
      const tracks = {};
      for (const [name, list] of Object.entries(raw.tracks || {})) {
        tracks[name] = list.map(([t, d, m, v]) => ({ t, d, m, v }));
      }
      const extraBacking = Array.isArray(raw.extraBacking)
        ? raw.extraBacking.map(([t, d, m, v, inst]) => ({ t, d, m, v, inst }))
        : [];
      return {
        done: true,
        progress: 1,
        song: { ...raw, tracks, extraBacking },
      };
    };
  }

  // Older room transfers omit the MIDI format number.
  function isMidiSong(song) {
    return Boolean(song && !song.isMp3 && (Number.isInteger(song.format) || song.isCustom));
  }

  JH.Midi = {
    isMidiSong,
    INSTRUMENTS,
    classifyGmInstrument,
    parseMidiBinary,
    buildChart,
    packSongChunks,
    createChunkReassembler,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = JH.Midi;
  }
})(typeof window !== 'undefined' ? window : globalThis);

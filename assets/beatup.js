/**
 * JamHero — Beat Up Engine & Layered Vocal/BGM Beatmap Studio
 *
 * Capabilities:
 * - Hand-crafted 4-Difficulty Layered Master Beatmaps (`song.masterBeatmap` / `.jamhero.json`)
 *   with exact syllable-synced Vocal arrows + difficulty-scaled BGM hooks & choreographed 4K/8K lanes!
 * - Automatic Real-Audio Beatmap (`song.autoCues` from `bpm.js`) for general MP3 uploads.
 * - Musical Lead-First Chart Generator for MIDI / Built-in / Quick Jam.
 * - Duet 2-Color phrase alternation & strict wrong-color Miss check.
 * - Full Perfect ×N expanding rings & starburst particle effects + `.jamhero.json` / `.lrc` editor.
 */
(function (root) {
  const tr = globalThis.JamHeroI18n?.text || (s => s);
  const J = (root.JamHero = root.JamHero || {});

  const stamp = (t) => {
    const ms = Math.max(0, Math.round(t * 1000));
    return (
      Math.floor(ms / 60000).toString().padStart(2, '0') +
      ':' +
      ((ms % 60000) / 1000).toFixed(3).padStart(6, '0')
    );
  };

  function parse(text, shift = 0) {
    const out = [];
    if (!text || !String(text).trim()) return out;
    const offset = shift - Number(text.match(/\[offset:\s*([+-]?\d+)\]/i)?.[1] || 0) / 1000;
    if (
      text
        .trim()
        .split(/\s+/)
        .every((t) => /^\d+(?:\.\d+)?$/.test(t))
    ) {
      const times = text
        .trim()
        .split(/\s+/)
        .map(Number)
        .sort((a, b) => a - b);
      for (const t of times) {
        const ms = Math.round((t + offset) * 1000);
        if (ms >= 0 && Number.isFinite(ms) && ms - (out.at(-1)?.[0] ?? -200) >= 100) {
          out.push([ms, '', -1]);
        }
      }
      return out;
    }
    for (const [row, line] of text.split(/\r?\n/).entries()) {
      const tags = [...line.matchAll(/[\[<](\d+):([0-5]?\d(?:[.,]\d+)?)[\]>]/g)];
      for (let i = 0; i < tags.length; i++) {
        const tag = tags[i];
        const t = +tag[1] * 60 + Number(tag[2].replace(',', '.')) + offset;
        const word = line.slice(tag.index + tag[0].length, tags[i + 1]?.index).trim();
        if (word && t >= 0 && Number.isFinite(t)) {
          out.push([Math.round(t * 1000), word.slice(0, 160), row]);
        }
      }
    }
    return out.sort((a, b) => a[0] - b[0]).filter((a, i, all) => !i || a[0] !== all[i - 1][0]);
  }

  function demo(song) {
    if (song?.masterBeatmap && J.Beatmaps?.toEnhancedLrc) {
      return J.Beatmaps.toEnhancedLrc(song.masterBeatmap);
    }
    const lines = [
      'Bật tung màn đêm',
      'Nghe tim ngân vang',
      'Từng tia sáng bay',
      'Chạm vào đôi tay',
      'Cứ bước tiếp đi',
      'Hòa cùng nhịp bass',
      'Cả thành phố thức',
      'Ta lên sân khấu',
    ];
    const grid = Array.isArray(song.beatGrid) && song.beatGrid.length >= 8 ? song.beatGrid : null;
    if (grid) {
      const rows = [];
      let lineIdx = 0;
      for (let b = 4; b + 3 < grid.length; b += 8) {
        const words = lines[lineIdx++ % lines.length].split(' ');
        rows.push(words.map((w, k) => `<${stamp(grid[b + k])}>${w}`).join(' '));
      }
      if (rows.length) return rows.join('\n');
    }
    const base = Number(song.beatOffsetSec) || 2.2;
    return Array.from(
      { length: Math.max(1, Math.floor(((song.duration - base) * song.bpm) / 60 / 8)) },
      (_, i) => lines[i % lines.length]
    )
      .map((s, i) =>
        s
          .split(' ')
          .map((w, k) => '<' + stamp(base + (i * 8 + k) * (60 / song.bpm)) + '>' + w)
          .join(' ')
      )
      .join('\n');
  }

  function editor(song, old, save) {
    const d = document.createElement('dialog');
    d.className = 'lyricEditor';
    const activeMaster = old?.masterBeatmap || song?.masterBeatmap || null;
    const masterSum = activeMaster && J.Beatmaps ? J.Beatmaps.summarizeMasterBeatmap(activeMaster, 'Normal') : null;

    d.innerHTML =
      '<form method="dialog"><button style="float:right">✕</button></form>' +
      `<b style="font-size:20px">${tr("Beat Up · Beatmap Thủ Công (.jamhero.json) & Lời Hát (.lrc)")}</b>` +
      (masterSum
        ? `<p style="color:#ffd166;background:#261d0a;border:1px solid #b5852a88;padding:8px 10px;border-radius:8px">` +
          `★ <b>${tr("Master Beatmap 4 cấp độ đang bật:")}</b> Easy ${masterSum.byDiff.Easy.total} · Normal ${masterSum.byDiff.Normal.total} (${masterSum.byDiff.Normal.vocal} ${tr("chữ hát) · Hard")} ${masterSum.byDiff.Hard.total} · Expert ${masterSum.byDiff.Expert.total} ${tr("mũi tên.")}</p>`
        : `<p>${tr("Bạn có thể nạp tệp")} <b>.jamhero.json</b> ${tr("(beatmap đa cấp độ Vocal + BGM), tệp")} <b>.lrc</b> ${tr("Karaoke, hoặc gõ phím Space theo lời hát.")}</p>`) +
      '<input type="file" accept=".jamhero.json,.json,.lrc,.txt">' +
      '<textarea spellcheck="false" placeholder="[00:29.86]<00:29.864>Đôi <00:30.153>mắt <00:30.442>xanh <00:31.030>ngọc"></textarea>' +
      '<section></section>' +
      `<label>${tr("Dịch lời và nốt (ms)")} <input type="number" step="10" min="-5000" max="5000" value="0"></label>` +
      '<p class="cyan"></p>' +
      '<div class="row">' +
      '<button id="clearChart">' + (song?.masterBeatmap ? tr('Dùng Master Beatmap gốc') : tr('Dùng Beatmap tự động')) + '</button>' +
      '<button id="sample">' + (activeMaster ? tr('Xem lời Master (.lrc)') : tr('Lời mẫu')) + '</button>' +
      `<button id="exportLrc">${tr("Xuất .lrc")}</button>` +
      (activeMaster ? `<button id="exportJson">${tr("Xuất .jamhero.json")}</button>` : '') +
      `<button class="primary push" id="applyChart">${tr("Áp dụng")}</button>` +
      '</div>';
    document.body.append(d);
    const q = (s) => d.querySelector(s);
    const area = q('textarea');
    const delay = q('[type=number]');
    const status = q('.cyan');
    let importedMaster = old?.masterBeatmap || null;
    area.value = old?.text || '';
    delay.value = old?.delay || 0;
    let taps = [];
    let words = [];
    let player;

    function read() {
      if (importedMaster && !area.value.trim()) {
        const s = J.Beatmaps.summarizeMasterBeatmap(importedMaster, 'Normal');
        status.textContent = `${tr("★ Beatmap đa cấp độ \"")}${importedMaster.title || song.title}": Easy ${s.byDiff.Easy.total} · Normal ${s.byDiff.Normal.total} · Hard ${s.byDiff.Hard.total} · Expert ${s.byDiff.Expert.total} ${tr("nốt")}`;
        return [];
      }
      const cues = parse(area.value, Number(delay.value) / 1000).filter((c) => c[0] < song.duration * 1000);
      status.textContent = cues.length
        ? cues.length +
          ` ${tr("mốc tùy chỉnh ·")} ` +
          (!cues[0][1] ? tr('Beatmap · không lời') : cues.some((c) => /\s/.test(c[1])) ? tr('Theo câu/cụm') : tr('Từng tiếng'))
        : song?.masterBeatmap
          ? tr('★ Đang dùng Master Beatmap 4 cấp độ (Vocal + BGM)')
          : tr('Đang dùng Beatmap tự động khớp nhạc');
      return cues;
    }

    q('[type=file]').onchange = async (e) => {
      const f = e.target.files[0];
      if (!f || f.size >= 1500000) {
        status.textContent = tr('Chọn tệp dưới 1.5 MB');
        return;
      }
      const txt = await f.text();
      const parsedMaster = J.Beatmaps?.parseJamHeroJson(txt);
      if (parsedMaster) {
        importedMaster = parsedMaster;
        area.value = '';
        reset();
        return;
      }
      importedMaster = null;
      area.value = txt;
      reset();
    };
    q('#sample').onclick = () => {
      importedMaster = null;
      area.value = demo(song);
      delay.value = 0;
      reset();
    };
    q('#clearChart').onclick = () => {
      save(null);
      d.close();
    };
    function reset() {
      player?.pause();
      words = [];
      taps = [];
      if (q('#tapWord')) q('#tapWord').disabled = true;
      read();
    }
    area.oninput = () => {
      if (area.value.trim()) importedMaster = null;
      reset();
    };
    delay.oninput = read;

    if (song.objectUrl) {
      q('section').innerHTML =
        `<small>${tr("Hoặc dán lời thô, bấm Tạo mốc và gõ Space theo từng chữ hát:")}</small>` +
        '<audio controls></audio>' +
        `<div class="row"><button id="record">${tr("Tạo mốc")}</button><button id="tapWord" disabled>${tr("Gõ theo lời")}</button><button id="undoWord">${tr("Lùi 1")}</button></div>`;
      player = q('audio');
      player.src = song.objectUrl;
      const tap = q('#tapWord');
      const sync = () => {
        tap.disabled = taps.length >= words.length;
        tap.textContent = tap.disabled ? tr('Đã gõ xong') : `${tr("Gõ ·")} ` + words[taps.length].w;
        let prev = -1;
        area.value = taps
          .map((t, i) => {
            const item = words[i];
            const prefix = prev === item.row ? ' ' : '\n';
            prev = item.row;
            return prefix + '<' + stamp(t) + '>' + item.w;
          })
          .join('')
          .trim();
        read();
        status.textContent += ' · ' + taps.length + '/' + words.length;
        if (tap.disabled) player.pause();
      };
      q('#record').onclick = () => {
        importedMaster = null;
        if (!words.length || words.length === taps.length) {
          words = area.value
            .split(/\n/)
            .flatMap((l, row) =>
              l
                .replace(/<[^>]*>|\[[^\]]*\]/g, ' ')
                .trim()
                .split(/\s+/)
                .filter(Boolean)
                .map((w) => ({ w, row }))
            );
          if (!words.length) {
            status.textContent = tr('Dán lời trước khi tạo mốc');
            return;
          }
          taps = [];
          delay.value = 0;
          player.currentTime = 0;
        }
        tap.disabled = false;
        tap.textContent = `${tr("Gõ ·")} ` + words[taps.length].w;
        tap.focus();
        player.play().catch(() => (status.textContent = tr('Bấm Play để nghe bài')));
      };
      tap.onclick = () => {
        if (!player.paused && player.currentTime - (taps.at(-1) ?? -1) > 0.08) {
          taps.push(player.currentTime);
          sync();
        }
      };
      q('#undoWord').onclick = () => {
        if (taps.length) {
          player.pause();
          player.currentTime = Math.max(0, taps.pop() - 1);
          sync();
          tap.focus();
        }
      };
      d.onkeydown = (e) => {
        if (e.code === 'Space' && words.length && !['TEXTAREA', 'INPUT'].includes(e.target.tagName)) {
          e.preventDefault();
          if (!e.repeat) tap.click();
        }
      };
    }

    q('#exportLrc').onclick = () => {
      const cues = read();
      let body = '';
      let isLyric = true;
      if (cues.length) {
        isLyric = !!cues[0][1];
        body = cues
          .map(([ms, w, row], i) =>
            isLyric ? (cues[i - 1]?.[2] === row ? ' ' : '\n') + '<' + stamp(ms / 1000) + '>' + w : (ms / 1000).toFixed(4) + '\n'
          )
          .join('')
          .trim();
      } else if (activeMaster && J.Beatmaps?.toEnhancedLrc) {
        body = J.Beatmaps.toEnhancedLrc(activeMaster);
      }
      if (!body) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' }));
      a.download = (song.title || 'beatmap') + (isLyric ? '.lrc' : '.beatmap.txt');
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };

    if (q('#exportJson')) {
      q('#exportJson').onclick = () => {
        const target = importedMaster || activeMaster;
        if (!target) return;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(target, null, 2)], { type: 'application/json;charset=utf-8' }));
        a.download = (target.title || song.title || 'beatmap') + '.jamhero.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      };
    }

    q('#applyChart').onclick = () => {
      if (importedMaster && !area.value.trim()) {
        save({ text: '', delay: Number(delay.value) || 0, cues: [], masterBeatmap: importedMaster });
        d.close();
        return;
      }
      const cues = read();
      if (!cues.length) {
        if (song?.masterBeatmap) {
          save(null);
          d.close();
        }
        return;
      }
      if (cues.length > 4000) {
        status.textContent = tr('Tối đa 4.000 mốc');
        return;
      }
      if (words.length > taps.length) {
        status.textContent = tr('Còn tiếng chưa gõ · tiếp tục tạo mốc');
        return;
      }
      save({ text: area.value, delay: Number(delay.value), cues });
      d.close();
    };
    d.onclose = () => {
      player?.pause();
      d.remove();
    };
    read();
    d.showModal();
  }

  function extractMusicalMidiOnsets(song, backing, preferredInstrument = 'Piano') {
    const tracks = song?.tracks || {};
    const leadOrder = [
      // The room shares the original default track order for MIDI.
      J.Midi?.isMidiSong(song) ? 'Piano' : preferredInstrument,
      'Electric Guitar',
      'Piano',
      'Synth',
      'Acoustic Guitar',
    ];
    const leadSet = new Set();
    for (const name of leadOrder) {
      if (Array.isArray(tracks[name]) && tracks[name].length > 0 && name !== 'Drums' && name !== 'Bass') {
        leadSet.add(name);
      }
    }

    const candidates = [];
    if (leadSet.size > 0) {
      let firstLead = null;
      for (const name of leadSet) {
        if (!firstLead) firstLead = name;
        const tier = name === firstLead ? 3 : 2;
        for (const n of tracks[name]) {
          candidates.push({ t: n.t, d:n.d,tier, v: n.v || 0.8 });
        }
      }
      if (Array.isArray(tracks.Drums)) {
        for (const n of tracks.Drums) {
          if ((n.m === 36 || n.m === 38) && (n.v || 0.8) >= 0.78) {
            candidates.push({ t: n.t, tier: 1, v: n.v || 0.8, drumFill: true });
          }
        }
      }
    } else {
      for (const n of backing) {
        if (n.inst === 'Drums' && n.m !== 36 && n.m !== 38) continue;
        candidates.push({ t: n.t, d:n.inst==='Drums'?0:n.d, tier: n.v >= 0.75 ? 3 : 2, v: n.v || 0.8 });
      }
    }

    candidates.sort((a, b) => a.t - b.t || b.tier - a.tier);
    const merged = [];
    for (const c of candidates) {
      const prev = merged[merged.length - 1];
      if (prev && Math.abs(c.t - prev.t) < 0.038) {
        if (!c.drumFill && prev.drumFill) {
          prev.t = c.t;
          prev.tier = c.tier;
          prev.drumFill = false;
        } else if (c.tier > prev.tier) {
          prev.tier = c.tier;
        }
        continue;
      }
      if (c.drumFill && prev && c.t - prev.t < 0.65) continue;
      merged.push({ ...c });
    }
    return merged;
  }

  function create({
    song,
    backing = [],spaceEvery=-1,allowHolds=true,
    cues,
    masterBeatmap = null,
    chartDelayMs = 0,
    myInstrument = 'Piano',
    keyMode,
    difficulty,
    seed,
    duet,
    slot,
    pink,
    peer,
    hit,
    wrongColor,
    combo = () => 0,
    clock,
    timing,
  }) {
    const dirs = keyMode===6 ? ['DL','L','UL','UR','R','DR'] : keyMode === 8 ? ['DL', 'L', 'UL', 'D', 'U', 'UR', 'R', 'DR'] : ['L', 'D', 'U', 'R'];
    const n = dirs.length;

    const minGapTable = { Easy: 620, Normal: 360, Hard: 205, Expert: 115 };
    const minGapMs = minGapTable[difficulty] ?? 360;
    const minTierTable = { Easy: 3, Normal: 2, Hard: 2, Expert: 1 };
    const minTier = minTierTable[difficulty] ?? 2;
    const travel = { Easy: 2.15, Normal: 1.72, Hard: 1.42, Expert: 1.18 }[difficulty] || 1.72;

    const notes = [];
    const events = [];
    const particles = [];
    let cursor = 0;
    let active = -1;
    let press = 0;
    let flash = '';
    let color = '';
    let lastLane = -1;
    let patternDir = 1;
    let rng = (Number(seed) || 2026) >>> 0;

    function nextRand() {
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
      return rng / 4294967296;
    }

    // Six-key auto charts add attacks in layers. Keep onset timestamps intact.
    const beatMs=60000/Math.max(40,Math.min(300,Number(song.bpm)||120));
    function sixAuto(source){
      const chosen=new Set();
      const sorted=source.filter(a=>Number.isFinite(a.t)&&a.t>=.4&&a.t<song.duration-.25)
        .sort((a,b)=>a.t-b.t);
      const strongest=sorted.reduce((max,a)=>Math.max(max,a.tier),1);
      const layers=[[1,3],[.5,2],[.5,1],[.25,1]];
      const rank=['Easy','Normal','Hard','Expert'].indexOf(difficulty);
      const limit=rank<0?1:rank;
      for(let level=0;level<=limit;level++){
        const [fraction,tier]=layers[level];
        const gap=Math.max(85,beatMs*fraction-Math.min(32,beatMs*fraction*.13));
        let next=Infinity,prev=-Infinity;
        for(let i=sorted.length-1;i>=0;i--){
          const a=sorted[i];
          a.next=next;
          if(chosen.has(a))next=a.t*1000;
        }
        for(const a of sorted){
          const at=a.t*1000;
          if(chosen.has(a)){prev=at;continue}
          if(a.tier<Math.min(tier,strongest)||at-prev<gap||a.next-at<gap)continue;
          // Leave breathing room between short runs on Normal.
          if(level===1&&at-prev<beatMs*.8&&a.next-at<beatMs*.8&&Math.floor(at/(beatMs*2))%2)continue;
          chosen.add(a);prev=at;
        }
      }
      for(const a of sorted)if(chosen.has(a))add(a.t,'',-1,{holdMs:a.d>=.55?a.d*1000:0});
    }
    const busyUntil=Array(n).fill(-Infinity);
    function sixLane(time){
      const last=notes[notes.length-1];
      const quick=last&&time-last.time<=Math.min(.22,beatMs*.0004);
      const preferRight=quick ? last.lane<3 : nextRand()<.5;
      let pool=[];
      for(let lane=0;lane<6;lane++)
        if(busyUntil[lane]<=time&&lane!==lastLane)pool.push(lane);
      if(!pool.length)return busyUntil.indexOf(Math.min(...busyUntil));
      const side=pool.filter(l=>(l>=3)===preferRight);
      if(side.length)pool=side;
      return pool[Math.floor(nextRand()*pool.length)];
    }

    function add(time, word = '', row = -1, meta = null) {
      const i = notes.length;
      let lane = -1;
      if (meta && Number.isInteger(meta.lane) && meta.lane >= 0 && meta.lane < n) {
        lane = meta.lane;
      } else if(n===6){
        lane=sixLane(time);
      } else if (lastLane < 0 || nextRand() < 0.35) {
        lane = Math.floor(nextRand() * n);
        if (lane === lastLane) lane = (lane + 1) % n;
      } else {
        if (nextRand() < 0.25) patternDir = -patternDir;
        lane = (lastLane + patternDir + n) % n;
      }
      if(n===6)busyUntil[lane]=time+(allowHolds?(meta?.holdMs||0)/1000:0)+.12;
      lastLane = lane;

      // In Duet 2-Color mode, alternate cleanly by musical phrase (or every 4 notes) so turns feel natural!
      const p1Owns = Math.floor(i / 4) % 2 === 0;
      const mine = !duet || p1Owns === (slot === 'p1');
      notes.push({
        time,
        word,
        row,
        lane,
        i,
        mine,
        done: false,hold:allowHolds?Math.max(0,Number(meta?.holdMs)||0)/1000:0,
        isBgm: Boolean(meta?.isBgm),
        tag: meta?.tag || '',
        layer: meta?.layer || 0,
      });
    }

    const resolvedMaster = masterBeatmap || song?.masterBeatmap || null;

    if (Array.isArray(cues) && cues.length > 0) {
      // 1. Explicit LRC / custom cues override
      const hasAuthoredLayers = cues[0]?.length >= 6;
      const cueGap = hasAuthoredLayers ? 80 : difficulty === 'Easy' ? 320 : difficulty === 'Normal' ? 180 : 95;
      let prevMs = -Infinity;
      for (const item of cues) {
        const [ms, w, row, layer, l4, l8, tag] = item;
        if (ms < 300 || ms >= song.duration * 1000 - 150) continue;
        if (ms - prevMs < cueGap) continue;
        const authoredLane = keyMode===6 ? ([0,1,2,-1,-1,3,4,5][l8] ?? -1) : keyMode === 8 ? l8 : l4;
        add(ms / 1000, w || '', row ?? -1, {
          lane: Number.isInteger(authoredLane) ? authoredLane : -1,
          isBgm: !w && Boolean(layer >= 3 || tag),
          tag: tag || '',
          layer: layer || 0,
        });
        prevMs = ms;
      }
    } else if (resolvedMaster && J.Beatmaps?.compileForDifficulty) {
      // 2. Hand-crafted Multi-Difficulty Master Beatmap (Vocal + BGM layers, choreographed 4K & 8K lanes!)
      const compiled = J.Beatmaps.compileForDifficulty(resolvedMaster, difficulty, chartDelayMs || 0);
      for (const [ms, w, row, layer, l4, l8, tag,holdMs] of compiled) {
        if ((ms < 250 && tag!=='voice'&&tag!=='voiceSpace') || ms >= song.duration * 1000 - 50) continue;
        const authoredLane = keyMode===6 ? ([0,1,2,-1,-1,3,4,5][l8] ?? -1) : keyMode === 8 ? l8 : l4;
        add(ms / 1000, w || '', row ?? -1, {
          lane: Number.isInteger(authoredLane) ? authoredLane : -1,
          isBgm: !w&&tag!=='voice'&&tag!=='voiceSpace',holdMs,
          tag: tag || '',
          layer,
        });
      }
    } else if (song.isMp3 && Array.isArray(song.autoCues) && song.autoCues.length > 0 && !song.manualBpmOverride) {
      if(n===6)sixAuto(song.autoCues.map(([ms,tier])=>({t:ms/1000,tier})));
      else {
        // 3. Automatic Real-Audio Beatmap (`autoCues` extracted from MP3 Kick/Snare/Vocal transients!)
        let prevMs = -Infinity;
        for (const [ms, tier] of song.autoCues) {
          if (tier < minTier) continue;
          if (ms < 500 || ms >= song.duration * 1000 - 250) continue;
          if (ms - prevMs < minGapMs) continue;
          add(ms / 1000);
          prevMs = ms;
        }
      }
    } else if (!song.isMp3) {
      // 4. Musical Lead-Melody-First MIDI / Built-in / Quick Jam Beatmap!
      const onsets = extractMusicalMidiOnsets(song, backing, myInstrument);
      let prevMs = -Infinity;
      if(n===6)sixAuto(onsets);
      else for (const item of onsets) {
        if (item.tier < minTier && difficulty === 'Easy') continue;
        const ms = Math.round(item.t * 1000);
        if (!Number.isFinite(ms) || ms < 400 || item.t >= song.duration - 0.25) continue;
        if (ms - prevMs < minGapMs) continue;
        add(item.t,'',-1,{holdMs:item.d>=.55?item.d*1000:0});
        prevMs = ms;
      }
    }

    // Fallback if track had very few onsets or HTML5 <audio> fallback mode
    if ((n===6 ? !notes.length : notes.length < 4) && !resolvedMaster && !cues?.length && song.isMp3) {
      notes.length = 0;
      const grid = Array.isArray(song.beatGrid) && song.beatGrid.length >= 4 && !song.manualBpmOverride
        ? song.beatGrid
        : null;
      if (grid) {
        const stride = difficulty === 'Easy' ? 2 : 1;
        let prevMs = -Infinity;
        for (let k = 0; k < grid.length; k += stride) {
          const t = grid[k];
          const ms = Math.round(t * 1000);
          if (t >= 0.5 && t < song.duration - 0.25 && ms - prevMs >= (n===6?85:minGapMs)) {
            add(t);
            prevMs = ms;
          }
        }
      } else {
        const beat = 60 / Math.max(55, song.bpm || 120);
        const step = beat * ({ Easy: 2, Normal: 1, Hard: 0.5, Expert: 0.5 }[difficulty] || 1);
        // Skip dense subdivisions without shifting notes off the selected beat grid.
        const sixStep=difficulty==='Expert' && beat*.25>=.085 ? beat*.25 : step;
        const stride=n===6 ? sixStep : step*Math.max(1,Math.ceil((minGapMs-.01)/(1000*step)));
        let startT = Math.max(0, Number(song.beatOffsetSec) || 0);
        while (startT < .8) startT += beat;
        for (let t=startT; t<song.duration-.25 && notes.length<4000; t+=stride) {
          add(Number(t.toFixed(3)));
        }
      }
    }

    // Keep each sustained lane free until release. Never move the attack.
    const nextLane=Array(n).fill(song.duration);
    for(let i=notes.length-1;i>=0;i--){
      const a=notes[i];
      a.hold=Math.min(a.hold,nextLane[a.lane]-a.time-.12);
      if(a.hold<.30)a.hold=0;
      nextLane[a.lane]=a.time;
    }
    // Replace an existing vocal attack, never introduce a new timestamp.
    // Keep the original lyric, row, owner, event index and total count.
    const syllables=notes.filter(a=>a.word||a.tag==='voice'||a.tag==='voiceSpace');
    const marked=syllables.filter(a=>a.tag==='voiceSpace');
    function asSpace(a){
      if(!a||a.hold)return;
      a.space=true;a.lane=(n-1)/2;
    }
    if(spaceEvery && marked.length){
      marked.forEach(asSpace);
    }else if(spaceEvery && !syllables.length){
      // Instrumental: target the final beat of each bar, using existing attacks only.
      const beats=spaceEvery===8?8:4;
      const origin=Number(song.beatOffsetSec)||0;
      const beat=beatMs/1000;
      const groups=new Map();
      for(const a of notes){
        if(a.hold)continue;
        const bar=Math.floor(((a.time-origin)/beat+.08)/beats);
        const target=origin+((bar+1)*beats-1)*beat;
        const distance=Math.abs(a.time-target);
        const prev=groups.get(bar);
        if(!prev||distance<prev.distance)groups.set(bar,{a,distance});
      }
      let last=-Infinity;
      for(const {a,distance} of groups.values()){
        if(distance>beat*1.1||a.time-last<beat*beats*.55)continue;
        asSpace(a);last=a.time;
      }
      if(last===-Infinity&&notes.length>=4)asSpace(notes.slice().reverse().find(a=>!a.hold));
    }else if(spaceEvery){
      let phrase=[],previous=-Infinity;
      const byLine=spaceEvery===-1;
      // Honor supplied lyric rows, including pauses inside a line.
      const rows=new Set(syllables.filter(a=>a.row>=0).map(a=>a.row));
      const structured=rows.size>1&&rows.size<syllables.length*.8;
      for(let k=0;k<syllables.length;k++){
        const a=syllables[k],next=syllables[k+1];
        phrase.push(a);
        const boundary=!next||(structured?next.row!==a.row:next.time-a.time-a.hold>=.80);
        const full=byLine?(boundary||(!structured&&phrase.length>=10)):phrase.length>=spaceEvery;
        if(!full)continue;
        const candidate=phrase.slice().reverse().find(v=>!v.hold);
        if(candidate&&candidate.time-previous>=(byLine?1.15:.35)){
          asSpace(candidate);previous=candidate.time;
        }
        phrase=[];
      }
    }
    const hasSpace=notes.some(a=>a.space&&a.mine);
    const held=new Map(), beams=Array(n).fill(-Infinity);
    let spacePulse=-Infinity;
    function release(dir){
      const t=clock();
      for(const [key,a] of held){
        if(dir&&key!==dir)continue;
        held.delete(key);a.holding=false;
        resolve(a,t>=a.time+a.hold-.085?a.grade:'MISS');
      }
    }
    // Pre-index vocal notes for smooth Karaoke line context even when BGM notes appear between lyrics on Hard/Expert
    const vocalNotes = notes.filter((a) => Boolean(a.word));

    const total = Math.max(1, notes.filter((a) => a.mine).length);
    const hitWindow = J.Game?.WINDOWS?.BAD || 0.235;
    const perfWindow = J.Game?.WINDOWS?.PERFECT || 0.072;

    function tone(a) {
      if(a.space)return "#ffd166";
      if (duet) {
        return a.mine !== pink ? '#00f0ff' : '#ff2e93';
      }
      // In Solo / VS: Vocal arrows glow electric Cyan, BGM instrument arrows glow warm Gold-Amber so player sees the musical layers!
      if (a.isBgm) return '#ffb74d';
      return pink ? '#ff2e93' : '#00f0ff';
    }

    function spawnBurst(lane, col, isPerf) {
      const now = performance.now();
      events.push({ at: now, lane, color: col, miss: false, big: isPerf });
      if (isPerf) {
        for (let k = 0; k < 10; k++) {
          const ang = (Math.PI * 2 * k) / 10 + (Math.random() - 0.5) * 0.3;
          const spd = 90 + Math.random() * 170;
          particles.push({
            lane,
            born: now,
            life: 380 + Math.random() * 200,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 40,
            color: k % 2 === 0 ? '#ffd166' : col,
          });
        }
      }
    }

    function resolve(a, j) {
      if(a.done)return;
      a.done = true;
      if(j!=='MISS'){
        if(a.space)spacePulse=performance.now();
        else beams[a.lane]=performance.now();
      }
      if (a.mine) {
        if (j === 'MISS') timing?.(null);
        flash = hit(a.i, j, total);
        color = J.Game.JUDGE_META[j].color;
        press = performance.now();
      } else {
        hit(a.i, j, total, true);
      }
      if (j === 'MISS') {
        events.push({ at: performance.now(), lane: a.lane, color: '#ff657b', miss: true });
      } else {
        spawnBurst(a.lane, a.space ? '#eaff56' : '#42deff', j === 'PERFECT');
      }
    }

    function update(t) {
      while (active + 1 < notes.length && notes[active + 1].time <= t) active++;
      for(const [key,a] of held)if(t>=a.time+a.hold){
        held.delete(key);a.holding=false;resolve(a,a.grade);
      }
      for(let i=cursor;i<notes.length&&notes[i].time<=t;i++){
        const a=notes[i];
        if(a.holding||a.done)continue;
        const wait=a.mine?hitWindow:a.hold+(peer ? .65 : 0);
        if(t>a.time+wait)resolve(a,a.mine||peer?'MISS':'PERFECT');
      }
      while(cursor<notes.length&&notes[cursor].done)cursor++;
    }

    function input(dir) {
      const t = clock();
      update(t);
      let best = null;
      let dist = hitWindow + 0.0001;
      let partnerNear = null;
      for (let i = cursor; i < notes.length && notes[i].time <= t + hitWindow; i++) {
        const a = notes[i];
        if (a.done||a.holding||Boolean(a.space)!==(dir==="SPACE")) continue;
        const delta = Math.abs(a.time - t);
        if (a.mine && (a.space || dirs[a.lane] === dir) && delta < dist) {
          best = a;
          dist = delta;
        } else if (duet && !a.mine && delta < hitWindow * 0.85) {
          partnerNear = a;
        }
      }
      if (best) {
        timing?.(t - best.time);
        const j = J.Game.classifyTimingDelta(Math.min(hitWindow, dist)) || 'BAD';
        if(best.hold){
          best.grade=j;best.holding=true;held.set(dir,best);beams[best.lane]=performance.now();
          spawnBurst(best.lane,tone(best),false);flash=tr('GIỮ');color=tone(best);press=performance.now();
        }else resolve(best, j);
        return;
      }
      if (duet && partnerNear && wrongColor) {
        flash = tr('ẤN NHẦM MÀU!');
        color = '#ff657b';
        press = performance.now();
        wrongColor();
      }
    }

    function remote(i, j) {
      const a = notes[i];
      if (a && !a.mine && !a.done && J.Game.JUDGE_META[j]) resolve(a, j);
    }

    function draw(canvas, now, t) {
      update(t);
      if (!canvas) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const d = Math.min(2, typeof devicePixelRatio !== 'undefined' ? devicePixelRatio : 1);
      if (!w || !h) return;
      if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
        canvas.width = Math.round(w * d);
        canvas.height = Math.round(h * d);
      }
      const c = canvas.getContext('2d');
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, w, h);
      c.textAlign = 'center';
      c.textBaseline = 'middle';

      const mid = w / 2;
      const top = h * 0.255;
      const bottom = h * (hasSpace ? .766 : .875);
      const wide = Math.min(w * .96, h * 1.16);
      const cw = wide / n;
      const count = combo(), tier = J.Game.beatTier(count);
      const accent = tier.color || '#91dfff';
      const sz = n===6 ? Math.min(w*.055,h*.081) : Math.min(cw*.68,h*.095);
      const pitch = Math.min(sz*1.25,h*.105);
      const sy = h*.914;
      const rowY = l => l===(n-1)/2 ? sy : n!==6 ? bottom : h*.646+pitch*(l<3?1-l:l-4);
      const target = Math.min(w*.225,Math.max(w*.172,sz*3.05));
      const run = w*.456-target;
      const x = (l,p) => n===6 ? (l===2.5 ? mid : mid+(l<3?-1:1)*(target+run*(1-p)))
        : mid+(l+.5-n/2)*cw*(.68+.32*p);
      const y = (p) => top + p * (bottom - top);

      function line(x1, y1, x2, y2, col, weight = 1) {
        c.strokeStyle = col;
        c.lineWidth = weight;
        c.beginPath();
        c.moveTo(x1, y1);
        c.lineTo(x2, y2);
        c.stroke();
      }
      function text(s, X, Y, size, col, max = w, glow = 0, font = 'italic 800 ') {
        c.fillStyle = col;
        c.shadowColor = col;
        c.shadowBlur = glow;
        c.font = font + size + 'px ' + (font === '700 ' ? 'Be, sans-serif' : 'Display, sans-serif');
        c.strokeStyle = '#091126e0';
        c.lineJoin = 'round';
        c.lineWidth = Math.max(2,size*.125);
        c.strokeText(s,X,Y,max);
        c.fillText(s, X, Y, max);
        c.shadowBlur = 0;
      }

      function arrow(l, p, col, solid) {
        const X = x(l, p);
        const Y = n===6?rowY(l):y(p);
        const s = sz * (0.78 + 0.22 * p);
        c.save();
        c.translate(X, Y);
        c.rotate(J.Game.ARROWS[dirs[l]].angle);
        c.beginPath();
        for (const [a, b] of [
          [-0.45, -0.15],
          [0, -0.15],
          [0, -0.43],
          [0.48, 0],
          [0, 0.43],
          [0, 0.15],
          [-0.45, 0.15],
        ]) {
          c.lineTo(a * s, b * s);
        }
        c.closePath();
        c.lineJoin='round';
        c.shadowBlur = solid ? sz*.32 : 0;
        c.shadowColor = col;
        c.lineWidth = solid ? sz*.14 : 1.6;
        c.strokeStyle = col;
        c.stroke();
        c.fillStyle = solid ? '#081937' : '#10162b90';
        c.fill();
        if(solid){
          c.shadowBlur=0;
          c.strokeStyle='#fff';
          c.lineWidth=Math.max(1,sz*.046);
          c.stroke();
          c.scale(.72,.72);
          c.beginPath();
          c.moveTo(-s*.45,0);c.lineTo(s*.29,0);
          c.moveTo(s*.04,-s*.23);c.lineTo(s*.3,0);c.lineTo(s*.04,s*.23);
          c.lineWidth=sz*.135;c.strokeStyle=col;c.stroke();
        }
        c.restore();
      }

      if (hasSpace) {
        const half=Math.min(w*.273,h*.42), H=Math.min(h*.063,half*.245);
        const pulse=Math.max(0,1-(now-spacePulse)/220);
        const radius=H/2;
        c.save();
        c.beginPath();c.roundRect(mid-half,sy-radius,half*2,H,radius);
        c.shadowColor=accent;c.shadowBlur=tier.color?15:4;
        c.strokeStyle=tier.color||'#d5ebff9c';c.lineWidth=tier.color?3:1.5;c.stroke();
        c.shadowBlur=0;c.fillStyle='#070d22a8';c.fill();
        c.save();c.clip();
        if(tier.color||pulse){
          c.globalAlpha=.2+pulse*.7;
          c.fillStyle=accent;c.fill();c.globalAlpha=1;
        }
        for(let j=0;j<6;j++){
          text('BEATUP'[j],mid+(j-2.5)*half*.303,sy,H*.62,tier.color?'#fff':'#cbdefd',half*.27,tier.color?6:0);
        }
        // Use the judgement clock. After crossing, fade into the late window.
        const lead=Math.min(travel,1.16);
        for(let k=cursor;k<notes.length;k++){
          const a=notes[k],dt=a.time-t;
          if(dt>lead)break;
          if(!a.mine||!a.space||a.done||dt < -hitWindow)continue;
          for (const side of [-1,1]){
            const px=mid+side*half*dt/lead;
            c.globalAlpha=dt<0 ? Math.max(0,1+dt/hitWindow) : 1;
            const grad=c.createLinearGradient(px,0,px+side*half*.28,0);
            grad.addColorStop(0,'#fff');grad.addColorStop(.14,'#eaff52');
            grad.addColorStop(1,'#c6ff0000');
            c.fillStyle=grad;c.fillRect(px,sy-radius,side*half*.28,H);
            line(px,sy-radius,px,sy+radius,'#fff',Math.max(2,H*.08));
          }
        }
        c.restore();
        line(mid,sy-radius,mid,sy+radius,'#fff',1.6);
        for(const dir of [-1,1]){
          const y0=sy+dir*radius;
          c.beginPath();c.moveTo(mid,y0-dir*H*.13);
          c.lineTo(mid-H*.22,y0+dir*H*.22);c.lineTo(mid+H*.22,y0+dir*H*.22);
          c.closePath();c.fillStyle='#ff503d';c.fill();c.strokeStyle='#fff';c.lineWidth=1;c.stroke();
        }
        text('SPACE',mid-half-H*.94,sy,H*.43,'#fff',H*1.65);
        if(tier.color)text('×'+tier.multiplier,mid+half+H*.76,sy,H*.55,accent,H*1.4,6);
        c.restore();
      }

      if(n===6){
        for(let i=0;i<6;i++){
          const sign=i<3?-1:1,X=x(i,1),Y=rowY(i);
          const ink=i===1||i===4?'#30efff':'#52ff96';
          const bright=held.has(dirs[i])||now-beams[i]<130;
          const edge=mid+sign*(target+run+sz*.6);
          const band=c.createLinearGradient(edge,0,X,0);
          band.addColorStop(0,'#07142a00');band.addColorStop(.18,'#08102863');
          band.addColorStop(1,bright?ink+'70':'#081028a8');
          c.fillStyle=band;c.fillRect(edge,Y-pitch*.48,X-edge,pitch*.96);
          line(edge,Y,X,Y,ink+'54');
          c.beginPath();c.roundRect(X-sz*.59,Y-sz*.59,sz*1.18,sz*1.18,sz*.22);
          c.fillStyle=bright?ink:'#071024bb';c.fill();
          c.strokeStyle=bright?'#fff':'#c2e8ff8a';c.lineWidth=1.4;c.stroke();
          arrow(i,1,bright?'white':'#bcd6eb',false);
          const key=J.Game.ARROWS[dirs[i]];
          text(key.numpad+' '+key.laptop,X-sign*sz*1.18,Y,Math.min(15,sz*.4),'#fff',sz,0,'700 ');
        }
        for(let k=cursor;k<notes.length;k++){
          const a=notes[k],p=1-(a.time-t)/travel;
          if(p<0)break;
          if(a.done||a.space)continue;
          const head=a.holding?1:Math.min(1.12,p);
          const l=a.lane,Y=rowY(l),X=x(l,head);
          const ink=duet?tone(a):l===1||l===4?'#00efff':'#32ff85';
          if(a.hold){
            const end=x(l,Math.max(0,p-a.hold/travel));
            line(X,Y,end,Y,ink,sz*.33);
            line(X,Y,end,Y,'white',sz*.06);
            line(end,Y-sz*.22,end,Y+sz*.22,'white',3);
          }
          arrow(l,head,a.holding?'white':ink,a.mine);
        }
      }else{
      // Highway background
      c.fillStyle = '#070c1e55';
      c.beginPath();
      c.moveTo(x(-0.5, 0), top);
      c.lineTo(x(n - 0.5, 0), top);
      c.lineTo(x(n - 0.5, 1), bottom);
      c.lineTo(x(-0.5, 1), bottom);
      c.fill();

      for (let i = 0; i <= n; i++) {
        line(
          x(i - 0.5, 0),
          top,
          x(i - 0.5, 1),
          bottom,
          i === 0 ? '#00f0ff' : i === n ? '#ff2e93' : '#a2c1ff30',
          i === 0 || i === n ? 2 : 1
        );
      }

      // Horizontal guide bar synced with each incoming note
      for (let k = cursor; k < notes.length; k++) {
        const p = 1 - (notes[k].time - t) / travel;
        if (p < 0) break;
        if (p <= 1 && !notes[k].space && !notes[k].done) line(x(-0.5, p), y(p), x(n - 0.5, p), y(p), '#8dcbff24');
      }

      // Golden Perfect Window band (`±perfWindow`)
      const half = ((bottom - top) * perfWindow) / travel;
      c.fillStyle = '#ffd16628';
      c.fillRect(mid - wide / 2, bottom - half, wide, 2 * half);
      for (const edge of [-half, half]) line(mid - wide / 2, bottom + edge, mid + wide / 2, bottom + edge, '#ffd166a8');

      // Approach ring around target receptor right as note enters ±300ms
      for (let i = cursor; i < notes.length && notes[i].time - t < 0.30; i++) {
        const a = notes[i];
        const dt = a.time - t;
        if (a.space || !a.mine || a.done || dt < -perfWindow) continue;
        const X = x(a.lane, 1);
        c.beginPath();
        c.arc(X, bottom, sz * (0.56 + Math.max(0, dt)), 0, Math.PI * 2);
        c.strokeStyle = Math.abs(dt) <= perfWindow ? '#fff3a5' : '#62ebffaa';
        c.lineWidth = Math.abs(dt) <= perfWindow ? 4 : 1.6;
        c.stroke();
      }
      line(mid - wide / 2, bottom, mid + wide / 2, bottom, '#fff2b8', 2.2);

      for(let i=0;i<n;i++){
        const intensity=held.has(dirs[i])?1:Math.max(0,1-(now-beams[i])/290);
        if(!intensity)continue;
        const X=x(i,1),g=c.createLinearGradient(0,bottom,0,top);
        g.addColorStop(0,'#ffffff');g.addColorStop(.12,'#21efff');g.addColorStop(1,'#00afff00');
        c.save();c.globalAlpha=intensity*.66;c.fillStyle=g;c.beginPath();
        c.moveTo(X-cw*.43,bottom);c.lineTo(X+cw*.43,bottom);
        c.lineTo(x(i+.41,0),top);c.lineTo(x(i-.41,0),top);c.fill();
        c.shadowColor='#21efff';c.shadowBlur=20;
        line(X-cw*.5,bottom,X+cw*.5,bottom,'#fff',6);c.restore();
      }
      if(now-spacePulse<320){
        c.save();c.globalAlpha=1-(now-spacePulse)/320;c.shadowColor='#ffd166';c.shadowBlur=25;
        line(mid-wide/2,bottom,mid+wide/2,bottom,'#fff4ae',11);c.restore();
      }
      dirs.forEach((dir, i) => {
        arrow(i, 1, '#8aaccb', false);
        text(n===6 ? J.Game.ARROWS[dir].numpad+'/'+J.Game.ARROWS[dir].laptop : n === 8 ? J.Game.ARROWS[dir].laptop : ['←/A', '↓/S', '↑/W', '→/D'][i], x(i, 1), h * (hasSpace ? .833 : .966), Math.min(15, h * 0.044), '#b7cce9', cw, 0, '700 ');
      });

      for (let i = cursor; i < notes.length; i++) {
        const a = notes[i];
        const p = 1 - (a.time - t) / travel;
        if (p < 0) break;
        if (a.done || (p > 1.07&&!a.holding)) continue;
        if(a.space)continue;
        const head=a.holding?1:p;
        if(a.hold){
          const tail=Math.max(0,p-a.hold/travel);
          const X=x(a.lane,head),Y=y(head),tx=x(a.lane,tail),ty=y(tail);
          c.save();c.shadowColor=tone(a);c.shadowBlur=a.holding?18:8;
          c.globalAlpha=a.holding?1:.78;
          line(X,Y,tx,ty,tone(a),sz*.34);line(X,Y,tx,ty,'#ffffff',sz*.075);
          line(tx-sz*.23,ty,tx+sz*.23,ty,'#fff',4);c.restore();
        }
        arrow(a.lane,head,a.holding?'white':tone(a),a.mine);
      }

      }
      // Hit rings & Miss crosses
      while (events.length && now - events[0].at > 420) events.shift();
      for (const e of events) {
        const p = Math.max(0, (now - e.at) / 420);
        c.globalAlpha = 1 - p;
        if(!e.miss&&p<.54){
          const X=x(e.lane,1),size=sz*(.85+p*.85);
          c.save();c.translate(X,rowY(e.lane));c.globalAlpha=1-p/.54;
          const glow=c.createRadialGradient(0,0,0,0,0,size);
          glow.addColorStop(0,'#ffffff');glow.addColorStop(.25,'#ccfaff');glow.addColorStop(.55,'#169eff99');glow.addColorStop(1,'#237eff00');
          c.fillStyle=glow;c.fillRect(-size,-size,2*size,2*size);
          c.fillStyle='#fff';c.shadowBlur=10;c.shadowColor='#49caff';
          for(let r=0;r<4;r++){c.rotate(Math.PI/4);const l=size*(r===3?1.45:.76);c.beginPath();c.moveTo(-l,0);c.lineTo(0,-3);c.lineTo(l,0);c.lineTo(0,3);c.fill()}
          c.restore();
        }
        if (e.miss) {
          text('×', x(e.lane, 1), rowY(e.lane) - 32 * p, sz, e.color);
        } else {
          c.beginPath();
          c.arc(x(e.lane, 1), rowY(e.lane), sz * (0.42 + (e.big ? 1.25 : 0.85) * p), 0, Math.PI * 2);
          c.strokeStyle = e.color;
          c.lineWidth = (e.big ? 5 : 3.5) * (1 - p);
          c.stroke();
        }
        c.globalAlpha = 1;
      }

      // Starburst particles on Perfect hits
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        const age = now - pt.born;
        if (age >= pt.life) {
          particles.splice(i, 1);
          continue;
        }
        const dtSec = age / 1000;
        const u = age / pt.life;
        const px = x(pt.lane, 1) + pt.vx * dtSec;
        const py = rowY(pt.lane) + pt.vy * dtSec + 180 * dtSec * dtSec;
        c.save();
        c.globalAlpha = 1 - u;
        c.fillStyle = pt.color;
        c.beginPath();
        c.arc(px, py, 3.2 * (1 - 0.4 * u), 0, Math.PI * 2);
        c.fill();
        c.restore();
      }

      if (now - press < 620 && flash && (!canvas.previousElementSibling?.classList.contains('show3d') || flash===tr('GIỮ') || flash===tr('ẤN NHẦM MÀU!'))) {
        c.globalAlpha = Math.min(1, (620 - now + press) / 180);
        text(flash, mid, n===6?h*.265:h*.69, h*(n===6 ? .057 : .086), color, w*.52, 10);
        c.globalAlpha = 1;
      }

      if(n===6 && count){
        text(String(count),mid,h*.792,Math.min(h*.071,w*.087),tier.color||'#faf2ff',target*1.3,7);
      }
      c.save();
      c.translate(0,h*.005);
      const header=Math.min(h*.56,w*.72);
      // Find active vocal syllable (stays smoothly visible across short mid-phrase BGM drum fills!)
      let vocIdx = -1;
      for (let k = vocalNotes.length - 1; k >= 0; k--) {
        if (vocalNotes[k].time <= t) {
          vocIdx = k;
          break;
        }
      }
      const curVoc = vocIdx >= 0 ? vocalNotes[vocIdx] : null;
      const nextVoc = vocalNotes[vocIdx + 1] || null;
      const curAny = notes[active];

      if (curVoc && t - curVoc.time < 2.35) {
        const age = t - curVoc.time;
        const pulse = Math.exp(-age * 10);
        const col = duet ? tone(curVoc) : '#00f0ff';
        const Y = header * 0.13;
        const before = vocalNotes
          .slice(Math.max(0, vocIdx - 4), vocIdx)
          .filter((b) => b.row === curVoc.row)
          .map((b) => b.word)
          .join(' ');
        const after = vocalNotes
          .slice(vocIdx + 1, vocIdx + 5)
          .filter((b) => b.row === curVoc.row)
          .map((b) => b.word)
          .join(' ');
        c.save();
        const phrase = ((curVoc.row % 3) + 3) % 3;
        const accent = phrase === 1 ? '#ff56af' : phrase === 2 ? '#ffd166' : col;
        const ink = duet ? col : accent;
        c.globalAlpha = 0.08 + 0.06 * pulse;
        text(curVoc.word.toLocaleUpperCase('vi'), mid, Y, header * 0.25, ink, w * 0.85);
        c.globalAlpha = 1;
        const reach = w * (0.12 + 0.11 * (1 - pulse));
        line(mid - reach, Y + header * 0.096, mid + reach, Y + header * 0.096, ink, 2);
        c.translate(mid + (phrase === 1 ? -1 : 1) * w * 0.022 * pulse, Y);
        c.rotate((curVoc.row % 2 ? 1 : -1) * pulse * 0.055);
        const max = curVoc.word.includes(' ') ? w * 0.86 : w * 0.46;
        const word = curVoc.word.toLocaleUpperCase('vi');
        text(word, 0, 0, h * (0.132 + pulse * 0.028), ink, max, 16);
        const edge = Math.min(max, c.measureText(word).width) / 2 + 12;
        c.textAlign = 'right';
        text(before, -edge, 0, header * 0.048, '#a9b7db', Math.max(1, mid - edge - 4), 0, '700 ');
        c.textAlign = 'left';
        text(after, edge, 0, header * 0.048, '#f4f7ff', Math.max(1, mid - edge - 4), 0, '700 ');
        c.restore();
      } else if (curAny?.isBgm && curAny.tag && t - curAny.time < 2.2) {
        const age = t - curAny.time;
        const pulse = Math.exp(-age * 8);
        text(`♪ ${curAny.tag.toUpperCase()}`, mid, header * 0.105, h * (0.078 + 0.014 * pulse), '#ffd166', w * 0.86, 12);
        const upcomingLine = nextVoc
          ? vocalNotes
              .slice(vocIdx + 1, vocIdx + 6)
              .filter((b) => b.row === nextVoc.row)
              .map((b) => b.word)
              .join(' ')
          : '';
        text(
          upcomingLine ? `${tr("Sắp hát · \"")}${upcomingLine}…"` : tr('Nhạc dạo'),
          mid,
          header * 0.19,
          header * 0.038,
          '#b4cde6',
          w * 0.9,
          0,
          '700 '
        );
      } else {
        const upcomingLine = nextVoc
          ? vocalNotes
              .slice(vocIdx + 1, vocIdx + 6)
              .filter((b) => b.row === nextVoc.row)
              .map((b) => b.word)
              .join(' ')
          : '';
        text(
          resolvedMaster ? 'BEAT UP  /  '+keyMode+'K' : nextVoc ? 'BEAT UP  /  VOCAL' : 'BEAT UP  /  '+keyMode+'K',
          mid,
          header * 0.105,
          header * 0.078,
          resolvedMaster ? '#ffd166' : '#deeeff',
          w * 0.86
        );
        text(
          upcomingLine
            ? `${tr("Sắp hát · \"")}${upcomingLine}…"`
            : duet
              ? tr('Duet 2 màu · Chỉ bấm mũi tên màu đậm của bạn')
              : n===6?'Z   A   Q      /      E   D   C':'←    ↓    ↑    →',
          mid,
          header * 0.19,
          header * 0.038,
          '#90b9d7',
          w * 0.9,
          0,
          '700 '
        );
      }
      c.restore();
    }

    return { draw, input, release,remote, notes,hasSpace, complete: () => update(Infinity) };
  }

  J.BeatUp = { create, parse, editor, demo, extractMusicalMidiOnsets };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = J.BeatUp;
  }
})(typeof window !== 'undefined' ? window : globalThis);

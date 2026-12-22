/**
 * JamHero — Manual Master Beatmap Registry & Multi-Difficulty Layered Chart Engine (.jamhero.json)
 *
 * Layer Architecture (Zero Spam, 100% Musical & Syllable-Synced):
 *   1 = V_CORE     : Easy + Normal + Hard + Expert — Từ nhấn chính theo phách lời hát (0 BGM)
 *   2 = V_FULL     : Normal + Hard + Expert        — Trọn vẹn 100% từng chữ lời hát chính
 *   3 = BGM_SPARSE : Normal + Hard + Expert        — Nhịp dạo thưa dẫn nhịp ở đoạn Intro / Giang tấu dài
 *   4 = BGM_HOOK   : Hard + Expert                 — Câu đàn Guitar/Flute chủ đạo, bè phụ & trống báo chuyển đoạn
 *   5 = BGM_EXPERT : Expert                        — Chuông Synth mở màn, Bass/Kick đảo phách & Solo/Cao trào đầy đủ
 *
 * Each note tuple: [ms, word, row, layerCode, lane4K, lane8K, bgmTag]
 */
(function (root) {
  const JH = (root.JamHero = root.JamHero || {});

  const DIFF_LAYERS = {
    Easy: [1],
    Normal: [1, 2, 3],
    Hard: [1, 2, 3, 4],
    Expert: [1, 2, 3, 4, 5],
  };

  const PRESETS = [
  ];

  function normalizeViTitle(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function findPresetById(id) {
    if (!id) return null;
    return PRESETS.find((p) => p.id === id) || null;
  }

  function findPresetForTrack(title, durationSec = 0) {
    const norm = normalizeViTitle(title);
    if (!norm) return null;
    for (const preset of PRESETS) {
      const kwMatch = (preset.matchKeywords || []).some((kw) => norm.includes(normalizeViTitle(kw)));
      if (!kwMatch) continue;
      if (durationSec > 0 && preset.durationSec > 0 && Math.abs(durationSec - preset.durationSec) > 20) {
        continue;
      }
      return preset;
    }
    return null;
  }

  function compileForDifficulty(masterBeatmap, difficulty = 'Normal', shiftMs = 0) {
    if (!masterBeatmap || !Array.isArray(masterBeatmap.notes)) return [];
    const allowed = new Set(DIFF_LAYERS[difficulty] || DIFF_LAYERS.Normal);
    const out = [];
    for (const item of masterBeatmap.notes) {
      const layer = Number(item[3]) || 2;
      if (!allowed.has(layer)) continue;
      const ms = Math.round(Number(item[0]) + shiftMs);
      if (ms < 0 || (ms < 250 && item[6]!=='voice'&&item[6]!=='voiceSpace')) continue;
      out.push([
        ms,
        item[1] || '',
        item[2] !== undefined ? Number(item[2]) : -1,
        layer,
        Number.isInteger(item[4]) ? item[4] : -1,
        Number.isInteger(item[5]) ? item[5] : -1,
        item[6] || '',Math.max(0,Number(item[7])||0),
      ]);
    }
    return out;
  }

  function summarizeMasterBeatmap(masterBeatmap, difficulty = 'Normal') {
    if (!masterBeatmap || !Array.isArray(masterBeatmap.notes)) return null;
    const byDiff = {};
    for (const d of ['Easy', 'Normal', 'Hard', 'Expert']) {
      const list = compileForDifficulty(masterBeatmap, d);
      let vocal = 0;
      let bgm = 0;
      for (const n of list) {
        if ((n[1]||n[6]==='voice'||n[6]==='voiceSpace') && (n[3] === 1 || n[3] === 2)) vocal++;
        else bgm++;
      }
      byDiff[d] = { total: list.length, vocal, bgm };
    }
    return {
      id: masterBeatmap.id || 'custom-master',
      title: masterBeatmap.title || '',
      artist: masterBeatmap.artist || '',
      bpm: masterBeatmap.bpm || 120,
      current: byDiff[difficulty] || byDiff.Normal,
      byDiff,
    };
  }

  function formatStamp(ms, bracket = false) {
    const clamped = Math.max(0, Math.round(ms));
    const m = Math.floor(clamped / 60000).toString().padStart(2, '0');
    const s = ((clamped % 60000) / 1000).toFixed(bracket ? 2 : 3).padStart(bracket ? 5 : 6, '0');
    return bracket ? `[${m}:${s}]` : `<${m}:${s}>`;
  }

  function toEnhancedLrc(masterBeatmap) {
    if (!masterBeatmap || !Array.isArray(masterBeatmap.notes)) return '';
    const vocals = masterBeatmap.notes.filter((n) => Boolean(n[1]));
    const lines = [];
    if (masterBeatmap.title) lines.push(`[ti:${masterBeatmap.title}]`);
    if (masterBeatmap.artist) lines.push(`[ar:${masterBeatmap.artist}]`);
    let curRow = null;
    let buf = [];
    const flush = () => {
      if (!buf.length) return;
      const head = formatStamp(buf[0][0], true);
      const body = buf.map((it) => `${formatStamp(it[0], false)}${it[1]}`).join(' ');
      lines.push(head + body);
      buf = [];
    };
    for (const v of vocals) {
      if (curRow !== null && v[2] !== curRow) flush();
      curRow = v[2];
      buf.push(v);
    }
    flush();
    return lines.join('\n');
  }

  function parseJamHeroJson(rawText) {
    if (!rawText) return null;
    const trimmed = String(rawText).trim();
    if (!trimmed.startsWith('{')) return null;
    try {
      const obj = JSON.parse(trimmed);
      if (!obj || !Array.isArray(obj.notes) || obj.notes.length === 0) return null;
      const notes = obj.notes
        .map((n) => {
          if (Array.isArray(n)) {
            return [
              Math.round(Number(n[0]) || 0),
              String(n[1] || '').slice(0, 120),
              Number.isFinite(Number(n[2])) ? Number(n[2]) : -1,
              Number(n[3]) || 2,
              Number.isInteger(n[4]) ? n[4] : -1,
              Number.isInteger(n[5]) ? n[5] : -1,
              String(n[6] || '').slice(0, 60),Number(n[7])||0,
            ];
          }
          if (n && typeof n === 'object') {
            const ms = n.ms !== undefined ? Number(n.ms) : Number(n.t || 0) * 1000;
            return [
              Math.round(ms),
              String(n.w || n.word || '').slice(0, 120),
              Number.isFinite(Number(n.row)) ? Number(n.row) : -1,
              Number(n.layer) || 2,
              Number.isInteger(n.l4) ? n.l4 : -1,
              Number.isInteger(n.l8) ? n.l8 : -1,
              String(n.tag || '').slice(0, 60),Number(n.holdMs)||0,
            ];
          }
          return null;
        })
        .filter((n) => n && Number.isFinite(n[0]) && n[0] >= 0)
        .sort((a, b) => a[0] - b[0]);

      if (!notes.length) return null;
      return {
        format: 'jamhero-beatmap-v2',
        id: String(obj.id || 'custom-jamhero-beatmap'),
        title: String(obj.title || ''),
        artist: String(obj.artist || ''),
        bpm: Number(obj.bpm) || 120,
        firstDownbeatSec: Number(obj.firstDownbeatSec) || 0,
        beatOffsetSec: Number(obj.beatOffsetSec) || 0,
        durationSec: Number(obj.durationSec) || 0,
        beatGrid: Array.isArray(obj.beatGrid) ? obj.beatGrid.map(Number).filter(Number.isFinite) : [],
        notes,
      };
    } catch (_) {
      return null;
    }
  }

  JH.Beatmaps = {
    PRESETS,
    DIFF_LAYERS,
    normalizeViTitle,
    findPresetById,
    findPresetForTrack,
    compileForDifficulty,
    summarizeMasterBeatmap,
    toEnhancedLrc,
    parseJamHeroJson,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = JH.Beatmaps;
  }
})(typeof window !== 'undefined' ? window : globalThis);

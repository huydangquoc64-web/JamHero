(function (root) {
  const tr = globalThis.JamHeroI18n?.text || (s => s);
  const JH = (root.JamHero = root.JamHero || {});

  const STORAGE_KEY = 'jamhero_profile_v1';

  const RANK_TIERS = [
    { id: 'bronze', name: 'Đồng', minRp: 0, nextRp: 400, hue: 170 },
    { id: 'silver', name: 'Bạc', minRp: 400, nextRp: 800, hue: 215 },
    { id: 'gold', name: 'Vàng', minRp: 800, nextRp: 1200, hue: 205 },
    { id: 'platinum', name: 'Bạch Kim', minRp: 1200, nextRp: 1600, hue: -34 },
    { id: 'diamond', name: 'Kim Cương', minRp: 1600, nextRp: 2000, hue: 0 },
    { id: 'master', name: 'Cao Thủ', minRp: 2000, nextRp: 2500, hue: 118 },
  ];

  const GRADE_THRESHOLDS = [
    { grade: 'SSS', minAcc: 99, color: '#ffd166' },
    { grade: 'SS', minAcc: 97, color: '#76faff' },
    { grade: 'S', minAcc: 94, color: '#b794ff' },
    { grade: 'A', minAcc: 90, color: '#73ffa8' },
    { grade: 'B', minAcc: 80, color: '#65adff' },
    { grade: 'C', minAcc: 70, color: '#ff955c' },
    { grade: 'D', minAcc: 0, color: '#cc909a' },
  ];

  function randomChunk(len) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < len; i++) {
      s += chars[Math.floor(Math.random() * chars.length)];
    }
    return s;
  }

  function generateDeviceId() {
    return `JAM-${randomChunk(3)}-${randomChunk(3)}`;
  }

  function getDefaultProfile() {
    return {
      deviceId: generateDeviceId(),
      rp: 1000,
      wins: 0,
      losses: 0,
      songsPlayed: 0,
      bestMaxPerfect: 0,
      records: {}, // { [songId]: { score, grade, accuracy, maxPerfect } }
      settings: {
        audioOffset: 0,   // ms (-200..+200)
        keysVolume: 35,   // 0..100 (gentle tactile key click; 0 = off)
        volBacking: 72,   // 0..100
        volMine: 92,      // 0..100
        volPartner: 68,   // 0..100
        noteSpeed: 1.5,   // 1.0..3.0
        keys4: ['D', 'F', 'J', 'K'],
        keys5: ['D', 'F', 'G', 'J', 'K'],
      },
    };
  }

  function safeStorage() {
    try {
      if (typeof localStorage !== 'undefined') return localStorage;
    } catch (_) {}
    return null;
  }

  function loadProfile() {
    const def = getDefaultProfile();
    const store = safeStorage();
    if (!store) return def;
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) {
        saveProfile(def);
        return def;
      }
      const parsed = JSON.parse(raw);
      return {
        ...def,
        ...parsed,
        deviceId: /^JAM-[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(parsed.deviceId || '')
          ? parsed.deviceId
          : def.deviceId,
        records: parsed.records && typeof parsed.records === 'object' ? parsed.records : {},
        settings: {
          ...def.settings,
          ...(parsed.settings || {}),
          keys4: Array.isArray(parsed.settings?.keys4) && parsed.settings.keys4.length === 4
            ? parsed.settings.keys4
            : def.settings.keys4,
          keys5: Array.isArray(parsed.settings?.keys5) && parsed.settings.keys5.length === 5
            ? parsed.settings.keys5
            : def.settings.keys5,
        },
      };
    } catch (_) {
      return def;
    }
  }

  function saveProfile(profile) {
    const store = safeStorage();
    if (!store) return;
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch (_) {}
  }

  function getRankInfo(rp) {
    const val = Math.max(0, Math.round(Number(rp) || 0));
    let tier = RANK_TIERS[0];
    for (const t of RANK_TIERS) {
      if (val >= t.minRp) tier = t;
    }
    const span = Math.max(1, tier.nextRp - tier.minRp);
    const pct = tier.id === 'master'
      ? 100
      : Math.max(0, Math.min(100, ((val - tier.minRp) / span) * 100));
    return {
      ...tier,
      name: tr(tier.name),
      rp: val,
      progressPct: pct,
    };
  }

  function getGradeInfo(accuracy) {
    const acc = Number(accuracy) || 0;
    for (const g of GRADE_THRESHOLDS) {
      if (acc >= g.minAcc) return g;
    }
    return GRADE_THRESHOLDS[GRADE_THRESHOLDS.length - 1];
  }

  /**
   * Computes Rank Point (RP) delta for Rank / Verified VS matches.
   * Built-in songs only; custom .mid and Quick Jam never alter RP.
   */
  function computeRpDelta({ mode, isBuiltIn, accuracy, won, maxPerfect, opponentCount }) {
    if (!isBuiltIn) return 0;
    // mode: 0 Solo, 1 Duet, 2 VS, 3 Rank
    if (mode === 3) {
      let base = won ? 26 : -14;
      if (accuracy >= 99) base += 10;
      else if (accuracy >= 96) base += 6;
      else if (accuracy >= 92) base += 3;
      else if (accuracy < 75) base -= 6;
      if (maxPerfect >= 25) base += 4;
      return base;
    }
    if (mode === 2 && opponentCount > 0) {
      return won ? 12 : -6;
    }
    return 0;
  }

  function recordSongResult(profile, { songId, isBuiltIn, mode, score, accuracy, maxPerfect, won, opponentCount }) {
    const gradeInfo = getGradeInfo(accuracy);
    profile.songsPlayed = (profile.songsPlayed || 0) + 1;
    profile.bestMaxPerfect = Math.max(profile.bestMaxPerfect || 0, maxPerfect || 0);

    if (songId) {
      const prev = profile.records[songId];
      if (!prev || score > prev.score) {
        profile.records[songId] = {
          score: Math.round(score),
          grade: gradeInfo.grade,
          accuracy: Number(accuracy.toFixed(1)),
          maxPerfect: maxPerfect || 0,
        };
      }
    }

    const rpDelta = computeRpDelta({ mode, isBuiltIn, accuracy, won, maxPerfect, opponentCount });
    if (rpDelta !== 0) {
      profile.rp = Math.max(0, (profile.rp || 0) + rpDelta);
      if (mode >= 2) {
        if (won) profile.wins = (profile.wins || 0) + 1;
        else profile.losses = (profile.losses || 0) + 1;
      }
    }

    saveProfile(profile);
    return { gradeInfo, rpDelta, rankInfo: getRankInfo(profile.rp) };
  }

  /**
   * Manual Device Transfer Code (Free4Talk Before-You-Start Section 2 compliant).
   * Encodes compact deviceId + RP + best records for offline transfer between devices.
   */
  function exportTransferCode(profile) {
    const compact = {
      d: profile.deviceId,
      r: profile.rp,
      w: profile.wins || 0,
      l: profile.losses || 0,
      p: profile.bestMaxPerfect || 0,
      b: profile.records || {},
    };
    const json = JSON.stringify(compact);
    const b64 = typeof btoa !== 'undefined'
      ? btoa(unescape(encodeURIComponent(json)))
      : Buffer.from(json, 'utf8').toString('base64');
    return `JH1:${b64}`;
  }

  function importTransferCode(profile, codeStr) {
    const raw = String(codeStr || '').trim();
    if (/^JAM-[A-Z0-9]{3}-[A-Z0-9]{3}$/i.test(raw)) {
      profile.deviceId = raw.toUpperCase();
      saveProfile(profile);
      return { ok: true, message: `${tr("Đã đặt Mã thiết bị:")} ${profile.deviceId}` };
    }
    if (!raw.startsWith('JH1:')) {
      return { ok: false, message: tr('Định dạng không hợp lệ (nhập mã JAM-XXX-XXX hoặc chuỗi chuyển thiết bị JH1:...)') };
    }
    try {
      const b64 = raw.slice(4);
      const json = typeof atob !== 'undefined'
        ? decodeURIComponent(escape(atob(b64)))
        : Buffer.from(b64, 'base64').toString('utf8');
      const data = JSON.parse(json);
      if (!data || !/^JAM-[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(data.d || '')) {
        return { ok: false, message: tr('Mã chuyển thiết bị bị hỏng hoặc sai định dạng.') };
      }
      profile.deviceId = data.d;
      profile.rp = Math.max(0, Math.min(5000, Number(data.r) || 0));
      profile.wins = Math.max(0, Number(data.w) || 0);
      profile.losses = Math.max(0, Number(data.l) || 0);
      profile.bestMaxPerfect = Math.max(0, Number(data.p) || 0);
      if (data.b && typeof data.b === 'object') {
        profile.records = { ...profile.records, ...data.b };
      }
      saveProfile(profile);
      return { ok: true, message: `${tr("Đã khôi phục hồ sơ")} ${profile.deviceId} (${profile.rp} RP)` };
    } catch (_) {
      return { ok: false, message: tr('Không thể giải mã chuỗi chuyển thiết bị.') };
    }
  }

  JH.Storage = {
    RANK_TIERS,
    GRADE_THRESHOLDS,
    loadProfile,
    saveProfile,
    getRankInfo,
    getGradeInfo,
    computeRpDelta,
    recordSongResult,
    exportTransferCode,
    importTransferCode,
    generateDeviceId,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = JH.Storage;
  }
})(typeof window !== 'undefined' ? window : globalThis);

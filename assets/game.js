/**
 * JamHero — Audition Beat Rush & Beat Up Unified Session Engine
 *
 * Key Upgrades:
 * - Hardware-Compensated Speaker Output Clock (`audio.getOutputTime()`): removes OS/WebAudio output buffer lag
 *   so visual Beat Ball, falling arrows, and keypress judgements match actual sound waves (<2ms).
 * - Dynamic `beatGrid`-Locked Bars for MP3s: uses tracked beats from `bpm.js` (`beatGrid[]`) so every bar's
 *   Beat 1..4 and Beat 4 `SPACE` stay 100% locked even across tempo fluctuations or bridge resets!
 * - Playable, Fun Audition Pacing:
 *   - Choreography progression counts scheduled turns regardless of judgement.
 *   - Level 1–5: 4 beats continuous; Level 6+: 4 beats play + 4 beats REST.
 *   - No arrow display/input in rest bars. Mistypes restart the sequence.
 * - Sample-accurate Beat Guide scheduling + Live Auto-Sync Offset Tracker (`getSuggestedOffsetDeltaMs`).
 */
(function (root) {
  const tr = globalThis.JamHeroI18n?.text || (s => s);
  const JH = (root.JamHero = root.JamHero || {});

  const WINDOWS = {
    PERFECT: 0.072, // ±72 ms (fair, crisp browser-friendly Perfect window)
    GREAT:   0.125, // ±125 ms
    COOL:    0.175, // ±175 ms
    BAD:     0.235, // ±235 ms
  };

  const JUDGE_META = {
    PERFECT: { idx: 0, color: '#FFD166', accWeight: 1.00, basePts: 1200 },
    GREAT:   { idx: 1, color: '#67ff9a', accWeight: 0.80, basePts: 800 },
    COOL:    { idx: 2, color: '#49a5ff', accWeight: 0.50, basePts: 500 },
    BAD:     { idx: 3, color: '#ff923c', accWeight: 0.20, basePts: 200 },
    MISS:    { idx: 4, color: '#ff6b7a', accWeight: 0.00, basePts: 0 },
  };

  const SCORING_MODES = [
    { id: 'audition', name: 'Audition Classic', get desc() { return tr('Perfect ×1 được 150%, ×2 được 200%. Mỗi nấc thêm 50% điểm gốc của cấp.'); } },
    { id: 'combo', name: 'Combo Attack', get desc() { return tr('Nhân điểm theo mạch Combo (tối đa ×8)'); } },
    { id: 'accuracy', name: 'Accuracy 1M', get desc() { return tr('Chuẩn thi đấu tối đa 1,000,000 điểm'); } },
  ];

  // Arrow definitions (angle in radians, 0 = Right)
  const ARROWS = {
    L:  { id: 'L',  glyph: '←', angle: Math.PI,          numpad: '4', laptop: 'A' },
    D:  { id: 'D',  glyph: '↓', angle: Math.PI / 2,      numpad: '2', laptop: 'X' },
    U:  { id: 'U',  glyph: '↑', angle: -Math.PI / 2,     numpad: '8', laptop: 'W' },
    R:  { id: 'R',  glyph: '→', angle: 0,                numpad: '6', laptop: 'D' },
    UL: { id: 'UL', glyph: '↖', angle: -3 * Math.PI / 4, numpad: '7', laptop: 'Q' },
    UR: { id: 'UR', glyph: '↗', angle: -Math.PI / 4,     numpad: '9', laptop: 'E' },
    DL: { id: 'DL', glyph: '↙', angle: 3 * Math.PI / 4,  numpad: '1', laptop: 'Z' },
    DR: { id: 'DR', glyph: '↘', angle: Math.PI / 4,      numpad: '3', laptop: 'C' },
  };

  const DIRS_4K = ['L', 'D', 'U', 'R'];
  const DIRS_8K = ['DL', 'D', 'DR', 'L', 'R', 'UL', 'U', 'UR'];

  function mapKeyboardEventToAction(e, keyMode = 8) {
    const code = e.code || '';
    const key = (e.key || '').toUpperCase();

    if (code === 'Space' || code === 'Numpad0' || code === 'ControlRight' || code === 'Enter') {
      return { type: 'SPACE' };
    }

    if (code === 'ArrowLeft' || code === 'Numpad4' || code === 'KeyA') return { type: 'ARROW', dir: 'L' };
    if (code === 'ArrowRight' || code === 'Numpad6' || code === 'KeyD') return { type: 'ARROW', dir: 'R' };
    if (keyMode===6 && ['ArrowUp','ArrowDown','Numpad8','Numpad2','KeyW','KeyS'].includes(code)) return null;
    if (code === 'ArrowUp' || code === 'Numpad8' || code === 'KeyW') return { type: 'ARROW', dir: 'U' };
    if (code === 'ArrowDown' || code === 'Numpad2' || code === 'KeyS' || (keyMode === 8 && code === 'KeyX')) {
      return { type: 'ARROW', dir: 'D' };
    }

    if (keyMode === 8 || keyMode===6) {
      if (code === 'Numpad7' || code === 'KeyQ' || key === '7') return { type: 'ARROW', dir: 'UL' };
      if (code === 'Numpad9' || code === 'KeyE' || key === '9') return { type: 'ARROW', dir: 'UR' };
      if (code === 'Numpad1' || code === 'KeyZ' || key === '1') return { type: 'ARROW', dir: 'DL' };
      if (code === 'Numpad3' || code === 'KeyC' || key === '3') return { type: 'ARROW', dir: 'DR' };
      if (key === '4') return { type: 'ARROW', dir: 'L' };
      if (key === '6') return { type: 'ARROW', dir: 'R' };
      if (keyMode===6)return null;
      if (key === '8') return { type: 'ARROW', dir: 'U' };
      if (key === '2') return { type: 'ARROW', dir: 'D' };
    }
    return null;
  }

  // Keep raw counts for scoring, records and the network protocol.
  function perfectLabel(hits,beatUp=false) {
    if (!hits) return '—';
    if (beatUp) return '×'+hits;
    return hits===1 ? 'Perfect' : '×'+(hits-1);
  }

  const AUDITION_PERFECT = 0.035;
  function classifyTimingDelta(absDeltaSec, perfectWindow = WINDOWS.PERFECT) {
    if (absDeltaSec <= perfectWindow + 1e-9) return 'PERFECT';
    if (absDeltaSec <= WINDOWS.GREAT) return 'GREAT';
    if (absDeltaSec <= WINDOWS.COOL) return 'COOL';
    if (absDeltaSec <= WINDOWS.BAD) return 'BAD';
    return null;
  }

  function computeAccuracy(counts) {
    const total = counts[0] + counts[1] + counts[2] + counts[3] + counts[4];
    if (!total) return 100;
    const weighted = counts[0] * 1.0 + counts[1] * 0.8 + counts[2] * 0.5 + counts[3] * 0.2;
    return (weighted / total) * 100;
  }

  function createRng(seed) {
    let s = (Number(seed) || 1337) >>> 0;
    return function next() {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  /**
   * Generate ergonomic, danceable arrow sequences so combinations feel rhythmic under the fingers
   * rather than chaotic random twitching.
   */
  function buildBarArrows({ rng, dirPool, arrowCount, isDuet, barIdx, difficulty }) {
    const arrows = [];
    const p1First = barIdx % 2 === 0;
    const chunkSize = arrowCount <= 2 ? 1 : Math.ceil(arrowCount / 2);
    const repeatChance = difficulty === 'Easy' ? 0.34 : difficulty === 'Normal' ? 0.24 : 0.14;
    let curIdx = Math.floor(rng() * dirPool.length);
    let stepSign = rng() < 0.5 ? 1 : -1;

    for (let i = 0; i < arrowCount; i++) {
      if (i > 0) {
        const r = rng();
        if (r < repeatChance) {
          // Comfortable double-tap (e.g. ← ←)
        } else if (r < 0.76) {
          // Smooth neighboring step along arrow ring
          if (rng() < 0.25) stepSign = -stepSign;
          curIdx = (curIdx + stepSign + dirPool.length) % dirPool.length;
        } else {
          curIdx = (curIdx + 1 + Math.floor(rng() * (dirPool.length - 1))) % dirPool.length;
        }
      }
      const dir = dirPool[curIdx];
      let owner = 'p1';
      if (isDuet) {
        const groupIdx = Math.floor(i / chunkSize);
        const isP1Turn = p1First ? groupIdx % 2 === 0 : groupIdx % 2 === 1;
        owner = isP1Turn ? 'p1' : 'p2';
      }
      arrows.push({
        idx: i,
        dir,
        owner,
        state: 'pending',
        hitAt: 0,
      });
    }
    return arrows;
  }

  /**
   * Generate authentic Audition Beat Rush bars:
   * - Uses tracked `beatGrid` (from `bpm.js` Ellis DP Beat Tracker + 4/4 Downbeat Detector) when available
   *   so MP3 bars stay 100% locked to real kicks/snares even if the song drifts or resets at a bridge!
   * - Level 1..5 -> 4 beats per turn (continuous, 0 rest) — Beat 4 = SPACE PERFECT ZONE!
   * - Level 6+   -> 4 beats play (Beat 4 = SPACE) + 4 beats REST (8 beats per cycle)!
   */
  function generateBeatRushBars({
    bpm = 120,
    duration = 90,
    beatOffsetSec = 0,
    beatGrid = null,
    cycleOffsetMs = 0,
    keyMode = 4,
    difficulty = 'Normal',
    isDuet = false,
    seed = 2026,
  }) {
    const rng = createRng(seed);
    const safeBpm = Math.max(55, Math.min(220, bpm || 120));
    const beatSec = 60 / safeBpm;
    const barSec = beatSec * 4;
    const dirPool = keyMode === 8 ? DIRS_8K : DIRS_4K;

    // A turn is one playable sequence. Rest measures do not advance it.
    // The opening plays once. Later rounds resume at level six.
    const turnsPerLevel = [1, 1, 1, 2, 4, 5, 5, 5, 5, 1];
    let levelIndex = 0, turn = 1;
    function nextTurn() {
      const level = Math.min(9,levelIndex + 1);
      const turns = turnsPerLevel[levelIndex];
      const result = {level, turn, turns, isFinish: levelIndex === 9};
      if (++turn > turns) {
        turn = 1;
        levelIndex = levelIndex === 9 ? 5 : levelIndex + 1;
      }
      return result;
    }

    // Apply the shift AFTER selecting the lead-in. Never wrap by the beat period.
    const shift = Math.max(-4000, Math.min(4000, Math.round(Number(cycleOffsetMs)||0)))/1000;
    const bars = [];
    const useGrid = Array.isArray(beatGrid) && beatGrid.length >= 8;

    if (useGrid) {
      let gIdx = 0;
      // Give player at least ~1.4s lead-in at start of track while preserving 4/4 downbeat alignment (step by 4)
      while (gIdx + 8 < beatGrid.length && beatGrid[gIdx] < 1.4) {
        gIdx += 4;
      }
      const delta = Math.max(shift,-beatGrid[gIdx]);
      if(delta) beatGrid=beatGrid.map(t=>Number((t+delta).toFixed(6)));
      let barIdx = 0;

      while (gIdx + 4 < beatGrid.length) {
        const b0 = beatGrid[gIdx];
        const b1 = beatGrid[gIdx + 1];
        const b2 = beatGrid[gIdx + 2];
        const b3 = beatGrid[gIdx + 3]; // TRUE Measure Beat 4 (Snare/Clap SPACE!)
        const b4 = beatGrid[gIdx + 4]; // Beat 1 of next measure
        if (b4 > duration - 0.25) break;

        const {level, turn, turns, isFinish} = nextTurn();
        const arrowCount = level;
        const hasRestAfter = level >= 6;
        let restEnd = b4;
        let restBeatTimes = null;
        if (hasRestAfter) {
          if (gIdx + 8 < beatGrid.length) {
            restEnd = beatGrid[gIdx + 8];
            restBeatTimes = [
              beatGrid[gIdx + 4],
              beatGrid[gIdx + 5],
              beatGrid[gIdx + 6],
              beatGrid[gIdx + 7],
              beatGrid[gIdx + 8],
            ];
          } else {
            const localBar = b4 - b0;
            restEnd = Math.min(duration - 0.05, b4 + localBar);
          }
        }

        bars.push({
          id: barIdx,
          level, turn, turns,
          isFinish,
          hasRestAfter,
          startTime: Number(b0.toFixed(3)),
          spaceTargetTime: Number(b3.toFixed(3)),
          playEndTime: Number(b4.toFixed(3)),
          endTime: Number(restEnd.toFixed(3)),
          beatTimes: [b0, b1, b2, b3, b4],
          restBeatTimes,
          arrows: buildBarArrows({ rng, dirPool, arrowCount, isDuet, barIdx, difficulty }),
          cursor: 0,
          resolved: false,
          spaceJudge: null,
          peerSpaceDone: false,
          peerCursor: 0,
        });

        gIdx += hasRestAfter ? 8 : 4;
        barIdx++;
      }

      if (bars.length > 0 || (shift>0 && beatGrid[gIdx+4]-delta <= duration-.25)) {
        return { bars, beatSec, barSec };
      }
    }

    // Exact constant-BPM generator (Built-in songs, MIDI, Quick Jam, or manual BPM override)
    let barStart = beatOffsetSec >= 1.4 ? beatOffsetSec : beatOffsetSec + barSec;
    barStart = Math.max(0,barStart + shift);
    let barIdx = 0;

    while (barStart + barSec <= duration - 0.35) {
      const {level, turn, turns, isFinish} = nextTurn();
      const arrowCount = level;
      const hasRestAfter = level >= 6;
      const playEndTime = barStart + barSec;
      const restEndTime = hasRestAfter ? playEndTime + barSec : playEndTime;

      bars.push({
        id: barIdx,
        level, turn, turns,
        isFinish,
        hasRestAfter,
        startTime: Number(barStart.toFixed(3)),
        spaceTargetTime: Number((barStart + 3 * beatSec).toFixed(3)),
        playEndTime: Number(playEndTime.toFixed(3)),
        endTime: Number(restEndTime.toFixed(3)),
        beatTimes: [
          barStart,
          barStart + beatSec,
          barStart + 2 * beatSec,
          barStart + 3 * beatSec,
          playEndTime,
        ],
        restBeatTimes: hasRestAfter
          ? [
              playEndTime,
              playEndTime + beatSec,
              playEndTime + 2 * beatSec,
              playEndTime + 3 * beatSec,
              restEndTime,
            ]
          : null,
        arrows: buildBarArrows({ rng, dirPool, arrowCount, isDuet, barIdx, difficulty }),
        cursor: 0,
        resolved: false,
        spaceJudge: null,
        peerSpaceDone: false,
        peerCursor: 0,
      });

      barStart = restEndTime;
      barIdx++;
    }

    return { bars, beatSec, barSec };
  }

  // Raw streak includes the first Perfect. Only subsequent hits earn a half-step.
  // Single precision followed by truncation matches the observed 3509 / 5265
  // at level 6 and 7214 / 14429 at level 8, including the one-point edges.
  function classicPerfectPoints(level, streak) {
    const multiplier = 1 + Math.max(0,streak-1) / 2;
    if (level < 6) {
      const base = Math.round(JUDGE_META.PERFECT.basePts * (1 + level * .18));
      return Math.round(base * multiplier);
    }
    const base = [2700,3200,3700,4200][Math.min(level,9)-6];
    return Math.trunc(Math.fround(base * multiplier * Math.fround(1.3)));
  }

  const beatTiers = [
    { multiplier:1, color:null },
    { multiplier:1.3, color:'#ff8a24' },
    { multiplier:1.6, color:'#269aff' },
  ];
  function beatTier(combo) {
    return beatTiers[combo >= 400 ? 2 : combo >= 100 ? 1 : 0];
  }
  // Sum of multipliers on a full-combo chart. Accuracy still caps at 1M.
  function maxBeatWeight(n) {
    return n + Math.max(0,n-99)*.3 + Math.max(0,n-399)*.3;
  }

  function applyJudgementToStats(stats, judge, {
    scoringMode = 'audition',
    level = 1,
    isFinish = false,
    totalBars = 20,
    beatUp = false,
  } = {}) {
    const meta = JUDGE_META[judge] || JUDGE_META.MISS;
    stats.counts[meta.idx]++;

    if (judge === 'PERFECT') {
      stats.combo++;
      stats.perfect++;
      stats.maxCombo = Math.max(stats.maxCombo, stats.combo);
      stats.maxPerfect = Math.max(stats.maxPerfect, stats.perfect);
    } else if (judge === 'GREAT' || judge === 'COOL') {
      stats.combo++;
      stats.perfect = 0;
      stats.maxCombo = Math.max(stats.maxCombo, stats.combo);
    } else {
      stats.combo = 0;
      stats.perfect = 0;
    }

    let deltaPts = 0;
    if (beatUp) {
      const weight = meta.accWeight * beatTier(stats.combo).multiplier;
      if (scoringMode === 'accuracy') {
        stats.beatWeight = (stats.beatWeight || 0) + weight;
        deltaPts = Math.round(1e6 * stats.beatWeight / maxBeatWeight(Math.max(1,totalBars))) - stats.score;
      } else {
        const boost = scoringMode === 'combo' ? 1 + Math.min(4,Math.floor(stats.combo / 20)) * .1 : 1;
        deltaPts = Math.round(500 * weight * boost);
      }
    } else if (judge !== 'MISS') {
      if (scoringMode === 'accuracy') {
        const perBarMax = 1000000 / Math.max(1, totalBars);
        deltaPts = Math.round(perBarMax * meta.accWeight);
      } else if (scoringMode === 'combo') {
        const mult = stats.combo >= 50 ? 8 : stats.combo >= 30 ? 6 : stats.combo >= 15 ? 4 : stats.combo >= 5 ? 2 : 1;
        deltaPts = Math.round(meta.basePts * mult);
      } else {
        const base = meta.basePts * (1 + level * .18);
        const points = judge !== 'PERFECT' ? base
          : classicPerfectPoints(level,stats.perfect);
        deltaPts = Math.round(points * (isFinish ? 2 : 1));
      }
    }

    stats.score += deltaPts;
    stats.accuracy = computeAccuracy(stats.counts);
    return { deltaPts, stats };
  }

  function interpolatePiecewiseBeats(t, bt) {
    if (!bt || bt.length < 5) return null;
    if (t <= bt[0]) return 0;
    if (t >= bt[4]) return 1;
    for (let k = 0; k < 4; k++) {
      if (t <= bt[k + 1]) {
        const span = Math.max(0.001, bt[k + 1] - bt[k]);
        return (k + (t - bt[k]) / span) * 0.25;
      }
    }
    return 1;
  }

  function auditionSchedule(song, cycleOffsetMs=0, opts={}) {
    const tracked=(song.isMp3||song.audioBuffer||song.objectUrl) && !song.manualBpmOverride;
    return generateBeatRushBars({
      bpm:song.bpm||120, duration:Math.max(15,song.duration||90),
      beatOffsetSec:Number(song.beatOffsetSec)||0, beatGrid:tracked?song.beatGrid:null,
      cycleOffsetMs,...opts
    });
  }

  const challenges = {
    get combo() { return tr('Combo liên tục · 20% số nốt'); },
    get streak() { return tr('Chuỗi Perfect · tối đa 3'); },
    get perfect() { return tr('Perfect · 30% số lượt'); },
    get clean() { return tr('Hết bài không Miss'); },
  };
  function challengeProgress(id,stats,total,ended=false) {
    if (!challenges[id]) return null;
    const [perfect,,,,miss]=stats.counts;
    const [label,value,target]={
      combo:['Combo',stats.maxCombo,Math.ceil(total*.2)],
      streak:[tr('Chuỗi Perfect'),stats.maxPerfect,Math.min(3,total)],
      perfect:['Perfect',perfect,Math.ceil(total*.3)],
      clean:[tr('Không Miss'),stats.counts.reduce((a,b)=>a+b,0),total],
    }[id];
    const passed=total>0 && value>=target && (id!=='clean'||(ended&&!miss));
    const text=!total?tr('Không có nốt'):id==='clean'&&miss?miss+' Miss':Math.min(value,target)+' / '+target;
    return {label,text,passed};
  }

  function createBeatRushSession({
    challengeId = "",beatUp = false,spaceEvery=-1,allowHolds=true,
    cues = [],
    masterBeatmap = null,
    chartDelayMs = 0,
    song,
    backingNotes,
    mode,
    keyMode = 4,
    scoringMode = 'audition',
    difficulty = 'Normal',
    mySlot = 'p1',
    myColorPink = false,
    myInstrument = 'Piano',
    audioOffsetMs = 0,
    cycleOffsetMs = 0,
    beatGuideEnabled = false,
    seed = 2026,
    audio,
    hasHumanPeer = false,
    onSendUdp,
    onBotJudge,
    onFinish,
    onAutoSyncHint,
    getHudEl,
  }) {
    const isDuet = mode === 1;
    const isVs = mode >= 2;
    const bpm = song.bpm || 120;
    const beatOffsetSec = Number(song.beatOffsetSec) || 0;
    const duration = Math.max(beatUp ? 0.1 : 15, song.duration || 90);
    const isMp3 = Boolean(song.isMp3 || song.audioBuffer || song.objectUrl);
    const useHtmlAudioClock = isMp3 && !song.audioBuffer && Boolean(song.objectUrl);

    const { bars, beatSec, barSec } = auditionSchedule(song,beatUp?0:cycleOffsetMs,{
      keyMode,
      difficulty,
      isDuet,
      seed,
    });

    // Reuse the scheduled beats, including the host's offset and irregular MP3 grids.
    // Each Space cue has a fixed dance beat even when its network message arrives late.
    const danceGrid = [], spaceBeats = [];
    if (!beatUp) {
      for (const turn of bars) {
        spaceBeats.push(danceGrid.length + 3);
        danceGrid.push(...turn.beatTimes.slice(0,4));
        if (turn.restBeatTimes) danceGrid.push(...turn.restBeatTimes.slice(0,4));
      }
      const last = bars.at(-1);
      if (last) danceGrid.push((last.restBeatTimes || last.beatTimes)[4]);
    }

    const stats = {
      counts: [0, 0, 0, 0, 0],
      score: 0,
      combo: 0,
      maxCombo: 0,
      perfect: 0,
      maxPerfect: 0,
      accuracy: 100,
    };

    const peerStats = {
      counts: [0, 0, 0, 0, 0],
      maxCombo: 0,
      score: 0,
      combo: 0,
      perfect: 0,
      maxPerfect: 0,
      accuracy: 100,
      hits: 0,
      misses: 0,
    };

    // Schedule audio start on raw Web Audio render clock (`getCurrentTime`),
    // while measuring visual/input sync on hardware speaker output clock (`getOutputTime`)!
    audio.ensureContext();
    const startAudioTime = audio.getCurrentTime() + (beatUp ? 1.55 : 0.12);
    if (isMp3) {
      audio.startMp3Track(song, startAudioTime);
    }

    const sortedBacking = (backingNotes || []).slice().sort((a, b) => a.t - b.t);
    let nextBackingIdx = 0;

    // Build unified Beat Guide timestamp schedule so clicks are scheduled sample-accurately ahead!
    const audGuideTimes = [];
    for (const b of bars) {
      if (b.beatTimes) {
        for (let k = 0; k < 4; k++) audGuideTimes.push({ t: b.beatTimes[k], accent: k === 3 });
      }
      if (b.restBeatTimes) {
        for (let k = 0; k < 4; k++) audGuideTimes.push({ t: b.restBeatTimes[k], accent: false });
      }
    }
    let nextAudGuideIdx = 0;

    let finished = false;
    let progress = 0;
    let activeBarIdx = 0;
    let harmonyCombo = 0;
    let duetTotal = 0;
    let duetHits = 0;
    let beatGuideOn = Boolean(beatGuideEnabled);
    let lastGuideBeatNum = -1;

    let judgeLabel = '';
    let judgeSub = '';
    let judgeColor = '#FFD166';
    let judgeFlashAt = 0;
    let lastPointsPopup = '';
    let screenShake = 0;
    let wrongFlashAt = 0;
    let lastWrongPenaltyAt = 0;

    let shockwaves = [];
    let particles = [];
    let lastUdpAt = 0;

    // Live Auto-Sync drift estimator (tracks player's early/late tendency across hits)
    const recentDeltasMs = [];
    let suggestedOffsetStepMs = 0;

    const myColorHex = isDuet && myColorPink ? '#ff2e93' : '#00f0ff';
    const peerColorHex = myColorHex === '#00f0ff' ? '#ff2e93' : '#00f0ff';
    let aiNextArrowAt = 0;

    // A streak earned in turn N affects the opponent from N+1. Reaching three Perfect hits (×2)
    // triggers once per chain. A Perfect clears the outstanding challenge.
    const battle=isVs&&!beatUp;
    const me={attack:-1,cleared:-1,mood:'calm',last:-1};
    const rival={attack:-1,cleared:-1,mood:'calm',last:-1};
    const locked=(side,other,id)=>battle&&other.attack>side.cleared&&other.attack<id;
    const delLevel=6;
    let delEnabled=false;
    const opposite={L:'R',R:'L',U:'D',D:'U',UL:'DR',DR:'UL',UR:'DL',DL:'UR'};
    function prepareRed(bar,on){
      if(bar.resolved||bar.started||bar.cursor>0)return;
      bar.del=on&&!bar.isFinish&&bar.level>=delLevel;
      const count=bar.isFinish?1:bar.del?3:0;
      for(const a of bar.arrows){
        a.red=a.redRank<count;
        a.required=a.red?opposite[a.dir]:a.dir;
      }
    }
    function toggleDel(){
      if(beatUp||finished)return;
      delEnabled=!delEnabled;
      for(let i=activeBarIdx;i<bars.length;i++)prepareRed(bars[i],delEnabled);
      return delEnabled;
    }
    if(!beatUp)for(const bar of bars){
      const pick=createRng((Number(seed)||2026)+bar.id*173);
      const order=bar.arrows.slice();
      for(let k=order.length-1;k>0;k--){
        const j=Math.floor(pick()*(k+1));
        [order[k],order[j]]=[order[j],order[k]];
      }
      order.forEach((a,k)=>a.redRank=k);
      prepareRed(bar,false);
    }
    // Pair Perfect events by turn, regardless of whether the local or remote hit arrives first.
    const pkTimers = new Set();
    function pkCue(bar, peer, escaped) {
      if (!battle || finished || bar.pkPlayed) return;
      if (peer) bar.peerPerfect = true;
      else bar.localPerfect = true;
      if (!escaped && !(bar.localPerfect && bar.peerPerfect)) return;
      bar.pkPlayed = true;
      const timer = setTimeout(() => {
        pkTimers.delete(timer);
        if (!finished) audio.playJudgeSfx('PK');
      }, 145);
      pkTimers.add(timer);
    }
    function judgeTurn(side,other,player,bar,j,del){
      const before=player.score;
      const pressured=locked(side,other,bar.id);
      const denied=pressured&&j!=='PERFECT';
      const result=applyJudgementToStats(player,j,{scoringMode,level:bar.level,isFinish:bar.isFinish,totalBars:bars.length});
      let pts=result.deltaPts;
      if(scoringMode==='combo'&&j!=='MISS')pts+=bar.arrows.length*100;
      if(del&&j!=='MISS')pts=Math.round(pts*1.30);
      if(denied)pts=0;
      if(scoringMode==='accuracy')pts=Math.min(pts,Math.max(0,1000000-before));
      player.score=before+pts;
      if(pressured&&!denied)side.cleared=other.attack;
      if(battle&&player.perfect===3)side.attack=bar.id;
      side.last=bar.id;
      side.mood=denied?'blocked':j==='PERFECT'?'gold':j==='MISS'?'miss':'blue';
      return {deltaPts:pts,denied,escaped:pressured&&!denied};
    }
    function face(id,side,other){
      const el=getHudEl(id);if(!el)return;
      const state=locked(side,other,Math.max(activeBarIdx,side.last+1))?'blocked':side.mood;
      if(el.dataset.mood===state)return;
      el.dataset.mood=state;
      const msg={blocked:tr('Cần Perfect'),gold:'Perfect',blue:tr('Ghi điểm'),miss:'Miss',calm:tr('Sẵn sàng')}[state];
      el.title=msg;el.setAttribute('aria-label',msg);
      el.querySelector('small').textContent=msg;
    }


    function getRawRenderSongTime() {
      return audio.getCurrentTime() - startAudioTime;
    }

    function getSongTime() {
      const outNow = audio.getOutputTime ? audio.getOutputTime() : audio.getCurrentTime();
      if (useHtmlAudioClock && audio.getHtmlAudioTime) {
        if (outNow < startAudioTime) return outNow - startAudioTime;
        const t = audio.getHtmlAudioTime();
        if (t !== null && Number.isFinite(t)) return t;
      }
      return outNow - startAudioTime;
    }

    function getAdjustedSongTime() {
      return getSongTime() - (audioOffsetMs || 0) / 1000;
    }

    function getCurrentBar() {
      return bars[activeBarIdx] || null;
    }

    function recordTimingSample(deltaSec) {
      if (deltaSec === null || !Number.isFinite(deltaSec)) return;
      const ms = Math.round(deltaSec * 1000);
      if (Math.abs(ms) > 210) return;
      recentDeltasMs.push(ms);
      if (recentDeltasMs.length > 8) recentDeltasMs.shift();
      if (recentDeltasMs.length >= 4) {
        const sorted = recentDeltasMs.slice().sort((a, b) => a - b);
        const mid = Math.round((sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.ceil((sorted.length - 1) / 2)]) / 2);
        const step = Math.round(mid / 5) * 5;
        suggestedOffsetStepMs = Math.abs(step) >= 20 ? step : 0;
        if (onAutoSyncHint) onAutoSyncHint(suggestedOffsetStepMs);
      }
    }

    function timing(delta) {
      if (delta !== null) recordTimingSample(delta);
      const pin = getHudEl('pin');
      const label = getHudEl('delta');
      if (!pin || !label) return;
      if (delta === null) {
        pin.style.opacity = '0';
        label.style.color = '#ff94b5';
        label.textContent = tr('Bỏ lỡ');
        return;
      }
      pin.style.opacity = '1';
      const ms = Math.round(delta * 1000);
      const maxSpan = WINDOWS.BAD;
      pin.style.left = 50 + (Math.max(-maxSpan, Math.min(maxSpan, delta)) * 50) / maxSpan + '%';
      label.style.color = Math.abs(delta) <= (beatUp ? WINDOWS.PERFECT : AUDITION_PERFECT) + 1e-9 ? '#ffd166' : ms < 0 ? '#6deeff' : '#ff94b5';
      label.textContent = ms === 0 ? tr('Đúng nhịp · 0 ms') : (ms < 0 ? `${tr("Sớm")} ` : `${tr("Muộn")} `) + Math.abs(ms) + ' ms';
    }

    function sendCompactUdp(payload, force = false) {
      if (!onSendUdp) return;
      const now = performance.now();
      if (!force && now - lastUdpAt < 60) return;
      lastUdpAt = now;
      onSendUdp(payload);
    }

    function spawnPerfectVisuals(chain) {
      const now = performance.now();
      const fever = chain >= 5;
      shockwaves.push({
        t: now,
        color: fever ? '#00f0ff' : '#ffd166',
        maxR: fever ? 260 : 170,
        chain,
      });
      if (chain >= 3) {
        shockwaves.push({
          t: now + 60,
          color: '#ff2e93',
          maxR: fever ? 320 : 210,
          chain,
        });
      }
      const burstCount = Math.min(48, 16 + chain * 5);
      const colors = fever
        ? ['#ffd166', '#00f0ff', '#ff2e93', '#ffffff', '#67ff9a']
        : ['#ffd166', '#ffffff', '#00f0ff'];
      for (let i = 0; i < burstCount; i++) {
        const ang = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.25;
        const spd = 120 + Math.random() * (fever ? 380 : 240);
        particles.push({
          dx: 0,
          dy: 0,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 50,
          born: now,
          life: 520 + Math.random() * 380,
          color: colors[i % colors.length],
          size: fever ? 3.5 + Math.random() * 4 : 2.5 + Math.random() * 3,
        });
      }
      if (chain >= 2) {
        screenShake = Math.min(14, 3 + chain * 1.4);
      }
    }

    function showJudgement(judge, deltaPts = 0, customSub = '') {
      const meta = JUDGE_META[judge] || JUDGE_META.MISS;
      judgeLabel = judge === 'PERFECT' && stats.perfect>1 ? 'PERFECT ×'+(stats.perfect-1) : judge;
      judgeSub = customSub;
      judgeColor = meta.color;
      lastPointsPopup = deltaPts > 0 ? `+${deltaPts.toLocaleString('en-US')}` : '';
      judgeFlashAt = performance.now();
    }

    function skipNext(id,peer=false) {
      const next=bars[id+1];
      if(!next || beatUp)return;
      if(peer) next.peerSkipped=true;
      else {
        next.skipped=true;
        next.resolved=true;
        next.spaceJudge='SKIP';
      }
    }

    function triggerMissPenalty(reasonText = '',missId=activeBarIdx) {
      if(battle){me.last=missId;me.mood=locked(me,rival,missId)?'blocked':'miss'}
      applyJudgementToStats(stats, 'MISS', {
        scoringMode,
        totalBars: Math.max(1, bars.length),
      });
      if (beatUp) audio.playWrongKey();
      else {skipNext(missId);audio.playJudgeSfx('MISS');}
      wrongFlashAt = performance.now();
      screenShake = 7;
      if (isDuet) {
        duetTotal++;
        harmonyCombo = 0;
      }
      showJudgement('MISS', 0, reasonText);
      if (onSendUdp) {
        sendCompactUdp(
          {
            t: 'M',
            b: missId,c:0,p:0,atk:me.attack,clear:me.cleared,mood:me.mood,
            s: stats.score,
            a: Math.round(stats.accuracy * 10),
          },
          true
        );
      }
    }

    const falling =
      beatUp &&
      JH.BeatUp &&
      JH.BeatUp.create({
        song,
        backing: sortedBacking,spaceEvery,allowHolds,
        cues,
        masterBeatmap,
        chartDelayMs,
        myInstrument,
        keyMode,
        difficulty,
        seed,
        duet: isDuet,
        slot: mySlot,
        pink: isDuet && myColorPink,
        peer: hasHumanPeer,
        combo: () => stats.combo,
        clock: getAdjustedSongTime,
        timing,
        wrongColor() {
          const now = performance.now();
          if (now - lastWrongPenaltyAt < 280) return;
          lastWrongPenaltyAt = now;
          triggerMissPenalty(tr('ẤN NHẦM MÀU ĐỒNG ĐỘI!'));
        },
        hit(i, j, total, partner = false) {
          const opts = { scoringMode, level: 2, totalBars: total, beatUp:true };
          if (isDuet) {
            duetTotal++;
            if (j === 'MISS' || j === 'BAD') harmonyCombo = 0;
            else {
              duetHits++;
              harmonyCombo++;
            }
          }
          if (partner) {
            if (!hasHumanPeer) applyJudgementToStats(peerStats, j, opts);
            return;
          }
          applyJudgementToStats(stats, j, opts);
          if (isVs && !hasHumanPeer) {
            const botJudge=['PERFECT', 'GREAT', 'PERFECT', 'COOL', 'PERFECT'][i % 5];
            applyJudgementToStats(peerStats,botJudge,opts);
            onBotJudge?.(botJudge,peerStats);
          }
          if (onSendUdp) {
            sendCompactUdp(
              { t: 'H', bu: i, j, s: stats.score, c: stats.combo, p: stats.perfect, a: Math.round(stats.accuracy * 10) },
              true
            );
          }
          return j;
        },
      });

    // Only continuous turns may accept input ahead of the next downbeat.
    function getEditableArrowBar(songTime) {
      const cur = getCurrentBar();
      if (!cur || cur.skipped) return null;
      if (cur.hasRestAfter && songTime >= cur.playEndTime) return null;
      if (!cur.resolved) {
        if (songTime < cur.startTime - beatSec * 0.85) return null;
        return cur;
      }
      if (cur.hasRestAfter) return null;
      const nxt = bars[activeBarIdx + 1];
      if (!nxt || nxt.resolved) return null;
      if (isDuet && songTime < nxt.startTime - beatSec * 0.5) return null;
      return nxt;
    }

    function creditDuetArrow(arrow) {
      if (arrow.credited) return;
      arrow.credited = true;
      duetTotal++;
      duetHits++;
      harmonyCombo++;
    }

    function resetSequence(bar, retry = (bar.retry || 0) + 1) {
      bar.retry = retry;
      bar.cursor = 0;
      aiNextArrowAt = 0;
      for (const arrow of bar.arrows) {
        arrow.state = 'pending';
        arrow.hitAt = 0;
      }
    }

    let lastArrowDir = '', lastArrowAt = 0;
    function pressArrow(dir) {
      lastArrowDir = String(dir || '');
      lastArrowAt = typeof performance !== 'undefined' ? performance.now() : 0;
      if (falling) {audio.playArrowTick(true);return falling.input(dir)}
      if (finished) return;
      const songTime = getAdjustedSongTime();
      const bar = getEditableArrowBar(songTime);
      if (!bar) return;

      if (bar.cursor >= bar.arrows.length) return;

      const target = bar.arrows[bar.cursor];

      bar.started=true;
      const wrongOwner = isDuet && target.owner !== mySlot;
      if (wrongOwner || dir !== target.required) {
        resetSequence(bar);
        if (isDuet) sendCompactUdp({t:'A', b:bar.id, c:0, retry:bar.retry}, true);
        wrongFlashAt = performance.now();
        judgeLabel = tr('NHẬP LẠI!');
        judgeSub = wrongOwner ? tr('Nhầm màu · nhập lại từ đầu') : target.red ? tr('Phím đỏ · bấm ngược chiều') : tr('Sai hướng · nhập lại từ đầu');
        judgeColor = '#ff923c';
        lastPointsPopup = '';
        judgeFlashAt = performance.now();
        return;
      }

      // Correct arrow hit!
      target.state = 'hit';
      target.hitAt = performance.now();
      bar.cursor++;


      // Settle the per-arrow combo bonus on Space, after checking the score lock.
      if (isDuet) {
        creditDuetArrow(target);
        sendCompactUdp(
          {
            t: 'A', retry:bar.retry || 0,
            b: bar.id,
            c: bar.cursor,
            s: stats.score,
          },
          true
        );
      }
    }

    function pressSpace() {
      if (falling) {if(falling.hasSpace){audio.playSpaceHit();falling.input('SPACE')}return}
      if (finished) return;
      const bar = getCurrentBar();
      if (!bar || bar.resolved) return;

      const songTime = getAdjustedSongTime();
      const delta = songTime - bar.spaceTargetTime;
      const absDelta = Math.abs(delta);

      // A premature or incomplete attempt can be retried until the late edge.
      if (delta < -WINDOWS.BAD || bar.cursor < bar.arrows.length) return;
      if (delta > WINDOWS.BAD) {
        updateBeatRushState();
        return;
      }
      const judge = classifyTimingDelta(absDelta, AUDITION_PERFECT);
      bar.resolved = true;
      bar.spaceJudge = judge;

      const {deltaPts,denied,escaped}=judgeTurn(me,rival,stats,bar,judge,bar.del);

      audio.playJudgeSfx(judge, stats.perfect);
      if (judge==='PERFECT') pkCue(bar,false,escaped);

      timing(delta);
      const msDelta = Math.round(delta * 1000);
      const msTag = msDelta === 0 ? '0ms' : `${msDelta > 0 ? '+' : ''}${msDelta}ms`;

      if (judge === 'PERFECT') {
        spawnPerfectVisuals(stats.perfect);
        if (isDuet) {
          duetTotal++;
          duetHits++;
          harmonyCombo += 2;
        }
        showJudgement(
          'PERFECT',
          deltaPts,
          bar.isFinish ? `FINISH MOVE ×2! (${msTag})` : stats.perfect >= 5 ? `FEVER!! (${msTag})` : `${tr("ĐÚNG BEAT 4 ·")} ${msTag}`
        );
      } else if (judge === 'MISS') {
        wrongFlashAt = performance.now();
        screenShake = 7;
        if (isDuet) {
          duetTotal++;
          harmonyCombo = 0;
        }
        showJudgement('MISS', 0, delta < 0 ? `${tr("QUÁ SỚM (")}${msTag})` : `${tr("QUÁ TRỄ (")}${msTag})`);
      } else {
        if (isDuet) {
          duetTotal++;
          duetHits++;
          harmonyCombo++;
        }
        showJudgement(judge, deltaPts, msTag);
      }

      if(denied)judgeSub=tr('BỊ KHÓA · +0 · CẦN PERFECT');
      else if(deltaPts>0)judgeSub=[escaped?tr('PHÁ KHÓA'):'',bar.del?'DEL +30%':'',bar.isFinish?'FINISH ×2':'','+'+deltaPts.toLocaleString('en-US'),msTag].filter(Boolean).join(' · ');
      if(battle&&stats.perfect===3)judgeSub=`${tr("KHÓA ĐỐI THỦ ·")} `+judgeSub;
      if (onSendUdp) {
        sendCompactUdp(
          {
            t: 'H',escape:escaped?1:0,atk:me.attack,clear:me.cleared,mood:me.mood,
            b: bar.id,
            j: judge[0],
            s: stats.score,
            c: stats.combo,
            p: stats.perfect,
            a: Math.round(stats.accuracy * 10),
          },
          true
        );
      }
    }

    const roomLastTurn=new Map();
    function handlePeerUdp(msg,from) {
      if(mode===4){
        if(!battle || !from || !['H','M'].includes(msg?.t) || !Number.isInteger(msg.b) || !bars[msg.b])return;
        if(msg.b<=(roomLastTurn.get(from)??-1))return;
        roomLastTurn.set(from,msg.b);
        if(msg.j==='P' && Math.abs(getAdjustedSongTime()-bars[msg.b].spaceTargetTime)<.75)pkCue(bars[msg.b],true,msg.escape===1);
        if(Number.isInteger(msg.atk)&&msg.atk<=msg.b)rival.attack=Math.max(rival.attack,msg.atk);
        return;
      }
      if (!msg || typeof msg !== 'object') return;
      if (falling && isDuet && Number.isInteger(msg.bu)) {
        falling.remote(msg.bu, msg.j);
      }
      if (!beatUp && isDuet && msg.t==='M' && Number.isInteger(msg.b) && msg.b>=0) skipNext(msg.b,true);
      if(battle&&(msg.t==='H'||msg.t==='M')&&Number.isInteger(msg.b)){
        if(msg.b<0||msg.b<rival.last||msg.b>=bars.length)return;
        if (msg.t==='H' && msg.j==='P' && hasHumanPeer && Math.abs(getAdjustedSongTime()-bars[msg.b].spaceTargetTime)<.75) {
          pkCue(bars[msg.b],true,msg.escape===1 || locked(rival,me,msg.b));
        }
        rival.last=msg.b;
        if(Number.isInteger(msg.atk)&&msg.atk<=msg.b)rival.attack=Math.max(rival.attack,msg.atk);
        if(msg.p===3)rival.attack=Math.max(rival.attack,msg.b);
        if(Number.isInteger(msg.clear)&&msg.clear<=msg.b)rival.cleared=Math.max(rival.cleared,msg.clear);
        rival.mood=['gold','blocked','blue','miss'].includes(msg.mood)?msg.mood:msg.t==='M'?'miss':'blue';
      }
      if (msg.t === 'A') {
        const bar = bars[msg.b];
        if (!isDuet || !bar || bar.resolved || (msg.retry || 0) < (bar.retry || 0)) return;
        if (msg.retry > (bar.retry || 0)) resetSequence(bar, msg.retry);
        if (msg.c > bar.cursor) {
          for (let i = bar.cursor; i < Math.min(bar.arrows.length, msg.c); i++) {
            bar.arrows[i].state = 'hit';
            bar.arrows[i].hitAt = performance.now();
          }
          bar.cursor = Math.min(bar.arrows.length, msg.c);

        }
        if (msg.s !== undefined) peerStats.score = msg.s;
      } else if (msg.t === 'H' || msg.t === 'M') {
        if (msg.s !== undefined) peerStats.score = msg.s;
        if (msg.c !== undefined) peerStats.combo = msg.c;
        if (msg.p !== undefined) {
          peerStats.perfect = msg.p;
          peerStats.maxPerfect = Math.max(peerStats.maxPerfect, msg.p);
        }
        if (msg.a !== undefined) peerStats.accuracy = msg.a / 10;
      }
    }

    function scheduleBackingTracks(rawRenderSongTime) {
      if (isMp3) return;
      const lookahead = 0.22;
      while (nextBackingIdx < sortedBacking.length && sortedBacking[nextBackingIdx].t <= rawRenderSongTime + lookahead) {
        const bn = sortedBacking[nextBackingIdx++];
        if (bn.t >= rawRenderSongTime - 0.12) {
          audio.playNote({
            instrument: bn.inst,
            midi: bn.m,
            duration: bn.d,
            velocity: bn.v,
            channel: 'backing',
            when: startAudioTime + bn.t,
          });
        }
      }
    }

    function scheduleAuditionBeatGuide(rawRenderSongTime) {
      if (falling) return;
      const horizon = useHtmlAudioClock ? getSongTime() : rawRenderSongTime + 0.12;
      while (nextAudGuideIdx < audGuideTimes.length && audGuideTimes[nextAudGuideIdx].t <= horizon) {
        const g = audGuideTimes[nextAudGuideIdx++];
        if (beatGuideOn && g.t >= horizon - 0.18) {
          if (useHtmlAudioClock) {
            if (audio.playClick) audio.playClick(g.accent);
          } else if (audio.scheduleClickAt) {
            audio.scheduleClickAt(Math.max(audio.getCurrentTime(), startAudioTime + g.t), g.accent);
          }
        }
      }
    }

    function updateBeatRushState() {
      const adjTime = getAdjustedSongTime();

      while (activeBarIdx < bars.length) {
        const bar = bars[activeBarIdx];
        if(bar.skipped && !bar.skipCounted && adjTime>=bar.startTime) {
          stats.skipped=(stats.skipped||0)+1;
          bar.skipCounted=true;
        }
        if (!bar.resolved && adjTime > bar.spaceTargetTime + WINDOWS.BAD) {
          bar.resolved = true;
          bar.spaceJudge = 'MISS';
          timing(null);
          triggerMissPenalty(tr('BỎ LỠ NHỊP SPACE'));
        }
        if (bar.peerSkipped && !bar.peerSkipCounted && adjTime>=bar.startTime) {
          peerStats.skipped=(peerStats.skipped||0)+1;
          bar.peerSkipCounted=true;
        }
        if (battle && !hasHumanPeer && !bar.peerSkipped && !bar.aiJudged && adjTime >= bar.spaceTargetTime) {
          bar.aiJudged = true;
          const roll = (bar.id * 41 + 19) % 100;
          const aiJudge = roll < 64 ? 'PERFECT' : roll < 88 ? 'GREAT' : roll < 96 ? 'COOL' : 'MISS';
          if (aiJudge==="MISS") skipNext(bar.id,true);
          const result = judgeTurn(rival,me,peerStats,bar,aiJudge,false);
          onBotJudge?.(aiJudge,peerStats);
          if (aiJudge==='PERFECT' && adjTime-bar.spaceTargetTime<.75) pkCue(bar,true,result.escaped);
        }
        if (adjTime >= bar.endTime) {
          activeBarIdx++;
          aiNextArrowAt = 0;
          continue;
        }
        break;
      }

      // Local AI Partner in Duet when testing solo without a second human player
      const bar = getCurrentBar();
      if (isDuet && bar && (!hasHumanPeer || bar.peerSkipped) && !bar.resolved && bar.cursor < bar.arrows.length) {
        const activeArrow = bar.arrows[bar.cursor];
        if (activeArrow.owner !== mySlot && adjTime >= bar.startTime + 0.12) {
          const now = performance.now();
          if (!aiNextArrowAt) aiNextArrowAt = now + Math.max(120, beatSec * 1000 * 0.36);
          if (now >= aiNextArrowAt) {
            activeArrow.state = 'hit';
            activeArrow.hitAt = now;
            bar.cursor++;
  
            creditDuetArrow(activeArrow);
            aiNextArrowAt = now + Math.max(115, beatSec * 1000 * 0.34);
          }
        }
      }
    }

    const goalTotal=challengeId ? (falling ? falling.notes.filter(a=>a.mine).length : bars.length) : 0;
    function updateHud(songTime) {
      const set = (id, val) => {
        const el = getHudEl(id);
        if (el && el.textContent !== String(val)) el.textContent = val;
      };
      const fmt = (x) => Math.round(x).toLocaleString('en-US');
      const gradeInfo = JH.Storage.getGradeInfo(stats.accuracy);

      if(challengeId){
        const goal=challengeProgress(challengeId,stats,goalTotal);
        if(goal)set('challenge',(goal.passed?'✓ ':'')+goal.text);
      }
      set('score', fmt(stats.score));
      set('combo', stats.combo);
      const comboEl = beatUp && getHudEl('combo');
      if (comboEl) comboEl.style.color = beatTier(stats.combo).color || '';
      set('max', perfectLabel(stats.maxPerfect,beatUp));
      const judged=stats.counts.some(Boolean);
      set('acc', judged?stats.accuracy.toFixed(1) + '%':'—');
      const gradeEl = getHudEl('grade');
      if (gradeEl) {
        gradeEl.textContent = judged?gradeInfo.grade:'—';
        gradeEl.style.color = gradeInfo.color;
      }

      const clamped = Math.max(0, Math.min(duration, songTime));
      set('clock', `${JH.Songs.formatDuration(clamped)} / ${JH.Songs.formatDuration(duration)}`);
      const trackBar = getHudEl('track');
      if (trackBar) trackBar.style.width = (progress * 100).toFixed(2) + '%';

      if(!beatUp){
        const btn=getHudEl('del');
        if(btn){
          const current=bars[activeBarIdx],shown=current?.resolved?bars[activeBarIdx+1]:current;
          const pending=shown&&!shown.isFinish&&shown.level>=delLevel&&Boolean(shown.del)!==delEnabled;
          const waiting=delEnabled && shown && shown.level<delLevel;
          const label=waiting?tr('DEL · Chờ cấp 6'):pending?(delEnabled?tr('DEL · Bật lượt sau'):tr('DEL · Tắt lượt sau')):delEnabled?tr('DEL · Bật'):tr('DEL · Tắt');
          if(btn.textContent!==label)btn.textContent=label;
          btn.setAttribute('aria-pressed',String(delEnabled));
        }
        if(battle){face('meFace',me,rival);face('peerFace',rival,me)}
      }
      if (isVs || isDuet) {
        set('left', isDuet ? 'DUET HARMONY' : `${tr("BẠN ·")} ` + fmt(stats.score));
        set('right', isDuet ? `${harmonyCombo} COMBO` : `${fmt(peerStats.score)} ${tr("· ĐỐI THỦ")}`);
        const bal = getHudEl('balance');
        if (bal) {
          const pct = isDuet
            ? Math.min(100, harmonyCombo * 3)
            : Math.min(92, Math.max(8, 50 + (stats.score - peerStats.score) / 1500));
          bal.style.width = pct.toFixed(1) + '%';
        }
        set('op', fmt(peerStats.score));
        set('oc', peerStats.combo);
        set('opx', perfectLabel(peerStats.perfect,beatUp));
        set('chain', perfectLabel(stats.perfect,beatUp));
      }
    }

    // Draw in a unit circle so the arrow occupies the same fraction of every key.
    function drawArrowBadge(ctx,x,y,r,a,current,owner,ownerColor,now){
      const hit=a.state==='hit';
      const red=a.red&&!hit;
      const dir=hit?a.required:a.dir;
      const tone=hit ? ['#fff4a6','#ffb229','#e65408','#993201','#fff0a5']
        : red ? ['#ff9797','#ff3546','#dc062c','#840621','#ffb6bf']
        : ownerColor==='#ff2e93' ? ['#ffbaff','#e74cc2','#af259d','#6d1868','#ffb1ed']
        : ['#7deeff','#1993ff','#1451ed','#142d9c','#94eaff'];
      const age=now-a.hitAt;
      const flash=hit&&age>=0?Math.max(0,1-age/130):0;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(r,r);
      ctx.lineJoin='round';
      function circle(radius,fill){
        ctx.beginPath();ctx.arc(0,0,radius,0,2*Math.PI);
        ctx.fillStyle=fill;ctx.fill();
      }
      if(current||flash){
        ctx.shadowColor=current?'#ffe980':'#ffbe39';
        ctx.shadowBlur=current?8:12*flash;
        circle(1.102,current?'#ffe788':'#fff2b2');
        ctx.shadowBlur=0;
      }
      circle(1.015,'#050b22');
      circle(.96,tone[4]);
      const face=ctx.createLinearGradient(0,-.93,0,.93);
      face.addColorStop(0,tone[0]);face.addColorStop(.29,tone[1]);
      face.addColorStop(.62,tone[2]);face.addColorStop(1,tone[3]);
      circle(.913,face);
      ctx.beginPath();ctx.arc(0,0,.843,.13*Math.PI,.87*Math.PI);
      ctx.strokeStyle='#ffffff48';ctx.lineWidth=.048;ctx.stroke();
      if(flash)circle(.91,'rgba(255,246,182,'+flash*.68+')');
      ctx.save();
      ctx.rotate(ARROWS[dir].angle);
      ctx.beginPath();
      ctx.moveTo(.76,0);ctx.lineTo(.12,-.655);ctx.lineTo(-.23,-.655);
      ctx.lineTo(.19,-.178);ctx.lineTo(-.705,-.178);ctx.lineTo(-.705,.178);
      ctx.lineTo(.19,.178);ctx.lineTo(-.23,.655);ctx.lineTo(.12,.655);
      ctx.closePath();
      ctx.strokeStyle=hit?'#872706':red?'#89001b':'#061858';
      ctx.lineWidth=.16;ctx.stroke();
      ctx.strokeStyle='#fff';ctx.lineWidth=.035;ctx.stroke();
      ctx.fillStyle='#fff';ctx.fill();
      ctx.restore();
      if(current){
        ctx.beginPath();ctx.moveTo(-.2,-1.36);ctx.lineTo(.2,-1.36);ctx.lineTo(0,-1.14);
        ctx.closePath();ctx.fillStyle='#ffe788';ctx.fill();
      }
      ctx.restore();
      if(owner){
        ctx.save();
        ctx.font='bold '+Math.max(9,Math.min(11,r*.46))+'px Be,sans-serif';
        ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle=ownerColor;
        ctx.fillText(owner,x,y+r+3,r*2.1);ctx.restore();
      }
    }

    function renderCanvas(now) {
      const canvas = getHudEl('canvas');
      if (!canvas) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;

      const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const adjTime = getAdjustedSongTime();
      const firstAnchor = bars[0]?.startTime ?? beatOffsetSec;
      const rawBeatPhase = (((adjTime - firstAnchor) / beatSec) % 1 + 1) % 1;
      const beatPulse = Math.exp(-rawBeatPhase * 6);
      const isFever = stats.perfect >= 5;

      if (screenShake > 0.2) {
        const sx = (Math.random() - 0.5) * screenShake;
        const sy = (Math.random() - 0.5) * screenShake;
        ctx.translate(sx, sy);
        screenShake *= 0.86;
      }

      const glass = !!canvas.previousElementSibling?.classList.contains('show3d');
      // A light pulse over the dancers, or a standalone board when 3D is off.
      const bgGrad = ctx.createRadialGradient(w / 2, h * 0.42, 20, w / 2, h * 0.5, Math.max(w, h) * 0.72);
      if (isFever) {
        bgGrad.addColorStop(0, `rgba(255, 209, 102, ${0.14 + beatPulse * 0.16})`);
        bgGrad.addColorStop(0.45, `rgba(255, 46, 147, ${0.10 + beatPulse * 0.1})`);
        bgGrad.addColorStop(1, 'rgba(8, 12, 23, 0)');
      } else {
        bgGrad.addColorStop(0, `rgba(255, 134, 70, ${0.07 + beatPulse * 0.12})`);
        bgGrad.addColorStop(0.55, `rgba(162, 119, 64, ${0.05 + beatPulse * 0.06})`);
        bgGrad.addColorStop(1, 'rgba(8, 12, 23, 0)');
      }
      ctx.globalAlpha = glass ? .28 : 1;
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      ctx.globalAlpha = 1;
      const errAge = now - wrongFlashAt;
      if (wrongFlashAt && errAge < 260) {
        ctx.fillStyle = `rgba(255, 58, 92, ${0.18 * (1 - errAge / 260)})`;
        ctx.fillRect(0, 0, w, h);
      }

      // Floor equalizer bars
      const eqBars = glass ? 0 : 24;
      const eqW = w / 24;
      for (let i = 0; i < eqBars; i++) {
        const wave = 0.35 + 0.65 * Math.abs(Math.sin(adjTime * (bpm / 30) + i * 0.65));
        const bh = (18 + beatPulse * 38) * wave;
        ctx.fillStyle = isFever ? 'rgba(255,209,102,0.16)' : 'rgba(0,240,255,0.12)';
        ctx.fillRect(i * eqW + 3, h - bh, eqW - 6, bh);
      }

      const bar = getCurrentBar();
      const nextBar = bars[activeBarIdx + 1] || null;
      const inRest = Boolean(bar && bar.hasRestAfter && adjTime >= bar.playEndTime && adjTime < bar.endTime);
      const skipping = !!bar?.skipped && !inRest;
      const revealNext = bar?.resolved && !bar.hasRestAfter && nextBar && !nextBar.skipped;
      const displayBar = inRest || skipping ? null : revealNext ? nextBar : bar;
      const panelW = Math.min(w * 0.97, 800);
      const stripH = glass ? Math.min(82, Math.max(48, h*.15)) : Math.min(116, Math.max(66, h * 0.255));
      const stripY = glass ? h - stripH/2 - Math.min(38, h*.068) : h * .44;
      const stripW = glass ? Math.min(panelW, Math.max(456, stripH*8.4)) : panelW;
      const stripX = (w-stripW)/2;
      const barY = glass ? stripY-stripH/2-21 : h*.69;
      const barH = glass ? 21 : 26;
      const trackW = Math.min(384, panelW - 48);
      const stacked = glass && stripW-trackW<152;
      const trackX = glass && !stacked ? stripX+stripW-trackW : (w-trackW)/2;
      const readyForSpace = displayBar && !displayBar.resolved && displayBar.cursor >= displayBar.arrows.length;
      function caption(text,x,y,maxWidth,ink,font) {
        ctx.save();
        ctx.font=font;
        ctx.textAlign='center';
        ctx.textBaseline='middle';
        ctx.lineJoin='round';
        ctx.strokeStyle='#110e18eb';
        ctx.lineWidth=4;
        ctx.strokeText(text,x,y,maxWidth);
        ctx.fillStyle=ink;
        ctx.fillText(text,x,y,maxWidth);
        ctx.restore();
      }

      // 2. Top Status Pill
      const topY = Math.max(24, h * 0.11);
      ctx.font = 'bold 12px Be, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (displayBar) {
        const stage = displayBar.isFinish ? '★ FINISH MOVE ×2' :
          `${tr("CẤP")} ${displayBar.level} ${tr("· LƯỢT")} ${displayBar.turn}/${displayBar.turns}`;
        const hint = isDuet ? (myColorHex === '#00f0ff' ? tr('PHÍM CYAN') : tr('PHÍM HỒNG')) : `${bpm} BPM`;
        const status = displayBar.isFinish?tr('1 ĐỎ · ĐẢO CHIỀU'):displayBar.del?tr('DEL · 3 ĐỎ · +30%'):hint;
        ctx.fillStyle = inRest ? '#bc8aff' : displayBar.isFinish ? '#ffd166' : isDuet ? myColorHex : '#eceae1';
        if (glass) {
          const text = stage + ((displayBar.del || displayBar.isFinish) && (!stacked || stripW>435) ? ' · '+status : '');
          caption(text, stacked ? trackX+trackW*.30 : (stripX+trackX)/2, stacked ? barY-24 : barY,
            stacked ? trackW*.60 : trackX-stripX-12,ctx.fillStyle,stacked?'italic 800 17px Display,sans-serif':'italic 800 21px Display,sans-serif');
        } else ctx.fillText(`${stage} · ${status}`, w / 2, topY, panelW);
      }

      // 3. Main Audition Arrow Strip Panel


      ctx.save();
      ctx.fillStyle = glass ? (inRest ? '#241637aa' : '#0e0a148e') : inRest ? '#12132cdd' : '#131412fa';
      ctx.strokeStyle = inRest ? '#bc8affbb' : isFever ? '#ffd166' : displayBar?.isFinish ? '#ffd166aa' : glass ? '#fff7e694' : '#626158';
      ctx.lineWidth = isFever || inRest ? 2.5 : 1.5;
      ctx.shadowColor = inRest ? '#bc8aff66' : isFever ? '#ffd16688' : '#16171433';
      ctx.shadowBlur = isFever ? 24 : 12;
      ctx.beginPath();
      ctx.roundRect(stripX, stripY - stripH / 2, stripW, stripH, glass ? stripH/2 : 18);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (displayBar && adjTime >= displayBar.startTime - barSec * 1.15) {
        const count = displayBar.arrows.length;
        const maxR = Math.min(39,(stripW-16)/(count*2.26),(stripH-(isDuet?14:0))*.39);
        const gap = maxR*2.26;
        const startX = (w-gap*(count-1))/2;

        for (let i = 0; i < count; i++) {
          const a = displayBar.arrows[i];
          const cx = startX + i * gap;
          const isCurrent = !displayBar.resolved && i === displayBar.cursor;
          const ownerIsMe = !isDuet || a.owner === mySlot;
          const ownerColor=isDuet?(ownerIsMe?myColorHex:peerColorHex):null;
          drawArrowBadge(ctx,cx,stripY+(isDuet?-5:2),maxR,a,isCurrent,
            isDuet?(ownerIsMe?tr('BẠN'):maxR<24?tr('ĐỘI'):tr('ĐỒNG ĐỘI')):'',ownerColor,now);
        }

        if (!glass && readyForSpace) {
          ctx.font = 'italic 800 18px Display, sans-serif';
          ctx.fillStyle = inRest ? '#bc8aff' : '#ffd166';
          ctx.shadowColor = inRest ? '#bc8aff' : '#ffd166';
          ctx.shadowBlur = 14;
          ctx.textAlign = 'center';
          ctx.fillText(
            tr('★ BẤM SPACE ĐÚNG NHỊP BEAT 4! ★'),
            w / 2,
            stripY - stripH / 2 - 16
          );
          ctx.shadowBlur = 0;
        }
      } else if (skipping) {
        ctx.textAlign='center';
        ctx.fillStyle='#ff96ae';
        ctx.font='italic 800 24px Display, sans-serif';
        ctx.fillText(tr('BỎ QUA 1 LƯỢT'),w/2,stripY-10,panelW*.92);
        ctx.font='bold 12px Be, sans-serif';
        ctx.fillStyle='#e4ddeb';
        ctx.fillText(tr('Sau Miss · Không cần bấm Space'),w/2,stripY+16,panelW*.92);
      } else if (inRest) {
        const frac = interpolatePiecewiseBeats(adjTime,bar.restBeatTimes) ?? (adjTime-bar.playEndTime)/barSec;
        ctx.font = 'bold 18px Be, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#d3b2ff';
        ctx.fillText(`${tr("NGHỈ  ·")}  `+(1+Math.min(3,Math.floor(frac*4)))+' / 4',w/2,stripY);
      } else {
        ctx.font = 'bold 16px Be, sans-serif';
        ctx.fillStyle = '#dddace';
        ctx.textAlign = 'center';
        ctx.fillText(tr('Đang đếm nhịp mở đầu… Chuẩn bị!'), w / 2, stripY, stripW-30);
      }

      // 4. Iconic Audition Metronome Bar + Piecewise-Locked Gliding Beat Ball + BEAT 4 PERFECT ZONE!
      ctx.beginPath();
      ctx.roundRect(trackX, barY - barH / 2, trackW, barH, 13);
      ctx.fillStyle = glass ? '#100d18a6' : '#242521';
      ctx.strokeStyle = glass ? (readyForSpace ? '#ffda71' : '#fff9') : inRest ? '#5b4b8a' : '#68665d';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();

      const zoneX = trackX + trackW * 0.75;
      const edge = sign => interpolatePiecewiseBeats(bar.spaceTargetTime + sign * AUDITION_PERFECT, bar.beatTimes);
      const zoneLeft = bar ? trackX + trackW * edge(-1) : zoneX - trackW * AUDITION_PERFECT / barSec;
      const zoneRight = bar ? trackX + trackW * edge(1) : zoneX + trackW * AUDITION_PERFECT / barSec;
      const zoneW = zoneRight - zoneLeft;

      if (!inRest && !skipping) {
        const pzGrad = ctx.createLinearGradient(zoneLeft, 0, zoneRight, 0);
        pzGrad.addColorStop(0, 'rgba(255,209,102,0.16)');
        pzGrad.addColorStop(0.5, `rgba(255,255,255,${0.82 + beatPulse * 0.18})`);
        pzGrad.addColorStop(1, 'rgba(255,209,102,0.16)');
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(zoneLeft, barY - barH / 2 + 2, zoneW, barH - 4, 9);
        ctx.fillStyle = pzGrad;
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 18 + beatPulse * 14;
        ctx.fill();
        ctx.restore();
      }

      // Exact piecewise beat fraction (`0.00 = Beat 1`, `0.25 = Beat 2`, `0.50 = Beat 3`, `0.75 = EXACT Beat 4 SPACE`)!
      let ballFrac = 0;
      if (bar) {
        if (inRest) {
          const pw = interpolatePiecewiseBeats(adjTime, bar.restBeatTimes);
          ballFrac = pw !== null ? pw : Math.max(0, Math.min(1, (adjTime - bar.playEndTime) / barSec));
        } else if (adjTime >= bar.startTime) {
          const pw = interpolatePiecewiseBeats(adjTime, bar.beatTimes);
          ballFrac = pw !== null ? pw : Math.max(0, Math.min(1, (adjTime - bar.startTime) / barSec));
        } else {
          // Smooth continuous intro sweep (fixes negative modulo clamp freeze!)
          ballFrac = (((adjTime - bar.startTime) / barSec) % 1 + 1) % 1;
        }
      }

      const activeBeatIdx = Math.min(3, Math.floor(ballFrac * 4));
      for (let b = 0; b < 4; b++) {
        const bx = trackX + trackW * (b * 0.25);
        const isCurrentBeat = b === activeBeatIdx;
        ctx.beginPath();
        ctx.moveTo(bx, barY - barH / 2);
        ctx.lineTo(bx, barY + barH / 2);
        ctx.strokeStyle = b === 3 && !inRest && !skipping ? '#ffd166' : isCurrentBeat ? '#6ee4c8' : 'rgba(255,255,255,0.22)';
        ctx.lineWidth = b === 3 ? 2.5 : isCurrentBeat ? 2 : 1;
        ctx.stroke();

        if (glass) continue;
        ctx.font = isCurrentBeat ? 'bold 12px Be, sans-serif' : 'bold 11px Be, sans-serif';
        ctx.fillStyle = b === 3 && !inRest && !skipping ? '#ffd166' : isCurrentBeat ? '#ffffff' : '#b8b8ad';
        ctx.textAlign = 'center';
        ctx.fillText(
          inRest ? `${tr("NGHỈ")} ${b + 1}` : skipping ? `${tr("BỎ QUA")} `+(b+1) : b === 3 ? 'BEAT 4 · SPACE' : `BEAT ${b + 1}`,
          bx,
          barY + barH / 2 + 15
        );
      }

      if (glass && !inRest && !skipping) {
        caption('SPACE',zoneX,barY-(stacked?24:19),78,readyForSpace?'#ffdf77':'#fff4cf','bold 11px Be,sans-serif');
      }
      const ballX = trackX + trackW * ballFrac;
      const inZone = !skipping && !inRest && bar && Math.abs(adjTime - bar.spaceTargetTime) <= AUDITION_PERFECT;

      ctx.save();
      ctx.beginPath();
      ctx.arc(ballX, barY, glass ? (inZone ? 12 : 9) : inZone ? 16 : 13, 0, Math.PI * 2);
      ctx.fillStyle = inRest ? '#bc8aff' : inZone ? '#ffffff' : isFever ? '#ffd166' : '#6ee4c8';
      ctx.shadowColor = inRest ? '#bc8aff' : inZone ? '#ffd166' : '#6ee4c8';
      ctx.shadowBlur = inZone ? 28 : 16;
      ctx.fill();
      ctx.restore();

      const previewTarget = displayBar === bar ? nextBar : bars[activeBarIdx + 2];
      if (previewTarget && !previewTarget.skipped && !skipping && !inRest && !bar?.hasRestAfter && !displayBar?.hasRestAfter) {
        ctx.font = '12px Be, sans-serif';
        ctx.fillStyle = 'rgba(165, 182, 214, 0.58)';
        ctx.textAlign = 'center';
        const previewGlyphs = previewTarget.arrows.map((a) => (a.red?'!':'')+ARROWS[a.dir].glyph).join(' ');
        if (glass) {
          if(h>345)caption(`${tr('Tiếp theo ·')} ${previewGlyphs}`,w/2,h-13,panelW,'#fff','bold 12px Be,sans-serif');
        } else ctx.fillText(`${tr("Tiếp theo ·")} ${previewTarget.isFinish ? "Finish Move" : `${tr("Cấp")} `+previewTarget.level+" · "+previewTarget.turn+"/"+previewTarget.turns}   ${previewGlyphs}`, w / 2, h * 0.87, panelW);
      }

      // 5. Explosive Shockwaves & Starburst Particles
      shockwaves = shockwaves.filter((sw) => now - sw.t < 560);
      for (const sw of shockwaves) {
        const u = Math.max(0, (now - sw.t) / 560);
        if (u <= 0) continue;
        ctx.save();
        ctx.beginPath();
        ctx.arc(zoneX, barY, 16 + u * sw.maxR, 0, Math.PI * 2);
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = (1 - u) * 0.85;
        ctx.lineWidth = Math.max(1.5, 6 * (1 - u));
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 18;
        ctx.stroke();
        ctx.restore();
      }

      particles = particles.filter((pt) => now - pt.born < pt.life);
      for (const pt of particles) {
        const dtSec = (now - pt.born) / 1000;
        const u = (now - pt.born) / pt.life;
        const px = zoneX + pt.vx * dtSec;
        const py = barY + pt.vy * dtSec + 220 * dtSec * dtSec;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - u);
        ctx.fillStyle = pt.color;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, py, pt.size * (1 - u * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6. Kinetic Judgement Burst
      if (judgeLabel) {
        const age = Math.max(0, now - judgeFlashAt);
        const alpha = Math.min(1, Math.max(0, (860 - age) / 280));
        if (alpha > 0) {
          ctx.save();
          ctx.globalAlpha = alpha;
          const baseSz = Math.min(w * 0.082, h * 0.135, 62);
          const pop = 1 + 0.32 * Math.exp(-age / 65);
          const sz = baseSz * pop;
          const jy = (glass ? Math.min(h*.5,barY-(stacked?56:32)-sz*.72) : h*.24) - Math.min(16, age * 0.02);

          ctx.font = `italic 800 ${sz}px Display, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 6;
          ctx.strokeStyle = '#070a14';
          if(judgeLabel.startsWith('PERFECT')){
            // A faceted star grows behind the multiplier while the lettering rises.
            const count=stats.perfect-1,hot=count>=2;
            const size=Math.min(sz, w*.099,h*.116);
            const cx=w*.5-(count?size*.64:0),cy=jy+size*.06;
            const starX=cx+size*2.51;
            if(count>0){
            ctx.save();
            ctx.translate(starX,cy);
            ctx.rotate(-.18+.3*Math.exp(-age/140));
            ctx.shadowColor=hot?'#ff45bd':'#985bff';ctx.shadowBlur=18+Math.min(count,10);
            const halo=ctx.createRadialGradient(0,0,0,0,0,size);
            halo.addColorStop(0,'#fff');halo.addColorStop(.47,hot?'#ff91c6':'#dda4ff');halo.addColorStop(1,'#6823be');
            ctx.fillStyle=halo;ctx.strokeStyle='#ffeaff';ctx.lineWidth=1.6;
            ctx.beginPath();
            for(let k=0;k<20;k++){
              const r=size*(k%2 ? .47:.83+(k%4===0 ? .23:0));
              ctx.lineTo(r*Math.cos(k*Math.PI/10),r*Math.sin(k*Math.PI/10));
            }
            ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
            }
            function lettering(value,x,y,px,max,c1,c2){
              ctx.font='italic 800 '+px+'px Display,sans-serif';ctx.lineJoin='round';
              const grad=ctx.createLinearGradient(0,y-px*.36,0,y+px*.4);
              grad.addColorStop(0,'#fff');grad.addColorStop(.45,c1);grad.addColorStop(.55,c2);grad.addColorStop(1,c1);
              ctx.strokeStyle='#170d36';ctx.lineWidth=px*.17;ctx.strokeText(value,x,y,max);
              ctx.strokeStyle='#fff5ff';ctx.lineWidth=px*.056;ctx.strokeText(value,x,y,max);
              ctx.fillStyle=grad;ctx.fillText(value,x,y,max);
            }
            lettering('PERFECT',cx,cy,size,3.65*size,'#ffbaff','#c12dff');
            if(count>0)lettering('×'+count,starX,cy,size*(1+.16*Math.exp(-age/105)),1.54*size,hot?'#ffed73':'#ff89c5',hot?'#ff394a':'#f40068');
            for(let k=0;count>0 && k<9;k++){
              const a=k*2.399+age*.001;
              const r=size*(.8+Math.min(1,age/390)*.76);
              ctx.font='bold '+(size*(.18+.11*Math.cos(k+age/90)))+'px sans-serif';
              ctx.fillStyle=k%2?'#fff':'#ffe894';
              ctx.fillText('✦',starX+Math.cos(a)*r,cy+Math.sin(a)*r*.66);
            }
          }else{
            ctx.strokeText(judgeLabel,w/2,jy,w*.92);
            ctx.fillStyle=judgeColor;ctx.shadowColor=judgeColor;ctx.shadowBlur=15;
            ctx.fillText(judgeLabel,w/2,jy,w*.92);
          }


          if (lastPointsPopup || judgeSub) {
            ctx.shadowBlur = 0;
            ctx.font = 'bold 14px Be, sans-serif';
            ctx.fillStyle = judgeSub ? '#ffcf87' : '#ffffff';
            if (glass) caption(judgeSub || lastPointsPopup,w/2,jy+Math.min(sz*.74,h*.088),panelW,ctx.fillStyle,ctx.font);
            else ctx.fillText(judgeSub || lastPointsPopup,w/2,jy+Math.min(sz*.71,h*.081),panelW);
          }
          ctx.restore();
        }
      }
    }

    function tick(now) {
      if (finished) return;
      const rawRenderSongTime = getRawRenderSongTime();
      const songTime = getSongTime();
      progress = Math.max(0, Math.min(1, songTime / duration));

      scheduleBackingTracks(rawRenderSongTime);

      if (falling) {
        const horizon = useHtmlAudioClock ? songTime : rawRenderSongTime + 0.10;
        while (lastGuideBeatNum + 1 < falling.notes.length && falling.notes[lastGuideBeatNum + 1].time <= horizon) {
          const a = falling.notes[++lastGuideBeatNum];
          if (beatGuideOn && a.mine && a.time >= horizon - 0.16) {
            if (useHtmlAudioClock) audio.playClick(false);
            else audio.scheduleClickAt(Math.max(audio.getCurrentTime(), startAudioTime + a.time), false);
          }
        }
        falling.draw(getHudEl('canvas'), now, getAdjustedSongTime());
      } else {
        scheduleAuditionBeatGuide(rawRenderSongTime);
        updateBeatRushState();
      }

      updateHud(songTime);
      if (!falling) renderCanvas(now);

      if (songTime >= duration) {
        if (falling) falling.complete();
        finish(true);
      }
    }

    function finish(ended=false) {
      if (finished) return;
      finished = true;
      for (const timer of pkTimers) clearTimeout(timer);
      pkTimers.clear();
      audio.stopMp3Track();
      const duetSynergy = duetTotal
        ? Number(((duetHits / duetTotal) * 100).toFixed(1))
        : Number(stats.accuracy.toFixed(1));
      if (onFinish) {
        onFinish({
          challenge: challengeProgress(challengeId,stats,goalTotal,ended),
          stats: { ...stats, counts: [...stats.counts] },
          peerStats: { ...peerStats },
          duetSynergy,
          scoringMode,
          keyMode,
        });
      }
    }

    function destroy() {
      finished = true;
      for (const timer of pkTimers) clearTimeout(timer);
      pkTimers.clear();
      audio.stopMp3Track();
    }

    function applySuggestedAutoSync() {
      if (!suggestedOffsetStepMs) return audioOffsetMs;
      audioOffsetMs = Math.max(-250, Math.min(250, (Number(audioOffsetMs) || 0) + suggestedOffsetStepMs));
      recentDeltasMs.length = 0;
      suggestedOffsetStepMs = 0;
      if (onAutoSyncHint) onAutoSyncHint(0);
      return audioOffsetMs;
    }

    return {
      tick,
      toggleDel,pressArrow,releaseArrow:dir=>falling&&falling.release(dir),
      pressSpace,
      handlePeerUdp,
      setOffset: (value) => {
        audioOffsetMs = Number(value) || 0;
        recentDeltasMs.length = 0;
        suggestedOffsetStepMs = 0;
        if (onAutoSyncHint) onAutoSyncHint(0);
      },
      getSuggestedOffsetStepMs: () => suggestedOffsetStepMs,
      applySuggestedAutoSync,
      setBeatGuide: (v) => {
        beatGuideOn = Boolean(v);
      },
      finish,
      destroy,
      getProgress: () => progress,
      getStats: () => stats,
      danceState(){
        const time=getAdjustedSongTime(),bar=getCurrentBar();
        const grid=falling ? (song.manualBpmOverride ? null : song.beatGrid) : danceGrid;
        let beat=(time-beatOffsetSec)/beatSec;
        if(grid?.length>1){
          let a=0,b=grid.length-1;
          while(b-a>1){const m=(a+b)>>1;if(grid[m]<=time)a=m;else b=m}
          beat=a+(time-grid[a])/Math.max(.05,grid[b]-grid[a]);
        }
        const rawGrid=song.manualBpmOverride ? null : song.beatGrid;
        let songBeat=(time-beatOffsetSec)/beatSec;
        if(rawGrid?.length>1){
          let a=0,b=rawGrid.length-1;
          while(b-a>1){const m=(a+b)>>1;if(rawGrid[m]<=time)a=m;else b=m}
          songBeat=a+(time-rawGrid[a])/Math.max(.05,rawGrid[b]-rawGrid[a]);
        }
        return {
          beat,
          songBeat,
          songTime:time,
          songId:song.id||'',
          songTitle:song.title||'',
          level:falling?Math.min(9,4+Math.floor(stats.combo/15)):bar?.level||1,
          bpm, seed: Number(seed) || 2026,
          barLevel:idx=>bars[idx]?.level||1,
          barAnchor:idx=>spaceBeats[idx],
          finish:!falling&&Boolean(bar?.isFinish),
          hasRest:!falling&&Boolean(bar?.hasRestAfter||(bar?.level||1)>=6),
          barRest:idx=>!falling&&Boolean(bars[idx]?.hasRestAfter||(bars[idx]?.level||0)>=6),
          barFinish:idx=>!falling&&Boolean(bars[idx]?.isFinish),
          typing:!falling&&Boolean(bar&&bar.cursor>0&&!bar.resolved),
          combo:stats.combo,
          perfect:stats.perfect,
          beatUp:Boolean(falling),
          dir:lastArrowDir,
          dirAt:lastArrowAt,
        };
      },
      getPeerStats: () => peerStats,
      getBars: () => (falling ? falling.notes : bars),
    };
  }

  JH.Game = {
    WINDOWS, AUDITION_PERFECT, perfectLabel, challenges, challengeProgress,
    JUDGE_META,
    SCORING_MODES,
    ARROWS,
    DIRS_4K,
    DIRS_8K,
    mapKeyboardEventToAction,
    classifyTimingDelta,
    computeAccuracy,
    generateBeatRushBars, auditionSchedule,
    applyJudgementToStats, beatTier,
    createBeatRushSession,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = JH.Game;
  }
})(typeof window !== 'undefined' ? window : globalThis);

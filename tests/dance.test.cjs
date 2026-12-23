const test = require('node:test');
const assert = require('node:assert/strict');
const THREE = require('../assets/three.min.js');

// Minimal DOM & localStorage shim for headless Node testing
const store = new Map();
global.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  clear: () => store.clear(),
};

function makeEl(tag) {
  const el = {
    tagName: String(tag).toUpperCase(),
    className: '',
    dataset: {},
    style: { setProperty() {} },
    children: [],
    textContent: '',
    disabled: false,
    value: '0',
    isConnected: false,
    classList: {
      _s: new Set(),
      add(c) { this._s.add(c); },
      remove(c) { this._s.delete(c); },
      toggle(c, on) { if (on) this._s.add(c); else this._s.delete(c); },
      contains(c) { return this._s.has(c); },
    },
    append(...nodes) {
      for (const n of nodes) {
        if (typeof n === 'object' && n) this.children.push(n);
      }
    },
    replaceChildren() { this.children.length = 0; },
    addEventListener(ev, fn) { this['_on_' + ev] = fn; },
    showModal() { this.open = true; },
    close() { this.open = false; this._on_close?.(); },
    remove() { this.open = false; },
    getContext() { return null; },
  };
  return el;
}

global.document = {
  hidden: false,
  body: makeEl('body'),
  createElement: (tag) => makeEl(tag),
  querySelector: () => null,
};
global.window = global;
global.window.JamHero = {};
global.window.THREE = THREE;

require('../assets/dance.js');
const Dance = global.window.JamHero.Dance;

function assertFiniteTree(root) {
  let meshCount = 0;
  root.traverse((obj) => {
    for (const v of [obj.position.x, obj.position.y, obj.position.z, obj.rotation.x, obj.rotation.y, obj.rotation.z]) {
      assert.ok(Number.isFinite(v), `Non-finite transform on node`);
    }
    if (obj.isMesh) {
      meshCount++;
      const pos = obj.geometry.attributes.position;
      const norm = obj.geometry.attributes.normal;
      assert.ok(pos && pos.count > 0, 'Mesh must have vertices');
      assert.ok(norm && norm.count === pos.count, 'Mesh must have normals');
      for (let i = 0; i < Math.min(40, pos.array.length); i++) {
        assert.ok(Number.isFinite(pos.array[i]), 'Vertex coordinate must be finite');
        assert.ok(Number.isFinite(norm.array[i]), 'Vertex normal must be finite');
      }
    }
  });
  assert.ok(meshCount >= 4, 'Character should have batched joint meshes');
}

test('clean() normalizes legacy 8-int, 9-int, and V5 10-int (with Signature School look[9]) arrays', () => {
  Dance.init('unit-1');
  assert.deepEqual(Dance.clean(null), [0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
  // Legacy 8-int array maps hairColor (index 8) from style (index 3) and defaults school (index 9) to 0
  assert.deepEqual(Dance.clean([0, 2, 1, 3, 2, 1, 2, 0]), [0, 2, 1, 3, 2, 1, 2, 0, 3, 1]);
  // 9-int array upgrades cleanly to 10-int with school = 0
  assert.deepEqual(Dance.clean([1, 3, 4, 6, 8, 5, 4, 6, 7]), [1, 3, 4, 6, 8, 5, 4, 6, 7, 1]);
  // Full 10-int V5 array preserves Signature School (e.g. 1 = Breaking, 7 = K-Pop, 9 = Acrobatics)
  assert.deepEqual(Dance.clean([0, 1, 2, 3, 4, 5, 2, 1, 3, 7]), [0, 1, 2, 3, 4, 5, 2, 1, 3, 7]);
  // Out-of-bounds clamp to 0
  assert.deepEqual(Dance.clean([1, 99, -2, 99, 99, 99, 99, 99, 99, 99]), [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
});

test('all Female (Shop Đồ Nữ) and Male (Shop Đồ Nam) 3D garments & accessories build valid geometries', () => {
  assert.equal(Dance.CATALOG.length, 2);
  assert.equal(Dance.DANCE_SCHOOLS.length, 10, 'Must expose Auto (0) + 9 Dance Schools (1..9)');
  assert.equal(Dance.FINISH_MOVES.length, 3, 'Must expose 3 Finish Move variants');
  assert.equal(Dance.PHRASE_META.length, 54, 'Must expose 54 atomic 4-beat phrases (108 L/R blocks)');

  const scene = new THREE.Scene();
  for (let gender = 0; gender <= 1; gender++) {
    const cat = Dance.CATALOG[gender];
    const maxLen = Math.max(cat.hair.length, cat.top.length, cat.bottom.length, cat.shoe.length, cat.extra.length);
    for (let i = 0; i < maxLen; i++) {
      const look = Dance.clean([
        gender,
        i % 5,
        i % 6,
        i % cat.hair.length,
        i % cat.top.length,
        i % cat.bottom.length,
        i % cat.shoe.length,
        i % cat.extra.length,
        i % 8,
        i % 10,
      ]);
      const d = Dance.model(scene, look);
      assertFiniteTree(d.root);
      scene.remove(d.root);
    }
  }
});

test('all 54 phrases x L/R (108 variants) + 3 Finish Moves animate smoothly with zero floor penetration (minWorldY >= -0.02)', () => {
  assert.equal(Dance.DANCE_MOVES.length, 58, 'Should expose Auto + 54 phrases + 3 Finish Moves');
  const scene = new THREE.Scene();
  const fem = Dance.model(scene, [0, 1, 2, 0, 1, 0, 2, 6, 1, 7]); // Female w/ skirt + twintails + wings
  const male = Dance.model(scene, [1, 2, 0, 6, 6, 0, 1, 7, 6, 1]); // Male w/ samurai bun + armor + halo

  // Sweep every phrase (1..54) across L (0..4) & R (4..8) and every Finish (55..57) across normal & high BPM!
  for (let moveId = 0; moveId < Dance.DANCE_MOVES.length; moveId++) {
    for (const bpm of [122, 158]) {
      for (const b of [0, 0.45, 1.35, 2.45, 3.55, 4.35, 5.65]) {
        fem.move(b, 8, { kind: 'P', chain: 6, t: 0.3 }, 0, { demo: true, moveId, bpm });
        male.move(b, 8, { kind: 'P', chain: 6, t: 0.3 }, 0, { demo: true, moveId, bpm });
        assertFiniteTree(fem.root);
        assertFiniteTree(male.root);
        assert.ok(fem.lastDebug.minWorldY >= -0.02, `Female floor penetration on moveId=${moveId} b=${b}: ${fem.lastDebug.minWorldY}`);
        assert.ok(male.lastDebug.minWorldY >= -0.02, `Male floor penetration on moveId=${moveId} b=${b}: ${male.lastDebug.minWorldY}`);
      }
    }
  }
});

test('Option C Choreographer enforces 70/20/10 Signature School, <=3 consecutive school streak, 0 repeats in 10 turns & 3-Finish shuffle-bag', () => {
  const scene = new THREE.Scene();
  // Create a Breaking specialist (look[9] = 1)
  const bboy = Dance.model(scene, [1, 1, 0, 0, 0, 0, 0, 0, 0, 1]);

  const schoolsUsed = [];
  const combosUsed = [];
  for (let turn = 0; turn < 28; turn++) {
    const lv = turn < 6 ? (turn % 5) + 1 : 6 + (turn % 4);
    const snapB = turn * 8;
    bboy.move(snapB + 1.2, lv, { kind: 'P', chain: turn % 12, b: snapB, snapBeat: snapB, moveTurn: turn, longCycle: lv >= 6 }, 0, { seed: 4242, bpm: 128 });
    schoolsUsed.push(bboy.lastDebug.school);
    combosUsed.push(bboy.lastDebug.comboKey);
  }

  // 1. Signature school (Breaking = 1) is the clear primary identity (~45%..85%), yet cross-school variety also appears!
  const breakingCount = schoolsUsed.filter((s) => s === 1).length;
  assert.ok(breakingCount >= 11 && breakingCount <= 23, `Expected Breaking to lead Option C mix (got ${breakingCount}/28)`);
  assert.ok(new Set(schoolsUsed).size >= 3, 'Option C must weave in compatible family / cross-school accents');

  // 2. Never exceed 3 consecutive turns of the same school!
  let streak = 1, maxStreak = 1;
  for (let i = 1; i < schoolsUsed.length; i++) {
    streak = schoolsUsed[i] === schoolsUsed[i - 1] ? streak + 1 : 1;
    if (streak > maxStreak) maxStreak = streak;
  }
  assert.ok(maxStreak <= 3, `Consecutive same-school turns must be <= 3, got ${maxStreak} (${schoolsUsed.join(',')})`);

  // 3. Zero repeated combos inside any 10-turn window!
  for (let i = 0; i < combosUsed.length; i++) {
    for (let j = Math.max(0, i - 9); j < i; j++) {
      assert.notEqual(combosUsed[i], combosUsed[j], `Combo ${combosUsed[i]} repeated at turns ${j} and ${i} (<10 turns apart)`);
    }
  }

  // 4. 3-Finish Move Shuffle-Bag: every group of 3 Finish triggers uses all 3 variants {1, 2, 3} before repeating!
  const finishes = [];
  for (let fTurn = 0; fTurn < 9; fTurn++) {
    const fx = { kind: 'F', chain: 8, b: fTurn * 16, snapBeat: fTurn * 16, moveTurn: 100 + fTurn, longCycle: true };
    bboy.move(fTurn * 16 + 1.5, 9, fx, 0, { seed: 4242, bpm: 128 });
    finishes.push(bboy.lastDebug.finishVariant);
  }
  assert.deepEqual([...finishes.slice(0, 3)].sort(), [1, 2, 3], 'First 3 Finishes must use all 3 variants');
  assert.deepEqual([...finishes.slice(3, 6)].sort(), [1, 2, 3], 'Second 3 Finishes must use all 3 variants');
  assert.deepEqual([...finishes.slice(6, 9)].sort(), [1, 2, 3], 'Third 3 Finishes must use all 3 variants');
});

test('Finish Move strictly follows 4-beat input + 4-beat Finish showcase, Stage Spotlight/Zoom/Flash on success, Stumble on Miss, and Perfect x10+ Spotlight', () => {
  const Game = require('../assets/game.js');
  const { bars, beatSec } = Game.generateBeatRushBars({ bpm: 120, duration: 240, keyMode: 4 });
  const finIdx = bars.findIndex((b) => b.isFinish);
  assert.ok(finIdx > 0, 'Beat Rush schedule must include Finish Move');
  const finBar = bars[finIdx];

  // Verify exact Beat Rush Finish Move 4-beat input + 4-beat showcase bar geometry!
  assert.equal(finBar.isFinish, true, 'Finish bar must set isFinish = true (enabling 1 red reverse arrow in prepareRed)');
  assert.equal(finBar.arrows.length, 9, 'Finish Move must have 9 arrows');
  assert.ok(Math.abs((finBar.playEndTime - finBar.startTime) / beatSec - 4) < 1e-6, 'Finish input turn must be exactly 4 beats');
  assert.ok(Math.abs((finBar.endTime - finBar.playEndTime) / beatSec - 4) < 1e-6, 'Finish rest showcase must be exactly 4 beats');

  let rafCb = null, renderedScene = null;
  global.requestAnimationFrame = (fn) => { rafCb = fn; return 1; };
  global.cancelAnimationFrame = () => { rafCb = null; };
  global.devicePixelRatio = 1;
  global.matchMedia = () => ({ matches: false });
  const OrigWebGL = THREE.WebGLRenderer;
  let renderedCam = null;
  THREE.WebGLRenderer = function MockRenderer() {
    this.domElement = makeEl('canvas');
    this.setPixelRatio = () => {};
    this.setSize = () => {};
    this.render = (sc, cam) => { renderedScene = sc; renderedCam = cam; };
  };

  try {
    let curBeat = 0, curBar = finBar, curPerfect = 0;
    const host = makeEl('div');
    host.isConnected = true;
    host.clientWidth = 600;
    host.clientHeight = 360;
    const onHit = Dance.show(host, {
      players: () => [{ id: 'me', look: [0, 1, 0, 0, 0, 0, 0, 0, 1, 7] }],
      session: () => ({
        beat: curBeat,
        bpm: 120,
        seed: 77,
        perfect: curPerfect,
        level: curBar.level,
        finish: Boolean(curBar.isFinish),
        hasRest: Boolean(curBar.hasRestAfter || curBar.level >= 6),
        barRest: (i) => Boolean(bars[i]?.hasRestAfter || (bars[i]?.level || 0) >= 6),
        barFinish: (i) => Boolean(bars[i]?.isFinish),
      }),
    });

    // A. Hit Finish successfully on Beat 4 (spaceTargetTime):
    const snapB = Math.round(finBar.spaceTargetTime / beatSec);
    curBeat = snapB;
    onHit('me', { t: 'H', b: finBar.id, j: 'P', c: 25, p: 4 });

    // During 4-beat Finish showcase (el = 2.0 & Beat 4 Flash el = 3.1): Spotlight ON + Camera Zoom > 1!
    curBeat = snapB + 2.0;
    rafCb(100);
    curBeat = snapB + 3.1;
    rafCb(150);
    assert.ok(renderedCam.zoom > 1.05, `Camera should zoom in during 4-beat Finish showcase (got ${renderedCam.zoom})`);
    let visibleCones = 0;
    renderedScene.traverse((o) => { if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.parent?.visible) visibleCones++; });
    assert.ok(visibleCones >= 1, 'Stage spotlight cone must illuminate dancer during 4-beat Finish showcase');

    // After 4-beat Finish showcase ends (el = 5.5, during next turn's input): Finish spotlight & zoom turn OFF (when Perfect < 10), while dancer keeps grooving!
    curBeat = snapB + 5.5;
    for (let step = 0; step < 12; step++) rafCb(200 + step * 40);
    assert.ok(renderedCam.zoom < 1.04, `Camera should ease back to 1.0 after 4-beat Finish showcase (got ${renderedCam.zoom})`);

    // B. Perfect x10+ exclusive spotlight: when 11 consecutive Perfects on an Audition bar, Spotlight turns ON!
    curBar = bars[finIdx + 1];
    const nextSnap = Math.round(curBar.spaceTargetTime / beatSec);
    curBeat = nextSnap;
    curPerfect = 11;
    onHit('me', { t: 'H', b: curBar.id, j: 'P', c: 36, p: 11 });
    curBeat = nextSnap + 1.5;
    rafCb(800);
    visibleCones = 0;
    renderedScene.traverse((o) => { if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.parent?.visible) visibleCones++; });
    assert.ok(visibleCones >= 1, 'Perfect x10+ streak must activate personal 3D Stage Spotlight');

    // C. Miss on Finish Move: stumble ('MF') with ZERO spotlight & ZERO zoom!
    curBar = finBar;
    curPerfect = 0;
    curBeat = snapB + 32;
    onHit('me', { t: 'M', b: finBar.id, j: 'M', c: 0, p: 0 });
    curBeat = snapB + 33;
    for (let step = 0; step < 10; step++) rafCb(1000 + step * 40);
    visibleCones = 0;
    renderedScene.traverse((o) => { if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.parent?.visible) visibleCones++; });
    assert.equal(visibleCones, 0, 'Missed Finish Move must NOT trigger Finish spotlight');
    assert.ok(renderedCam.zoom < 1.02, 'Missed Finish Move must NOT zoom camera');

    Dance.stop();
  } finally {
    THREE.WebGLRenderer = OrigWebGL;
  }
});

test('init, reward, and separated Female/Male storage migration persist 10-int looks cleanly', () => {
  store.clear();
  localStorage.setItem(
    'jamhero_dance_v1_sep-test',
    JSON.stringify({
      look: [1, 2, 1, 1, 0, 0, 0, 0],
      coins: 500,
      owned: ['4-2'],
    })
  );
  Dance.init('sep-test');
  assert.deepEqual(Dance.look(), [1, 2, 1, 1, 0, 0, 0, 0, 1, 1]);
  const earned = Dance.reward({ counts: [15, 6, 3, 0, 0] });
  assert.ok(earned > 0 && earned <= 180);
});

test('v4/v5 SkinnedMesh + Skeleton rig, 1024x1024 UV Garment Atlas, BackSide outline, and MToon Rim-Light shader work seamlessly', () => {
  const scene = new THREE.Scene();
  const d = Dance.model(scene, [0, 0, 0, 0, 0, 0, 0, 1, 3, 7]);
  d.move(1.25, 8, { kind: 'P', chain: 4, t: 0.25 }, 0, { demo: true, moveId: 4 });
  scene.updateMatrixWorld(true);

  const skinned = [];
  d.root.traverse((o) => { if (o.isSkinnedMesh) skinned.push(o); });
  assert.equal(skinned.length, 2, 'Character must have 1 unified SkinnedMesh body + 1 unified SkinnedMesh BackSide outline');

  const body = skinned.find((m) => m.material.side !== THREE.BackSide);
  const outline = skinned.find((m) => m.material.side === THREE.BackSide);
  assert.ok(body && outline, 'Must include both front-side MToon body and BackSide outline SkinnedMesh');
  assert.ok(body.skeleton.bones.length >= 16, 'Humanoid skeleton must bind >= 16 bones');
  assert.equal(body.material.map.image.width, 1024);
  assert.equal(body.material.map.image.height, 1024);

  const mockShader = { fragmentShader: THREE.ShaderLib.toon.fragmentShader };
  body.material.onBeforeCompile(mockShader);
  assert.ok(mockShader.fragmentShader.includes('rimMToon'), 'MToon rim light GLSL must be injected');
});

test('Level 6..9 & Finish Move sustain non-stop 8-beat choreography across the 4-beat rest measure and next arrow bar', () => {
  // Load a fresh renderer closure for this test's independent RAF and WebGL mocks.
  delete require.cache[require.resolve('../assets/dance.js')];
  require('../assets/dance.js');
  const Dance = global.window.JamHero.Dance;
  Dance.init('rest-test');
  const Game = require('../assets/game.js');
  const { bars, beatSec } = Game.generateBeatRushBars({ bpm: 120, duration: 240, keyMode: 4 });
  const lv6Idx = bars.findIndex((b) => b.level === 6);
  assert.ok(lv6Idx > 0, 'Schedule must reach Level 6');

  // Verify every single choreography 1..18 evolves across 8 beats (Beats 0..4 Part A != Beats 4..8 Part B/Climax)
  const scene = new THREE.Scene();
  const dancer = Dance.model(scene, [0, 1, 0, 0, 0, 0, 0, 0, 1]);
  const snapPose = (mv, beat) => {
    dancer.move(beat, 8, null, 0, { demo: true, moveId: mv });
    const out = [];
    dancer.root.traverse((o) => {
      if (o.isBone || o.isGroup) out.push(+o.rotation.x.toFixed(3), +o.rotation.y.toFixed(3), +o.rotation.z.toFixed(3), +o.position.x.toFixed(3), +o.position.y.toFixed(3));
    });
    return out.join(',');
  };
  for (let mv = 1; mv <= 18; mv++) {
    const pFirstHalf = snapPose(mv, 1.35);
    const pSecondHalf = snapPose(mv, 5.35);
    const pClimax = snapPose(mv, 6.85);
    assert.ok(
      pFirstHalf !== pSecondHalf || pFirstHalf !== pClimax,
      `Move #${mv} must have distinct 8-beat second-half/climax choreography`
    );
  }

  // Mock WebGLRenderer + RAF to verify show() hit lifecycle across Lv5 -> Lv6..9 -> Finish -> Lv6
  let rafCb = null, renderedScene = null;
  global.requestAnimationFrame = (fn) => { rafCb = fn; return 1; };
  global.cancelAnimationFrame = () => { rafCb = null; };
  global.devicePixelRatio = 1;
  global.matchMedia = () => ({ matches: false });
  const OrigWebGL = THREE.WebGLRenderer;
  THREE.WebGLRenderer = function MockRenderer() {
    this.domElement = makeEl('canvas');
    this.setPixelRatio = () => {};
    this.setSize = () => {};
    this.render = (sc) => { renderedScene = sc; };
  };

  try {
    let curBeat = 0, curBar = bars[0];
    const host = makeEl('div');
    host.isConnected = true;
    host.clientWidth = 600;
    host.clientHeight = 360;
    const onHit = Dance.show(host, {
      players: () => [{ id: 'me', look: [0, 1, 0, 0, 0, 0, 0, 0, 1] }],
      session: () => ({
        beat: curBeat,
        level: curBar.level,
        finish: Boolean(curBar.isFinish),
        hasRest: Boolean(curBar.hasRestAfter || curBar.level >= 6),
        barRest: (i) => Boolean(bars[i]?.hasRestAfter || (bars[i]?.level || 0) >= 6),
        barFinish: (i) => Boolean(bars[i]?.isFinish),
      }),
    });
    assert.equal(typeof onHit, 'function');

    const slice = bars.slice(lv6Idx - 1, Math.min(bars.length, lv6Idx + 23));
    let clockMs = 100;
    for (let k = 0; k < slice.length - 1; k++) {
      curBar = slice[k];
      const nextBar = slice[k + 1];
      const jitter = k % 2 === 0 ? -0.28 : 0.28;
      const hitBeat = curBar.spaceTargetTime / beatSec + jitter;
      const nextHitBeat = nextBar.spaceTargetTime / beatSec + (k % 2 === 0 ? 0.28 : -0.28);
      curBeat = hitBeat;
      onHit('me', { t: 'H', b: curBar.id, j: 'P', c: k + 10, p: k + 5 });

      for (let b = hitBeat + 0.25; b <= nextHitBeat; b += 0.5) {
        curBeat = b;
        clockMs += 40;
        rafCb(clockMs);
        let foundIdle = false;
        renderedScene.traverse((o) => {
          if ((o.isBone || o.isGroup) && Math.abs(o.rotation.z - -1.42) < 1e-4) foundIdle = true;
        });
        assert.equal(foundIdle, false, `Dancer dropped to idle at beat ${b.toFixed(2)} (level ${curBar.level})`);
      }
    }
    Dance.stop();
  } finally {
    THREE.WebGLRenderer = OrigWebGL;
  }
});

test('v4 SkinnedMesh + Skeleton rig, 1024x1024 UV Garment Atlas, BackSide outline, and MToon Rim-Light shader work seamlessly', () => {
  const scene = new THREE.Scene();
  const d = Dance.model(scene, [0, 0, 0, 0, 0, 0, 0, 1, 3]);
  d.move(1.25, 8, { kind: 'P', chain: 4, t: 0.25 }, 0, { demo: true, moveId: 4 });
  scene.updateMatrixWorld(true);

  const skinned = [];
  d.root.traverse((o) => { if (o.isSkinnedMesh) skinned.push(o); });
  assert.equal(skinned.length, 2, 'Character must have 1 unified SkinnedMesh body + 1 unified SkinnedMesh BackSide outline');

  const body = skinned.find((m) => m.material.side !== THREE.BackSide);
  const outline = skinned.find((m) => m.material.side === THREE.BackSide);
  assert.ok(body && outline, 'Must include both front-side MToon body and BackSide outline SkinnedMesh');
  assert.ok(body.skeleton.bones.length >= 16, 'Humanoid skeleton must bind >= 16 bones');
  assert.equal(body.material.map.image.width, 1024);
  assert.equal(body.material.map.image.height, 1024);

  // Verify MToon Fresnel rim-light shader injection compiles cleanly
  const mockShader = { fragmentShader: THREE.ShaderLib.toon.fragmentShader };
  body.material.onBeforeCompile(mockShader);
  assert.ok(mockShader.fragmentShader.includes('rimMToon'), 'MToon rim light GLSL must be injected');

  // Verify multi-bone smooth skinWeight normalization & CPU applyBoneTransform deformation
  const sw = body.geometry.attributes.skinWeight;
  let multiBoneVerts = 0;
  const v = new THREE.Vector3();
  body.skeleton.update();
  for (let i = 0; i < sw.count; i++) {
    const sum = sw.getX(i) + sw.getY(i) + sw.getZ(i) + sw.getW(i);
    assert.ok(Math.abs(sum - 1) < 1e-3, `Vertex ${i} skinWeight sum must equal 1 (got ${sum})`);
    const nonZero = [sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)].filter((w) => w > 0.05).length;
    if (nonZero >= 2) multiBoneVerts++;
    if (i % 50 === 0) {
      v.fromBufferAttribute(body.geometry.attributes.position, i);
      body.applyBoneTransform(i, v);
      assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z));
    }
  }
  assert.ok(multiBoneVerts > 400, `Expected >400 smoothly blended joint vertices across shoulders/elbows/waist/hips/knees, got ${multiBoneVerts}`);
});

test("Exclusive 'like JENNIE' choreography activates automatically by song, syncs room dancers across 261 beats with minWorldY >= -0.02, and supports Shop preview & Finish Finale", () => {
  assert.equal(Dance.isExclusiveSong({ id: 'library-like-jennie', title: 'like JENNIE' }), 'like-jennie');
  assert.equal(Dance.isExclusiveSong({ songTitle: "[Kpop] JENNIE 'Like Jennie' Mirror" }), 'like-jennie');
  assert.equal(Dance.isExclusiveSong({ id: 'library-rasputin', title: 'Rasputin' }), null);
  assert.ok(Array.isArray(Dance.EXCLUSIVE_MOVES) && Dance.EXCLUSIVE_MOVES.some((e) => e.moveId === 58 && e.key === 'like-jennie'));

  const scene = new THREE.Scene();
  // Two dancers with completely different signature schools (Breaking = 1 vs Waacking = 8)
  const fem = Dance.model(scene, [0, 0, 1, 7, 6, 2, 0, 1, 0, 8]);
  const male = Dance.model(scene, [1, 1, 0, 0, 0, 0, 0, 1, 0, 1]);

  const seenSegments = new Set();
  for (let sb = 0; sb <= 261; sb += 0.25) {
    const state = { songId: 'library-like-jennie', songTitle: 'like JENNIE', songBeat: sb, bpm: 130 };
    fem.move(sb, 7, { kind: 'P', chain: 5, b: Math.floor(sb / 4) * 4, snapBeat: Math.floor(sb / 4) * 4 }, 0, state);
    male.move(sb, 7, { kind: 'P', chain: 2, b: Math.floor(sb / 4) * 4, snapBeat: Math.floor(sb / 4) * 4 }, 0, state);
    assertFiniteTree(fem.root);
    assertFiniteTree(male.root);
    assert.equal(fem.lastDebug.exclusive, 'like-jennie');
    assert.equal(fem.lastDebug.comboKey, male.lastDebug.comboKey, `Room dancers must synchronize onto identical 'like JENNIE' segment at beat ${sb}`);
    assert.ok(fem.lastDebug.minWorldY >= -0.02, `Female floor penetration at like JENNIE beat ${sb}: ${fem.lastDebug.minWorldY}`);
    assert.ok(male.lastDebug.minWorldY >= -0.02, `Male floor penetration at like JENNIE beat ${sb}: ${male.lastDebug.minWorldY}`);
    seenSegments.add(fem.lastDebug.comboKey);
  }
  assert.ok(seenSegments.size >= 40, `Expected >= 40 distinct choreographed sections across full song, got ${seenSegments.size}`);

  // Verify 4-beat 'like JENNIE' Queen Finish Finale (finishVariant === 4) & seamless rejoin at el >= 4.65
  const finFx = { kind: 'F', chain: 9, b: 120, snapBeat: 120, moveTurn: 15, longCycle: true };
  for (const el of [0.3, 1.4, 2.5, 3.5, 4.3, 5.2]) {
    fem.move(120 + el, 9, finFx, 0, { songId: 'library-like-jennie', songBeat: 120 + el, bpm: 130 });
    assertFiniteTree(fem.root);
    assert.equal(fem.lastDebug.finishVariant, 4);
    assert.ok(fem.lastDebug.minWorldY >= -0.02);
  }

  // Verify Shop preview (moveId === 58)
  fem.move(12.5, 8, { kind: 'P', chain: 4, t: 0.2 }, 0, { demo: true, moveId: 58, bpm: 130 });
  assert.equal(fem.lastDebug.exclusive, 'like-jennie');
  assertFiniteTree(fem.root);
});

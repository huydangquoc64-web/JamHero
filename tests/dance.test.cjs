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
    getContext() { return null; }, // CanvasTexture graceful path in headless Node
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

test('clean() normalizes legacy 8-int looks, 9-int Female/Male looks, and out-of-range indices', () => {
  Dance.init('unit-1');
  assert.deepEqual(Dance.clean(null), [0, 0, 0, 0, 0, 0, 0, 0, 0]);
  // Legacy 8-int array maps hairColor (index 8) from legacy style (index 3)
  assert.deepEqual(Dance.clean([0, 2, 1, 3, 2, 1, 2, 0]), [0, 2, 1, 3, 2, 1, 2, 0, 3]);
  // Male 9-int array
  assert.deepEqual(Dance.clean([1, 3, 4, 6, 8, 5, 4, 6, 7]), [1, 3, 4, 6, 8, 5, 4, 6, 7]);
  // Out-of-bounds clamp to 0
  assert.deepEqual(Dance.clean([1, 99, -2, 99, 99, 99, 99, 99, 99]), [1, 0, 0, 0, 0, 0, 0, 0, 0]);
});

test('all Female (Shop Đồ Nữ) and Male (Shop Đồ Nam) 3D hairstyles, tops, bottoms, shoes & accessories build valid geometries', () => {
  assert.equal(Dance.CATALOG.length, 2);
  assert.equal(Dance.CATALOG[0].label, 'Shop Đồ Nữ');
  assert.equal(Dance.CATALOG[1].label, 'Shop Đồ Nam');
  // Verify catalogs are genuinely distinct between Female and Male
  assert.notDeepEqual(
    Dance.CATALOG[0].top.map((r) => r[0]),
    Dance.CATALOG[1].top.map((r) => r[0])
  );
  assert.notDeepEqual(
    Dance.CATALOG[0].hair.map((r) => r[0]),
    Dance.CATALOG[1].hair.map((r) => r[0])
  );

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
      ]);
      const d = Dance.model(scene, look);
      assertFiniteTree(d.root);
      scene.remove(d.root);
    }
  }
});

test('all 18+ dance moves + Finish spin + Miss stumble + Typing groove + Podium poses animate smoothly without NaN', () => {
  assert.equal(Dance.DANCE_MOVES.length, 19, 'Should expose Auto Mix + 18 distinct dance moves');
  const scene = new THREE.Scene();
  const fem = Dance.model(scene, [0, 1, 2, 0, 1, 0, 2, 6, 1]); // Female with wings + skirt + twintails
  const male = Dance.model(scene, [1, 2, 0, 6, 6, 0, 1, 7, 6]); // Male with samurai bun + cyber armor + halo

  for (let moveId = 0; moveId < Dance.DANCE_MOVES.length; moveId++) {
    for (const b of [-2.75, 0, 0.2, 1.5, 3.9, 4.15, 7.75]) {
      fem.move(b, 8, { kind: 'P', chain: 5, t: 0.3 }, 0, { demo: true, moveId });
      male.move(b, 8, { kind: 'P', chain: 5, t: 0.3 }, 0, { demo: true, moveId });
      assertFiniteTree(fem.root);
      assertFiniteTree(male.root);
    }
  }
  // Finish spin, Miss stumble, Typing groove, Directional tap, Winner & Runner-up poses
  fem.move(2.4, 9, { kind: 'F', chain: 6, t: 0.5 }, 0, { finish: true });
  male.move(1.1, 4, { kind: 'M', chain: 0, t: 0.4 }, 0, {});
  fem.move(3.2, 5, null, 0, { typing: true, dir: 'LEFT', dirAt: performance.now() });
  fem.move(5.0, 7, null, 1, {});
  male.move(5.0, 7, null, 2, {});
  assertFiniteTree(fem.root);
  assertFiniteTree(male.root);
});

test('init, reward, and separated Female/Male storage migration persist independent looks cleanly', () => {
  store.clear();
  localStorage.setItem(
    'jamhero_dance_v1_sep-test',
    JSON.stringify({
      look: [1, 2, 1, 1, 0, 0, 0, 0], // legacy 8-int male look
      coins: 500,
      owned: ['4-2'], // legacy owned key
    })
  );
  Dance.init('sep-test');
  assert.deepEqual(Dance.look(), [1, 2, 1, 1, 0, 0, 0, 0, 1]);
  const earned = Dance.reward({ counts: [15, 6, 3, 0, 0] });
  assert.ok(earned > 0 && earned <= 180);
});

test('Level 6..9 & Finish Move sustain non-stop 8-beat choreography across the 4-beat rest measure and next arrow bar', () => {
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

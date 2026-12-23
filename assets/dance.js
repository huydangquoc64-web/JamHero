(function (J, T) {
  'use strict';
  const tr = globalThis.JamHeroI18n?.text || (s => s);
  const pi = Math.PI, sin = Math.sin, cos = Math.cos;
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mod = (x, m) => ((x % m) + m) % m;
  const smooth = (t) => {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  };
  // Snappy dance beat curve: accelerates briskly into the beat and holds with subtle groove
  const snapWave = (ph) => {
    const s = sin(ph);
    return Math.sign(s) * Math.pow(Math.abs(s), 0.68);
  };

  // ============================================================================
  // 1. SHARED TRAITS & STRICTLY SEPARATED FEMALE (0) / MALE (1) CATALOGS
  // look array (9 ints): [gender, skin, iris, hairStyle, top, bottom, shoe, extra, hairColor]
  // ============================================================================
  const SHARED = {
    skin: [
      ['Trắng sứ', '#ffe0ce', 0],
      ['Hồng đào', '#ffcbb2', 0],
      ['Mật ong', '#e3aa84', 0],
      ['Nâu ấm', '#be805e', 0],
      ['Ca cao', '#935943', 0],
    ],
    iris: [
      ['Biển xanh', '#24a8e8', 0],
      ['Hổ phách', '#e0822d', 0],
      ['Thạch anh tím', '#9d5ce8', 0],
      ['Ngọc lục bảo', '#1ad6b2', 0],
      ['Hồng Ruby', '#ff4d94', 40],
      ['Bạc Ngân hà', '#7e9ce0', 40],
    ],
    hairColor: [
      ['Đêm tím', '#342e5c', '#8e84d6', '#211c3d', 0],
      ['Hồng anh đào', '#ff6b98', '#ffd6e4', '#b8396a', 0],
      ['Bạc hà Cyber', '#28d1c8', '#b8fff9', '#16787d', 0],
      ['Bạch kim', '#dcd8ff', '#ffffff', '#948ec2', 0],
      ['Đỏ Ruby', '#dc2b4e', '#ff9ebb', '#7d1630', 60],
      ['Nâu Trà sữa', '#8f5f49', '#deb292', '#543426', 60],
      ['Xanh Tinh vân', '#2f62ff', '#94c8ff', '#1a328a', 60],
      ['Vàng Ánh kim', '#f5be36', '#fff3b8', '#a87318', 60],
    ],
  };

  const CATALOG = [
    // ---------------------------- 0: SHOP ĐỒ NỮ ----------------------------
    {
      label: 'Shop Đồ Nữ',
      short: 'Nữ',
      badge: '♀ Boutique Nữ',
      tabs: ['Kiểu tóc', 'Màu tóc', 'Áo Nữ', 'Váy · Quần', 'Giày Nữ', 'Phụ kiện Nữ', 'Màu mắt', 'Làn da'],
      hair: [
        ['Tóc đôi Ánh sao', '#ff78a8', 0],
        ['Đuôi ngựa Idol', '#5ce1e6', 0],
        ['Hime thẳng mượt', '#9b7bff', 90],
        ['Bob ngắn năng động', '#ff9e64', 80],
        ['Búi đôi Na Tra', '#ff5d8f', 110],
        ['Xoăn sóng Hàn', '#f3a6ff', 120],
        ['Wolf Cut cá tính', '#64dfdf', 110],
        ['Tết bím đôi', '#ffd166', 100],
      ],
      top: [
        ['Khoác Racing Crop', '#24d8ec', '#ffffff', 0],
        ['Áo Thủy thủ Idol', '#fff5fa', '#ff5c92', 110],
        ['Len trễ vai Đào', '#ff85a9', '#ffe5ee', 120],
        ['Corset Cyber Neon', '#312b54', '#3ef6fc', 150],
        ['Hoodie Tai thỏ Crop', '#b983ff', '#fff5ff', 130],
        ['Blazer Nữ sinh', '#2f3b66', '#ff5c8a', 140],
        ['Áo ống Sao đêm', '#ff3b6b', '#ffd166', 130],
        ['Gile Da Đỏ Diva', '#dc264c', '#eef3ff', 150],
        ['Yếm Lễ hội Ánh kim', '#ffc442', '#9b6bff', 160],
        ['Phao ngắn Y2K', '#7bf1a8', '#ffffff', 140],
      ],
      bottom: [
        ['Chân váy Xếp ly', '#3c3b64', '#ff6495', 0],
        ['Váy xòe Tầng Idol', '#ff6b9d', '#fff5fb', 120],
        ['Cargo Túi hộp Nữ', '#313659', '#3bf4fb', 110],
        ['Short Jeans + Tất đùi', '#4676c4', '#272946', 110],
        ['Quần ống loe Y2K', '#362e5c', '#ff99c8', 130],
        ['Váy chữ A Khóa kéo', '#2a2c48', '#d8e2ff', 120],
        ['Jogger Phản quang', '#eaeeff', '#16d6eb', 100],
        ['Váy Bút chì Xẻ tà', '#7b2cbf', '#ffd166', 130],
      ],
      shoe: [
        ['Sneaker Đế xuồng Cloud', '#eef4ff', '#64f2e0', 0],
        ['Bốt Chiến binh Cao cổ', '#292b45', '#ff5d8f', 110],
        ['Giày Mary Jane Idol', '#2e223d', '#ff85a9', 90],
        ['Sneaker Laser Neon', '#283258', '#80ff95', 120],
        ['Bốt Cổ ngắn Y2K', '#fff5fb', '#ff6b9d', 100],
        ['Cao gót Pha lê', '#b8c0ff', '#ffffff', 130],
        ['Giày Skate Kẹo dâu', '#fe749c', '#fff6fb', 90],
      ],
      extra: [
        ['Tai nghe DJ Neon', '#44faff', 0],
        ['Không dùng', '#31374e', 0],
        ['Kính râm Y2K', '#ff70a6', 80],
        ['Kính Cyber Hologram', '#3bf4fb', 110],
        ['Tai mèo Phát sáng', '#ff65b3', 100],
        ['Nơ Đại Idol', '#ff477e', 90],
        ['Cánh Thiên thần Pha lê', '#a8f0ff', 220],
        ['Vòng Hào quang Sao', '#ffe066', 180],
        ['Vương miện Công chúa', '#ffd166', 160],
        ['Balo Ngôi sao Mini', '#c77dff', 140],
      ],
    },
    // ---------------------------- 1: SHOP ĐỒ NAM ----------------------------
    {
      label: 'Shop Đồ Nam',
      short: 'Nam',
      badge: '♂ Boutique Nam',
      tabs: ['Kiểu tóc', 'Màu tóc', 'Áo Nam', 'Quần Nam', 'Giày Nam', 'Phụ kiện Nam', 'Màu mắt', 'Làn da'],
      hair: [
        ['Two-Block Hàn Quốc', '#5ea8ff', 0],
        ['Tóc dựng Anime Street', '#3bf4fb', 0],
        ['Undercut Vuốt ngược', '#8d99ae', 90],
        ['Xoăn Layer Lãng tử', '#c77dff', 100],
        ['Mullet Hiện đại', '#ff6b6b', 110],
        ['Anime Bất đối xứng', '#e0e7ff', 110],
        ['Samurai Buộc nửa', '#ffd166', 120],
        ['Buzz Cut Phá cách', '#4cc9f0', 80],
      ],
      top: [
        ['Khoác Techwear Cyan', '#283352', '#36f4ff', 0],
        ['Áo Bomber Varsity', '#2d54b0', '#f6f8ff', 120],
        ['Hoodie Oversize + Xích', '#3a3460', '#c77dff', 120],
        ['Áo Khoác Da Biker', '#2a2c42', '#ff3355', 150],
        ['Suit Tổng tài Lịch lãm', '#283050', '#eef3ff', 160],
        ['Áo Bóng rổ Street', '#e62e4d', '#ffd166', 110],
        ['Giáp vai Cyber Neon', '#263358', '#56cfe1', 170],
        ['Sơ mi Khoác Layer', '#3d82ab', '#ffffff', 120],
        ['Áo Đua xe Pro Moto', '#dc1f3c', '#edf2f4', 150],
        ['Gile Phao Streetwear', '#ff9f1c', '#2e3454', 140],
      ],
      bottom: [
        ['Cargo Dây đai Tech', '#2d3350', '#36f4ff', 0],
        ['Jogger Phản quang Nam', '#292f4a', '#72efdd', 100],
        ['Jeans Ống rộng Skater', '#3d68ad', '#dce6f7', 110],
        ['Quần Âu + Xích bạc', '#282c46', '#cdd7f0', 120],
        ['Short Bóng rổ Layer', '#313758', '#ff3b5c', 100],
        ['Quần Da Moto Biker', '#272a40', '#bcc6dc', 130],
        ['Quần Dù B-Boy Rộng', '#dce2f0', '#3a86ff', 120],
        ['Quần Punk Đai chéo', '#5c1f35', '#eef3ff', 140],
      ],
      shoe: [
        ['High-Top Street Đỏ Đen', '#e63946', '#f8f9ff', 0],
        ['Sneaker Đế khí Neon', '#29355c', '#3bf4fb', 110],
        ['Bốt Chiến thuật Cổ cao', '#282c42', '#8d99ae', 120],
        ['Giày Tây Chelsea', '#2a2538', '#e0b084', 110],
        ['Giày Skate Chunky', '#353856', '#ffd166', 90],
        ['Giày Cyber Mecha', '#2c365e', '#80ff95', 130],
        ['Sneaker Trắng Minimal', '#f4f7ff', '#3a86ff', 90],
      ],
      extra: [
        ['Tai nghe Studio Pro', '#3bf4fb', 0],
        ['Không dùng', '#31374e', 0],
        ['Kính Đen Ngầu', '#252942', 80],
        ['Kính Cyber Visor', '#00f5d4', 110],
        ['Tai Sói Đêm Neon', '#4ea8de', 100],
        ['Mũ Snapback Ngược', '#e63946', 90],
        ['Cánh Điện tử Mecha', '#3bf4fb', 220],
        ['Vòng Hào quang Sao', '#ffd166', 180],
        ['Vương miện Đế vương', '#ffb703', 160],
        ['Beat-Pack Đeo lưng', '#4361ee', 140],
      ],
    },
  ];

  const TAB_TO_SLOT = [3, 8, 4, 5, 6, 7, 2, 1];

  const DANCE_MOVES = [
    '🔀 Tự động Mix (18 điệu)',
    '✨ Idol Groove Bounce',
    '🔥 Hip-Hop Street Rock',
    '☁ Slickback Trượt Không',
    '🌙 Moonwalk Cổ Điển',
    '🌊 Sóng Cơ Thể (Body Wave)',
    '👉 K-Pop Point & Whip',
    '⚡ Melbourne Shuffle',
    '🤖 Pop & Lock Tutting',
    '🐰 Y2K Hype Hop',
    '🌟 Waacking Disco Star',
    '✖ Criss-Cross Jump',
    '🌪 Xoay Pirouette & Kick',
    '👟 House Footwork',
    '💖 Thả Tim Idol ♡',
    '🕶 Cyber Matrix Lean',
    '💥 B-Boy Toprock & Drop',
    '🎵 Kick-Ball-Change',
    '👑 Super Fever Encore',
  ];

  const validIdx = (v, len) => (Number.isInteger(v) && v >= 0 && v < len ? v : 0);

  function clean(v) {
    const g = v?.[0] === 1 ? 1 : 0;
    const cat = CATALOG[g];
    const legacy8 = Array.isArray(v) && v.length === 8;
    return [
      g,
      validIdx(v?.[1], SHARED.skin.length),
      validIdx(v?.[2], SHARED.iris.length),
      validIdx(v?.[3], cat.hair.length),
      validIdx(v?.[4], cat.top.length),
      validIdx(v?.[5], cat.bottom.length),
      validIdx(v?.[6], cat.shoe.length),
      validIdx(v?.[7], cat.extra.length),
      validIdx(legacy8 ? v?.[3] : v?.[8], SHARED.hairColor.length),
    ];
  }

  function itemInfo(gender, slot, idx) {
    const cat = CATALOG[gender ? 1 : 0];
    if (slot === 1) return SHARED.skin[idx] || SHARED.skin[0];
    if (slot === 2) return SHARED.iris[idx] || SHARED.iris[0];
    if (slot === 8) {
      const h = SHARED.hairColor[idx] || SHARED.hairColor[0];
      return [h[0], h[1], h[4]];
    }
    const map = { 3: cat.hair, 4: cat.top, 5: cat.bottom, 6: cat.shoe, 7: cat.extra }[slot];
    const row = map?.[idx] || map?.[0] || ['', '#ffffff', 0];
    return [row[0], row[1], row.at(-1)];
  }

  let key = null, bag;
  function migrateOwned(rawOwned) {
    const out = new Set();
    for (const item of Array.isArray(rawOwned) ? rawOwned : []) {
      const s = String(item);
      if (s.includes(':')) out.add(s);
      else if (s.includes('-')) {
        const [k, n] = s.split('-');
        out.add(`0:${k}:${n}`);
        out.add(`1:${k}:${n}`);
      }
    }
    return [...out];
  }

  function init(id) {
    const k = 'jamhero_dance_v1_' + id;
    if (key === k) return;
    key = k;
    let a;
    try { a = JSON.parse(localStorage.getItem(key)); } catch {}
    const activeLook = clean(a?.look);
    const femLook = clean(a?.looks?.[0] ? [0, ...a.looks[0].slice(1)] : activeLook[0] === 0 ? activeLook : [0, 1, 0, 0, 0, 0, 0, 0, 1]);
    const maleLook = clean(a?.looks?.[1] ? [1, ...a.looks[1].slice(1)] : activeLook[0] === 1 ? activeLook : [1, 1, 0, 0, 0, 0, 0, 0, 0]);
    if (activeLook[0] === 0) femLook.splice(0, 9, ...activeLook);
    else maleLook.splice(0, 9, ...activeLook);
    const legacySets = Array.isArray(a?.sets) ? a.sets : [];
    bag = {
      look: activeLook,
      looks: [femLook, maleLook],
      coins: a?.coins ?? 600,
      owned: migrateOwned(a?.owned),
      setsF: Array.isArray(a?.setsF) ? a.setsF.slice(0, 4) : legacySets.filter((x) => !x || x[0] !== 1).slice(0, 4),
      setsM: Array.isArray(a?.setsM) ? a.setsM.slice(0, 4) : legacySets.filter((x) => x && x[0] === 1).slice(0, 4),
      off: !!a?.off,
    };
  }

  function save() {
    try { localStorage.setItem(key, JSON.stringify(bag)); return true; } catch { return false; }
  }

  function reward(stats) {
    const cash = Math.min(180, Math.floor(stats.counts.slice(0, 4).reduce((a, b) => a + b, 0) / 3) * 6);
    bag.coins += cash;
    save();
    return cash;
  }

  function costOf(gender, slot, idx) {
    if (slot === 0) return 0;
    const price = itemInfo(gender, slot, idx)[2] || 0;
    if (!price) return 0;
    return bag.owned.includes(`${gender}:${slot}:${idx}`) ? 0 : price;
  }

  // ============================================================================
  // 2. ANIME CEL/TOON SHADING, INVERTED-HULL OUTLINE & GEOMETRY SCULPTORS
  // ============================================================================
  let renderer, toonRamp, skinRamp;
  const geometries = {}, materials = new Map();

  function makeRamp(stops) {
    if (!T.DataTexture) return null;
    const data = new Uint8Array(stops.length * 4);
    stops.forEach(([r, g, b], i) => {
      data[i * 4] = r;
      data[i * 4 + 1] = g;
      data[i * 4 + 2] = b;
      data[i * 4 + 3] = 255;
    });
    const tex = new T.DataTexture(data, stops.length, 1);
    if (T.NearestFilter) {
      tex.minFilter = T.NearestFilter;
      tex.magFilter = T.NearestFilter;
    }
    tex.needsUpdate = true;
    return tex;
  }

  function ensureRamps() {
    if (!toonRamp) {
      toonRamp = makeRamp([
        [176, 158, 212],
        [218, 206, 238],
        [247, 245, 253],
        [255, 255, 255],
      ]);
      skinRamp = makeRamp([
        [228, 198, 210],
        [248, 238, 244],
        [255, 255, 255],
      ]);
    }
  }

  function group(p, x = 0, y = 0, z = 0) {
    const a = new T.Group();
    p.add(a);
    a.position.set(x, y, z);
    return a;
  }

  function toonMat(c, lit = true) {
    const mKey = 'toon:' + c + ':' + lit;
    if (!materials.has(mKey)) {
      ensureRamps();
      const mat = !lit
        ? new T.MeshBasicMaterial({ color: c })
        : T.MeshToonMaterial
          ? new T.MeshToonMaterial({ color: c, gradientMap: toonRamp })
          : new T.MeshPhongMaterial({ color: c, shininess: 24 });
      mat.userData = { batchable: lit };
      materials.set(mKey, mat);
    }
    return materials.get(mKey);
  }

  function mesh(p, g, c, x, y, z, w, h, d, lit = true) {
    const a = new T.Mesh(g, toonMat(c, lit));
    a.position.set(x, y, z);
    a.scale.set(w, h, d);
    p.add(a);
    return a;
  }

  function oval(p, c, ...v) {
    return mesh(p, (geometries.ball ??= new T.SphereGeometry(1, 24, 18)), c, ...v);
  }
  function box(p, c, ...v) {
    return mesh(p, (geometries.box ??= new T.BoxGeometry()), c, ...v);
  }
  function tube(p, c, x, y, z, r, h, d = r, ratio = 1, lit = true) {
    return mesh(p, (geometries['tube' + ratio] ??= new T.CylinderGeometry(ratio, 1, 1, 24)), c, x, y, z, r, h, d, lit);
  }
  function cone(p, c, x, y, z, r, h, d = r, lit = true) {
    return mesh(p, (geometries.cone ??= new T.ConeGeometry(1, 1, 20)), c, x, y, z, r, h, d, lit);
  }
  function ring(p, c, r, y, width = 0.013, lit = false) {
    const a = mesh(p, (geometries['ring' + width] ??= new T.TorusGeometry(1, width, 10, 60)), c, 0, y, 0, r, r, r, lit);
    a.rotation.x = pi / 2;
    return a;
  }
  function torus(p, c, x, y, z, r, tubeR = 0.08, lit = true) {
    return mesh(p, (geometries['tor' + tubeR] ??= new T.TorusGeometry(1, tubeR, 10, 32)), c, x, y, z, r, r, r, lit);
  }

  // UV Atlas Bands (8 horizontal strips on a 1024x1024 CanvasTexture, 128px each with 12px safe margin):
  // 0: Pure White Solid (vertexColor passthrough), 1: Hair Ombre + Angel-Ring, 2: Jacket/Top Badges & Ribbed Hem,
  // 3: Sleeve Stripes & Ribbed Cuff, 4: Tartan Plaid / Pleated Skirt, 5: Stitched Cargo / Denim Pants,
  // 6: Sheer Idol Thigh-High Stocking + Garter, 7: Cross-Laced Multi-Panel Sneaker
  const BAND_SOLID = 0, BAND_HAIR = 1, BAND_TOP = 2, BAND_SLEEVE = 3, BAND_SKIRT = 4, BAND_PANTS = 5, BAND_STOCKING = 6, BAND_SHOE = 7;

  function atlasV(band, lv) {
    const yPx = band * 128 + 12 + (1 - clamp(lv, 0, 1)) * 104;
    return 1 - yPx / 1024;
  }

  function weldRingSeamNormals(g, rowsCount, stride) {
    const nAttr = g.attributes.normal;
    if (!nAttr) return;
    const arr = nAttr.array;
    for (let i = 0; i < rowsCount; i++) {
      const a = i * stride * 3;
      const b = (i * stride + stride - 1) * 3;
      let nx = arr[a] + arr[b], ny = arr[a + 1] + arr[b + 1], nz = arr[a + 2] + arr[b + 2];
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      arr[a] = arr[b] = nx;
      arr[a + 1] = arr[b + 1] = ny;
      arr[a + 2] = arr[b + 2] = nz;
    }
    nAttr.needsUpdate = true;
  }

  // Closed elliptical loft with optional smooth pleats, integrated anime nose peak, and UV band mapping.
  function shape(parent, col, rows, segments = 28, pleats = 0, lit = true, nose = 0, uvBand = BAND_SOLID) {
    const gKey = JSON.stringify(['s4', rows, segments, pleats, nose, uvBand]);
    if (!geometries[gKey]) {
      const g = new T.BufferGeometry(), pos = [], uv = [], indices = [];
      const spanY = Math.max(1e-4, rows.at(-1)[0] - rows[0][0]);
      rows.forEach(([y, w, d, x = 0, z = 0, nPeak = 0], i) => {
        const lv = (y - rows[0][0]) / spanY;
        const vCoord = uvBand < 0 ? lv : atlasV(uvBand, lv);
        for (let j = 0; j <= segments; j++) {
          const u = j / segments, t = (u - 0.5) * 2 * pi;
          const k = 1 + pleats * cos(14 * t);
          const frontNose = (nose || nPeak) ? (nPeak || 0) * Math.pow(Math.max(0, cos(t)), 26) : 0;
          pos.push(x + sin(t) * w * k, y, z + cos(t) * d * k + frontNose);
          uv.push(uvBand === BAND_SOLID ? 0.5 : u, vCoord);
          if (i && j) {
            const b = i * (segments + 1) + j, a = b - segments - 1;
            indices.push(a - 1, a, b, b, b - 1, a - 1);
          }
        }
      });
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      weldRingSeamNormals(g, rows.length, segments + 1);
      geometries[gKey] = g;
    }
    const m = mesh(parent, geometries[gKey], uvBand > 0 ? '#ffffff' : col, 0, 0, 0, 1, 1, 1, lit);
    m.userData.uvBand = uvBand;
    return m;
  }

  // Open-front C-arc garment shell (for open jackets, blazers, bombers, overshirts, vests with real thickness & UV badges!).
  function openGarment(parent, col, rows, gapHalfAngle = 0.42, thick = 0.015, segments = 26, uvBand = BAND_SOLID) {
    const gKey = JSON.stringify(['og4', rows, gapHalfAngle, thick, segments, uvBand]);
    if (!geometries[gKey]) {
      const g = new T.BufferGeometry(), pos = [], uv = [], indices = [];
      const ringLen = (segments + 1) * 2;
      const spanY = Math.max(1e-4, rows.at(-1)[0] - rows[0][0]);
      rows.forEach(([y, w, d, x = 0, z = 0], i) => {
        const lv = (y - rows[0][0]) / spanY;
        const vOuter = atlasV(uvBand, lv);
        const vInner = atlasV(BAND_SOLID, 0.5);
        for (let j = 0; j <= segments; j++) {
          const u = j / segments;
          const t = gapHalfAngle + u * (2 * pi - 2 * gapHalfAngle);
          pos.push(x + sin(t) * w, y, z + cos(t) * d);
          uv.push(uvBand === BAND_SOLID ? 0.5 : u, vOuter);
        }
        for (let j = 0; j <= segments; j++) {
          const u = j / segments;
          const t = gapHalfAngle + u * (2 * pi - 2 * gapHalfAngle);
          pos.push(x + sin(t) * Math.max(0.01, w - thick), y, z + cos(t) * Math.max(0.01, d - thick));
          uv.push(0.5, uvBand > 0 ? atlasV(uvBand, 0.5) : vInner);
        }
        if (i > 0) {
          const cur = i * ringLen, prv = (i - 1) * ringLen;
          for (let j = 0; j < segments; j++) {
            const a0 = prv + j, a1 = prv + j + 1, b0 = cur + j, b1 = cur + j + 1;
            indices.push(a0, a1, b1, b1, b0, a0);
            const ia0 = prv + segments + 1 + j, ia1 = ia0 + 1, ib0 = cur + segments + 1 + j, ib1 = ib0 + 1;
            indices.push(ia0, ib1, ia1, ib1, ia0, ib0);
          }
          const lOut0 = prv, lIn0 = prv + segments + 1, lOut1 = cur, lIn1 = cur + segments + 1;
          indices.push(lIn0, lOut0, lOut1, lOut1, lIn1, lIn0);
          const rOut0 = prv + segments, rIn0 = prv + ringLen - 1, rOut1 = cur + segments, rIn1 = cur + ringLen - 1;
          indices.push(rOut0, rIn0, rIn1, rIn1, rOut1, rOut0);
        }
      });
      const topBase = (rows.length - 1) * ringLen;
      for (let j = 0; j < segments; j++) {
        indices.push(j, j + 1, segments + 1 + j + 1, segments + 1 + j + 1, segments + 1 + j, j);
        const to0 = topBase + j, to1 = topBase + j + 1, ti0 = topBase + segments + 1 + j, ti1 = ti0 + 1;
        indices.push(to0, ti1, to1, ti1, to0, ti0);
      }
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      geometries[gKey] = g;
    }
    const m = mesh(parent, geometries[gKey], uvBand > 0 ? '#ffffff' : col, 0, 0, 0, 1, 1, 1, true);
    m.userData.uvBand = uvBand;
    return m;
  }

  // Curved diamond-blade 3D anime hair / wing feather lock along a smooth CatmullRomCurve3 with Ombre + Angel-Ring UV!
  function hairLock(parent, col, points, wRoot = 0.032, wMid = 0.045, thick = 0.018, steps = 16, lit = true, uvBand = BAND_HAIR) {
    const gKey = JSON.stringify(['hl4', points, wRoot, wMid, thick, steps, uvBand]);
    if (!geometries[gKey]) {
      const curve = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
      const pts = curve.getPoints(steps);
      const frames = curve.computeFrenetFrames(steps, false);
      const g = new T.BufferGeometry(), pos = [], uv = [], indices = [];
      const upRef = new T.Vector3(0, 0, 1);
      const outDir = pts[0].clone().sub(new T.Vector3(0, 0.06, -0.04));
      outDir.addScaledVector(frames.tangents[0], -outDir.dot(frames.tangents[0]));
      if (outDir.lengthSq() < 1e-5) outDir.copy(upRef);
      outDir.normalize();
      for (let i = 0; i <= steps; i++) {
        const uStep = i / steps;
        const env = uStep < 0.35
          ? lerp(wRoot, wMid, smooth(uStep / 0.35))
          : lerp(wMid, 0.002, Math.pow((uStep - 0.35) / 0.65, 1.12));
        const th = thick * (1 - 0.84 * uStep * uStep);
        const p = pts[i];
        const tang = frames.tangents[i];
        outDir.addScaledVector(tang, -outDir.dot(tang));
        if (outDir.lengthSq() < 1e-5) outDir.copy(upRef);
        outDir.normalize();
        const sideDir = new T.Vector3().crossVectors(tang, outDir).normalize();

        const ring = [
          p.clone().addScaledVector(outDir, th * 0.75),
          p.clone().addScaledVector(sideDir, env),
          p.clone().addScaledVector(outDir, -th * 0.45),
          p.clone().addScaledVector(sideDir, -env),
        ];
        const vCoord = atlasV(uvBand, 1 - uStep);
        ring.forEach((rv, k) => {
          pos.push(rv.x, rv.y, rv.z);
          uv.push(uvBand === BAND_SOLID ? 0.5 : 0.2 + k * 0.2, vCoord);
        });
        if (i > 0) {
          const cur = i * 4, prv = (i - 1) * 4;
          for (let k = 0; k < 4; k++) {
            const kn = (k + 1) % 4;
            indices.push(prv + k, prv + kn, cur + kn, cur + kn, cur + k, prv + k);
          }
        }
      }
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      geometries[gKey] = g;
    }
    const m = mesh(parent, geometries[gKey], uvBand > 0 ? '#ffffff' : col, 0, 0, 0, 1, 1, 1, lit);
    m.userData.uvBand = uvBand;
    return m;
  }

  function piping(p, c, points, r = 0.006, lit = true) {
    const gKey = 'trim' + r + JSON.stringify(points);
    const line = (geometries[gKey] ??= new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v))),
      18,
      r,
      7
    ));
    return mesh(p, line, c, 0, 0, 0, 1, 1, 1, lit);
  }

  // High-appeal 1024x512 Anime/Idol Face Canvas with 4 live expressions ('open', 'blink', 'happy', 'miss')
  function makeup(skin, iris, male, expr = 'open') {
    const mKey = `face_v3_${skin}_${iris}_${male}_${expr}`;
    if (materials.has(mKey)) return materials.get(mKey);
    ensureRamps();
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 512;
    const c = cv.getContext?.('2d');
    if (c) {
      c.fillStyle = skin;
      c.fillRect(0, 0, 1024, 512);

      // Soft warm forehead & jawline subsurface tint
      const amb = c.createLinearGradient(0, 0, 0, 512);
      amb.addColorStop(0, 'rgba(195,88,100,0.09)');
      amb.addColorStop(0.45, 'rgba(255,255,255,0)');
      amb.addColorStop(1, 'rgba(180,75,90,0.11)');
      c.fillStyle = amb;
      c.fillRect(0, 0, 1024, 512);

      c.translate(512, 0);
      const path = (d, col) => {
        if (typeof Path2D !== 'undefined') {
          c.fillStyle = col;
          c.fill(new Path2D(d));
        }
      };
      const strokePath = (d, col, lw = 4) => {
        if (typeof Path2D !== 'undefined') {
          c.strokeStyle = col;
          c.lineWidth = lw;
          c.lineCap = 'round';
          c.stroke(new Path2D(d));
        }
      };
      const ellipse = (x, y, w, h, fill) => {
        c.fillStyle = fill;
        c.beginPath();
        c.ellipse(x, y, w, h, 0, 0, pi * 2);
        c.fill();
      };
      const haze = (x, y, r, col) => {
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, col);
        g.addColorStop(1, col.slice(0, 7) + '00');
        ellipse(x, y, r, r, g);
      };

      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);

        // Warm idol cheek blush (stronger rosy glow for Female & Happy)
        haze(94, 336, male ? 46 : 64, male ? '#dc6c5826' : expr === 'happy' ? '#ff4d7d78' : '#ff598358');

        // Eyebrows: gentle expressive arch for Female, sleek confident K-Pop sword brow for Male
        const browDrop = expr === 'happy' ? -5 : expr === 'miss' ? 6 : 0;
        if (male) {
          path(`M25 ${228 + browDrop} Q68 ${214 + browDrop} 128 ${218 + browDrop} L123 ${228 + browDrop} Q68 ${224 + browDrop} 27 ${236 + browDrop} Z`, '#271e33');
        } else {
          path(`M28 ${226 + browDrop} Q74 ${202 + browDrop} 126 ${219 + browDrop} Q80 ${211 + browDrop} 31 ${234 + browDrop} Z`, '#3d253d');
        }

        if (expr === 'blink') {
          // Graceful curved closed lash line
          const yB = male ? 292 : 294;
          path(`M28 ${yB} Q72 ${yB + 22} 118 ${yB - 2} L128 ${yB - 8} Q72 ${yB + 31} 26 ${yB + 5} Z`, '#241328');
        } else if (expr === 'happy') {
          // Joyful idol ^ ^ crescent smile eyes!
          const yH = male ? 290 : 288;
          path(`M28 ${yH + 8} Q72 ${yH - 28} 118 ${yH + 6} L125 ${yH + 2} Q72 ${yH - 40} 25 ${yH + 2} Z`, '#241328');
          if (!male) strokePath('M96 322 L104 314 M110 324 L118 316', '#ff6492', 3.2);
        } else if (expr === 'miss') {
          // Cute > < wince eyes
          path('M32 272 L106 292 L32 312 L36 302 L84 292 L36 282 Z', '#28152c');
        } else {
          // OPEN EXPRESSIVE ANIME / K-POP EYES
          if (male) {
            // Handsome sharp K-Pop gaze (clear, bright, horizontally balanced—not tiny slits!)
            strokePath('M34 252 Q74 238 114 254', 'rgba(110,58,72,0.48)', 2.8);
            const mEye = 'M26 290 Q58 252 118 269 Q104 317 26 290 Z';
            path(mEye, '#ffffff');
            c.save();
            if (typeof Path2D !== 'undefined') c.clip(new Path2D(mEye));
            ellipse(73, 262, 54, 15, 'rgba(42,30,74,0.22)');
            const grad = c.createLinearGradient(0, 255, 0, 314);
            grad.addColorStop(0, '#0d112c');
            grad.addColorStop(0.45, iris);
            grad.addColorStop(1, '#befaff');
            ellipse(72, 283, 26, 28, '#1b142e');
            ellipse(72, 284, 22.5, 25, grad);
            ellipse(72, 297, 14, 8, 'rgba(215,253,255,0.55)');
            ellipse(72, 281, 11, 14, '#131024');
            ellipse(61, 273, 7.5, 8.5, '#ffffff');
            ellipse(83, 294, 3.8, 3.8, '#ffffff');
            c.restore();
            // Crisp upper lash line
            path('M23 291 Q56 248 118 266 L131 261 L120 274 Q66 258 23 291 Z', '#1e1224');
            path('M56 306 Q95 308 114 289 Q102 311 56 306 Z', '#5c3648');
          } else {
            // Big, round-arched, heartwarming Anime Idol eyes for Female!
            strokePath('M34 244 Q74 226 114 246', 'rgba(120,58,76,0.46)', 3);
            const fEye = 'M26 296 Q48 240 116 260 Q112 329 52 320 Q32 314 26 296 Z';
            path(fEye, '#ffffff');
            c.save();
            if (typeof Path2D !== 'undefined') c.clip(new Path2D(fEye));
            ellipse(72, 256, 56, 17, 'rgba(54,34,90,0.20)');
            const grad = c.createLinearGradient(0, 246, 0, 322);
            grad.addColorStop(0, '#111338');
            grad.addColorStop(0.42, iris);
            grad.addColorStop(0.82, iris);
            grad.addColorStop(1, '#d1fcff');
            ellipse(72, 286, 33, 37, '#221536');
            ellipse(72, 287, 29, 33, grad);
            // Luminous lower jewel crescent
            ellipse(72, 304, 19, 11, 'rgba(225,254,255,0.62)');
            // Deep pupil
            ellipse(72, 284, 14, 18, '#16112b');
            // Sparkling main catchlight + secondary droplet catchlights
            ellipse(57, 271, 10, 11.5, '#ffffff');
            ellipse(86, 301, 5, 5, '#ffffff');
            ellipse(61, 303, 3, 3, 'rgba(255,255,255,0.88)');
            c.restore();
            // Lush curved idol upper eyelashes + winged tips
            path('M23 297 Q46 235 115 256 L134 245 L121 264 L133 261 L116 274 Q62 248 23 297 Z', '#231128');
            path('M98 250 L112 234 L107 256 M82 246 L91 233 L90 250', '#2b1430');
            // Soft lower lid line + warm aegyo-sal shimmer
            path('M48 319 Q88 324 112 298 Q94 326 48 319 Z', '#6d3954');
            ellipse(74, 329, 25, 3.8, 'rgba(255,238,244,0.45)');
          }
        }
        c.restore();
      }

      // Minimal delicate anime nose accent (subtle 2px shadow & tiny warm highlight — NO dark blob!)
      path('M-4 344 L-8 358 L2 361 Z', 'rgba(175,82,78,0.34)');
      ellipse(2, 355, 3.2, 4, 'rgba(255,250,244,0.75)');

      // Expressive Mouth / Lips
      if (expr === 'happy') {
        // Cheerful open idol cat/star smile!
        path('M-30 395 Q0 391 30 395 Q24 426 0 426 Q-24 426 -30 395 Z', '#9e2c4c');
        path('M-20 409 Q0 402 20 409 Q14 424 0 424 Q-14 424 -20 409 Z', '#ff7aa2');
        path('M-24 396 Q0 393 24 396 L20 402 Q0 400 -20 402 Z', '#ffffff');
      } else if (expr === 'miss') {
        strokePath('M-22 408 Q-10 399 0 407 Q10 399 22 408', '#7d3348', 4.2);
      } else if (!male) {
        // Sweet upturned glossy idol smile
        haze(0, 404, 22, '#ff558042');
        path('M-27 397 Q-7 392 0 396 Q7 392 27 397 Q0 419 -27 397 Z', '#e86482');
        strokePath('M-29 396 Q0 405 29 396', '#7a2b44', 3.4);
        ellipse(-4, 406, 8.5, 2, 'rgba(255,238,245,0.85)');
      } else {
        // Confident subtle K-Pop half-smirk
        strokePath('M-26 399 Q2 406 28 396', '#7a3b4b', 3.4);
        ellipse(0, 407, 9, 2.2, 'rgba(190,92,98,0.22)');
      }
    }
    const map = new T.CanvasTexture(cv);
    if (T.SRGBColorSpace) map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const mat = T.MeshToonMaterial
      ? new T.MeshToonMaterial({ map, gradientMap: skinRamp })
      : new T.MeshLambertMaterial({ map });
    materials.set(mKey, mat);
    return mat;
  }

  function mixHex(a, b, t) {
    return '#' + new T.Color(a).lerp(new T.Color(b), clamp(t, 0, 1)).getHexString();
  }

  function applyMToonRim(mat) {
    if (!T.MeshToonMaterial || !(mat instanceof T.MeshToonMaterial)) return mat;
    mat.customProgramCacheKey = () => 'jamhero_mtoon_rim_v4';
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float rimMToon = pow(1.0 - clamp(abs(normal.z), 0.0, 1.0), 3.0) * smoothstep(-0.35, 0.55, normal.y);
        outgoingLight += vec3(0.10, 0.19, 0.27) * rimMToon;
        #include <opaque_fragment>`
      );
    };
    return mat;
  }

  // Cached 1024x1024 8-Band Procedural Garment & Hair UV Texture Atlas per outfit signature
  const outfitCache = new Map();
  function makeOutfitAtlas(v) {
    const [male, skinIdx, , , topIdx, botIdx, shoeIdx, , hairColIdx] = v;
    const mKey = `atlas_v4_${male}_${skinIdx}_${topIdx}_${botIdx}_${shoeIdx}_${hairColIdx}`;
    if (outfitCache.has(mKey)) {
      const cached = outfitCache.get(mKey);
      outfitCache.delete(mKey);
      outfitCache.set(mKey, cached);
      return cached;
    }
    ensureRamps();

    const cat = CATALOG[male];
    const skin = SHARED.skin[skinIdx][1];
    const [, hair, streak, shade] = SHARED.hairColor[hairColIdx];
    const [, topCol, topAcc] = cat.top[topIdx];
    const [, botCol, botAcc] = cat.bottom[botIdx];
    const [, shoeCol, shoeAcc] = cat.shoe[shoeIdx];
    const sleeveCol = male && (topIdx === 1 || topIdx === 9) ? topAcc : topCol;
    const sleeveAcc = male && (topIdx === 1 || topIdx === 9) ? topCol : topAcc;
    const glowSole = (!male && shoeIdx === 3) || (male && [1, 5].includes(shoeIdx));

    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 1024;
    const c = cv.getContext?.('2d');
    if (c) {
      const pFill = (d, col) => {
        if (typeof Path2D !== 'undefined') {
          c.fillStyle = col;
          c.fill(new Path2D(d));
        }
      };
      const pStroke = (d, col, lw = 3) => {
        if (typeof Path2D !== 'undefined') {
          c.strokeStyle = col;
          c.lineWidth = lw;
          c.lineCap = 'round';
          c.stroke(new Path2D(d));
        }
      };
      const ell = (x, y, rx, ry, col) => {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(x, y, rx, ry, 0, 0, pi * 2);
        c.fill();
      };

      // ---- BAND 0 (y=0..128): Pure White Solid Passthrough (multiplied by vertexColors) ----
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, 1024, 128);

      // ---- BAND 1 (y=128..256): Silky Ombre Hair + Glossy Zig-Zag Anime Angel-Ring ----
      const hGrad = c.createLinearGradient(0, 128, 0, 256);
      hGrad.addColorStop(0, shade);
      hGrad.addColorStop(0.28, hair);
      hGrad.addColorStop(0.72, hair);
      hGrad.addColorStop(1, mixHex(hair, streak, 0.72));
      c.fillStyle = hGrad;
      c.fillRect(0, 128, 1024, 128);
      for (let x = 0; x < 1024; x += 32) {
        c.fillStyle = (x / 32) % 2 ? 'rgba(18,10,36,0.13)' : 'rgba(255,255,255,0.08)';
        c.fillRect(x, 128, 14, 128);
      }
      // Sawtooth Anime Angel-Ring highlight band around y=162..178
      let zig = 'M0 172 ';
      for (let x = 0; x <= 1024; x += 32) zig += `L${x + 16} ${x % 64 === 0 ? 158 : 164} L${x + 32} 174 `;
      zig += 'L1024 182 ';
      for (let x = 1024; x >= 0; x -= 32) zig += `L${x - 16} ${x % 64 === 0 ? 168 : 174} L${x - 32} 182 `;
      zig += 'Z';
      pFill(zig, mixHex(streak, '#ffffff', 0.42));
      c.fillStyle = 'rgba(255,255,255,0.42)';
      c.fillRect(0, 166, 1024, 4);

      // ---- BAND 2 (y=256..384): Jacket / Bomber / Crop Top Badges & 3-Stripe Ribbed Waistband ----
      const tGrad = c.createLinearGradient(0, 256, 0, 384);
      tGrad.addColorStop(0, mixHex(topCol, '#ffffff', 0.1));
      tGrad.addColorStop(0.65, topCol);
      tGrad.addColorStop(1, mixHex(topCol, '#141229', 0.18));
      c.fillStyle = tGrad;
      c.fillRect(0, 256, 1024, 128);
      // Top collar accent + bottom 3-stripe collegiate ribbed waistband (y=354..384)
      c.fillStyle = '#1b1d36';
      c.fillRect(0, 256, 1024, 14);
      c.fillRect(0, 354, 1024, 30);
      c.fillStyle = topAcc;
      c.fillRect(0, 266, 1024, 4);
      c.fillRect(0, 358, 1024, 4);
      c.fillRect(0, 368, 1024, 4);
      c.fillStyle = '#ffffff';
      c.fillRect(0, 363, 1024, 3);
      for (let x = 8; x < 1024; x += 16) {
        c.fillStyle = 'rgba(255,255,255,0.14)';
        c.fillRect(x, 354, 3, 30);
      }
      // Front zipper placket teeth along u=0 & u=1 (for openGarment lapels)
      c.fillStyle = '#dfe6fa';
      c.fillRect(0, 268, 12, 88);
      c.fillRect(1012, 268, 12, 88);
      for (let y = 272; y < 352; y += 8) {
        c.fillStyle = '#252844';
        c.fillRect(0, y, 8, 3);
        c.fillRect(1016, y, 8, 3);
      }
      // Right-front chest Collegiate Diamond/Shield Patch (u≈0.068 -> x=70, y=300, 3:1 UV-aspect compensated!)
      pFill('M28 298 L70 286 L112 298 L70 310 Z', '#ffffff');
      pFill('M36 298 L70 289 L104 298 L70 307 Z', topAcc);
      c.fillStyle = '#ffffff';
      c.fillRect(36, 315, 68, 7);
      c.fillStyle = topAcc;
      c.fillRect(42, 317, 56, 3.5);
      // Left-front chest Varsity Circle Emblem + Accent Bars (u≈0.932 -> x=954, y=299, rx=38, ry=13 -> perfectly round in 3D!)
      ell(954, 299, 38, 13, '#ffffff');
      ell(954, 299, 30, 10, '#1b1d36');
      pStroke('M960 293 L960 303 Q960 306 946 305', topAcc, 4);
      c.fillStyle = topAcc;
      c.fillRect(920, 318, 68, 5);
      c.fillStyle = '#ffffff';
      c.fillRect(920, 326, 68, 3.5);
      // Center Star Emblem (rx=54, ry=18 -> symmetric 5-point star on 3D hoodies/jerseys & jacket backs!)
      pFill('M512 284 L530 297 L564 299 L538 308 L546 322 L512 314 L478 322 L486 308 L460 299 L494 297 Z', topAcc);
      pFill('M512 289 L524 298 L546 300 L529 306 L534 316 L512 310 L490 316 L495 306 L478 300 L500 298 Z', '#ffffff');

      // ---- BAND 3 (y=384..512): Sleeve Stripes, Outer Racing Piping & 3-Stripe Ribbed Cuff ----
      c.fillStyle = sleeveCol;
      c.fillRect(0, 384, 1024, 128);
      for (const sx of [256, 768]) {
        c.fillStyle = sleeveAcc;
        c.fillRect(sx - 16, 404, 32, 82);
        c.fillStyle = '#ffffff';
        c.fillRect(sx - 4, 404, 8, 82);
      }
      // Upper-arm double sport bands + shoulder patch (y=406..424)
      c.fillStyle = sleeveAcc;
      c.fillRect(0, 408, 1024, 7);
      c.fillStyle = '#ffffff';
      c.fillRect(0, 418, 1024, 5);
      // Bottom 3-stripe ribbed wrist cuff (y=484..512)
      c.fillStyle = '#1b1d36';
      c.fillRect(0, 484, 1024, 28);
      c.fillStyle = '#ffffff';
      c.fillRect(0, 490, 1024, 3.5);
      c.fillStyle = sleeveAcc;
      c.fillRect(0, 497, 1024, 3.5);

      // ---- BAND 4 (y=512..640): Authentic K-Pop Tartan Plaid / Pleated Skirt ----
      c.fillStyle = botCol;
      c.fillRect(0, 512, 1024, 128);
      if (!male && (botIdx === 0 || botIdx === 1)) {
        for (let x = 0; x < 1024; x += 64) {
          c.fillStyle = 'rgba(20,18,44,0.34)';
          c.fillRect(x, 512, 26, 128);
          c.fillStyle = mixHex(botAcc, '#ffffff', 0.25) + '66';
          c.fillRect(x + 36, 512, 10, 128);
          c.fillStyle = 'rgba(255,255,255,0.72)';
          c.fillRect(x + 12, 512, 2.2, 128);
          c.fillStyle = botAcc;
          c.fillRect(x + 48, 512, 2.5, 128);
        }
        for (let y = 516; y < 636; y += 28) {
          c.fillStyle = 'rgba(20,18,44,0.28)';
          c.fillRect(0, y, 1024, 11);
          c.fillStyle = 'rgba(255,255,255,0.68)';
          c.fillRect(0, y + 5, 1024, 2);
          c.fillStyle = botAcc;
          c.fillRect(0, y + 18, 1024, 2.5);
        }
      } else {
        for (let x = 64; x < 1024; x += 128) {
          c.fillStyle = 'rgba(255,255,255,0.16)';
          c.fillRect(x, 512, 3, 128);
        }
      }
      c.fillStyle = '#ffffff';
      c.fillRect(0, 617, 1024, 4);
      c.fillStyle = botAcc;
      c.fillRect(0, 623, 1024, 5);

      // ---- BAND 5 (y=640..768): Double-Stitched Cargo / Denim / Street Pants ----
      c.fillStyle = botCol;
      c.fillRect(0, 640, 1024, 128);
      const pWash = c.createLinearGradient(340, 640, 684, 640);
      pWash.addColorStop(0, 'rgba(255,255,255,0)');
      pWash.addColorStop(0.5, 'rgba(255,255,255,0.15)');
      pWash.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = pWash;
      c.fillRect(340, 640, 344, 128);
      for (const sx of [256, 768]) {
        c.fillStyle = botAcc;
        c.fillRect(sx - 5, 640, 3, 128);
        c.fillRect(sx + 3, 640, 2, 128);
      }
      c.fillStyle = 'rgba(18,16,38,0.26)';
      c.fillRect(0, 702, 1024, 2.5);
      c.fillRect(0, 751, 1024, 17);
      c.fillStyle = botAcc;
      c.fillRect(0, 749, 1024, 3);

      // ---- BAND 6 (y=768..896): Zettai-Ryouiki Bare Thigh + Sleek Garter + Sheer Idol Stocking ----
      c.fillStyle = skin;
      c.fillRect(0, 768, 1024, 45);
      c.fillStyle = 'rgba(255,105,135,0.12)';
      c.fillRect(0, 800, 1024, 13);
      // Sleek refined garter cuff + thin accent line (y=813..820)
      c.fillStyle = '#1b1930';
      c.fillRect(0, 813, 1024, 7);
      c.fillStyle = botAcc;
      c.fillRect(0, 815, 1024, 2.2);
      // Sheer nylon stocking with warm skin-sheer shin center (y=820..896)
      c.fillStyle = '#222038';
      c.fillRect(0, 820, 1024, 76);
      const sheerFront = c.createLinearGradient(310, 820, 714, 820);
      sheerFront.addColorStop(0, '#222038');
      sheerFront.addColorStop(0.5, mixHex('#24223a', skin, 0.46));
      sheerFront.addColorStop(1, '#222038');
      c.fillStyle = sheerFront;
      c.fillRect(310, 820, 404, 76);

      // ---- BAND 7 (y=896..1024): Cross-Laced Multi-Panel Street Sneaker ----
      c.fillStyle = shoeCol;
      c.fillRect(0, 896, 1024, 128);
      // Padded ankle collar (top)
      c.fillStyle = '#1e2038';
      c.fillRect(0, 896, 1024, 20);
      c.fillStyle = shoeAcc;
      c.fillRect(0, 914, 1024, 5);
      // Dynamic side vector swooshes (around x=256 and x=768)
      pFill('M150 976 Q250 936 360 956 L345 978 Q245 958 165 988 Z', shoeAcc);
      pFill('M874 976 Q774 936 664 956 L679 978 Q779 958 859 988 Z', shoeAcc);
      // Dark front tongue + 5 crisp cross-laced white shoelace bars (around u=0.5 -> x=512)
      c.fillStyle = '#1e2038';
      c.fillRect(466, 916, 92, 66);
      for (let i = 0; i < 5; i++) {
        const ly = 922 + i * 11;
        pStroke(`M458 ${ly} L566 ${ly + 5}`, '#ffffff', 4.2);
        pStroke(`M566 ${ly} L458 ${ly + 5}`, '#eef3ff', 4.2);
      }
      // Chunky sculpted platform midsole + tread (y=990..1024)
      c.fillStyle = glowSole ? shoeAcc : '#ffffff';
      c.fillRect(0, 990, 1024, 24);
      c.fillStyle = '#1b1d34';
      c.fillRect(0, 1014, 1024, 10);
    }

    const map = new T.CanvasTexture(cv);
    if (T.SRGBColorSpace) map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const mat = T.MeshToonMaterial
      ? applyMToonRim(new T.MeshToonMaterial({ map, vertexColors: true, gradientMap: toonRamp }))
      : new T.MeshPhongMaterial({ map, vertexColors: true, shininess: 24 });
    // One runway renders at most five outfits. Retain a few recent shop previews.
    outfitCache.set(mKey, mat);
    if (outfitCache.size > 8) {
      const oldest = outfitCache.keys().next().value;
      const stale = outfitCache.get(oldest);
      outfitCache.delete(oldest);
      stale.map.dispose();
      stale.dispose();
    }
    return mat;
  }

  // Build a continuous multi-bone skinned loft in root-local bind space with welded seam normals!
  // Each ring: { y, w, d, x=0, z=0, idx:[b0,b1,b2,b3], wt:[w0,w1,w2,w3], col='#ffffff', uvBand=0, lv=null, thin=false }
  function makeSkinnedTube(rings, segments = 28, pleats = 0) {
    const stride = segments + 1;
    const vCount = rings.length * stride;
    const pos = new Float32Array(vCount * 3);
    const uv = new Float32Array(vCount * 2);
    const col = new Float32Array(vCount * 3);
    const skinIdx = new Uint16Array(vCount * 4);
    const skinWt = new Float32Array(vCount * 4);
    const outThick = new Float32Array(vCount);
    const indices = [];
    const spanY = Math.max(1e-4, rings.at(-1).y - rings[0].y);
    const tmpCol = new T.Color();

    rings.forEach((r, i) => {
      const band = r.uvBand ?? BAND_SOLID;
      const lv = r.lv ?? (r.y - rings[0].y) / spanY;
      const vCoord = atlasV(band, lv);
      tmpCol.set(band > 0 ? '#ffffff' : (r.col || '#ffffff'));
      const rx = r.x || 0, rz = r.z || 0;
      const thk = r.thin ? 0.0026 : 0.004;
      for (let j = 0; j <= segments; j++) {
        const vi = i * stride + j;
        const u = j / segments, t = (u - 0.5) * 2 * pi;
        const k = pleats ? 1 + pleats * cos(14 * t) : 1;
        pos[vi * 3] = rx + sin(t) * r.w * k;
        pos[vi * 3 + 1] = r.y;
        pos[vi * 3 + 2] = rz + cos(t) * r.d * k;
        uv[vi * 2] = band === BAND_SOLID ? 0.5 : u;
        uv[vi * 2 + 1] = vCoord;
        col[vi * 3] = tmpCol.r;
        col[vi * 3 + 1] = tmpCol.g;
        col[vi * 3 + 2] = tmpCol.b;
        for (let b = 0; b < 4; b++) {
          skinIdx[vi * 4 + b] = r.idx[b] || 0;
          skinWt[vi * 4 + b] = r.wt[b] || 0;
        }
        outThick[vi] = thk;
        if (i > 0 && j > 0) {
          const b = vi, a = b - stride;
          indices.push(a - 1, a, b, b, b - 1, a - 1);
        }
      }
    });

    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(skinIdx, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(skinWt, 4));
    g.setIndex(indices);
    g.computeVertexNormals();
    weldRingSeamNormals(g, rings.length, stride);
    g.userData.outThick = outThick;
    return g;
  }

  // Assemble all continuous multi-bone tubes + all bone-attached meshes into ONE unified SkinnedMesh + ONE BackSide Outline SkinnedMesh!
  function assembleSkinnedCharacter(root, bones, face, customGeos, atlasMat) {
    ensureRamps();
    if (!materials.has('outlineSkin')) {
      materials.set('outlineSkin', new T.MeshBasicMaterial({ color: '#141028', side: T.BackSide }));
    }
    const outlineMat = materials.get('outlineSkin');

    // Add a delicate 0.0024 BackSide anime jawline outline directly onto the head for the V-line face!
    if (face && face.parent) {
      const fg = face.geometry;
      const fPos = fg.attributes.position, fNrm = fg.attributes.normal;
      const foXyz = new Float32Array(fPos.count * 3);
      for (let i = 0; i < fPos.count; i++) {
        foXyz[i * 3] = fPos.getX(i) + fNrm.getX(i) * 0.0024;
        foXyz[i * 3 + 1] = fPos.getY(i) + fNrm.getY(i) * 0.0024;
        foXyz[i * 3 + 2] = fPos.getZ(i) + fNrm.getZ(i) * 0.0024;
      }
      const foG = new T.BufferGeometry();
      foG.setAttribute('position', new T.BufferAttribute(foXyz, 3));
      foG.setAttribute('normal', fNrm);
      foG.setIndex(fg.index);
      foG.userData.batch = true;
      face.parent.add(new T.Mesh(foG, outlineMat));
    }

    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.updateMatrixWorld(true);

    const boneMap = new Map();
    bones.forEach((b, idx) => boneMap.set(b, idx));

    const rigidParts = [];
    root.traverse((obj) => {
      if (!obj.isMesh || obj === face || !obj.material?.userData?.batchable || obj.material.map) return;
      let p = obj.parent, bIdx = -1, thin = false;
      while (p && p !== root) {
        if (p.userData?.thinOutline) thin = true;
        if (bIdx < 0 && boneMap.has(p)) bIdx = boneMap.get(p);
        p = p.parent;
      }
      if (bIdx >= 0) rigidParts.push({ mesh: obj, bIdx, thin });
    });

    let totalVerts = customGeos.reduce((s, g) => s + g.attributes.position.count, 0);
    totalVerts += rigidParts.reduce((s, r) => s + r.mesh.geometry.attributes.position.count, 0);

    const xyz = new Float32Array(totalVerts * 3);
    const outXyz = new Float32Array(totalVerts * 3);
    const nrm = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);
    const rgb = new Float32Array(totalVerts * 3);
    const sIdx = new Uint16Array(totalVerts * 4);
    const sWt = new Float32Array(totalVerts * 4);
    const indices = [];

    let offset = 0;
    // 1. Copy continuous multi-bone skinned tubes (waist/torso, arms/sleeves, legs/stockings/pants)
    for (const cg of customGeos) {
      const pA = cg.attributes.position, nA = cg.attributes.normal, uA = cg.attributes.uv, cA = cg.attributes.color;
      const siA = cg.attributes.skinIndex, swA = cg.attributes.skinWeight;
      const thArr = cg.userData.outThick;
      const cnt = pA.count;
      xyz.set(pA.array, offset * 3);
      nrm.set(nA.array, offset * 3);
      uvs.set(uA.array, offset * 2);
      rgb.set(cA.array, offset * 3);
      sIdx.set(siA.array, offset * 4);
      sWt.set(swA.array, offset * 4);
      for (let i = 0; i < cnt; i++) {
        const k = (offset + i) * 3, th = thArr ? thArr[i] : 0.004;
        outXyz[k] = xyz[k] + nrm[k] * th;
        outXyz[k + 1] = xyz[k + 1] + nrm[k + 1] * th;
        outXyz[k + 2] = xyz[k + 2] + nrm[k + 2] * th;
      }
      const idxArr = cg.index.array;
      for (let i = 0; i < idxArr.length; i++) indices.push(idxArr[i] + offset);
      offset += cnt;
      cg.dispose();
    }

    // 2. Bake bone-attached rigid parts (hair, open jackets, skirts, hands, laced sneakers, accessories)
    const vTmp = new T.Vector3(), nTmp = new T.Vector3(), nMat = new T.Matrix3();
    const solidV = atlasV(BAND_SOLID, 0.5);
    for (const { mesh: part, bIdx, thin } of rigidParts) {
      nMat.getNormalMatrix(part.matrixWorld);
      const { attributes, index } = part.geometry;
      const pA = attributes.position, nA = attributes.normal, uA = attributes.uv;
      const useUv = (part.userData.uvBand || 0) > 0 && !!uA;
      const pCol = part.material.color;
      const th = thin ? 0.0014 : 0.0038;
      for (let i = 0; i < pA.count; i++) {
        const vi = offset + i, k = vi * 3;
        vTmp.fromBufferAttribute(pA, i).applyMatrix4(part.matrixWorld);
        nTmp.fromBufferAttribute(nA, i).applyNormalMatrix(nMat).normalize();
        xyz[k] = vTmp.x; xyz[k + 1] = vTmp.y; xyz[k + 2] = vTmp.z;
        nrm[k] = nTmp.x; nrm[k + 1] = nTmp.y; nrm[k + 2] = nTmp.z;
        outXyz[k] = vTmp.x + nTmp.x * th;
        outXyz[k + 1] = vTmp.y + nTmp.y * th;
        outXyz[k + 2] = vTmp.z + nTmp.z * th;
        uvs[vi * 2] = useUv ? uA.getX(i) : 0.5;
        uvs[vi * 2 + 1] = useUv ? uA.getY(i) : solidV;
        rgb[k] = pCol.r; rgb[k + 1] = pCol.g; rgb[k + 2] = pCol.b;
        sIdx[vi * 4] = bIdx;
        sWt[vi * 4] = 1;
      }
      if (index) {
        for (let i = 0; i < index.count; i++) indices.push(index.getX(i) + offset);
      } else {
        for (let i = 0; i < pA.count; i++) indices.push(i + offset);
      }
      offset += pA.count;
      part.parent?.remove(part);
    }

    const gBody = new T.BufferGeometry();
    gBody.setAttribute('position', new T.BufferAttribute(xyz, 3));
    gBody.setAttribute('normal', new T.BufferAttribute(nrm, 3));
    gBody.setAttribute('uv', new T.BufferAttribute(uvs, 2));
    gBody.setAttribute('color', new T.BufferAttribute(rgb, 3));
    gBody.setAttribute('skinIndex', new T.Uint16BufferAttribute(sIdx, 4));
    gBody.setAttribute('skinWeight', new T.Float32BufferAttribute(sWt, 4));
    gBody.setIndex(indices);
    gBody.userData.batch = true;

    const gOut = new T.BufferGeometry();
    gOut.setAttribute('position', new T.BufferAttribute(outXyz, 3));
    gOut.setAttribute('normal', new T.BufferAttribute(nrm, 3));
    gOut.setAttribute('skinIndex', new T.Uint16BufferAttribute(sIdx, 4));
    gOut.setAttribute('skinWeight', new T.Float32BufferAttribute(sWt, 4));
    gOut.setIndex(indices);
    gOut.userData.batch = true;

    const skeleton = new T.Skeleton(bones);
    const smBody = new T.SkinnedMesh(gBody, atlasMat);
    const smOut = new T.SkinnedMesh(gOut, outlineMat);
    smBody.frustumCulled = false;
    smOut.frustumCulled = false;
    root.add(smBody);
    root.add(smOut);
    root.updateMatrixWorld(true);
    smBody.bind(skeleton);
    smOut.bind(skeleton, smBody.bindMatrix);
  }

  function release(root) {
    const skeletons = new Set();
    root.traverse(n => {
      if (n.geometry?.userData.batch) n.geometry.dispose();
      if (n.isSkinnedMesh) skeletons.add(n.skeleton);
    });
    // Body and outline share a bone texture.
    for (const skeleton of skeletons) skeleton.dispose();
  }

  // ============================================================================
  // 3. CURVED RIBBON-BLADE ANIME HAIRSTYLES & FEATHERED/MECHA ACCESSORIES
  // ============================================================================
  function buildHair(head, tails, addBone, male, style, hair, streak, shade, accent) {
    // Seamless cranial hair cap mapped to BAND_HAIR (ombre + Angel-Ring gloss) recessed on +Z so forehead skin stays clean!
    oval(head, shade, 0, 0.052, -0.058, 0.198, 0.212, 0.18);
    shape(
      head,
      hair,
      [
        [-0.04, 0.188, 0.17, 0, -0.046],
        [0.05, 0.202, 0.185, 0, -0.036],
        [0.14, 0.198, 0.183, 0, -0.028],
        [0.215, 0.142, 0.138, 0, -0.018],
        [0.252, 0.02, 0.02, 0, -0.012],
      ],
      32,
      0,
      true,
      0,
      BAND_HAIR
    );

    if (!male) {
      // ---------------- FEMALE CURVED RIBBON-BLADE HAIRSTYLES (0..7) ----------------
      const bangCurves = style === 2
        ? [ // Blunt Hime fringe
            [[-0.095, 0.242, 0.05], [-0.112, 0.185, 0.155], [-0.114, 0.105, 0.18], [-0.108, 0.032, 0.176]],
            [[-0.048, 0.25, 0.06], [-0.054, 0.19, 0.166], [-0.054, 0.108, 0.188], [-0.05, 0.026, 0.183]],
            [[0.002, 0.254, 0.06], [0.003, 0.192, 0.17], [0.003, 0.11, 0.191], [0.002, 0.024, 0.185]],
            [[0.05, 0.25, 0.06], [0.056, 0.19, 0.166], [0.057, 0.108, 0.188], [0.054, 0.028, 0.182]],
            [[0.098, 0.242, 0.05], [0.114, 0.185, 0.155], [0.115, 0.105, 0.179], [0.108, 0.035, 0.175]],
          ]
        : [ // Soft curved K-Pop idol bangs arching smoothly down to brow level
            [[-0.04, 0.248, 0.05], [-0.098, 0.198, 0.152], [-0.132, 0.112, 0.172], [-0.146, 0.032, 0.154]],
            [[-0.018, 0.254, 0.06], [-0.052, 0.2, 0.166], [-0.072, 0.112, 0.186], [-0.074, 0.024, 0.18]],
            [[0.006, 0.256, 0.06], [0.004, 0.202, 0.17], [-0.002, 0.112, 0.19], [-0.005, 0.022, 0.183]],
            [[0.028, 0.254, 0.06], [0.058, 0.2, 0.166], [0.08, 0.112, 0.186], [0.084, 0.026, 0.178]],
            [[0.046, 0.248, 0.05], [0.106, 0.198, 0.15], [0.138, 0.112, 0.17], [0.15, 0.032, 0.15]],
          ];
      bangCurves.forEach((pts) => {
        hairLock(head, hair, pts, 0.052, 0.058, 0.015, 16);
      });

      // Cheek-framing S-curve sidelocks hugging V-line jaw
      for (const s of [-1, 1]) {
        const yTip = style === 2 ? -0.35 : style === 3 ? -0.19 : -0.29;
        hairLock(
          head,
          hair,
          [
            [s * 0.11, 0.222, 0.07],
            [s * 0.172, 0.112, 0.096],
            [s * 0.176, -0.03, 0.1],
            [s * 0.146, yTip * 0.62, 0.104],
            [s * (style === 3 ? 0.115 : 0.132), yTip, 0.096],
          ],
          0.036,
          0.048,
          0.019,
          16
        );
        hairLock(
          head,
          shade,
          [
            [s * 0.142, 0.192, 0.01],
            [s * 0.194, 0.062, 0.016],
            [s * 0.184, -0.115, 0.022],
          ],
          0.03,
          0.036,
          0.018,
          12
        );
      }

      if (style === 0) {
        // 0: Tóc đôi Ánh sao (Cohesive Voluminous S-Wave Idol Twin-Tails with Curled Flared Tips!)
        for (const s of [-1, 1]) {
          const t = addBone(head, s * 0.156, 0.172, -0.078, true);
          tails.push(t);
          torus(t, accent, 0, 0.008, 0, 0.046, 0.016);
          for (const bs of [-1, 1]) {
            oval(t, accent, bs * 0.038, 0.024, 0.018, 0.032, 0.016, 0.012).rotation.z = -bs * 0.35;
          }
          // Main wide lush S-wave ribbon body (cohesive anime twin-tail volume!)
          hairLock(
            t,
            hair,
            [
              [0, 0.015, 0],
              [s * 0.092, 0.072, -0.015],
              [s * 0.168, -0.11, -0.035],
              [s * 0.112, -0.39, -0.048],
              [s * 0.188, -0.64, -0.02],
              [s * 0.148, -0.79, 0.025],
            ],
            0.058,
            0.104,
            0.044,
            22
          );
          // Overlapping outer wave curl
          hairLock(
            t,
            hair,
            [
              [s * 0.01, 0.02, 0.01],
              [s * 0.11, 0.082, 0],
              [s * 0.195, -0.1, -0.015],
              [s * 0.145, -0.37, -0.025],
              [s * 0.235, -0.61, 0.005],
              [s * 0.205, -0.74, 0.045],
            ],
            0.042,
            0.072,
            0.03,
            20
          );
          // Inner shadow volume curl
          hairLock(
            t,
            shade,
            [
              [0, 0.01, -0.018],
              [s * 0.068, 0.045, -0.048],
              [s * 0.125, -0.16, -0.075],
              [s * 0.085, -0.43, -0.082],
              [s * 0.135, -0.69, -0.045],
            ],
            0.045,
            0.076,
            0.034,
            18
          );
        }
      } else if (style === 1) {
        // 1: Đuôi ngựa Idol (High Bouncy S-Wave Ponytail + Satin Ribbon)
        const t = addBone(head, 0, 0.198, -0.145, true);
        tails.push(t);
        torus(t, accent, 0, 0.01, 0, 0.054, 0.02);
        for (const s of [-1, 1]) {
          oval(t, accent, s * 0.048, 0.025, 0.018, 0.042, 0.02, 0.014).rotation.z = -s * 0.3;
        }
        hairLock(t, hair, [[0, 0.03, 0], [0, 0.08, -0.08], [0, -0.16, -0.16], [0, -0.46, -0.14], [0, -0.78, -0.08]], 0.056, 0.096, 0.044, 18);
        for (const s of [-1, 1]) {
          hairLock(t, hair, [[0, 0.02, 0], [s * 0.06, 0.05, -0.07], [s * 0.1, -0.18, -0.13], [s * 0.08, -0.48, -0.12], [s * 0.11, -0.72, -0.06]], 0.038, 0.058, 0.028, 16);
        }
      } else if (style === 2 || style === 5) {
        // 2: Hime thẳng mượt / 5: Xoăn sóng Hàn
        const wavy = style === 5;
        const t = addBone(head, 0, 0.11, -0.13, true);
        tails.push(t);
        for (let k = -2; k <= 2; k++) {
          const sx = k * 0.064;
          const waveX = wavy ? (k % 2 ? 0.048 : -0.048) : 0;
          hairLock(
            t,
            hair,
            [
              [sx * 0.8, 0.06, 0],
              [sx + waveX, -0.18, -0.07],
              [sx - waveX, -0.48, -0.09],
              [sx * 1.15 + waveX, -0.8, -0.05],
            ],
            0.046,
            0.066,
            0.03,
            16
          );
        }
      } else if (style === 3) {
        // 3: Bob ngắn năng động
        for (let k = -3; k <= 3; k++) {
          const ang = (k / 3) * 1.35 + pi;
          const rx = sin(ang) * 0.186, rz = cos(ang) * 0.176;
          hairLock(head, hair, [[rx * 0.7, 0.18, rz * 0.7], [rx * 1.05, 0.02, rz * 1.05], [rx * 0.84, -0.188, rz * 0.84]], 0.044, 0.058, 0.026, 14);
        }
        for (let i = 0; i < 2; i++) {
          box(head, i ? accent : '#ffffff', 0.152, 0.095 + i * 0.026, 0.148, 0.055, 0.01, 0.008, false).rotation.set(0, 0.58, -0.28);
        }
      } else if (style === 4) {
        // 4: Búi đôi Na Tra
        for (const s of [-1, 1]) {
          const b = addBone(head, s * 0.158, 0.215, -0.045, true);
          tails.push(b);
          oval(b, hair, 0, 0.032, 0, 0.088, 0.084, 0.086);
          torus(b, accent, 0, 0.004, 0, 0.072, 0.016);
          hairLock(b, hair, [[0, 0, 0.03], [s * 0.06, -0.16, 0.05], [s * 0.03, -0.35, 0.02]], 0.018, 0.026, 0.013, 14);
        }
      } else if (style === 6) {
        // 6: Wolf Cut cá tính
        const t = addBone(head, 0, 0.06, -0.14, true);
        tails.push(t);
        for (let k = -2; k <= 2; k++) {
          const sx = k * 0.065;
          hairLock(t, hair, [[sx * 0.7, 0.08, 0], [sx, -0.14, -0.05], [sx * 1.48, -0.39, -0.09]], 0.04, 0.054, 0.024, 14);
        }
      } else {
        // 7: Tết bím đôi
        for (const s of [-1, 1]) {
          const t = addBone(head, s * 0.145, 0.01, -0.05, true);
          tails.push(t);
          for (let k = 0; k < 6; k++) {
            oval(t, k % 2 ? hair : shade, s * 0.014, -0.062 * k, 0.024 * k, 0.045 - k * 0.0035, 0.048, 0.04);
          }
          torus(t, accent, s * 0.014, -0.37, 0.145, 0.03, 0.012);
          hairLock(t, hair, [[s * 0.014, -0.37, 0.145], [s * 0.02, -0.46, 0.16], [s * 0.01, -0.54, 0.15]], 0.028, 0.034, 0.02, 12);
        }
      }
    } else {
      // ---------------- MALE CURVED RIBBON-BLADE HAIRSTYLES (0..7) ----------------
      for (const s of [-1, 1]) {
        hairLock(head, shade, [[s * 0.132, 0.2, 0.04], [s * 0.186, 0.08, 0.055], [s * 0.174, -0.068, 0.072]], 0.03, 0.038, 0.018, 12);
      }
      for (let k = -2; k <= 2; k++) {
        hairLock(head, shade, [[k * 0.055, 0.16, -0.14], [k * 0.06, 0.02, -0.185], [k * 0.05, -0.11, -0.165]], 0.036, 0.045, 0.02, 12);
      }

      if (style === 0) {
        // 0: Two-Block Hàn Quốc (Lush Gap-Free M-Arch 7/3 Swept K-Pop Curtain Locks!)
        const locks = [
          [[-0.045, 0.255, 0.05], [-0.145, 0.195, 0.152], [-0.185, 0.075, 0.148], [-0.172, -0.005, 0.128]],
          [[-0.028, 0.262, 0.06], [-0.102, 0.205, 0.175], [-0.13, 0.088, 0.176], [-0.116, 0.014, 0.165]],
          [[-0.005, 0.266, 0.07], [-0.044, 0.206, 0.186], [-0.058, 0.096, 0.188], [-0.046, 0.024, 0.18]],
          [[0.008, 0.268, 0.072], [0.005, 0.21, 0.184], [-0.008, 0.128, 0.186]],
          [[0.014, 0.268, 0.07], [0.048, 0.208, 0.188], [0.062, 0.096, 0.188], [0.048, 0.024, 0.18]],
          [[0.034, 0.262, 0.06], [0.108, 0.205, 0.174], [0.136, 0.088, 0.172], [0.122, 0.014, 0.16]],
          [[0.052, 0.254, 0.05], [0.158, 0.188, 0.142], [0.19, 0.072, 0.132], [0.176, -0.008, 0.112]],
          [[-0.01, 0.258, -0.02], [-0.09, 0.252, 0.08], [-0.145, 0.165, 0.135]],
          [[0.02, 0.26, -0.02], [0.1, 0.255, 0.08], [0.155, 0.165, 0.132]],
        ];
        locks.forEach((pts, i) => hairLock(head, hair, pts, i >= 7 ? 0.038 : 0.054, i >= 7 ? 0.05 : 0.065, 0.02, 16));
      } else if (style === 1) {
        // 1: Tóc dựng Anime Street
        const spikes = [
          [[0, 0.22, 0.05], [-0.02, 0.31, 0.12], [-0.04, 0.37, 0.17]],
          [[-0.05, 0.21, 0.04], [-0.12, 0.29, 0.09], [-0.18, 0.34, 0.12]],
          [[0.05, 0.21, 0.04], [0.12, 0.29, 0.09], [0.18, 0.34, 0.12]],
          [[-0.08, 0.19, -0.02], [-0.18, 0.25, -0.01], [-0.24, 0.28, 0.01]],
          [[0.08, 0.19, -0.02], [0.18, 0.25, -0.01], [0.24, 0.28, 0.01]],
          [[-0.05, 0.24, 0.08], [-0.085, 0.155, 0.182], [-0.095, 0.03, 0.172]],
          [[0, 0.245, 0.09], [-0.01, 0.155, 0.188], [-0.01, 0.025, 0.182]],
          [[0.05, 0.24, 0.08], [0.085, 0.155, 0.182], [0.095, 0.03, 0.172]],
        ];
        spikes.forEach((pts) => hairLock(head, hair, pts, 0.048, 0.06, 0.026, 14));
      } else if (style === 2) {
        // 2: Undercut Vuốt ngược + Loose Front Strand
        for (let k = -2; k <= 2; k++) {
          hairLock(head, hair, [[k * 0.045, 0.19, 0.155], [k * 0.052, 0.285, 0.04], [k * 0.04, 0.24, -0.11]], 0.048, 0.058, 0.026, 14);
        }
        hairLock(head, hair, [[0.03, 0.24, 0.12], [0.075, 0.155, 0.188], [0.062, 0.022, 0.182]], 0.026, 0.034, 0.016, 14);
      } else if (style === 3) {
        // 3: Xoăn Layer Lãng tử
        for (let k = -2; k <= 2; k++) {
          const sx = k * 0.056;
          hairLock(head, hair, [[sx * 0.6, 0.25, 0.06], [sx + 0.022, 0.165, 0.184], [sx - 0.018, 0.025, 0.178]], 0.046, 0.056, 0.022, 14);
        }
      } else if (style === 4) {
        // 4: Mullet Hiện đại
        for (let k = -2; k <= 2; k++) {
          const sx = k * 0.052;
          hairLock(head, hair, [[sx * 0.5, 0.25, 0.06], [sx * 1.1, 0.165, 0.182], [sx * 1.25, 0.028, 0.17]], 0.044, 0.052, 0.02, 14);
        }
        const t = addBone(head, 0, 0.02, -0.15, true);
        tails.push(t);
        for (let k = -1; k <= 1; k++) {
          hairLock(t, hair, [[k * 0.055, 0.06, 0], [k * 0.075, -0.12, -0.05], [k * 0.11, -0.29, -0.08]], 0.042, 0.056, 0.024, 14);
        }
      } else if (style === 5) {
        // 5: Anime Bất đối xứng
        for (let j = 0; j < 5; j++) {
          const x0 = -0.095 + j * 0.046;
          hairLock(head, hair, [[x0, 0.25, 0.06], [x0 + 0.035, 0.16, 0.186], [x0 + 0.065, 0.005 + j * 0.018, 0.175]], 0.046, 0.056, 0.02, 14);
        }
      } else if (style === 6) {
        // 6: Samurai Buộc nửa
        const b = addBone(head, 0, 0.235, -0.09, true);
        tails.push(b);
        torus(b, accent, 0, 0, 0, 0.044, 0.014);
        hairLock(b, hair, [[0, 0.01, 0], [0, 0.11, -0.06], [0, 0.04, -0.18]], 0.044, 0.058, 0.03, 14);
        for (let k = -2; k <= 2; k++) {
          const sx = k * 0.052;
          hairLock(head, hair, [[sx * 0.5, 0.245, 0.06], [sx * 1.1, 0.16, 0.182], [sx * 1.2, 0.025, 0.168]], 0.042, 0.05, 0.018, 14);
        }
      } else {
        // 7: Buzz Cut Phá cách
        oval(head, hair, 0, 0.135, -0.012, 0.205, 0.152, 0.198);
        box(head, shade, 0.12, 0.145, 0.168, 0.01, 0.06, 0.02).rotation.z = 0.24;
        box(head, shade, 0.138, 0.14, 0.158, 0.01, 0.055, 0.02).rotation.z = 0.24;
      }
    }
  }

  function buildAccessories(head, chest, wings, addBone, male, extra, access, accent, ink, silver, white) {
    if (extra === 1) return null;
    let halo = null;
    if (extra === 0) {
      // Tai nghe DJ / Studio Pro
      piping(head, ink, [[-0.21, 0.01, -0.025], [-0.192, 0.175, -0.01], [0, 0.286, -0.01], [0.192, 0.175, -0.01], [0.21, 0.01, -0.025]], 0.014);
      for (const s of [-1, 1]) {
        oval(head, ink, s * 0.2, -0.015, 0, 0.044, 0.074, 0.072);
        oval(head, silver, s * 0.228, -0.015, 0, 0.024, 0.058, 0.058);
        torus(head, access, s * 0.238, -0.015, 0, 0.038, 0.008, false).rotation.y = pi / 2;
      }
    } else if (extra === 2) {
      // Kính râm Y2K / Kính Đen Ngầu
      for (const s of [-1, 1]) {
        oval(head, male ? ink : access, s * 0.074, -0.018, 0.168, 0.074, male ? 0.044 : 0.038, 0.024);
        oval(head, '#14162b', s * 0.074, -0.018, 0.174, 0.065, male ? 0.037 : 0.031, 0.02);
      }
      box(head, silver, 0, -0.012, 0.19, 0.046, 0.01, 0.01);
    } else if (extra === 3) {
      // Kính Cyber Hologram / Visor
      openGarment(head, access, [[-0.048, 0.184, 0.184, 0, 0.012], [-0.002, 0.188, 0.188, 0, 0.014]], 2.15, 0.008, 18);
      piping(head, white, [[-0.145, -0.005, 0.125], [0, 0.004, 0.202], [0.145, -0.005, 0.125]], 0.0045, false);
    } else if (extra === 4) {
      // Tai mèo Phát sáng (Nữ) / Tai Sói Đêm (Nam)
      piping(head, ink, [[-0.165, 0.12, 0], [0, 0.268, 0], [0.165, 0.12, 0]], 0.008);
      for (const s of [-1, 1]) {
        const ear = cone(head, ink, s * 0.132, 0.252, 0.012, 0.068, male ? 0.175 : 0.145, 0.042);
        ear.rotation.z = -s * 0.34;
        const inner = cone(head, access, s * 0.13, 0.246, 0.026, 0.042, male ? 0.12 : 0.098, 0.024, false);
        inner.rotation.z = -s * 0.34;
      }
    } else if (extra === 5) {
      if (!male) {
        // Nơ Đại Idol (Nữ)
        oval(head, access, 0, 0.252, -0.035, 0.036, 0.032, 0.034);
        for (const s of [-1, 1]) {
          hairLock(head, access, [[0, 0.252, -0.035], [s * 0.095, 0.285, -0.045], [s * 0.165, 0.245, -0.055]], 0.028, 0.056, 0.022, 10, true, BAND_SOLID);
        }
      } else {
        // Mũ Snapback Ngược (Nam)
        oval(head, access, 0, 0.162, -0.01, 0.21, 0.13, 0.21);
        tube(head, ink, 0, 0.112, -0.01, 0.212, 0.026, 0.212);
        box(head, ink, 0, 0.11, -0.24, 0.145, 0.014, 0.13).rotation.x = -0.12;
      }
    } else if (extra === 6) {
      // Sculpted Upward-Sweeping Feather Angel Wings (Nữ) / Cyber Mecha Thruster Wings (Nam)!
      for (const s of [-1, 1]) {
        const w = addBone(chest, s * 0.075, 0.52, -0.155, true);
        wings.push({ g: w, s });
        for (let k = 0; k < 5; k++) {
          const yTip = 0.34 - k * 0.115;
          const span = 0.66 - k * 0.075;
          hairLock(
            w,
            k % 2 === 0 ? white : access,
            [
              [0, 0.02 - k * 0.022, 0],
              [s * span * 0.46, yTip * 0.65 + 0.12, -0.03],
              [s * span, yTip, -0.07 - k * 0.012],
            ],
            0.042,
            male ? 0.052 : 0.068,
            0.018,
            14,
            k < 3,
            BAND_SOLID
          );
        }
      }
    } else if (extra === 7) {
      // Vòng Hào quang Sao (Floating Halo)
      halo = group(head, 0, 0.355, 0);
      ring(halo, access, 0.185, 0, 0.018, false);
      ring(halo, white, 0.15, 0, 0.007, false);
      box(halo, access, 0, 0.025, 0.185, 0.036, 0.036, 0.012, false).rotation.z = 0.785;
    } else if (extra === 8) {
      // Vương miện Ánh kim
      tube(head, access, 0, 0.26, 0.02, 0.108, 0.038, 0.108, 1.08);
      for (let i = -2; i <= 2; i++) {
        cone(head, access, i * 0.038, 0.302, 0.09 - Math.abs(i) * 0.02, 0.019, 0.056, 0.016);
      }
      oval(head, accent, 0, 0.268, 0.124, 0.018, 0.024, 0.014, false);
    } else if (extra === 9) {
      // Balo Ngôi sao Mini (Nữ) / Beat-Pack Đeo lưng (Nam)
      box(chest, access, 0, 0.43, -0.205, male ? 0.23 : 0.2, male ? 0.27 : 0.22, 0.1);
      box(chest, ink, 0, 0.4, -0.258, male ? 0.17 : 0.14, 0.11, 0.022);
      oval(chest, accent, 0, 0.49, -0.26, 0.032, 0.032, 0.012, false);
      for (const s of [-1, 1]) {
        piping(chest, ink, [[s * 0.085, 0.56, -0.15], [s * 0.125, 0.63, 0.04], [s * 0.135, 0.41, 0.13]], 0.008);
      }
    }
    return halo;
  }

  // ============================================================================
  // 4. FULL ANATOMICAL & OPEN-GARMENT LAYERED CHARACTER BUILDER
  // ============================================================================
  function model(scene, input) {
    const v = clean(input);
    const [male, skinIdx, irisIdx, hairStyle, topIdx, botIdx, shoeIdx, extraIdx, hairColIdx] = v;
    const cat = CATALOG[male];
    const skin = SHARED.skin[skinIdx][1];
    const iris = SHARED.iris[irisIdx][1];
    const [, hair, streak, shade] = SHARED.hairColor[hairColIdx];
    const [, topCol, topAcc] = cat.top[topIdx];
    const [, botCol, botAcc] = cat.bottom[botIdx];
    const [, shoeCol, shoeAcc] = cat.shoe[shoeIdx];
    const [, accessCol] = cat.extra[extraIdx];

    const ink = '#20223b', darkInner = '#252844', white = '#f9fbff', silver = '#d4def5';
    const atlasMat = makeOutfitAtlas(v);
    const bones = [], customGeos = [];
    const addBone = (parent, x = 0, y = 0, z = 0, thin = false) => {
      const b = new T.Bone();
      b.position.set(x, y, z);
      if (thin) b.userData.thinOutline = true;
      parent.add(b);
      bones.push(b);
      return b;
    };

    const root = group(scene);
    const hip = addBone(root, 0, 1.34, 0);                            // bone 0
    const chest = addBone(hip, 0, 0, 0);                              // bone 1
    const head = addBone(chest, 0, male ? 0.92 : 0.895, 0.012, true); // bone 2
    const skirt = addBone(hip, 0, 0, 0);                              // bone 3
    const limbs = [], tails = [], wings = [];
    const worn = group(chest);
    const wScale = male ? 1.13 : 1;
    worn.scale.x = wScale;

    // Ground stage shadow
    oval(root, '#0d0a22', 0, 0.006, 0, 0.46, 0.009, 0.22, false);

    // -------------------- CONTINUOUS SKINNED TORSO (HIP <-> CHEST) & OPEN-GARMENT TOPS --------------------
    shape(worn, skin, [[0.605, 0.094, 0.082], [0.7, male ? 0.062 : 0.049, 0.055], [0.825, 0.072, 0.07]]);

    const torsoRings = [];
    const pushTorso = (yRel, w, d, zOff, col) => {
      const wc = smooth((yRel + 0.03) / 0.25);
      torsoRings.push({ y: 1.34 + yRel, w: w * wScale, d, z: zOff, idx: [0, 1, 0, 0], wt: [1 - wc, wc, 0, 0], col });
    };

    if (!male) {
      const bareMid = [0, 1, 2, 4, 6, 7, 8, 9].includes(topIdx);
      const midCol = bareMid ? skin : darkInner;
      const innerCol = topIdx === 1 ? topCol : topIdx === 5 ? white : [0, 7, 9].includes(topIdx) ? darkInner : topCol;
      // Seamless skinned Female pelvis -> hourglass waist -> bust/bodice
      pushTorso(-0.11, 0.145, 0.095, 0, botCol);
      pushTorso(-0.02, 0.192, 0.128, 0, botCol);
      pushTorso(0.018, 0.184, 0.122, 0, botCol);
      pushTorso(0.022, 0.182, 0.121, 0, midCol);
      pushTorso(0.11, 0.146, 0.102, 0, midCol);
      pushTorso(0.195, 0.128, 0.093, 0, midCol);
      pushTorso(0.282, 0.132, 0.096, 0, midCol);
      pushTorso(0.286, 0.135, 0.099, 0, innerCol);
      pushTorso(0.42, 0.176, 0.128, 0.008, innerCol);
      pushTorso(0.495, 0.194, 0.14, 0.01, innerCol);
      pushTorso(0.565, 0.188, 0.118, 0.004, innerCol);
      pushTorso(0.625, 0.145, 0.082, 0, innerCol);
      customGeos.push(makeSkinnedTube(torsoRings, 32));

      if (topIdx === 0 || topIdx === 9) {
        // 0: Open Cropped Racing Jacket / 9: Open Y2K Cropped Puffer with UV Chest Badges & Ribbed Hem!
        piping(worn, topAcc, [[-0.12, 0.49, 0.135], [0, 0.505, 0.154], [0.12, 0.49, 0.135]], 0.006, false);
        openGarment(worn, topCol, [
          [0.31, 0.198, 0.148],
          [0.45, 0.228, 0.17, 0, 0.008],
          [0.56, 0.244, 0.156],
          [0.64, 0.166, 0.112],
        ], 0.43, 0.016, 30, BAND_TOP);
        openGarment(worn, topAcc, [[0.625, 0.138, 0.105], [0.695, 0.122, 0.096]], 0.52, 0.014);
        for (const s of [-1, 1]) piping(worn, topAcc, [[s * 0.092, 0.63, 0.092], [s * 0.102, 0.46, 0.158], [s * 0.088, 0.315, 0.14]], 0.0055);
      } else if (topIdx === 1) {
        shape(worn, topAcc, [[0.545, 0.222, 0.154, 0, 0.006], [0.635, 0.214, 0.134]]);
        shape(worn, white, [[0.285, 0.142, 0.104], [0.315, 0.148, 0.108]]);
        box(worn, topAcc, 0, 0.535, -0.148, 0.32, 0.18, 0.016);
        for (const s of [-1, 1]) box(worn, topAcc, s * 0.048, 0.515, 0.164, 0.072, 0.04, 0.016).rotation.z = -s * 0.28;
        oval(worn, white, 0, 0.515, 0.172, 0.02, 0.02, 0.014);
      } else if (topIdx === 2) {
        shape(worn, skin, [[0.555, 0.19, 0.12], [0.635, 0.155, 0.086]]);
        shape(worn, topAcc, [[0.505, 0.238, 0.162, 0, 0.008], [0.568, 0.236, 0.154, 0, 0.006]], 32, 0.018);
        tube(worn, ink, 0, 0.705, 0, 0.056, 0.02);
      } else if (topIdx === 3) {
        shape(worn, topCol, [[0.18, 0.148, 0.108], [0.3, 0.138, 0.102], [0.47, 0.208, 0.152, 0, 0.01], [0.545, 0.198, 0.132]]);
        for (const s of [-1, 0, 1]) {
          piping(worn, topAcc, [[s * 0.074, 0.19, 0.112], [s * 0.088, 0.36, 0.132], [s * 0.094, 0.52, 0.156]], 0.005, false);
        }
        tube(worn, topAcc, 0, 0.705, 0, 0.058, 0.02, 0.058, 1, false);
      } else if (topIdx === 4) {
        shape(worn, topCol, [[0.29, 0.186, 0.14], [0.46, 0.226, 0.166, 0, 0.008], [0.61, 0.228, 0.138], [0.66, 0.138, 0.106]], 32, 0, true, 0, BAND_TOP);
        oval(worn, topCol, 0, 0.635, -0.11, 0.16, 0.082, 0.108);
        for (const s of [-1, 1]) piping(worn, topAcc, [[s * 0.044, 0.625, 0.115], [s * 0.05, 0.45, 0.168]], 0.0055);
      } else if (topIdx === 5) {
        openGarment(worn, topCol, [
          [0.21, 0.186, 0.14],
          [0.45, 0.222, 0.164, 0, 0.006],
          [0.58, 0.234, 0.148],
          [0.645, 0.152, 0.106],
        ], 0.38, 0.015, 30, BAND_TOP);
        box(worn, topAcc, 0, 0.48, 0.154, 0.04, 0.2, 0.014);
      } else if (topIdx === 6) {
        shape(worn, skin, [[0.54, 0.192, 0.122], [0.635, 0.15, 0.084]]);
        box(worn, topAcc, 0, 0.465, 0.154, 0.052, 0.052, 0.014, false).rotation.z = 0.785;
        tube(worn, ink, 0, 0.706, 0, 0.056, 0.022);
      } else if (topIdx === 7) {
        openGarment(worn, topCol, [
          [0.28, 0.188, 0.14],
          [0.46, 0.224, 0.166, 0, 0.008],
          [0.6, 0.226, 0.14],
        ], 0.42, 0.015, 28, BAND_TOP);
        for (const s of [-1, 1]) box(worn, silver, s * 0.095, 0.54, 0.154, 0.055, 0.085, 0.012).rotation.z = s * 0.32;
      } else {
        shape(worn, skin, [[0.545, 0.19, 0.12], [0.635, 0.15, 0.084]]);
        for (const s of [-1, 1]) piping(worn, topAcc, [[s * 0.075, 0.54, 0.125], [s * 0.038, 0.69, 0.06], [0, 0.71, -0.055]], 0.0075);
        oval(worn, topAcc, 0, 0.525, 0.152, 0.024, 0.032, 0.014, false);
      }
    } else {
      const innerTee = [1, 4, 7].includes(topIdx) ? white : darkInner;
      pushTorso(-0.08, 0.16, 0.105, 0, botCol);
      pushTorso(0.015, 0.186, 0.126, 0, botCol);
      pushTorso(0.02, 0.186, 0.126, 0, innerTee);
      pushTorso(0.14, 0.174, 0.118, 0, innerTee);
      pushTorso(0.26, 0.182, 0.124, 0, innerTee);
      pushTorso(0.42, 0.204, 0.136, 0, innerTee);
      pushTorso(0.58, 0.218, 0.128, 0, innerTee);
      pushTorso(0.655, 0.152, 0.088, 0, innerTee);
      customGeos.push(makeSkinnedTube(torsoRings, 32));

      if (topIdx === 0 || topIdx === 3 || topIdx === 8) {
        openGarment(worn, topCol, [
          [0.085, 0.214, 0.15],
          [0.34, 0.226, 0.158],
          [0.56, 0.254, 0.164],
          [0.645, 0.168, 0.114],
        ], topIdx === 8 ? 0.26 : 0.42, 0.016, 30, BAND_TOP);
        openGarment(worn, ink, [[0.63, 0.136, 0.104], [0.705, 0.122, 0.096]], 0.48, 0.014);
        box(worn, topAcc, 0, 0.49, 0.14, 0.12, 0.028, 0.01, topIdx === 0 ? false : true);
      } else if (topIdx === 1) {
        // 1: Open College Varsity Bomber with UV Ribbed Waistband & Embroidered Varsity Crest!
        openGarment(worn, topCol, [
          [0.085, 0.216, 0.152],
          [0.36, 0.23, 0.162],
          [0.57, 0.256, 0.164],
          [0.648, 0.164, 0.112],
        ], 0.38, 0.017, 30, BAND_TOP);
      } else if (topIdx === 2) {
        shape(worn, topCol, [[0.06, 0.218, 0.156], [0.34, 0.232, 0.166], [0.57, 0.256, 0.162], [0.65, 0.158, 0.114]], 32, 0, true, 0, BAND_TOP);
        oval(worn, topCol, 0, 0.64, -0.112, 0.17, 0.088, 0.115);
        piping(worn, silver, [[-0.085, 0.625, 0.095], [-0.048, 0.485, 0.168], [0.048, 0.485, 0.168], [0.085, 0.625, 0.095]], 0.0065);
      } else if (topIdx === 4) {
        box(worn, '#c9184a', 0, 0.45, 0.142, 0.034, 0.28, 0.01);
        openGarment(worn, topCol, [
          [0.07, 0.214, 0.15],
          [0.36, 0.224, 0.156],
          [0.57, 0.254, 0.162],
          [0.645, 0.16, 0.108],
        ], 0.36, 0.016, 28, BAND_TOP);
      } else if (topIdx === 5) {
        shape(worn, topCol, [[0.06, 0.21, 0.148], [0.36, 0.22, 0.154], [0.58, 0.232, 0.144], [0.645, 0.14, 0.098]], 32, 0, true, 0, BAND_TOP);
      } else if (topIdx === 6) {
        openGarment(worn, topCol, [
          [0.09, 0.216, 0.152],
          [0.38, 0.23, 0.162],
          [0.58, 0.26, 0.166],
          [0.65, 0.165, 0.112],
        ], 0.34, 0.017, 30, BAND_TOP);
        for (const s of [-1, 1]) {
          const pad = box(worn, topCol, s * 0.24, 0.605, 0, 0.125, 0.062, 0.158);
          pad.rotation.z = -s * 0.26;
          box(worn, topAcc, s * 0.24, 0.625, 0, 0.105, 0.014, 0.135, false).rotation.z = -s * 0.26;
        }
        oval(worn, topAcc, 0, 0.49, 0.144, 0.042, 0.042, 0.016, false);
      } else if (topIdx === 7) {
        openGarment(worn, topCol, [
          [0.065, 0.216, 0.152],
          [0.36, 0.228, 0.16],
          [0.57, 0.252, 0.16],
          [0.645, 0.158, 0.108],
        ], 0.4, 0.015, 28, BAND_TOP);
      } else {
        openGarment(worn, topCol, [
          [0.09, 0.226, 0.162],
          [0.36, 0.24, 0.172],
          [0.57, 0.254, 0.166],
          [0.645, 0.162, 0.116],
        ], 0.36, 0.018, 28, BAND_TOP);
        oval(worn, topAcc, 0, 0.645, -0.112, 0.168, 0.084, 0.114);
      }
    }

    // -------------------- WAIST BELT, TARTAN BOX-PLEATED SKIRTS & CHAINS --------------------
    const femSkirt = !male && [0, 1, 5, 7].includes(botIdx);
    const femShorts = !male && botIdx === 3;
    shape(
      hip,
      botCol,
      [
        [-0.085, 0.155, 0.112],
        [-0.03, 0.218, 0.148],
        [0.04, 0.214, 0.148],
        [0.112, 0.194, 0.134],
        [0.14, 0.178, 0.126],
      ],
      32,
      0,
      true,
      0,
      femSkirt ? BAND_SOLID : BAND_PANTS
    );
    tube(hip, ink, 0, 0.112, 0, 0.214, 0.052, 0.158, 0.94);
    box(hip, silver, 0, 0.112, 0.164, 0.074, 0.046, 0.012);
    box(hip, ink, 0, 0.112, 0.172, 0.042, 0.024, 0.009);

    if (femSkirt) {
      if (botIdx === 0) {
        // 96-segment box-pleated Tartan Plaid skirt mapped to BAND_SKIRT!
        shape(skirt, botCol, [[-0.295, 0.348, 0.292], [-0.145, 0.298, 0.242], [0.03, 0.238, 0.178], [0.085, 0.214, 0.15]], 96, 0.032, true, 0, BAND_SKIRT);
      } else if (botIdx === 1) {
        shape(skirt, botCol, [[-0.165, 0.325, 0.272], [-0.035, 0.268, 0.212], [0.085, 0.214, 0.15]], 96, 0.038, true, 0, BAND_SKIRT);
        shape(skirt, botAcc, [[-0.305, 0.382, 0.322], [-0.18, 0.315, 0.262], [-0.14, 0.285, 0.228]], 96, 0.042);
      } else if (botIdx === 5) {
        shape(skirt, botCol, [[-0.305, 0.288, 0.23], [-0.14, 0.26, 0.202], [0.085, 0.214, 0.15]], 44, 0, true, 0, BAND_SKIRT);
        box(skirt, botAcc, 0.062, -0.11, 0.204, 0.015, 0.35, 0.012);
      } else {
        shape(skirt, botCol, [[-0.335, 0.26, 0.208], [-0.15, 0.252, 0.196], [0.085, 0.214, 0.15]], 44, 0, true, 0, BAND_SKIRT);
        piping(skirt, botAcc, [[-0.22, -0.325, 0.115], [0.075, -0.325, 0.195], [0.085, 0.06, 0.154]], 0.006);
      }
    }
    if ((!male && [0, 2, 3].includes(botIdx)) || (male && [0, 2, 3, 7].includes(botIdx))) {
      piping(hip, silver, [[0.045, 0.112, 0.17], [0.145, -0.02, 0.192], [0.205, -0.025, 0.158], [0.228, 0.075, 0.02]], 0.0048);
    }

    // -------------------- SEAMLESS ANIME V-LINE HEAD + LIVE MULTI-EXPRESSION FACE --------------------
    const faceRows = male
      ? [
          [-0.198, 0.012, 0.014, 0, 0.076, 0],
          [-0.182, 0.058, 0.066, 0, 0.064, 0],
          [-0.148, 0.108, 0.112, 0, 0.042, 0],
          [-0.102, 0.148, 0.146, 0, 0.02, 0.004],
          [-0.056, 0.168, 0.163, 0, 0.006, 0.016],
          [-0.005, 0.175, 0.17, 0, 0, 0.005],
          [0.058, 0.178, 0.173, 0, 0, 0],
          [0.122, 0.165, 0.164, 0, 0, 0],
          [0.175, 0.112, 0.115, 0, 0, 0],
          [0.204, 0.012, 0.012, 0, 0, 0],
        ]
      : [
          [-0.194, 0.01, 0.012, 0, 0.078, 0],
          [-0.178, 0.048, 0.062, 0, 0.066, 0],
          [-0.144, 0.098, 0.106, 0, 0.044, 0],
          [-0.098, 0.142, 0.142, 0, 0.02, 0.003],
          [-0.054, 0.164, 0.16, 0, 0.006, 0.014],
          [-0.004, 0.171, 0.167, 0, 0, 0.004],
          [0.056, 0.174, 0.171, 0, 0, 0],
          [0.12, 0.162, 0.162, 0, 0, 0],
          [0.172, 0.108, 0.112, 0, 0, 0],
          [0.201, 0.01, 0.01, 0, 0, 0],
        ];
    const face = shape(head, skin, faceRows, 64, 0, true, 1, -1);
    const faceMats = {
      open: makeup(skin, iris, male, 'open'),
      blink: makeup(skin, iris, male, 'blink'),
      happy: makeup(skin, iris, male, 'happy'),
      miss: makeup(skin, iris, male, 'miss'),
    };
    face.material = faceMats.open;

    for (const s of [-1, 1]) {
      oval(head, skin, s * 0.172, -0.052, 0, 0.026, 0.044, 0.03);
      const drop = male ? 0.016 : 0.048;
      piping(head, silver, [[s * 0.176, -0.078, 0.022], [s * 0.18, -0.092 - drop, 0.026]], 0.004);
      box(head, topAcc, s * 0.18, -0.096 - drop, 0.026, 0.02, 0.02, 0.008, false).rotation.z = 0.785;
    }

    buildHair(head, tails, addBone, male, hairStyle, hair, streak, shade, topAcc);
    const halo = buildAccessories(head, chest, wings, addBone, male, extraIdx, accessCol, topAcc, ink, silver, white);

    // -------------------- CONTINUOUS SKINNED ARMS/SLEEVES & LEGS/STOCKINGS/PANTS --------------------
    const bareUpperArm = (!male && [2, 3, 6, 7, 8].includes(topIdx)) || (male && topIdx === 5);
    const bareForearm = (!male && [1, 3, 6, 7, 8].includes(topIdx)) || (male && [5, 7].includes(topIdx));
    const fullSleeve = !bareUpperArm && !bareForearm;
    const sleeveCol = male && (topIdx === 1 || topIdx === 9) ? topAcc : topCol;

    for (const s of [-1, 1]) {
      const armX = s * (male ? 0.258 : 0.198);
      const legX = s * (male ? 0.108 : 0.099);
      const arm = addBone(chest, armX, 0.582, 0);
      const elbow = addBone(arm, 0, -0.345, 0);
      const hand = addBone(elbow, 0, -0.315, 0, true);
      const leg = addBone(hip, legX, 0, 0);
      const knee = addBone(leg, 0, -0.634, 0);
      const foot = addBone(knee, 0, -0.634, 0);
      const bArm = bones.indexOf(arm), bElbow = bones.indexOf(elbow), bHand = bones.indexOf(hand);
      const bLeg = bones.indexOf(leg), bKnee = bones.indexOf(knee), bFoot = bones.indexOf(foot);

      // 1. CONTINUOUS 19-RING SKINNED ARM / SLEEVE WITH CLOSED INWARD-CURVED DELTOID CAP!
      const armY = [-0.656, -0.62, -0.57, -0.5, -0.44, -0.395, -0.365, -0.345, -0.325, -0.29, -0.242, -0.238, -0.16, -0.08, -0.02, 0.022, 0.052, 0.072];
      const armRings = armY.map((ya) => {
        const uUp = smooth((ya + 0.435) / 0.18);
        const capU = ya > -0.02 ? smooth((ya + 0.02) / 0.092) : 0;
        const wChest = ya > -0.07 ? smooth((ya + 0.07) / 0.142) * 0.72 : 0;
        const wWrist = ya < -0.59 ? smooth((-0.59 - ya) / 0.075) * 0.32 : 0;
        const wArm = uUp * (1 - wChest);
        const wElb = (1 - uUp) * (1 - wWrist);
        const isUpper = ya >= -0.24;
        const clothed = fullSleeve || (isUpper && !bareUpperArm) || (!isUpper && !bareForearm && (!male && topIdx === 6));
        const baseR = clothed
          ? lerp(0.055, male ? 0.092 : 0.081, smooth((ya + 0.66) / 0.62))
          : lerp(male ? 0.042 : 0.034, male ? 0.066 : 0.052, smooth((ya + 0.66) / 0.68));
        const elbShape = clothed ? 1 + 0.045 * sin(((ya + 0.66) / 0.66) * pi * 2) : 1 - 0.07 * Math.exp(-Math.pow((ya + 0.345) / 0.09, 2));
        // Smoothly dome & close the top of the shoulder inward into the clavicle/collar (zero open-tube hole!)
        const r = ya >= 0.07 ? 0.003 : baseR * elbShape * Math.sqrt(Math.max(0.02, 1 - capU * capU * 0.96));
        const xInward = lerp(armX, s * (male ? 0.165 : 0.132), capU * capU);
        return {
          x: xInward,
          y: 1.922 + ya,
          w: r,
          d: r * 1.04,
          idx: [1, bArm, bElbow, bHand],
          wt: [wChest, wArm, wElb, wWrist],
          col: clothed ? (!male && topIdx === 6 ? topCol : sleeveCol) : skin,
          uvBand: fullSleeve ? BAND_SLEEVE : BAND_SOLID,
          lv: clamp((ya + 0.656) / 0.728, 0, 1),
          thin: !clothed,
        };
      });
      customGeos.push(makeSkinnedTube(armRings, 26));

      // Sculpted Anime Hand + Thumb + Tapered Fingers (under articulated `hand` Bone!)
      shape(hand, skin, [[-0.078, 0.034, 0.044], [-0.038, 0.038, 0.048], [0.008, 0.034, 0.038]], 16);
      piping(hand, skin, [[-s * 0.012, -0.03, 0.025], [-s * 0.028, -0.062, 0.048], [-s * 0.024, -0.092, 0.054]], 0.011);
      for (let j = 0; j < 4; j++) {
        const zF = 0.028 - j * 0.019;
        const lenF = 0.128 - 0.012 * Math.abs(j - 1.2);
        piping(hand, skin, [[0, -0.068, zF], [-s * 0.004, -0.068 - lenF * 0.55, zF], [-s * 0.009, -0.068 - lenF, zF - 0.003]], 0.0095);
      }

      // 2. CONTINUOUS 19-RING SKINNED LEG / SHEER STOCKING / STITCHED PANTS (zero knee or hip seam!)
      const bareLeg = femSkirt || femShorts;
      const highStocking = !male && (botIdx === 0 || botIdx === 3);
      const whiteAnkleSock = !male && botIdx === 1;
      const maleShorts = male && botIdx === 4;
      const baggy = (!male && botIdx === 2) || (male && [0, 2, 6].includes(botIdx));
      const flared = !male && botIdx === 4;

      const legY = [-1.252, -1.19, -1.08, -0.93, -0.926, -0.81, -0.73, -0.675, -0.634, -0.59, -0.535, -0.45, -0.36, -0.244, -0.24, -0.14, -0.05, 0.01, 0.04];
      const legRings = legY.map((yl) => {
        const uThigh = smooth((yl + 0.744) / 0.22);
        const wHip = yl > -0.11 ? smooth((yl + 0.11) / 0.15) * 0.42 : 0;
        const wFoot = yl < -1.17 ? smooth((-1.17 - yl) / 0.09) * 0.3 : 0;
        const wLeg = uThigh * (1 - wHip);
        const wKnee = (1 - uThigh) * (1 - wFoot);
        const tUp = clamp((yl + 1.252) / 1.292, 0, 1);

        let wR, dR, zOff = 0, rCol = skin, rBand = BAND_SOLID;
        if (bareLeg) {
          const inShorts = femShorts && yl >= -0.242;
          const calfSwell = yl < -0.65 ? Math.sin(clamp((-0.65 - yl) / 0.55, 0, 1) * pi) * 0.011 : 0;
          const baseW = lerp(0.046, 0.095, Math.pow(tUp, 0.82)) + calfSwell;
          const kneePinch = 1 - 0.075 * Math.exp(-Math.pow((yl + 0.634) / 0.11, 2));
          wR = inShorts ? baseW + 0.015 : baseW * kneePinch;
          dR = wR * 1.1;
          zOff = yl < -0.64 && yl > -1.1 ? -0.009 * sin(((yl + 1.1) / 0.46) * pi) : 0;
          if (inShorts) {
            rCol = botCol;
            rBand = BAND_PANTS;
          } else if (highStocking) {
            rBand = BAND_STOCKING;
          } else if (whiteAnkleSock && yl <= -0.928) {
            rCol = white;
          }
        } else {
          const ankleW = flared ? 0.128 : baggy ? 0.106 : 0.066;
          const thighW = baggy ? 0.132 : 0.114;
          const calfBag = baggy && yl < -0.64 ? Math.sin(clamp((-0.64 - yl) / 0.58, 0, 1) * pi) * 0.02 : 0;
          wR = lerp(ankleW, thighW, Math.pow(tUp, 0.65)) + calfBag;
          dR = wR * 1.09;
          if (maleShorts && yl < -0.58) {
            rCol = darkInner;
            rBand = BAND_SOLID;
          } else {
            rCol = botCol;
            rBand = BAND_PANTS;
          }
        }
        return {
          x: legX,
          y: 1.34 + yl,
          w: wR,
          d: dR,
          z: zOff,
          idx: [0, bLeg, bKnee, bFoot],
          wt: [wHip, wLeg, wKnee, wFoot],
          col: rCol,
          uvBand: rBand,
          lv: tUp,
          thin: bareLeg && !femShorts,
        };
      });
      customGeos.push(makeSkinnedTube(legRings, 28));

      // Side cargo pockets on baggy cargo pants
      if ((!male && botIdx === 2) || (male && botIdx === 0)) {
        const pkt = box(leg, botCol, s * 0.104, -0.31, 0.03, 0.056, 0.18, 0.13);
        pkt.rotation.z = -s * 0.05;
        box(leg, botAcc, s * 0.126, -0.24, 0.095, 0.034, 0.014, 0.012, false);
      }

      // 3. SCULPTED CROSS-LACED MULTI-PANEL SNEAKERS / COMBAT BOOTS / IDOL HEELS (BAND_SHOE!)
      const tallBoot = (!male && shoeIdx === 1) || (male && shoeIdx === 2);
      const heel = !male && [2, 5].includes(shoeIdx);
      const glowSole = (!male && shoeIdx === 3) || (male && [1, 5].includes(shoeIdx));
      if (tallBoot) {
        shape(knee, shoeCol, [[-0.62, 0.074, 0.082], [-0.27, 0.086, 0.096]], 28, 0, true, 0, BAND_SHOE);
        tube(knee, shoeAcc, 0, -0.28, 0, 0.09, 0.022, 0.1);
      }
      shape(foot, shoeCol, [
        [-0.082, 0.088, 0.174, 0, 0.054],
        [-0.042, 0.092, 0.176, 0, 0.048],
        [0.012, 0.084, 0.142, 0, 0.02],
        [0.076, 0.078, 0.096, 0, -0.006],
      ], 30, 0, true, 0, BAND_SHOE);
      shape(foot, glowSole ? shoeAcc : white, [
        [-0.118, 0.094, 0.182, 0, 0.056],
        [-0.078, 0.097, 0.184, 0, 0.054],
      ], 28, 0, !glowSole);
      if (heel) box(foot, shoeAcc, 0, -0.085, -0.055, 0.048, 0.068, 0.048);

      limbs.push({ s, arm, elbow, hand, leg, knee, foot });
    }

    // ==========================================================================
    // 5. 18 BEAT-SNAPPED CHOREOGRAPHY SEQUENCES + CONTRAPPOSTO + SPRING PHYSICS
    // Pose layout (32 floats):
    // [0..2] hipPos, [3..5] hipRot, [6..8] chestRot, [9..11] headRot,
    // [12..14] lArm, [15..16] lElb(x,z), [17..19] rArm, [20..21] rElb(x,z),
    // [22..24] lFoot(dx,lift,dz), [25..27] rFoot(dx,lift,dz),
    // [28..29] lHand(x,z), [30..31] rHand(x,z)
    // ==========================================================================
    const pA = new Float32Array(32), pB = new Float32Array(32), pOut = new Float32Array(32);
    const blinkSeed = (male * 1.7 + hairStyle * 0.83 + topIdx * 0.41) % 3.7;
    let springLagY = 0, springFlare = 0, lastHipY = 1.38, lastYaw = 0;

    function writePose(out, id, b, lv) {
      const ph = b * pi;
      const s1 = snapWave(ph), c1 = cos(ph), s05 = snapWave(ph * 0.5), c05 = cos(ph * 0.5);
      const pop = Math.pow((1 - cos(ph * 2)) * 0.5, 0.8);
      const bounce = Math.abs(sin(ph));
      const barB = mod(b, 4);
      // 8-beat full-phrase progression (0..4 = Part A groove, 4..6 = Part B variation, 6..8 = Part C climax/turn!)
      const seq8 = mod(b, 8);
      const partB = seq8 >= 4 && seq8 < 6;
      const climax = seq8 >= 6;
      const climaxU = climax ? (seq8 - 6) / 2 : 0;
      out.fill(0);
      out[1] = 1.382 - 0.052 * pop;

      switch (id) {
        case 1: { // ✨ Idol Groove Bounce (8-Beat K-Pop Verse: Groove -> Travel Wave -> 360° Idol Turn!)
          if (!partB && !climax) {
            out[0] = 0.105 * s1;
            out[4] = -0.2 * s1; out[5] = 0.13 * s1;
            out[6] = 0.04 + 0.04 * pop; out[7] = 0.18 * s1; out[8] = -0.13 * s1;
            out[9] = -0.04; out[10] = -0.1 * s1; out[11] = 0.09 * s1;
            out[12] = -0.35 + 0.25 * s1; out[14] = -0.48 - 0.25 * bounce; out[15] = -1.25; out[16] = 0.55;
            out[17] = -0.35 - 0.25 * s1; out[19] = 0.48 + 0.25 * bounce; out[20] = -1.25; out[21] = -0.55;
            out[28] = 0.35 * s1; out[30] = -0.35 * s1;
            out[23] = Math.max(0, -s1) * 0.1; out[26] = Math.max(0, s1) * 0.1;
          } else if (partB) {
            // Beats 4..6: Wide diagonal travel step + high idol wave
            const dir = seq8 < 5 ? 1 : -1;
            out[0] = 0.16 * dir * smooth(mod(seq8, 1) * 1.6);
            out[1] = 1.375 - 0.065 * pop;
            out[4] = -0.32 * dir; out[5] = 0.12 * dir;
            out[7] = 0.26 * dir; out[8] = -0.12 * dir;
            out[12] = -0.4; out[14] = dir < 0 ? -2.15 - 0.2 * sin(ph * 2) : -0.55; out[15] = dir < 0 ? -0.45 : -1.35;
            out[17] = -0.4; out[19] = dir > 0 ? 2.15 + 0.2 * sin(ph * 2) : 0.55; out[20] = dir > 0 ? -0.45 : -1.35;
            out[23] = dir < 0 ? 0.14 * bounce : 0; out[26] = dir > 0 ? 0.14 * bounce : 0;
          } else {
            // Beats 6..8: Smooth 360° idol twirl -> cute cheek-frame finish
            const sp = climaxU < 0.65 ? smooth(climaxU / 0.65) * 2 * pi : 2 * pi;
            out[1] = 1.378 - 0.05 * pop; out[4] = sp;
            out[8] = -0.1 * s1; out[11] = 0.14 * s1;
            out[12] = -1.1; out[14] = -0.65; out[15] = -1.85; out[16] = 0.55;
            out[17] = -1.1; out[19] = 0.65; out[20] = -1.85; out[21] = -0.55;
            out[26] = 0.14 * bounce; out[27] = 0.1;
          }
          break;
        }
        case 2: { // 🔥 Hip-Hop Street Rock (8-Beat Cypher: Down-Rock -> Wide Cross-Stomp -> Low Power Block!)
          if (!partB && !climax) {
            out[0] = 0.095 * s1; out[1] = 1.358 - 0.092 * pop;
            out[4] = 0.24 * s05; out[5] = 0.08 * s1;
            out[6] = 0.14 + 0.1 * pop; out[7] = -0.2 * s1; out[8] = -0.11 * s1;
            out[9] = -0.07 + 0.09 * pop; out[10] = 0.16 * s1;
            out[12] = -0.5 - 0.5 * Math.max(0, -s1); out[14] = -0.65 - 0.35 * bounce; out[15] = -1.2 - 0.4 * c1; out[16] = 0.4;
            out[17] = -0.5 - 0.5 * Math.max(0, s1); out[19] = 0.65 + 0.35 * bounce; out[20] = -1.2 + 0.4 * c1; out[21] = -0.4;
            out[28] = -0.3; out[30] = -0.3;
            const lUp = Math.max(0, -s1) * 0.17, rUp = Math.max(0, s1) * 0.17;
            out[22] = -0.05 * lUp; out[23] = lUp; out[24] = 0.18 * lUp;
            out[25] = 0.05 * rUp; out[26] = rUp; out[27] = 0.18 * rUp;
          } else if (partB) {
            // Beats 4..6: Double chest-pop isolation + wide street stomp
            const chestHit = Math.abs(sin(ph * 2));
            out[0] = 0.14 * s1; out[1] = 1.34 - 0.08 * pop;
            out[6] = -0.16 * chestHit + 0.12; out[7] = 0.25 * s1;
            out[12] = -0.85; out[14] = -1.35; out[15] = -1.45; out[16] = 0.65;
            out[17] = -0.85; out[19] = 1.35; out[20] = -1.45; out[21] = -0.65;
            out[22] = -0.12; out[23] = 0.2 * Math.max(0, s1); out[25] = 0.12; out[26] = 0.2 * Math.max(0, -s1);
          } else {
            // Beats 6..8: Low crouch bounce + cross-forearm street block & 180-whip
            out[1] = 1.24 - 0.07 * pop; out[4] = sin(climaxU * pi) * 0.55;
            out[6] = 0.22; out[9] = -0.14;
            out[12] = -1.32; out[14] = 0.38; out[15] = -1.15; out[16] = 0.45;
            out[17] = -1.32; out[19] = -0.38; out[20] = -1.15; out[21] = -0.45;
            out[22] = -0.11; out[24] = 0.14; out[25] = 0.11; out[27] = -0.12;
          }
          break;
        }
        case 3: { // ☁ Slickback Trượt Không (8-Beat Right Air-Glide -> 180° Switch -> Left Air-Glide + Spin!)
          const gL = Math.max(0, sin(ph)), gR = Math.max(0, -sin(ph));
          const dir = seq8 < 4 ? 1 : -1;
          const travel = seq8 < 4 ? lerp(-0.24, 0.24, seq8 / 4) : lerp(0.24, -0.24, (seq8 - 4) / 4);
          out[0] = travel;
          out[1] = 1.388 + 0.04 * bounce;
          out[4] = climax && climaxU > 0.45 ? smooth((climaxU - 0.45) / 0.55) * 2 * pi : 0.54 * dir;
          out[6] = 0.13; out[7] = -0.24 * sin(ph); out[8] = -0.09 * sin(ph);
          out[12] = -0.48 * gR + 0.38 * gL; out[14] = -0.68; out[15] = -0.85; out[16] = 0.3;
          out[17] = -0.48 * gL + 0.38 * gR; out[19] = 0.68; out[20] = -0.85; out[21] = -0.3;
          out[22] = 0.06 * gL; out[23] = 0.31 * gL; out[24] = 0.3 * sin(ph);
          out[25] = -0.06 * gR; out[26] = 0.31 * gR; out[27] = -0.3 * sin(ph);
          break;
        }
        case 4: { // 🌙 Moonwalk Cổ Điển (8-Beat Profile Back-Glide -> Toe-Stand Thrust -> 360° MJ Spin!)
          if (!partB && !climax) {
            const gl = sin(ph);
            out[0] = lerp(0.22, -0.22, seq8 / 4); out[1] = 1.376 - 0.028 * pop;
            out[4] = 0.72; out[6] = 0.14; out[7] = -0.14 * gl;
            out[9] = 0.18; out[10] = -0.24;
            out[17] = -1.22; out[19] = 0.56; out[20] = -1.58; out[21] = -0.88; out[30] = 0.45;
            out[12] = 0.38 * gl; out[14] = -0.35; out[15] = -0.32; out[16] = 0.18;
            out[23] = Math.max(0, gl) * 0.09; out[24] = -0.25 * gl;
            out[26] = Math.max(0, -gl) * 0.09; out[27] = 0.25 * gl;
          } else if (partB) {
            // Beats 4..6: Billie Jean pelvic thrust + sky snap
            const hit = smooth(mod(seq8, 1) * 2.2);
            out[1] = 1.36 - 0.06 * pop; out[2] = 0.09 * sin(ph);
            out[3] = -0.18 * hit; out[6] = 0.18 * hit;
            out[17] = -0.35; out[19] = 2.35; out[20] = -0.2;
            out[12] = -1.15; out[14] = -0.5; out[15] = -1.55; out[16] = 0.85;
            out[23] = 0.12 * bounce; out[26] = 0.12 * bounce;
          } else {
            // Beats 6..8: High-speed MJ 360° spin -> iconic point freeze!
            const sp = climaxU < 0.6 ? smooth(climaxU / 0.6) * 2 * pi : 2 * pi;
            out[1] = 1.38 - 0.04 * pop; out[4] = sp;
            out[17] = climaxU >= 0.6 ? -1.35 : -0.6; out[19] = climaxU >= 0.6 ? 1.55 : 0.45; out[20] = climaxU >= 0.6 ? -0.12 : -1.45;
            out[12] = 0.2; out[14] = -0.45; out[15] = -1.35; out[16] = 0.85;
          }
          break;
        }
        case 5: { // 🌊 Sóng Cơ Thể (8-Beat Spine Wave -> Figure-8 Rib Isolation -> Deep Swan Wave!)
          const w1 = sin(ph - 0.75), w2 = sin(ph - 1.55), w3 = sin(ph - 2.2);
          if (!climax) {
            out[0] = (partB ? 0.17 : 0.11) * sin(ph); out[1] = 1.372 - (partB ? 0.075 : 0.048) * (1 + c1) * 0.5; out[2] = 0.06 * sin(ph);
            out[3] = -0.12 * sin(ph); out[4] = (partB ? 0.42 : 0.26) * s05; out[5] = 0.14 * sin(ph);
            out[6] = 0.18 * w1; out[7] = -0.24 * s05; out[8] = -0.16 * w1;
            out[9] = -0.13 * w2; out[10] = 0.16 * s05; out[11] = 0.1 * w2;
            out[12] = -0.55 + 0.38 * w1; out[14] = (partB ? -1.95 : -1.08) - 0.35 * sin(ph); out[15] = -0.82 - 0.42 * w2; out[16] = 0.52;
            out[17] = -0.55 - 0.38 * w1; out[19] = (partB ? 1.95 : 1.08) - 0.35 * sin(ph); out[20] = -0.82 + 0.42 * w2; out[21] = -0.52;
            out[28] = 0.55 * w3; out[30] = -0.55 * w3;
            out[23] = Math.max(0, -s1) * 0.09; out[26] = Math.max(0, s1) * 0.09;
          } else {
            // Beats 6..8: Deep rolling wave dip -> rising swan arch + 360 turn
            const dip = sin(climaxU * pi);
            out[1] = 1.375 - 0.18 * dip; out[3] = -0.2 * dip; out[4] = smooth(climaxU) * 2 * pi;
            out[6] = 0.26 * dip; out[12] = -0.4; out[14] = -2.1 * dip - 0.5; out[15] = -0.5;
            out[17] = -0.4; out[19] = 2.1 * dip + 0.5; out[20] = -0.5;
          }
          break;
        }
        case 6: { // 👉 K-Pop Point & Whip (8-Beat Diagonal Points -> Rapid Cross-Points -> 360° Whip Pose!)
          if (!partB && !climax) {
            const side = s05 >= 0 ? 1 : -1;
            out[0] = 0.12 * side * bounce; out[1] = 1.378 - 0.052 * pop;
            out[4] = -0.28 * side; out[5] = 0.14 * side * bounce;
            out[6] = 0.04; out[7] = 0.26 * side; out[8] = -0.14 * side * bounce;
            out[9] = -0.04; out[10] = -0.14 * side; out[11] = 0.14 * side;
            if (side > 0) {
              out[17] = -1.28; out[19] = 1.48 + 0.22 * bounce; out[20] = -0.14; out[21] = -0.12; out[30] = -0.25;
              out[12] = 0.22; out[14] = -0.52; out[15] = -1.48; out[16] = 0.96;
            } else {
              out[12] = -1.28; out[14] = -1.48 - 0.22 * bounce; out[15] = -0.14; out[16] = 0.12; out[28] = -0.25;
              out[17] = 0.22; out[19] = 0.52; out[20] = -1.48; out[21] = -0.96;
            }
            out[23] = side < 0 ? 0.13 * bounce : 0; out[24] = side < 0 ? 0.12 * bounce : 0;
            out[26] = side > 0 ? 0.13 * bounce : 0; out[27] = side > 0 ? 0.12 * bounce : 0;
          } else if (partB) {
            // Beats 4..6: Double-time horizontal cross-laser points
            const fastS = sin(ph * 2) >= 0 ? 1 : -1;
            out[0] = 0.09 * fastS; out[1] = 1.365 - 0.065 * pop;
            out[7] = 0.32 * fastS; out[10] = -0.25 * fastS;
            out[12] = -1.42; out[14] = fastS > 0 ? 0.55 : -1.45; out[15] = -0.2;
            out[17] = -1.42; out[19] = fastS < 0 ? -0.55 : 1.45; out[20] = -0.2;
            out[23] = Math.max(0, -s1) * 0.15; out[26] = Math.max(0, s1) * 0.15;
          } else {
            // Beats 6..8: Whip 360° turn -> fierce center idol pose
            out[1] = 1.375 - 0.045 * pop; out[4] = smooth(Math.min(1, climaxU / 0.6)) * 2 * pi;
            out[5] = 0.15; out[8] = -0.15; out[11] = 0.12;
            out[17] = -0.28; out[19] = 2.38; out[20] = -0.35;
            out[12] = 0.22; out[14] = -0.55; out[15] = -1.48; out[16] = 0.95;
          }
          break;
        }
        case 7: { // ⚡ Melbourne Shuffle (8-Beat Running Man -> Lateral T-Step -> Spin Kick!)
          const lK = Math.max(0, sin(ph)), rK = Math.max(0, -sin(ph));
          if (!partB && !climax) {
            out[0] = 0.07 * s05; out[1] = 1.364 - 0.075 * pop;
            out[4] = 0.22 * s1; out[6] = 0.09 + 0.05 * pop; out[7] = -0.25 * s1;
            out[12] = -0.78 * rK + 0.25 * lK; out[14] = -0.66; out[15] = -1.28; out[16] = 0.36;
            out[17] = -0.78 * lK + 0.25 * rK; out[19] = 0.66; out[20] = -1.28; out[21] = -0.36;
            out[22] = -0.05 * lK; out[23] = 0.26 * lK; out[24] = 0.26 * lK - 0.16 * rK;
            out[25] = 0.05 * rK; out[26] = 0.26 * rK; out[27] = 0.26 * rK - 0.16 * lK;
          } else if (partB) {
            // Beats 4..6: Melbourne Lateral T-Step glide + side ankle flicks
            out[0] = lerp(-0.2, 0.2, (seq8 - 4) / 2); out[1] = 1.37 - 0.06 * pop;
            out[4] = -0.25; out[7] = 0.2 * s1;
            out[12] = -0.45; out[14] = -1.25 - 0.35 * bounce; out[15] = -0.75;
            out[17] = -0.45; out[19] = 0.65; out[20] = -1.25;
            out[25] = 0.18 * bounce; out[26] = 0.22 * bounce; out[27] = 0.08 * bounce;
          } else {
            // Beats 6..8: Shuffle 360° spin-kick!
            out[0] = lerp(0.2, 0, climaxU); out[1] = 1.375 - 0.06 * pop;
            out[4] = smooth(climaxU) * 2 * pi;
            out[12] = -0.6; out[14] = -1.5; out[15] = -0.8;
            out[17] = -0.6; out[19] = 1.5; out[20] = -0.8;
            out[22] = -0.12 * lK; out[23] = 0.28 * lK; out[24] = 0.28 * lK;
            out[25] = 0.12 * rK; out[26] = 0.28 * rK; out[27] = 0.28 * rK;
          }
          break;
        }
        case 8: { // 🤖 Pop & Lock Tutting (8-Beat 8-Stage Geometric Tutting Sequence!)
          const halfBeat = mod(b * 2, 8);
          const q = Math.floor(halfBeat);
          const snap = smooth((halfBeat - q) * 3.4);
          const poses = [
            [-1.45, -1.55, -1.55, 0, 0.5, -0.45, 1.5, -1.55, 0, -0.5],
            [-0.45, -1.5, -1.55, 0, -0.5, -1.45, 1.55, -1.55, 0, 0.5],
            [-1.55, -0.55, -1.55, 1.1, 0.7, -1.55, 0.55, -1.55, -1.1, 0.7],
            [-0.25, -1.2, -1.55, 1.2, -0.6, -0.25, 1.2, -1.55, -1.2, -0.6],
            [-0.2, -2.35, -1.55, -0.5, 0.6, -0.2, 2.35, -1.55, 0.5, -0.6],
            [-1.35, -1.95, -0.2, 0, 0.8, -0.35, 0.85, -1.55, -0.9, -0.4],
            [-0.35, -0.85, -1.55, 0.9, 0.4, -1.35, 1.95, -0.2, 0, -0.8],
            [-1.55, -1.55, -1.55, 1.55, 0, -1.55, 1.55, -1.55, -1.55, 0],
          ];
          const prev = poses[(q + 7) % 8], cur = poses[q];
          const m = (k) => lerp(prev[k], cur[k], snap);
          out[0] = (q % 2 ? 0.075 : -0.075) * snap; out[1] = 1.37 - (q >= 6 ? 0.09 : 0.045) * snap;
          out[4] = q >= 4 ? (q % 2 ? 0.25 : -0.25) * snap : 0;
          out[6] = 0.07 * (q % 3 === 0 ? -1 : 1); out[7] = (q % 2 ? 0.22 : -0.22) * snap;
          out[10] = -out[7] * 0.85;
          out[12] = m(0); out[14] = m(1); out[15] = m(2); out[16] = m(3); out[29] = m(4);
          out[17] = m(5); out[19] = m(6); out[20] = m(7); out[21] = m(8); out[31] = m(9);
          out[22] = -0.05; out[25] = 0.05;
          break;
        }
        case 9: { // 🐰 Y2K Hype Hop (8-Beat Side-Hops -> Skip Groove -> Bunny Hop 360° Twirl!)
          if (!partB && !climax) {
            const side = barB < 2 ? 1 : -1;
            out[0] = 0.14 * side + 0.04 * s1; out[1] = 1.38 - 0.082 * pop;
            out[4] = -0.18 * side; out[5] = 0.12 * s1;
            out[7] = 0.16 * side; out[8] = -0.12 * s1; out[9] = -0.06; out[11] = 0.15 * s1;
            out[12] = -0.35; out[14] = -2.05 + 0.28 * sin(ph * 2); out[15] = -0.75; out[16] = 0.25; out[29] = 0.4 * sin(ph * 2);
            out[17] = -0.35; out[19] = 2.05 + 0.28 * sin(ph * 2); out[20] = -0.75; out[21] = -0.25; out[31] = 0.4 * sin(ph * 2);
            out[23] = side < 0 ? 0.16 * bounce : 0.05 * pop;
            out[26] = side > 0 ? 0.16 * bounce : 0.05 * pop;
          } else if (partB) {
            // Beats 4..6: Playful Y2K skip & wrist circles
            out[0] = 0.1 * s1; out[1] = 1.385 - 0.075 * pop; out[2] = 0.08 * sin(ph);
            out[4] = 0.28 * s1; out[8] = -0.14 * s1;
            out[12] = -0.95 + 0.35 * c1; out[14] = -0.85; out[15] = -1.35; out[28] = 0.5 * sin(ph * 2);
            out[17] = -0.95 - 0.35 * c1; out[19] = 0.85; out[20] = -1.35; out[30] = -0.5 * sin(ph * 2);
            out[23] = Math.max(0, sin(ph)) * 0.2; out[26] = Math.max(0, -sin(ph)) * 0.2;
          } else {
            // Beats 6..8: Cute overhead bunny-ears hop + 360° turn!
            out[1] = 1.385 - 0.08 * pop; out[4] = smooth(climaxU) * 2 * pi;
            out[12] = -0.45; out[14] = -2.25; out[15] = -1.05; out[16] = -0.35;
            out[17] = -0.45; out[19] = 2.25; out[20] = -1.05; out[21] = 0.35;
            out[23] = 0.14 * bounce; out[26] = 0.14 * bounce;
          }
          break;
        }
        case 10: { // 🌟 Waacking Disco Star (8-Beat Sky Reaches -> Fast Overhead Arm Whirls -> Runway Arch!)
          if (!partB && !climax) {
            const reachR = s05 >= 0;
            out[0] = (reachR ? -0.115 : 0.115) * bounce; out[1] = 1.374 - 0.06 * pop;
            out[4] = (reachR ? -0.28 : 0.28) * bounce; out[5] = (reachR ? -0.13 : 0.13) * bounce;
            out[7] = (reachR ? 0.26 : -0.26) * bounce; out[8] = -out[5];
            out[9] = -0.14 * bounce; out[10] = (reachR ? 0.22 : -0.22) * bounce;
            if (reachR) {
              out[17] = -0.32; out[19] = 2.42 + 0.16 * s1; out[20] = -0.12; out[21] = -0.1;
              out[12] = 0.18; out[14] = -0.55; out[15] = -1.38; out[16] = 0.88;
            } else {
              out[12] = -0.32; out[14] = -2.42 + 0.16 * s1; out[15] = -0.12; out[16] = 0.1;
              out[17] = 0.18; out[19] = 0.55; out[20] = -1.38; out[21] = -0.88;
            }
            out[22] = -0.06 * bounce; out[25] = 0.06 * bounce;
          } else if (partB) {
            // Beats 4..6: Rapid Waacking overhead arm wheels!
            const wh = ph * 3;
            out[0] = 0.1 * s1; out[1] = 1.375 - 0.055 * pop; out[4] = 0.24 * s1;
            out[12] = -0.7 + 0.65 * sin(wh); out[14] = -1.9 + 0.45 * cos(wh); out[15] = -0.95 - 0.45 * sin(wh);
            out[17] = -0.7 - 0.65 * sin(wh); out[19] = 1.9 + 0.45 * cos(wh); out[20] = -0.95 + 0.45 * sin(wh);
            out[23] = Math.max(0, -s1) * 0.13; out[26] = Math.max(0, s1) * 0.13;
          } else {
            // Beats 6..8: Runway 360° pivot -> twin skyward star pose
            out[1] = 1.38 - 0.045 * pop; out[4] = smooth(Math.min(1, climaxU / 0.65)) * 2 * pi;
            out[6] = -0.1; out[12] = -0.25; out[14] = -2.35; out[15] = -0.2;
            out[17] = -0.25; out[19] = 2.35; out[20] = -0.2;
          }
          break;
        }
        case 11: { // ✖ Criss-Cross Jump (8-Beat Wide/X-Cross -> Scissor Switches -> 360° Jump Spin!)
          if (!partB && !climax) {
            const wide = sin(ph) >= 0;
            out[1] = 1.375 - 0.085 * pop; out[4] = 0.2 * s05; out[6] = 0.07; out[7] = 0.16 * s1;
            if (wide) {
              out[12] = -0.35; out[14] = -1.58; out[15] = -0.55; out[16] = 0.25;
              out[17] = -0.35; out[19] = 1.58; out[20] = -0.55; out[21] = -0.25;
              out[22] = -0.11 * bounce; out[23] = 0.11 * bounce;
              out[25] = 0.11 * bounce; out[26] = 0.11 * bounce;
            } else {
              out[12] = -1.28; out[14] = 0.46; out[15] = -0.75; out[16] = 0.4;
              out[17] = -1.28; out[19] = -0.46; out[20] = -0.75; out[21] = -0.4;
              out[22] = 0.08 * bounce; out[23] = 0.12 * bounce; out[24] = 0.1;
              out[25] = -0.08 * bounce; out[26] = 0.12 * bounce; out[27] = -0.06;
            }
          } else if (partB) {
            // Beats 4..6: Front-back scissor jumps!
            const sc = sin(ph);
            out[1] = 1.38 - 0.085 * pop; out[4] = 0.35 * sc;
            out[12] = -0.85 * sc; out[14] = -0.75; out[15] = -0.95;
            out[17] = 0.85 * sc; out[19] = 0.75; out[20] = -0.95;
            out[23] = 0.14 * bounce; out[24] = 0.22 * sc;
            out[26] = 0.14 * bounce; out[27] = -0.22 * sc;
          } else {
            // Beats 6..8: Aerial 360° tuck-jump spin -> power landing!
            const air = sin(Math.min(1, climaxU / 0.7) * pi);
            out[1] = 1.375 + 0.12 * air - (climaxU > 0.7 ? 0.1 * sin(((climaxU - 0.7) / 0.3) * pi) : 0);
            out[4] = smooth(Math.min(1, climaxU / 0.7)) * 2 * pi;
            out[12] = -0.45; out[14] = -1.85; out[15] = -0.65;
            out[17] = -0.45; out[19] = 1.85; out[20] = -0.65;
            out[23] = 0.2 * air; out[26] = 0.2 * air;
          }
          break;
        }
        case 12: { // 🌪 Xoay Pirouette & Kick (8-Beat Right Turn + Kick -> Left Reverse Turn + High Kick!)
          const secondHalf = seq8 >= 4;
          const dir = secondHalf ? -1 : 1;
          const u = barB / 4;
          const spinning = u < 0.55;
          out[1] = 1.38 - 0.045 * pop;
          out[4] = spinning ? dir * smooth(u / 0.55) * 2 * pi : 0.3 * dir * s1;
          out[6] = 0.05; out[8] = spinning ? 0 : -0.14 * s1;
          out[12] = -0.55; out[14] = spinning ? -1.85 : -1.35; out[15] = spinning ? -0.95 : -0.45; out[16] = 0.5;
          out[17] = -0.55; out[19] = spinning ? 1.85 : 1.35; out[20] = spinning ? -0.95 : -0.45; out[21] = -0.5;
          if (!spinning) {
            const k = Math.max(0, sin(ph)) * (lv >= 5 ? 0.3 : 0.22);
            if (!secondHalf) { out[25] = 0.16 * k; out[26] = k; out[27] = 0.36 * k; }
            else { out[22] = -0.16 * k; out[23] = k; out[24] = 0.36 * k; }
          } else {
            if (!secondHalf) { out[26] = 0.15 * sin((u / 0.55) * pi); out[27] = 0.1; }
            else { out[23] = 0.15 * sin((u / 0.55) * pi); out[24] = 0.1; }
          }
          break;
        }
        case 13: { // 👟 House Footwork (8-Beat Lateral Skate -> Pas-de-Bourrée Cross-Stomp -> Spin Sweep!)
          if (!partB && !climax) {
            out[0] = 0.16 * s05; out[1] = 1.368 - 0.065 * pop;
            out[4] = 0.32 * s05;
            out[6] = 0.16 * sin(ph * 2); out[7] = -0.2 * s05; out[8] = -0.14 * c05;
            out[9] = -0.08 * sin(ph * 2); out[10] = 0.22 * s05;
            out[12] = -0.55 + 0.4 * s1; out[14] = -0.85 - 0.35 * bounce; out[15] = -0.95; out[16] = 0.3;
            out[17] = -0.55 - 0.4 * s1; out[19] = 0.85 + 0.35 * bounce; out[20] = -0.95; out[21] = -0.3;
            out[22] = -0.12 * Math.max(0, -s05); out[23] = 0.14 * Math.max(0, sin(ph)); out[24] = 0.14 * sin(ph);
            out[25] = 0.12 * Math.max(0, s05); out[26] = 0.14 * Math.max(0, -sin(ph)); out[27] = -0.14 * sin(ph);
          } else if (partB) {
            // Beats 4..6: Fast syncopated cross-tap footwork
            out[0] = 0.08 * sin(ph * 2); out[1] = 1.355 - 0.075 * pop;
            out[6] = 0.18; out[7] = 0.25 * s1;
            out[12] = -0.75; out[14] = -1.15; out[15] = -1.1;
            out[17] = -0.75; out[19] = 1.15; out[20] = -1.1;
            out[22] = 0.09 * Math.max(0, s1); out[23] = 0.18 * Math.max(0, s1); out[24] = 0.18 * s1;
            out[25] = -0.09 * Math.max(0, -s1); out[26] = 0.18 * Math.max(0, -s1); out[27] = -0.18 * s1;
          } else {
            out[1] = 1.36 - 0.08 * pop; out[4] = -smooth(climaxU) * 2 * pi;
            out[6] = 0.14; out[12] = -0.45; out[14] = -1.45; out[15] = -0.75;
            out[17] = -0.45; out[19] = 1.45; out[20] = -0.75;
            out[23] = 0.15 * bounce;
          }
          break;
        }
        case 14: { // 💖 Thả Tim Idol ♡ (8-Beat Overhead Heart -> Cheek Heart -> Flying Kiss -> Joyful Twirl!)
          out[0] = 0.085 * s1; out[1] = 1.38 - 0.045 * pop;
          out[5] = 0.12 * s1; out[8] = -0.12 * s1; out[9] = -0.05; out[11] = 0.16 * s1;
          if (seq8 < 2) {
            out[4] = 0.18 * s05;
            out[12] = -0.22; out[14] = -2.48; out[15] = -1.24; out[16] = -0.58; out[29] = -0.45;
            out[17] = -0.22; out[19] = 2.48; out[20] = -1.24; out[21] = 0.58; out[31] = 0.45;
          } else if (seq8 < 4) {
            out[4] = 0.18 * s05;
            out[12] = -1.18; out[14] = -0.58; out[15] = -1.98; out[16] = 0.58; out[28] = 0.35;
            out[17] = -1.18; out[19] = 0.58; out[20] = -1.98; out[21] = -0.58; out[30] = 0.35;
          } else if (partB) {
            // Beats 4..6: Idol flying kiss reach forward!
            const reach = smooth((seq8 - 4) / 1.4);
            out[4] = -0.24; out[6] = 0.08 * reach; out[7] = 0.24;
            out[17] = -1.38; out[19] = 0.35 + 0.55 * reach; out[20] = -1.75 * (1 - reach) - 0.18; out[30] = 0.45;
            out[12] = 0.2; out[14] = -0.52; out[15] = -1.42; out[16] = 0.9;
          } else {
            // Beats 6..8: Sparkling 360° idol twirl + V-sign!
            out[4] = smooth(climaxU) * 2 * pi;
            out[17] = -0.95; out[19] = 1.65; out[20] = -0.85;
            out[12] = -0.45; out[14] = -1.25; out[15] = -0.75;
          }
          out[23] = Math.max(0, -s1) * 0.12; out[24] = -0.09 * Math.max(0, -s1);
          out[26] = Math.max(0, s1) * 0.12; out[27] = -0.09 * Math.max(0, s1);
          break;
        }
        case 15: { // 🕶 Cyber Matrix Lean (8-Beat Bullet-Dodge Lean -> Dual Cyber Strikes -> Spin Sweep!)
          if (seq8 < 3.5) {
            const lean = sin((seq8 / 3.5) * pi);
            out[1] = 1.36 - 0.16 * lean; out[2] = 0.13 * lean;
            out[3] = -0.24 * lean; out[4] = 0.28 * s05;
            out[6] = -0.36 * lean; out[7] = 0.22 * s1;
            out[9] = 0.26 * lean; out[10] = -0.18 * s1;
            out[12] = -1.15 - 0.35 * lean; out[14] = -1.25; out[15] = -0.45; out[28] = 0.5;
            out[17] = -1.15 - 0.35 * lean; out[19] = 1.25; out[20] = -0.45; out[30] = 0.5;
            out[22] = -0.09; out[24] = 0.18 * lean; out[25] = 0.09; out[27] = -0.12 * lean;
          } else if (seq8 < 6) {
            // Dual sharp cyber-guard palm strikes
            const st = sin(ph * 2);
            out[0] = 0.08 * s1; out[1] = 1.34 - 0.06 * pop; out[4] = -0.35 * st;
            out[7] = 0.42 * st; out[12] = -1.45; out[14] = st > 0 ? -0.25 : -0.95; out[15] = st > 0 ? -0.15 : -1.35; out[28] = 0.65;
            out[17] = -1.45; out[19] = st < 0 ? 0.25 : 0.95; out[20] = st < 0 ? -0.15 : -1.35; out[30] = 0.65;
            out[22] = -0.1; out[25] = 0.1;
          } else {
            out[1] = 1.35 - 0.06 * pop; out[4] = smooth(climaxU) * 2 * pi;
            out[12] = -0.65; out[14] = -1.65; out[15] = -0.45;
            out[17] = -1.15; out[19] = 0.55; out[20] = -1.45;
            out[25] = 0.15 * bounce; out[26] = 0.26 * bounce; out[27] = 0.3 * bounce;
          }
          break;
        }
        case 16: { // 💥 B-Boy Toprock & Drop (8-Beat Cross Toprock -> Low Floor Sweep -> Corkscrew Pop-Up!)
          if (seq8 < 4) {
            out[0] = 0.13 * s1; out[1] = 1.365 - 0.075 * pop;
            out[4] = 0.42 * s1; out[6] = 0.14; out[7] = -0.28 * s1;
            out[12] = -0.95 + 0.45 * s1; out[14] = -1.15; out[15] = -0.85; out[16] = 0.4;
            out[17] = -0.95 - 0.45 * s1; out[19] = 1.15; out[20] = -0.85; out[21] = -0.4;
            out[22] = 0.11 * Math.max(0, sin(ph)); out[23] = 0.19 * Math.max(0, sin(ph)); out[24] = 0.25 * Math.max(0, sin(ph));
            out[25] = -0.11 * Math.max(0, -sin(ph)); out[26] = 0.19 * Math.max(0, -sin(ph)); out[27] = 0.25 * Math.max(0, -sin(ph));
          } else if (seq8 < 6.5) {
            // Low B-Boy drop + sweeping extended leg!
            const dip = smooth(Math.min(1, (seq8 - 4) / 0.55));
            const sw = sin((seq8 - 4) * pi * 0.8);
            out[0] = 0.06 * sw; out[1] = 1.365 - 0.25 * dip;
            out[4] = -0.45 * dip + 0.35 * sw; out[6] = 0.28 * dip; out[7] = 0.32 * dip;
            out[9] = -0.18 * dip; out[10] = 0.24 * dip;
            out[12] = -0.65; out[14] = -1.75; out[15] = -0.35; out[16] = 0.2; out[28] = 0.55;
            out[17] = -1.25; out[19] = 0.75; out[20] = -1.35; out[21] = -0.65;
            out[22] = -0.14 * dip; out[24] = 0.26 * dip * sw;
            out[25] = 0.1 * dip; out[27] = -0.16 * dip;
          } else {
            // Beats 6.5..8: Explosive corkscrew pop-up spin!
            const uPop = (seq8 - 6.5) / 1.5;
            out[1] = lerp(1.12, 1.38, smooth(uPop));
            out[4] = smooth(uPop) * 2 * pi;
            out[12] = -0.45; out[14] = -1.95; out[15] = -0.65;
            out[17] = -0.45; out[19] = 1.95; out[20] = -0.65;
          }
          break;
        }
        case 17: { // 🎵 Kick-Ball-Change (8-Beat Cross Kick -> Body-Roll Walk-Back -> Pivot Hit!)
          if (!partB && !climax) {
            const lTurn = barB < 2;
            out[0] = (lTurn ? 0.1 : -0.1) * bounce; out[1] = 1.375 - 0.062 * pop;
            out[4] = (lTurn ? -0.22 : 0.22) * s1; out[5] = 0.11 * s1;
            out[7] = -out[4] * 1.1; out[8] = -0.14 * sin(ph * 2);
            out[12] = -0.55; out[14] = -0.75 - 0.45 * Math.max(0, -s1); out[15] = -1.1; out[16] = 0.45;
            out[17] = -0.55; out[19] = 0.75 + 0.45 * Math.max(0, s1); out[20] = -1.1; out[21] = -0.45;
            if (lTurn) { out[22] = -0.14 * bounce; out[23] = 0.19 * bounce; out[24] = 0.2 * bounce; }
            else { out[25] = 0.14 * bounce; out[26] = 0.19 * bounce; out[27] = 0.2 * bounce; }
          } else if (partB) {
            // Beats 4..6: Sassy body-roll glide & shoulder shimmy
            out[0] = 0.12 * s1; out[1] = 1.37 - 0.065 * pop; out[3] = -0.12 * sin(ph * 2);
            out[6] = 0.16 * cos(ph * 2); out[8] = -0.15 * sin(ph * 2);
            out[12] = -0.95; out[14] = -1.1; out[15] = -1.25; out[28] = 0.45 * s1;
            out[17] = -0.95; out[19] = 1.1; out[20] = -1.25; out[30] = -0.45 * s1;
            out[23] = Math.max(0, -s1) * 0.14; out[26] = Math.max(0, s1) * 0.14;
          } else {
            out[1] = 1.378 - 0.05 * pop; out[4] = smooth(climaxU) * 2 * pi;
            out[5] = 0.14 * s1; out[8] = -0.14 * s1;
            out[12] = -0.35; out[14] = -1.65; out[15] = -0.75;
            out[17] = -0.35; out[19] = 1.65; out[20] = -0.75;
          }
          break;
        }
        default: { // 18: 👑 Super Fever Encore (8-Beat Stadium Chorus -> Sky Punches -> 360° Encore Finale!)
          const fast = sin(ph * 2);
          if (!climax) {
            out[0] = 0.13 * s1; out[1] = 1.372 - 0.088 * pop;
            out[4] = 0.34 * s05; out[5] = 0.12 * s1;
            out[6] = 0.06 + 0.07 * pop; out[7] = 0.24 * s1; out[8] = -0.15 * s1;
            out[9] = -0.08; out[10] = 0.2 * s05; out[11] = -0.1 * s1;
            out[12] = -0.32 + 0.26 * fast; out[14] = partB ? -2.45 + 0.3 * s1 : -2.28 - 0.26 * bounce; out[15] = -0.52 - 0.35 * pop; out[16] = 0.25;
            out[17] = -0.32 - 0.26 * fast; out[19] = partB ? 2.45 + 0.3 * s1 : 2.28 + 0.26 * bounce; out[20] = -0.52 - 0.35 * pop; out[21] = -0.25;
            const lk = Math.max(0, -sin(ph)) * 0.23, rk = Math.max(0, sin(ph)) * 0.23;
            out[22] = -0.08 * lk; out[23] = lk; out[24] = 0.24 * lk;
            out[25] = 0.08 * rk; out[26] = rk; out[27] = 0.24 * rk;
          } else {
            // Beats 6..8: Explosive 360° Encore Spin + Superstar V-Reach
            out[1] = 1.38 + 0.06 * sin(climaxU * pi) - 0.05 * pop;
            out[4] = smooth(climaxU) * 2 * pi;
            out[12] = -0.25; out[14] = -2.42; out[15] = -0.25;
            out[17] = -0.25; out[19] = 2.42; out[20] = -0.25;
            out[23] = 0.16 * bounce; out[26] = 0.16 * bounce;
          }
          break;
        }
      }
    }

    const EASY_POOL = [1, 6, 9, 14, 17];
    const MID_POOL = [1, 2, 4, 5, 6, 7, 9, 10, 13, 14, 17];
    const PRO_POOL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
    const seedShift = (male * 5 + hairStyle * 3 + topIdx) % 11;

    function pickAutoMove(phraseIdx, lv, chain) {
      if (chain >= 4 && phraseIdx % 3 === 2) return 18;
      const pool = lv >= 6 ? PRO_POOL : lv >= 3 ? MID_POOL : EASY_POOL;
      return pool[(Math.max(0, phraseIdx) + seedShift) % pool.length];
    }

    function move(b, level, fx, pose, state) {
      const ph = b * pi, beat = sin(ph), wave = sin(ph * 0.5), pop = (1 - cos(ph * 2)) * 0.5;
      const hit = fx?.kind, miss = hit === 'M', spin = hit === 'F';
      const forcedMove = state?.moveId || 0;
      const typing = Boolean(state?.typing);
      const activeDance = Boolean(forcedMove > 0 || state?.demo || (hit && !miss) || (state?.beatUp && (state?.combo || 0) > 0));
      // From Level 6+ (or Shop demo), each choreography runs its full 8-beat 4-stage routine without cutting short!
      const longPhrase = Boolean(level >= 6 || fx?.longCycle || state?.hasRest || state?.demo);
      const phraseLen = longPhrase ? 8 : 4;

      // Live facial expression & natural blink scheduler
      const blinkCycle = mod(b * 0.42 + blinkSeed, 3.8);
      const finishElapsed = spin && fx ? Math.max(0, b - fx.b) : 99;
      const heartPeak = (forcedMove === 14 || (pose === 1 && Math.floor(mod(b, 8) / 4) === 0)) && mod(b, 8) < 1.5;
      const expr = miss
        ? 'miss'
        : finishElapsed < 3.5 || heartPeak || ((fx?.chain || state?.perfect || 0) >= 6 && mod(b, 4) < 1.0)
          ? 'happy'
          : blinkCycle > 3.66
            ? 'blink'
            : 'open';
      if (face.material !== faceMats[expr]) face.material = faceMats[expr];

      if (pose === 1) {
        writePose(pOut, Math.floor(mod(b, 16) / 8) ? 18 : 14, b, 8);
      } else if (pose === 2) {
        writePose(pOut, 1, b * 0.5, 2);
        pOut[0] *= 0.35; pOut[12] = -0.35; pOut[14] = -0.45; pOut[15] = -1.15;
        pOut[17] = -0.35; pOut[19] = 0.45; pOut[20] = -1.15;
      } else if (miss) {
        pOut.fill(0);
        pOut[0] = 0.05 * beat; pOut[1] = 1.27;
        pOut[6] = 0.5; pOut[8] = 0.12 * beat; pOut[9] = 0.26;
        pOut[12] = 0.15; pOut[14] = -0.32; pOut[15] = -0.22;
        pOut[17] = 0.15; pOut[19] = 0.32; pOut[20] = -0.22;
      } else if (activeDance) {
        // Anchor 8-beat choreography progression to beat-snapped SPACE hit (fx.snapBeat) so every Lv6+ turn plays a complete 8-beat routine locked to the drum grid!
        const anchor = fx?.snapBeat ?? fx?.b ?? 0;
        const relB = fx && !state?.demo && forcedMove === 0 ? b - anchor : b;
        const phraseIdx = fx?.moveTurn !== undefined && forcedMove === 0 && !state?.demo
          ? fx.moveTurn + Math.floor(Math.max(0, relB) / phraseLen)
          : Math.floor(Math.max(0, b) / phraseLen);
        const curId = forcedMove > 0 ? forcedMove : pickAutoMove(phraseIdx, level, fx?.chain || state?.perfect || 0);
        const prevId = forcedMove > 0 ? forcedMove : pickAutoMove(phraseIdx - 1, level, fx?.chain || 0);
        const crossWindow = fx && !state?.demo && forcedMove === 0 ? relB + 0.25 : mod(relB, phraseLen);
        if (curId !== prevId && crossWindow >= 0 && crossWindow < 0.65) {
          const alpha = smooth(crossWindow / 0.65);
          writePose(pA, prevId, relB, level);
          writePose(pB, curId, relB, level);
          for (let i = 0; i < 32; i++) {
            if (i === 4) {
              const dAng = Math.atan2(sin(pB[4] - pA[4]), cos(pB[4] - pA[4]));
              pOut[4] = pA[4] + dAng * alpha;
            } else {
              pOut[i] = lerp(pA[i], pB[i], alpha);
            }
          }
        } else {
          writePose(pOut, curId, relB, level);
        }
      } else {
        // Stylish Contrapposto Idol Idle / Arrow-Typing Rhythm Groove
        const g = typing ? 0.65 : 0.26;
        pOut.fill(0);
        pOut[0] = (typing ? 0 : 0.036) + 0.055 * beat * g;
        pOut[1] = 1.382 - (typing ? 0.046 : 0.016) * pop;
        pOut[4] = 0.18 * wave * g; pOut[5] = 0.07 * (typing ? beat : 1);
        pOut[6] = 0.04 + 0.035 * pop; pOut[7] = 0.12 * beat * g; pOut[8] = -0.07 * (typing ? beat : 1);
        pOut[9] = -0.03 + (typing ? 0.07 * pop : 0); pOut[10] = 0.1 * wave;
        pOut[12] = 0.14; pOut[14] = -(0.24 + 0.07 * wave); pOut[15] = typing ? -0.88 - 0.25 * pop : -0.26; pOut[16] = 0.14;
        pOut[17] = 0.2; pOut[19] = typing ? 0.62 + 0.22 * beat : 0.72; pOut[20] = typing ? -1.18 - 0.25 * pop : -0.78; pOut[21] = typing ? -0.62 : -1.42;
      }

      if (state?.dir && state?.dirAt && typeof performance !== 'undefined') {
        const dt = (performance.now() - state.dirAt) / 220;
        if (dt >= 0 && dt < 1) {
          const pulse = sin(dt * pi) * 0.28;
          if (state.dir.includes('LEFT')) { pOut[7] += pulse; pOut[14] -= pulse * 1.4; }
          if (state.dir.includes('RIGHT')) { pOut[7] -= pulse; pOut[19] += pulse * 1.4; }
          if (state.dir.includes('UP')) { pOut[1] += pulse * 0.09; pOut[6] -= pulse * 0.45; }
          if (state.dir.includes('DOWN')) { pOut[1] -= pulse * 0.12; pOut[6] += pulse * 0.45; }
        }
      }

      // Full-Cycle Finish Move Showcase: Double 720° Tornado Spin (0..2.2b) -> Power Knee-Drop Pose (2.2..4.6b) -> Continuous Encore Groove (4.6..8.85b)!
      if (spin && fx) {
        const el = Math.max(0, b - fx.b);
        if (el < 2.2) {
          const uSpin = el / 2.2;
          pOut[1] = 1.385 + 0.11 * sin(uSpin * pi);
          pOut[4] = smooth(uSpin) * (fx.longCycle ? 4 * pi : 2 * pi);
          pOut[12] = -0.25; pOut[14] = -2.38; pOut[15] = -0.35;
          pOut[17] = -0.25; pOut[19] = 2.38; pOut[20] = -0.35;
          pOut[26] = 0.18 * sin(uSpin * pi);
        } else if (fx.longCycle && el < 4.6) {
          const dip = sin(((el - 2.2) / 2.4) * pi);
          pOut[0] = 0.06 * dip; pOut[1] = 1.38 - 0.24 * dip;
          pOut[4] = -0.42 * dip; pOut[6] = 0.24 * dip; pOut[7] = 0.3 * dip;
          pOut[9] = -0.18 * dip; pOut[10] = 0.22 * dip;
          pOut[12] = -0.35; pOut[14] = -2.35; pOut[15] = -0.25;
          pOut[17] = -1.2; pOut[19] = 0.85; pOut[20] = -1.35;
          pOut[22] = -0.1 * dip; pOut[24] = 0.24 * dip;
          pOut[25] = 0.1 * dip; pOut[27] = -0.16 * dip;
        }
        // For el >= 4.6, writePose() already wrote the continuous Encore/Pro groove so the dancer keeps dancing smoothly into the next SPACE!
      }

      // Secondary spring-damper inertia for hair tails, skirt & wings!
      const dyVel = clamp(lastHipY - pOut[1], -0.12, 0.12);
      const yawVel = Math.abs(Math.atan2(sin(pOut[4] - lastYaw), cos(pOut[4] - lastYaw)));
      lastHipY = pOut[1];
      lastYaw = pOut[4];
      springLagY = lerp(springLagY, dyVel * 2.6, 0.35);
      springFlare = lerp(springFlare, clamp(yawVel * 0.85, 0, 0.48), 0.3);

      hip.position.set(pOut[0], pOut[1], pOut[2]);
      hip.rotation.set(pOut[3], pOut[4], pOut[5]);
      chest.rotation.set(pOut[6], pOut[7], pOut[8]);
      head.rotation.set(pOut[9], pOut[10], pOut[11] - chest.rotation.z * 0.45);

      const energy = activeDance || spin || pose === 1 ? 1 : typing ? 0.55 : 0.22;
      tails.forEach((tail, i) => {
        const sDir = i % 2 ? 1 : -1;
        tail.rotation.set(
          0.07 + 0.09 * pop * energy + springLagY + springFlare * 0.55,
          0,
          sDir * (0.06 + 0.09 * Math.abs(beat) * energy + springFlare) + 0.07 * beat * energy
        );
      });
      wings.forEach(({ g: w, s }) => {
        w.rotation.y = -s * (0.16 + 0.25 * pop * energy + springFlare * 0.6);
        w.rotation.z = s * 0.09 * sin(ph);
      });
      if (halo) {
        halo.position.y = 0.355 + 0.022 * sin(ph);
        halo.rotation.y = b * 0.65;
      }
      skirt.rotation.x = -0.09 - 0.16 * Math.abs(beat) * energy - 0.08 * pop * energy - springFlare * 0.45;
      skirt.rotation.z = 0.055 * beat * energy;

      for (const { s, arm, elbow, hand, leg, knee, foot } of limbs) {
        const isR = s === 1;
        const fDx = pOut[isR ? 25 : 22];
        const fLift = pOut[isR ? 26 : 23];
        const fDz = pOut[isR ? 27 : 24];

        const dx = s * (male ? 0.104 : 0.092) + fDx - hip.position.x;
        const dz = 0.045 + fDz;
        const dy = Math.max(0.32, hip.position.y - 0.126 - fLift);
        const bend = 2 * Math.acos(Math.min(1, Math.hypot(dx, dy, dz) / 1.268));

        leg.rotation.order = 'ZXY';
        leg.rotation.z = Math.atan2(dx, dy);
        leg.rotation.x = -Math.atan2(dz, Math.hypot(dy, dx)) - bend / 2;
        knee.rotation.x = bend;
        foot.rotation.order = 'XZY';
        foot.rotation.x = -leg.rotation.x - bend + (fLift > 0.08 ? 0.22 : 0);
        foot.rotation.z = -leg.rotation.z;
        foot.rotation.y = s * 0.13;

        arm.rotation.set(pOut[isR ? 17 : 12], pOut[isR ? 18 : 13], pOut[isR ? 19 : 14]);
        elbow.rotation.set(pOut[isR ? 20 : 15], 0, pOut[isR ? 21 : 16]);
        hand.rotation.set(pOut[isR ? 30 : 28], 0, pOut[isR ? 31 : 29]);
      }
    }

    assembleSkinnedCharacter(root, bones, face, customGeos, atlasMat);
    return { root, head, move };
  }

  // ============================================================================
  // 6. STAGE RENDERER, LIGHTING & GAMEPLAY HIT / BEAT-UP DRIVER
  // ============================================================================
  let active = null;
  const headGrades = {
    P: ['Perfect', '#ff97ff', '#c531fa'],
    G: ['Great', '#bcff62', '#26dc63'],
    C: ['Cool', '#7cffff', '#289bff'],
    B: ['Bad', '#ffb5ce', '#ff4284'],
    M: ['Miss', '#ffae68', '#ff433a'],
  };

  // Judgments are independent of dance effects (a spin can outlast several Beat Up hits).
  function headJudgment(msg, now) {
    if (msg.t !== 'M' && msg.t !== 'H') return null;
    const key = msg.t === 'M' ? 'M' : String(msg.j || '').charAt(0).toUpperCase();
    if (!headGrades[key]) return null;
    const beatUp = msg.bu !== undefined;
    const count = key === 'P' && Number.isSafeInteger(msg.p) ? Math.max(0, msg.p - (beatUp ? 0 : 1)) : 0;
    return {key, count, start:now, duration:beatUp ? 540 : 1150};
  }

  function drawHeadGrade(ctx, hit, x, bottom, width, height, now, reduced) {
    const [word, top, base] = headGrades[hit.key];
    const age = Math.max(0, now-hit.start), phase = age/hit.duration;
    const bonus = hit.count ? '×'+hit.count : '';
    const weight = 'italic 900 32px Arial, sans-serif';
    ctx.save();
    ctx.font = weight;
    const stretch = bonus ? .86 : .94;
    const wordW = ctx.measureText(word).width * stretch;
    const extra = bonus ? ctx.measureText(bonus).width + 17 : 0;
    const scale = Math.min(width/(wordW+extra+16), height/49);
    const pop = reduced ? 1 : age < 75 ? .72+.28*age/75 : .94+.06*Math.max(0,1-(age-75)/100);
    ctx.translate(x,bottom-24*scale);
    ctx.scale(scale*pop, scale*pop);
    ctx.globalAlpha = clamp((1-phase)*5,0,1);
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    function lettering(text, cx, light, dark) {
      const ink=ctx.createLinearGradient(0,-14,0,11);
      ink.addColorStop(0,'#ffffff');
      ink.addColorStop(.36,light);
      ink.addColorStop(.52,dark);
      ink.addColorStop(1,light);
      ctx.lineWidth=10;
      ctx.strokeStyle='#25112c';
      ctx.strokeText(text,cx,13);
      ctx.lineWidth=9;
      ctx.strokeStyle='#fffdf6';
      ctx.strokeText(text,cx,10);
      ctx.lineWidth=5;
      ctx.strokeStyle='#2b1237';
      ctx.strokeText(text,cx,10);
      ctx.fillStyle=ink;
      ctx.fillText(text,cx,10);
    }
    ctx.save();
    ctx.translate(-extra/2,0);
    ctx.scale(stretch,1);
    lettering(word,0,top,base);
    ctx.restore();
    if (bonus) {
      const cx=wordW/2+3;
      ctx.beginPath();
      for (let j=0;j<24;j++) {
        const a=j*Math.PI/12, r=j%2 ? .66 : 1;
        ctx.lineTo(cx+Math.cos(a)*r*extra*.54,Math.sin(a)*r*23);
      }
      ctx.closePath();
      ctx.fillStyle='#ff76fa';
      ctx.fill();
      ctx.lineWidth=2;
      ctx.strokeStyle='#fff';
      ctx.stroke();
      lettering(bonus,cx,'#ff627e','#f80031');
    }
    ctx.restore();
  }


  function stop() { active?.(); active = null; }

  function show(host, { players, session, name, shop = false, result = false, preview = false, venue = null }) {
    stop();
    if (!host || (!shop && !preview && bag.off)) return;
    try {
      if (!renderer) renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      if (shop) host.textContent = tr('Cần bật WebGL để xem nhân vật');
      return;
    }
    const canvas = renderer.domElement;
    host.append(canvas);
    host.classList.add('show3d');

    const scene = new T.Scene(), camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 40);
    scene.add(new T.HemisphereLight(0xfff9fe, 0xd6d0bd, 1.22));
    const keyLight = new T.DirectionalLight(0xfff6f0, 1.52);
    keyLight.position.set(3.2, 5.4, 5.5);
    scene.add(keyLight);
    const rim = new T.DirectionalLight(0x7fd5ee, 1.4);
    rim.position.set(-2.8, 3.5, -4.2);
    scene.add(rim);
    const kicker = new T.DirectionalLight(0xff9667, 1.05);
    kicker.position.set(2.8, 2.4, -3.6);
    scene.add(kicker);

    const lights = [];
    if (venue !== null) {
      host.classList.add('venueArt');
      host.dataset.venue = venue;
    }
    if (!preview && venue === null) {
    if (!materials.has('wall')) {
      const panel = document.createElement('canvas');
      panel.width = 1536;
      panel.height = 512;
      const c = panel.getContext?.('2d');
      if (c) {
        // Concentric stage panels echo the grooves in the lobby.
        c.fillStyle='#20211e';
        c.fillRect(0,0,1536,512);
        c.save();
        c.translate(768,269);
        for(let radius=108;radius<900;radius+=14){
          c.strokeStyle=radius<300?'#a85939':'#505048';
          c.lineWidth=radius%56===10?3:1.5;
          c.beginPath();c.arc(0,0,radius,0,pi*2);c.stroke();
        }
        c.fillStyle='#ed663e';
        c.beginPath();c.arc(0,0,206,0,pi*2);c.fill();
        c.fillStyle='#ff9769';
        for(let i=-10;i<11;i++){
          const y=i*18;
          const dx=Math.sqrt(206*206-y*y);
          c.fillRect(-dx,y,dx*2,Math.max(1,i+3));
        }
        c.restore();
      }
      const map = new T.CanvasTexture(panel);
      if (T.SRGBColorSpace) map.colorSpace = T.SRGBColorSpace;
      materials.set('wall', new T.MeshBasicMaterial({ map }));
    }
    const wall = new T.Mesh((geometries.wall ??= new T.PlaneGeometry(11.4, 3.8)), materials.get('wall'));
    wall.position.set(0, 1.17, -3.3);
    scene.add(wall);

    for (const s of [-1, 1]) {
      const c = s === 1 ? '#f48b5b' : '#96dbcc';
      for (let i = 0; i < 5; i++) {
        const x = s * (1.8 + i * 1.07);
        const a = box(scene, c, x, 0.8, -3, 0.025, 6, 0.015, false);
        lights.push({ a, s, i });
        for (let j = 0; j < 4; j++) box(scene, c, x, 0.25 + j * 0.19, -2, 0.62, 0.039, 0.08, false);
      }
    }
    for (let i = -14; i <= 14; i++) box(scene, '#6b6152', i * 0.62, -0.044, 0, 0.014, 0.015, 10, false);
    for (let i = -5; i <= 5; i++) box(scene, '#6b6152', 0, -0.044, i * 0.55, 18, 0.015, 0.014, false);

    }
    const cast = [], effects = new Map();
    let angle = -0.15, drag = false, startX = 0, prev = 0, raf, last = '', layout = '';
    canvas.onpointerdown = shop ? (e) => { canvas.setPointerCapture(e.pointerId); drag = true; startX = e.clientX; } : null;
    canvas.onpointermove = shop ? (e) => { if (drag) { angle += (e.clientX - startX) * 0.019; startX = e.clientX; } } : null;
    canvas.onlostpointercapture = () => (drag = false);

    // Use the rendered pose, including jumps and camera pitch. Each dancer owns a
    // horizontal slot so neighboring streaks cannot cover one another.
    const judgments = new Map(), anchor = new T.Vector3();
    const layer = name ? document.createElement('canvas') : null;
    const overlay = layer?.getContext('2d');
    if (layer) {
      layer.className='headGrades';
      layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
      layer.setAttribute('aria-hidden','true');
      host.append(layer);
    }
    let hadGrades = false;
    function paintGrades(now,w,h,reduced) {
      if (!overlay || (!judgments.size && !hadGrades)) return;
      for (const [id, hit] of judgments) {
        if (now-hit.start >= hit.duration) judgments.delete(id);
      }
      hadGrades = judgments.size > 0;
      const ratio=Math.min(2,Math.max(1.5,devicePixelRatio || 1));
      if(layer.width!==Math.round(w*ratio)) layer.width=Math.round(w*ratio);
      if(layer.height!==Math.round(h*ratio)) layer.height=Math.round(h*ratio);
      overlay.setTransform(ratio,0,0,ratio,0,0);
      overlay.clearRect(0,0,w,h);
      const gap=cast.length>1 ? (cast[1].root.position.x-cast[0].root.position.x)*w/(2*camera.right) : w;
      for(const d of cast) {
        const hit=judgments.get(d.id);
        d.tag.style.visibility=hit?'hidden':'';
        if(!hit) continue;
        anchor.setFromMatrixPosition(d.head.matrixWorld).project(camera);
        const center=(1+d.root.position.x/camera.right)*w/2;
        const x=center+clamp((1+anchor.x)*w/2-center,-gap*.06,gap*.06);
        const available=(1-anchor.y)*h/2-.36*h/(camera.top-camera.bottom);
        const height=clamp(h*.19,22,54);
        const bottom=clamp(available,Math.min(height,h*.19),h*.55);
        const width=Math.min(gap*.86,2*Math.min(x,w-x)-4);
        drawHeadGrade(overlay,hit,x,bottom,width,Math.min(bottom,height),now,reduced);
      }
    }

    function rebuild(list, w, h) {
      for (const d of cast) { scene.remove(d.root); release(d.root); d.tag?.remove(); }
      cast.length = 0;
      const height = Math.max(shop ? 2.98 : name ? 3.74 : 3.55, (list.length * 1.56 + 0.14) * h / w);
      camera.top = height / 2;
      camera.bottom = -height / 2;
      camera.right = height * w / h / 2;
      camera.left = -camera.right;
      camera.updateProjectionMatrix();
      list.forEach(({ id, look }, i) => {
        const cl = clean(look);
        const d = model(scene, cl);
        d.id = id;
        const n = list.length;
        d.root.position.x = (i - (n - 1) / 2) * Math.min(name ? 2.75 : 2.04, (camera.right * 2 - 0.2) / n);
        const ringCol = shop ? (cl[0] === 1 ? '#4ea8ff' : '#ff70c8') : i === Math.floor(n / 2) ? '#49faff' : '#ff70e2';
        ring(d.root, ringCol, 0.72, 0.017, 0.025);
        ring(d.root, '#7672ed', 0.81, 0.016);
        if (name) {
          d.tag = document.createElement('span');
          d.tag.className = 'dancerTag';
          d.tag.dataset.id = id;
          d.tag.dataset.look = cl.join('');
          d.tag.append(name(id));
          host.append(d.tag);
          d.tag.style.left = 50 + 50 * d.root.position.x / camera.right + '%';
        }
        cast.push(d);
      });
    }

    function frame(now) {
      if (!host.isConnected) { stop(); return; }
      raf = requestAnimationFrame(frame);
      if (now - prev < 32 || document.hidden) return;
      prev = now;
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      const state = session?.(), b = state?.beat ?? now / 520;
      const all = players(), cap = Math.max(1, Math.min(5, Math.floor(w / 101))), n = Math.min(cap, all.length);
      const list = all.slice(1, n);
      if (n > 1 && all.length > n) {
        const p = Math.floor(Math.max(0, b) / 16) * (n - 1);
        for (let i = 0; i < n - 1; i++) list[i] = all[1 + (i + p) % (all.length - 1)];
      }
      if (all.length) list.splice(Math.floor(n / 2), 0, all[0]);
      const signature = JSON.stringify(list);
      if (layout !== w + 'x' + h || last !== signature) {
        layout = w + 'x' + h;
        last = signature;
        renderer.setPixelRatio(shop ? Math.max(1.5, Math.min(devicePixelRatio, 2)) : Math.min(devicePixelRatio, 1.5));
        renderer.setSize(w, h, false);
        rebuild(list, w, h);
      }
      const steady = shop || result || matchMedia('(prefers-reduced-motion:reduce)').matches;
      const pitch = steady ? 0.048 : 0.078 + 0.038 * sin(b * pi / 8);
      const focus = state?.focus || 0;
      const aim = shop ? [1.185, 2.28, 1.94][focus] : name ? 1.58 : 1.47;
      const zoom = shop ? [0.87, 3.6, 1.92][focus] : 1;
      if (camera.zoom !== zoom) { camera.zoom = zoom; camera.updateProjectionMatrix(); }
      camera.position.set(0, aim + 10 * sin(pitch), 10 * cos(pitch));
      camera.lookAt(0, aim, 0);
      for (const { a, s, i } of lights) a.rotation.z = s * (0.39 + 0.16 * sin(0.66 * b + i * 0.7));
      for (const d of cast) {
        const fx = effects.get(d.id);
        if (fx) {
          fx.t = clamp((b - fx.b) / fx.length, 0, 1);
          if (fx.t >= 1) effects.delete(d.id);
        }
        d.root.rotation.y = shop ? angle : 0;
        const activeFx = state?.demo ? { kind: 'P', chain: 4, t: 0 } : effects.get(d.id);
        d.move(b, state?.level || 1, activeFx, result ? (players()[0].winner ? 1 : 2) : 0, state);
      }
      renderer.render(scene, camera);
      paintGrades(now,w,h,steady);
    }

    active = () => {
      cancelAnimationFrame(raf);
      release(scene);
      host.classList.remove('show3d','venueArt');
      delete host.dataset.venue;
      host.replaceChildren();
      canvas.onpointerdown = canvas.onpointermove = canvas.onlostpointercapture = null;
    };
    raf = requestAnimationFrame(frame);

    return (id, msg) => {
      if (msg.t === 'A') return;
      const s = session?.();
      if (!s) return;
      if (overlay) {
        const hit = headJudgment(msg, performance.now());
        if (hit) judgments.set(id,hit);
      }
      const grade = String(msg.j || '')[0];
      const prevFx = effects.get(id);
      if (msg.bu !== undefined && grade !== 'M' && msg.t !== 'M') {
        if (prevFx?.kind === 'F' && prevFx.t < 0.95) return;
        const spinMilestone = (msg.c || 0) > 0 && msg.c % 20 === 0;
        const kind = spinMilestone ? 'F' : grade || 'P';
        effects.set(id, {
          kind,
          chain: msg.p || 0,
          b: s.beat,
          snapBeat: prevFx?.snapBeat ?? Math.round(s.beat),
          length: spinMilestone ? 2.2 : 4.4,
          longCycle: true,
          moveTurn: prevFx?.moveTurn ?? 0,
          t: 0,
        });
        return;
      }
      const isMiss = msg.t === 'M' || grade === 'M';
      const hasRest = Number.isInteger(msg.b) && s.barRest
        ? s.barRest(msg.b)
        : Boolean(s.hasRest || (s.level || 1) >= 6 || s.finish);
      const isFin = Number.isInteger(msg.b) && s.barFinish
        ? s.barFinish(msg.b)
        : Boolean(s.finish);
      const kind = isMiss ? 'M' : isFin ? 'F' : grade || 'P';
      // Level 1..5 = 4 beats between SPACE hits (4.65b with early/late tolerance).
      // Level 6..9 & Finish Move = 8 beats (4b Rest Showcase + 4b Next Arrow Measure = 8.85b non-stop!).
      const length = isMiss ? 1.6 : hasRest ? 8.85 : 4.65;
      effects.set(id, {
        kind,
        chain: msg.p || 0,
        b: s.beat,
        snapBeat: Math.round(s.beat),
        length,
        longCycle: hasRest,
        moveTurn: (prevFx?.moveTurn ?? -1) + 1,
        t: 0,
      });
    };
  }

  // ============================================================================
  // 7. SEPARATED SHOP ĐỒ NỮ (0) & SHOP ĐỒ NAM (1) + 18-MOVE 3D PREVIEWER
  // ============================================================================
  function shop(onChange, initialGender) {
    if (document.querySelector('dialog[open]')) return;
    let gender = initialGender === 0 || initialGender === 1 ? initialGender : bag.look[0];
    let look = clean(bag.looks[gender] || [gender, 1, 0, 0, 0, 0, 0, 0, gender ? 0 : 1]);
    let tab = 2, ownedOnly = false, demo = true, focus = 0, moveId = 0;

    const dialog = document.createElement('dialog');
    dialog.className = 'fashion';
    dialog.dataset.gender = String(gender);
    dialog.innerHTML = `
      <div class="fashionTitle">
        <div class="shopGenderTabs" role="tablist" aria-label="${tr("Chọn khu vực Shop")}">
          <button type="button" class="genderTab fem" data-g="0">${tr("Shop nữ")}</button>
          <button type="button" class="genderTab male" data-g="1">${tr("Shop nam")}</button>
        </div>
        <strong></strong>
        <button type="button" class="closeShop" aria-label="${tr("Đóng")}">✕</button>
      </div>
      <div class="fashionBody">
        <div class="mirror">
          <div class="runway"></div>
          <button type="button" class="tryDance">${tr("Ⅱ Tạm dừng")}</button>
          <button type="button" class="zoomDance">${tr("Toàn thân")}</button>
          <div class="dancePreviewBar">
            <button type="button" class="prevMove" title="${tr("Bước nhảy trước")}">◀</button>
            <select class="movePick" aria-label="${tr("Chọn bước nhảy thử")}"></select>
            <button type="button" class="nextMove" title="${tr("Bước nhảy tiếp")}">▶</button>
          </div>
          <small class="dragHint">${tr("↔ Kéo chuột / chạm xoay 360°")}</small>
        </div>
        <section>
          <div class="shopSubHdr">
            <span class="shopBadge"></span>
            <em class="activeCharNote"></em>
          </div>
          <nav></nav>
          <div class="pieces"></div>
          <div class="looks"></div>
          <div class="buy">
            <button type="button" class="resetBtn">${tr("Hoàn tác")}</button>
            <button type="button" class="randomBtn" title="${tr("Phối thử ngẫu nhiên")}">${tr("Phối thử")}</button>
            <button type="button" class="primary"></button>
          </div>
          <small role="status"></small>
        </section>
      </div>`;
    document.body.append(dialog);
    dialog.showModal();

    const q = (s) => dialog.querySelector(s);
    const moveSel = q('.movePick');
    DANCE_MOVES.forEach((label, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = tr(label);
      moveSel.append(opt);
    });

    const syncMoveUi = () => {
      moveSel.value = String(moveId);
      if (!demo) {
        demo = true;
        q('.tryDance').textContent = tr('Ⅱ Tạm dừng');
      }
    };
    moveSel.onchange = () => { moveId = Number(moveSel.value) || 0; syncMoveUi(); };
    q('.prevMove').onclick = () => { moveId = (moveId + DANCE_MOVES.length - 1) % DANCE_MOVES.length; syncMoveUi(); };
    q('.nextMove').onclick = () => { moveId = (moveId + 1) % DANCE_MOVES.length; syncMoveUi(); };

    q('.zoomDance').onclick = () => {
      focus = (focus + 1) % 3;
      q('.zoomDance').textContent = [tr('Toàn thân'), tr('Cận mặt'), tr('Nửa người')][focus];
    };
    q('.tryDance').onclick = () => {
      demo = !demo;
      q('.tryDance').textContent = demo ? tr('Ⅱ Tạm dừng') : tr('▷ Thử nhảy');
    };

    dialog.querySelectorAll('.genderTab').forEach((btn) => {
      btn.onclick = () => {
        const nextG = Number(btn.dataset.g) ? 1 : 0;
        if (nextG === gender) return;
        gender = nextG;
        dialog.dataset.gender = String(gender);
        look = clean(bag.looks[gender]);
        ownedOnly = false;
        paint(`${tr("Đang xem")} ${tr(CATALOG[gender].label)} ${tr("riêng biệt.")}`);
      };
    });

    function addBtn(parent, label, fn, on) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.onclick = fn;
      btn.classList.toggle('picked', !!on);
      q(parent).append(btn);
      return btn;
    }

    function listForSlot(g, slot) {
      const cat = CATALOG[g];
      if (slot === 1) return SHARED.skin.map(([t, c, p]) => ({ title: t, c1: c, c2: c, price: p }));
      if (slot === 2) return SHARED.iris.map(([t, c, p]) => ({ title: t, c1: c, c2: '#ffffff', price: p }));
      if (slot === 8) return SHARED.hairColor.map(([t, c1, c2, , p]) => ({ title: t, c1, c2, price: p }));
      const src = { 3: cat.hair, 4: cat.top, 5: cat.bottom, 6: cat.shoe, 6.5: [], 7: cat.extra }[slot] || [];
      return src.map((row) => ({
        title: row[0],
        c1: row[1],
        c2: row.length > 3 ? row[2] : row[1],
        price: row.at(-1),
      }));
    }

    function paint(note = '') {
      const cat = CATALOG[gender];
      const sets = gender ? bag.setsM : bag.setsF;
      const savedGenderLook = bag.looks[gender];
      const isActiveGender = bag.look[0] === gender;

      dialog.querySelectorAll('.genderTab').forEach((b) => b.classList.toggle('active', Number(b.dataset.g) === gender));
      q('strong').textContent = '◆ ' + bag.coins + ` ${tr("xu")}`;
      q('.shopBadge').textContent = `${tr("Trang phục")} ${tr(cat.short).toLowerCase()}`;
      q('.activeCharNote').textContent = isActiveGender
        ? `${tr("✓ Đang ra sân với nhân vật")} ${tr(cat.short)}`
        : `${tr("Đang ra sân:")} ${tr(CATALOG[bag.look[0]].short)} ${tr("· Bấm Mặc để đổi sang")} ${tr(cat.short)}`;
      q('[role=status]').textContent = note || tr('Nhận 6 xu sau mỗi 3 lượt đạt từ Bad trở lên (tối đa 180 xu/trận).');

      for (const s of ['nav', '.pieces', '.looks']) q(s).replaceChildren();

      cat.tabs.forEach((label, tIdx) => addBtn('nav', tr(label), () => { tab = tIdx; paint(); }, tab === tIdx));

      const slot = TAB_TO_SLOT[tab];
      const items = listForSlot(gender, slot);
      const total = look.reduce((sum, idx, k) => sum + costOf(gender, k, idx), 0);

      addBtn('.looks', globalThis.JamHeroI18n?.lang === "en" ? (ownedOnly ? "All items" : "Closet") : ownedOnly ? `${tr("Tất cả")} ${tr(cat.short)}` : `${tr("Tủ đồ")} ${tr(cat.short)}`, () => { ownedOnly = !ownedOnly; paint(); }, ownedOnly);
      for (let i = 0; i < 4; i++) {
        const tag = globalThis.JamHeroI18n?.lang === "en" ? String(i + 1) : `${tr(cat.short)} ${i + 1}`;
        addBtn('.looks', sets[i] ? `${tr("Bộ")} ${tag}` : `${tr("+ Lưu")} ${tag}`, () => {
          if (sets[i]) {
            look = clean([gender, ...sets[i].slice(1)]);
            paint(`${tr("Đã mở Bộ")} ${tag}`);
          } else if (total) {
            paint(tr('Hãy mua các món đang thử trước khi lưu vào tủ.'));
          } else {
            sets[i] = look.slice();
            save();
            paint(`${tr("Đã lưu Bộ")} ${tag}`);
          }
        });
      }
      const savedIdx = sets.findIndex((x) => x && String(clean(x)) === String(look));
      if (savedIdx >= 0) {
        addBtn('.looks', tr('Xóa bộ'), () => { sets[savedIdx] = null; save(); paint(tr('Đã xóa bộ lưu.')); });
      }

      let shown = 0;
      items.forEach((it, idx) => {
        const price = costOf(gender, slot, idx);
        if (ownedOnly && price) return;
        shown++;
        const btn = addBtn('.pieces', tr(it.title), () => { look[slot] = idx; paint(); }, look[slot] === idx);
        btn.style.setProperty('--swatch', it.c1);
        btn.style.setProperty('--swatch2', it.c2);
        const sub = document.createElement('small');
        const wornNow = isActiveGender ? bag.look[slot] === idx : savedGenderLook[slot] === idx;
        sub.textContent = price ? `${price} ${tr("xu")}` : wornNow ? (isActiveGender ? tr('Đang mặc') : `${tr("Đã chọn (")}${tr(cat.short)})`) : tr('Đã có');
        btn.append(sub);
      });
      if (!shown) {
        const empty = document.createElement('small');
        empty.textContent = tr('Chưa có món mới trong mục này. Bấm xem tất cả để mua thêm!');
        q('.pieces').append(empty);
      }

      const buy = q('.buy .primary');
      buy.disabled = total > bag.coins;
      if (buy.disabled) {
        q('[role=status]').textContent = `${tr("Còn thiếu")} ${total - bag.coins} ${tr("xu. Hãy nhảy thêm vài ván hoặc chọn món miễn phí!")}`;
      }
      buy.textContent = total
        ? `${tr("Mua & Mặc (")}${tr(cat.short)}) · ${total} ${tr("xu")}`
        : isActiveGender && String(look) === String(bag.look)
          ? `${tr("Đang mặc nhân vật")} ${tr(cat.short)}`
          : `${tr("Mặc nhân vật")} ${tr(cat.short)} ${tr("này")}`;

      buy.onclick = () => {
        if (total > bag.coins) return;
        look.forEach((idx, k) => {
          if (costOf(gender, k, idx)) bag.owned.push(`${gender}:${k}:${idx}`);
        });
        bag.coins -= total;
        bag.looks[gender] = look.slice();
        bag.look = look.slice();
        onChange?.();
        paint(save() ? `${tr("Đã mặc trang phục")} ${tr(cat.short)} ${tr("và đồng bộ phòng chơi!")}` : tr('Chưa thể lưu trên thiết bị này.'));
      };
    }

    q('.resetBtn').onclick = () => {
      look = clean(bag.looks[gender]);
      paint(tr('Đã khôi phục trang phục đã lưu.'));
    };
    q('.randomBtn').onclick = () => {
      const cat = CATALOG[gender];
      const pick = (n) => Math.floor(Math.random() * n);
      look = clean([
        gender,
        look[1],
        pick(SHARED.iris.length),
        pick(cat.hair.length),
        pick(cat.top.length),
        pick(cat.bottom.length),
        pick(cat.shoe.length),
        pick(cat.extra.length),
        pick(SHARED.hairColor.length),
      ]);
      paint(`${tr("Đã phối ngẫu nhiên 1 bộ")} ${tr(cat.short)}!`);
    };
    q('.closeShop').onclick = () => dialog.close();
    dialog.addEventListener('close', () => {
      if (q('canvas')) stop();
      dialog.remove();
    });

    paint();
    show(q('.runway'), {
      shop: true,
      session: () => ({ demo, level: 8, focus, moveId }),
      players: () => [{ id: 'me', look }],
    });
  }

  J.Dance = {
    init,
    show,
    stop,
    shop,
    reward,
    clean,
    model,
    DANCE_MOVES,
    CATALOG,
    look: () => bag.look,
    enabled: () => !bag.off,
    toggle() { bag.off = !bag.off; save(); },
  };
})(window.JamHero, window.THREE);

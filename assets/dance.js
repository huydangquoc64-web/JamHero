(function (J, T) {
  'use strict';
  const pi = Math.PI, sin = Math.sin, cos = Math.cos;
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  };

  // ============================================================================
  // 1. SHARED TRAITS & STRICTLY SEPARATED FEMALE (0) / MALE (1) CATALOGS
  // look array (9 ints): [gender, skin, iris, hairStyle, top, bottom, shoe, extra, hairColor]
  // ============================================================================
  const SHARED = {
    skin: [
      ['Trắng sứ', '#ffd8c2', 0],
      ['Hồng đào', '#ffc5a6', 0],
      ['Mật ong', '#dca07a', 0],
      ['Nâu ấm', '#b87856', 0],
      ['Ca cao', '#8f553f', 0],
    ],
    iris: [
      ['Biển xanh', '#26a4de', 0],
      ['Hổ phách', '#d97a2b', 0],
      ['Thạch anh tím', '#9b5de5', 0],
      ['Ngọc lục bảo', '#1dd3b0', 0],
      ['Hồng Ruby', '#ff4d8d', 40],
      ['Bạc Ngân hà', '#8fa8d6', 40],
    ],
    hairColor: [
      ['Đêm tím', '#352d58', '#7c72bd', '#211a3a', 0],
      ['Hồng anh đào', '#ff6b95', '#ffd0df', '#9c2d5c', 0],
      ['Bạc hà Cyber', '#2ecfc6', '#a8fff7', '#156d72', 0],
      ['Bạch kim', '#e4e1ff', '#ffffff', '#948fb8', 0],
      ['Đỏ Ruby', '#d62949', '#ff8fa3', '#6e1228', 60],
      ['Nâu Trà sữa', '#8a5a44', '#cfa07e', '#4d2e22', 60],
      ['Xanh Tinh vân', '#2b59ff', '#80bfff', '#16287a', 60],
      ['Vàng Ánh kim', '#f5bd33', '#fff0a6', '#9e6b14', 60],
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
        ['Khoác Racing Crop', '#16d6eb', '#ffffff', 0],
        ['Áo Thủy thủ Idol', '#fff6fb', '#ff6495', 110],
        ['Len trễ vai Đào', '#ff85a9', '#ffe3ec', 120],
        ['Corset Cyber Neon', '#252042', '#3bf4fb', 150],
        ['Hoodie Tai thỏ Crop', '#b983ff', '#fff5ff', 130],
        ['Blazer Nữ sinh', '#2a3356', '#ff5c8a', 140],
        ['Áo ống Sao đêm', '#ff3868', '#ffd166', 130],
        ['Gile Da Đỏ Diva', '#d82348', '#e5ecf8', 150],
        ['Yếm Lễ hội Ánh kim', '#ffc442', '#9363ff', 160],
        ['Phao ngắn Y2K', '#80ed99', '#ffffff', 140],
      ],
      bottom: [
        ['Chân váy Xếp ly', '#49476e', '#ff6495', 0],
        ['Váy xòe Tầng Idol', '#ff6b9d', '#fff5fb', 120],
        ['Cargo Túi hộp Nữ', '#252842', '#3bf4fb', 110],
        ['Short Jeans + Tất đùi', '#3d6cb9', '#1c1d33', 110],
        ['Quần ống loe Y2K', '#2d264c', '#ff99c8', 130],
        ['Váy chữ A Khóa kéo', '#1d1e30', '#d8e2ff', 120],
        ['Jogger Phản quang', '#e9edff', '#16d6eb', 100],
        ['Váy Bút chì Xẻ tà', '#7b2cbf', '#ffd166', 130],
      ],
      shoe: [
        ['Sneaker Đế xuồng Cloud', '#e5efff', '#72efdd', 0],
        ['Bốt Chiến binh Cao cổ', '#1c1d30', '#ff5d8f', 110],
        ['Giày Mary Jane Idol', '#23192d', '#ff85a9', 90],
        ['Sneaker Laser Neon', '#1d2440', '#80ff95', 120],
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
        ['Cánh Thiên thần Pha lê', '#b8f2ff', 220],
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
        ['Tóc dựng Streetwear', '#3bf4fb', 0],
        ['Undercut Vuốt ngược', '#8d99ae', 90],
        ['Xoăn Layer Lãng tử', '#c77dff', 100],
        ['Mullet Hiện đại', '#ff6b6b', 110],
        ['Anime Bất đối xứng', '#e0e7ff', 110],
        ['Samurai Buộc nửa', '#ffd166', 120],
        ['Buzz Cut Phá cách', '#4cc9f0', 80],
      ],
      top: [
        ['Khoác Techwear Cyan', '#1b243b', '#2ef2ff', 0],
        ['Áo Bomber Varsity', '#284b9e', '#f8f9ff', 120],
        ['Hoodie Oversize + Xích', '#302b4f', '#c77dff', 120],
        ['Áo Khoác Da Biker', '#191a26', '#ef233c', 150],
        ['Suit Tổng tài Lịch lãm', '#1b2038', '#e5ecf8', 160],
        ['Áo Bóng rổ Street', '#ef233c', '#ffd166', 110],
        ['Giáp vai Cyber Neon', '#19223c', '#56cfe1', 170],
        ['Sơ mi Khoác Layer', '#3a7ca5', '#ffffff', 120],
        ['Áo Đua xe Pro Moto', '#d90429', '#edf2f4', 150],
        ['Gile Phao Streetwear', '#ff9f1c', '#22263d', 140],
      ],
      bottom: [
        ['Cargo Dây đai Tech', '#20243a', '#2ef2ff', 0],
        ['Jogger Phản quang Nam', '#1c2033', '#72efdd', 100],
        ['Jeans Ống rộng Skater', '#345995', '#dce6f7', 110],
        ['Quần Âu + Xích bạc', '#1a1c2c', '#c6d1eb', 120],
        ['Short Bóng rổ Layer', '#262944', '#ef233c', 100],
        ['Quần Da Moto Biker', '#171824', '#adb5bd', 130],
        ['Quần Dù B-Boy Rộng', '#dce2f0', '#3a86ff', 120],
        ['Quần Punk Đai chéo', '#4a1525', '#e5ecf8', 140],
      ],
      shoe: [
        ['High-Top Street Đỏ Đen', '#e63946', '#f8f9ff', 0],
        ['Sneaker Đế khí Neon', '#1d2642', '#3bf4fb', 110],
        ['Bốt Chiến thuật Cổ cao', '#191b28', '#6c757d', 120],
        ['Giày Tây Chelsea', '#181622', '#d4a373', 110],
        ['Giày Skate Chunky', '#2b2d42', '#ffd166', 90],
        ['Giày Cyber Mecha', '#222a48', '#80ff95', 130],
        ['Sneaker Trắng Minimal', '#f4f7ff', '#3a86ff', 90],
      ],
      extra: [
        ['Tai nghe Studio Pro', '#3bf4fb', 0],
        ['Không dùng', '#31374e', 0],
        ['Kính Đen Ngầu', '#16192b', 80],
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

  // Tab index -> slot index in look array [gender, skin, iris, hairStyle, top, bottom, shoe, extra, hairColor]
  const TAB_TO_SLOT = [3, 8, 4, 5, 6, 7, 2, 1];

  const DANCE_MOVES = [
    '🔀 Tự động Mix',
    '🔥 Nhún Hip-Hop',
    '🌊 Sóng Cơ Thể',
    '✨ K-Pop Point',
    '🌙 Moonwalk Trượt',
    '⚡ Shuffle Đường Phố',
    '🤖 Pop & Lock',
    '🕺 Disco Ánh Sao',
    '✖ Criss-Cross',
    '🌪 Xoay Vũ Đạo',
    '👟 House Skate',
    '💖 Thả Tim Idol',
    '💥 B-Boy Toprock',
    '👑 Fever Bùng Nổ',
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
  // 2. THREE.JS GEOMETRY, PHONG STUDIO MATERIALS, FACE CANVAS & JOINT BATCHING
  // ============================================================================
  let renderer;
  const geometries = {}, materials = new Map();

  function group(p, x = 0, y = 0, z = 0) {
    const a = new T.Group();
    p.add(a);
    a.position.set(x, y, z);
    return a;
  }

  function mesh(p, g, c, x, y, z, w, h, d, lit = true) {
    const mKey = c + ':' + lit;
    if (!materials.has(mKey)) {
      materials.set(
        mKey,
        lit
          ? new T.MeshPhongMaterial({ color: c, shininess: 28, specular: 0x2a2548 })
          : new T.MeshBasicMaterial({ color: c })
      );
    }
    const a = new T.Mesh(g, materials.get(mKey));
    a.position.set(x, y, z);
    a.scale.set(w, h, d);
    p.add(a);
    return a;
  }

  function oval(p, c, ...v) {
    return mesh(p, (geometries.ball ??= new T.SphereGeometry(1, 22, 16)), c, ...v);
  }
  function box(p, c, ...v) {
    return mesh(p, (geometries.box ??= new T.BoxGeometry()), c, ...v);
  }
  function tube(p, c, x, y, z, r, h, d = r, ratio = 1, lit = true) {
    return mesh(p, (geometries['tube' + ratio] ??= new T.CylinderGeometry(ratio, 1, 1, 20)), c, x, y, z, r, h, d, lit);
  }
  function cone(p, c, x, y, z, r, h, d = r, lit = true) {
    return mesh(p, (geometries.cone ??= new T.ConeGeometry(1, 1, 18)), c, x, y, z, r, h, d, lit);
  }
  function ring(p, c, r, y, width = 0.013, lit = false) {
    const a = mesh(p, (geometries['ring' + width] ??= new T.TorusGeometry(1, width, 8, 56)), c, 0, y, 0, r, r, r, lit);
    a.rotation.x = pi / 2;
    return a;
  }
  function torus(p, c, x, y, z, r, tubeR = 0.08, lit = true) {
    return mesh(p, (geometries['tor' + tubeR] ??= new T.TorusGeometry(1, tubeR, 8, 28)), c, x, y, z, r, r, r, lit);
  }

  // Smooth elliptical cross-section lofting from bottom to top (+Z front UV center).
  function shape(parent, col, rows, segments = 22, pleats = 0, lit = true) {
    const gKey = JSON.stringify([rows, segments, pleats]);
    if (!geometries[gKey]) {
      const g = new T.BufferGeometry(), pos = [], uv = [], indices = [];
      const spanY = Math.max(1e-4, rows.at(-1)[0] - rows[0][0]);
      rows.forEach(([y, w, d, x = 0, z = 0], i) => {
        for (let j = 0; j <= segments; j++) {
          const u = j / segments, t = (u - 0.5) * 2 * pi, k = 1 + pleats * cos(16 * t);
          pos.push(x + sin(t) * w * k, y, z + cos(t) * d * k);
          uv.push(u, (y - rows[0][0]) / spanY);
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
      geometries[gKey] = g;
    }
    return mesh(parent, geometries[gKey], col, 0, 0, 0, 1, 1, 1, lit);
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

  function makeup(skin, iris, male) {
    const mKey = 'face_v2_' + skin + iris + male;
    if (materials.has(mKey)) return materials.get(mKey);
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 512;
    const c = cv.getContext?.('2d');
    if (c) {
      c.fillStyle = skin;
      c.fillRect(0, 0, 1024, 512);
      // Subtle forehead & chin contour warmth
      const crown = c.createLinearGradient(0, 0, 0, 512);
      crown.addColorStop(0, 'rgba(180,75,85,0.10)');
      crown.addColorStop(0.45, 'rgba(255,255,255,0)');
      crown.addColorStop(1, 'rgba(155,65,75,0.13)');
      c.fillStyle = crown;
      c.fillRect(0, 0, 1024, 512);

      c.translate(512, 0);
      const path = (d, col) => {
        if (typeof Path2D !== 'undefined') {
          c.fillStyle = col;
          c.fill(new Path2D(d));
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
        // Cheek blush / warm contour
        haze(108, 342, male ? 54 : 68, male ? '#d96b5526' : '#ff527768');
        haze(80, 256, 62, '#9e3e483c');
        // Eyebrows: arched idol brow for Female, sharp charismatic K-Pop brow for Male
        if (male) {
          path('M22 232 L82 212 L136 220 L130 231 L79 224 L26 242 Z', '#2a1f33');
          c.translate(0, 48);
          c.scale(1, 0.83);
        } else {
          path('M26 236 Q76 198 132 220 Q88 210 31 246 Z', '#432842');
        }
        // Double eyelid crease
        path('M30 264 Q72 236 118 258 Q74 244 30 268 Z', '#7d435288');
        // Crisp sclera
        const eyeOutline = 'M25 303 Q55 247 118 272 Q102 340 25 303';
        path(eyeOutline, '#fffbfc');
        c.save();
        if (typeof Path2D !== 'undefined') c.clip(new Path2D(eyeOutline));
        // Upper sclera lash shadow
        ellipse(72, 263, 56, 18, 'rgba(52,35,84,0.22)');
        // Multi-layer jewel iris
        const grad = c.createLinearGradient(0, 255, 0, 324);
        grad.addColorStop(0, '#0b0e29');
        grad.addColorStop(0.45, iris);
        grad.addColorStop(0.86, iris);
        grad.addColorStop(1, '#c4fbff');
        ellipse(70, 289, 30, 35, '#1e1430');
        ellipse(70, 290, 26, 31, grad);
        // Lower luminous iris crescent
        ellipse(70, 304, 17, 11, 'rgba(210,252,255,0.52)');
        // Deep pupil
        ellipse(70, 283, 13.5, 20, '#141126');
        // Dual starlight catchlights
        ellipse(58, 275, 8.5, 10.5, '#ffffff');
        ellipse(82, 303, 4.5, 4.5, '#ffffff');
        ellipse(63, 298, 2.5, 2.5, 'rgba(255,255,255,0.85)');
        c.restore();

        // Eyeliner & winged lashes
        if (male) {
          path('M22 303 Q52 252 114 266 L132 260 L118 276 Q66 259 22 303', '#1f1324');
          path('M58 317 Q98 318 114 292 Q103 321 58 317', '#5a3346');
        } else {
          path('M22 303 Q50 250 110 261 L137 246 L121 269 L136 264 L112 282 Q66 256 22 303', '#241226');
          path('M58 318 Q98 320 114 292 Q103 323 58 318', '#68354e');
          path('M103 264 L120 241 L113 272 M91 260 L102 244 L100 266', '#2c1428');
          // Delicate lower lashes & aegyo-sal glow
          ellipse(74, 326, 26, 4, 'rgba(255,235,238,0.42)');
        }
        c.restore();
      }
      // Sculpted nose bridge & warm tip highlight
      haze(0, 358, 21, '#c4554455');
      ellipse(-5, 340, 3, 16, 'rgba(180,85,75,0.18)');
      ellipse(0, 353, 4.5, 5.5, '#fff7e8e6');
      path('M-12 364 Q-3 372 11 364 Q0 368 -12 364', '#ad554c');

      // Lips: tinted glossy rose for Female, clean natural smirk for Male
      if (!male) {
        haze(0, 407, 29, '#ff457158');
        path('M-34 399 Q-8 393 0 399 Q8 393 34 398 Q0 429 -34 399', '#e05772');
        path('M-34 398 Q0 407 35 395 Q0 413 -34 398', '#782840');
        ellipse(-4, 411, 10, 2.2, '#ffe4ec');
      } else {
        haze(0, 404, 22, '#c9625d33');
        path('M-31 399 Q0 405 33 396 Q0 410 -31 399', '#7d3b49');
        ellipse(-3, 406, 8, 1.5, '#ffdcd2aa');
      }
    }
    const map = new T.CanvasTexture(cv);
    if (T.SRGBColorSpace) map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const mat = new T.MeshPhongMaterial({ map, shininess: 14, specular: 0x1d1628 });
    materials.set(mKey, mat);
    return mat;
  }

  // Merge rigid Phong parts per joint into 1 vertex-colored draw call while preserving animated pivots.
  function batchJoints(root) {
    const groups = [];
    root.traverse((node) => { if (node.isGroup) groups.push(node); });
    if (!materials.has('cloth')) {
      materials.set('cloth', new T.MeshPhongMaterial({ vertexColors: true, shininess: 28, specular: 0x2a2548 }));
    }
    for (const joint of groups) {
      const parts = joint.children.filter((o) => o.isMesh && o.material.isMeshPhongMaterial && !o.material.map);
      if (parts.length < 2) continue;
      const count = parts.reduce((n, o) => n + o.geometry.attributes.position.count, 0);
      const xyz = new Float32Array(count * 3), normal = new Float32Array(count * 3), rgb = new Float32Array(count * 3), indices = [];
      const v = new T.Vector3(), mat = new T.Matrix3();
      let offset = 0;
      for (const part of parts) {
        part.updateMatrix();
        mat.getNormalMatrix(part.matrix);
        const { attributes, index } = part.geometry;
        for (let i = 0; i < attributes.position.count; i++) {
          const k = (i + offset) * 3;
          v.fromBufferAttribute(attributes.position, i).applyMatrix4(part.matrix).toArray(xyz, k);
          v.fromBufferAttribute(attributes.normal, i).applyNormalMatrix(mat).toArray(normal, k);
          part.material.color.toArray(rgb, k);
        }
        for (let i = 0; i < index.count; i++) indices.push(index.getX(i) + offset);
        offset += attributes.position.count;
        joint.remove(part);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(xyz, 3));
      g.setAttribute('normal', new T.BufferAttribute(normal, 3));
      g.setAttribute('color', new T.BufferAttribute(rgb, 3));
      g.setIndex(indices);
      g.userData.batch = true;
      joint.add(new T.Mesh(g, materials.get('cloth')));
    }
  }

  function release(root) {
    root.traverse((n) => { if (n.geometry?.userData.batch) n.geometry.dispose(); });
  }

  // ============================================================================
  // 3. POLISHED FEMALE & MALE 3D CHARACTER BUILDER + RICH SEPARATED OUTFITS
  // ============================================================================
  function buildHair(head, tails, male, style, hair, streak, shade, accent) {
    // Base cranial volume
    oval(head, shade, 0, 0.045, -0.058, 0.206, 0.224, 0.184);
    oval(head, hair, 0, 0.148, -0.02, 0.208, 0.15, 0.21);

    if (!male) {
      // ---------------- FEMALE HAIRSTYLES (0..7) ----------------
      // Soft idol bangs + side face-framing locks
      for (let j = 0; j < 4; j++) {
        const dx = (j - 1.5) * 0.068;
        const y0 = style === 2 ? 0.025 : 0.032 + 0.014 * Math.abs(j - 1.5);
        shape(head, hair, [
          [y0, 0.002, 0.002, dx, 0.175],
          [y0 + 0.05, 0.032, 0.016, dx * 0.96, 0.184],
          [0.155, 0.048, 0.03, dx * 0.88, 0.162],
          [0.23, 0.052, 0.042, dx * 0.65, 0.11],
          [0.275, 0.024, 0.02, dx * 0.25, 0.03],
        ], 14);
      }
      for (const s of [-1, 1]) {
        const sideLen = style === 2 ? -0.34 : style === 3 ? -0.18 : -0.26;
        shape(head, hair, [
          [sideLen, 0.005, 0.005, 0.168 * s, 0.105],
          [sideLen * 0.62, 0.026, 0.028, 0.162 * s, 0.092],
          [-0.01, 0.038, 0.052, 0.16 * s, 0.085],
          [0.13, 0.048, 0.076, 0.148 * s, 0.07],
          [0.23, 0.052, 0.058, 0.095 * s, 0.055],
        ], 14);
        piping(head, streak, [[s * 0.035, 0.268, 0.072], [s * 0.1, 0.21, 0.155], [s * 0.15, 0.13, 0.168]], 0.0045);
      }

      if (style === 0) {
        // 0: Tóc đôi Ánh sao (Long Twin-tails)
        for (const s of [-1, 1]) {
          const t = group(head, s * 0.155, 0.17, -0.12);
          tails.push(t);
          oval(t, accent, 0, 0.025, 0, 0.072, 0.038, 0.068);
          shape(t, hair, [
            [-0.86, 0.004, 0.004, 0.1 * s, -0.11],
            [-0.68, 0.068, 0.052, 0.14 * s, -0.13],
            [-0.42, 0.105, 0.08, 0.11 * s, -0.12],
            [-0.18, 0.096, 0.078, 0.06 * s, -0.07],
            [0, 0.072, 0.072],
            [0.06, 0.02, 0.02],
          ]);
          piping(t, streak, [[0.04 * s, 0, -0.02], [0.13 * s, -0.28, -0.08], [0.14 * s, -0.64, -0.09]], 0.005);
        }
      } else if (style === 1) {
        // 1: Đuôi ngựa Idol (High Ponytail + Satin Ribbon)
        const t = group(head, 0, 0.2, -0.155);
        tails.push(t);
        torus(t, accent, 0, 0.01, 0, 0.062, 0.022);
        for (const s of [-1, 1]) box(t, accent, s * 0.065, 0.02, 0.02, 0.075, 0.036, 0.018).rotation.z = -s * 0.32;
        shape(t, hair, [
          [-0.78, 0.005, 0.005, 0, -0.16],
          [-0.58, 0.085, 0.065, 0, -0.18],
          [-0.32, 0.125, 0.095, 0, -0.14],
          [-0.1, 0.105, 0.09, 0, -0.06],
          [0.04, 0.055, 0.055],
        ]);
        piping(t, streak, [[0.03, 0, -0.04], [0.05, -0.32, -0.15], [0.02, -0.65, -0.16]], 0.006);
      } else if (style === 2 || style === 5) {
        // 2: Hime thẳng mượt / 5: Xoăn sóng Hàn
        const wavy = style === 5;
        for (const s of [-1, 1]) {
          const t = group(head, s * 0.085, 0.12, -0.14);
          tails.push(t);
          shape(t, hair, [
            [-0.82, 0.02, 0.015, s * (wavy ? 0.09 : 0.03), -0.1],
            [-0.62, 0.115, 0.065, s * (wavy ? 0.13 : 0.04), -0.13],
            [-0.38, 0.135, 0.075, s * (wavy ? 0.06 : 0.05), -0.11],
            [-0.16, 0.125, 0.08, s * 0.04, -0.07],
            [0.03, 0.07, 0.06],
          ], 20, wavy ? 0.06 : 0);
        }
      } else if (style === 3) {
        // 3: Bob ngắn năng động (Curved Idol Bob + Hairclips)
        for (const s of [-1, 1]) {
          oval(head, hair, s * 0.145, -0.018, -0.065, 0.088, 0.215, 0.145);
        }
        oval(head, hair, 0, -0.03, -0.135, 0.195, 0.19, 0.095);
        for (let i = 0; i < 2; i++) {
          box(head, i ? accent : '#ffffff', 0.158, 0.082 + i * 0.028, 0.158, 0.065, 0.011, 0.008, false).rotation.set(0, 0.55, -0.3);
        }
      } else if (style === 4) {
        // 4: Búi đôi Na Tra (Space Buns + Ribbons)
        for (const s of [-1, 1]) {
          const b = group(head, s * 0.165, 0.225, -0.05);
          tails.push(b);
          oval(b, hair, 0, 0.035, 0, 0.098, 0.092, 0.095);
          torus(b, accent, 0, 0.005, 0, 0.078, 0.018);
          piping(b, accent, [[0, -0.01, 0.04], [s * 0.04, -0.18, 0.05], [s * 0.06, -0.32, 0.03]], 0.007);
        }
      } else if (style === 6) {
        // 6: Wolf Cut cá tính (Layered Feathered Mullet)
        const t = group(head, 0, 0.05, -0.15);
        tails.push(t);
        for (const s of [-1, 0, 1]) {
          shape(t, hair, [
            [-0.42, 0.008, 0.008, s * 0.12, -0.09],
            [-0.26, 0.075, 0.045, s * 0.09, -0.07],
            [-0.08, 0.11, 0.065, s * 0.06, -0.03],
            [0.08, 0.06, 0.05, s * 0.03, 0],
          ], 14);
        }
      } else {
        // 7: Tết bím đôi (Twin Braids over Shoulders)
        for (const s of [-1, 1]) {
          const t = group(head, s * 0.145, 0.02, -0.06);
          tails.push(t);
          for (let k = 0; k < 6; k++) {
            oval(t, k % 2 ? hair : shade, s * 0.015, -0.065 * k, 0.025 * k, 0.048 - k * 0.004, 0.052, 0.044);
          }
          oval(t, accent, s * 0.015, -0.39, 0.15, 0.038, 0.024, 0.034);
          cone(t, hair, s * 0.015, -0.45, 0.16, 0.034, 0.1, 0.03);
        }
      }
    } else {
      // ---------------- MALE HAIRSTYLES (0..7) ----------------
      for (const s of [-1, 1]) {
        shape(head, shade, [
          [-0.08, 0.004, 0.004, 0.174 * s, 0.092],
          [-0.01, 0.028, 0.044, 0.166 * s, 0.078],
          [0.12, 0.042, 0.072, 0.155 * s, 0.062],
          [0.22, 0.048, 0.058, 0.105 * s, 0.045],
        ], 12);
      }
      if (style === 0) {
        // 0: Two-Block Hàn Quốc (7/3 Parted Curtain)
        for (const s of [-1, 1]) {
          const partShift = s === 1 ? 0.02 : -0.035;
          for (let j = 0; j < 3; j++) {
            const dx = s * (0.035 + j * 0.048) + partShift;
            shape(head, hair, [
              [0.015 + j * 0.012, 0.003, 0.003, dx * 1.15, 0.176 - j * 0.018],
              [0.09, 0.042, 0.024, dx, 0.186 - j * 0.015],
              [0.19, 0.062, 0.045, dx * 0.78, 0.155],
              [0.275, 0.048, 0.04, dx * 0.35, 0.06],
            ], 14);
          }
        }
      } else if (style === 1) {
        // 1: Tóc dựng Streetwear (Spiky Dynamic)
        for (let i = -3; i <= 3; i++) {
          const sp = cone(head, i % 2 ? hair : streak, i * 0.046, 0.255 - Math.abs(i) * 0.014, 0.055 - Math.abs(i) * 0.012, 0.048, 0.165, 0.055);
          sp.rotation.set(0.42, 0, -i * 0.19);
        }
        for (let i = -2; i <= 2; i++) {
          const fr = cone(head, hair, i * 0.05, 0.12, 0.175, 0.032, 0.11, 0.026);
          fr.rotation.x = 2.55;
        }
      } else if (style === 2) {
        // 2: Undercut Vuốt ngược (Slicked Pompadour)
        oval(head, hair, 0, 0.205, 0.045, 0.165, 0.098, 0.195);
        oval(head, streak, 0.045, 0.235, 0.075, 0.075, 0.055, 0.135);
      } else if (style === 3) {
        // 3: Xoăn Layer Lãng tử (Wavy Textured Curls)
        for (let i = 0; i < 9; i++) {
          const ang = (i / 8 - 0.5) * 2.1;
          oval(head, i % 3 === 0 ? streak : hair, sin(ang) * 0.155, 0.145 + (i % 2) * 0.032, cos(ang) * 0.155 + 0.02, 0.068, 0.064, 0.062);
        }
      } else if (style === 4) {
        // 4: Mullet Hiện đại (Textured Front + Wolf Back Tail)
        for (let i = -2; i <= 2; i++) {
          oval(head, hair, i * 0.055, 0.15, 0.145 - Math.abs(i) * 0.015, 0.056, 0.072, 0.045);
        }
        const t = group(head, 0, 0.02, -0.155);
        tails.push(t);
        shape(t, hair, [
          [-0.28, 0.02, 0.015, 0, -0.07],
          [-0.14, 0.115, 0.05, 0, -0.05],
          [0.04, 0.13, 0.06, 0, -0.01],
        ], 16);
      } else if (style === 5) {
        // 5: Anime Bất đối xứng (Diagonal Slash Fringe)
        for (let j = 0; j < 5; j++) {
          const dx = -0.11 + j * 0.055;
          shape(head, j === 1 ? streak : hair, [
            [-0.05 + j * 0.022, 0.003, 0.003, dx + 0.04, 0.182],
            [0.08, 0.044, 0.022, dx + 0.02, 0.188],
            [0.2, 0.056, 0.042, dx, 0.145],
            [0.28, 0.03, 0.03, dx * 0.4, 0.04],
          ], 12);
        }
      } else if (style === 6) {
        // 6: Samurai Buộc nửa (High Man-Bun + Loose Strand)
        const b = group(head, 0, 0.245, -0.095);
        tails.push(b);
        torus(b, accent, 0, 0, 0, 0.048, 0.015);
        oval(b, hair, 0, 0.055, -0.02, 0.072, 0.068, 0.075);
        piping(head, streak, [[0.06, 0.22, 0.12], [0.11, 0.11, 0.175], [0.12, -0.01, 0.155]], 0.005);
      } else {
        // 7: Buzz Cut Phá cách (Close Street Crop + Brow Slit)
        oval(head, hair, 0, 0.125, -0.008, 0.211, 0.158, 0.205);
        box(head, shade, 0.125, 0.14, 0.165, 0.012, 0.065, 0.02).rotation.z = 0.25;
      }
    }
  }

  function buildAccessories(head, chest, wings, male, extra, access, accent, ink, silver, white) {
    if (extra === 1) return null; // Không dùng
    let halo = null;
    if (extra === 0) {
      // Tai nghe DJ / Studio Pro
      piping(head, ink, [[-0.216, 0.012, -0.032], [-0.195, 0.175, -0.015], [0, 0.292, -0.015], [0.195, 0.175, -0.015], [0.216, 0.012, -0.032]], 0.015);
      for (const s of [-1, 1]) {
        oval(head, ink, s * 0.204, -0.012, -0.003, 0.048, 0.078, 0.076);
        oval(head, silver, s * 0.234, -0.012, -0.003, 0.026, 0.062, 0.062);
        oval(head, access, s * 0.25, -0.012, -0.003, 0.02, 0.048, 0.048, false);
      }
    } else if (extra === 2) {
      // Kính râm Y2K / Kính Đen Ngầu
      for (const s of [-1, 1]) {
        oval(head, male ? ink : access, s * 0.076, -0.024, 0.162, 0.082, male ? 0.052 : 0.044, 0.03);
        oval(head, '#121324', s * 0.076, -0.024, 0.168, 0.072, male ? 0.044 : 0.036, 0.026);
      }
      box(head, silver, 0, -0.016, 0.188, 0.052, 0.012, 0.012);
    } else if (extra === 3) {
      // Kính Cyber Hologram / Visor
      shape(head, access, [
        [-0.058, 0.178, 0.178, 0, 0.02],
        [-0.004, 0.184, 0.184, 0, 0.022],
      ], 24, 0, false);
      for (const s of [-1, 1]) box(head, ink, s * 0.178, -0.028, 0.06, 0.018, 0.032, 0.14);
    } else if (extra === 4) {
      // Tai mèo Phát sáng (Nữ) / Tai Sói Đêm (Nam)
      piping(head, ink, [[-0.17, 0.12, 0], [0, 0.275, 0], [0.17, 0.12, 0]], 0.009);
      for (const s of [-1, 1]) {
        const ear = cone(head, ink, s * 0.135, 0.255, 0.01, 0.075, male ? 0.19 : 0.155, 0.048);
        ear.rotation.z = -s * 0.36;
        const inner = cone(head, access, s * 0.132, 0.248, 0.026, 0.046, male ? 0.13 : 0.105, 0.028, false);
        inner.rotation.z = -s * 0.36;
      }
    } else if (extra === 5) {
      if (!male) {
        // Nơ Đại Idol (Nữ)
        oval(head, access, 0, 0.255, -0.04, 0.042, 0.036, 0.038);
        for (const s of [-1, 1]) {
          const wing = box(head, access, s * 0.098, 0.265, -0.045, 0.125, 0.078, 0.028);
          wing.rotation.z = -s * 0.24;
        }
      } else {
        // Mũ Snapback Ngược (Nam)
        oval(head, access, 0, 0.165, -0.01, 0.214, 0.135, 0.214);
        tube(head, ink, 0, 0.115, -0.01, 0.216, 0.028, 0.216);
        box(head, ink, 0, 0.112, -0.245, 0.155, 0.016, 0.14).rotation.x = -0.14;
      }
    } else if (extra === 6) {
      // Cánh Thiên thần Pha lê (Nữ) / Cánh Điện tử Mecha (Nam)
      for (const s of [-1, 1]) {
        const w = group(chest, s * 0.08, 0.52, -0.155);
        wings.push({ g: w, s });
        for (let k = 0; k < 4; k++) {
          const len = 0.46 - k * 0.075;
          const blade = box(w, k === 0 ? white : access, s * (0.18 + k * 0.045), 0.12 - k * 0.095, -0.02, len, male ? 0.046 : 0.068, 0.016, k > 1 ? false : true);
          blade.rotation.z = s * (0.38 - k * 0.22);
          blade.rotation.y = -s * 0.24;
        }
      }
    } else if (extra === 7) {
      // Vòng Hào quang Sao (Floating Halo)
      halo = group(head, 0, 0.365, 0);
      ring(halo, access, 0.19, 0, 0.022, false);
      ring(halo, white, 0.15, 0, 0.009, false);
      box(halo, access, 0, 0.03, 0.19, 0.042, 0.042, 0.014, false).rotation.z = 0.785;
    } else if (extra === 8) {
      // Vương miện Ánh kim
      tube(head, access, 0, 0.265, 0.02, 0.115, 0.042, 0.115, 1.08);
      for (let i = -2; i <= 2; i++) {
        cone(head, access, i * 0.042, 0.31, 0.095 - Math.abs(i) * 0.022, 0.022, 0.062, 0.018);
      }
      oval(head, accent, 0, 0.275, 0.132, 0.02, 0.026, 0.015, false);
    } else if (extra === 9) {
      // Balo Ngôi sao Mini (Nữ) / Beat-Pack Đeo lưng (Nam)
      box(chest, access, 0, 0.44, -0.21, male ? 0.24 : 0.21, male ? 0.29 : 0.24, 0.11);
      box(chest, ink, 0, 0.41, -0.268, male ? 0.18 : 0.15, 0.13, 0.025);
      oval(chest, accent, 0, 0.51, -0.27, 0.036, 0.036, 0.014, false);
      for (const s of [-1, 1]) {
        piping(chest, ink, [[s * 0.09, 0.58, -0.15], [s * 0.13, 0.64, 0.04], [s * 0.14, 0.42, 0.13]], 0.009);
      }
    }
    return halo;
  }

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

    const ink = '#18192c', white = '#fffaff', silver = '#cdd7f0';
    const root = group(scene), hip = group(root, 0, 1.34), chest = group(hip), head = group(chest, 0, 0.96, 0.008);
    const limbs = [], tails = [], wings = [], skirt = group(hip);
    const worn = group(chest);
    worn.scale.x = male ? 1.15 : 1;

    // Ground soft contact shadow
    oval(root, '#0d0a22', 0, 0.006, 0, 0.47, 0.009, 0.22, false);

    // -------------------- SCULPTED TORSO & NECK --------------------
    const bareMidriff = !male && [0, 1, 2, 4, 6, 8, 9].includes(topIdx);
    const offShoulder = !male && [2, 3, 6, 8].includes(topIdx);
    const innerBase = bareMidriff ? skin : ink;

    // Pelvis base
    shape(hip, botCol, [[-0.13, 0.13, 0.084], [-0.065, 0.206, 0.136], [0.05, 0.194, 0.128], [0.145, 0.152, 0.102]]);
    // Torso anatomical S-curve (Female) or V-taper (Male)
    shape(worn, innerBase, male
      ? [[0.014, 0.195, 0.132], [0.18, 0.168, 0.118], [0.32, 0.182, 0.125], [0.48, 0.218, 0.145], [0.58, 0.232, 0.134], [0.65, 0.18, 0.088], [0.69, 0.072, 0.064]]
      : [[0.014, 0.194, 0.13], [0.175, 0.134, 0.098], [0.295, 0.128, 0.096], [0.43, 0.182, 0.132, 0, 0.014], [0.495, 0.206, 0.15, 0, 0.018], [0.56, 0.208, 0.124], [0.625, 0.175, 0.082], [0.682, 0.062, 0.058]]
    );
    // Neck & collarbones
    shape(worn, skin, [[0.615, 0.088, 0.078], [0.73, male ? 0.064 : 0.053, 0.058], [0.855, 0.078, 0.074]]);

    // -------------------- GENDER-SPECIFIC TOPS (0..9) --------------------
    if (!male) {
      // FEMALE TOPS
      const hem = [0.30, 0.29, 0.27, 0.19, 0.28, 0.21, 0.31, 0.26, 0.29, 0.28][topIdx];
      if (topIdx === 0 || topIdx === 9) {
        // 0: Khoác Racing Crop / 9: Phao ngắn Y2K
        shape(worn, ink, [[0.28, 0.148, 0.108], [0.52, 0.212, 0.152, 0, 0.014], [0.62, 0.17, 0.09]]);
        shape(worn, topCol, [[hem, 0.188, 0.142], [0.46, 0.228, 0.168, 0, 0.008], [0.58, 0.248, 0.148], [0.655, 0.15, 0.106]], 24, topIdx === 9 ? 0.04 : 0);
        tube(worn, topAcc, 0, 0.655, 0, 0.122, 0.072, 0.115, 1.06);
        ring(worn, silver, 0.095, 0.685, 0.022, true);
        for (let j = -2; j <= 2; j++) {
          const x = j * 0.038;
          box(worn, j % 2 ? topAcc : ink, x, 0.49, -0.162 + x * x * 1.5, 0.022, 0.15 - 0.04 * Math.abs(j), 0.012);
        }
      } else if (topIdx === 1) {
        // 1: Áo Thủy thủ Idol (Sailor Crop + Wide Collar + Ribbon Bow)
        shape(worn, topCol, [[hem, 0.162, 0.12], [0.46, 0.214, 0.156, 0, 0.014], [0.62, 0.21, 0.115]]);
        shape(worn, topAcc, [[0.56, 0.235, 0.148], [0.645, 0.22, 0.13]]);
        box(worn, topAcc, 0, 0.54, -0.145, 0.34, 0.19, 0.018);
        for (const s of [-1, 1]) box(worn, topAcc, s * 0.048, 0.51, 0.162, 0.075, 0.044, 0.018).rotation.z = -s * 0.28;
        oval(worn, white, 0, 0.51, 0.168, 0.022, 0.022, 0.016);
      } else if (topIdx === 2) {
        // 2: Len trễ vai Đào (Off-shoulder Folded Knit)
        shape(worn, topCol, [[hem, 0.158, 0.116], [0.45, 0.212, 0.154, 0, 0.015], [0.555, 0.218, 0.132]], 24, 0.025);
        shape(worn, topAcc, [[0.515, 0.245, 0.152], [0.575, 0.242, 0.145]], 24, 0.02);
        tube(worn, ink, 0, 0.705, 0, 0.06, 0.022);
      } else if (topIdx === 3) {
        // 3: Corset Cyber Neon (Bustier + Neon Boning)
        shape(worn, topCol, [[0.17, 0.152, 0.112], [0.3, 0.138, 0.102], [0.47, 0.212, 0.156, 0, 0.016], [0.55, 0.195, 0.13]]);
        for (const s of [-1, 0, 1]) {
          piping(worn, topAcc, [[s * 0.075, 0.18, 0.112], [s * 0.088, 0.35, 0.126], [s * 0.095, 0.52, 0.152]], 0.005, false);
        }
        tube(worn, topAcc, 0, 0.705, 0, 0.061, 0.022, 0.061, 1, false);
      } else if (topIdx === 4) {
        // 4: Hoodie Tai thỏ Crop
        shape(worn, topCol, [[hem, 0.192, 0.145], [0.46, 0.232, 0.168, 0, 0.01], [0.62, 0.235, 0.138], [0.665, 0.14, 0.11]]);
        oval(worn, topCol, 0, 0.635, -0.11, 0.165, 0.085, 0.11);
        for (const s of [-1, 1]) piping(worn, topAcc, [[s * 0.045, 0.63, 0.115], [s * 0.05, 0.45, 0.168]], 0.0055);
      } else if (topIdx === 5) {
        // 5: Blazer Nữ sinh + Cà vạt
        shape(worn, white, [[0.2, 0.15, 0.11], [0.48, 0.205, 0.148, 0, 0.012], [0.65, 0.11, 0.09]]);
        shape(worn, topCol, [[hem, 0.182, 0.136], [0.47, 0.222, 0.162, 0, 0.008], [0.62, 0.232, 0.132], [0.655, 0.135, 0.098]]);
        box(worn, topAcc, 0, 0.48, 0.165, 0.042, 0.22, 0.014);
      } else if (topIdx === 6) {
        // 6: Áo ống Sao đêm + Choker
        shape(worn, topCol, [[hem, 0.152, 0.112], [0.46, 0.21, 0.154, 0, 0.016], [0.545, 0.198, 0.132]]);
        box(worn, topAcc, 0, 0.46, 0.166, 0.056, 0.056, 0.014, false).rotation.z = 0.785;
        tube(worn, ink, 0, 0.708, 0, 0.06, 0.024);
      } else if (topIdx === 7) {
        // 7: Gile Da Đỏ Diva (Sleeveless Moto Vest)
        shape(worn, ink, [[0.24, 0.142, 0.104], [0.48, 0.206, 0.148, 0, 0.014], [0.64, 0.13, 0.085]]);
        shape(worn, topCol, [[hem, 0.18, 0.136], [0.47, 0.22, 0.162, 0, 0.01], [0.61, 0.225, 0.125]]);
        for (const s of [-1, 1]) box(worn, silver, s * 0.08, 0.55, 0.148, 0.06, 0.09, 0.012).rotation.z = s * 0.35;
      } else {
        // 8: Yếm Lễ hội Ánh kim (Halter Stage Top)
        shape(worn, topCol, [[hem, 0.152, 0.112], [0.46, 0.212, 0.156, 0, 0.016], [0.57, 0.165, 0.118]]);
        for (const s of [-1, 1]) piping(worn, topAcc, [[s * 0.08, 0.55, 0.12], [s * 0.04, 0.69, 0.06], [0, 0.71, -0.06]], 0.008);
        oval(worn, topAcc, 0, 0.53, 0.158, 0.028, 0.036, 0.016, false);
      }
    } else {
      // MALE TOPS (0..9)
      const hem = 0.09;
      if (topIdx === 0 || topIdx === 8) {
        // 0: Khoác Techwear Cyan / 8: Áo Đua xe Pro Moto
        shape(worn, topCol, [[hem, 0.205, 0.145], [0.34, 0.215, 0.152], [0.56, 0.248, 0.156], [0.655, 0.155, 0.11]]);
        tube(worn, ink, 0, 0.665, 0, 0.124, 0.085, 0.118, 1.05);
        for (const s of [-1, 1]) {
          piping(worn, topAcc, [[s * 0.08, 0.64, 0.11], [s * 0.11, 0.44, 0.158], [s * 0.09, 0.14, 0.148]], 0.006, topIdx === 0 ? false : true);
        }
        box(worn, topAcc, 0, 0.48, 0.16, 0.16, 0.036, 0.014, topIdx === 0 ? false : true);
      } else if (topIdx === 1) {
        // 1: Áo Bomber Varsity
        shape(worn, topCol, [[hem, 0.208, 0.148], [0.36, 0.224, 0.158], [0.58, 0.252, 0.158], [0.655, 0.148, 0.106]]);
        shape(worn, topAcc, [[hem - 0.015, 0.202, 0.144], [hem + 0.035, 0.21, 0.15]]);
        box(worn, topAcc, 0, 0.38, 0.158, 0.022, 0.5, 0.014);
        oval(worn, topAcc, -0.095, 0.51, 0.152, 0.038, 0.044, 0.014);
      } else if (topIdx === 2) {
        // 2: Hoodie Oversize + Dây chuyền bạc
        shape(worn, topCol, [[0.06, 0.218, 0.156], [0.34, 0.232, 0.166], [0.57, 0.256, 0.162], [0.655, 0.155, 0.115]]);
        oval(worn, topCol, 0, 0.64, -0.115, 0.175, 0.09, 0.118);
        box(worn, ink, 0, 0.22, 0.162, 0.21, 0.13, 0.02);
        piping(worn, silver, [[-0.085, 0.63, 0.095], [-0.05, 0.49, 0.168], [0.05, 0.49, 0.168], [0.085, 0.63, 0.095]], 0.007);
      } else if (topIdx === 3) {
        // 3: Áo Khoác Da Biker
        shape(worn, topCol, [[hem, 0.204, 0.144], [0.35, 0.216, 0.15], [0.58, 0.248, 0.154], [0.65, 0.15, 0.104]]);
        for (const s of [-1, 1]) {
          box(worn, topAcc, s * 0.078, 0.52, 0.156, 0.072, 0.18, 0.014).rotation.z = s * 0.34;
          box(worn, silver, s * 0.19, 0.615, 0, 0.075, 0.018, 0.065);
        }
      } else if (topIdx === 4) {
        // 4: Suit Tổng tài Lịch lãm (Blazer + White Shirt + Tie)
        shape(worn, topAcc, [[0.12, 0.185, 0.132], [0.5, 0.218, 0.146], [0.67, 0.105, 0.088]]);
        shape(worn, topCol, [[0.07, 0.205, 0.146], [0.36, 0.214, 0.15], [0.58, 0.248, 0.154], [0.65, 0.148, 0.102]]);
        box(worn, topAcc, 0, 0.51, 0.152, 0.09, 0.24, 0.012);
        box(worn, '#b5173e', 0, 0.47, 0.16, 0.034, 0.25, 0.014);
        box(worn, topAcc, 0.1, 0.51, 0.154, 0.045, 0.018, 0.012);
      } else if (topIdx === 5) {
        // 5: Áo Bóng rổ Street (Jersey + Number Trim)
        shape(worn, topCol, [[0.06, 0.208, 0.146], [0.36, 0.218, 0.152], [0.59, 0.232, 0.142], [0.65, 0.135, 0.096]]);
        tube(worn, topAcc, 0, 0.64, 0.01, 0.118, 0.026, 0.108);
        box(worn, topAcc, -0.032, 0.43, 0.158, 0.028, 0.15, 0.012);
        box(worn, topAcc, 0.032, 0.43, 0.158, 0.028, 0.15, 0.012);
      } else if (topIdx === 6) {
        // 6: Giáp vai Cyber Neon (Mecha Pauldrons + Glowing Core)
        shape(worn, topCol, [[hem, 0.205, 0.145], [0.38, 0.222, 0.156], [0.59, 0.258, 0.162], [0.66, 0.155, 0.11]]);
        for (const s of [-1, 1]) {
          const pad = box(worn, topCol, s * 0.245, 0.605, 0, 0.13, 0.068, 0.165);
          pad.rotation.z = -s * 0.28;
          box(worn, topAcc, s * 0.245, 0.625, 0, 0.11, 0.016, 0.14, false).rotation.z = -s * 0.28;
        }
        oval(worn, topAcc, 0, 0.49, 0.162, 0.046, 0.046, 0.018, false);
      } else if (topIdx === 7) {
        // 7: Sơ mi Khoác Layer (Open Overshirt over White Tee)
        shape(worn, topAcc, [[0.11, 0.19, 0.134], [0.5, 0.22, 0.148], [0.65, 0.118, 0.09]]);
        shape(worn, topCol, [[0.07, 0.208, 0.148], [0.36, 0.22, 0.154], [0.58, 0.248, 0.154], [0.65, 0.148, 0.104]]);
        box(worn, topAcc, 0, 0.37, 0.152, 0.085, 0.54, 0.012);
      } else {
        // 9: Gile Phao Streetwear (Quilted Puffer Vest over Dark Hoodie)
        shape(worn, topCol, [[0.09, 0.222, 0.16], [0.36, 0.238, 0.172], [0.58, 0.252, 0.165], [0.655, 0.152, 0.116]], 24, 0.035);
        oval(worn, topAcc, 0, 0.645, -0.115, 0.17, 0.085, 0.115);
      }
    }

    // -------------------- WAIST, BELT, SKIRTS & HIP CHAINS --------------------
    shape(hip, botCol, [[-0.092, 0.222, 0.15], [0.018, 0.218, 0.15], [0.108, 0.196, 0.136], [0.142, 0.18, 0.128]]);
    tube(hip, ink, 0, 0.112, 0, 0.218, 0.056, 0.162, 0.94);
    box(hip, silver, 0, 0.112, 0.168, 0.08, 0.05, 0.012);
    box(hip, ink, 0, 0.112, 0.176, 0.046, 0.028, 0.009);

    const femSkirt = !male && [0, 1, 5, 7].includes(botIdx);
    const femShorts = !male && botIdx === 3;
    if (femSkirt) {
      if (botIdx === 0) {
        // 0: Chân váy Xếp ly
        shape(skirt, botCol, [[-0.305, 0.355, 0.3], [-0.15, 0.308, 0.248], [0.03, 0.242, 0.182], [0.085, 0.216, 0.152]], 64, 0.048);
        shape(skirt, botAcc, [[-0.295, 0.36, 0.304], [-0.278, 0.354, 0.298]], 64, 0.048);
      } else if (botIdx === 1) {
        // 1: Váy xòe Tầng Idol (Double Tier Ruffle)
        shape(skirt, botCol, [[-0.17, 0.335, 0.28], [-0.04, 0.275, 0.215], [0.085, 0.218, 0.154]], 64, 0.06);
        shape(skirt, botAcc, [[-0.315, 0.395, 0.335], [-0.19, 0.325, 0.27], [-0.14, 0.29, 0.23]], 64, 0.065);
      } else if (botIdx === 5) {
        // 5: Váy chữ A Khóa kéo (Sleek A-line)
        shape(skirt, botCol, [[-0.31, 0.295, 0.235], [-0.14, 0.265, 0.205], [0.085, 0.216, 0.152]], 32, 0);
        box(skirt, botAcc, 0.065, -0.11, 0.205, 0.016, 0.36, 0.012);
      } else {
        // 7: Váy Bút chì Xẻ tà
        shape(skirt, botCol, [[-0.34, 0.265, 0.21], [-0.15, 0.255, 0.198], [0.085, 0.216, 0.152]], 32, 0);
        piping(skirt, botAcc, [[-0.24, -0.33, 0.11], [0.08, -0.33, 0.195], [0.09, 0.06, 0.155]], 0.006);
      }
    }
    if ((!male && [2, 3].includes(botIdx)) || (male && [0, 2, 3, 7].includes(botIdx))) {
      piping(hip, silver, [[0.04, 0.112, 0.175], [0.14, -0.02, 0.2], [0.205, -0.03, 0.165], [0.235, 0.075, 0.02]], 0.005);
    }

    // -------------------- HEAD, FACE, EARS, HAIR & ACCESSORIES --------------------
    const faceRows = male
      ? [[-0.204, 0.012, 0.018, 0, 0.09], [-0.184, 0.068, 0.078, 0, 0.072], [-0.136, 0.124, 0.122, 0, 0.04], [-0.082, 0.162, 0.156, 0, 0.012], [-0.02, 0.176, 0.17], [0.056, 0.18, 0.175], [0.118, 0.168, 0.166], [0.172, 0.114, 0.116], [0.201, 0.012, 0.012]]
      : [[-0.201, 0.008, 0.015, 0, 0.093], [-0.185, 0.054, 0.072, 0, 0.074], [-0.14, 0.109, 0.117, 0, 0.042], [-0.087, 0.152, 0.153, 0, 0.013], [-0.025, 0.169, 0.168], [0.054, 0.176, 0.174], [0.116, 0.164, 0.165], [0.17, 0.11, 0.115], [0.199, 0.01, 0.011]];
    const face = shape(head, skin, faceRows, 52);
    face.material = makeup(skin, iris, male);
    // Subtle 3D nose tip so side/3-quarter angles look sculpted
    oval(head, skin, 0, -0.072, 0.166, 0.019, 0.026, 0.024);

    for (const s of [-1, 1]) {
      oval(head, skin, s * 0.176, -0.062, 0, 0.028, 0.048, 0.033);
      const drop = male ? 0.018 : 0.058;
      piping(head, silver, [[s * 0.18, -0.09, 0.028], [s * 0.184, -0.104 - drop, 0.032]], 0.0045);
      box(head, topAcc, s * 0.184, -0.108 - drop, 0.032, 0.022, 0.022, 0.009, false).rotation.z = 0.785;
    }

    buildHair(head, tails, male, hairStyle, hair, streak, shade, topAcc);
    const halo = buildAccessories(head, chest, wings, male, extraIdx, accessCol, topAcc, ink, silver, white);

    // -------------------- ARMS, HANDS, LEGS & SHOES --------------------
    const bareUpperArm = (!male && [2, 3, 6, 7, 8].includes(topIdx)) || (male && topIdx === 5);
    const bareForearm = (!male && [1, 3, 6, 7, 8].includes(topIdx)) || (male && [5, 7].includes(topIdx));
    const sleeveCol = male && (topIdx === 1 || topIdx === 9) ? topAcc : topCol;

    for (const s of [-1, 1]) {
      const arm = group(chest, s * (male ? 0.268 : 0.218), 0.582);
      const elbow = group(arm, 0, -0.353);
      const leg = group(hip, s * (male ? 0.11 : 0.101));
      const knee = group(leg, 0, -0.634);
      const foot = group(knee, 0, -0.634);

      // Shoulder & upper arm
      const uCol = bareUpperArm ? skin : sleeveCol;
      const uRad = bareUpperArm ? (male ? 0.068 : 0.054) : 0.088;
      oval(arm, uCol, 0, 0, 0, uRad, uRad, uRad);
      shape(arm, uCol, [[-0.365, uRad * 0.88, uRad * 0.88], [-0.18, uRad, uRad], [0.02, uRad * 0.95, uRad * 0.95]]);
      if (!bareUpperArm && ((!male && topIdx === 0) || (male && [0, 1, 8].includes(topIdx)))) {
        tube(arm, topAcc, 0, -0.15, 0, 0.094, 0.036);
      }

      // Forearm, wrist cuff & sculpted hand + fingers
      const fCol = bareForearm ? skin : !male && topIdx === 6 ? topCol : sleeveCol;
      const fRad = bareForearm ? (male ? 0.058 : 0.046) : 0.082;
      oval(elbow, fCol, 0, 0, 0, fRad * 0.96, fRad * 0.96, fRad * 0.96);
      shape(elbow, fCol, [[-0.295, bareForearm ? fRad * 0.72 : 0.058, bareForearm ? fRad * 0.76 : 0.064], [-0.14, fRad, fRad * 1.04], [0.01, fRad * 0.95, fRad * 0.95]]);
      tube(elbow, ink, 0, -0.295, 0, 0.056, 0.046, 0.06);
      tube(elbow, topAcc, 0, -0.32, 0, 0.054, 0.016, 0.058);
      oval(elbow, skin, 0, -0.368, 0, 0.035, 0.072, 0.05);
      oval(elbow, skin, -s * 0.027, -0.38, 0.04, 0.018, 0.046, 0.017).rotation.x = -0.32;
      for (let j = 0; j < 4; j++) {
        oval(elbow, skin, -s * 0.008, -0.43 + 0.005 * Math.abs(j - 1), 0.029 - j * 0.02, 0.013, 0.04, 0.012).rotation.z = -s * 0.15;
      }

      // Thigh & Knee & Calf (tailored per bottom archetype)
      const bareLeg = femSkirt || femShorts;
      if (bareLeg) {
        if (femShorts) {
          shape(leg, botCol, [[-0.24, 0.106, 0.118], [-0.08, 0.114, 0.126], [0.04, 0.095, 0.1]]);
          tube(leg, botAcc, 0, -0.24, 0, 0.11, 0.028, 0.12);
        }
        shape(leg, skin, [[-0.65, 0.062, 0.07], [-0.42, 0.084, 0.092], [-0.18, 0.096, 0.108], [0.02, 0.09, 0.098]]);
        // Thigh-high / knee-high idol socks
        const highSock = [0, 3].includes(botIdx);
        if (highSock) {
          shape(leg, botIdx === 3 ? '#1c1d33' : ink, [[-0.66, 0.066, 0.074], [-0.43, 0.088, 0.096]]);
          tube(leg, botAcc, 0, -0.43, 0, 0.092, 0.02, 0.1);
        }
        oval(knee, highSock ? ink : skin, 0, 0, 0, 0.068, 0.068, 0.072);
        shape(knee, botIdx === 1 ? white : highSock ? ink : skin, [
          [-0.615, 0.048, 0.055],
          [-0.42, 0.068, 0.076, 0, -0.01],
          [-0.18, 0.072, 0.082, 0, -0.012],
          [0.02, 0.066, 0.072],
        ]);
      } else {
        // Full pants or Male shorts+leggings
        const maleShorts = male && botIdx === 4;
        const baggy = (!male && botIdx === 2) || (male && [0, 2, 6].includes(botIdx));
        const flared = !male && botIdx === 4;
        shape(leg, botCol, [
          [-0.65, baggy ? 0.108 : 0.082, baggy ? 0.116 : 0.09],
          [-0.36, baggy ? 0.126 : 0.104, baggy ? 0.134 : 0.114],
          [-0.1, baggy ? 0.128 : 0.114, baggy ? 0.136 : 0.126],
          [0.04, 0.094, 0.102],
        ]);
        if ((!male && botIdx === 2) || (male && botIdx === 0)) {
          const pkt = box(leg, botCol, s * 0.096, -0.3, 0.042, 0.07, 0.2, 0.14);
          pkt.rotation.z = -s * 0.07;
          box(leg, botAcc, s * 0.112, -0.23, 0.125, 0.042, 0.016, 0.012, false);
        }
        if (male && botIdx === 7) {
          tube(leg, botAcc, 0, -0.32, 0, 0.114, 0.028, 0.122);
        }
        const calfCol = maleShorts ? ink : botCol;
        const ankleW = flared ? 0.136 : baggy ? 0.115 : 0.068;
        oval(knee, calfCol, 0, 0, 0, 0.084, 0.084, 0.088);
        shape(knee, calfCol, [
          [-0.615, ankleW * 0.85, ankleW * 0.92],
          [-0.44, baggy ? 0.136 : flared ? 0.128 : 0.082, 0.098],
          [-0.2, baggy ? 0.118 : 0.094, 0.104, 0, -0.014],
          [0.02, 0.086, 0.094],
        ]);
        if ((!male && botIdx === 6) || (male && botIdx === 1)) {
          piping(knee, botAcc, [[s * 0.086, 0, 0], [s * 0.094, -0.28, -0.01], [s * 0.074, -0.56, 0]], 0.0065, false);
        }
      }

      // Sculpted Shoes / Boots / Heels
      const tallBoot = (!male && shoeIdx === 1) || (male && shoeIdx === 2);
      const heel = !male && [2, 5].includes(shoeIdx);
      const glowSole = (!male && shoeIdx === 3) || (male && [1, 5].includes(shoeIdx));
      if (tallBoot) {
        shape(knee, shoeCol, [[-0.62, 0.076, 0.085], [-0.26, 0.088, 0.098]]);
        tube(knee, shoeAcc, 0, -0.27, 0, 0.092, 0.024, 0.102);
      }
      shape(foot, shoeCol, [
        [-0.074, 0.092, 0.164, 0, 0.046],
        [-0.038, 0.096, 0.17, 0, 0.04],
        [0.014, 0.088, 0.144, 0, 0.02],
        [0.072, 0.085, 0.096, 0, -0.006],
      ]);
      tube(foot, shoeAcc, 0, 0.086, -0.005, 0.088, 0.024, 0.1, 1, !glowSole);
      shape(foot, glowSole ? shoeAcc : white, [
        [-0.115, 0.095, 0.17, 0, 0.048],
        [-0.072, 0.102, 0.175, 0, 0.048],
      ], 22, 0, !glowSole);
      if (heel) box(foot, shoeAcc, 0, -0.085, -0.055, 0.052, 0.068, 0.052);
      for (let i = 0; i < 3; i++) box(foot, shoeAcc, 0, 0.04 - i * 0.02, 0.105 + 0.022 * i, 0.096, 0.009, 0.014);

      limbs.push({ s, arm, elbow, leg, knee, foot });
    }

    // ==========================================================================
    // 4. 13+ DISTINCT 3D CHOREOGRAPHY ENGINE WITH SMOOTH CROSSFADE BLENDING
    // Pose buffer layout (28 floats):
    // [0..2] hipPos, [3..5] hipRot, [6..8] chestRot, [9..11] headRot,
    // [12..14] lArm, [15..16] lElb(x,z), [17..19] rArm, [20..21] rElb(x,z),
    // [22..24] lFoot(dx,lift,dz), [25..27] rFoot(dx,lift,dz)
    // ==========================================================================
    const pA = new Float32Array(28), pB = new Float32Array(28), pOut = new Float32Array(28);

    function writePose(out, id, b, lv) {
      const ph = b * pi, s1 = sin(ph), c1 = cos(ph), s05 = sin(ph * 0.5), c05 = cos(ph * 0.5);
      const pop = (1 - cos(ph * 2)) * 0.5;
      const bounce = Math.abs(s1);
      out.fill(0);
      out[1] = 1.382 - 0.055 * pop; // baseline hip Y

      switch (id) {
        case 1: { // 🔥 Nhún Hip-Hop (Deep Bounce & Street Pump)
          out[0] = 0.095 * s1;
          out[1] = 1.365 - 0.088 * pop;
          out[4] = 0.24 * s05;
          out[6] = 0.12 + 0.09 * pop; out[7] = -0.18 * s1; out[8] = -0.12 * s1;
          out[9] = -0.06 + 0.09 * pop; out[10] = 0.16 * s1;
          // Left & Right street pump arms
          out[12] = -0.45 - 0.45 * Math.max(0, -s1); out[14] = -0.62 - 0.35 * bounce;
          out[15] = -1.15 - 0.45 * c1; out[16] = 0.42;
          out[17] = -0.45 - 0.45 * Math.max(0, s1); out[19] = 0.62 + 0.35 * bounce;
          out[20] = -1.15 + 0.45 * c1; out[21] = -0.42;
          const lUp = Math.max(0, -s1) * 0.16, rUp = Math.max(0, s1) * 0.16;
          out[22] = -0.05 * lUp; out[23] = lUp; out[24] = 0.18 * lUp;
          out[25] = 0.05 * rUp; out[26] = rUp; out[27] = 0.18 * rUp;
          break;
        }
        case 2: { // 🌊 Sóng Cơ Thể (Fluid Body Wave & Serpentine Arms)
          const w1 = sin(ph - 0.7), w2 = sin(ph - 1.5);
          out[0] = 0.11 * s1; out[1] = 1.372 - 0.048 * (1 + c1) * 0.5; out[2] = 0.055 * s1;
          out[3] = -0.11 * s1; out[4] = 0.28 * s05; out[5] = 0.12 * s1;
          out[6] = 0.16 * w1; out[7] = -0.22 * s05; out[8] = -0.16 * w1;
          out[9] = -0.12 * w2; out[10] = 0.18 * s05; out[11] = 0.1 * w2;
          out[12] = -0.55 + 0.38 * w1; out[14] = -1.05 - 0.42 * s1;
          out[15] = -0.85 - 0.45 * w2; out[16] = 0.55;
          out[17] = -0.55 - 0.38 * w1; out[19] = 1.05 - 0.42 * s1;
          out[20] = -0.85 + 0.45 * w2; out[21] = -0.55;
          out[23] = Math.max(0, -s1) * 0.08; out[26] = Math.max(0, s1) * 0.08;
          break;
        }
        case 3: { // ✨ K-Pop Point (Diagonal Point + Sassy Hip Pop)
          const side = s05 >= 0 ? 1 : -1;
          out[0] = 0.115 * side * bounce; out[1] = 1.378 - 0.052 * pop;
          out[4] = -0.26 * side; out[5] = 0.13 * side * bounce;
          out[6] = 0.05; out[7] = 0.24 * side; out[8] = -0.14 * side * bounce;
          out[9] = -0.04; out[10] = -0.12 * side; out[11] = 0.14 * side;
          if (side > 0) {
            out[17] = -1.25; out[19] = 1.45 + 0.25 * bounce; out[20] = -0.18; out[21] = -0.15;
            out[12] = 0.22; out[14] = -0.52; out[15] = -1.45; out[16] = 0.95;
          } else {
            out[12] = -1.25; out[14] = -1.45 - 0.25 * bounce; out[15] = -0.18; out[16] = 0.15;
            out[17] = 0.22; out[19] = 0.52; out[20] = -1.45; out[21] = -0.95;
          }
          out[23] = side < 0 ? 0.12 * bounce : 0; out[24] = side < 0 ? 0.12 * bounce : 0;
          out[26] = side > 0 ? 0.12 * bounce : 0; out[27] = side > 0 ? 0.12 * bounce : 0;
          break;
        }
        case 4: { // 🌙 Moonwalk Trượt (Lateral Turn + Smooth Back/Front Glide)
          const glide = sin(ph);
          out[0] = 0.14 * sin(ph * 0.5);
          out[1] = 1.375 - 0.032 * pop;
          out[4] = 0.62 * (c05 >= 0 ? 1 : -1);
          out[6] = 0.14; out[7] = -0.15 * glide;
          out[9] = 0.16; out[10] = -0.22 * (c05 >= 0 ? 1 : -1);
          // MJ hat-tip front hand + sleek back arm
          out[17] = -1.18; out[19] = 0.58; out[20] = -1.55; out[21] = -0.85;
          out[12] = 0.36 * glide; out[14] = -0.38; out[15] = -0.35; out[16] = 0.18;
          out[23] = Math.max(0, glide) * 0.09; out[24] = -0.22 * glide;
          out[26] = Math.max(0, -glide) * 0.09; out[27] = 0.22 * glide;
          break;
        }
        case 5: { // ⚡ Shuffle Đường Phố (Running Man + Heel Kick)
          const lKick = Math.max(0, s1), rKick = Math.max(0, -s1);
          out[0] = 0.06 * s05; out[1] = 1.365 - 0.075 * pop;
          out[4] = 0.22 * s1;
          out[6] = 0.09 + 0.05 * pop; out[7] = -0.25 * s1;
          out[9] = -0.05; out[10] = 0.18 * s1;
          out[12] = -0.75 * rKick + 0.25 * lKick; out[14] = -0.68; out[15] = -1.25; out[16] = 0.35;
          out[17] = -0.75 * lKick + 0.25 * rKick; out[19] = 0.68; out[20] = -1.25; out[21] = -0.35;
          out[22] = -0.05 * lKick; out[23] = 0.26 * lKick; out[24] = 0.26 * lKick - 0.16 * rKick;
          out[25] = 0.05 * rKick; out[26] = 0.26 * rKick; out[27] = 0.26 * rKick - 0.16 * lKick;
          break;
        }
        case 6: { // 🤖 Pop & Lock (Quantized Mechanical Hits)
          const halfBeat = ((b * 2) % 4 + 4) % 4;
          const q = Math.floor(halfBeat);
          const snap = smooth((halfBeat - q) * 3.2);
          const poses = [
            [-1.35, -1.5, -1.4, 0, -0.4, 1.45, -1.5, 0],
            [-0.4, -1.45, -1.5, 0, -1.35, 1.5, -1.4, 0],
            [-1.55, -0.5, -0.2, 0.6, -1.55, 0.5, -0.2, -0.6],
            [-0.2, -1.1, -1.55, 1.1, -0.2, 1.1, -1.55, -1.1],
          ];
          const prev = poses[(q + 3) % 4], cur = poses[q];
          const m = (k) => lerp(prev[k], cur[k], snap);
          out[0] = (q % 2 ? 0.07 : -0.07) * snap; out[1] = 1.37 - 0.045 * snap;
          out[6] = 0.08 * (q === 2 ? -1 : 1); out[7] = (q % 2 ? 0.22 : -0.22) * snap;
          out[10] = -out[7] * 0.8;
          out[12] = m(0); out[14] = m(1); out[15] = m(2); out[16] = m(3);
          out[17] = m(4); out[19] = m(5); out[20] = m(6); out[21] = m(7);
          out[22] = -0.04; out[25] = 0.04;
          break;
        }
        case 7: { // 🕺 Disco Ánh Sao (Skyward Finger Reach + Hip Dip)
          const reachR = s05 >= 0;
          out[0] = (reachR ? -0.11 : 0.11) * bounce;
          out[1] = 1.374 - 0.06 * pop;
          out[4] = (reachR ? -0.28 : 0.28) * bounce;
          out[5] = (reachR ? -0.12 : 0.12) * bounce;
          out[7] = (reachR ? 0.26 : -0.26) * bounce;
          out[8] = -out[5];
          out[9] = -0.14 * bounce; out[10] = (reachR ? 0.22 : -0.22) * bounce;
          if (reachR) {
            out[17] = -0.35; out[19] = 2.38 + 0.16 * s1; out[20] = -0.15; out[21] = -0.1;
            out[12] = 0.18; out[14] = -0.55; out[15] = -1.35; out[16] = 0.85;
          } else {
            out[12] = -0.35; out[14] = -2.38 + 0.16 * s1; out[15] = -0.15; out[16] = 0.1;
            out[17] = 0.18; out[19] = 0.55; out[20] = -1.35; out[21] = -0.85;
          }
          out[22] = -0.06 * bounce; out[25] = 0.06 * bounce;
          break;
        }
        case 8: { // ✖ Criss-Cross (Cross-Body X Arms & Wide Jump Step)
          const wide = s1 >= 0;
          out[1] = 1.375 - 0.082 * pop;
          out[4] = 0.22 * s05;
          out[6] = 0.08; out[7] = 0.16 * s1;
          if (wide) {
            out[12] = -0.35; out[14] = -1.55; out[15] = -0.55; out[16] = 0.25;
            out[17] = -0.35; out[19] = 1.55; out[20] = -0.55; out[21] = -0.25;
            out[22] = -0.11 * bounce; out[23] = 0.11 * bounce;
            out[25] = 0.11 * bounce; out[26] = 0.11 * bounce;
          } else {
            out[12] = -1.28; out[14] = 0.45; out[15] = -0.75; out[16] = 0.4;
            out[17] = -1.28; out[19] = -0.45; out[20] = -0.75; out[21] = -0.4;
            out[22] = 0.08 * bounce; out[23] = 0.12 * bounce; out[24] = 0.1;
            out[25] = -0.08 * bounce; out[26] = 0.12 * bounce; out[27] = -0.06;
          }
          break;
        }
        case 9: { // 🌪 Xoay Vũ Đạo (Pirouette 360° Spin + High Side Kick)
          const u = ((b % 4 + 4) % 4) / 4;
          const spinning = u < 0.55;
          out[1] = 1.38 - 0.045 * pop;
          out[4] = spinning ? smooth(u / 0.55) * 2 * pi : 0.3 * s1;
          out[6] = 0.05; out[8] = spinning ? 0 : -0.14 * s1;
          out[12] = -0.55; out[14] = spinning ? -1.85 : -1.35; out[15] = spinning ? -0.95 : -0.45; out[16] = 0.5;
          out[17] = -0.55; out[19] = spinning ? 1.85 : 1.35; out[20] = spinning ? -0.95 : -0.45; out[21] = -0.5;
          if (!spinning) {
            const k = Math.max(0, s1) * (lv >= 5 ? 0.28 : 0.2);
            out[25] = 0.16 * k; out[26] = k; out[27] = 0.34 * k;
          } else {
            out[26] = 0.14 * sin((u / 0.55) * pi); out[27] = 0.1;
          }
          break;
        }
        case 10: { // 👟 House Skate (Jacking Torso + Wide Lateral Skate)
          out[0] = 0.16 * s05;
          out[1] = 1.368 - 0.065 * pop;
          out[4] = 0.32 * s05;
          out[6] = 0.16 * sin(ph * 2); out[7] = -0.2 * s05; out[8] = -0.14 * c05;
          out[9] = -0.08 * sin(ph * 2); out[10] = 0.22 * s05;
          out[12] = -0.55 + 0.4 * s1; out[14] = -0.85 - 0.35 * bounce; out[15] = -0.95; out[16] = 0.3;
          out[17] = -0.55 - 0.4 * s1; out[19] = 0.85 + 0.35 * bounce; out[20] = -0.95; out[21] = -0.3;
          out[22] = -0.12 * Math.max(0, -s05); out[23] = 0.14 * Math.max(0, s1); out[24] = 0.14 * s1;
          out[25] = 0.12 * Math.max(0, s05); out[26] = 0.14 * Math.max(0, -s1); out[27] = -0.14 * s1;
          break;
        }
        case 11: { // 💖 Thả Tim Idol (Overhead Big Heart ♡ & Cheek Sway)
          const bigHeart = ((b % 4 + 4) % 4) < 2;
          out[0] = 0.085 * s1; out[1] = 1.38 - 0.045 * pop;
          out[4] = 0.18 * s05; out[5] = 0.1 * s1;
          out[8] = -0.12 * s1; out[9] = -0.06; out[11] = 0.16 * s1;
          if (bigHeart) {
            out[12] = -0.25; out[14] = -2.42; out[15] = -1.18; out[16] = -0.55;
            out[17] = -0.25; out[19] = 2.42; out[20] = -1.18; out[21] = 0.55;
          } else {
            out[12] = -1.15; out[14] = -0.62; out[15] = -1.95; out[16] = 0.55;
            out[17] = -1.15; out[19] = 0.62; out[20] = -1.95; out[21] = -0.55;
          }
          out[23] = Math.max(0, -s1) * 0.11; out[24] = -0.08 * Math.max(0, -s1);
          out[26] = Math.max(0, s1) * 0.11; out[27] = -0.08 * Math.max(0, s1);
          break;
        }
        case 12: { // 💥 B-Boy Toprock & Drop (Cross Toprock -> Low Street Dip)
          const barB = (b % 4 + 4) % 4;
          const drop = barB >= 2.5;
          if (!drop) {
            out[0] = 0.12 * s1; out[1] = 1.365 - 0.075 * pop;
            out[4] = 0.42 * s1; out[6] = 0.14; out[7] = -0.28 * s1;
            out[12] = -0.95 + 0.45 * s1; out[14] = -1.15; out[15] = -0.85; out[16] = 0.4;
            out[17] = -0.95 - 0.45 * s1; out[19] = 1.15; out[20] = -0.85; out[21] = -0.4;
            out[22] = 0.1 * Math.max(0, s1); out[23] = 0.18 * Math.max(0, s1); out[24] = 0.24 * Math.max(0, s1);
            out[25] = -0.1 * Math.max(0, -s1); out[26] = 0.18 * Math.max(0, -s1); out[27] = 0.24 * Math.max(0, -s1);
          } else {
            const dip = smooth((barB - 2.5) / 0.45);
            out[0] = 0.05; out[1] = 1.365 - 0.24 * dip;
            out[4] = -0.48 * dip; out[6] = 0.28 * dip; out[7] = 0.35 * dip;
            out[9] = -0.18 * dip; out[10] = 0.25 * dip;
            out[12] = -0.65; out[14] = -1.75; out[15] = -0.35; out[16] = 0.2;
            out[17] = -1.25; out[19] = 0.75; out[20] = -1.35; out[21] = -0.65;
            out[22] = -0.08 * dip; out[24] = 0.22 * dip;
            out[25] = 0.08 * dip; out[27] = -0.16 * dip;
          }
          break;
        }
        default: { // 13: 👑 Fever Bùng Nổ (High-Energy Superstar Chorus)
          const fast = sin(ph * 2);
          out[0] = 0.125 * s1; out[1] = 1.372 - 0.085 * pop;
          out[4] = 0.34 * s05; out[5] = 0.11 * s1;
          out[6] = 0.06 + 0.07 * pop; out[7] = 0.24 * s1; out[8] = -0.16 * s1;
          out[9] = -0.08; out[10] = 0.2 * s05; out[11] = -0.1 * s1;
          out[12] = -0.32 + 0.25 * fast; out[14] = -2.25 - 0.28 * bounce; out[15] = -0.55 - 0.35 * pop; out[16] = 0.25;
          out[17] = -0.32 - 0.25 * fast; out[19] = 2.25 + 0.28 * bounce; out[20] = -0.55 - 0.35 * pop; out[21] = -0.25;
          const lk = Math.max(0, -s1) * 0.22, rk = Math.max(0, s1) * 0.22;
          out[22] = -0.08 * lk; out[23] = lk; out[24] = 0.24 * lk;
          out[25] = 0.08 * rk; out[26] = rk; out[27] = 0.24 * rk;
          break;
        }
      }
    }

    const EASY_POOL = [1, 3, 11, 7];
    const MID_POOL = [1, 2, 3, 4, 5, 7, 10, 11];
    const PRO_POOL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
    const seedShift = (male * 5 + hairStyle * 3 + topIdx) % 7;

    function pickAutoMove(barIdx, lv, chain) {
      if (chain >= 4 && barIdx % 2 === 1) return 13;
      const pool = lv >= 6 ? PRO_POOL : lv >= 3 ? MID_POOL : EASY_POOL;
      return pool[(Math.max(0, barIdx) + seedShift) % pool.length];
    }

    function move(b, level, fx, pose, state) {
      const ph = b * pi, beat = sin(ph), wave = sin(ph * 0.5), pop = (1 - cos(ph * 2)) * 0.5;
      const hit = fx?.kind, miss = hit === 'M', spin = hit === 'F';
      const forcedMove = state?.moveId || 0;
      const typing = Boolean(state?.typing);
      const activeDance = Boolean(forcedMove > 0 || state?.demo || (hit && !miss) || (state?.beatUp && (state?.combo || 0) > 0));

      if (pose === 1) {
        // Winner celebration (Heart & Fever mix)
        writePose(pOut, Math.floor(b / 4) % 2 ? 13 : 11, b, 8);
      } else if (pose === 2) {
        // Runner-up polite groove
        writePose(pOut, 1, b * 0.5, 2);
        pOut[0] *= 0.35; pOut[12] = -0.35; pOut[14] = -0.45; pOut[15] = -1.15;
        pOut[17] = -0.35; pOut[19] = 0.45; pOut[20] = -1.15;
      } else if (miss) {
        // Stumble off-balance on Miss
        pOut.fill(0);
        pOut[0] = 0.05 * beat; pOut[1] = 1.27;
        pOut[6] = 0.52; pOut[8] = 0.12 * beat; pOut[9] = 0.28;
        pOut[12] = 0.15; pOut[14] = -0.32; pOut[15] = -0.22;
        pOut[17] = 0.15; pOut[19] = 0.32; pOut[20] = -0.22;
      } else if (activeDance) {
        const barIdx = Math.floor(Math.max(0, b) / 4);
        const curId = forcedMove > 0 ? forcedMove : pickAutoMove(barIdx, level, fx?.chain || state?.perfect || 0);
        const prevId = forcedMove > 0 ? forcedMove : pickAutoMove(barIdx - 1, level, fx?.chain || 0);
        const barPhase = ((b % 4) + 4) % 4;
        if (curId !== prevId && barPhase < 0.48) {
          const alpha = smooth(barPhase / 0.48);
          writePose(pA, prevId, b, level);
          writePose(pB, curId, b, level);
          for (let i = 0; i < 28; i++) {
            if (i === 4) {
              const dAng = Math.atan2(sin(pB[4] - pA[4]), cos(pB[4] - pA[4]));
              pOut[4] = pA[4] + dAng * alpha;
            } else {
              pOut[i] = lerp(pA[i], pB[i], alpha);
            }
          }
        } else {
          writePose(pOut, curId, b, level);
        }
      } else {
        // Stylish Audition Idle / Arrow-Typing Rhythm Groove
        const g = typing ? 0.62 : 0.24;
        pOut.fill(0);
        pOut[0] = (typing ? 0 : 0.032) + 0.055 * beat * g;
        pOut[1] = 1.382 - (typing ? 0.046 : 0.016) * pop;
        pOut[4] = 0.18 * wave * g;
        pOut[6] = 0.05 + 0.04 * pop; pOut[7] = 0.12 * beat * g; pOut[8] = -0.08 * beat * g;
        pOut[9] = -0.04 + (typing ? 0.07 * pop : 0); pOut[10] = 0.11 * wave;
        pOut[12] = 0.16; pOut[14] = -(0.24 + 0.08 * wave); pOut[15] = typing ? -0.85 - 0.25 * pop : -0.28; pOut[16] = 0.12;
        pOut[17] = 0.22; pOut[19] = typing ? 0.65 + 0.22 * beat : 0.76; pOut[20] = typing ? -1.15 - 0.25 * pop : -0.74; pOut[21] = typing ? -0.65 : -1.48;
      }

      // Directional arrow tap micro-accent (when player taps Left/Right/Up/Down)
      if (state?.dir && state?.dirAt && typeof performance !== 'undefined') {
        const dt = (performance.now() - state.dirAt) / 220;
        if (dt >= 0 && dt < 1) {
          const pulse = sin(dt * pi) * 0.28;
          if (state.dir.includes('LEFT')) { pOut[7] += pulse; pOut[14] -= pulse * 1.4; }
          if (state.dir.includes('RIGHT')) { pOut[7] -= pulse; pOut[19] += pulse * 1.4; }
          if (state.dir.includes('UP')) { pOut[1] += pulse * 0.09; pOut[6] -= pulse * 0.5; }
          if (state.dir.includes('DOWN')) { pOut[1] -= pulse * 0.12; pOut[6] += pulse * 0.5; }
        }
      }

      // Finish Move 360° whirlwind override
      if (spin && fx) {
        pOut[4] = smooth(fx.t) * 2 * pi;
        pOut[12] = -0.25; pOut[14] = -2.38; pOut[15] = -0.35;
        pOut[17] = -0.25; pOut[19] = 2.38; pOut[20] = -0.35;
      }

      // Apply pose to skeleton joints & secondary physics (hair tails, skirt, wings, halo)
      hip.position.set(pOut[0], pOut[1], pOut[2]);
      hip.rotation.set(pOut[3], pOut[4], pOut[5]);
      chest.rotation.set(pOut[6], pOut[7], pOut[8]);
      head.rotation.set(pOut[9], pOut[10], pOut[11] - chest.rotation.z * 0.45);

      const energy = activeDance || spin || pose === 1 ? 1 : typing ? 0.55 : 0.2;
      tails.forEach((tail, i) => {
        tail.rotation.set(0.06 + 0.09 * pop * energy, 0, (i % 2 ? 1 : -1) * (0.06 + 0.09 * Math.abs(beat) * energy) + 0.07 * beat * energy);
      });
      wings.forEach(({ g: w, s }) => {
        w.rotation.y = -s * (0.18 + 0.24 * pop * energy);
        w.rotation.z = s * 0.08 * sin(ph);
      });
      if (halo) {
        halo.position.y = 0.365 + 0.02 * sin(ph);
        halo.rotation.y = b * 0.6;
      }
      skirt.rotation.x = -0.1 - 0.18 * Math.abs(beat) * energy - 0.09 * pop * energy;
      skirt.rotation.z = 0.055 * beat * energy;

      for (const { s, arm, elbow, leg, knee, foot } of limbs) {
        const isR = s === 1;
        const fDx = pOut[isR ? 25 : 22];
        const fLift = pOut[isR ? 26 : 23];
        const fDz = pOut[isR ? 27 : 24];

        const dx = s * (male ? 0.105 : 0.092) + fDx - hip.position.x;
        const dz = 0.045 + fDz;
        const dy = Math.max(0.32, hip.position.y - 0.126 - fLift);
        const bend = 2 * Math.acos(Math.min(1, Math.hypot(dx, dy, dz) / 1.268));

        leg.rotation.order = 'ZXY';
        leg.rotation.z = Math.atan2(dx, dy);
        leg.rotation.x = -Math.atan2(dz, Math.hypot(dy, dx)) - bend / 2;
        knee.rotation.x = bend;
        foot.rotation.order = 'XZY';
        foot.rotation.x = -leg.rotation.x - bend;
        foot.rotation.z = -leg.rotation.z;
        foot.rotation.y = s * 0.14;

        arm.rotation.set(pOut[isR ? 17 : 12], pOut[isR ? 18 : 13], pOut[isR ? 19 : 14]);
        elbow.rotation.set(pOut[isR ? 20 : 15], 0, pOut[isR ? 21 : 16]);
      }
    }

    batchJoints(root);
    return { root, move };
  }

  // ============================================================================
  // 5. STAGE RENDERER, LIGHTING & GAMEPLAY HIT / BEAT-UP DRIVER
  // ============================================================================
  let active = null;
  function stop() { active?.(); active = null; }

  function show(host, { players, session, name, shop = false, result = false }) {
    stop();
    if (!host || (!shop && bag.off)) return;
    try {
      if (!renderer) renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      if (shop) host.textContent = 'Cần bật WebGL để xem nhân vật';
      return;
    }
    const canvas = renderer.domElement;
    host.append(canvas);
    host.classList.add('show3d');

    const scene = new T.Scene(), camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 40);
    scene.add(new T.HemisphereLight(0xfff8fd, 0xb8a4f8, 1.75));
    const keyLight = new T.DirectionalLight(0xfff5ee, 2.05);
    keyLight.position.set(3.2, 5.4, 5.2);
    scene.add(keyLight);
    const rim = new T.DirectionalLight(0x49eaff, 2.45);
    rim.position.set(-2.6, 3.4, -4.2);
    scene.add(rim);
    const kicker = new T.DirectionalLight(0xff6bd6, 1.35);
    kicker.position.set(2.8, 2.2, -3.5);
    scene.add(kicker);

    const lights = [];
    if (!materials.has('wall')) {
      const panel = document.createElement('canvas');
      panel.width = 1536;
      panel.height = 512;
      const c = panel.getContext?.('2d');
      if (c) {
        const g = c.createLinearGradient(0, 0, 1536, 0);
        g.addColorStop(0, '#071834');
        g.addColorStop(0.34, '#123869');
        g.addColorStop(0.52, '#332460');
        g.addColorStop(0.7, '#491749');
        g.addColorStop(1, '#120f2b');
        c.fillStyle = g;
        c.fillRect(0, 0, 1536, 512);
        for (let i = 0; i < 440; i++) {
          c.fillStyle = 'rgba(255,255,255,' + (0.1 + 0.42 * (i % 4) / 4) + ')';
          c.fillRect((i * 41.72) % 1536, (i * i * 3.65) % 512, 1 + (i % 3), 1 + (i % 3));
        }
        for (let i = 0; i < 5; i++) {
          c.lineWidth = i === 0 ? 4 : 1;
          c.strokeStyle = i === 0 ? '#d2ddff99' : '#b799ff44';
          c.shadowBlur = 16;
          c.shadowColor = '#ae72ff';
          c.beginPath();
          c.arc(768, 254, 151 + i * 9, 0, pi * 2);
          c.stroke();
        }
      }
      const map = new T.CanvasTexture(panel);
      if (T.SRGBColorSpace) map.colorSpace = T.SRGBColorSpace;
      materials.set('wall', new T.MeshBasicMaterial({ map }));
    }
    const wall = new T.Mesh((geometries.wall ??= new T.PlaneGeometry(11.4, 3.8)), materials.get('wall'));
    wall.position.set(0, 1.17, -3.3);
    scene.add(wall);

    for (const s of [-1, 1]) {
      const c = s === 1 ? '#ec62ce' : '#46f7ff';
      for (let i = 0; i < 5; i++) {
        const x = s * (1.8 + i * 1.07);
        const a = box(scene, c, x, 0.8, -3, 0.025, 6, 0.015, false);
        lights.push({ a, s, i });
        for (let j = 0; j < 4; j++) box(scene, c, x, 0.25 + j * 0.19, -2, 0.62, 0.039, 0.08, false);
      }
    }
    for (let i = -14; i <= 14; i++) box(scene, '#46438b', i * 0.62, -0.044, 0, 0.014, 0.015, 10, false);
    for (let i = -5; i <= 5; i++) box(scene, '#47498c', 0, -0.044, i * 0.55, 18, 0.015, 0.014, false);

    const cast = [], effects = new Map();
    let angle = -0.15, drag = false, startX = 0, prev = 0, raf, last = '', layout = '';
    canvas.onpointerdown = shop ? (e) => { canvas.setPointerCapture(e.pointerId); drag = true; startX = e.clientX; } : null;
    canvas.onpointermove = shop ? (e) => { if (drag) { angle += (e.clientX - startX) * 0.019; startX = e.clientX; } } : null;
    canvas.onlostpointercapture = () => (drag = false);

    function rebuild(list, w, h) {
      for (const d of cast) { scene.remove(d.root); release(d.root); d.tag?.remove(); }
      cast.length = 0;
      const height = Math.max(shop ? 2.98 : 3.55, (list.length * 1.56 + 0.14) * h / w);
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
        d.root.position.x = (i - (n - 1) / 2) * Math.min(2.04, (camera.right * 2 - 0.2) / n);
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
      const aim = shop ? [1.315, 2.28, 1.94][focus] : 1.47;
      const zoom = shop ? [1, 3.6, 1.92][focus] : 1;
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
    }

    active = () => {
      cancelAnimationFrame(raf);
      release(scene);
      host.classList.remove('show3d');
      host.replaceChildren();
      canvas.onpointerdown = canvas.onpointermove = canvas.onlostpointercapture = null;
    };
    raf = requestAnimationFrame(frame);

    return (id, msg) => {
      if (msg.t === 'A') return;
      const s = session?.();
      if (!s) return;
      const grade = String(msg.j || '')[0];
      const prevFx = effects.get(id);
      if (msg.bu !== undefined && grade !== 'M' && msg.t !== 'M') {
        // Beat Up rapid arrow stream: trigger 360° spin on every 20-combo milestone without resetting mid-spin
        if (prevFx?.kind === 'F' && prevFx.t < 0.95) return;
        const spinMilestone = (msg.c || 0) > 0 && msg.c % 20 === 0;
        const kind = spinMilestone ? 'F' : grade || 'P';
        effects.set(id, { kind, chain: msg.p || 0, b: s.beat, length: spinMilestone ? 2 : 3.5, t: 0 });
        return;
      }
      const kind = msg.t === 'M' || grade === 'M' ? 'M' : s.finish ? 'F' : grade;
      effects.set(id, { kind, chain: msg.p || 0, b: s.beat, length: kind === 'M' ? 1.2 : kind === 'F' ? 2 : 4, t: 0 });
    };
  }

  // ============================================================================
  // 6. SEPARATED SHOP ĐỒ NỮ (0) & SHOP ĐỒ NAM (1) + 3D DANCE PREVIEWER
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
        <div class="shopGenderTabs" role="tablist" aria-label="Chọn khu vực Shop">
          <button type="button" class="genderTab fem" data-g="0">♀ Shop Đồ Nữ</button>
          <button type="button" class="genderTab male" data-g="1">♂ Shop Đồ Nam</button>
        </div>
        <strong></strong>
        <button type="button" class="closeShop" aria-label="Đóng">✕</button>
      </div>
      <div class="fashionBody">
        <div class="mirror">
          <div class="runway"></div>
          <button type="button" class="tryDance">Ⅱ Đứng xem</button>
          <button type="button" class="zoomDance">Toàn thân</button>
          <div class="dancePreviewBar">
            <button type="button" class="prevMove" title="Bước nhảy trước">◀</button>
            <select class="movePick" aria-label="Chọn bước nhảy thử"></select>
            <button type="button" class="nextMove" title="Bước nhảy tiếp">▶</button>
          </div>
          <small class="dragHint">↔ Kéo chuột / chạm xoay 360°</small>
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
            <button type="button" class="resetBtn">Hoàn tác</button>
            <button type="button" class="randomBtn" title="Phối thử ngẫu nhiên">🎲 Phối thử</button>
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
      opt.textContent = label;
      moveSel.append(opt);
    });

    const syncMoveUi = () => {
      moveSel.value = String(moveId);
      if (!demo) {
        demo = true;
        q('.tryDance').textContent = 'Ⅱ Đứng xem';
      }
    };
    moveSel.onchange = () => { moveId = Number(moveSel.value) || 0; syncMoveUi(); };
    q('.prevMove').onclick = () => { moveId = (moveId + DANCE_MOVES.length - 1) % DANCE_MOVES.length; syncMoveUi(); };
    q('.nextMove').onclick = () => { moveId = (moveId + 1) % DANCE_MOVES.length; syncMoveUi(); };

    q('.zoomDance').onclick = () => {
      focus = (focus + 1) % 3;
      q('.zoomDance').textContent = ['Toàn thân', 'Cận mặt', 'Nửa người'][focus];
    };
    q('.tryDance').onclick = () => {
      demo = !demo;
      q('.tryDance').textContent = demo ? 'Ⅱ Đứng xem' : '▷ Thử nhảy';
    };

    dialog.querySelectorAll('.genderTab').forEach((btn) => {
      btn.onclick = () => {
        const nextG = Number(btn.dataset.g) ? 1 : 0;
        if (nextG === gender) return;
        gender = nextG;
        dialog.dataset.gender = String(gender);
        look = clean(bag.looks[gender]);
        ownedOnly = false;
        paint(`Đang xem ${CATALOG[gender].label} riêng biệt.`);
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
      const src = { 3: cat.hair, 4: cat.top, 5: cat.bottom, 6: cat.shoe, 7: cat.extra }[slot] || [];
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
      q('strong').textContent = '◆ ' + bag.coins + ' xu';
      q('.shopBadge').textContent = `${cat.badge} · Kho trang phục ${cat.short} riêng`;
      q('.activeCharNote').textContent = isActiveGender
        ? `✓ Đang ra sân với nhân vật ${cat.short}`
        : `Đang ra sân: ${CATALOG[bag.look[0]].short} · Bấm Mặc để đổi sang ${cat.short}`;
      q('[role=status]').textContent = note || 'Nhận 6 xu sau mỗi 3 lượt đạt từ Bad trở lên (tối đa 180 xu/trận).';

      for (const s of ['nav', '.pieces', '.looks']) q(s).replaceChildren();

      cat.tabs.forEach((label, tIdx) => addBtn('nav', label, () => { tab = tIdx; paint(); }, tab === tIdx));

      const slot = TAB_TO_SLOT[tab];
      const items = listForSlot(gender, slot);
      const total = look.reduce((sum, idx, k) => sum + costOf(gender, k, idx), 0);

      addBtn('.looks', ownedOnly ? `Tất cả ${cat.short}` : `Tủ đồ ${cat.short}`, () => { ownedOnly = !ownedOnly; paint(); }, ownedOnly);
      for (let i = 0; i < 4; i++) {
        const tag = `${cat.short} ${i + 1}`;
        addBtn('.looks', sets[i] ? `Bộ ${tag}` : `+ Lưu ${tag}`, () => {
          if (sets[i]) {
            look = clean([gender, ...sets[i].slice(1)]);
            paint(`Đã mở Bộ ${tag}`);
          } else if (total) {
            paint('Hãy mua các món đang thử trước khi lưu vào tủ.');
          } else {
            sets[i] = look.slice();
            save();
            paint(`Đã lưu Bộ ${tag}`);
          }
        });
      }
      const savedIdx = sets.findIndex((x) => x && String(clean(x)) === String(look));
      if (savedIdx >= 0) {
        addBtn('.looks', 'Xóa bộ', () => { sets[savedIdx] = null; save(); paint('Đã xóa bộ lưu.'); });
      }

      let shown = 0;
      items.forEach((it, idx) => {
        const price = costOf(gender, slot, idx);
        if (ownedOnly && price) return;
        shown++;
        const btn = addBtn('.pieces', it.title, () => { look[slot] = idx; paint(); }, look[slot] === idx);
        btn.style.setProperty('--swatch', it.c1);
        btn.style.setProperty('--swatch2', it.c2);
        const sub = document.createElement('small');
        const wornNow = isActiveGender ? bag.look[slot] === idx : savedGenderLook[slot] === idx;
        sub.textContent = price ? `${price} xu` : wornNow ? (isActiveGender ? 'Đang mặc' : `Đã chọn (${cat.short})`) : 'Đã có';
        btn.append(sub);
      });
      if (!shown) {
        const empty = document.createElement('small');
        empty.textContent = 'Chưa có món mới trong mục này. Bấm xem tất cả để mua thêm!';
        q('.pieces').append(empty);
      }

      const buy = q('.buy .primary');
      buy.disabled = total > bag.coins;
      if (buy.disabled) {
        q('[role=status]').textContent = `Còn thiếu ${total - bag.coins} xu. Hãy nhảy thêm vài ván hoặc chọn món miễn phí!`;
      }
      buy.textContent = total
        ? `Mua & Mặc (${cat.short}) · ${total} xu`
        : isActiveGender && String(look) === String(bag.look)
          ? `Đang mặc nhân vật ${cat.short}`
          : `Mặc nhân vật ${cat.short} này`;

      buy.onclick = () => {
        if (total > bag.coins) return;
        look.forEach((idx, k) => {
          if (costOf(gender, k, idx)) bag.owned.push(`${gender}:${k}:${idx}`);
        });
        bag.coins -= total;
        bag.looks[gender] = look.slice();
        bag.look = look.slice();
        onChange?.();
        paint(save() ? `Đã mặc trang phục ${cat.short} và đồng bộ phòng chơi!` : 'Chưa thể lưu trên thiết bị này.');
      };
    }

    q('.resetBtn').onclick = () => {
      look = clean(bag.looks[gender]);
      paint('Đã khôi phục trang phục đã lưu.');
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
      paint(`Đã phối ngẫu nhiên 1 bộ ${cat.short}!`);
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

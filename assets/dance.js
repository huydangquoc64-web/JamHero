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

  // Option C Signature Dance Schools: index 0 = Auto All-Rounder, 1..9 = 9 Street/Stage Schools
  // Each school defines compatible family schools (`fam`) for 70% Main + 20% Family + 10% Cross-Accent mixing!
  const DANCE_SCHOOLS = [
    { id: 0, key: 'auto', short: '🌟 Đa năng', name: '🌟 Đa năng (Phối 9 bộ môn)', color: '#ffd166', fam: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
    { id: 1, key: 'breaking', short: '🔥 Breaking', name: '🔥 Breaking (B-Boy / Power)', color: '#ff5964', fam: [2, 9, 5] },
    { id: 2, key: 'hiphop', short: '🎤 Hip-Hop', name: '🎤 Hip-Hop Street Groove', color: '#ff9f1c', fam: [1, 3, 4, 6] },
    { id: 3, key: 'popping', short: '🤖 Popping', name: '🤖 Popping & Boogaloo', color: '#3bf4fb', fam: [4, 2, 7] },
    { id: 4, key: 'locking', short: '👉 Locking', name: '👉 Locking Funk', color: '#ffbe0b', fam: [3, 2, 8] },
    { id: 5, key: 'house', short: '👟 House', name: '👟 House Footwork & Lofting', color: '#72efdd', fam: [6, 2, 1] },
    { id: 6, key: 'shuffle', short: '⚡ Shuffle', name: '⚡ Shuffle & Cutting Shapes', color: '#80ff95', fam: [5, 2, 7] },
    { id: 7, key: 'kpop', short: '💖 K-Pop', name: '💖 K-Pop Idol Performance', color: '#ff70c8', fam: [8, 3, 6] },
    { id: 8, key: 'waacking', short: '✨ Waacking', name: '✨ Waacking & Vogue Star', color: '#c77dff', fam: [7, 4, 5] },
    { id: 9, key: 'acro', short: '🌪 Acrobatics', name: '🌪 Acrobatics & Trick', color: '#4ea8ff', fam: [1, 7, 5] },
  ];

  const FINISH_MOVES = [
    { id: 1, name: '💥 Finish 1 · Power Move (Windmill → Headspin → One-hand Freeze)', color: '#ff5964' },
    { id: 2, name: '🌪 Finish 2 · Acrobatics (Backflip → Slide → Superhero Landing)', color: '#4ea8ff' },
    { id: 3, name: '💖 Finish 3 · Idol Finale (Body Wave → Hair Flip → Signature Pose)', color: '#ff70c8' },
  ];

  // 54 Atomic 4-Beat Phrases across 9 Schools (each supports L/R mirror = 108 distinct 4-beat blocks -> 200+ 8-beat combos!)
  // Stances: 0 = STAND, 1 = LOW, 2 = FLOOR. Tiers: 1(Lv1-2), 2(Lv3-4), 3(Lv5 Footwork), 4(Lv6 Tech), 5(Lv7 Floor), 6(Lv8-9 Power/Master)
  const PHRASE_META = [
    // 1. BREAKING (ids 1..6)
    { id: 1, school: 1, tier: 1, minLv: 1, maxLv: 5, inS: 0, outS: 0, label: '🔥 Breaking · Toprock Cross Step' },
    { id: 2, school: 1, tier: 2, minLv: 3, maxLv: 6, inS: 0, outS: 1, label: '🔥 Breaking · Indian Step & Kick-Out' },
    { id: 3, school: 1, tier: 4, minLv: 6, maxLv: 8, inS: 2, outS: 2, label: '🔥 Breaking · Six-Step Floorwork' },
    { id: 4, school: 1, tier: 5, minLv: 6, maxLv: 9, inS: 2, outS: 2, label: '🔥 Breaking · CCs & Baby Freeze' },
    { id: 5, school: 1, tier: 6, minLv: 8, maxLv: 9, inS: 2, outS: 2, label: '🔥 Breaking · Windmill Power Sweep' },
    { id: 6, school: 1, tier: 6, minLv: 8, maxLv: 9, inS: 2, outS: 2, label: '🔥 Breaking · Flare / Airflare / Jackhammer' },
    // 2. HIP-HOP (ids 7..12)
    { id: 7, school: 2, tier: 1, minLv: 1, maxLv: 4, inS: 0, outS: 0, label: '🎤 Hip-Hop · Bounce & Neck Groove' },
    { id: 8, school: 2, tier: 1, minLv: 1, maxLv: 5, inS: 0, outS: 0, label: '🎤 Hip-Hop · Two-Step Party Rock' },
    { id: 9, school: 2, tier: 2, minLv: 3, maxLv: 6, inS: 0, outS: 0, label: '🎤 Hip-Hop · Brooklyn Rock Sway' },
    { id: 10, school: 2, tier: 3, minLv: 5, maxLv: 7, inS: 0, outS: 0, label: '🎤 Hip-Hop · Classic Running Man' },
    { id: 11, school: 2, tier: 4, minLv: 5, maxLv: 8, inS: 0, outS: 1, label: '🎤 Hip-Hop · Cabbage Patch Groove' },
    { id: 12, school: 2, tier: 6, minLv: 6, maxLv: 9, inS: 1, outS: 0, label: '🎤 Hip-Hop · Complex Cypher Footwork' },
    // 3. POPPING (ids 13..18)
    { id: 13, school: 3, tier: 1, minLv: 1, maxLv: 4, inS: 0, outS: 0, label: '🤖 Popping · Fresno Hit & Dime Stop' },
    { id: 14, school: 3, tier: 2, minLv: 2, maxLv: 6, inS: 0, outS: 0, label: '🤖 Popping · Liquid Arm & Body Wave' },
    { id: 15, school: 3, tier: 2, minLv: 3, maxLv: 6, inS: 0, outS: 0, label: '🤖 Popping · Chest & Neck Isolation' },
    { id: 16, school: 3, tier: 4, minLv: 6, maxLv: 9, inS: 0, outS: 0, label: '🤖 Popping · King-Tutting Geometric Box' },
    { id: 17, school: 3, tier: 4, minLv: 6, maxLv: 9, inS: 0, outS: 1, label: '🤖 Popping · Electric Boogaloo Roll' },
    { id: 18, school: 3, tier: 6, minLv: 7, maxLv: 9, inS: 0, outS: 0, label: '🤖 Popping · Robot & Strobe Animation' },
    // 4. LOCKING (ids 19..24)
    { id: 19, school: 4, tier: 1, minLv: 1, maxLv: 4, inS: 0, outS: 0, label: '👉 Locking · Uncle Sam Point & Lock' },
    { id: 20, school: 4, tier: 2, minLv: 2, maxLv: 6, inS: 0, outS: 0, label: '👉 Locking · Twirl & Wrist Roll' },
    { id: 21, school: 4, tier: 2, minLv: 3, maxLv: 6, inS: 0, outS: 0, label: '👉 Locking · Pacing & Muscle Man' },
    { id: 22, school: 4, tier: 3, minLv: 5, maxLv: 8, inS: 0, outS: 0, label: '👉 Locking · Scoobot Funk Hop' },
    { id: 23, school: 4, tier: 5, minLv: 7, maxLv: 9, inS: 0, outS: 2, label: '👉 Locking · Funky Knee Drop' },
    { id: 24, school: 4, tier: 6, minLv: 8, maxLv: 9, inS: 0, outS: 2, label: '👉 Locking · Flash Jump Split' },
    // 5. HOUSE (ids 25..30)
    { id: 25, school: 5, tier: 1, minLv: 1, maxLv: 4, inS: 0, outS: 0, label: '👟 House · Classic House Jacking' },
    { id: 26, school: 5, tier: 2, minLv: 3, maxLv: 6, inS: 0, outS: 0, label: '👟 House · Pas de Bourrée Loose Legs' },
    { id: 27, school: 5, tier: 3, minLv: 4, maxLv: 7, inS: 0, outS: 0, label: '👟 House · Heel-Toe House Shuffle' },
    { id: 28, school: 5, tier: 3, minLv: 5, maxLv: 8, inS: 0, outS: 0, label: '👟 House · Farmer Stomp Hop' },
    { id: 29, school: 5, tier: 4, minLv: 6, maxLv: 8, inS: 0, outS: 1, label: '👟 House · Side Skate Cross Glide' },
    { id: 30, school: 5, tier: 5, minLv: 7, maxLv: 9, inS: 1, outS: 2, label: '👟 House · Lofting Floor Sweep' },
    // 6. SHUFFLE (ids 31..36)
    { id: 31, school: 6, tier: 1, minLv: 1, maxLv: 4, inS: 0, outS: 0, label: '⚡ Shuffle · Basic T-Step' },
    { id: 32, school: 6, tier: 3, minLv: 3, maxLv: 7, inS: 0, outS: 0, label: '⚡ Shuffle · Melbourne Running Man' },
    { id: 33, school: 6, tier: 3, minLv: 4, maxLv: 7, inS: 0, outS: 0, label: '⚡ Shuffle · Polly Pocket Crisscross' },
    { id: 34, school: 6, tier: 4, minLv: 5, maxLv: 8, inS: 0, outS: 0, label: '⚡ Shuffle · Charleston Heel Twist' },
    { id: 35, school: 6, tier: 4, minLv: 6, maxLv: 9, inS: 0, outS: 0, label: '⚡ Shuffle · Slickback Air Glide' },
    { id: 36, school: 6, tier: 6, minLv: 7, maxLv: 9, inS: 0, outS: 0, label: '⚡ Shuffle · Cutting-Shapes 360° Spin' },
    // 7. K-POP (ids 37..42)
    { id: 37, school: 7, tier: 1, minLv: 1, maxLv: 4, inS: 0, outS: 0, label: '💖 K-Pop · Idol Step & Shoulder Pop' },
    { id: 38, school: 7, tier: 2, minLv: 2, maxLv: 5, inS: 0, outS: 0, label: '💖 K-Pop · Heart Cheek & Point' },
    { id: 39, school: 7, tier: 2, minLv: 3, maxLv: 6, inS: 0, outS: 0, label: '💖 K-Pop · S-Line Body Roll' },
    { id: 40, school: 7, tier: 4, minLv: 6, maxLv: 8, inS: 0, outS: 1, label: '💖 K-Pop · Hair Flip & Hip Whip' },
    { id: 41, school: 7, tier: 5, minLv: 7, maxLv: 9, inS: 1, outS: 2, label: '💖 K-Pop · Idol Floor Choreography' },
    { id: 42, school: 7, tier: 6, minLv: 8, maxLv: 9, inS: 0, outS: 0, label: '💖 K-Pop · Main-Dancer Dance Break' },
    // 8. WAACKING (ids 43..48)
    { id: 43, school: 8, tier: 1, minLv: 1, maxLv: 4, inS: 0, outS: 0, label: '✨ Waacking · Disco Groove & Pose' },
    { id: 44, school: 8, tier: 2, minLv: 2, maxLv: 5, inS: 0, outS: 0, label: '✨ Waacking · Overhead Arm Swing' },
    { id: 45, school: 8, tier: 2, minLv: 3, maxLv: 6, inS: 0, outS: 0, label: '✨ Waacking · Vogue Face Frame' },
    { id: 46, school: 8, tier: 4, minLv: 6, maxLv: 9, inS: 0, outS: 0, label: '✨ Waacking · Rapid Alternating Arm Rolls' },
    { id: 47, school: 8, tier: 4, minLv: 6, maxLv: 8, inS: 0, outS: 1, label: '✨ Waacking · Dramatic Dip & Line' },
    { id: 48, school: 8, tier: 6, minLv: 8, maxLv: 9, inS: 0, outS: 0, label: '✨ Waacking · Dramatic Spin & Freeze' },
    // 9. ACROBATICS (ids 49..54)
    { id: 49, school: 9, tier: 1, minLv: 1, maxLv: 4, inS: 0, outS: 0, label: '🌪 Acrobatics · Athletic Bounce & Turn' },
    { id: 50, school: 9, tier: 2, minLv: 3, maxLv: 6, inS: 0, outS: 0, label: '🌪 Acrobatics · Crescent Sweep Kick' },
    { id: 51, school: 9, tier: 5, minLv: 6, maxLv: 8, inS: 1, outS: 2, label: '🌪 Acrobatics · Dolphin Dive Floor Wave' },
    { id: 52, school: 9, tier: 5, minLv: 7, maxLv: 9, inS: 2, outS: 0, label: '🌪 Acrobatics · Smooth Shoulder Roll' },
    { id: 53, school: 9, tier: 6, minLv: 8, maxLv: 9, inS: 0, outS: 0, label: '🌪 Acrobatics · Butterfly Kick (B-Kick)' },
    { id: 54, school: 9, tier: 6, minLv: 8, maxLv: 9, inS: 0, outS: 0, label: '🌪 Acrobatics · No-Hand Aerial Cartwheel' },
  ];

  const DANCE_MOVES = [
    '🔀 Tự phối theo sở trường',
    ...PHRASE_META.map((p) => p.label),
    ...FINISH_MOVES.map((f) => f.name),
  ];

  const EXCLUSIVE_MOVES = [
    { moveId: 58, key: 'like-jennie', songId: 'library-like-jennie', bpm: 130, label: '👑 Độc quyền · like JENNIE' },
  ];

  function isExclusiveSong(s) {
    if (!s) return null;
    if (s.exclusive === 'like-jennie') return 'like-jennie';
    const tag = `${s.id || ''} ${s.songId || ''} ${s.title || ''} ${s.songTitle || ''}`;
    if (/like[\s._-]*jennie/i.test(tag)) return 'like-jennie';
    return null;
  }

  const validIdx = (v, len) => (Number.isInteger(v) && v >= 0 && v < len ? v : 0);

  // 10-int look: [gender, skin, iris, hairStyle, top, bottom, shoe, extra, hairColor, school]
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
      v?.[9] == null ? 1 : validIdx(v[9], DANCE_SCHOOLS.length),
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
    if (slot === 9) {
      const sc = DANCE_SCHOOLS[idx] || DANCE_SCHOOLS[0];
      return [sc.name, sc.color, 0];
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
    const femLook = clean(a?.looks?.[0] ? [0, ...a.looks[0].slice(1)] : activeLook[0] === 0 ? activeLook : [0, 1, 0, 0, 0, 0, 0, 0, 1, 1]);
    const maleLook = clean(a?.looks?.[1] ? [1, ...a.looks[1].slice(1)] : activeLook[0] === 1 ? activeLook : [1, 1, 0, 0, 0, 0, 0, 0, 0, 1]);
    if (activeLook[0] === 0) femLook.splice(0, 10, ...activeLook);
    else maleLook.splice(0, 10, ...activeLook);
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
    if (slot === 0 || slot === 9) return 0;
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
    const [male, skinIdx, irisIdx, hairStyle, topIdx, botIdx, shoeIdx, extraIdx, hairColIdx, schoolIdx] = v;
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
    const acroPivot = group(root, 0, 1.34, 0);                        // V5 multi-axis COM / contact pivot
    const hip = addBone(acroPivot, 0, 0, 0);                          // bone 0 (world rest y = 1.34)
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
    // 5. V5 ACROBATIC CHOREOGRAPHY ENGINE: 9 SCHOOLS (54x2 L/R = 108 PHRASES),
    //    STANCE TRANSITIONS, 3 ROTATING 4-BEAT FINISH MOVES & FLOOR CONTACT IK
    // Pose layout (44 floats):
    // [0..2]  acroPos(x,y,z) world COM/pelvis anchor (standing rest y = 1.382)
    // [3..5]  hipRot(x,y,z) local pelvis tilt/yaw/sway
    // [6..8]  chestRot(x,y,z) spine pitch/twist/side-bend
    // [9..11] headRot(x,y,z) neck nod/turn/tilt
    // [12..14] lArm(x,y,z), [15..16] lElb(x,z)
    // [17..19] rArm(x,y,z), [20..21] rElb(x,z)
    // [22..24] lFootIK(dx,lift,dz), [25..27] rFootIK(dx,lift,dz)
    // [28..29] lHand(x,z), [30..31] rHand(x,z)
    // [32..34] acroTilt(pitchX,yawY,rollZ) local body orientation before worldSpinY
    // [35] worldSpinY (multi-axis vertical spin without Gimbal Lock)
    // [36] fkBlend (0 = Standing Foot IK, 1 = Full Acro/Floor FK Joint Angles)
    // [37] contactLock (0 = Free Air / Standing, 1 = Lock lowest body point to y = 0)
    // [38..40] lLegFK(legX,legZ,kneeX), [41..43] rLegFK(legX,legZ,kneeX)
    // ==========================================================================
    const POSE_LEN = 44;
    const pA = new Float32Array(POSE_LEN), pB = new Float32Array(POSE_LEN), pTr = new Float32Array(POSE_LEN), pOut = new Float32Array(POSE_LEN);
    const blinkSeed = (male * 1.7 + hairStyle * 0.83 + topIdx * 0.41) % 3.7;
    let springLagY = 0, springFlare = 0, lastComY = 1.382, lastTotalYaw = 0;

    function resetPose(out) {
      out.fill(0);
      out[1] = 1.382;
    }

    function blendPose(dst, a, b, alpha) {
      const t = smooth(alpha);
      for (let i = 0; i < POSE_LEN; i++) {
        if (i === 4 || i === 33 || i === 35) {
          const d = Math.atan2(sin(b[i] - a[i]), cos(b[i] - a[i]));
          dst[i] = a[i] + d * t;
        } else {
          dst[i] = lerp(a[i], b[i], t);
        }
      }
    }

    // Exact sagittal-plane (X = 0) symmetry mirror: doubles 54 phrases into 108 L/R blocks!
    function applyMirror(p) {
      p[0] = -p[0];
      p[4] = -p[4]; p[5] = -p[5];
      p[7] = -p[7]; p[8] = -p[8];
      p[10] = -p[10]; p[11] = -p[11];
      const lax = p[12], lay = p[13], laz = p[14], lex = p[15], lez = p[16];
      p[12] = p[17]; p[13] = -p[18]; p[14] = -p[19]; p[15] = p[20]; p[16] = -p[21];
      p[17] = lax;   p[18] = -lay;   p[19] = -laz;   p[20] = lex;   p[21] = -lez;
      const ldx = p[22], llf = p[23], ldz = p[24];
      p[22] = -p[25]; p[23] = p[26]; p[24] = p[27];
      p[25] = -ldx;   p[26] = llf;   p[27] = ldz;
      const lhx = p[28], lhz = p[29];
      p[28] = p[30]; p[29] = -p[31];
      p[30] = lhx;   p[31] = -lhz;
      p[33] = -p[33]; p[34] = -p[34]; p[35] = -p[35];
      const llx = p[38], llz = p[39], lkx = p[40];
      p[38] = p[41]; p[39] = -p[42]; p[40] = p[43];
      p[41] = llx;   p[42] = -llz;   p[43] = lkx;
    }

    // Dedicated Stance-Transition Bridges (STAND 0 <-> LOW 1 <-> FLOOR 2) so floorwork NEVER pops upright!
    function writeTransition(out, fromS, toS, u, mir = 1) {
      resetPose(out);
      const t = smooth(u);
      if (fromS >= 2 && toS === 0) {
        // Athletic Corkscrew Hand-Push Get-Up (FLOOR -> STAND)
        out[0] = 0.08 * sin(t * pi);
        out[1] = lerp(0.56, 1.382, t) + 0.08 * sin(t * pi);
        out[6] = lerp(0.62, 0.05, t);
        out[9] = lerp(-0.28, -0.03, t);
        out[12] = lerp(-0.45, -0.25, t); out[14] = lerp(-0.55, -0.45, t); out[15] = lerp(-0.35, -0.95, t);
        out[17] = lerp(-0.95, -0.25, t); out[19] = lerp(0.75, 0.45, t);   out[20] = lerp(-0.65, -0.95, t);
        out[28] = lerp(-1.1, 0, t);
        out[32] = lerp(0.45, 0, t);
        out[35] = t * pi * 2 * 0.5 * (t < 0.8 ? 1 : 1); // smooth 180->0 twist unwind
        out[35] = sin(t * pi) * 0.65;
        out[36] = 1 - t;
        out[37] = 1 - t;
        out[38] = lerp(-1.25, -0.15, t); out[39] = -0.22; out[40] = lerp(1.65, 0.2, t);
        out[41] = lerp(-0.75, -0.15, t); out[42] = 0.24;  out[43] = lerp(1.35, 0.2, t);
      } else if (fromS === 0 && toS >= 2) {
        // Controlled B-Boy Drop & Hand-Plant (STAND -> FLOOR)
        out[0] = -0.06 * t;
        out[1] = lerp(1.382, 0.58, t);
        out[6] = lerp(0.06, 0.58, t);
        out[9] = lerp(-0.04, -0.26, t);
        out[12] = lerp(-0.3, -0.42, t); out[14] = lerp(-0.45, -0.48, t); out[15] = lerp(-0.9, -0.22, t);
        out[17] = lerp(-0.3, -0.65, t); out[19] = lerp(0.45, 0.58, t);   out[20] = lerp(-0.9, -0.35, t);
        out[28] = -1.15 * t; out[30] = -0.95 * t;
        out[32] = 0.42 * t;
        out[36] = t;
        out[37] = t;
        out[38] = lerp(-0.2, -1.22, t); out[39] = -0.25 * t; out[40] = lerp(0.25, 1.62, t);
        out[41] = lerp(-0.2, -0.85, t); out[42] = 0.28 * t;  out[43] = lerp(0.25, 1.38, t);
      } else {
        // Smooth Mid-Level Rise / Dip (LOW <-> STAND or LOW <-> FLOOR)
        const y0 = fromS === 2 ? 0.58 : fromS === 1 ? 1.08 : 1.382;
        const y1 = toS === 2 ? 0.58 : toS === 1 ? 1.08 : 1.382;
        out[1] = lerp(y0, y1, t);
        out[6] = lerp(fromS ? 0.36 : 0.05, toS ? 0.36 : 0.05, t);
        out[12] = -0.35; out[14] = -0.58; out[15] = -0.95;
        out[17] = -0.35; out[19] = 0.58;  out[20] = -0.95;
        out[36] = lerp(fromS === 2 ? 1 : 0, toS === 2 ? 1 : 0, t);
        out[37] = out[36];
        out[38] = -1.05; out[39] = -0.22; out[40] = 1.45;
        out[41] = -0.95; out[42] = 0.22;  out[43] = 1.35;
      }
      if (mir < 0) applyMirror(out);
    }

    // ==========================================================================
    // 3 SIGNATURE 4-BEAT FINISH MOVES (el in [0..4] = 4 Beats / 1 Turn Rest Showcase!)
    // Beat 1 [0..1]: Prep / Entry | Beat 2 [1..2]: Main Trick | Beat 3 [2..3]: Spin/Slide/Flip
    // Beat 4 [3..4]: Stage Flash + Signature Freeze Hold!
    // High-BPM safeguard (bpm >= 145): reduces spin revolutions & simplifies mid-frames so physics stay natural!
    // ==========================================================================
    function writeFinish3(out, variant, el, bpm = 124, mir = 1) {
      resetPose(out);
      const fastBpm = bpm >= 145;
      const bClamped = clamp(el, 0, 4);

      if (variant === 1) {
        // ---- FINISH 1: POWER MOVE (Drop -> Windmill -> Headspin -> One-Hand Freeze) ----
        out[36] = 1; // Full acrobatic FK
        out[37] = 1; // Continuous floor contact lock
        if (bClamped < 1) {
          // Beat 1: Hạ trọng tâm, chống tay xoắn đà (Power Drop & Hand-Plant)
          const u = smooth(bClamped);
          out[0] = -0.08 * u;
          out[1] = lerp(1.36, 0.54, u);
          out[6] = lerp(0.18, 0.42, u); out[7] = -0.45 * u;
          out[9] = -0.22 * u;
          out[12] = lerp(-0.35, -0.52, u); out[14] = lerp(-0.55, -0.32, u); out[15] = lerp(-0.85, -0.18, u);
          out[17] = lerp(-0.45, -0.82, u); out[19] = lerp(0.55, 0.78, u);   out[20] = lerp(-0.95, -0.55, u);
          out[28] = -1.25 * u; out[30] = -1.05 * u;
          out[32] = lerp(0, 0.92, u); out[34] = -0.35 * u;
          out[35] = u * 0.65;
          out[38] = lerp(-0.35, -1.05, u); out[39] = lerp(-0.15, -0.52, u); out[40] = lerp(0.45, 0.65, u);
          out[41] = lerp(-0.25, -0.75, u); out[42] = lerp(0.15, 0.52, u);   out[43] = lerp(0.45, 0.35, u);
        } else if (bClamped < 2) {
          // Beat 2: Windmill (lưng trên lăn sát sàn, hai chân chữ V quét tròn trên không)
          const u = bClamped - 1;
          const rev = fastBpm ? 1 : 1.5;
          out[1] = 0.44;
          out[6] = -0.15;
          out[9] = 0.22;
          out[12] = -0.55; out[14] = -0.85; out[15] = -1.15;
          out[17] = -0.55; out[19] = 0.85;  out[20] = -1.15;
          out[32] = -1.28; // reclined onto upper back / shoulders, legs sweeping high!
          out[34] = 0.28 * cos(u * pi * 2);
          out[35] = 0.65 + u * pi * 2 * rev;
          out[38] = -0.78; out[39] = -0.62; out[40] = 0.12;
          out[41] = -0.52; out[42] = 0.62;  out[43] = 0.12;
        } else if (bClamped < 3) {
          // Beat 3: Headspin (đỉnh đầu trụ mặt sàn y=0, thân thẳng đứng dốc ngược xoay tít!)
          const u = bClamped - 2;
          const entry = smooth(u / 0.22);
          const spins = fastBpm ? 1 : 2;
          out[1] = lerp(0.55, 1.12, entry);
          out[6] = 0; out[9] = 0;
          // Hands clasp knees / balance diamond while spinning inverted
          out[12] = -0.65; out[14] = -1.12; out[15] = -1.22;
          out[17] = -0.65; out[19] = 1.12;  out[20] = -1.22;
          out[32] = lerp(-1.35, -pi, entry); // -pi = 180 deg inverted! Head crown locked to floor y=0!
          out[34] = 0;
          out[35] = 0.65 + (fastBpm ? 1 : 1.5) * pi * 2 + u * pi * 2 * spins;
          // Stylish B-Boy diamond / V-straddle legs in the air
          out[38] = -0.22; out[39] = -0.56; out[40] = fastBpm ? 0.25 : 0.85;
          out[41] = 0.18;  out[42] = 0.56;  out[43] = fastBpm ? 0.25 : 0.85;
        } else {
          // Beat 4: One-Hand Freeze (chống 1 tay trụ thẳng đứng nâng cao đầu & thân trên không, hai chân cắt kéo chữ V bất động!)
          const u = smooth((bClamped - 3) / 0.24);
          const breath = sin((bClamped - 3) * pi) * 0.015;
          out[0] = 0.04;
          out[1] = lerp(1.08, 1.04 + breath, u);
          out[6] = -0.1; out[7] = 0.22; out[8] = -0.14;
          out[9] = 0.36; out[10] = -0.22; // look confidently toward camera!
          // Left arm reaches straight down vertically (head & shoulders float ~0.35m ABOVE floor!); Right arm flared out in style!
          out[12] = -0.04; out[14] = -3.02; out[15] = -0.04; out[28] = 1.42;
          out[17] = -0.35; out[19] = 1.48;  out[20] = -0.65;
          out[32] = lerp(-pi, -2.74, u);
          out[34] = lerp(0, 0.28, u);
          out[35] = 0.18;
          // Stylish high scissor air-freeze legs!
          out[38] = -0.68; out[39] = -0.46; out[40] = 0.18;
          out[41] = 0.38;  out[42] = 0.58;  out[43] = 0.92;
        }
      } else if (variant === 2) {
        // ---- FINISH 2: ACROBATICS (Crouch Prep -> High Backflip -> Touchdown Slide -> Superhero Landing) ----
        if (bClamped < 1) {
          // Beat 1: Lấy đà, khuỵu gối sâu vung hai tay ra sau chuẩn bị bật nhảy
          const u = smooth(bClamped);
          out[1] = lerp(1.382, 1.04, sin(u * pi * 0.85));
          out[6] = 0.46 * u;
          out[9] = -0.24 * u;
          out[12] = 0.78 * u; out[14] = -0.35; out[15] = -0.45;
          out[17] = 0.78 * u; out[19] = 0.35;  out[20] = -0.45;
          out[22] = -0.06; out[25] = 0.06;
        } else if (bClamped < 2) {
          // Beat 2: Backflip (bật cao lên không trung, lộn ngược 360° gọn gàng!)
          const u = bClamped - 1;
          const arc = sin(u * pi);
          const tuck = sin(u * pi);
          out[1] = 1.24 + (fastBpm ? 0.68 : 0.86) * arc;
          out[2] = -0.08 * arc;
          out[6] = 0.36 * tuck;
          out[9] = -0.18 * tuck;
          out[12] = -1.45 * tuck - 0.35; out[14] = -0.38; out[15] = -1.38 * tuck;
          out[17] = -1.45 * tuck - 0.35; out[19] = 0.38;  out[20] = -1.38 * tuck;
          // Backward somersault: positive pitch rotates head up -> back -> down -> upright (+2*pi)!
          out[32] = smooth(u) * pi * 2;
          out[36] = 1;
          out[37] = u > 0.9 ? (u - 0.9) * 10 : 0;
          out[38] = -0.3 - 1.35 * tuck; out[39] = -0.14; out[40] = 0.25 + 1.65 * tuck;
          out[41] = -0.3 - 1.35 * tuck; out[42] = 0.14;  out[43] = 0.25 + 1.65 * tuck;
        } else if (bClamped < 3) {
          // Beat 3: Tiếp đất đàn hồi & trượt chân sang ngang giảm chấn (Touchdown Power Slide)
          const u = smooth(bClamped - 2);
          out[0] = 0.26 * sin(u * pi * 0.85);
          out[1] = lerp(1.18, 0.72, u);
          out[4] = -0.22 * u;
          out[6] = lerp(0.22, 0.52, u); out[7] = 0.24 * u;
          out[9] = -0.26 * u;
          out[12] = -0.45; out[14] = -1.25; out[15] = -0.45;
          out[17] = -0.65; out[19] = 0.22;  out[20] = -0.35;
          out[36] = 1; out[37] = 1;
          out[38] = lerp(-0.55, -1.28, u); out[39] = -0.24; out[40] = lerp(0.95, 1.56, u);
          out[41] = lerp(-0.25, 0.28, u);  out[42] = lerp(0.35, 0.65, u); out[43] = lerp(0.45, 0.35, u);
        } else {
          // Beat 4: Superhero Landing (1 gối chạm sàn, 1 nắm đấm chống thẳng xuống đất, tay kia vung sau, mắt ngước nhìn camera!)
          const u = smooth((bClamped - 3) / 0.22);
          out[0] = lerp(0.18, 0.04, u);
          out[1] = 0.54;
          out[4] = -0.18;
          out[6] = 0.68; out[7] = 0.18; out[8] = -0.06;
          out[9] = -0.56; out[10] = -0.04; // Fierce upward gaze into camera!
          // Right fist planted vertically straight down onto stage floor; Left arm swept dramatically back!
          out[17] = -0.68; out[19] = 0.04;  out[20] = -0.04;
          out[12] = 0.58;  out[14] = -0.88; out[15] = -0.22;
          out[36] = 1; out[37] = 1;
          // Left leg forward bent 90 deg (foot flat); Right knee planted cleanly on floor behind!
          out[38] = -1.42; out[39] = -0.22; out[40] = 1.62;
          out[41] = 0.34;  out[42] = 0.16;  out[43] = 1.86;
        }
      } else {
        // ---- FINISH 3: IDOL FINALE (Cross-Step Spin -> Body Wave Spin -> Hair Flip Dip -> Signature Pose) ----
        if (bClamped < 1) {
          // Beat 1: Bước chéo sải rộng, xoay người mở màn rực rỡ
          const u = bClamped;
          const s = smooth(u);
          out[0] = 0.18 * sin(u * pi);
          out[1] = 1.382 - 0.05 * sin(u * pi * 2);
          out[4] = s * pi * 2;
          out[6] = 0.06; out[8] = -0.12 * sin(u * pi);
          out[12] = -0.42; out[14] = -1.95; out[15] = -0.65;
          out[17] = -0.55; out[19] = 0.85;  out[20] = -1.25;
          out[22] = 0.12 * sin(u * pi); out[23] = 0.12 * sin(u * pi); out[24] = 0.12;
        } else if (bClamped < 2) {
          // Beat 2: Body Wave S-Line kết hợp xoay mềm mại
          const u = bClamped - 1;
          const wv = sin(u * pi * 2);
          out[0] = 0.12 * wv;
          out[1] = 1.35 - 0.07 * (1 - cos(u * pi * 2)) * 0.5;
          out[3] = -0.18 * cos(u * pi * 2);
          out[4] = (fastBpm ? 0.5 : 1) * smooth(u) * pi * 2;
          out[6] = 0.24 * sin(u * pi * 2); out[7] = 0.22 * wv; out[8] = -0.16 * wv;
          out[9] = -0.14 * sin(u * pi * 2);
          out[12] = -0.55; out[14] = -1.65 - 0.35 * sin(u * pi); out[15] = -0.95;
          out[17] = -0.55; out[19] = 1.65 + 0.35 * sin(u * pi);  out[20] = -0.95;
          out[26] = 0.1 * sin(u * pi);
        } else if (bClamped < 3) {
          // Beat 3: Hair Flip hất tóc vòng cung mạnh + hạ thấp người quyến rũ
          const u = bClamped - 2;
          const dip = sin(Math.min(1, u * 1.25) * pi * 0.82);
          const whip = smooth(clamp((u - 0.18) / 0.55, 0, 1));
          out[0] = -0.1 * dip;
          out[1] = 1.382 - 0.28 * dip;
          out[4] = 0.28 * dip; out[5] = 0.16 * dip;
          out[6] = 0.32 * (1 - whip * 0.6); out[7] = -0.28 * whip; out[8] = -0.18 * dip;
          // Dramatic head-whip arc from down-right to up-left!
          out[9] = lerp(0.34, -0.24, whip);
          out[10] = lerp(-0.38, 0.32, whip);
          out[11] = lerp(0.22, -0.18, whip);
          // Right hand sweeps behind crown for iconic K-Pop hair flip!
          out[17] = -2.15; out[19] = 0.92; out[20] = -1.55;
          out[12] = -0.32; out[14] = -0.78; out[15] = -0.85;
          out[22] = -0.12 * dip; out[24] = 0.18 * dip;
          out[25] = 0.14 * dip;  out[27] = -0.14 * dip;
        } else {
          // Beat 4: Signature Idol Ending Fairy Pose (khung tay ngôi sao/cheek-crown + nghiêng hông S-line giữ dáng!)
          const u = smooth((bClamped - 3) / 0.22);
          const shimmer = sin((bClamped - 3) * pi * 2) * 0.012;
          out[0] = lerp(-0.08, 0.09, u);
          out[1] = 1.355 + shimmer;
          out[4] = -0.22; out[5] = 0.19;
          out[6] = -0.06; out[7] = 0.24; out[8] = -0.18;
          out[9] = -0.05; out[10] = -0.14; out[11] = 0.15;
          // Right hand frames cheek V-sign / crown; Left arm sweeps high diagonal star reach!
          out[17] = -1.68; out[18] = -0.35; out[19] = 0.72; out[20] = -1.85; out[30] = -0.35;
          out[12] = -0.28; out[14] = -2.42; out[15] = -0.28; out[28] = 0.25;
          // Stylish crossed pop-toe idol stance
          out[22] = 0.06; out[23] = 0.07; out[24] = 0.15;
          out[25] = 0.04; out[26] = 0;    out[27] = -0.06;
        }
      }

      if (mir < 0) applyMirror(out);
    }

    // ==========================================================================
    // 54 ATOMIC 4-BEAT PHRASES ACROSS ALL 9 DANCE SCHOOLS (localB in [0..4))
    // Combined with applyMirror (±1) = 108 4-Beat Blocks -> 200+ Chained 8-Beat Combos!
    // ==========================================================================
    function writePhrase54(out, id, localB, bpm = 124, flair = 0) {
      resetPose(out);
      const b = mod(localB, 4);
      const ph = b * pi;
      const s1 = snapWave(ph), c1 = cos(ph), s2 = sin(ph * 2), c2 = cos(ph * 2);
      const s05 = sin(ph * 0.5);
      const pop = Math.pow((1 - c2) * 0.5, 0.8);
      const bounce = Math.abs(sin(ph));
      const fl = 1 + flair * 0.14; // Perfect x1-2+ adds crisp extra amplitude & wrist articulation!
      out[1] = 1.382 - 0.05 * pop;

      switch (id) {
        // ==================== 1. BREAKING (1..6) ====================
        case 1: { // Toprock Cross Step
          const step = sin(ph);
          out[0] = 0.16 * s1; out[1] = 1.365 - 0.065 * pop;
          out[4] = -0.28 * s1; out[6] = 0.08 + 0.06 * pop; out[7] = 0.26 * s1;
          out[9] = -0.05; out[10] = -0.15 * s1;
          // Open chest -> cross wrists rhythmically!
          const open = c1;
          out[12] = -0.65 - 0.25 * pop; out[14] = -1.15 - 0.55 * Math.max(0, open); out[15] = -0.85 + 0.45 * Math.max(0, open);
          out[17] = -0.65 - 0.25 * pop; out[19] = 1.15 + 0.55 * Math.max(0, open);  out[20] = -0.85 + 0.45 * Math.max(0, open);
          out[22] = step > 0 ? 0.16 * step : -0.05; out[23] = Math.max(0, step) * 0.15; out[24] = Math.max(0, step) * 0.22;
          out[25] = step < 0 ? 0.16 * step : 0.05;  out[26] = Math.max(0, -step) * 0.15; out[27] = Math.max(0, -step) * 0.22;
          break;
        }
        case 2: { // Indian Step & Kick-Out -> LOW
          const kickU = b >= 2 ? (b - 2) / 2 : 0;
          out[0] = 0.14 * s1; out[1] = lerp(1.34 - 0.07 * pop, 1.08, smooth(kickU));
          out[4] = -0.35 * s1; out[6] = 0.16 + 0.22 * smooth(kickU); out[7] = 0.34 * s1;
          out[12] = -0.55; out[14] = -1.45 - 0.3 * bounce; out[15] = -0.75;
          out[17] = -0.75; out[19] = 0.95 + 0.4 * bounce;  out[20] = -1.15;
          out[22] = -0.12 * bounce; out[23] = 0.18 * Math.max(0, s1); out[24] = 0.26 * Math.max(0, s1);
          out[25] = 0.18 * Math.max(0, -s1); out[26] = 0.2 * Math.max(0, -s1); out[27] = 0.28 * Math.max(0, -s1);
          break;
        }
        case 3: { // Six-Step Floorwork (FLOOR)
          const ang = (b / 4) * pi * 2;
          out[0] = 0.1 * cos(ang); out[1] = 0.56 + 0.04 * bounce; out[2] = 0.06 * sin(ang);
          out[6] = 0.48; out[7] = 0.28 * sin(ang);
          out[9] = -0.32; out[10] = -0.2 * sin(ang);
          // Alternating palm plants on floor
          out[12] = -0.35; out[14] = -0.42 - 0.35 * Math.max(0, sin(ang)); out[15] = -0.18; out[28] = -1.2;
          out[17] = -0.35; out[19] = 0.42 + 0.35 * Math.max(0, -sin(ang)); out[20] = -0.18; out[30] = -1.2;
          out[32] = 0.38; out[34] = 0.18 * sin(ang);
          out[36] = 1; out[37] = 1;
          // Circular 6-step leg hook & sweep around hands
          out[38] = -1.15 + 0.45 * sin(ang); out[39] = -0.35 + 0.25 * cos(ang); out[40] = 1.35 - 0.55 * Math.max(0, cos(ang));
          out[41] = -1.15 - 0.45 * sin(ang); out[42] = 0.35 + 0.25 * cos(ang);  out[43] = 1.35 - 0.55 * Math.max(0, -cos(ang));
          break;
        }
        case 4: { // CCs & Baby Freeze (FLOOR)
          if (b < 2.4) {
            const cc = sin((b / 2.4) * pi * 2);
            out[0] = 0.18 * cc; out[1] = 0.54;
            out[6] = 0.42; out[7] = -0.48 * cc; out[8] = 0.28 * cc;
            out[9] = -0.28;
            out[12] = -0.38; out[14] = cc < 0 ? -0.32 : -1.45; out[15] = cc < 0 ? -0.15 : -0.85; out[28] = -1.15;
            out[17] = -0.38; out[19] = cc > 0 ? 0.32 : 1.45;   out[20] = cc > 0 ? -0.15 : -0.85; out[30] = -1.15;
            out[32] = 0.35; out[34] = -0.32 * cc;
            out[36] = 1; out[37] = 1;
            out[38] = -1.05; out[39] = -0.35 + 0.25 * cc; out[40] = cc > 0 ? 0.35 : 1.55;
            out[41] = -1.05; out[42] = 0.35 + 0.25 * cc;  out[43] = cc < 0 ? 0.35 : 1.55;
          } else {
            // Beats 2.4..4: Crisp Side Baby Freeze!
            const u = smooth((b - 2.4) / 0.35);
            out[1] = lerp(0.54, 0.46, u);
            out[6] = 0.15; out[7] = 0.35; out[9] = 0.25; out[10] = -0.35;
            out[12] = -0.45; out[14] = -0.55; out[15] = -1.15; out[28] = -1.15;
            out[17] = -0.55; out[19] = 0.48;  out[20] = -0.85; out[30] = -1.15;
            out[32] = -0.55; out[34] = 1.28 * u;
            out[36] = 1; out[37] = 1;
            out[38] = -0.95; out[39] = -0.45; out[40] = 1.25;
            out[41] = -0.35; out[42] = 0.55;  out[43] = 0.45;
          }
          break;
        }
        case 5: { // Windmill Power Sweep (FLOOR)
          const rev = bpm >= 145 ? 1 : 2;
          out[1] = 0.44;
          out[6] = -0.14; out[9] = 0.2;
          out[12] = -0.55; out[14] = -0.88; out[15] = -1.12;
          out[17] = -0.55; out[19] = 0.88;  out[20] = -1.12;
          out[32] = -1.28; out[34] = 0.26 * cos((b / 4) * pi * 2 * rev);
          out[35] = (b / 4) * pi * 2 * rev;
          out[36] = 1; out[37] = 1;
          out[38] = -0.78; out[39] = -0.64; out[40] = 0.1;
          out[41] = -0.5;  out[42] = 0.64;  out[43] = 0.1;
          break;
        }
        case 6: { // Flare / Airflare / Jackhammer (FLOOR Power!)
          const rev = bpm >= 145 ? 1 : 2;
          const ang = (b / 4) * pi * 2 * rev;
          const hop = b >= 3 ? Math.abs(sin((b - 3) * pi * 2)) * 0.08 : 0; // Beat 4 Jackhammer hops!
          out[1] = 0.64 + hop;
          out[6] = 0.22; out[9] = -0.18;
          // Supporting straight arms under torso
          out[12] = -0.28; out[14] = -0.22 - 0.25 * Math.max(0, sin(ang)); out[15] = -0.08; out[28] = -1.35;
          out[17] = -0.28; out[19] = 0.22 + 0.25 * Math.max(0, -sin(ang)); out[20] = -0.08; out[30] = -1.35;
          out[32] = 0.45 * cos(ang) - 0.35; out[34] = 0.52 * sin(ang);
          out[35] = ang;
          out[36] = 1; out[37] = hop > 0.03 ? 0 : 1;
          // Wide high V-straddle legs sweeping around torso!
          out[38] = -1.18; out[39] = -0.68; out[40] = 0.08;
          out[41] = -1.05; out[42] = 0.68;  out[43] = 0.08;
          break;
        }

        // ==================== 2. HIP-HOP (7..12) ====================
        case 7: { // Bounce & Neck Groove
          out[0] = 0.09 * s05; out[1] = 1.375 - 0.085 * pop * fl;
          out[4] = -0.16 * s05; out[6] = 0.12 + 0.1 * pop; out[7] = 0.16 * s1;
          out[9] = 0.14 * pop - 0.04; out[10] = -0.12 * s1;
          out[12] = -0.45 - 0.22 * pop; out[14] = -0.52; out[15] = -1.15 - 0.2 * pop;
          out[17] = -0.35 + 0.2 * s1;   out[19] = 0.62;  out[20] = -0.95;
          out[22] = -0.05; out[25] = 0.05;
          break;
        }
        case 8: { // Two-Step Party Rock
          out[0] = 0.2 * s05; out[1] = 1.38 - 0.068 * pop;
          out[4] = -0.2 * s05; out[5] = 0.1 * s05;
          out[6] = 0.06 + 0.06 * pop; out[7] = 0.22 * s05; out[8] = -0.12 * s05;
          out[12] = -0.4 - 0.35 * bounce * fl; out[14] = -0.65 - 0.45 * Math.max(0, -s05); out[15] = -1.05;
          out[17] = -0.4 - 0.35 * bounce * fl; out[19] = 0.65 + 0.45 * Math.max(0, s05);   out[20] = -1.05;
          out[22] = Math.min(0, s05) * 0.12; out[23] = Math.max(0, s1) * 0.1;
          out[25] = Math.max(0, s05) * 0.12; out[26] = Math.max(0, -s1) * 0.1;
          break;
        }
        case 9: { // Brooklyn Rock Sway
          const rock = snapWave(ph * 0.5);
          out[0] = 0.18 * rock; out[1] = 1.35 - 0.075 * bounce; out[2] = -0.06 * Math.abs(rock);
          out[3] = -0.08 * bounce; out[4] = -0.34 * rock;
          out[6] = -0.12 * Math.abs(rock) + 0.08 * pop; out[7] = 0.38 * rock; out[8] = -0.16 * rock;
          out[9] = 0.06; out[10] = -0.22 * rock;
          out[12] = -0.68; out[14] = -1.15 - 0.35 * rock; out[15] = -1.25;
          out[17] = -0.68; out[19] = 1.15 - 0.35 * rock;  out[20] = -1.25;
          out[22] = -0.08; out[23] = Math.max(0, rock) * 0.14; out[24] = 0.16 * rock;
          out[25] = 0.08;  out[26] = Math.max(0, -rock) * 0.14; out[27] = -0.16 * rock;
          break;
        }
        case 10: { // Classic Hip-Hop Running Man
          const rm = sin(ph);
          out[1] = 1.355 + 0.045 * Math.abs(c1) - 0.06 * pop;
          out[6] = 0.1 + 0.05 * pop; out[7] = 0.2 * rm;
          out[12] = -0.55 - 0.55 * rm * fl; out[14] = -0.42; out[15] = -1.35;
          out[17] = -0.55 + 0.55 * rm * fl; out[19] = 0.42;  out[20] = -1.35;
          out[22] = -0.03; out[23] = Math.max(0, rm) * 0.26; out[24] = 0.24 * rm;
          out[25] = 0.03;  out[26] = Math.max(0, -rm) * 0.26; out[27] = -0.24 * rm;
          break;
        }
        case 11: { // Cabbage Patch Groove -> LOW
          const ch = ph * 2;
          const dip = b >= 2.5 ? smooth((b - 2.5) / 1.5) : 0;
          out[0] = 0.12 * s05; out[1] = 1.35 - 0.07 * pop - 0.2 * dip;
          out[4] = 0.24 * s05; out[6] = 0.14 + 0.18 * dip; out[7] = -0.2 * s05;
          // Horizontal parallel forearm stir circles in front of waist/chest!
          out[12] = -0.82 + 0.22 * sin(ch); out[13] = 0.35 * cos(ch); out[14] = -0.58 + 0.22 * cos(ch); out[15] = -1.45;
          out[17] = -0.82 + 0.22 * sin(ch); out[18] = 0.35 * cos(ch); out[19] = 0.58 + 0.22 * cos(ch);  out[20] = -1.45;
          out[23] = 0.1 * Math.max(0, s1); out[26] = 0.1 * Math.max(0, -s1);
          break;
        }
        case 12: { // Complex Cypher Footwork (LOW -> STAND)
          const rise = smooth(b / 2.2);
          const fast = sin(ph * 2);
          out[0] = 0.15 * s1; out[1] = lerp(1.12, 1.37, rise) - 0.06 * pop;
          out[4] = (b >= 3 ? smooth(b - 3) * pi * 2 : -0.3 * s1);
          out[6] = lerp(0.28, 0.08, rise); out[7] = 0.3 * s1;
          out[12] = -0.5 + 0.35 * fast; out[14] = -0.95 - 0.3 * bounce; out[15] = -1.1;
          out[17] = -0.5 - 0.35 * fast; out[19] = 0.95 + 0.3 * bounce;  out[20] = -1.1;
          out[22] = 0.16 * fast; out[23] = 0.16 * Math.max(0, fast); out[24] = 0.18 * s1;
          out[25] = 0.16 * fast; out[26] = 0.16 * Math.max(0, -fast); out[27] = -0.18 * s1;
          break;
        }

        // ==================== 3. POPPING (13..18) ====================
        case 13: { // Fresno Hit & Dime Stop
          // Quantize into sharp Fresno hits with sudden muscular contraction!
          const stepSide = b < 1 ? -1 : b < 2 ? 1 : b < 3 ? -1 : 1;
          const hitPulse = Math.exp(-mod(b, 1) * 7) * 0.14 * fl;
          out[0] = 0.13 * stepSide; out[1] = 1.375 - hitPulse * 0.35;
          out[4] = -0.25 * stepSide; out[6] = -hitPulse; out[7] = 0.25 * stepSide;
          out[12] = stepSide < 0 ? -0.65 - hitPulse : -0.15; out[14] = -0.45 - 0.3 * hitPulse; out[15] = stepSide < 0 ? -1.35 : -0.35;
          out[17] = stepSide > 0 ? -0.65 - hitPulse : -0.15; out[19] = 0.45 + 0.3 * hitPulse;  out[20] = stepSide > 0 ? -1.35 : -0.35;
          out[28] = 0.45 * hitPulse; out[30] = 0.45 * hitPulse;
          break;
        }
        case 14: { // Liquid Arm & Body Wave
          const w = ph;
          out[0] = 0.08 * sin(w - 0.8); out[1] = 1.37 - 0.04 * pop;
          out[5] = 0.12 * sin(w - 1.0); out[6] = 0.16 * sin(w - 0.4); out[8] = -0.14 * sin(w - 0.5);
          // Continuous traveling wave from Left Hand -> Left Arm -> Chest -> Right Arm -> Right Hand!
          out[12] = -0.22 + 0.32 * sin(w + 0.9); out[14] = -1.55; out[15] = -0.35 + 0.35 * sin(w + 0.4); out[28] = 0.65 * sin(w + 1.4);
          out[17] = -0.22 + 0.32 * sin(w - 0.9); out[19] = 1.55;  out[20] = -0.35 + 0.35 * sin(w - 0.4); out[30] = 0.65 * sin(w - 1.4);
          break;
        }
        case 15: { // Chest & Neck Isolation
          const iso = Math.sign(s1) * smooth(Math.abs(s1));
          out[0] = 0; out[1] = 1.38;
          out[7] = 0.08 * iso; out[8] = -0.26 * iso * fl;
          out[9] = -0.04; out[10] = -0.12 * iso; out[11] = 0.32 * iso * fl;
          out[12] = -0.55; out[14] = -0.95; out[15] = -1.55; out[28] = 0.4;
          out[17] = -0.55; out[19] = 0.95;  out[20] = -1.55; out[30] = 0.4;
          break;
        }
        case 16: { // King-Tutting Geometric 90-Degree Box
          const slot = Math.floor(b * 2) % 4;
          const u = smooth(mod(b * 2, 1) * 2.4);
          const tutL = [[-1.55, -1.55, -1.57, 1.2], [-1.55, -0.35, -1.57, -1.2], [-0.45, -1.57, -1.57, 1.2], [-2.15, -1.1, -1.57, 0]];
          const tutR = [[-1.55, 0.35, -1.57, -1.2], [-1.55, 1.55, -1.57, 1.2], [-2.15, 1.1, -1.57, 0], [-0.45, 1.57, -1.57, 1.2]];
          const p0 = (slot + 3) % 4;
          out[1] = 1.375 - 0.03 * pop;
          out[10] = (slot % 2 ? 1 : -1) * 0.22;
          out[12] = lerp(tutL[p0][0], tutL[slot][0], u); out[14] = lerp(tutL[p0][1], tutL[slot][1], u);
          out[15] = lerp(tutL[p0][2], tutL[slot][2], u); out[28] = lerp(tutL[p0][3], tutL[slot][3], u);
          out[17] = lerp(tutR[p0][0], tutR[slot][0], u); out[19] = lerp(tutR[p0][1], tutR[slot][1], u);
          out[20] = lerp(tutR[p0][2], tutR[slot][2], u); out[30] = lerp(tutR[p0][3], tutR[slot][3], u);
          break;
        }
        case 17: { // Electric Boogaloo Roll -> LOW
          const roll = b * pi;
          const dip = b >= 2.5 ? smooth((b - 2.5) / 1.5) * 0.2 : 0;
          out[0] = 0.14 * cos(roll); out[1] = 1.34 - 0.06 * sin(roll) - dip; out[2] = 0.08 * sin(roll);
          out[3] = 0.16 * sin(roll); out[4] = 0.24 * cos(roll); out[5] = 0.18 * cos(roll);
          out[6] = -0.15 * sin(roll) + 0.15 * dip; out[8] = -0.18 * cos(roll);
          out[12] = -0.45; out[14] = -0.75 - 0.25 * sin(roll); out[15] = -1.05;
          out[17] = -0.45; out[19] = 0.75 + 0.25 * cos(roll);  out[20] = -1.05;
          out[22] = -0.06 * cos(roll); out[23] = 0.08 * Math.max(0, sin(roll));
          out[25] = 0.06 * sin(roll);  out[26] = 0.08 * Math.max(0, -sin(roll));
          break;
        }
        case 18: { // Robot & Strobe Animation (Stepped Frame Quantization!)
          const qB = Math.floor(b * 4) / 4;
          const qPh = qB * pi;
          const qS = sin(qPh), qC = cos(qPh);
          out[0] = 0.08 * qS; out[1] = 1.375;
          out[4] = 0.38 * qS; out[6] = 0.1 * qC; out[7] = -0.32 * qS;
          out[9] = 0.12 * qC; out[10] = 0.35 * qS;
          out[12] = -1.15 + 0.55 * qS; out[14] = -0.85; out[15] = -1.45 * Math.max(0.2, (qC + 1) * 0.5); out[28] = 0.35;
          out[17] = -1.15 - 0.55 * qS; out[19] = 0.85;  out[20] = -1.45 * Math.max(0.2, (-qC + 1) * 0.5); out[30] = 0.35;
          out[23] = qS > 0.4 ? 0.14 : 0; out[24] = qS > 0.4 ? 0.18 : 0;
          break;
        }

        // ==================== 4. LOCKING (19..24) ====================
        case 19: { // Uncle Sam Point & Lock
          if (mod(b, 2) < 1) {
            // Sharp Uncle Sam Point!
            const dir = b < 2 ? 1 : -1;
            out[0] = 0.08 * dir; out[1] = 1.385;
            out[4] = -0.22 * dir; out[7] = 0.28 * dir; out[10] = 0.22 * dir;
            if (dir > 0) {
              out[17] = -1.48; out[19] = 0.55; out[20] = -0.06;
              out[12] = -0.25; out[14] = -0.55; out[15] = -1.45;
            } else {
              out[12] = -1.48; out[14] = -0.55; out[15] = -0.06;
              out[17] = -0.25; out[19] = 0.55;  out[20] = -1.45;
            }
          } else {
            // Classic Funky Lock freeze (bow forward, elbows wide!)
            out[1] = 1.3 - 0.04 * pop;
            out[6] = 0.28;
            out[12] = -0.45; out[14] = -1.12; out[15] = -1.55;
            out[17] = -0.45; out[19] = 1.12;  out[20] = -1.55;
            out[22] = -0.08; out[25] = 0.08;
          }
          break;
        }
        case 20: { // Twirl & Wrist Roll
          const roll = ph * 3;
          out[0] = 0.12 * s1; out[1] = 1.375 - 0.06 * pop;
          out[4] = -0.2 * s1; out[6] = 0.05 + 0.05 * pop; out[7] = 0.22 * s1;
          out[12] = -1.25; out[14] = -1.15; out[15] = -1.55; out[28] = 0.85 * sin(roll); out[29] = 0.65 * cos(roll);
          out[17] = -1.25; out[19] = 1.15;  out[20] = -1.55; out[30] = 0.85 * cos(roll); out[31] = 0.65 * sin(roll);
          out[23] = Math.max(0, s1) * 0.14; out[26] = Math.max(0, -s1) * 0.14;
          break;
        }
        case 21: { // Pacing & Muscle Man
          const mm = mod(b, 2) >= 1;
          out[1] = mm ? 1.31 : 1.38 - 0.05 * pop;
          out[6] = mm ? -0.08 : 0.08;
          out[12] = mm ? -0.15 : -0.85 + 0.45 * s2; out[14] = mm ? -1.58 : -0.55; out[15] = -1.58;
          out[17] = mm ? -0.15 : -0.85 - 0.45 * s2; out[19] = mm ? 1.58 : 0.55;  out[20] = -1.58;
          out[22] = -0.09; out[25] = 0.09;
          out[23] = mm ? 0 : Math.max(0, s1) * 0.14; out[26] = mm ? 0 : Math.max(0, -s1) * 0.14;
          break;
        }
        case 22: { // Scoobot Funk Hop
          const side = b < 2 ? 1 : -1;
          out[0] = 0.18 * side * bounce; out[1] = 1.36 + 0.04 * bounce - 0.06 * pop;
          out[4] = -0.24 * side; out[6] = 0.08; out[8] = -0.14 * side;
          out[12] = -0.45; out[14] = -1.25 - 0.35 * bounce; out[15] = -1.25;
          out[17] = -0.45; out[19] = 1.25 + 0.35 * bounce;  out[20] = -1.25;
          out[22] = side < 0 ? -0.22 * bounce : -0.04; out[23] = side < 0 ? 0.16 * bounce : 0.06 * pop; out[24] = side < 0 ? 0.2 * bounce : 0;
          out[25] = side > 0 ? 0.22 * bounce : 0.04;   out[26] = side > 0 ? 0.16 * bounce : 0.06 * pop; out[27] = side > 0 ? 0.2 * bounce : 0;
          break;
        }
        case 23: { // Funky Knee Drop (STAND -> FLOOR)
          if (b < 1.6) {
            const hop = sin((b / 1.6) * pi);
            out[1] = 1.38 + 0.14 * hop;
            out[12] = -1.45; out[14] = -1.25; out[15] = -1.45; out[28] = 0.6 * sin(ph * 3);
            out[17] = -1.45; out[19] = 1.25;  out[20] = -1.45; out[30] = -0.6 * sin(ph * 3);
            out[23] = 0.18 * hop; out[26] = 0.18 * hop;
          } else {
            const u = smooth((b - 1.6) / 0.85);
            out[0] = 0.06 * u; out[1] = lerp(1.36, 0.72, u);
            out[4] = -0.28 * u; out[6] = 0.24 * u; out[7] = 0.3 * u;
            out[12] = -0.35; out[14] = -1.15; out[15] = -1.35;
            out[17] = -1.42 * u - 0.3; out[19] = 0.55; out[20] = -0.15; // Funky point while kneeling!
            out[36] = u; out[37] = u;
            out[38] = -1.32; out[39] = -0.22; out[40] = 1.48;
            out[41] = 0.16;  out[42] = 0.18;  out[43] = 1.72;
          }
          break;
        }
        case 24: { // Flash Jump Split! (STAND -> FLOOR)
          if (b < 1.4) {
            const hop = sin((b / 1.4) * pi);
            out[1] = 1.38 + 0.22 * hop;
            out[12] = -0.3; out[14] = -2.35; out[15] = -0.25;
            out[17] = -0.3; out[19] = 2.35;  out[20] = -0.25;
            out[23] = 0.24 * hop; out[26] = 0.24 * hop;
          } else {
            const u = smooth((b - 1.4) / 0.75);
            out[1] = lerp(1.38, 0.26, u);
            out[4] = -0.32 * u; out[6] = -0.06 * u; out[7] = 0.28 * u;
            out[12] = -0.25; out[14] = -2.25; out[15] = -0.3;
            out[17] = -1.25; out[19] = 0.65;  out[20] = -0.25;
            out[36] = u; out[37] = u;
            // Front-back Flash Split along stage diagonal!
            out[38] = lerp(-0.25, -1.46, u); out[39] = -0.18; out[40] = 0.08;
            out[41] = lerp(0.15, 1.38, u);   out[42] = 0.18;  out[43] = 0.16;
          }
          break;
        }

        // ==================== 5. HOUSE (25..30) ====================
        case 25: { // Classic House Jacking
          const jk = sin(ph * 2);
          out[0] = 0.08 * s05; out[1] = 1.36 - 0.075 * pop; out[2] = 0.06 * jk;
          out[3] = -0.18 * jk; out[6] = 0.24 * cos(ph * 2) + 0.08; out[7] = 0.16 * s05;
          out[9] = -0.14 * cos(ph * 2);
          out[12] = -0.45 - 0.2 * jk; out[14] = -0.68; out[15] = -1.05;
          out[17] = -0.45 + 0.2 * jk; out[19] = 0.68;  out[20] = -1.05;
          out[23] = 0.09 * Math.max(0, s1); out[26] = 0.09 * Math.max(0, -s1);
          break;
        }
        case 26: { // Pas de Bourrée Loose Legs
          const t3 = sin(ph * 1.5);
          out[0] = 0.2 * s1; out[1] = 1.375 - 0.055 * pop;
          out[4] = -0.24 * s1; out[6] = 0.08 + 0.06 * pop; out[8] = -0.12 * s1;
          out[12] = -0.35; out[14] = -0.85 - 0.35 * bounce; out[15] = -0.95;
          out[17] = -0.35; out[19] = 0.85 + 0.35 * bounce;  out[20] = -0.95;
          out[22] = 0.14 * t3; out[23] = 0.14 * Math.max(0, s2); out[24] = -0.14 * c1;
          out[25] = -0.14 * t3; out[26] = 0.14 * Math.max(0, -s2); out[27] = 0.14 * c1;
          break;
        }
        case 27: { // Heel-Toe House Shuffle
          out[0] = 0.12 * s05; out[1] = 1.37 - 0.06 * pop;
          out[6] = 0.1 + 0.08 * pop; out[7] = 0.24 * s1;
          out[12] = -0.5 + 0.25 * s1; out[14] = -0.75; out[15] = -1.15;
          out[17] = -0.5 - 0.25 * s1; out[19] = 0.75;  out[20] = -1.15;
          out[22] = -0.1 * c2; out[23] = 0.15 * Math.max(0, s2); out[24] = 0.18 * s2;
          out[25] = 0.1 * c2;  out[26] = 0.15 * Math.max(0, -s2); out[27] = -0.18 * s2;
          break;
        }
        case 28: { // Farmer Stomp Hop
          const stomp = Math.abs(s2);
          out[0] = 0.1 * s05; out[1] = 1.36 + 0.065 * stomp - 0.07 * pop;
          out[6] = 0.14 + 0.08 * pop;
          out[12] = -0.65 - 0.35 * stomp * fl; out[14] = -0.62; out[15] = -1.25;
          out[17] = -0.65 - 0.35 * stomp * fl; out[19] = 0.62;  out[20] = -1.25;
          out[23] = 0.24 * Math.max(0, s1); out[24] = 0.16 * Math.max(0, s1);
          out[26] = 0.24 * Math.max(0, -s1); out[27] = 0.16 * Math.max(0, -s1);
          break;
        }
        case 29: { // Side Skate Cross Glide -> LOW
          const glide = s05;
          const dip = b >= 2.5 ? smooth((b - 2.5) / 1.5) * 0.22 : 0;
          out[0] = 0.28 * glide; out[1] = 1.35 - 0.06 * Math.abs(glide) - dip;
          out[4] = -0.32 * glide; out[6] = 0.16 + dip; out[7] = 0.35 * glide; out[8] = -0.16 * glide;
          out[12] = -0.45; out[14] = -1.35 - 0.3 * glide; out[15] = -0.65;
          out[17] = -0.45; out[19] = 1.35 - 0.3 * glide;  out[20] = -0.65;
          out[22] = -0.16 * Math.max(0, -glide); out[23] = 0.08 * bounce; out[24] = 0.15 * glide;
          out[25] = 0.16 * Math.max(0, glide);   out[26] = 0.08 * bounce; out[27] = -0.15 * glide;
          break;
        }
        case 30: { // Lofting Floor Sweep (LOW -> FLOOR)
          const u = smooth(Math.min(1, b / 1.4));
          const sw = sin((b / 4) * pi * 2);
          out[0] = 0.18 * sw; out[1] = lerp(1.08, 0.48, u);
          out[6] = 0.25; out[7] = -0.35 * sw; out[8] = 0.22 * sw;
          out[9] = -0.18;
          out[12] = -0.4; out[14] = -0.48; out[15] = -0.22; out[28] = -1.15;
          out[17] = -0.55; out[19] = 1.45; out[20] = -0.65;
          out[32] = 0.28 * u; out[34] = 0.42 * u;
          out[36] = u; out[37] = u;
          out[38] = -1.15; out[39] = -0.32; out[40] = 1.35;
          out[41] = -0.65 + 0.45 * sw; out[42] = 0.62; out[43] = 0.14;
          break;
        }

        // ==================== 6. SHUFFLE (31..36) ====================
        case 31: { // Basic T-Step
          const dir = b < 2 ? -1 : 1;
          const tap = Math.abs(s2);
          out[0] = 0.22 * s05; out[1] = 1.375 - 0.055 * pop;
          out[4] = -0.15 * dir; out[6] = 0.06; out[8] = -0.09 * dir;
          out[12] = -0.38 - 0.2 * tap; out[14] = -0.68; out[15] = -1.05;
          out[17] = -0.38 - 0.2 * tap; out[19] = 0.68;  out[20] = -1.05;
          if (dir < 0) {
            out[22] = -0.18 * tap; out[23] = 0.14 * tap;
          } else {
            out[25] = 0.18 * tap;  out[26] = 0.14 * tap;
          }
          break;
        }
        case 32: { // Melbourne Running Man (Wide EDM Stride!)
          const rm = sin(ph);
          out[1] = 1.36 + 0.055 * Math.abs(c1) - 0.065 * pop;
          out[6] = 0.08; out[7] = 0.26 * rm;
          out[12] = -0.65 - 0.65 * rm * fl; out[14] = -0.52; out[15] = -1.25;
          out[17] = -0.65 + 0.65 * rm * fl; out[19] = 0.52;  out[20] = -1.25;
          out[22] = -0.04; out[23] = Math.max(0, rm) * 0.28; out[24] = 0.3 * rm;
          out[25] = 0.04;  out[26] = Math.max(0, -rm) * 0.28; out[27] = -0.3 * rm;
          break;
        }
        case 33: { // Polly Pocket Crisscross
          const x = c1; // +1 crossed, -1 wide straddle!
          out[1] = 1.365 + 0.055 * bounce - 0.055 * pop;
          out[6] = 0.06;
          out[12] = -0.55; out[14] = -0.95 + 0.55 * x; out[15] = -1.05;
          out[17] = -0.55; out[19] = 0.95 - 0.55 * x;  out[20] = -1.05;
          out[22] = 0.19 * x;  out[23] = 0.12 * bounce; out[24] = 0.09 * x;
          out[25] = -0.19 * x; out[26] = 0.12 * bounce; out[27] = -0.09 * x;
          break;
        }
        case 34: { // Charleston Heel Twist (Cutting Shapes!)
          const ch = s1;
          out[0] = 0.1 * ch; out[1] = 1.37 + 0.04 * bounce - 0.06 * pop;
          out[4] = 0.28 * ch; out[6] = 0.08; out[7] = -0.28 * ch;
          out[12] = -0.45 + 0.35 * ch; out[14] = -0.85; out[15] = -1.15;
          out[17] = -0.45 - 0.35 * ch; out[19] = 0.85;  out[20] = -1.15;
          out[22] = 0.14 * Math.max(0, ch); out[23] = 0.19 * Math.max(0, ch); out[24] = 0.24 * ch;
          out[25] = -0.14 * Math.max(0, -ch); out[26] = 0.19 * Math.max(0, -ch); out[27] = -0.24 * ch;
          break;
        }
        case 35: { // Slickback Air Glide
          const gl = sin((b / 4) * pi * 2);
          out[0] = 0.3 * gl; out[1] = 1.375 + 0.025 * bounce;
          out[4] = -0.25 * cos((b / 4) * pi * 2); out[6] = 0.08; out[8] = -0.12 * gl;
          out[12] = -0.35; out[14] = -1.15 - 0.25 * gl; out[15] = -0.75;
          out[17] = -0.35; out[19] = 1.15 - 0.25 * gl;  out[20] = -0.75;
          out[22] = -0.06; out[23] = 0.16 * Math.max(0, s2); out[24] = 0.22 * s2;
          out[25] = 0.06;  out[26] = 0.16 * Math.max(0, -s2); out[27] = -0.22 * s2;
          break;
        }
        case 36: { // Cutting-Shapes 360° Spin & Kick
          if (b < 2) {
            out[0] = 0.14 * s2; out[1] = 1.37 - 0.06 * pop;
            out[12] = -0.5; out[14] = -1.15; out[15] = -1.1;
            out[17] = -0.5; out[19] = 1.15;  out[20] = -1.1;
            out[23] = 0.22 * Math.max(0, s2); out[24] = 0.24 * Math.max(0, s2);
            out[26] = 0.22 * Math.max(0, -s2); out[27] = 0.24 * Math.max(0, -s2);
          } else {
            const u = smooth((b - 2) / 2);
            out[1] = 1.385 + 0.05 * sin(u * pi);
            out[4] = u * pi * 2;
            out[12] = -0.3; out[14] = -2.15; out[15] = -0.45;
            out[17] = -0.5; out[19] = 0.85;  out[20] = -1.35;
            out[26] = 0.22 * sin(u * pi); out[27] = 0.18 * sin(u * pi);
          }
          break;
        }

        // ==================== 7. K-POP (37..42) ====================
        case 37: { // Idol Step & Shoulder Pop
          out[0] = 0.12 * s1; out[1] = 1.38 - 0.05 * pop;
          out[4] = -0.2 * s1; out[5] = 0.14 * s1;
          out[6] = 0.04 + 0.05 * pop; out[7] = 0.2 * s1; out[8] = -0.15 * s1 * fl;
          out[9] = -0.04; out[10] = -0.12 * s1; out[11] = 0.1 * s1;
          out[12] = -0.35 + 0.22 * s1; out[14] = -0.52 - 0.25 * bounce; out[15] = -1.25; out[16] = 0.5;
          out[17] = -0.35 - 0.22 * s1; out[19] = 0.52 + 0.25 * bounce;  out[20] = -1.25; out[21] = -0.5;
          out[23] = Math.max(0, -s1) * 0.11; out[26] = Math.max(0, s1) * 0.11;
          break;
        }
        case 38: { // Heart Cheek & Point Choreography
          const hSide = b < 2 ? 1 : -1;
          out[0] = 0.1 * s1; out[1] = 1.382 - 0.045 * pop;
          out[4] = -0.18 * hSide; out[5] = 0.16 * s1;
          out[7] = 0.18 * hSide; out[8] = -0.14 * s1;
          out[9] = -0.04; out[10] = -0.12 * hSide; out[11] = 0.18 * hSide;
          // Cheek heart + Overhead heart!
          if (b < 2) {
            out[12] = -1.55; out[14] = -0.68; out[15] = -1.85; out[28] = -0.35;
            out[17] = -1.55; out[19] = 0.68;  out[20] = -1.85; out[30] = -0.35;
          } else {
            out[12] = -0.35; out[14] = -2.35; out[15] = -1.25;
            out[17] = -0.35; out[19] = 2.35;  out[20] = -1.25;
          }
          out[23] = Math.max(0, s1) * 0.12; out[26] = Math.max(0, -s1) * 0.12;
          break;
        }
        case 39: { // S-Line Body Roll
          const wv = ph;
          out[0] = 0.12 * sin(wv - 0.9); out[1] = 1.355 - 0.065 * (1 - cos(wv)) * 0.5;
          out[3] = -0.18 * cos(wv); out[4] = -0.34; out[5] = 0.16 * sin(wv - 0.8);
          out[6] = 0.24 * sin(wv); out[7] = 0.28; out[8] = -0.16 * sin(wv);
          out[9] = -0.15 * sin(wv - 0.4); out[10] = -0.14;
          out[12] = -0.55; out[14] = -0.78; out[15] = -1.45;
          out[17] = -1.35; out[19] = 0.85;  out[20] = -1.65;
          out[22] = 0.05; out[24] = 0.12; out[26] = 0.07 * bounce;
          break;
        }
        case 40: { // Hair Flip & Hip Whip -> LOW
          const whip = smooth(mod(b, 2) / 1.1);
          const dip = b >= 2 ? smooth((b - 2) / 2) * 0.22 : 0;
          out[0] = 0.16 * s1; out[1] = 1.36 - 0.07 * pop - dip;
          out[4] = -0.26 * s1; out[5] = 0.2 * s1;
          out[6] = 0.14 + dip; out[7] = 0.28 * s1;
          out[9] = lerp(0.26, -0.22, whip); out[10] = lerp(-0.32, 0.28, whip); out[11] = -0.16 * s1;
          out[17] = -2.05; out[19] = 0.88; out[20] = -1.55;
          out[12] = -0.38; out[14] = -0.78; out[15] = -1.05;
          out[23] = 0.1 * Math.max(0, s1); out[26] = 0.1 * Math.max(0, -s1);
          break;
        }
        case 41: { // Idol Floor Choreography (LOW -> FLOOR)
          const u = smooth(Math.min(1, b / 1.1));
          const sweep = sin((b / 4) * pi * 2);
          out[0] = 0.08 * sweep; out[1] = lerp(1.08, 0.62, u);
          out[4] = -0.25; out[6] = 0.12; out[7] = 0.28 + 0.15 * sweep; out[8] = -0.14;
          out[9] = -0.1; out[10] = -0.18; out[11] = 0.14;
          // Left hand supports on floor/knee; Right arm traces graceful overhead idol arc!
          out[12] = -0.45; out[14] = -0.35; out[15] = -0.22; out[28] = -1.1;
          out[17] = -0.45; out[19] = 1.95 + 0.35 * sweep; out[20] = -0.65;
          out[36] = u; out[37] = u;
          out[38] = -1.28; out[39] = -0.24; out[40] = 1.52;
          out[41] = -0.35 + 0.25 * sweep; out[42] = 0.68; out[43] = 0.35;
          break;
        }
        case 42: { // Main-Dancer Dance Break (Explosive Punches + High Kick + 360 Spin!)
          if (b < 2) {
            const punch = s2;
            out[0] = 0.14 * s1; out[1] = 1.35 - 0.08 * pop;
            out[4] = -0.34 * punch; out[6] = 0.12; out[7] = 0.44 * punch * fl;
            out[12] = punch > 0 ? -1.48 : -0.45; out[14] = -0.48; out[15] = punch > 0 ? -0.12 : -1.45;
            out[17] = punch < 0 ? -1.48 : -0.45; out[19] = 0.48;  out[20] = punch < 0 ? -0.12 : -1.45;
            out[23] = 0.18 * Math.max(0, s1); out[26] = 0.18 * Math.max(0, -s1);
          } else {
            const u = smooth((b - 2) / 2);
            out[1] = 1.385 + 0.07 * sin(u * pi);
            out[4] = u * pi * 2;
            out[12] = -0.32; out[14] = -2.38; out[15] = -0.35;
            out[17] = -0.32; out[19] = 2.38;  out[20] = -0.35;
            out[26] = 0.28 * sin(u * pi); out[27] = 0.26 * sin(u * pi);
          }
          break;
        }

        // ==================== 8. WAACKING (43..48) ====================
        case 43: { // Disco Groove & Pose
          const hold = mod(b, 2) > 1.25;
          const dir = b < 2 ? 1 : -1;
          out[0] = 0.12 * dir; out[1] = 1.38 - (hold ? 0 : 0.05 * pop);
          out[4] = -0.26 * dir; out[5] = 0.16 * dir;
          out[7] = 0.3 * dir; out[8] = -0.16 * dir;
          out[10] = -0.22 * dir; out[11] = 0.14 * dir;
          out[12] = -0.25; out[14] = dir < 0 ? -2.35 : -1.45; out[15] = dir < 0 ? -0.2 : -1.35;
          out[17] = -0.25; out[19] = dir > 0 ? 2.35 : 1.45;   out[20] = dir > 0 ? -0.2 : -1.35;
          break;
        }
        case 44: { // Overhead Arm Swing
          const sw = ph * 1.5;
          out[0] = 0.1 * s1; out[1] = 1.38 - 0.045 * pop;
          out[5] = 0.14 * s1; out[6] = -0.06; out[7] = 0.22 * s1;
          out[12] = -1.65 + 0.85 * sin(sw); out[14] = -1.65 - 0.55 * cos(sw); out[15] = -0.55;
          out[17] = -1.65 - 0.85 * sin(sw); out[19] = 1.65 + 0.55 * cos(sw);  out[20] = -0.55;
          out[23] = 0.1 * Math.max(0, s1); out[26] = 0.1 * Math.max(0, -s1);
          break;
        }
        case 45: { // Vogue Face Frame
          const idx = Math.floor(b) % 4;
          const u = smooth(mod(b, 1) * 2.5);
          const poses = [
            [-1.65, -0.75, -1.6, -1.25, 0.85, -1.6, 0.16],
            [-1.25, -0.85, -1.6, -1.65, 0.75, -1.6, -0.16],
            [-2.25, -1.1, -1.45, -0.65, 0.95, -1.55, 0.2],
            [-0.65, -0.95, -1.55, -2.25, 1.1, -1.45, -0.2],
          ];
          const p0 = poses[(idx + 3) % 4], p1 = poses[idx];
          out[0] = 0.08 * (idx % 2 ? 1 : -1); out[1] = 1.382;
          out[5] = lerp(p0[6], p1[6], u); out[8] = -out[5];
          out[10] = -out[5] * 0.8; out[11] = out[5] * 0.7;
          out[12] = lerp(p0[0], p1[0], u); out[14] = lerp(p0[1], p1[1], u); out[15] = lerp(p0[2], p1[2], u); out[28] = 0.75;
          out[17] = lerp(p0[3], p1[3], u); out[19] = lerp(p0[4], p1[4], u); out[20] = lerp(p0[5], p1[5], u); out[30] = 0.75;
          break;
        }
        case 46: { // Rapid Alternating Waacking Arm Rolls!
          const fast = ph * 4;
          out[0] = 0.09 * s05; out[1] = 1.38 - 0.04 * pop;
          out[4] = -0.2 * s05; out[6] = -0.05; out[7] = 0.24 * s05;
          out[12] = -1.85 + 0.75 * sin(fast); out[13] = 0.55 * cos(fast); out[14] = -1.25; out[15] = -1.15 + 0.65 * cos(fast);
          out[17] = -1.85 - 0.75 * sin(fast); out[18] = 0.55 * sin(fast); out[19] = 1.25;  out[20] = -1.15 - 0.65 * cos(fast);
          out[23] = 0.08 * Math.max(0, s1); out[26] = 0.08 * Math.max(0, -s1);
          break;
        }
        case 47: { // Dramatic Dip & Line -> LOW
          const u = smooth(Math.min(1, b / 2.2));
          out[0] = 0.14 * u; out[1] = lerp(1.38, 1.04, u);
          out[4] = -0.32 * u; out[6] = -0.32 * u; out[7] = 0.28 * u; out[8] = -0.28 * u;
          out[9] = -0.18 * u; out[11] = -0.22 * u;
          // Left arm reaches dramatically to the stars; Right arm frames chest!
          out[12] = -0.35; out[14] = -2.52 * u - 0.4 * (1 - u); out[15] = -0.15;
          out[17] = -1.25; out[19] = 0.75; out[20] = -1.55;
          out[22] = -0.16 * u; out[24] = 0.22 * u;
          out[25] = 0.18 * u;  out[27] = -0.16 * u;
          break;
        }
        case 48: { // Dramatic Spin & Freeze!
          if (b < 2.6) {
            const u = smooth(b / 2.6);
            out[1] = 1.385;
            out[4] = u * pi * 4 * (bpm >= 145 ? 0.5 : 1);
            out[12] = -0.28; out[14] = -1.78; out[15] = -0.25;
            out[17] = -0.28; out[19] = 2.45;  out[20] = -0.25;
            out[26] = 0.16 * sin(u * pi);
          } else {
            // Sharp Freeze Pose!
            out[0] = 0.1; out[1] = 1.34;
            out[4] = -0.32; out[5] = 0.2; out[6] = -0.12; out[7] = 0.34; out[8] = -0.2;
            out[10] = -0.28; out[11] = 0.18;
            out[12] = -0.22; out[14] = -2.48; out[15] = -0.15;
            out[17] = -1.55; out[19] = 0.75;  out[20] = -1.65;
            out[22] = 0.08; out[23] = 0.08; out[24] = 0.18;
          }
          break;
        }

        // ==================== 9. ACROBATICS (49..54) ====================
        case 49: { // Athletic Bounce & Turn
          out[0] = 0.14 * s1; out[1] = 1.37 + 0.05 * bounce - 0.065 * pop;
          out[4] = b >= 2 ? smooth((b - 2) / 2) * pi * 2 : -0.24 * s1;
          out[6] = 0.1; out[7] = 0.24 * s1;
          out[12] = -0.55; out[14] = -0.75 - 0.35 * bounce; out[15] = -1.15;
          out[17] = -0.55; out[19] = 0.75 + 0.35 * bounce;  out[20] = -1.15;
          out[23] = 0.16 * Math.max(0, s1); out[26] = 0.16 * Math.max(0, -s1);
          break;
        }
        case 50: { // Crescent Sweep Kick
          if (b < 1.2) {
            out[1] = 1.34 - 0.06 * pop; out[4] = 0.35 * (b / 1.2); out[6] = 0.14;
            out[12] = -0.65; out[14] = -0.55; out[15] = -1.35;
            out[17] = -0.65; out[19] = 0.55;  out[20] = -1.35;
          } else if (b < 3.0) {
            const u = (b - 1.2) / 1.8;
            const arc = sin(u * pi);
            out[1] = 1.37;
            out[4] = lerp(0.35, -0.55, smooth(u));
            out[6] = -0.18 * arc; out[7] = -0.35 * cos(u * pi); out[8] = -0.22 * arc;
            out[12] = -0.45; out[14] = -1.35; out[15] = -0.85;
            out[17] = -0.45; out[19] = 1.35;  out[20] = -0.85;
            out[36] = arc;
            out[38] = -0.05; out[39] = -0.08; out[40] = 0.12;
            // High crescent arc with Right leg!
            out[41] = -1.48 * arc; out[42] = 0.65 * sin(u * pi * 1.2); out[43] = 0.12;
          } else {
            out[1] = 1.36 - 0.04 * pop; out[4] = -0.2;
            out[12] = -0.5; out[14] = -0.85; out[15] = -1.15;
            out[17] = -0.5; out[19] = 0.85;  out[20] = -1.15;
          }
          break;
        }
        case 51: { // Dolphin Dive Floor Wave (LOW -> FLOOR)
          const u = b / 4;
          const wave = sin(u * pi * 2);
          const down = smooth(Math.min(1, u * 2.2));
          out[1] = lerp(1.06, 0.42, down) + 0.08 * Math.max(0, wave);
          out[2] = 0.12 * sin(u * pi);
          out[6] = -0.35 * cos(u * pi * 2);
          out[9] = -0.32 * sin(u * pi * 2) - 0.15;
          // Hands cushion chest wave cleanly on floor!
          out[12] = -0.65; out[14] = -0.45; out[15] = -0.65 - 0.45 * Math.max(0, -wave); out[28] = -1.15;
          out[17] = -0.65; out[19] = 0.45;  out[20] = -0.65 - 0.45 * Math.max(0, -wave); out[30] = -1.15;
          out[32] = lerp(0.55, 1.28, down) + 0.16 * wave; // Prone body wave parallel above floor!
          out[36] = down; out[37] = down;
          out[38] = 0.22 * wave; out[39] = -0.14; out[40] = 0.35 + 0.45 * Math.max(0, -wave);
          out[41] = 0.22 * wave; out[42] = 0.14;  out[43] = 0.35 + 0.45 * Math.max(0, -wave);
          break;
        }
        case 52: { // Smooth Shoulder Roll (FLOOR -> STAND)
          const u = b / 4;
          const rollU = clamp(u / 0.72, 0, 1);
          const standU = smooth(clamp((u - 0.62) / 0.38, 0, 1));
          out[0] = 0.18 * sin(rollU * pi);
          out[1] = lerp(0.52, 1.38, standU);
          out[6] = lerp(0.55, 0.06, standU);
          out[9] = lerp(0.32, -0.04, standU);
          out[12] = -0.65; out[14] = -0.55; out[15] = -1.15;
          out[17] = -0.65; out[19] = 0.55;  out[20] = -1.15;
          out[32] = (1 - standU) * smooth(rollU) * pi * 2;
          out[34] = 0.28 * sin(rollU * pi);
          out[36] = 1 - standU; out[37] = 1 - standU;
          out[38] = lerp(-1.15, -0.1, standU); out[39] = -0.18; out[40] = lerp(1.55, 0.15, standU);
          out[41] = lerp(-0.95, -0.1, standU); out[42] = 0.18;  out[43] = lerp(1.45, 0.15, standU);
          break;
        }
        case 53: { // Butterfly Kick (B-Kick — Horizontal Torso 360° Spin + Wide Flutter Kick!)
          if (b < 0.8) {
            const u = b / 0.8;
            out[1] = 1.36 - 0.18 * u; out[4] = 0.45 * u; out[6] = 0.42 * u;
            out[12] = -0.45; out[14] = -1.35 * u - 0.4; out[15] = -0.55;
            out[17] = -0.45; out[19] = 1.35 * u + 0.4;  out[20] = -0.55;
          } else if (b < 3.1) {
            const u = (b - 0.8) / 2.3;
            const air = sin(u * pi);
            out[1] = 1.26 + 0.52 * air;
            out[6] = -0.18 * air; out[9] = -0.28 * air;
            out[12] = -0.25; out[14] = -1.68; out[15] = -0.25;
            out[17] = -0.25; out[19] = 1.68;  out[20] = -0.25;
            // Torso pitched horizontal (~82 deg) while spinning 360 deg around world Y!
            out[32] = 1.38 * air;
            out[34] = 0.25 * cos(u * pi * 2);
            out[35] = smooth(u) * pi * 2;
            out[36] = smooth(air * 1.6); out[37] = 0;
            out[38] = 0.35 * cos(u * pi * 2); out[39] = -0.68; out[40] = 0.12;
            out[41] = -0.35 * cos(u * pi * 2); out[42] = 0.68; out[43] = 0.12;
          } else {
            const u = smooth((b - 3.1) / 0.9);
            out[1] = lerp(1.18, 1.375, u); out[6] = lerp(0.28, 0.06, u);
            out[12] = -0.4; out[14] = -0.85; out[15] = -0.95;
            out[17] = -0.4; out[19] = 0.85;  out[20] = -0.95;
          }
          break;
        }
        case 54: { // No-Hand Aerial Cartwheel!
          if (b < 0.75) {
            const u = b / 0.75;
            out[0] = -0.14 * u; out[1] = 1.36 - 0.2 * u; out[6] = 0.28 * u; out[8] = 0.22 * u;
            out[12] = -0.4; out[14] = -1.25; out[15] = -0.65;
            out[17] = -0.4; out[19] = 1.25;  out[20] = -0.65;
          } else if (b < 3.05) {
            const u = (b - 0.75) / 2.3;
            const air = sin(u * pi);
            out[0] = lerp(-0.14, 0.14, u);
            out[1] = 1.24 + 0.68 * air;
            out[6] = -0.1;
            out[12] = -0.35; out[14] = -1.65; out[15] = -0.45;
            out[17] = -0.35; out[19] = 1.65;  out[20] = -0.45;
            // Pure no-hand 360-deg side cartwheel roll in mid-air!
            out[32] = 0.22 * air;
            out[34] = -smooth(u) * pi * 2;
            out[36] = smooth(air * 1.7); out[37] = 0;
            out[38] = -0.12; out[39] = -0.68; out[40] = 0.1;
            out[41] = 0.12;  out[42] = 0.68;  out[43] = 0.1;
          } else {
            const u = smooth((b - 3.05) / 0.95);
            out[0] = lerp(0.14, 0, u); out[1] = lerp(1.16, 1.38, u); out[6] = lerp(0.24, 0.05, u);
            out[12] = -0.38; out[14] = -0.95; out[15] = -0.95;
            out[17] = -0.38; out[19] = 0.95;  out[20] = -0.95;
          }
          break;
        }
      }
    }

    // ==========================================================================
    // OPTION C NON-REPEATING CHOREOGRAPHER, LEVEL 1-9 SEQUENCER & PERFECT ESCALATION
    // ==========================================================================
    const dancerSeedBase = ((male * 73 + skinIdx * 19 + hairStyle * 31 + topIdx * 13 + botIdx * 7 + schoolIdx * 97) >>> 0) + 1;
    function hash32(x) {
      let h = (x >>> 0) + 0x9e3779b9;
      h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
      h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
      return (h ^ (h >>> 16)) >>> 0;
    }
    function rand01(salt) {
      return (hash32(salt) & 0xffffff) / 0x1000000;
    }

    const choreo = {
      songKey: -1,
      plans: new Map(),
      recentCombos: [],      // last 10 combo keys (no repeat in 10 turns!)
      seenPhrases: new Set(),
      lastSchool: 0,
      schoolStreak: 0,
      cycleRound: 0,
      lastMaxLv: 1,
      prevOutStance: 0,
      finishBag: [],
      finishMap: new Map(),
    };

    function resetChoreoIfNeeded(songSeed) {
      const key = Number.isFinite(songSeed) ? songSeed : 0;
      if (choreo.songKey === key) return;
      choreo.songKey = key;
      choreo.plans.clear();
      choreo.recentCombos.length = 0;
      choreo.seenPhrases.clear();
      choreo.lastSchool = 0;
      choreo.schoolStreak = 0;
      choreo.cycleRound = 0;
      choreo.lastMaxLv = 1;
      choreo.prevOutStance = 0;
      choreo.finishBag.length = 0;
      choreo.finishMap.clear();
    }

    // 3-Finish Shuffle-Bag: guarantees all 3 Finish variants are performed before any repeats!
    function getFinishVariant(turnKey, songSeed) {
      resetChoreoIfNeeded(songSeed);
      if (choreo.finishMap.has(turnKey)) return choreo.finishMap.get(turnKey);
      if (!choreo.finishBag.length) {
        const bag3 = [1, 2, 3];
        const saltBase = dancerSeedBase ^ hash32((songSeed || 1) + choreo.finishMap.size * 37);
        for (let i = 2; i > 0; i--) {
          const j = Math.floor(rand01(saltBase + i * 17) * (i + 1));
          const tmp = bag3[i]; bag3[i] = bag3[j]; bag3[j] = tmp;
        }
        // Avoid back-to-back repeat across bag boundary when possible
        const prevFin = choreo.finishMap.size ? Array.from(choreo.finishMap.values()).at(-1) : 0;
        if (bag3[0] === prevFin) { const t = bag3[0]; bag3[0] = bag3[1]; bag3[1] = t; }
        choreo.finishBag.push(...bag3);
      }
      const picked = choreo.finishBag.shift();
      choreo.finishMap.set(turnKey, picked);
      return picked;
    }

    // Option C School Selector: 70% Signature School + 20% Family + 10% Cross-Accent, capped at <= 3 consecutive!
    function pickTurnSchool(turnIdx, lv, songSeed) {
      const salt = dancerSeedBase ^ hash32((songSeed || 1) * 131 + turnIdx * 977 + choreo.cycleRound * 53);
      const r = rand01(salt);
      const mustSwitch = choreo.schoolStreak >= 3 && choreo.lastSchool > 0;
      let chosen = 1;

      if (schoolIdx === 0) {
        // Auto All-Rounder: cycle dynamically across all 9 schools!
        const all9 = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((s) => !mustSwitch || s !== choreo.lastSchool);
        chosen = all9[Math.floor(r * all9.length)];
      } else {
        const info = DANCE_SCHOOLS[schoolIdx] || DANCE_SCHOOLS[0];
        const fam = info.fam;
        const others = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((s) => s !== schoolIdx && !fam.includes(s));
        if (mustSwitch && choreo.lastSchool === schoolIdx) {
          // Force family (70%) or cross-school accent (30%) on 4th turn to prevent monotony!
          const pool = r < 0.72 ? fam : others;
          chosen = pool[Math.floor(rand01(salt + 7) * pool.length)];
        } else if (r < 0.70) {
          chosen = schoolIdx;
        } else if (r < 0.90) {
          const fPool = fam.filter((s) => !mustSwitch || s !== choreo.lastSchool);
          chosen = (fPool.length ? fPool : fam)[Math.floor(rand01(salt + 13) * (fPool.length || fam.length))];
        } else {
          const oPool = others.filter((s) => !mustSwitch || s !== choreo.lastSchool);
          chosen = (oPool.length ? oPool : fam)[Math.floor(rand01(salt + 29) * (oPool.length || fam.length))];
        }
      }
      return chosen;
    }

    function targetTiersFor(lv, chain, isSecondHalf) {
      // Perfect streak escalation:
      // chain 0..1: base | 2..3 (x1-2): flair | 4..6 (x3-5): +1 tier | 7..10 (x6-9): Power | >=10/11 (x10+): Exclusive Peak!
      if (chain >= 7) return isSecondHalf ? [6, 5] : [5, 6, 4];
      const boost = chain >= 4 ? 1 : 0;
      const effLv = clamp(lv + boost, 1, 9);
      if (effLv <= 2) return [1];
      if (effLv <= 4) return [2, 1];
      if (effLv === 5) return [3, 2];
      if (effLv === 6) return isSecondHalf ? [4, 3] : [3, 4, 2];
      if (effLv === 7) return isSecondHalf ? [5, 4] : [4, 5]; // Floorwork emphasis!
      if (effLv === 8) return isSecondHalf ? [6, 5] : [4, 5, 6]; // Power moves emphasis!
      return isSecondHalf ? [6, 5] : [6, 5, 4]; // Lv9 Chained high-tech!
    }

    function pickBestPhrase(school, desiredTiers, inStancePref, forbidId, salt) {
      let best = PHRASE_META[0], bestScore = -1e9;
      for (let i = 0; i < PHRASE_META.length; i++) {
        const p = PHRASE_META[i];
        if (p.id === forbidId) continue;
        let score = 0;
        if (p.school === school) score += 120;
        else if (DANCE_SCHOOLS[school]?.fam.includes(p.school)) score += 45;

        const tRank = desiredTiers.indexOf(p.tier);
        if (tRank === 0) score += 95;
        else if (tRank === 1) score += 62;
        else if (tRank === 2) score += 35;
        else score -= Math.abs(p.tier - desiredTiers[0]) * 28;

        // Prioritize unseen phrases in current song!
        if (!choreo.seenPhrases.has(p.id)) score += 48;
        // Prefer smooth natural stance continuity when equally good
        if (p.inS === inStancePref) score += 16;
        // Shift selection across Lv6-9 cycles & add deterministic variety
        score += ((hash32(salt + p.id * 41 + choreo.cycleRound * 197) % 100) / 100) * 34;

        if (score > bestScore) {
          bestScore = score;
          best = p;
        }
      }
      return best;
    }

    function getTurnPlan(turnIdx, lv, chain, longPhrase, songSeed) {
      resetChoreoIfNeeded(songSeed);
      const tKey = `${turnIdx}_${longPhrase ? 8 : 4}`;
      if (choreo.plans.has(tKey)) return choreo.plans.get(tKey);

      // Detect new Lv6-9 cycle (e.g., dropping from Lv9/Finish back to Lv6)
      if (lv === 6 && choreo.lastMaxLv >= 8) choreo.cycleRound++;
      if (lv > choreo.lastMaxLv) choreo.lastMaxLv = lv;
      if (lv === 6 && choreo.lastMaxLv > 6) choreo.lastMaxLv = 6;

      const school = pickTurnSchool(turnIdx, lv, songSeed);
      const salt = dancerSeedBase ^ hash32((songSeed || 1) * 71 + turnIdx * 613 + choreo.cycleRound * 109);
      const tiersA = targetTiersFor(lv, chain, false);
      const tiersB = targetTiersFor(lv, chain, true);

      let p1 = pickBestPhrase(school, tiersA, choreo.prevOutStance, -1, salt);
      let m1 = (turnIdx + (salt & 1)) % 2 === 0 ? 1 : -1;
      let p2 = p1, m2 = -m1;

      if (longPhrase) {
        // Second 4-beat half of an 8-beat turn chains a distinct complementary move!
        const secSchool = chain >= 10 && rand01(salt + 3) < 0.35 ? (school === 1 ? 9 : 1) : school;
        p2 = pickBestPhrase(secSchool, tiersB, p1.outS, p1.id, salt + 101);
        m2 = rand01(salt + 55) < 0.5 ? m1 : -m1;
      }

      // Enforce strict 10-turn no-repeat rule (retry with shifted salt & mirror if needed)
      let comboKey = longPhrase ? `${p1.id}:${m1}:${p2.id}:${m2}` : `${p1.id}:${m1}`;
      for (let attempt = 1; attempt <= 8 && choreo.recentCombos.includes(comboKey); attempt++) {
        if (attempt === 1) {
          m1 = -m1; m2 = -m2;
        } else {
          p1 = pickBestPhrase(school, tiersA, choreo.prevOutStance, p1.id, salt + attempt * 313);
          if (longPhrase) p2 = pickBestPhrase(school, tiersB, p1.outS, p1.id, salt + attempt * 571);
        }
        comboKey = longPhrase ? `${p1.id}:${m1}:${p2.id}:${m2}` : `${p1.id}:${m1}`;
      }

      const plan = {
        turnIdx,
        school,
        p1,
        m1,
        p2,
        m2,
        longPhrase,
        entryFromS: choreo.prevOutStance,
        flair: chain >= 7 ? 2 : chain >= 2 ? 1 : 0,
        comboKey,
      };

      choreo.plans.set(tKey, plan);
      choreo.seenPhrases.add(p1.id);
      if (longPhrase) choreo.seenPhrases.add(p2.id);
      choreo.recentCombos.push(comboKey);
      if (choreo.recentCombos.length > 10) choreo.recentCombos.shift();

      if (school === choreo.lastSchool) choreo.schoolStreak++;
      else { choreo.lastSchool = school; choreo.schoolStreak = 1; }

      choreo.prevOutStance = longPhrase ? p2.outS : p1.outS;
      return plan;
    }

    function evalPlanPose(out, plan, relB, bpm) {
      const len = plan.longPhrase ? 8 : 4;
      const b = clamp(relB, 0, len + 1.2);
      if (!plan.longPhrase || b < 4) {
        const b1 = mod(Math.max(0, b), 4);
        writePhrase54(out, plan.p1.id, b1, bpm, plan.flair);
        if (plan.m1 < 0) applyMirror(out);

        // Automatic Entry Stance Bridge (0..0.85b) when previous turn ended in FLOOR/LOW and new turn starts STAND (or vice-versa)!
        if (plan.entryFromS !== plan.p1.inS && b >= 0 && b < 0.85) {
          writeTransition(pTr, plan.entryFromS, plan.p1.inS, b / 0.85, plan.m1);
          blendPose(out, pTr, out, smooth((b - 0.35) / 0.5));
        }
        // Pre-bridge into Phrase 2 when stances differ across the Beat-4 boundary!
        if (plan.longPhrase && plan.p1.outS !== plan.p2.inS && b > 3.55) {
          const uBr = (b - 3.55) / 0.9;
          writeTransition(pTr, plan.p1.outS, plan.p2.inS, uBr, plan.m1);
          blendPose(out, out, pTr, smooth((b - 3.55) / 0.45));
        }
      } else {
        const b2 = mod(b - 4, 4);
        writePhrase54(out, plan.p2.id, b2, bpm, plan.flair);
        if (plan.m2 < 0) applyMirror(out);

        if (plan.p1.outS !== plan.p2.inS && b < 4.5) {
          const uBr = (b - 3.55) / 0.95;
          writeTransition(pTr, plan.p1.outS, plan.p2.inS, uBr, plan.m2);
          blendPose(out, pTr, out, smooth((b - 4.0) / 0.5));
        } else if (b < 4.45) {
          writePhrase54(pTr, plan.p1.id, 3.96, bpm, plan.flair);
          if (plan.m1 < 0) applyMirror(pTr);
          blendPose(out, pTr, out, (b - 4.0) / 0.45);
        }
      }
    }

    // ==========================================================================
    // EXCLUSIVE SONG-LOCKED CHOREOGRAPHY: JENNIE — "like JENNIE" (Dance Mirror)
    // Mapped beat-for-beat (songBeat 0..261 at 130 BPM) from the Mirror Mode video:
    //  - 00..18  (0:00-0:10): Side-profile standby -> Overhead arm-wrap walk -> Stutter neck-touch & wide cargo hip-pops
    //  - 18..53  (0:10-0:26): "Special edition / AI couldn't copy" palm-clasp & wave -> "Hot tea" W-pop -> "No exes" giant overhead X-cross -> "Miss me" lean -> "Don't bore us" A-frame freeze -> "Take us to the chorus" sky punch
    //  - 53..86  (0:26-0:41): Chorus 1 "Who wanna rock with Jennie" wide skater sway & kicks -> "Hair done nails done" high side kicks -> "Obsessed" Bicep-Flex -> Viral Horizontal-Elbow "Like Jennie" Chest-Point groove
    //  - 86..118 (0:41-0:56): Post-Chorus crisscross hops -> "Jennie x4" hip-tick walk -> Egyptian flat-palm chin glide -> Single & Double index-finger attitude poses
    //  - 118..166(0:56-1:18): Rap "Moshpit" vertical sky-reach -> "Priceless / DNA" Matrix back-arch -> "Out of my way" jump squat -> Ultra-wide stance chest hits, 360° head-whip & "Keep shading / Guilty" side-lean
    //  - 166..213(1:18-1:40): Chorus 2 Iconic Hands-Behind-Head Deep Squat Bounce -> Hair-whip & high kick -> Chest-point & sensual S-roll -> Runway hip-isolation walk
    //  - 213..261(1:40-2:02): Outro Legendary 1:41 Deep Horse-Squat Diagonal Sky-Point -> Forearm slashes & 360° whip -> Phonk wide-stance Dance Break -> Over-shoulder hip-lock -> Runway walk-off & final pose
    // ==========================================================================
    const LJ_CUTS = [
      2, 6, 12, 18, 22, 26, 31, 35, 38, 41, 44, 48, 51, 53,
      61, 65, 69, 72, 75, 86, 92, 100, 104, 108, 114, 118,
      123, 127, 131, 135, 139, 144, 151, 159, 166, 175, 183, 191, 200,
      213, 218, 230, 248, 256,
    ];
    const pLjA = new Float32Array(POSE_LEN), pLjB = new Float32Array(POSE_LEN);

    function ljSegOf(b) {
      let idx = 0;
      while (idx < LJ_CUTS.length && b >= LJ_CUTS[idx]) idx++;
      return idx;
    }

    function writeLikeJennieSegment(out, seg, b) {
      resetPose(out);
      const ph = b * pi;
      const s1 = snapWave(ph), c1 = cos(ph), s2 = sin(ph * 2), c2 = cos(ph * 2);
      const s05 = sin(ph * 0.5);
      const pop = Math.pow((1 - c2) * 0.5, 0.8);
      const bounce = Math.abs(sin(ph));
      const stepAlt = s1 >= 0 ? 1 : -1;

      switch (seg) {
        case 0: { // [0..2] 0:00-0:02.5 Intro Side-Profile Standby ("Ha, come on, it's gonna be hard")
          const nod = Math.max(0, sin((b - 0.4) * pi * 2));
          out[0] = 0.24; out[1] = 1.382 - 0.018 * nod;
          out[4] = -1.32; out[5] = 0.05;
          out[6] = 0.04 + 0.05 * nod; out[8] = -0.05;
          out[9] = 0.08 * nod - 0.03; out[10] = 0.22;
          out[12] = 0.1; out[14] = -0.22; out[15] = -0.28;
          out[17] = 0.1; out[19] = 0.22;  out[20] = -0.28;
          break;
        }
        case 1: { // [2..6] 0:02.5-0:04.8 Walk Across + Dramatic Overhead Arm-Wrap & Back-Turn
          const u = clamp((b - 2) / 4, 0, 1);
          const wrap = sin(u * pi);
          out[0] = lerp(0.24, -0.04, smooth(u));
          out[1] = 1.375 - 0.05 * pop;
          // Turn from side (-1.32) -> back (-2.75) -> 3/4 front (-0.48)
          out[4] = u < 0.55 ? lerp(-1.32, -2.75, smooth(u / 0.55)) : lerp(-2.75, -0.48 - pi * 2, smooth((u - 0.55) / 0.45));
          out[6] = 0.06; out[7] = 0.22 * wrap;
          out[9] = -0.06; out[10] = 0.42 * wrap; // glance back at mirror!
          out[12] = -0.45 - 1.55 * wrap; out[14] = -0.35 - 0.95 * wrap; out[15] = -0.55 - 0.95 * wrap;
          out[17] = -0.45 - 1.35 * wrap; out[19] = 0.35 + 0.85 * wrap;  out[20] = -0.55 - 0.85 * wrap;
          out[22] = -0.08 * bounce; out[23] = 0.13 * Math.max(0, s1); out[24] = 0.14 * s1;
          out[25] = 0.08 * bounce;  out[26] = 0.13 * Math.max(0, -s1); out[27] = -0.14 * s1;
          break;
        }
        case 2: { // [6..12] 0:04.8-0:07.5 Stutter Drum Neck-Touch & Sharp Hip-Pops
          const u = clamp((b - 6) / 6, 0, 1);
          const stut = Math.sign(s2) * Math.pow(Math.abs(s2), 0.55);
          out[0] = 0.09 * s1; out[1] = 1.355 - 0.065 * pop;
          out[4] = lerp(-0.48, -0.08, smooth(u)) + 0.18 * s1;
          out[5] = 0.18 * stut;
          out[6] = 0.07; out[7] = -0.2 * s1; out[8] = -0.16 * stut;
          out[9] = -0.05; out[10] = 0.18; out[11] = 0.12 * s1;
          // Left hand touches nape/hair, right hand low on hip!
          out[12] = -2.02; out[14] = -0.86; out[15] = -1.68;
          out[17] = -0.22; out[19] = 0.72;  out[20] = -1.35;
          out[22] = -0.11; out[23] = 0.09 * Math.max(0, s2);
          out[25] = 0.11;  out[26] = 0.09 * Math.max(0, -s2);
          break;
        }
        case 3: { // [12..18] 0:07.5-0:10.2 Wide Cargo Stance Heavy Bass Groove
          const hit = snapWave(ph);
          out[0] = 0.13 * hit; out[1] = 1.32 - 0.075 * pop;
          out[4] = -0.16 * hit; out[5] = 0.16 * hit;
          out[6] = 0.1 + 0.08 * pop; out[7] = 0.22 * hit; out[8] = -0.18 * hit;
          out[9] = 0.08 * pop - 0.04; out[10] = -0.14 * hit;
          out[12] = -0.35 - 0.18 * pop; out[14] = -0.55; out[15] = -1.05;
          out[17] = -0.35 - 0.18 * pop; out[19] = 0.55;  out[20] = -1.05;
          out[22] = -0.16; out[25] = 0.16;
          out[23] = 0.07 * Math.max(0, -s1); out[26] = 0.07 * Math.max(0, s1);
          break;
        }
        case 4: { // [18..22] 0:10.2-0:12.0 "Special edition & your AI..." (Catwalk Strut + Sternum Palm Clasp!)
          const u = clamp((b - 18) / 4, 0, 1);
          const clasp = smooth((u - 0.25) / 0.45);
          out[0] = 0.08 * s1; out[1] = 1.375 - 0.045 * pop;
          out[4] = -0.15 * s1; out[5] = 0.12 * s1;
          out[6] = 0.04; out[7] = 0.16 * s1;
          out[9] = -0.04; out[11] = 0.1 * clasp;
          out[12] = lerp(-0.35, -1.02, clasp); out[13] = -0.35 * clasp; out[14] = lerp(-0.48, -0.24, clasp); out[15] = lerp(-0.85, -1.62, clasp);
          out[17] = lerp(-0.35, -1.02, clasp); out[18] = 0.35 * clasp;  out[19] = lerp(0.48, 0.24, clasp);   out[20] = lerp(-0.85, -1.62, clasp);
          out[23] = 0.1 * Math.max(0, s1); out[24] = 0.12 * s1;
          out[26] = 0.1 * Math.max(0, -s1); out[27] = -0.12 * s1;
          break;
        }
        case 5: { // [22..26] 0:12.0-0:13.9 "...couldn't copy" (Dismissive Hand Wave Across Chest + Hip Shift)
          const u = clamp((b - 22) / 4, 0, 1);
          const wv = sin(u * pi * 2);
          out[0] = 0.14 * sin(u * pi); out[1] = 1.37 - 0.05 * pop;
          out[4] = -0.22; out[5] = 0.16;
          out[7] = 0.24; out[8] = -0.14;
          out[10] = -0.18 + 0.14 * wv;
          // Right hand waves "no-no / couldn't copy", left hand rests on hip!
          out[17] = -1.22; out[18] = 0.3 * wv; out[19] = 0.55 + 0.32 * wv; out[20] = -1.52; out[31] = 0.45 * sin(ph * 2);
          out[12] = -0.24; out[14] = -0.76; out[15] = -1.42;
          break;
        }
        case 6: { // [26..31] 0:13.9-0:16.2 "I'm leaving clues in the fitting room..." (Whisper Fingertips at Lips + Knee Lift)
          const u = clamp((b - 26) / 5, 0, 1);
          const shh = smooth((u - 0.2) / 0.4);
          out[0] = -0.08 * s05; out[1] = 1.375 - 0.045 * pop;
          out[4] = 0.18 * s05; out[5] = -0.12 * s05;
          out[6] = 0.06; out[7] = -0.16 * s05;
          out[9] = 0.05 * shh; out[11] = -0.14 * shh;
          out[12] = lerp(-0.45, -1.52, shh); out[14] = -0.45; out[15] = -1.85;
          out[17] = lerp(-0.45, -1.42, shh); out[19] = 0.52;  out[20] = -1.78;
          out[23] = u > 0.55 ? 0.16 * sin(((u - 0.55) / 0.45) * pi) : 0.07 * bounce;
          break;
        }
        case 7: { // [31..35] 0:16.2-0:18.0 "...and it's HOT TEA!" (Sassy Double W-Arm Shoulder Pop!)
          const pulse = bounce;
          out[0] = 0.12 * s1; out[1] = 1.345 - 0.065 * pop;
          out[4] = -0.2 * s1; out[5] = 0.18 * s1;
          out[6] = -0.04; out[7] = 0.22 * s1; out[8] = -0.16 * s1;
          out[9] = -0.06; out[10] = -0.15 * s1; out[11] = 0.16 * s1;
          // Both elbows tucked low, forearms & wrists flicked up in sassy 'W' pose!
          out[12] = -0.55 - 0.22 * pulse; out[14] = -0.95; out[15] = -1.82; out[28] = 0.45;
          out[17] = -0.55 - 0.22 * pulse; out[19] = 0.95;  out[20] = -1.82; out[30] = 0.45;
          out[22] = -0.09; out[25] = 0.09;
          break;
        }
        case 8: { // [35..38] 0:18.0-0:19.2 "No I'm not thinking 'bout..." (Chin-Up Hair Toss Prep)
          const u = clamp((b - 35) / 3, 0, 1);
          out[0] = -0.08 * u; out[1] = 1.36 - 0.05 * pop;
          out[4] = 0.22 * sin(u * pi); out[6] = -0.14 * sin(u * pi);
          out[9] = -0.28 * sin(u * pi); out[10] = 0.2 * sin(u * pi);
          out[12] = -0.45; out[14] = -0.62; out[15] = -0.95;
          out[17] = -0.45; out[19] = 0.62;  out[20] = -0.95;
          out[22] = -0.14 * u; out[25] = 0.14 * u;
          break;
        }
        case 9: { // [38..41] 0:19.2-0:20.6 "...NO EXES!" (ICONIC Wide Lunge + Giant Overhead 'X' Crossed Forearms!)
          const u = clamp((b - 38) / 3, 0, 1);
          const xHold = u < 0.72 ? smooth(u / 0.2) : 1 - smooth((u - 0.72) / 0.28) * 0.35;
          out[0] = -0.08; out[1] = 1.15 - 0.04 * pop;
          out[4] = 0.18; out[6] = -0.05; out[7] = -0.16; out[8] = 0.1;
          out[9] = -0.08; out[10] = -0.1;
          // Elbows raised high & wide while forearms cross sharply into an 'X' right above the crown/forehead!
          out[12] = -0.35; out[14] = lerp(-1.45, -2.35, xHold); out[16] = -1.25 * xHold;
          out[17] = -0.35; out[19] = lerp(1.45, 2.35, xHold);   out[21] = 1.25 * xHold;
          out[22] = -0.32; out[24] = 0.08;
          out[25] = 0.32;  out[27] = -0.08;
          break;
        }
        case 10: { // [41..44] 0:20.6-0:22.2 "...know they MISS ME" (Wide Lean Left + Cheek Wave)
          const wv = sin((b - 41) * pi * 2);
          out[0] = -0.15; out[1] = 1.28 - 0.04 * pop;
          out[4] = 0.18; out[5] = -0.18;
          out[6] = 0.06; out[7] = -0.18; out[8] = 0.24;
          out[9] = -0.04; out[10] = 0.14; out[11] = -0.18;
          // Left hand on hip, Right hand raised waving "miss me" near temple!
          out[12] = -0.25; out[14] = -0.78; out[15] = -1.48;
          out[17] = -1.38; out[19] = 0.88 + 0.14 * wv; out[20] = -1.58; out[31] = 0.5 * wv;
          out[22] = -0.2; out[25] = 0.2;
          break;
        }
        case 11: { // [44..48] 0:22.2-0:24.0 "Whole room spinning like it's tipsy" (Circular Ribcage & Wrist Swirl)
          const sw = (b - 44) * pi;
          out[0] = 0.12 * cos(sw); out[1] = 1.35 - 0.055 * (1 - cos(sw)) * 0.5;
          out[3] = 0.14 * sin(sw); out[4] = -0.22 * sin(sw); out[5] = 0.15 * cos(sw);
          out[6] = 0.16 * sin(sw); out[8] = -0.16 * cos(sw);
          out[9] = -0.08 * sin(sw); out[11] = 0.14 * cos(sw);
          out[12] = -0.65 + 0.25 * sin(sw); out[14] = -0.95; out[15] = -1.25; out[29] = 0.6 * cos(sw);
          out[17] = -0.65 - 0.25 * sin(sw); out[19] = 0.95;  out[20] = -1.25; out[31] = -0.6 * cos(sw);
          break;
        }
        case 12: { // [48..51] 0:24.0-0:25.4 "Don't bore us..." (ICONIC Deadpan Penguin / A-Frame Freeze!)
          const u = smooth((b - 48) / 0.35);
          out[0] = 0; out[1] = 1.384;
          out[4] = -0.12 * u; out[6] = -0.03;
          out[9] = 0.02; out[10] = 0.12 * u;
          // Straight arms angled 45 deg out from sides, flat flared wrists, total stillness!
          out[12] = -0.06; out[14] = -0.84 * u - 0.2 * (1 - u); out[15] = -0.06; out[28] = 0.65 * u;
          out[17] = -0.06; out[19] = 0.84 * u + 0.2 * (1 - u);  out[20] = -0.06; out[30] = 0.65 * u;
          out[22] = -0.03; out[25] = 0.03;
          break;
        }
        case 13: { // [51..53] 0:25.4-0:26.5 "...take us to the CHORUS!" (Wide Step + Sky Fist Punch Prep!)
          const u = smooth((b - 51) / 1.4);
          out[0] = -0.12 * u; out[1] = lerp(1.384, 1.24, u);
          out[4] = 0.26 * u; out[6] = 0.08 * u; out[7] = -0.26 * u;
          out[9] = -0.14 * u;
          // Viewer-Left arm punches high overhead; Right hand cocks at hip!
          out[12] = -2.55 * u; out[14] = -0.52; out[15] = -0.32;
          out[17] = -0.28; out[19] = 0.76; out[20] = -1.38;
          out[22] = -0.18 * u; out[25] = 0.18 * u;
          break;
        }
        case 14: { // [53..61] 0:26.5-0:30.2 CHORUS 1 DROP: "Whoooo wanna rock with JENNIE!" (Explosive Skater Sway & Cross-Punch!)
          const dir = mod(b - 53, 4) < 2 ? -1 : 1;
          const sub = mod(b - 53, 2);
          const sw = sin((sub / 2) * pi);
          out[0] = 0.24 * dir * sw;
          out[1] = 1.29 - 0.08 * pop + 0.04 * bounce;
          out[4] = -0.34 * dir * sw; out[5] = 0.14 * dir;
          out[6] = 0.14 + 0.08 * pop; out[7] = 0.38 * dir * sw; out[8] = -0.16 * dir * sw;
          out[9] = -0.06; out[10] = -0.22 * dir * sw;
          // Driving cross-body rock punch + opposite trailing arm!
          if (dir < 0) {
            out[17] = -1.35; out[18] = 0.45 * sw; out[19] = 0.35; out[20] = -1.15;
            out[12] = 0.25;  out[14] = -1.25 - 0.3 * sw; out[15] = -0.45;
            out[25] = 0.24 * sw; out[26] = 0.22 * sw; out[27] = 0.16 * sw;
            out[22] = -0.14;
          } else {
            out[12] = -1.35; out[13] = -0.45 * sw; out[14] = -0.35; out[15] = -1.15;
            out[17] = 0.25;  out[19] = 1.25 + 0.3 * sw;  out[20] = -0.45;
            out[22] = -0.24 * sw; out[23] = 0.22 * sw; out[24] = 0.16 * sw;
            out[25] = 0.14;
          }
          break;
        }
        case 15: { // [61..65] 0:30.2-0:32.1 "Keep your HAIR DONE..." (High Side Leg Kick + Hair Sweep!)
          const u = mod(b - 61, 2) / 2;
          const side = b < 63 ? -1 : 1;
          const kick = sin(u * pi);
          out[0] = -0.1 * side * kick; out[1] = 1.35 + 0.04 * kick;
          out[4] = -0.25 * side * kick; out[6] = -0.08 * kick; out[8] = 0.24 * side * kick;
          // One hand sweeps behind hair crown, other flares wide for balance!
          out[12] = side < 0 ? -0.35 : -2.05; out[14] = side < 0 ? -1.65 : -0.88; out[15] = side < 0 ? -0.35 : -1.58;
          out[17] = side > 0 ? -0.35 : -2.05; out[19] = side > 0 ? 1.65 : 0.88;   out[20] = side > 0 ? -0.35 : -1.58;
          out[36] = kick * 0.85;
          out[38] = side < 0 ? -0.95 * kick : -0.06; out[39] = side < 0 ? -0.68 * kick : -0.08; out[40] = 0.12;
          out[41] = side > 0 ? -0.95 * kick : -0.06; out[42] = side > 0 ? 0.68 * kick : 0.08;   out[43] = 0.12;
          break;
        }
        case 16: { // [65..69] 0:32.1-0:33.9 "...NAILS DONE, like Jennie!" (Knee-Hop + Show Nails in Front!)
          const nails = b >= 67;
          out[0] = 0.12 * s1; out[1] = 1.36 + 0.04 * bounce - 0.05 * pop;
          out[4] = -0.2 * s1; out[5] = 0.15 * s1;
          out[7] = 0.2 * s1; out[11] = 0.14 * s1;
          if (!nails) {
            out[12] = -0.45; out[14] = -2.15; out[15] = -0.55;
            out[17] = -1.25; out[19] = 0.85;  out[20] = -1.45;
            out[23] = 0.24 * bounce; out[24] = 0.14 * bounce;
          } else {
            // Both hands flick out at chest level showing off manicured nails!
            out[12] = -1.25; out[14] = -0.58; out[15] = -1.45; out[28] = 0.65;
            out[17] = -1.25; out[19] = 0.58;  out[20] = -1.45; out[30] = 0.65;
            out[26] = 0.16 * bounce;
          }
          break;
        }
        case 17: { // [69..72] 0:33.9-0:35.2 "Got 'em obsessed — Like, like, like..." (Triple Staccato Knee/Hip Pop)
          const st = Math.abs(s2);
          out[0] = 0.1 * s1; out[1] = 1.33 - 0.07 * st;
          out[4] = -0.24 * s1; out[5] = 0.2 * s1;
          out[6] = 0.1; out[7] = 0.26 * s1;
          out[12] = -0.65 - 0.35 * st; out[14] = -0.72; out[15] = -1.35;
          out[17] = -0.65 - 0.35 * st; out[19] = 0.72;  out[20] = -1.35;
          out[22] = -0.12; out[25] = 0.12;
          out[23] = 0.12 * Math.max(0, s2); out[26] = 0.12 * Math.max(0, -s2);
          break;
        }
        case 18: { // [72..75] 0:35.2-0:36.6 "...JENNIE, JENNIE!" (ICONIC RIGHT-ARM 90° VERTICAL BICEP FLEX POSE!)
          const flexPump = Math.abs(sin((b - 72) * pi * 2));
          out[0] = -0.09; out[1] = 1.35 - 0.035 * flexPump;
          out[4] = 0.22; out[5] = -0.18;
          out[6] = -0.05; out[7] = -0.22; out[8] = 0.16;
          out[9] = -0.05; out[10] = -0.24; out[11] = -0.18;
          // Viewer-Left hand planted on hip (elbZ = +1.35); Viewer-Right upper arm horizontal (armZ = 1.56) + forearm flexed vertically UP (elbZ = +1.76)!
          out[12] = -0.12; out[14] = -0.72; out[15] = -0.45; out[16] = 1.35;
          out[17] = -0.08; out[19] = 1.56;  out[20] = -0.18; out[21] = 1.72 + 0.22 * flexPump; out[31] = 0.45;
          out[22] = -0.1; out[25] = 0.12; out[26] = 0.06 * flexPump;
          break;
        }
        case 19: { // [75..86] 0:36.6-0:41.5 VIRAL HOOK: "I think I really like JENNIE / Haters don't really like JENNIE / Never ever be!"
          const local = b - 75;
          if (local < 8.5) {
            // Iconic Horizontal-Elbow Double Chest-Point Groove + Swiveling Knee Steps!
            const tap = Math.abs(s2);
            const sw = s1;
            out[0] = 0.13 * sw; out[1] = 1.335 - 0.065 * pop;
            out[4] = -0.24 * sw; out[5] = 0.16 * sw;
            out[6] = 0.06 + 0.05 * tap; out[7] = 0.26 * sw; out[8] = -0.14 * sw;
            out[9] = -0.04; out[10] = -0.16 * sw; out[11] = 0.12 * sw;
            // Both elbows raised horizontally out at shoulder height, forearms folded flat inward pointing right at chest!
            out[12] = -0.14; out[14] = -1.58; out[15] = -2.06 - 0.18 * tap; out[16] = -0.18;
            out[17] = -0.14; out[19] = 1.58;  out[20] = -2.06 - 0.18 * tap; out[21] = 0.18;
            out[22] = -0.22 + 0.06 * sw; out[23] = 0.13 * Math.max(0, sw); out[24] = 0.12 * sw;
            out[25] = 0.22 + 0.06 * sw;  out[26] = 0.13 * Math.max(0, -sw); out[27] = -0.12 * sw;
          } else {
            // "Never ever be!" — Crisp forearm X-cross in front of chest + windup!
            const u = (local - 8.5) / 2.5;
            out[1] = 1.32 - 0.06 * pop; out[6] = 0.1;
            out[12] = -1.25; out[13] = -0.55; out[14] = -0.35; out[15] = -1.65;
            out[17] = -1.25; out[18] = 0.55;  out[19] = 0.35;  out[20] = -1.65;
            out[22] = -0.14 * sin(u * pi); out[25] = 0.14 * sin(u * pi);
          }
          break;
        }
        case 20: { // [86..92] 0:41.5-0:44.3 "But have you ever met JENNIE x4" (Explosive Jumping Pony-Kicks!)
          const kick = s1;
          out[0] = 0.18 * kick; out[1] = 1.36 + 0.075 * bounce - 0.05 * pop;
          out[4] = -0.28 * kick; out[6] = 0.08; out[7] = 0.3 * kick;
          out[12] = -0.45 - 0.35 * bounce; out[14] = -1.55 - 0.45 * Math.max(0, -kick); out[15] = -0.85;
          out[17] = -0.45 - 0.35 * bounce; out[19] = 1.55 + 0.45 * Math.max(0, kick);   out[20] = -0.85;
          out[22] = -0.16 * Math.max(0, -kick); out[23] = 0.24 * Math.max(0, -kick); out[24] = 0.2 * Math.max(0, -kick);
          out[25] = 0.16 * Math.max(0, kick);   out[26] = 0.24 * Math.max(0, kick);   out[27] = 0.2 * Math.max(0, kick);
          break;
        }
        case 21: { // [92..100] 0:44.3-0:48.0 "It's Jennie, Jennie, Jennie, Jennie!" (Quarter-Turn Hip-Tick Groove!)
          const qTurn = b < 96 ? 0.38 : -0.38;
          const tick = Math.sign(s2) * Math.pow(Math.abs(s2), 0.6);
          out[0] = 0.11 * s05; out[1] = 1.35 - 0.06 * pop;
          out[4] = qTurn + 0.14 * tick; out[5] = 0.2 * tick;
          out[6] = 0.06; out[7] = -qTurn * 0.55; out[8] = -0.18 * tick;
          out[9] = -0.04; out[10] = -qTurn * 0.45;
          out[12] = -0.65; out[14] = -0.68; out[15] = -1.45 - 0.2 * bounce;
          out[17] = -0.65; out[19] = 0.68;  out[20] = -1.45 - 0.2 * bounce;
          out[23] = 0.11 * Math.max(0, s1); out[26] = 0.11 * Math.max(0, -s1);
          break;
        }
        case 22: { // [100..104] 0:48.0-0:49.9 "But have you ever met..." (Egyptian Horizontal Flat-Palm Chin Glide!)
          const iso = snapWave(ph);
          out[0] = 0.1 * iso; out[1] = 1.365 - 0.04 * pop;
          out[4] = -0.2 * iso; out[7] = 0.2 * iso; out[8] = -0.2 * iso;
          out[10] = -0.15 * iso; out[11] = 0.24 * iso;
          // Viewer-Left elbow high horizontal under chin; Viewer-Right arm extended horizontal with flat wrist!
          out[12] = -1.35; out[14] = -1.35; out[15] = -1.62; out[28] = 0.85;
          out[17] = -0.25; out[19] = 1.48;  out[20] = -0.25; out[30] = 0.95;
          break;
        }
        case 23: { // [104..108] 0:49.9-0:51.7 Sassy Single Index-Finger Up + Hand-on-Hip Sway!
          out[0] = -0.12 * s1; out[1] = 1.36 - 0.05 * pop;
          out[4] = 0.22 * s1; out[5] = -0.2 * s1;
          out[7] = -0.2 * s1; out[8] = 0.18 * s1;
          out[9] = -0.05; out[11] = 0.16 * s1;
          // Viewer-Left hand on hip; Viewer-Right hand raised pointing index finger up beside cheek!
          out[12] = -0.25; out[14] = -0.78; out[15] = -1.48;
          out[17] = -1.35; out[19] = 0.72;  out[20] = -1.68; out[30] = -0.25;
          out[22] = -0.1; out[25] = 0.1;
          break;
        }
        case 24: { // [108..114] 0:51.7-0:54.5 Low Knee-Knock Swivel -> Double Index-Fingers Up!
          if (b < 111) {
            // Low knee-knock swivel, hands pointing down between knees!
            out[0] = 0.12 * s1; out[1] = 1.18 - 0.06 * pop;
            out[6] = 0.34; out[7] = 0.25 * s1;
            out[9] = -0.22;
            out[12] = -0.68; out[14] = -0.22; out[15] = -0.35;
            out[17] = -0.68; out[19] = 0.22;  out[20] = -0.35;
            out[22] = -0.15; out[25] = 0.15;
          } else {
            // Double Index-Fingers Up at shoulders!
            out[0] = 0.08 * s1; out[1] = 1.37 - 0.045 * pop;
            out[5] = 0.16 * s1; out[8] = -0.14 * s1;
            out[12] = -1.28; out[14] = -0.68; out[15] = -1.65;
            out[17] = -1.28; out[19] = 0.68;  out[20] = -1.65;
          }
          break;
        }
        case 25: { // [114..118] 0:54.5-0:56.3 Shoulder Shimmy Transition into Rap
          const sh = sin(ph * 3);
          out[0] = 0.1 * s05; out[1] = 1.355 - 0.05 * pop;
          out[4] = -0.22 * s05; out[6] = 0.08; out[7] = 0.22 * sh; out[8] = -0.12 * sh;
          out[12] = -0.45; out[14] = -0.62; out[15] = -1.15;
          out[17] = -0.45; out[19] = 0.62;  out[20] = -1.15;
          out[22] = -0.14; out[25] = 0.14;
          break;
        }
        case 26: { // [118..123] 0:56.3-0:58.7 RAP: "Circus / Pose once..." (Wide Stance High-Elbow Collarbone Hits!)
          const hit = Math.abs(s2);
          out[0] = 0.16 * s1; out[1] = 1.24 - 0.07 * hit;
          out[4] = -0.24 * s1; out[6] = 0.12 - 0.1 * hit; out[7] = 0.28 * s1;
          out[9] = -0.06; out[10] = -0.18 * s1;
          out[12] = -0.95; out[14] = -1.48; out[15] = -1.85;
          out[17] = -0.95; out[19] = 1.48;  out[20] = -1.85;
          out[22] = -0.21; out[25] = 0.21;
          break;
        }
        case 27: { // [123..127] 0:58.7-1:00.5 "...make a MOSHPIT!" (Right Arm Vertical Sky-Reach + Hip Groove!)
          const u = clamp((b - 123) / 4, 0, 1);
          out[0] = 0.08 * s1; out[1] = 1.36 - 0.055 * pop;
          out[4] = -0.18 * s1; out[5] = 0.18 * s1;
          out[6] = -0.06; out[8] = -0.16 * s1;
          // Viewer-Right arm reaches straight vertically to the ceiling!
          out[17] = -0.18; out[19] = 2.78; out[20] = -0.12;
          out[12] = -0.55 - 0.25 * sin(u * pi); out[14] = -0.75; out[15] = -1.25;
          out[22] = -0.09; out[25] = 0.09;
          break;
        }
        case 28: { // [127..131] 1:00.5-1:02.4 "Deal with me 'cause I'm priceless" (Sharp Hair-Whip Torso Twist)
          const wh = snapWave(ph);
          out[0] = 0.12 * wh; out[1] = 1.34 - 0.06 * pop;
          out[4] = -0.36 * wh; out[6] = 0.14; out[7] = 0.42 * wh;
          out[9] = -0.18 * wh; out[10] = -0.35 * wh; out[11] = 0.2 * wh;
          out[12] = -0.65; out[14] = -0.85; out[15] = -1.35;
          out[17] = -1.55; out[19] = 0.85;  out[20] = -1.55;
          break;
        }
        case 29: { // [131..135] 1:02.4-1:04.2 "Celeb in my D-N-A!" (ICONIC DRAMATIC MATRIX BACK-ARCH at 1:03!)
          const u = clamp((b - 131) / 4, 0, 1);
          const arch = sin(Math.min(1, u * 1.15) * pi);
          out[0] = -0.14 * arch; out[1] = 1.34 - 0.16 * arch;
          out[4] = -0.35 * arch; out[5] = -0.22 * arch;
          // Deep dramatic backward + side spine arch!
          out[6] = -0.52 * arch; out[7] = 0.28 * arch; out[8] = 0.34 * arch;
          out[9] = -0.24 * arch; out[11] = 0.22 * arch;
          out[12] = -1.85 * arch - 0.4 * (1 - arch); out[14] = -1.35; out[15] = -0.65;
          out[17] = -2.15 * arch - 0.4 * (1 - arch); out[19] = 1.75;  out[20] = -0.45;
          out[22] = -0.16; out[24] = 0.14 * arch;
          out[25] = 0.18;  out[27] = -0.12 * arch;
          break;
        }
        case 30: { // [135..139] 1:04.2-1:06.0 "Get, get, OUT OF MY WAY!" (Sharp Double Hand Brush-Aside!)
          const br = snapWave(ph);
          out[0] = 0.12 * br; out[1] = 1.34 - 0.06 * pop;
          out[4] = -0.28 * br; out[6] = 0.08; out[7] = 0.34 * br;
          out[12] = -1.18; out[13] = 0.48 * br; out[14] = -0.78; out[15] = -1.25;
          out[17] = -1.18; out[18] = 0.48 * br; out[19] = 0.78;  out[20] = -1.25;
          out[23] = 0.12 * Math.max(0, br); out[26] = 0.12 * Math.max(0, -br);
          break;
        }
        case 31: { // [139..144] 1:06.0-1:08.3 Overhead Jump-Squat -> Slam into Ultra-Wide Power Stance!
          const u = clamp((b - 139) / 5, 0, 1);
          if (u < 0.45) {
            const j = sin((u / 0.45) * pi);
            out[1] = 1.32 + 0.16 * j;
            out[12] = -0.35; out[14] = -2.38; out[15] = -0.45;
            out[17] = -0.35; out[19] = 2.38;  out[20] = -0.45;
            out[23] = 0.2 * j; out[26] = 0.2 * j;
          } else {
            const w = smooth((u - 0.45) / 0.35);
            out[1] = lerp(1.32, 1.16, w) - 0.05 * pop;
            out[6] = 0.16 * w;
            out[12] = -0.55; out[14] = -0.58; out[15] = -0.95;
            out[17] = -0.55; out[19] = 0.58;  out[20] = -0.95;
            out[22] = -0.23 * w; out[25] = 0.23 * w;
          }
          break;
        }
        case 32: { // [144..151] 1:08.3-1:11.5 Wide-Stance Chest Pops + Explosive 360° Head/Hair Whip (1:10)!
          const local = b - 144;
          const whip = local >= 4.2 ? sin(clamp((local - 4.2) / 2.2, 0, 1) * pi) : 0;
          out[0] = 0.08 * s1; out[1] = 1.16 - 0.065 * pop;
          out[4] = -0.16 * s1; out[6] = 0.14 - 0.26 * whip; out[7] = 0.22 * s1;
          // Big dramatic circular head/hair whip at 1:10!
          out[9] = -0.38 * whip + 0.1 * pop;
          out[10] = 0.42 * sin(local * pi);
          out[11] = 0.32 * cos(local * pi) * whip;
          out[12] = -0.48 - 0.2 * pop; out[14] = -0.52; out[15] = -0.85;
          out[17] = -0.48 - 0.2 * pop; out[19] = 0.52;  out[20] = -0.85;
          out[22] = -0.23; out[25] = 0.23;
          break;
        }
        case 33: { // [151..159] 1:11.5-1:15.2 "Keep shading / Paved the way / Crave it!" (ICONIC Wide-Stance Deep Right Lean!)
          const local = b - 151;
          const shade = local < 3.5 ? sin((local / 3.5) * pi) : 0;
          out[0] = 0.14; out[1] = 1.18 - 0.045 * pop;
          out[4] = -0.22; out[5] = 0.22;
          // Deep cool 28-deg lean to Viewer-Right while Left leg stretches straight!
          out[6] = -0.08; out[7] = 0.24; out[8] = -0.34;
          out[9] = -0.08; out[10] = -0.18; out[11] = 0.2;
          // Left hand on hip; Right hand shades brow ("Keep shading" 1:12) then sweeps torso ("Absoluted / Crave it" 1:14)!
          out[12] = -0.24; out[14] = -0.78; out[15] = -1.48;
          if (shade > 0.15) {
            out[17] = -1.85; out[19] = 0.88; out[20] = -1.78; // Shading forehead!
          } else {
            out[17] = -0.85 - 0.35 * bounce; out[19] = 0.62; out[20] = -1.35;
          }
          out[22] = -0.24; out[25] = 0.22;
          break;
        }
        case 34: { // [159..166] 1:15.2-1:18.0 "Yes I'm guilty — 잘난 게 죄니" (Both Hands on Hips Wide Attitude Pose!)
          out[0] = 0.08 * s05; out[1] = 1.24 - 0.04 * pop;
          out[4] = -0.18; out[5] = 0.18 * s1;
          out[6] = -0.04; out[7] = 0.18; out[8] = -0.16 * s1;
          out[9] = -0.06; out[10] = -0.16; out[11] = 0.16 * s1;
          out[12] = -0.24; out[14] = -0.82; out[15] = -1.52;
          out[17] = -0.24; out[19] = 0.82;  out[20] = -1.52;
          out[22] = -0.21; out[25] = 0.21;
          break;
        }
        case 35: { // [166..175] 1:18.0-1:22.2 CHORUS 2 DROP: ICONIC HANDS-BEHIND-HEAD DEEP OPEN-KNEE SQUAT BOUNCE!
          const bnc = Math.pow((1 - cos(ph * 2)) * 0.5, 0.7);
          out[0] = 0.08 * s1;
          out[1] = 0.96 - 0.08 * bnc;
          out[4] = -0.14 * s1; out[5] = 0.12 * s1;
          out[6] = 0.06 + 0.05 * bnc; out[7] = 0.16 * s1; out[8] = -0.1 * s1;
          out[9] = -0.08; out[11] = 0.12 * s1;
          // Elbows flared wide & up (armZ = +-1.95) while elbZ (+-2.22) clasps both hands cleanly behind head/crown!
          out[12] = 0.18; out[14] = -1.95; out[15] = 0.25; out[16] = -2.22;
          out[17] = 0.18; out[19] = 1.95;  out[20] = 0.25; out[21] = 2.22;
          // Wide splayed-knee butterfly squat!
          out[36] = 0.92; out[37] = 1;
          out[38] = -1.08 - 0.14 * bnc; out[39] = -0.58; out[40] = 1.56 + 0.16 * bnc;
          out[41] = -1.08 - 0.14 * bnc; out[42] = 0.58;  out[43] = 1.56 + 0.16 * bnc;
          break;
        }
        case 36: { // [175..183] 1:22.2-1:25.9 Hair-Whip Rise + Wide Lunge Slide + High Knee Hop!
          const local = b - 175;
          if (local < 4) {
            const side = local < 2 ? -1 : 1;
            out[0] = 0.22 * side * bounce; out[1] = 1.24 - 0.06 * pop;
            out[4] = -0.32 * side; out[6] = 0.12; out[7] = 0.36 * side;
            out[9] = -0.18; out[10] = -0.28 * side;
            out[12] = -0.45; out[14] = -1.45; out[15] = -0.65;
            out[17] = -0.45; out[19] = 1.45;  out[20] = -0.65;
            out[22] = -0.2; out[25] = 0.2;
          } else {
            // High athletic knee-drive hop ("obsessed like Jennie" 1:25)!
            const k = bounce;
            out[1] = 1.36 + 0.06 * k; out[6] = 0.1;
            out[12] = -1.25; out[14] = -0.75; out[15] = -1.35;
            out[17] = -0.65; out[19] = 1.45;  out[20] = -0.95;
            out[23] = 0.28 * Math.max(0, s1); out[24] = 0.18 * Math.max(0, s1);
            out[26] = 0.28 * Math.max(0, -s1); out[27] = 0.18 * Math.max(0, -s1);
          }
          break;
        }
        case 37: { // [183..191] 1:25.9-1:29.6 Smooth 360° Idol Spin + "Like, like, like" Hip Groove!
          const local = b - 183;
          if (local < 3) {
            const u = smooth(local / 3);
            out[1] = 1.375; out[4] = u * pi * 2;
            out[12] = -0.45; out[14] = -1.65; out[15] = -0.65;
            out[17] = -0.45; out[19] = 1.65;  out[20] = -0.65;
            out[26] = 0.15 * sin(u * pi);
          } else {
            out[0] = 0.12 * s1; out[1] = 1.33 - 0.065 * pop;
            out[4] = -0.22 * s1; out[5] = 0.18 * s1;
            out[12] = -0.65; out[14] = -0.75; out[15] = -1.35;
            out[17] = -0.65; out[19] = 0.75;  out[20] = -1.35;
            out[22] = -0.14; out[25] = 0.14;
          }
          break;
        }
        case 38: { // [191..200] 1:29.6-1:34.2 Chorus 2 Chest-Point Groove -> Hands-Behind-Head Sensual S-Roll (1:32)!
          const local = b - 191;
          if (local < 5.2) {
            const tap = Math.abs(s2);
            out[0] = 0.11 * s1; out[1] = 1.34 - 0.06 * pop;
            out[4] = -0.2 * s1; out[5] = 0.16 * s1;
            out[12] = -0.14; out[14] = -1.58; out[15] = -2.06 - 0.16 * tap; out[16] = -0.18;
            out[17] = -0.14; out[19] = 1.58;  out[20] = -2.06 - 0.16 * tap; out[21] = 0.18;
            out[23] = 0.11 * Math.max(0, s1); out[26] = 0.11 * Math.max(0, -s1);
          } else {
            // 1:32 Hands clasped behind head + Standing S-Line Body Roll!
            const wv = (local - 5.2) * pi;
            out[0] = 0.12 * sin(wv); out[1] = 1.35 - 0.05 * (1 - cos(wv)) * 0.5;
            out[3] = -0.16 * cos(wv); out[5] = 0.18 * sin(wv);
            out[6] = 0.2 * sin(wv); out[8] = -0.16 * sin(wv);
            out[12] = 0.18; out[14] = -1.95; out[15] = 0.25; out[16] = -2.22;
            out[17] = 0.18; out[19] = 1.95;  out[20] = 0.25; out[21] = 2.22;
          }
          break;
        }
        case 39: { // [200..213] 1:34.2-1:40.0 "Jennie, Jennie, Jennie, Jennie!" Runway Hip-Isolation Walk
          const tick = Math.sign(s2) * Math.pow(Math.abs(s2), 0.65);
          const turn = b >= 206 && b < 210 ? 0.35 : -0.2;
          out[0] = 0.1 * s05; out[1] = 1.365 - 0.05 * pop;
          out[4] = turn + 0.16 * s1; out[5] = 0.22 * tick;
          out[6] = 0.04; out[7] = -turn * 0.6; out[8] = -0.18 * tick;
          out[9] = -0.04; out[11] = 0.12 * s1;
          const brush = b >= 203 && b < 206;
          out[12] = brush ? 0.15 : -0.12; out[14] = brush ? -1.85 : -0.72; out[16] = brush ? -2.05 : 1.35;
          out[17] = -0.12; out[19] = 0.72; out[21] = -1.35;
          out[23] = 0.1 * Math.max(0, s1); out[26] = 0.1 * Math.max(0, -s1);
          break;
        }
        case 40: { // [213..218] 1:40.0-1:42.5 OUTRO DROP: LEGENDARY 1:41 DEEP HORSE-SQUAT DIAGONAL SKY-POINT!
          const u = smooth((b - 213) / 0.6);
          const pulse = Math.abs(s2) * 0.035;
          out[0] = 0.04;
          out[1] = lerp(1.34, 0.98 - pulse, u);
          out[4] = -0.14 * u; out[5] = 0.1 * u;
          out[6] = 0.05; out[7] = 0.18 * u; out[8] = -0.16 * u;
          out[9] = -0.12 * u; out[10] = -0.16 * u; out[11] = 0.14 * u;
          // Viewer-Left hand planted on hip/waist; Viewer-Right arm shooting straight diagonally 45° to the sky!
          out[12] = -0.1; out[14] = -0.74; out[15] = -0.35; out[16] = 1.38 * u;
          out[17] = -0.12; out[19] = lerp(0.8, 2.38, u); out[20] = -0.04; out[30] = 0.25;
          // Wide splayed-knee horse-stance squat!
          out[36] = 0.9 * u; out[37] = u;
          out[38] = -1.04 * u; out[39] = -0.56 * u; out[40] = 1.48 * u;
          out[41] = -1.04 * u; out[42] = 0.56 * u;  out[43] = 1.48 * u;
          break;
        }
        case 41: { // [218..230] 1:42.5-1:48.0 Aggressive Cross-Step Forearm Slash + Walk-Up + Explosive 360° Hair-Whip!
          const local = b - 218;
          if (local < 6) {
            const sl = snapWave(ph);
            out[0] = 0.2 * sl; out[1] = 1.24 - 0.07 * pop;
            out[4] = -0.35 * sl; out[6] = 0.14; out[7] = 0.42 * sl;
            out[12] = -0.95; out[13] = -0.45 * sl; out[14] = -1.35; out[15] = -1.55;
            out[17] = -0.95; out[18] = -0.45 * sl; out[19] = 1.35;  out[20] = -1.55;
            out[22] = -0.18; out[23] = 0.18 * Math.max(0, sl); out[24] = 0.2 * sl;
            out[25] = 0.18;  out[26] = 0.18 * Math.max(0, -sl); out[27] = -0.2 * sl;
          } else if (local < 9) {
            // Fierce front runway walk toward camera (1:45-1:46)!
            out[1] = 1.375 - 0.045 * pop; out[2] = 0.08 * ((local - 6) / 3);
            out[5] = 0.16 * s1; out[8] = -0.14 * s1;
            out[12] = 0.15 * s1; out[14] = -0.32; out[15] = -0.45;
            out[17] = -0.15 * s1; out[19] = 0.32; out[20] = -0.45;
            out[23] = 0.12 * Math.max(0, s1); out[26] = 0.12 * Math.max(0, -s1);
          } else {
            // Explosive 360° wide-stance hair-whip spin (1:47)!
            const u = smooth((local - 9) / 3);
            out[1] = 1.26; out[4] = u * pi * 2;
            out[6] = 0.16; out[9] = -0.22 * sin(u * pi);
            out[12] = -0.45; out[14] = -1.75; out[15] = -0.45;
            out[17] = -0.45; out[19] = 1.75;  out[20] = -0.45;
            out[22] = -0.2; out[25] = 0.2;
          }
          break;
        }
        case 42: { // [230..248] 1:48.0-1:56.4 PHONK BEAT-DROP: ULTRA-HARD WIDE-STANCE DANCE BREAK!
          const local = b - 230;
          const subMode = Math.floor(local / 6); // 0: Overhead Pumps, 1: Diagonal Full-Body Slashes, 2: Rapid Hip/Chest Hits!
          const pump = Math.pow((1 - c2) * 0.5, 0.65);
          out[0] = 0.16 * s1;
          out[1] = 1.13 - 0.085 * pump; // Low powerful hip-hop wide stance!
          out[4] = -0.26 * s1; out[5] = 0.18 * s1;
          out[6] = 0.14 + 0.08 * pump; out[7] = 0.34 * s1; out[8] = -0.2 * s1;
          out[9] = -0.1 + 0.14 * pump; out[10] = -0.2 * s1;
          out[22] = -0.24; out[25] = 0.24;
          if (subMode === 0) {
            // 1:48-1:50 Double Overhead Power Pumps!
            out[12] = -1.85 - 0.55 * bounce; out[14] = -1.35; out[15] = -1.25;
            out[17] = -1.85 - 0.55 * bounce; out[19] = 1.35;  out[20] = -1.25;
          } else if (subMode === 1) {
            // 1:51-1:53 Full-Body Diagonal Arm Slashes!
            out[12] = -0.65 - 0.55 * Math.max(0, -s1); out[14] = -1.85 * Math.max(0.25, -s1 + 0.6); out[15] = -0.45;
            out[17] = -0.65 - 0.55 * Math.max(0, s1);  out[19] = 1.85 * Math.max(0.25, s1 + 0.6);   out[20] = -0.45;
            out[23] = 0.14 * Math.max(0, s1); out[26] = 0.14 * Math.max(0, -s1);
          } else {
            // 1:54-1:56 Rapid Knee-Drives & Shoulder/Chest Isolations!
            out[12] = -0.85; out[14] = -0.95 - 0.45 * bounce; out[15] = -1.45;
            out[17] = -0.85; out[19] = 0.95 + 0.45 * bounce;  out[20] = -1.45;
            out[23] = 0.2 * Math.max(0, s2); out[26] = 0.2 * Math.max(0, -s2);
          }
          break;
        }
        case 43: { // [248..256] 1:56.4-1:59.8 "But have you ever met Jennie?" (Wide-Stance Over-Shoulder Hip-Lock!)
          const pulse = Math.abs(s2) * 0.05;
          out[0] = -0.16; out[1] = 1.19 - pulse;
          out[4] = -0.42; out[5] = -0.22;
          out[6] = 0.1; out[7] = 0.44; out[8] = 0.24;
          out[9] = -0.06; out[10] = 0.26; out[11] = -0.14;
          // Left hand braces thigh; Right wrist dangles gracefully at hip/side (exact 1:57-1:58 mirror pose!)
          out[12] = -0.45; out[14] = -0.52; out[15] = -0.85;
          out[17] = -0.35; out[19] = 0.88;  out[20] = -0.95; out[30] = 0.65;
          out[22] = -0.24; out[25] = 0.24;
          break;
        }
        default: { // [256..] 1:59.8-2:03.0 "It's Jennie, Jennie, Jennie, Jennie" (Cool Runway Walk-Off & Final Pose!)
          const local = clamp(b - 256, 0, 6);
          if (local < 4) {
            out[0] = 0.06 * s1; out[1] = 1.38 - 0.04 * pop;
            out[4] = -0.14 * s1; out[5] = 0.16 * s1;
            out[7] = 0.16 * s1; out[8] = -0.14 * s1;
            out[9] = -0.03; out[11] = 0.1 * s1;
            out[12] = -0.22; out[14] = -0.38; out[15] = -0.55;
            out[17] = -0.28; out[19] = 0.68;  out[20] = -1.28;
            out[23] = 0.11 * Math.max(0, s1); out[26] = 0.11 * Math.max(0, -s1);
          } else {
            // Final Ending Fairy Attitude Freeze!
            const u = smooth((local - 4) / 0.8);
            out[0] = 0.06 * u; out[1] = 1.378;
            out[4] = -0.24 * u; out[5] = 0.18 * u;
            out[6] = -0.04 * u; out[7] = 0.24 * u; out[8] = -0.16 * u;
            out[9] = -0.06 * u; out[10] = -0.18 * u; out[11] = 0.15 * u;
            out[12] = -0.24; out[14] = -0.78; out[15] = -1.48;
            out[17] = -0.2;  out[19] = 0.34;  out[20] = -0.35;
            out[22] = 0.04 * u; out[24] = 0.12 * u;
          }
          break;
        }
      }
    }

    function writeLikeJennieChoreo(out, rawBeat) {
      const b = clamp(rawBeat, 0, 263);
      const seg = ljSegOf(b);
      // Smooth C1 crossfade (+/- 0.22 beats) across every single one of the 44 section cuts!
      const prevCut = seg > 0 ? LJ_CUTS[seg - 1] : -99;
      const nextCut = seg < LJ_CUTS.length ? LJ_CUTS[seg] : 9999;
      if (b - prevCut < 0.24 && seg > 0) {
        writeLikeJennieSegment(pLjA, seg - 1, b);
        writeLikeJennieSegment(pLjB, seg, b);
        blendPose(out, pLjA, pLjB, 0.5 + (b - prevCut) / 0.48);
      } else if (nextCut - b < 0.24 && seg + 1 <= LJ_CUTS.length) {
        writeLikeJennieSegment(pLjA, seg, b);
        writeLikeJennieSegment(pLjB, seg + 1, b);
        blendPose(out, pLjA, pLjB, 0.5 - (nextCut - b) / 0.48);
      } else {
        writeLikeJennieSegment(out, seg, b);
      }
      return seg;
    }

    // 4-Beat Exclusive "like JENNIE" Finish Showcase (Overhead X-Crown -> 360° Hair-Whip Kick -> 1:41 Sky-Point Squat -> Iconic Bicep-Flex Freeze!)
    function writeLikeJennieFinish(out, el, bpm = 130) {
      resetPose(out);
      const b = clamp(el, 0, 4);
      if (b < 1) {
        // Beat 1: Giant Overhead 'X' Crown Slash in Wide Stance ("NO EXES!")
        const u = smooth(b);
        out[1] = lerp(1.36, 1.18, u);
        out[6] = -0.06 * u;
        out[12] = -0.35 * u; out[14] = lerp(-0.5, -2.35, u); out[16] = -1.25 * u;
        out[17] = -0.35 * u; out[19] = lerp(0.5, 2.35, u);   out[21] = 1.25 * u;
        out[22] = -0.28 * u; out[25] = 0.28 * u;
      } else if (b < 2) {
        // Beat 2: Explosive 360° Hair-Whip Spin + High Side Kick ("HAIR DONE NAILS DONE!")
        const u = b - 1;
        const arc = sin(u * pi);
        out[1] = 1.37 + 0.06 * arc;
        out[4] = smooth(u) * pi * 2;
        out[9] = -0.2 * arc;
        out[12] = 0.15; out[14] = -1.92; out[16] = -2.1;
        out[17] = -0.25; out[19] = 1.75; out[20] = -0.25;
        out[36] = arc * 0.85;
        out[38] = -0.06; out[39] = -0.08; out[40] = 0.12;
        out[41] = -0.98 * arc; out[42] = 0.68 * arc; out[43] = 0.12;
      } else if (b < 3) {
        // Beat 3: Deep Horse-Stance Squat + Diagonal 45° Sky-Point ("LIKE JENNIE!" 1:41 Pose)
        const u = smooth((b - 2) / 0.45);
        out[1] = lerp(1.34, 0.98, u);
        out[4] = -0.14 * u; out[6] = 0.05; out[7] = 0.18 * u; out[8] = -0.16 * u;
        out[9] = -0.12 * u; out[10] = -0.16 * u; out[11] = 0.14 * u;
        out[12] = -0.1; out[14] = -0.74; out[15] = -0.35; out[16] = 1.38 * u;
        out[17] = -0.12; out[19] = lerp(1.1, 2.38, u); out[20] = -0.04;
        out[36] = 0.9 * u; out[37] = u;
        out[38] = -1.04 * u; out[39] = -0.56 * u; out[40] = 1.48 * u;
        out[41] = -1.04 * u; out[42] = 0.56 * u;  out[43] = 1.48 * u;
      } else {
        // Beat 4: Stage Flash + Signature Jennie 90° Vertical Bicep-Flex Freeze (0:35 Pose)!
        const u = smooth((b - 3) / 0.24);
        const shimmer = sin((b - 3) * pi * 2) * 0.015;
        out[0] = lerp(0.04, -0.09, u);
        out[1] = lerp(0.98, 1.35 + shimmer, u);
        out[4] = lerp(-0.14, 0.22, u); out[5] = lerp(0.1, -0.18, u);
        out[6] = -0.05; out[7] = lerp(0.18, -0.22, u); out[8] = lerp(-0.16, 0.16, u);
        out[9] = -0.05; out[10] = -0.24 * u; out[11] = -0.18 * u;
        out[12] = -0.12; out[14] = -0.72; out[15] = -0.45; out[16] = 1.35;
        out[17] = -0.08; out[19] = lerp(2.38, 1.56, u); out[20] = -0.18; out[21] = 1.82 * u; out[31] = 0.45;
        out[36] = 0.9 * (1 - u); out[37] = 1 - u;
        out[38] = -1.04 * (1 - u); out[39] = -0.56 * (1 - u); out[40] = 1.48 * (1 - u);
        out[41] = -1.04 * (1 - u); out[42] = 0.56 * (1 - u);  out[43] = 1.48 * (1 - u);
        out[22] = -0.1; out[25] = 0.12;
      }
    }

    // Reusable Quaternion / Vector temporaries for zero-GC 60fps matrix solving!
    const Y_AXIS = new T.Vector3(0, 1, 0);
    const qWorldSpin = new T.Quaternion(), qLocalTilt = new T.Quaternion();
    const eTilt = new T.Euler(0, 0, 0, 'YXZ');
    const vCheck = new T.Vector3(), vUpProbe = new T.Vector3(), invRootMat = new T.Matrix4();
    const lastDebug = { school: schoolIdx, comboKey: '', finishVariant: 0, minWorldY: 0, spotlight: false, exclusive: null };

    function move(b, level, fx, pose, state) {
      const bpm = state?.bpm || 124;
      const songSeed = state?.seed || 1;
      const ph = b * pi, beat = sin(ph), wave = sin(ph * 0.5), pop = (1 - cos(ph * 2)) * 0.5;
      const hit = fx?.kind;
      const miss = hit === 'M' || hit === 'MF';
      const missFinish = hit === 'MF';
      const spin = hit === 'F';
      const forcedMove = state?.moveId || 0;
      const shopFinishVar = forcedMove >= 55 && forcedMove <= 57 ? forcedMove - 54 : 0;
      const exclKey = forcedMove === 58 ? 'like-jennie' : isExclusiveSong(state);
      const isLj = exclKey === 'like-jennie';
      // In Shop preview (forcedMove === 58), start at b=51 ("Take us to the chorus -> Chorus 1 -> Rap -> Chorus 2 -> 1:41 Dance Break") and wrap cleanly!
      const ljBeat = forcedMove === 58 ? mod(Math.max(0, b) + 51, 260) : (state?.songBeat ?? b);
      const typing = Boolean(state?.typing);
      const chain = fx?.chain ?? state?.perfect ?? 0;
      const activeDance = Boolean(isLj || forcedMove > 0 || state?.demo || (hit && !miss) || (state?.beatUp && (state?.combo || 0) > 0));
      const longPhrase = Boolean(level >= 6 || fx?.longCycle || state?.hasRest || state?.demo);
      const phraseLen = longPhrase ? 8 : 4;

      // Live facial expression & natural blink scheduler (including signature 'like JENNIE' smirks/winks!)
      const blinkCycle = mod(b * 0.42 + blinkSeed, 3.8);
      const finishAnchor = fx?.snapBeat ?? fx?.b ?? 0;
      const finishElapsed = spin && fx ? Math.max(0, b - finishAnchor) : shopFinishVar ? mod(b, 6) : 99;
      const ljHappy = isLj && (
        (ljBeat >= 31 && ljBeat < 35) ||
        (ljBeat >= 72 && ljBeat < 84) ||
        (ljBeat >= 166 && ljBeat < 175) ||
        (ljBeat >= 213 && ljBeat < 218) ||
        ljBeat >= 258
      );
      const expr = miss
        ? 'miss'
        : finishElapsed < 4.05 || chain >= 6 || pose === 1 || ljHappy
          ? 'happy'
          : blinkCycle > 3.66
            ? 'blink'
            : 'open';
      if (face.material !== faceMats[expr]) face.material = faceMats[expr];
      lastDebug.exclusive = exclKey;

      if (pose === 1) {
        if (isLj) {
          // Exclusive 'like JENNIE' Winner Celebration: Chorus Chest-Point -> Bicep Flex -> 1:41 Sky-Point!
          const wCyc = mod(b, 12);
          writeLikeJennieChoreo(pOut, wCyc < 6 ? 76 + wCyc : wCyc < 9 ? 72 + (wCyc - 6) : 213.5 + (wCyc - 9));
        } else if (mod(b, 8) < 4) {
          writePhrase54(pOut, 42, mod(b, 4), bpm, 2);
        } else {
          writeFinish3(pOut, 3, mod(b, 4), bpm, 1);
        }
      } else if (pose === 2) {
        writePhrase54(pOut, 37, mod(b * 0.5, 4), bpm, 0);
        pOut[0] *= 0.35;
      } else if (missFinish) {
        // Missed Finish Move: off-balance forward stumble (NO Finish trick, NO spotlight, NO camera zoom!)
        const mEl = fx ? Math.max(0, b - fx.b) : 0;
        const wob = Math.exp(-mEl * 0.9) * sin(mEl * pi * 3);
        resetPose(pOut);
        pOut[0] = 0.14 * wob;
        pOut[1] = 1.21 + 0.05 * Math.min(1, mEl / 1.8);
        pOut[4] = 0.25 * wob;
        pOut[6] = 0.58 - 0.14 * Math.min(1, mEl / 2);
        pOut[8] = 0.18 * wob;
        pOut[9] = 0.34;
        pOut[12] = -0.55 + 0.35 * wob; pOut[14] = -0.75; pOut[15] = -0.55;
        pOut[17] = -0.55 - 0.35 * wob; pOut[19] = 0.75;  pOut[20] = -0.55;
        pOut[22] = -0.12; pOut[24] = 0.16; pOut[25] = 0.14; pOut[27] = -0.12;
      } else if (miss) {
        resetPose(pOut);
        pOut[0] = 0.05 * beat; pOut[1] = 1.27;
        pOut[6] = 0.5; pOut[8] = 0.12 * beat; pOut[9] = 0.26;
        pOut[12] = 0.15; pOut[14] = -0.32; pOut[15] = -0.22;
        pOut[17] = 0.15; pOut[19] = 0.32;  pOut[20] = -0.22;
      } else if (shopFinishVar > 0) {
        // Shop Finish Move 1/2/3 Preview: 4 beats Finish showcase + 1 beat Get-Up + 1 beat Groove!
        const cyc = mod(b, 6);
        if (cyc < 4) {
          writeFinish3(pOut, shopFinishVar, cyc, bpm, 1);
        } else if (cyc < 5) {
          writeFinish3(pA, shopFinishVar, 3.98, bpm, 1);
          writeTransition(pB, shopFinishVar === 3 ? 0 : 2, 0, cyc - 4, 1);
          blendPose(pOut, pA, pB, (cyc - 4) / 0.65);
        } else {
          writePhrase54(pOut, schoolIdx === 1 ? 1 : 37, cyc - 5, bpm, 1);
        }
        lastDebug.finishVariant = shopFinishVar;
      } else if (spin && fx) {
        if (isLj) {
          // Exclusive 4-Beat 'like JENNIE' Queen Finale -> Seamlessly re-locks onto live songBeat!
          lastDebug.finishVariant = 4;
          if (finishElapsed < 4.0) {
            writeLikeJennieFinish(pOut, finishElapsed, bpm);
          } else if (finishElapsed < 4.65) {
            writeLikeJennieFinish(pA, 3.99, bpm);
            const seg = writeLikeJennieChoreo(pB, ljBeat);
            blendPose(pOut, pA, pB, (finishElapsed - 4.0) / 0.65);
            lastDebug.comboKey = `exclusive:like-jennie:${seg}`;
          } else {
            const seg = writeLikeJennieChoreo(pOut, ljBeat);
            lastDebug.comboKey = `exclusive:like-jennie:${seg}`;
          }
        } else {
          // STRICT 4-BEAT FINISH SHOWCASE (el in [0..4.0] = 1 full 4/4 rest turn right after pressing SPACE!)
          const fVar = fx.finishVariant || getFinishVariant(fx.moveTurn ?? 0, songSeed);
          fx.finishVariant = fVar;
          lastDebug.finishVariant = fVar;
          if (finishElapsed < 4.0) {
            writeFinish3(pOut, fVar, finishElapsed, bpm, 1);
            choreo.prevOutStance = 0; // post-Finish recovery handles rising back to STAND!
          } else if (finishElapsed < 5.05) {
            // Beat 4..5: Clean athletic Get-Up recovery from One-Hand Freeze / Superhero Landing / Idol Pose!
            const uRec = (finishElapsed - 4.0) / 1.05;
            writeFinish3(pA, fVar, 3.99, bpm, 1);
            writeTransition(pB, fVar === 3 ? 1 : 2, 0, uRec, 1);
            blendPose(pOut, pA, pB, clamp(uRec * 1.45, 0, 1));
          } else {
            // Beat 5..8.85: Smooth rhythmic Encore Groove while player inputs next turn's arrows!
            const gId = schoolIdx === 1 ? 1 : schoolIdx === 3 ? 14 : schoolIdx === 6 ? 31 : 37;
            writePhrase54(pOut, gId, mod(finishElapsed - 5.0, 4), bpm, 1);
            if (finishElapsed < 5.55) {
              writeTransition(pA, fVar === 3 ? 1 : 2, 0, 1, 1);
              blendPose(pOut, pA, pOut, (finishElapsed - 5.05) / 0.5);
            }
          }
        }
      } else if (activeDance) {
        if (isLj) {
          const seg = writeLikeJennieChoreo(pOut, ljBeat);
          lastDebug.school = 7;
          lastDebug.comboKey = `exclusive:like-jennie:${seg}`;
        } else if (forcedMove >= 1 && forcedMove <= 54) {
          // Direct single-phrase preview in Shop (plays L then R mirror across 8 beats!)
          const mir = mod(b, 8) >= 4 ? -1 : 1;
          writePhrase54(pOut, forcedMove, mod(b, 4), bpm, 1);
          if (mir < 0) applyMirror(pOut);
          lastDebug.school = PHRASE_META[forcedMove - 1].school;
          lastDebug.comboKey = `${forcedMove}:${mir}`;
        } else {
          // Option C Dynamic Choreography across Levels 1..9!
          const anchor = fx?.snapBeat ?? fx?.b ?? 0;
          const relB = fx && !state?.demo ? b - anchor : mod(b, phraseLen);
          const turnIdx = fx && !state?.demo
            ? (fx.moveTurn ?? 0) + Math.floor(Math.max(0, relB) / phraseLen)
            : Math.floor(Math.max(0, b) / phraseLen);
          const localRel = fx && !state?.demo ? relB - Math.floor(Math.max(0, relB) / phraseLen) * phraseLen : relB;

          const curPlan = getTurnPlan(turnIdx, level, chain, longPhrase, songSeed);
          evalPlanPose(pOut, curPlan, Math.max(0, localRel), bpm);

          // Crossfade smoothly across SPACE turn boundaries (0..0.45b)
          if (turnIdx > 0 && localRel >= -0.2 && localRel < 0.45) {
            const prevPlan = choreo.plans.get(`${turnIdx - 1}_${phraseLen}`);
            if (prevPlan) {
              evalPlanPose(pA, prevPlan, phraseLen - 0.04, bpm);
              blendPose(pOut, pA, pOut, (localRel + 0.2) / 0.65);
            }
          }
          lastDebug.school = curPlan.school;
          lastDebug.comboKey = curPlan.comboKey;
        }
      } else {
        // Stylish Contrapposto Idol Idle / Arrow-Typing Rhythm Groove
        const g = typing ? 0.65 : 0.26;
        resetPose(pOut);
        pOut[0] = (typing ? 0 : 0.036) + 0.055 * beat * g;
        pOut[1] = 1.382 - (typing ? 0.046 : 0.016) * pop;
        pOut[4] = 0.18 * wave * g; pOut[5] = 0.07 * (typing ? beat : 1);
        pOut[6] = 0.04 + 0.035 * pop; pOut[7] = 0.12 * beat * g; pOut[8] = -0.07 * (typing ? beat : 1);
        pOut[9] = -0.03 + (typing ? 0.07 * pop : 0); pOut[10] = 0.1 * wave;
        pOut[12] = 0.14; pOut[14] = -(0.24 + 0.07 * wave); pOut[15] = typing ? -0.88 - 0.25 * pop : -0.26; pOut[16] = 0.14;
        pOut[17] = 0.2;  pOut[19] = typing ? 0.62 + 0.22 * beat : 0.72; pOut[20] = typing ? -1.18 - 0.25 * pop : -0.78; pOut[21] = typing ? -0.62 : -1.42;
      }

      // Live directional key-press micro-accents while typing arrows (disabled during inverted acro/finish!)
      if (pOut[36] < 0.25 && state?.dir && state?.dirAt && typeof performance !== 'undefined') {
        const dt = (performance.now() - state.dirAt) / 220;
        if (dt >= 0 && dt < 1) {
          const pulse = sin(dt * pi) * 0.26;
          if (state.dir.includes('LEFT')) { pOut[7] += pulse; pOut[14] -= pulse * 1.3; }
          if (state.dir.includes('RIGHT')) { pOut[7] -= pulse; pOut[19] += pulse * 1.3; }
          if (state.dir.includes('UP')) { pOut[1] += pulse * 0.08; pOut[6] -= pulse * 0.4; }
          if (state.dir.includes('DOWN')) { pOut[1] -= pulse * 0.1; pOut[6] += pulse * 0.4; }
        }
      }

      // -------------------- APPLY V5 QUATERNION ACRO PIVOT & JOINT BLENDER --------------------
      acroPivot.position.set(pOut[0], pOut[1], pOut[2]);
      eTilt.set(pOut[32], pOut[33], pOut[34], 'YXZ');
      qLocalTilt.setFromEuler(eTilt);
      qWorldSpin.setFromAxisAngle(Y_AXIS, pOut[35]);
      acroPivot.quaternion.multiplyQuaternions(qWorldSpin, qLocalTilt);

      hip.position.set(0, 0, 0);
      hip.rotation.set(pOut[3], pOut[4], pOut[5]);
      chest.rotation.set(pOut[6], pOut[7], pOut[8]);
      head.rotation.set(pOut[9], pOut[10], pOut[11] - chest.rotation.z * 0.45);

      const fkBlend = smooth(pOut[36]);
      for (const { s, arm, elbow, hand, leg, knee, foot } of limbs) {
        const isR = s === 1;
        const fDx = pOut[isR ? 25 : 22];
        const fLift = pOut[isR ? 26 : 23];
        const fDz = pOut[isR ? 27 : 24];

        // 1. Standing Foot IK joint angles
        const dx = s * (male ? 0.104 : 0.092) + fDx - pOut[0];
        const dz = 0.045 + fDz;
        const dy = Math.max(0.32, pOut[1] - 0.126 - fLift);
        const ikBend = 2 * Math.acos(Math.min(1, Math.hypot(dx, dy, dz) / 1.268));
        const ikLegZ = Math.atan2(dx, dy);
        const ikLegX = -Math.atan2(dz, Math.hypot(dy, dx)) - ikBend / 2;
        const ikFootX = -ikLegX - ikBend + (fLift > 0.08 ? 0.22 : 0);
        const ikFootZ = -ikLegZ;

        // 2. Acrobatic / Floorwork FK joint angles
        const fkLegX = pOut[isR ? 41 : 38];
        const fkLegZ = pOut[isR ? 42 : 39];
        const fkKneeX = Math.max(0, pOut[isR ? 43 : 40]);
        const fkFootX = 0.18;
        const fkFootZ = 0;

        // Smooth joint-space blend between Standing IK and Acro FK!
        leg.rotation.order = 'ZXY';
        leg.rotation.z = lerp(ikLegZ, fkLegZ, fkBlend);
        leg.rotation.x = lerp(ikLegX, fkLegX, fkBlend);
        knee.rotation.x = lerp(ikBend, fkKneeX, fkBlend);
        foot.rotation.order = 'XZY';
        foot.rotation.x = lerp(ikFootX, fkFootX, fkBlend);
        foot.rotation.z = lerp(ikFootZ, fkFootZ, fkBlend);
        foot.rotation.y = s * 0.13 * (1 - fkBlend * 0.5);

        arm.rotation.set(pOut[isR ? 17 : 12], pOut[isR ? 18 : 13], pOut[isR ? 19 : 14]);
        elbow.rotation.set(pOut[isR ? 20 : 15], 0, pOut[isR ? 21 : 16]);
        hand.rotation.set(pOut[isR ? 30 : 28], 0, pOut[isR ? 31 : 29]);
      }

      // -------------------- 11-POINT WORLD-FLOOR PENETRATION & CONTACT-LOCK SOLVER --------------------
      root.updateMatrixWorld(true);
      invRootMat.copy(root.matrixWorld).invert();
      let minLocalY = Infinity;
      const probe = (bone, lx, ly, lz) => {
        vCheck.set(lx, ly, lz).applyMatrix4(bone.matrixWorld).applyMatrix4(invRootMat);
        if (vCheck.y < minLocalY) minLocalY = vCheck.y;
      };
      // Head crown & forehead, upper back/shoulders, pelvis/glutes
      probe(head, 0, 0.285, 0);
      probe(head, 0, 0.08, 0.18);
      probe(chest, 0, 0.52, -0.16);
      probe(chest, -0.18, 0.54, -0.14);
      probe(chest, 0.18, 0.54, -0.14);
      probe(hip, 0, -0.115, -0.12);
      probe(hip, 0, -0.12, 0.1);
      // Both hands, elbows, knees, heels & toes
      for (const { elbow, hand, knee, foot } of limbs) {
        probe(elbow, 0, -0.02, -0.045);
        probe(hand, 0, -0.155, 0.015);
        probe(knee, 0, -0.02, 0.092);
        probe(foot, 0, -0.118, -0.055);
        probe(foot, 0, -0.118, 0.165);
      }

      const contactLock = clamp(pOut[37], 0, 1);
      if (minLocalY < 0) {
        acroPivot.position.y += -minLocalY;
        minLocalY = 0;
      } else if (contactLock > 0.01 && minLocalY < 0.85) {
        const snapDy = -minLocalY * contactLock;
        acroPivot.position.y += snapDy;
        minLocalY += snapDy;
      }
      lastDebug.minWorldY = minLocalY;
      lastDebug.spotlight = Boolean((spin && finishElapsed < 4.0) || chain >= 10);

      // -------------------- INVERTED-SAFE SECONDARY SPRING PHYSICS (HAIR, SKIRT & WINGS) --------------------
      const totalYaw = pOut[4] + pOut[33] + pOut[35];
      const dyVel = clamp(lastComY - acroPivot.position.y, -0.14, 0.14);
      const yawVel = Math.abs(Math.atan2(sin(totalYaw - lastTotalYaw), cos(totalYaw - lastTotalYaw)));
      lastComY = acroPivot.position.y;
      lastTotalYaw = totalYaw;
      springLagY = lerp(springLagY, dyVel * 2.4, 0.35);
      springFlare = lerp(springFlare, clamp(yawVel * 0.9, 0, 0.52), 0.3);

      // Measure how inverted the pelvis is (+1 upright, -1 upside-down Headspin/Backflip)
      vUpProbe.set(0, 1, 0).applyEuler(hip.rotation).applyQuaternion(acroPivot.quaternion);
      const invFactor = smooth((0.35 - vUpProbe.y) / 0.85);

      const energy = activeDance || spin || pose === 1 ? 1 : typing ? 0.55 : 0.22;
      tails.forEach((tail, i) => {
        const sDir = i % 2 ? 1 : -1;
        const baseX = 0.08 + 0.09 * pop * energy + springLagY + springFlare * 0.6 + invFactor * 0.24;
        tail.rotation.set(
          clamp(baseX, 0.04, 0.72),
          0,
          sDir * (0.06 + 0.09 * Math.abs(beat) * energy + springFlare + invFactor * 0.18) + 0.07 * beat * energy
        );
      });
      wings.forEach(({ g: w, s }) => {
        w.rotation.y = -s * (0.16 + 0.25 * pop * energy + springFlare * 0.65);
        w.rotation.z = s * 0.09 * sin(ph);
      });
      if (halo) {
        halo.position.y = 0.355 + 0.022 * sin(ph);
        halo.rotation.y = b * 0.65;
      }
      // Keep skirt gracefully flared upright, and neatly hugged when inverted so it NEVER flips inside-out!
      const uprightSkirtX = -0.09 - 0.16 * Math.abs(beat) * energy - 0.08 * pop * energy - springFlare * 0.42;
      skirt.rotation.x = lerp(uprightSkirtX, -0.035, invFactor);
      skirt.rotation.z = 0.055 * beat * energy * (1 - invFactor * 0.7);
      skirt.scale.setScalar(lerp(1, 0.92, invFactor * 0.65));
    }

    assembleSkinnedCharacter(root, bones, face, customGeos, atlasMat);
    return { root, head, move, lastDebug };
  }

  // ============================================================================
  // 6. STAGE RENDERER, SPOTLIGHT / CAMERA ZOOM / FLASH FX & HIT DRIVER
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
    const count = !beatUp && key === 'P' && Number.isSafeInteger(msg.p) ? Math.max(0, msg.p - 1) : 0;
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
    const hemi = new T.HemisphereLight(0xfff9fe, 0xc2b0fa, 1.95);
    scene.add(hemi);
    const keyLight = new T.DirectionalLight(0xfff6f0, 2.15);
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
    // Stage Beat-4 Finish Flash Overlay Plane
    const flashMat = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
    const flashPlane = new T.Mesh((geometries.flash ??= new T.PlaneGeometry(16, 8)), flashMat);
    flashPlane.position.set(0, 1.5, -1.5);
    flashPlane.visible = false;
    scene.add(flashPlane);

    // Build reusable Volumetric Stage Spotlight Cone + Floor Halo for Finish Move & Perfect x10+!
    function createSpotlightRig() {
      const g = group(scene);
      const coneGeo = (geometries.spotCone ??= new T.CylinderGeometry(0.18, 1.05, 4.2, 28, 1, true));
      const coneMat = new T.MeshBasicMaterial({
        color: '#fff2b2',
        transparent: true,
        opacity: 0,
        side: T.DoubleSide,
        depthWrite: false,
      });
      const beam = new T.Mesh(coneGeo, coneMat);
      beam.position.y = 2.1;
      g.add(beam);

      const discGeo = (geometries.spotDisc ??= new T.RingGeometry(0.45, 1.06, 36));
      const discMat = new T.MeshBasicMaterial({
        color: '#ffd166',
        transparent: true,
        opacity: 0,
        side: T.DoubleSide,
        depthWrite: false,
      });
      const disc = new T.Mesh(discGeo, discMat);
      disc.rotation.x = -pi / 2;
      disc.position.y = 0.022;
      g.add(disc);
      g.visible = false;
      return { g, coneMat, discMat, disc };
    }

    const cast = [], effects = new Map(), beatCombos = new Map();
    let angle = -0.15, drag = false, startX = 0, prev = 0, raf, last = '', layout = '';
    let camZoomCur = 1, camPanX = 0, camAimY = 1.47;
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
        const center=(1+(d.root.position.x-camPanX)*camera.zoom/camera.right)*w/2;
        const x=center+clamp((1+anchor.x)*w/2-center,-gap*.06,gap*.06);
        const available=(1-anchor.y)*h/2-.36*h/(camera.top-camera.bottom);
        const height=clamp(h*.19,22,54);
        const bottom=clamp(available,Math.min(height,h*.19),h*.55);
        const width=Math.min(gap*.86,2*Math.min(x,w-x)-4);
        if (width<12) continue;
        drawHeadGrade(overlay,hit,x,bottom,width,Math.min(bottom,height),now,reduced);
      }
    }

    function rebuild(list, w, h) {
      for (const d of cast) {
        scene.remove(d.root);
        if (d.spot) { scene.remove(d.spot.g); d.spot.coneMat.dispose(); d.spot.discMat.dispose(); }
        release(d.root);
        d.tag?.remove();
      }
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
        d.school = cl[9];
        const n = list.length;
        d.root.position.x = (i - (n - 1) / 2) * Math.min(name ? 2.75 : 2.04, (camera.right * 2 - 0.2) / n);
        const ringCol = shop ? (cl[0] === 1 ? '#4ea8ff' : '#ff70c8') : i === Math.floor(n / 2) ? '#49faff' : '#ff70e2';
        ring(d.root, ringCol, 0.72, 0.017, 0.025);
        ring(d.root, '#7672ed', 0.81, 0.016);
        d.spot = createSpotlightRig();
        d.spot.g.position.x = d.root.position.x;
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

      const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
      const steady = shop || result || reduced;
      const pitch = steady ? 0.048 : 0.078 + 0.038 * sin(b * pi / 8);
      const focus = state?.focus || 0;

      const fullBodyZoom = Math.min(.85, 1.02 * w / h);
      let anyFinishShowcase = false, flashBoost = 0, targetZoom = shop ? [fullBodyZoom, 3.6, 1.92][focus] : 1;
      let targetPanX = 0, targetAimY = shop ? [1.185, 2.28, 1.94][focus] : name ? 1.58 : 1.47;

      for (const d of cast) {
        const fx = effects.get(d.id);
        if (fx) {
          fx.t = clamp((b - fx.b) / fx.length, 0, 1);
          if (fx.t >= 1) effects.delete(d.id);
        }
        d.root.rotation.y = shop ? angle : 0;
        const activeFx = state?.demo ? { kind: 'P', chain: 4, t: 0 } : effects.get(d.id);
        d.move(b, activeFx?.level || state?.level || 1, activeFx, result ? (players()[0].winner ? 1 : 2) : 0, state);

        // Volumetric Spotlight & Finish Camera/Flash Driver!
        const isShopFin = shop && (state?.moveId || 0) >= 55 && (state?.moveId || 0) <= 57 && mod(b, 6) < 4.0;
        const fAnchor = activeFx?.snapBeat ?? activeFx?.b ?? 0;
        const fEl = activeFx?.kind === 'F' ? Math.max(0, b - fAnchor) : isShopFin ? mod(b, 6) : 99;
        const inFin4 = fEl < 4.0;
        const combo = d.id === all[0]?.id ? state?.combo : beatCombos.get(d.id);
        const aura = state?.beatUp && J.Game?.beatTier?.(combo).color;
        const inPerf10 = !state?.beatUp && !shop && !preview && (activeFx?.chain ?? (d.id === all[0]?.id ? state?.perfect : 0)) >= 11;

        if (d.spot) {
          if (inFin4 || inPerf10 || aura) {
            d.spot.g.visible = true;
            d.spot.g.position.x = d.root.position.x;
            const col = aura || (inFin4 ? '#fff0a8' : '#56f6ff');
            const dCol = aura || (inFin4 ? '#ffd166' : '#ff70e2');
            d.spot.coneMat.color.set(col);
            d.spot.discMat.color.set(dCol);
            const pulse = 0.85 + 0.15 * sin(b * pi * 2);
            d.spot.coneMat.opacity = (inFin4 ? 0.22 : 0.16) * pulse;
            d.spot.discMat.opacity = (inFin4 ? 0.58 : 0.42) * pulse;
            d.spot.disc.scale.setScalar(1 + 0.08 * sin(b * pi * 2));
          } else {
            d.spot.g.visible = false;
          }
        }

        if (inFin4) {
          anyFinishShowcase = true;
          // Beat 4 (fEl in 3.0..3.55): Bright Stage Flash on Signature Freeze impact!
          if (!reduced && fEl >= 2.98 && fEl < 3.55) {
            flashBoost = Math.max(flashBoost, Math.exp(-(fEl - 2.98) * 5.2));
          }
          // Camera approaches local player (or solo/shop dancer) during Finish Move!
          if (!reduced && !shop && (d.id === all[0]?.id || cast.length === 1)) {
            const zCurve = fEl < 3.6 ? smooth(fEl / 0.75) : 1 - smooth((fEl - 3.6) / 0.4);
            targetZoom = lerp(1, cast.length > 1 ? 1.09 : 1.22, zCurve);
            targetPanX = d.root.position.x * 0.55 * zCurve;
            targetAimY = lerp(targetAimY, cast.length > 1 ? 1.48 : 1.39, zCurve);
          }
        }
      }

      // Smoothly interpolate camera zoom & stage lighting focus
      camZoomCur = shop ? targetZoom : lerp(camZoomCur, targetZoom, 0.24);
      camPanX = shop ? 0 : lerp(camPanX, targetPanX, 0.22);
      camAimY = shop ? targetAimY : lerp(camAimY, targetAimY, 0.22);
      if (Math.abs(camera.zoom - camZoomCur) > 0.001) {
        camera.zoom = camZoomCur;
        camera.updateProjectionMatrix();
      }
      camera.position.set(camPanX, camAimY + 10 * sin(pitch), 10 * cos(pitch));
      camera.lookAt(camPanX, camAimY, 0);

      // Focus stage lighting onto dancer during Finish + Beat-4 flash burst!
      hemi.intensity = (anyFinishShowcase ? 1.45 : 1.95) + flashBoost * 1.4;
      keyLight.intensity = (anyFinishShowcase ? 2.65 : 2.15) + flashBoost * 2.2;
      rim.intensity = 2.2 + flashBoost * 1.8;
      if (flashBoost > 0.03 && !reduced) {
        flashPlane.visible = true;
        flashMat.opacity = flashBoost * 0.34;
      } else {
        flashPlane.visible = false;
      }

      for (const { a, s, i } of lights) a.rotation.z = s * (0.39 + 0.16 * sin(0.66 * b + i * 0.7));
      for (const d of cast) {
        if (d.tag) d.tag.style.left = (50 + 50 * (d.root.position.x-camPanX)*camera.zoom/camera.right)+'%';
      }
      renderer.render(scene, camera);
      paintGrades(now,w,h,steady);
    }

    active = () => {
      cancelAnimationFrame(raf);
      flashMat.dispose();
      for (const d of cast) { d.spot.coneMat.dispose(); d.spot.discMat.dispose(); }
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
      if (s.beatUp && Number.isInteger(msg.c)) beatCombos.set(id,msg.c);
      const grade = String(msg.j || '')[0];
      const prevFx = effects.get(id);
      if (msg.bu !== undefined && grade !== 'M' && msg.t !== 'M') {
        if (prevFx?.kind === 'F' && prevFx.t < 0.95) return;
        const spinMilestone = (msg.c || 0) > 0 && msg.c % 30 === 0;
        const kind = spinMilestone ? 'F' : grade || 'P';
        effects.set(id, {
          kind,
          chain: msg.p || 0,
          b: s.beat,
          snapBeat: spinMilestone ? s.beat : prevFx?.snapBeat ?? Math.round(s.beat),
          length: spinMilestone ? 5.2 : 4.4,
          longCycle: true,
          moveTurn: spinMilestone ? (prevFx?.moveTurn ?? 0) + 1 : prevFx?.moveTurn ?? 0,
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
      // Distinct 'MF' when player misses a Finish Move so dancer stumbles without Finish FX!
      const kind = isMiss ? (isFin ? 'MF' : 'M') : isFin ? 'F' : grade || 'P';
      const length = isMiss ? (isFin ? 2.4 : 1.6) : hasRest ? 8.85 : 4.65;
      effects.set(id, {
        kind,
        chain: msg.p || 0,
        b: s.beat,
        snapBeat: s.barAnchor?.(msg.b) ?? Math.round(s.beat),
        length,
        longCycle: hasRest,
        level: Number.isInteger(msg.b) ? s.barLevel?.(msg.b) : s.level,
        moveTurn: Number.isInteger(msg.b) ? msg.b : (prevFx?.moveTurn ?? -1) + 1,
        t: 0,
      });
    };
  }

  // ============================================================================
  // 7. SEPARATED SHOP ĐỒ NỮ (0) & SHOP ĐỒ NAM (1) + OPTION C SCHOOL PICKER
  // ============================================================================
  function shop(onChange, initialGender) {
    if (document.querySelector('dialog[open]')) return;
    let gender = initialGender === 0 || initialGender === 1 ? initialGender : bag.look[0];
    let look = clean(bag.looks[gender] || [gender, 1, 0, 0, 0, 0, 0, 0, gender ? 0 : 1, 0]);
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
          <div class="schoolBar" role="group" aria-label="${tr('Chọn sở trường')}"></div>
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
    const shopMoveList = [
      { id: 0, label: DANCE_MOVES[0] },
      ...EXCLUSIVE_MOVES.map((e) => ({ id: e.moveId, label: e.label })),
      ...DANCE_MOVES.slice(1).map((label, i) => ({ id: i + 1, label })),
    ];
    shopMoveList.forEach(({ id, label }) => {
      const opt = document.createElement('option');
      opt.value = String(id);
      opt.textContent = tr(label);
      moveSel.append(opt);
    });

    let previewStart = performance.now(), pausedAt = 0;
    function showMoveStatus(note) {
      q('[role=status]').textContent = note || (moveId === 58
        ? tr('Đang phát vũ đạo gốc theo từng câu hát của like JENNIE.')
        : tr('Nhận 6 xu sau mỗi 3 lượt đạt từ Bad trở lên (tối đa 180 xu/trận).'));
    }
    const syncMoveUi = () => {
      previewStart = performance.now();
      moveSel.value = String(moveId);
      if (!demo) {
        demo = true;
        q('.tryDance').textContent = tr('Ⅱ Tạm dừng');
      }
      showMoveStatus();
    };
    moveSel.onchange = () => { moveId = Number(moveSel.value) || 0; syncMoveUi(); };
    q('.prevMove').onclick = () => {
      const curIdx = Math.max(0, shopMoveList.findIndex((m) => m.id === moveId));
      moveId = shopMoveList[(curIdx + shopMoveList.length - 1) % shopMoveList.length].id;
      syncMoveUi();
    };
    q('.nextMove').onclick = () => {
      const curIdx = Math.max(0, shopMoveList.findIndex((m) => m.id === moveId));
      moveId = shopMoveList[(curIdx + 1) % shopMoveList.length].id;
      syncMoveUi();
    };

    q('.zoomDance').onclick = () => {
      focus = (focus + 1) % 3;
      q('.zoomDance').textContent = [tr('Toàn thân'), tr('Cận mặt'), tr('Nửa người')][focus];
    };
    q('.tryDance').onclick = () => {
      if (demo) pausedAt = performance.now();
      else previewStart += performance.now() - pausedAt;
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
      const curSchool = DANCE_SCHOOLS[look[9]] || DANCE_SCHOOLS[0];

      dialog.querySelectorAll('.genderTab').forEach((b) => b.classList.toggle('active', Number(b.dataset.g) === gender));
      q('strong').textContent = '◆ ' + bag.coins + ` ${tr("xu")}`;
      q('.shopBadge').textContent = `${tr('Sở trường')} · ${tr(curSchool.short)}`;
      q('.activeCharNote').textContent = isActiveGender
        ? `${tr("✓ Đang ra sân với nhân vật")} ${tr(cat.short)}`
        : `${tr("Đang ra sân:")} ${tr(CATALOG[bag.look[0]].short)} ${tr("· Bấm Mặc để đổi sang")} ${tr(cat.short)}`;
      showMoveStatus(note);

      for (const s of ['.schoolBar', 'nav', '.pieces', '.looks']) q(s).replaceChildren();
      DANCE_SCHOOLS.forEach(sc => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'schoolChip' + (look[9] === sc.id ? ' picked' : '');
        chip.setAttribute('aria-pressed', String(look[9] === sc.id));
        chip.textContent = tr(sc.short);
        chip.title = tr(sc.name);
        chip.onclick = () => {
          look[9] = sc.id;
          moveId = 0;
          syncMoveUi();
          paint(tr(sc.id ? 'Ưu tiên sở trường, xen kẽ các bộ môn khác.' : 'Phối cả 9 bộ môn.'));
          q('.schoolChip.picked')?.focus({preventScroll:true});
        };
        q('.schoolBar').append(chip);
      });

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
          ? `${tr('Đang dùng')} · ${tr(curSchool.short)}`
          : `${tr('Chọn & mặc')} · ${tr(curSchool.short)}`;

      buy.onclick = () => {
        if (total > bag.coins) return;
        look.forEach((idx, k) => {
          if (costOf(gender, k, idx)) bag.owned.push(`${gender}:${k}:${idx}`);
        });
        bag.coins -= total;
        bag.looks[gender] = look.slice();
        bag.look = look.slice();
        onChange?.();
        paint(save() ? tr('Đã lưu trang phục và sở trường.') : tr('Chưa thể lưu trên thiết bị này.'));
      };
    }

    q('.resetBtn').onclick = () => {
      look = clean(bag.looks[gender]);
      paint(tr('Đã khôi phục trang phục và sở trường.'));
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
        look[9],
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
      session: () => {
        const pBpm = moveId === 58 ? 130 : 126;
        return {
          demo: true, level: 8, focus, moveId, bpm: pBpm,
          beat: ((demo ? performance.now() : pausedAt) - previewStart) * pBpm / 60000,
        };
      },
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
    EXCLUSIVE_MOVES,
    isExclusiveSong,
    DANCE_SCHOOLS,
    FINISH_MOVES,
    PHRASE_META,
    CATALOG,
    look: () => bag.look,
    enabled: () => !bag.off,
    toggle() { bag.off = !bag.off; save(); },
  };
})(window.JamHero, window.THREE);

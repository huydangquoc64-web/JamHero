/**
 * JamHero — Audition Beat Rush Main Application Controller
 * - Supports 4-Key (← ↓ ↑ →) & 8-Key (↖ ↑ ↗ ← → ↙ ↓ ↘) Audition Beat Rush gameplay
 * - 3 Scoring Modes: Audition Classic / Combo Attack / Accuracy 1M
 * - Duet 2-Color Arrows (Cyan P1 / Magenta P2 — pressing wrong color or direction = instant MISS)
 * - MP3 / WAV / OGG upload with Pure-JS DSP Auto-BPM + Beat Offset detection + live Metronome Check
 * - Full Free4Talk External App TCP/UDP integration + cached profile iframes + MINIMIZED strict mute
 */
(function () {
  const tr = globalThis.JamHeroI18n?.text || (s => s);
  const JH = window.JamHero;
  const { icon } = JH;
  const Storage = JH.Storage;
  const Midi = JH.Midi;
  const Songs = JH.Songs;
  const Game = JH.Game;
  const Bpm = JH.Bpm;
  const Beatmaps = JH.Beatmaps;

  const audio = JH.createAudioEngine();
  const bridge = JH.createFree4TalkBridge();
  const reassembleChunk = Midi.createChunkReassembler();

  const profile = Storage.loadProfile();
  audio.setKeyVolume(profile.settings.keysVolume??35);
  audio.setKeySound(profile.settings.keySound||'snap');
  audio.setVolumes({
    backing: profile.settings.volBacking,
    mine: profile.settings.volMine,
    partner: profile.settings.volPartner,
  });

  const state = {
    spaceEvery:-1,allowHolds:true,
    page:'lobby',hostFile:'',hostTitle:'',matchIds:[],
    displayMode: 'NORMAL',
    mode: 4, // Shared room
    songTab: 0, // 0 Built-in, 1 MP3 / MIDI, 2 Quick Jam
    selectedBuiltInIdx: Songs.libraryStart || 0,

    // Custom uploaded song (either MP3 AudioBuffer or parsed MIDI)
    customSong: null,
    customSyncProgress: 1,
    mp3Analyzing: false,
    tapBpmTimes: [],

    // Quick Jam config
    jamCfg: { style: 'Rock', bpm: 124, tone: 'C' },
    jamSong: Songs.generateJamSong({ style: 'Rock', bpm: 124, tone: 'C' }),

    // Gameplay options
    myInstrument: 'Piano',
    difficulty: 'Normal',
    beatUp:false,
    keyMode: 4, // 4 or 8 (Beat Rush 4-key or 8-key arrows!)
    scoringMode: 'audition', // 'audition' | 'combo' | 'accuracy'
    myColorPink: false, // Duet: false = Cyan (P1), true = Magenta (P2)
    showTouchPad: false,
    beatGuide: false,
    ready: false,
    mobileLobbyStep: 0,

    // Room participants
    peers: new Map(),
    previousHost: null,

    // Active match / results
    session: null,
    activeMatchSong: null,
    ranks:null,
    lastResult: null,
    countdownActive: false,

    // Modals / Calibration
    modalType: null,
    calTimer: null,
    calBeatAt: 0,
    calTaps: [],
  };

  const $id = (id) => document.getElementById(id);
  let toastTimer = null;

  function toast(msg, ms = 2500) {
    const el = $id('toast');
    if (!el) return;
    el.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (el.textContent === msg) el.textContent = '';
    }, ms);
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  const goals={beatup:'',audition:''};
  const goalMode=()=>beatUpOn()?'beatup':'audition';
  const chosenGoal=()=>goals[goalMode()];
  const charts=new WeakMap();
  // Keep browser-local files out of room messages. Only read audio on selection.
  const personal = new WeakMap();
  let libraryDB, localRows=[], libraryError=false, loadingLocal=false;
  function openLibrary(owner){
    localRows=[];
    libraryDB=new Promise((resolve,reject)=>{
      const req=indexedDB.open('JamHero.music.1.'+owner,1);
      req.onupgradeneeded=()=>['audio','charts','list'].forEach(n=>req.result.createObjectStore(n));
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
    libraryDB.then(db=>{
      const req=db.transaction('list').objectStore('list').getAll();
      req.onsuccess=()=>{localRows=req.result; drawLibrary()};
      req.onerror=libraryFailed;
    }).catch(libraryFailed);
  }
  function libraryFailed(){
    libraryError=true;
    drawLibrary();
    toast(tr('Không lưu được thư viện. Kiểm tra dung lượng và quyền lưu dữ liệu của trình duyệt.'),5000);
  }
  function musicKey(f){return JSON.stringify([f.name,f.size,f.lastModified])}
  async function loadLocal(key,withFile){
    const db=await libraryDB;
    const tx=db.transaction(['audio','charts']);
    const meta=tx.objectStore('charts').get(key);
    const file=withFile&&tx.objectStore('audio').get(key);
    return new Promise((resolve,reject)=>{
      tx.oncomplete=()=>resolve({meta:meta.result,file:file&&file.result});
      tx.onabort=()=>reject(tx.error);
    });
  }
  async function remember(song,file){
    const link=personal.get(song);
    if(!link||(!file&&!bridge.isEffectiveHost()))return;
    const {key,name}=link;
    const entry=charts.get(song);
    const timing={};
    for(const k of ['bpm','beatOffsetSec','beatGrid','autoCues','manualBpmOverride','detectedBpm','detectedOffsetSec','detectedBeatGrid','confidence','candidates','firstDownbeatSec','chorusStartSec'])
      if(song[k]!=null)timing[k]=song[k];
    const meta={entry,timing,catalog:link.catalog,master:song.masterBeatmap};
    const tags=[entry?.cues?.length?'LRC':'',entry?.masterBeatmap||meta.master?'JSON':''].filter(Boolean);
    const row={key,name,tags,catalog:link.catalog,at:Date.now(),midi:!song.isMp3};
    try{
      const db=await libraryDB;
      const tx=db.transaction(['audio','charts','list'],'readwrite');
      if(file)tx.objectStore('audio').put(file,key);
      tx.objectStore('charts').put(meta,key);
      tx.objectStore('list').put(row,key);
      tx.oncomplete=()=>{
        localRows=[row,...localRows.filter(r=>r.key!==key)];
        libraryError=false;drawLibrary();
      };
      tx.onabort=libraryFailed;
    }catch{libraryFailed()}
  }
  const catalog26=[["k1006", "Digital Soul", 3, 102.0],
    ["k1007", "Disco World", 2, 124.0],
    ["k1010", "U Know", 3, 90.0],
    ["k1012", "Beat City", 3, 120.0],
    ["k1013", "Elec Bossa", 1, 123.0],
    ["k1015", "Swan", 2, 118.0],
    ["k1017", "New York", 1, 96.0],
    ["k1020", "Blackout House", 1, 130.0],
    ["k1022", "Dance Dance", 3, 132.0],
    ["k1023", "3254 Techno Party", 3, 142.0],
    ["k1024", "Roller Coast", 3, 125.0],
    ["k1036", "Queen of Dancing", 2, 135.0],
    ["k1039", "Hands Up!!!", 3, 135.0],
    ["k1041", "Mov Mov", 3, 107.0],
    ["k1044", "Can Can", 3, 150.0],
    ["k1045", "Let's Start It", 2, 99.0],
    ["k1047", "No Space", 2, 138.0],
    ["k1048", "拿走", 1, 120.0],
    ["k1049", "放不下", 2, 84.0],
    ["k1050", "和我约定", 2, 122.0],
    ["k1052", "一步", 1, 100.0],
    ["k1053", "Catch", 3, 120.0],
    ["k1054", "Get Down", 1, 100.0],
    ["k1059", "happy ending", 3, 128.0],
    ["k1060", "Listen", 3, 98.0],
    ["k1062", "同一个时间", 3, 144.0]];
  function drawCatalog(){
    const list=$id('catalogRows');
    if(!list)return;
    const locked=!bridge.isEffectiveHost()||state.mode===3||state.countdownActive;
    const missing=$id('catalogMissing');
    list.replaceChildren();missing.replaceChildren();
    const normalize=t=>t.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
    const matched=new Set();
    let count=0;
    function playable(row,code,title,info){
      const btn=document.createElement('button');
      btn.className='lbTrack';btn.style.width='100%';
      if(code)btn.dataset.catalog=code;
      btn.disabled=locked||loadingLocal||state.mp3Analyzing;
      btn.innerHTML=`<span class="lbMeta"><b>${escapeHtml(title)}</b><small>${info}</small></span><span class="lbAvail"><em>${tr("CHỌN")}</em></span>`;
      btn.onclick=()=>list.choose(code,row);
      list.append(btn);
      matched.add(row.key);
    }
    for(const [code,title,level,bpm] of catalog26){
      const row=localRows.find(r=>r.catalog===code)||localRows.find(r=>{
        if(r.catalog||r.midi)return false;
        const name=normalize(r.name.replace(/\.[^.]+$/,''));
        return [code,normalize(title),'audition'+normalize(title),code+normalize(title)].includes(name);
      });
      if(row){
        playable(row,code,title,code+' · '+bpm+` ${tr("BPM · Cấp")} `+level);
        count++;
      }else{
        const item=document.createElement('div');
        item.style='display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 0;border-bottom:1px solid #ffffff17';
        item.innerHTML=`<span>${escapeHtml(title)}<br><small>${code} · ${bpm} BPM</small></span>`;
        const link=document.createElement('button');
        link.textContent=tr('Ghép file');link.disabled=locked||loadingLocal;
        link.onclick=()=>list.choose(code,null);
        item.append(link);missing.append(item);
      }
    }
    for(const row of localRows)if(!matched.has(row.key))playable(row,null,row.name,row.midi?'MIDI':tr('Nhạc của tôi'));
    if(!list.childElementCount&&!Songs.BUILTIN_SONGS.length){
      list.innerHTML=`<div style="padding:16px;line-height:1.6;color:#bad0e7">${tr("Chưa có nhạc trên trình duyệt này. Thêm bài ở")} <b>${tr("Nhạc của tôi")}</b> ${tr("hoặc chọn")} <b>Jam nhanh</b> ${tr("để chơi ngay.")}</div>`;
    }
    $id('catalogCount').textContent=(26-count)+` ${tr("bài chưa có nhạc")}`;
    missing.closest('details').hidden=count===26;
  }
  function drawLibrary(){
    drawCatalog();
    const box=$id('localMusic');
    if(!box)return;
    const rows=localRows.slice().sort((a,b)=>b.at-a.at);
    const active=personal.get(state.customSong)?.key;
    box.innerHTML=`<summary>${tr("Đã lưu ·")} `+rows.length+'</summary><small>'+
      (libraryError?tr('Không thể lưu trên trình duyệt này.'):tr('Tự lưu trên trình duyệt này, gồm lời và beatmap.'))+'</small><div style="overflow:auto;max-height:165px"></div>';
    const list=box.querySelector('div');
    rows.forEach(row=>{
      const line=document.createElement('div');
      line.style='display:flex;gap:5px;margin-top:5px';
      line.innerHTML=`<button style="flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></button><button title="${tr("Xóa bản lưu")}" aria-label="${tr("Xóa bản lưu")}">×</button>`;
      const [play,remove]=line.children;
      play.textContent=[row.key===active?'✓':'',row.name,...row.tags].filter(Boolean).join(' · ');
      play.title=play.textContent;
      play.disabled=loadingLocal||state.mp3Analyzing||(!bridge.isEffectiveHost()&&(row.midi||!state.hostFile.startsWith('audio|')));
      play.onclick=()=>box.openSong?.(row.key);
      remove.onclick=async()=>{
        if(!confirm(`${tr("Xóa bản lưu của")} `+row.name+` ${tr("cùng lời và beatmap trên trình duyệt này? File gốc vẫn còn.")}`))return;
        try{
          const db=await libraryDB;
          const tx=db.transaction(['audio','charts','list'],'readwrite');
          for(const n of ['audio','charts','list'])tx.objectStore(n).delete(row.key);
          tx.onabort=libraryFailed;
          tx.oncomplete=()=>{
            if(personal.get(state.customSong)?.key===row.key)personal.delete(state.customSong);
            localRows=localRows.filter(r=>r.key!==row.key);drawLibrary();
          };
        }catch{libraryFailed()}
      };
      list.append(line);
    });
  }
  function attachLocal(song,file,saved){
    personal.set(song,{key:musicKey(file),name:file.name});
    if(!saved)return;
    Object.assign(song,saved.timing);
    if(saved.master)song.masterBeatmap=saved.master;
    if(saved.entry)charts.set(song,saved.entry);
    if(bridge.isEffectiveHost()&&saved.entry){if(!state.beatUp)state.keyMode=6;state.beatUp=true;}
  }

  const libraryKey=song=>'jamhero:chart:v1:'+song.id+':'+Math.round(song.duration*10);
  const libraryDefaults=new WeakMap();
  for(const song of Songs.BUILTIN_SONGS){
    if(song.masterBeatmap)libraryDefaults.set(song,{masterBeatmap:song.masterBeatmap,cues:[],delay:0,text:''});
    try{
      const saved=JSON.parse(localStorage.getItem(libraryKey(song)));
      if(saved?.masterBeatmap?.notes?.length||saved?.cues?.length)charts.set(song,saved);
    }catch{}
  }
  function chartFor(song){
    if(song?.isBuiltIn && !bridge.isEffectiveHost())return libraryDefaults.get(song);
    return charts.get(song)||libraryDefaults.get(song);
  }
  function applyChart(song,entry){
    if(entry)charts.set(song,entry);else charts.delete(song);
    remember(song);
    if(song.isBuiltIn){
      try{
        if(entry)localStorage.setItem(libraryKey(song),JSON.stringify(entry));
        else localStorage.removeItem(libraryKey(song));
      }catch{toast(tr('Không thể lưu beatmap trên máy. Hãy xuất JSON để giữ bản ghi.'))}
    }else if(getPeerListExcludingMe().length)sendBeatmapToRoom();
    renderCurrentView();
  }
  const roomCharts=new Map();
  function sendLibraryEdit(song,seed){
    const edit=charts.get(song);
    if(!song.isBuiltIn||!edit||readyIds().length<=1)return false;
    const data=JSON.stringify({librarySong:song.id,seed,entry:{...edit,text:''}});
    const total=Math.ceil(data.length/9000);
    if(total>64)return null;
    for(let idx=0;idx<total;idx++){
      bridge.broadcastTcp({type:'BEATMAP_CHUNK',xferId:'library-'+seed,idx,total,part:data.slice(idx*9000,(idx+1)*9000)});
    }
    return true;
  }
  const beatUpOn=()=>state.mode!==3&&state.beatUp;
  function getActiveSong() {
    if (state.mode === 3 || state.songTab === 0) {
      return Songs.BUILTIN_SONGS[state.selectedBuiltInIdx] || Songs.BUILTIN_SONGS[0];
    }
    if (state.songTab === 1) return state.customSong;
    return state.jamSong;
  }

  // Song phase belongs to the room host. Device latency remains local.
  let roomCycleMs=0;
  const cycleCache=new Map();
  function cycleKey(song){
    return 'jamhero:cycle:'+JSON.stringify([song.id,song.title,Math.round(song.duration*10),state.songTab===2?state.jamCfg:null]);
  }
  function readCycle(song){
    if(!song||beatUpOn())return 0;
    if(!bridge.isEffectiveHost())return roomCycleMs;
    const key=cycleKey(song);
    if(!cycleCache.has(key)){
      let ms=song.defaultCycleMs??0;
      try{
        const saved=localStorage.getItem(key);
        if(saved!==null && Number.isFinite(Number(saved)))ms=Number(saved);
      }catch{}
      cycleCache.set(key,ms);
    }
    return cycleCache.get(key);
  }
  function previewCycle(song){
    const {bars}=Game.auditionSchedule(song,readCycle(song));
    if(!bars.length)return toast(tr('Bài quá ngắn để nghe thử.'));
    audio.previewMp3Metronome(song,song.bpm,0,bars);
    toast(`${tr("Tiếng cao là Space · Mốc đầu")} `+bars[0].spaceTargetTime.toFixed(3)+' s');
  }
  function mountCycle(song,host){
    const panel=$id('cycleControls');
    if(!panel||!song)return;
    const schedule=Game.auditionSchedule(song);
    const {bars,beatSec}=schedule;
    if(!bars.length){panel.textContent=tr('Chưa có vòng beat cho bài này.');return}
    const first=Math.round(bars[0].spaceTargetTime*1000);
    const min=-Math.min(4000,Math.round(bars[0].startTime*1000));
    const max=Math.max(0,Math.min(4000,Math.floor((song.duration-bars[0].playEndTime-.35)*1000)));
    const clamp=v=>Math.max(min,Math.min(max,Math.round(v)));
    const baseline=clamp(song.defaultCycleMs??0);
    let ms=clamp(readCycle(song));
    panel.innerHTML=`
      ${host?`<button class="tapLaunch" id="tapCycle"><span>▶</span> ${tr("Căn nhịp bằng Space")}</button>
      <small>${tr("Bấm Space theo nhạc để căn nhịp.")}</small>`:''}
      <div><small id="cycleInfo" aria-live="polite"></small>${song.isMp3?`<button id="cycleListen">${tr("Thử nhịp")}</button>`:''}</div>
      <details><summary>${tr("Chỉnh nâng cao")}</summary>
      <div><label>${tr("Offset vòng beat")} <input id="cycleMs" type="number" step="1" min="${min}" max="${max}" ${host?'':'disabled'}> ms</label>
      <label>${tr("Space đầu")} <input id="cycleFirst" type="number" step=".001" min="${(first+min)/1000}" max="${(first+max)/1000}" ${host?'':'disabled'}> s</label></div>
      ${host?`<div class="cycleBtns">
      <button data-shift="-beat">${tr("−1 phách")}</button><button data-shift="-500">−500 ms</button>
      <button data-shift="0" title="${tr("Khôi phục offset của bài")}">${tr("Mặc định")} ${baseline} ms</button><button data-shift="500">+500 ms</button><button data-shift="beat">${tr("+1 phách")}</button></div>`:`<small>${tr("Chủ phòng đặt nhịp cho cả phòng")}</small>`}
      </details>`;
    const delta=$id('cycleMs'), target=$id('cycleFirst');
    function draw(){
      delta.value=ms;
      target.value=((first+ms)/1000).toFixed(3);
      const times=bars.slice(0,3).filter(b=>b.spaceTargetTime+ms/1000<song.duration)
        .map(b=>(b.spaceTargetTime+ms/1000).toFixed(3));
      $id('cycleInfo').textContent='Space · '+times.join(' → ')+' s';
      panel.querySelectorAll('[data-shift]').forEach(btn=>{
        const n=btn.dataset.shift;
        btn.disabled=n==='0'?ms===baseline:n.startsWith('-')?ms<=min:ms>=max;
      });
    }
    function set(v,notify=true){
      if(!host)return;
      audio.stopMp3Preview();
      ms=clamp(v);
      const key=cycleKey(song);
      cycleCache.set(key,ms);
      try{localStorage.setItem(key,String(ms))}catch{}
      // The lobby may have been re-rendered by a room update while listening.
      if(delta.isConnected) draw();
      else if(state.page==='lobby') mountCycle(getActiveSong(),bridge.isEffectiveHost());
      if(notify)broadcastRoomState();
    }
    if(host && ms!==readCycle(song))set(ms,false);
    draw();
    if(host){
      $id('tapCycle').onclick=()=>JH.TapSync.open({
        song,schedule,notes:collectAllSongNotes(song),audio,initial:ms,min,max,
        latency:Number(profile.settings.audioOffset)||0,apply:set
      });
      for(const input of [delta,target]){
        input.onchange=()=>Number.isFinite(input.valueAsNumber)?set(input===delta?input.valueAsNumber:input.valueAsNumber*1000-first):draw();
        input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}};
      }
      panel.querySelectorAll('[data-shift]').forEach(btn=>btn.onclick=()=>{
        const v=btn.dataset.shift;
        set(v==='0'?baseline:ms+(v.endsWith('beat')?(v[0]==='-'?-1:1)*beatSec*1000:Number(v)));
      });
    }
    $id('cycleListen')?.addEventListener('click',()=>previewCycle(song));
  }

  function getPeerListExcludingMe() {
    const { me, participantList } = bridge.getState();
    return participantList.filter((p) => p.id !== me.id);
  }

  function getPrimaryPeer() {
    const others = getPeerListExcludingMe();
    return others.length ? others[0] : null;
  }

  const dance=JH.Dance;
  const venues=JH.Venues;
  let venue=venues.read();
  dance.init('local');
  let danceHit;
  function getMyPeerInfo() {
    const r = Storage.getRankInfo(profile.rp);
    return {
      rp: profile.rp,
      tierName: r.name,
      hue: r.hue,
      instrument: Midi.isMidiSong(getActiveSong()) ? null : state.myInstrument,
      difficulty: state.difficulty,
      keyMode: state.keyMode,
      scoringMode: state.scoringMode,
      ready: state.ready,file:selectedFile(),look:dance.look(),
      colorPink: state.myColorPink,
    };
  }

  function broadcastHello() {
    bridge.broadcastTcp({ type: 'HELLO', info: getMyPeerInfo() });
  }

  let syncedRoomBeatmap = null;
  const incomingBeatmapBuf = new Map();

  function applySyncedBeatmapToSong(bm) {
    if (!bm) return;
    if (bm.isMp3 && state.customSong?.isMp3) {
      state.customSong.bpm = bm.bpm;
      state.customSong.beatOffsetSec = bm.beatOffsetSec;
      state.customSong.manualBpmOverride = Boolean(bm.manualBpmOverride);
      if (Array.isArray(bm.beatGrid) && bm.beatGrid.length) state.customSong.beatGrid = bm.beatGrid;
      if (Array.isArray(bm.autoCues) && bm.autoCues.length) state.customSong.autoCues = bm.autoCues;
      if (bm.masterPresetId && Beatmaps?.findPresetById) {
        const preset = Beatmaps.findPresetById(bm.masterPresetId);
        if (preset) state.customSong.masterBeatmap = preset;
      } else if (bm.customMasterBeatmap) {
        state.customSong.masterBeatmap = bm.customMasterBeatmap;
      }
    }
    const targetSong = bm.isMp3 ? state.customSong : getActiveSong();
    if (targetSong) {
      if (bm.customMasterBeatmap) {
        charts.set(targetSong, { text: '', delay: bm.chartDelayMs || 0, cues: [], masterBeatmap: bm.customMasterBeatmap });
      } else if (Array.isArray(bm.customCues)) {
        if (bm.customCues.length > 0) {
          charts.set(targetSong, { text: '', delay: bm.chartDelayMs || 0, cues: bm.customCues });
        } else {
          charts.delete(targetSong);
        }
      }
    }
  }

  function sendBeatmapToRoom(targetId = null) {
    if (!bridge.isEffectiveHost()) return;
    const song = getActiveSong();
    if (!song || song.isBuiltIn) return;
    const chartEntry = charts.get(song);
    const customCues = chartEntry?.cues || [];
    const customMaster = chartEntry?.masterBeatmap || null;
    if (!song.isMp3 && customCues.length === 0 && !customMaster) return;

    const builtInPresetId = !customMaster && song.masterBeatmap?.id && Beatmaps?.findPresetById(song.masterBeatmap.id)
      ? song.masterBeatmap.id
      : null;

    const payloadStr = JSON.stringify({
      songId: song.id,
      title: song.title,
      isMp3: Boolean(song.isMp3),
      bpm: song.bpm,
      beatOffsetSec: song.beatOffsetSec || 0,
      manualBpmOverride: Boolean(song.manualBpmOverride),
      masterPresetId: builtInPresetId,
      customMasterBeatmap: customMaster || (!builtInPresetId ? song.masterBeatmap || null : null),
      chartDelayMs: chartEntry?.delay || 0,
      beatGrid: song.isMp3 ? (song.beatGrid || []).slice(0, 2400) : [],
      autoCues: song.isMp3 && !builtInPresetId ? (song.autoCues || []).slice(0, 3200) : [],
      customCues: customCues.slice(0, 3200),
    });

    const chunkSize = 9000;
    const total = Math.max(1, Math.ceil(payloadStr.length / chunkSize));
    const xferId = 'bm-' + Date.now().toString(36);
    let idx = 0;

    function pushChunk() {
      if (idx >= total) return;
      const msg = {
        type: 'BEATMAP_CHUNK',
        xferId,
        idx,
        total,
        part: payloadStr.slice(idx * chunkSize, (idx + 1) * chunkSize),
      };
      idx++;
      if (targetId) bridge.sendTcpMessage(targetId, msg);
      else bridge.broadcastTcp(msg);
      if (idx < total) setTimeout(pushChunk, 22);
    }
    pushChunk();
  }

  function broadcastRoomState() {
    if (!bridge.isEffectiveHost()) return;
    bridge.broadcastTcp({
      type:'ROOM_STATE',file:selectedFile(),hostTitle:getActiveSong()?.title||'',difficulty:state.difficulty,
      cycleOffsetMs:readCycle(getActiveSong()),
      venue,beatUp: beatUpOn(),spaceEvery:state.spaceEvery,allowHolds:state.allowHolds,
      mode: state.mode,
      songTab: state.songTab,
      selectedBuiltInIdx: state.selectedBuiltInIdx,
      jamCfg: state.jamCfg,
      keyMode: state.keyMode,
      scoringMode: state.scoringMode,
      customMp3Meta: state.customSong?.isMp3
        ? {
            title: state.customSong.title,
            bpm: state.customSong.bpm,
            beatOffsetSec: state.customSong.beatOffsetSec,
            manualBpmOverride: Boolean(state.customSong.manualBpmOverride),
            duration: state.customSong.duration,
          }
        : null,
    });
  }

  function sendCustomMidiToRoom(songObj, targetId = null) {
    if (!songObj || songObj.isMp3) return;
    const packed = Midi.packSongChunks(songObj);
    state.customSyncProgress = 0.05;
    renderCurrentView();
    let idx = 0;
    function sendNext() {
      if (idx >= packed.chunks.length) {
        state.customSyncProgress = 1;
        renderCurrentView();
        return;
      }
      const chunkMsg = packed.chunks[idx++];
      if (targetId) bridge.sendTcpMessage(targetId, chunkMsg);
      else bridge.broadcastTcp(chunkMsg);
      state.customSyncProgress = idx / packed.chunks.length;
      if (state.page === 'lobby') updateLobbySyncBar();
      setTimeout(sendNext, 28);
    }
    sendNext();
  }

  // ===========================================================================
  // Cached Free4Talk Profile Slots (Zero Reload Flicker)
  // ===========================================================================
  function createPersonNode(participantId, { roleLabel = '', tone = 'var(--c)', small = false, hideRole = false } = {}) {
    const wrap = document.createElement('div');
    wrap.className = 'person';
    wrap.style.setProperty('--tone', tone);

    const avSlot = document.createElement('div');
    avSlot.className = 'profile-avatar-slot' + (small ? ' sm' : '');
    const avSize = small ? '30px' : '40px';
    avSlot.appendChild(bridge.getProfileElement('avatar', participantId, { width: avSize, height: avSize }));

    const textCol = document.createElement('div');
    const nameSlot = document.createElement('div');
    nameSlot.className = 'profile-name-slot' + (small ? ' sm' : '');
    nameSlot.appendChild(
      bridge.getProfileElement('name', participantId, {
        width: small ? '88px' : '118px',
        height: '22px',
        fontSize: small ? '12px' : '13px',
        fontWeight: 'bold',
        color: '#f5f7ff',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      })
    );
    textCol.appendChild(nameSlot);

    if (!hideRole && roleLabel) {
      const sm = document.createElement('small');
      sm.textContent = roleLabel;
      textCol.appendChild(sm);
    }
    wrap.append(avSlot, textCol);
    return wrap;
  }

  // ===========================================================================
  // Persistent Header & Minimized View
  // ===========================================================================
  function ensureShell() {
    const app = $id('app');
    if (state.displayMode === 'MINIMIZED') {
      const songTitle = getActiveSong()?.title || 'JamHero';
      const pct = state.session ? Math.round(state.session.getProgress() * 100) : 0;
      app.innerHTML = `
        <div class="row mini">
          ${icon('volume-x')}
          <div style="flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">
            <b>${escapeHtml(songTitle)}</b>
            <div class="meter"><i style="width:${pct}%"></i></div>
          </div>
          <span class="muted-tag">${tr("Audio Muted (Thu nhỏ)")}</span>
        </div>`;
      return;
    }

    if (!$id('jh-header')) {
      app.innerHTML = `
        <header id="jh-header">
          <button title="${tr("Trang chủ")}" class="brand" id="btn-home">
            <img src="./assets/logo.svg" alt="JamHero" />JAM<span>HERO</span>
          </button>
          <span id="env-badge" class="env-pill">LOCAL</span>
          <span id="fashionBtn" class="fashionWrap">
            <button type="button" id="shopFemBtn" class="danceButton femShopBtn" title="${tr("Mở Shop Đồ Nữ · 3D")}">${tr("Shop nữ")}</button>
            <button type="button" id="shopMaleBtn" class="danceButton maleShopBtn" title="${tr("Mở Shop Đồ Nam · 3D")}">${tr("Shop nam")}</button>
          </span>
          <button id="danceBtn" class="danceButton" hidden>3D</button>
          <div class="rating push" id="hdr-rating" title="${tr("Đồng → Bạc → Vàng → Bạch Kim → Kim Cương → Cao Thủ")}">
            <img id="hdr-gem" src="./assets/gem.svg" alt="Rank" />
            <div><b id="hdr-tier"></b><small id="hdr-rp"></small></div>
            <div class="meter"><i id="hdr-meter"></i></div>
          </div>
          <button id="btn-device" title="${tr("Mã thiết bị")}">${icon('smartphone')}<span class="hide">${tr("Mã thiết bị")}</span></button>
          <button id="btn-language" type="button" lang="${globalThis.JamHeroI18n.lang==='vi'?'en':'vi'}"
            title="${globalThis.JamHeroI18n.lang==='vi'?'Switch to English':'Chuyển sang tiếng Việt'}" aria-label="${globalThis.JamHeroI18n.lang==='vi'?'Switch to English':'Chuyển sang tiếng Việt'}">${globalThis.JamHeroI18n.lang==='vi'?'EN':'VI'}</button>
          <button id="btn-settings" title="${tr("Cài đặt")}" aria-label="${tr("Cài đặt")}">${icon('settings')}</button>
        </header>
        <main id="main"></main>
      `;
      $id('shopFemBtn').onclick=()=>{if(!state.countdownActive && state.page==='lobby')dance.shop(broadcastHello,0)};
      $id('shopMaleBtn').onclick=()=>{if(!state.countdownActive && state.page==='lobby')dance.shop(broadcastHello,1)};
      $id('danceBtn').onclick=()=>{dance.toggle();renderStage($id('main'))};
      $id('btn-home').addEventListener('click', () => {
        audio.stopMp3Preview();
        if (state.countdownActive) return;
        if (state.session) state.session.finish();
        navigate('lobby');
      });
      $id('btn-device').addEventListener('click', () => openModal('device'));
      $id('btn-language').onclick = () => {
        if (state.countdownActive || state.session || document.querySelector('dialog[open]')) return;
        globalThis.JamHeroI18n.toggle();
        app.replaceChildren();
        ensureShell();
        renderCurrentView();
        $id('btn-language')?.focus();
      };
      $id('btn-settings').addEventListener('click', () => openModal('settings'));
    }

    updateHeader();
  }

  function updateHeader() {
    if (state.displayMode === 'MINIMIZED') return;
    const language = $id('btn-language');
    if (language) language.hidden = state.page === 'play' || state.countdownActive;
    const rank = Storage.getRankInfo(profile.rp);
    const tierEl = $id('hdr-tier');
    const rpEl = $id('hdr-rp');
    const meterEl = $id('hdr-meter');
    const gemEl = $id('hdr-gem');
    const envEl = $id('env-badge');

    if (tierEl) tierEl.textContent = rank.name;
    if (rpEl) rpEl.textContent = `${rank.rp.toLocaleString('en-US')} / ${rank.nextRp.toLocaleString('en-US')} RP`;
    if (meterEl) meterEl.style.width = `${rank.progressPct.toFixed(1)}%`;
    if (gemEl) gemEl.style.filter = `hue-rotate(${rank.hue}deg)`;
    if (envEl) {
      const f4t = bridge.getState().mode === 'free4talk';
      envEl.textContent = f4t ? 'FREE4TALK' : beatUpOn()?'BEAT UP':'BEAT RUSH';
      envEl.className = 'env-pill' + (f4t ? ' live' : '');
    }
  }

  function navigate(pageName) {
    if (pageName !== 'lobby') {document.querySelector('.tapSync')?.close();audio.stopMp3Preview()}
    dance.stop();
    state.page = pageName;
    if (state.displayMode === 'MINIMIZED') {
      ensureShell();
      return;
    }
    ensureShell();
    renderCurrentView();
  }

  function renderCurrentView() {
    if (state.displayMode === 'MINIMIZED') {
      ensureShell();
      return;
    }
    updateHeader();
    const main = $id('main');
    if (!main) return;

    if (state.page === 'lobby') renderLobby(main);
    else if (state.page === 'play') renderStage(main);
    else if (state.page === 'result') renderResult(main);
  }

  // ===========================================================================
  // Shared voice room lobby
  // Record sleeves and the turntable use the same ink for each track.
  const inks=['#ff6339','#ff95b3','#a4baee','#efc34d','#8ad6be','#eabd9a','#cbd878'];
  function coverArt(i){
    const repeat=(n,f)=>Array.from({length:n},(_,k)=>f(k)).join('');
    const art=[
      repeat(9,k=>`<ellipse cx="50" cy="50" rx="20" ry="47" transform="rotate(${20*k} 50 50)"/>`),
      repeat(7,k=>`<path d="M-8 ${8+k*14} Q24 ${-20+k*14} 50 ${9+k*14} T110 ${8+k*14}" stroke-width="8"/>`),
      repeat(12,k=>`<circle cx="45" cy="100" r="${k*8+5}" stroke-width="4"/>`),
      repeat(6,k=>`<rect width="61" height="61" x="19" y="19" stroke-width="3" transform="rotate(${k*12} 50 50)"/>`),
      repeat(15,k=>`<path fill="#161817" d="M45 0h10l-5 50Z" transform="rotate(${24*k} 50 50)"/>`),
    ][i%5];
    return `<svg class="sleeve" aria-hidden="true" viewBox="0 0 100 100" style="background:${inks[i%inks.length]}" fill="none" stroke="#181917" stroke-width="2">${art}<circle cx="50" cy="50" r="9" fill="#fffbea"/></svg>`;
  }
  function recordPanel(song){
    if(!song)return '';
    const i=Math.max(0,Math.floor(Number(state.selectedBuiltInIdx)||0));
    return `<div class="recordPanel" style="--ink:${inks[i%inks.length]}">
      <div class="grooves" aria-hidden="true"></div>
      <div class="wax" aria-hidden="true"><div class="labelDisc">${coverArt(i)}</div></div>
      <div class="recordCopy">
        <div class="catalogNo">JH &nbsp; / &nbsp; ${song.isBuiltIn?String(i+1).padStart(2,'0'):'LOCAL'} &nbsp; + &nbsp; ${song.bpm} BPM</div>
        <h1>${escapeHtml(song.title)}</h1>
        <div class="byline">${escapeHtml(song.artist||'JamHero')}</div>
        ${song.objectUrl?`<div class="auditionSample"><button id="listenTrack" aria-pressed="false"><span>▶</span> ${tr("Nghe thử")}</button>
        <div class="wave" aria-hidden="true">${Array.from({length:48},(_,k)=>`<i style="height:${20+65*Math.abs(Math.sin(k*.26+i)*Math.cos(k*3.8))}%"></i>`).join('')}</div></div>`:''}
      </div>
    </div>`;
  }

  function renderLobby(main) {
    if($id('listenTrack')?.getAttribute('aria-pressed')==='true')audio.stopMp3Preview();
    $id('fashionBtn').hidden=false;
    $id('danceBtn').hidden=true;
    const isHost = bridge.isEffectiveHost();
    const lock = isHost ? '' : 'disabled';
    const isRank = false;
    if(beatUpOn()&&state.keyMode===8)state.keyMode=6;
    if(!beatUpOn()&&state.keyMode===6)state.keyMode=4;
    if (isRank && state.songTab !== 0) state.songTab = 0;

    const activeSong = getActiveSong();
    const waitingCustom=fileMissing();
    const tabs = [tr('Thư viện'), tr('Nhạc của tôi'), tr('Jam nhanh')];

    const indices = Songs.BUILTIN_SONGS.map((_, i) => i);
    const start = Songs.libraryStart || 0;
    const builtInHtml = recordPanel(state.songTab===0?activeSong:null) + indices.slice(start).concat(indices.slice(0,start)).map(i => {
      const s = Songs.BUILTIN_SONGS[i];
      const rec = profile.records[beatUpOn()?'beatup-'+s.id:s.id];
      const gradeTxt = rec ? rec.grade : '—';
      return `
        <button class="lbTrack ${i === state.selectedBuiltInIdx ? 'on' : ''}" data-song-idx="${i}" ${lock}>
          <span class="trackIndex">${i===state.selectedBuiltInIdx?'▶':String(i+1).padStart(2,'0')}</span>
          ${coverArt(i)}
          <span class="lbMeta"><b>${escapeHtml(s.title)}</b><small>${escapeHtml(s.artist||'JamHero')}</small></span>
          <span class="lbAvail"><em>${s.masterBeatmap?(s.masterBeatmap.notes.some(n=>n[1])?tr('Lời hát'):'Beatmap'):s.isMp3?'MP3':'MIDI'}</em></span>
          <span class="trackBpm">${s.bpm} BPM</span>
          <span class="trackTime">${Songs.formatDuration(s.duration)}</span>
          <strong>${gradeTxt}</strong>
        </button>`;
    }).join('') + `
      <div id="catalogRows" style="display:grid;gap:6px;flex:none"></div>
      <details style="flex:none;border:1px solid #3c5978;border-radius:10px;padding:10px;background:#101d34">
        <summary style="cursor:pointer;color:#89eaff;font-weight:bold">Beat Up · <span id="catalogCount"></span></summary>
        <p style="font-size:12px;line-height:1.5">${tr("Danh mục tham khảo. File đã lưu trùng tên hoặc mã bài sẽ tự hiện trong danh sách chơi.")}</p>
        <input hidden type="file" accept=".mp3,.wav,.ogg,.m4a,.flac,.aac" id="catalogPick">
        <div id="catalogMissing"></div>
      </details>`;

    // Tab 2: Bulletproof MP3 (Web Audio + HTML5 Audio fallback + Master Beatmap / Auto-BPM) OR MIDI .mid uploader
    const cs = state.customSong;
    const csChart = cs ? charts.get(cs) : null;
    const csMaster = cs ? (csChart?.masterBeatmap || cs.masterBeatmap || null) : null;
    const csMasterSum = csMaster && Beatmaps ? Beatmaps.summarizeMasterBeatmap(csMaster, state.difficulty) : null;
    const csCustomLrcCount = csChart?.cues?.length || 0;
    const activeChartEntry = activeSong ? chartFor(activeSong) : null;
    const activeHasMaster = Boolean(activeChartEntry?.masterBeatmap || activeSong?.masterBeatmap);
    const savedOffset = Number(profile.settings.audioOffset) || 0;

    const customHtml = `
      <div class="lbFile">${state.songTab===1&&cs?.objectUrl?recordPanel(cs):''}<details open id="localMusic" style="width:100%;flex:none;cursor:pointer"></details>
        <label for="input-audio-file" id="btn-file-drop" class="lbDrop" style="display:flex;align-items:center;justify-content:center;cursor:pointer;text-align:center;border-radius:10px;background:#191f30;min-height:92px;padding:10px">
          ${icon('upload')}
          <b>${state.mp3Analyzing
            ? tr('Đang phân tích BPM & nhịp Beat từ MP3…')
            : cs
              ? '' + escapeHtml(cs.title)
              : tr('Chọn hoặc thả nhạc vào đây')}</b>
          <small>${cs?.isMp3
            ? tr('Bấm để đổi bài hoặc thả thêm file.')
            : state.pendingChartLabel
              ? `${tr("Đã giữ sẵn \"")}${escapeHtml(state.pendingChartLabel)}${tr("\" · Giờ hãy chọn file .mp3!")}`
              : tr('MP3, WAV, MIDI · Có thể chọn kèm lời LRC và beatmap JSON.')}</small>
        </label>
        <input id="input-audio-file" multiple style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none" type="file" accept=".mp3,.wav,.ogg,.m4a,.aac,.flac,.mid,.midi,.json,.lrc,.txt" />

        <div class="bpm-card" style="padding:8px 10px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <b style="font-size:12px;color:#d6e4ff">${tr("Beatmap và lời hát")}</b>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <label for="input-chart-file" style="cursor:pointer;padding:4px 9px;border-radius:7px;background:#162440;border:1px solid #3f6298;font-size:11px;font-weight:700;color:var(--c)">
                ${tr("Thêm JSON / LRC")}
              </label>
              ${cs && cs.isMp3 ? `<button id="btn-open-lyric-studio" style="padding:4px 9px;min-height:26px;font-size:11px">${tr("✎ Sửa lời / Mốc")}</button>` : ''}
            </div>
          </div>
          <input id="input-chart-file" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none" type="file" accept=".jamhero.json,.json,.lrc,.txt" />
          <small style="color:${csMasterSum ? '#ffd166' : csCustomLrcCount ? '#67ff9a' : '#9eb0d0'}">
            ${csMasterSum && !csCustomLrcCount
              ? `${tr("✅ Đang dùng")} <b>${tr("Master Beatmap 4 cấp độ (")}${escapeHtml(csMasterSum.title || cs.title)})</b> ${tr("— Đã nhúng sẵn trong game, không cần nạp thêm file rời!")}`
              : csCustomLrcCount
                ? `${tr("✅ Đang dùng file LRC tùy chỉnh (")}${csCustomLrcCount} ${tr("mốc chữ hát).")}`
                : state.pendingChartLabel
                  ? `${tr("⏳ Đã nạp chờ \"")}${escapeHtml(state.pendingChartLabel)}${tr("\" — Hãy chọn file nhạc .mp3 ở Bước 1.")}`
                  : cs?.isMp3
                    ? tr('Đang tạo nốt tự động theo nhạc.')
                    : tr('Nếu chưa có beatmap, game sẽ tự tạo nốt theo bài hát.')}
          </small>
        </div>

        ${Math.abs(savedOffset) >= 15 ? `
          <div class="host-banner" style="justify-content:space-between;padding:5px 10px">
            <span>${tr("⚠️ Đang lưu độ trễ cũ")} <b>${savedOffset > 0 ? '+' : ''}${savedOffset} ms</b> ${tr("(có thể làm lệch nốt!)")}</span>
            <button id="btn-reset-zero-offset" class="primary" style="padding:3px 9px;min-height:24px;font-size:11px">${tr("Đặt về 0 ms")}</button>
          </div>
        ` : ''}

        ${cs && cs.isMp3 ? `
          <div class="bpm-card">
            <div class="bpm-head">
              <div style="display:flex;align-items:center;gap:8px">
                <input id="bpm-num-input" type="number" min="55" max="220" step="0.01" value="${cs.bpm}" style="width:84px;padding:4px 7px;background:#151e34;border:1px solid #3c5480;border-radius:7px;font:italic 800 20px Display,sans-serif;color:var(--g);text-align:center" />
                <span class="bpm-val" style="font-size:16px">BPM</span>
              </div>
              <span class="bpm-badge ${csMasterSum ? 'master' : ''}">${csMasterSum
                ? tr('★ Master Beatmap Thủ Công')
                : cs.htmlFallback || !cs.confidence
                  ? tr('BPM tạm tính')
                  : cs.manualBpmOverride
                    ? tr('Chỉnh tay')
                    : `Auto-Sync ${cs.confidence}%`} · ${Songs.formatDuration(cs.duration)}</span>
            </div>
            ${csMasterSum ? `
              <div class="master-box">
                <b>${tr("★ Beatmap 4 cấp độ khớp từng lời hát (")}${escapeHtml(csMasterSum.title || cs.title)}):</b><br/>
                ${tr("Đang chọn")} <b>${state.difficulty}</b> (${beatUpOn() ? 'Beat Up' : 'Audition'}): <b>${csMasterSum.current.total} ${tr("mũi tên")}</b>
                (${csMasterSum.current.vocal} ${tr("chữ lời hát")}${csMasterSum.current.bgm > 0 ? ` + ${csMasterSum.current.bgm} ${tr("nốt nhạc nền/solo")}` : ` ${tr("· đã lược hết BGM")}`})<br/>
                <span style="color:#a9bddb">Easy ${csMasterSum.byDiff.Easy.total} · Normal ${csMasterSum.byDiff.Normal.total} · Hard ${csMasterSum.byDiff.Hard.total} · Expert ${csMasterSum.byDiff.Expert.total}</span>
              </div>
            ` : `
              <div class="tempoLookup">
                ${cs.manualBpmOverride && cs.detectedBpm ? `<button id="bpm-reset-auto">${tr("Khôi phục nhịp tự dò (")}${cs.detectedBpm})</button>` : ''}
              </div>
            `}
            <details class="beatTools" ${state.beatToolsOpen ? 'open' : ''}>
              <summary style="cursor:pointer;color:#a7dbe9">${tr("Tinh chỉnh nhịp & Nghe thử (tuỳ chọn)")}</summary>
              <div class="bpm-controls">
                <button id="bpm-half" title="${tr("Chia đôi BPM nếu bị bắt gấp đôi")}">÷2</button>
                <button id="bpm-double" title="${tr("Nhân đôi BPM nếu bị bắt một nửa")}">×2</button>
                <button id="bpm-minus">-0.5</button>
                <button id="bpm-plus">+0.5</button>
                <button id="bpm-tap">Tap BPM</button>
                <button class="primary" id="bpm-check">${icon('volume-2')} ${tr("Nghe thử nhịp")}</button>
              </div>
              <label style="display:flex;align-items:center;gap:8px;font-size:11px">
                <span style="white-space:nowrap">${tr("Lệch nhịp đầu (Beat 1):")} <b id="mp3-off-val">${Math.round((cs.beatOffsetSec || 0) * 1000)} ms</b></span>
                <input id="mp3-off-range" type="range" min="0" max="${Math.round((60 / Math.max(55, cs.bpm)) * 1000)}" step="5" value="${Math.round((cs.beatOffsetSec || 0) * 1000)}" />
              </label>
            </details>
            <div class="bpm-note">
              ${csMasterSum
                ? `${tr("✓ Lối chơi")} <b>Beat Up</b>: <b>${tr("Mũi tên Cyan")}</b> ${tr("= Lời hát ·")} <b>${tr("Mũi tên Vàng")}</b> ${tr("= Guitar / Sáo / Trống!")}`
                : cs.htmlFallback
                  ? tr('Chế độ HTML5 Audio · Hãy bấm Tap BPM hoặc nhập BPM bài hát.')
                  : `${tr("✓ Đã tự khóa")} <b>${Math.floor((cs.beatGrid?.length || 0) / 4)} ${tr("ô nhịp 4/4")}</b> & <b>${cs.autoCues?.length || 0} ${tr("mốc nốt nhạc thật")}</b>${beatUpOn() ? ' cho Beat Up' : ` ${tr("(SPACE đúng Beat 4)")}`}!`}
            </div>
          </div>
        ` : ''}

        ${cs && !cs.isMp3 ? `
          <b>MIDI · ${cs.availableTracks.length} track · ${beatUpOn()?tr("Theo nốt MIDI"):cs.bpm+" BPM"} · ${Songs.formatDuration(cs.duration)}</b>
          <div id="lb-sync-status">
            ${state.customSyncProgress < 1
              ? `<progress max="1" value="${state.customSyncProgress}"></progress><small>${tr("Đang đồng bộ MIDI sang phòng (")}${Math.round(state.customSyncProgress * 100)}%)…</small>`
              : `<small class="cyan">${tr("✓ Đã sẵn sàng cho cả phòng")}</small>`}
          </div>
        ` : ''}
      </div>`;

    const jamHtml = `
      <div class="lbFile">
        <div class="jamBanner">${coverArt(['Rock','Pop','Lo-fi','Funk'].indexOf(state.jamCfg.style)+1)}<div><b>${escapeHtml(state.jamCfg.style)} Jam</b><small>${Number(state.jamCfg.bpm)} ${tr("BPM · Tông")} ${escapeHtml(state.jamCfg.tone)}</small></div></div>
        <b>${tr("Thể loại nhạc nền")}</b>
        <div class="lbRow">
          ${['Rock', 'Pop', 'Lo-fi', 'Funk'].map((st) =>
            `<button class="${state.jamCfg.style === st ? 'on' : ''}" data-jam-style="${st}" ${lock}>${st}</button>`
          ).join('')}
        </div>
        <b>${tr("Nhịp độ ·")} <output id="jam-bpm-out">${state.jamCfg.bpm}</output> BPM</b>
        <input id="jam-bpm-range" type="range" min="70" max="180" value="${state.jamCfg.bpm}" ${lock} />
        <b>${tr("Tông nhạc")}</b>
        <select id="jam-tone-sel" ${lock}>
          ${'C C# D D# E F F# G G# A A# B'.split(' ').map((t) =>
            `<option value="${t}" ${state.jamCfg.tone === t ? 'selected' : ''}>${t}</option>`
          ).join('')}
        </select>
      </div>`;

    main.innerHTML = `
      <div ${state.countdownActive?"inert":""} class="lobby roomLobby lbPage${state.mobileLobbyStep}">
        <div class="lbHead">
          <b class="roomHeading">${tr("Sảnh nhảy")}</b>
          <span id="roomCount"></span><div id="roomPlayers" aria-label="${tr("Thành viên phòng")}"></div>
          ${beatUpOn()?`<span class="lbHint">${icon('headphones')} ${tr("Beat Up · Bấm khi mũi tên chạm đích")}</span>` : `<span class="lbHint">${icon('headphones')} ${tr("Audition · Bấm")} <b>Space</b> ${tr("ở phách 4")}</span>`}
          <div class="lbNav lbRow">
            <button class="${state.mobileLobbyStep === 0 ? 'on' : ''}" data-mob="0">${tr("Bài nhạc")}</button>
            <button class="${state.mobileLobbyStep === 1 ? 'on' : ''}" data-mob="1">${tr("Thiết lập")}</button>
          </div>
        </div>


        <section class="lbLeft">
          <div class="lbRow">
            ${tabs.map((t, i) => `
              <button class="${state.songTab === i ? 'on' : ''}" data-tab="${i}" ${(!isHost || (isRank && i > 0)) ? 'disabled' : ''}>
                ${isRank && i > 0 ? icon('lock') : ''}${t}
              </button>
            `).join('')}
          </div>
          <div class="lbList">${[builtInHtml, customHtml, jamHtml][state.songTab]}</div>
          <small>${isHost?tr('Chọn bài để nghe thử và thiết lập trận.'):tr('Chủ phòng chọn bài và thiết lập. Bấm Sẵn sàng để vào lượt tiếp theo.')}</small>
        </section>

        <section class="lbRight">
          <div class="lbSetup">
            <div class="setupTitle"><b>${tr("Thiết lập trận")}</b><div class="lbWho" id="lb-who-bar"></div></div>
            ${venues.button(venue,isHost)}
            ${isRank?'':`<div class="lbRow">
              <b>${tr("Lối chơi")}</b>
              <button data-style="0" class="${!beatUpOn()?'on':''}" ${lock}>Audition</button>
              <button data-style="1" class="${beatUpOn()?'on':''}" ${lock}>Beat Up</button>
              ${beatUpOn()?`<button id="lyricsBtn" ${getActiveSong()?lock:'disabled'}>${activeChartEntry?.cues?.length || (activeHasMaster ? '★' : '＋')} ${tr("Lời hát")}</button>`:''}
            </div>`}
            ${beatUpOn()?`<div class="lbRow studioRow">${isHost&&activeSong?.isBuiltIn&&charts.has(activeSong)?`<button id="chartReset" title="${tr("Khôi phục beatmap của thư viện")}">${tr("Mặc định")}</button>`:''}<button id="studioBtn" ${activeSong?lock:'disabled'}>${tr("● Ghi nhịp")}</button>
            <label>Space <select id="spaceEvery" ${lock}>${[[-1,tr('Tự động')],[4,tr('Mỗi 4 nhịp')],[8,tr('Mỗi 8 nhịp')],[0,tr('Tắt')]].map(([v,name])=>'<option value="'+v+'" '+(v===state.spaceEvery?'selected':'')+'>'+name+'</option>').join('')}</select></label>
            <label><input id="allowHolds" type="checkbox" ${state.allowHolds?'checked':''} ${lock}> ${tr("Nốt giữ")}</label></div>
            <small class="cyan">${activeChartEntry?.masterBeatmap?.notes?.some(a=>['voice','voiceSpace'].includes(a[6]))?`${tr("Đã áp dụng bản ghi ·")} `+activeChartEntry.masterBeatmap.notes.filter(a=>['voice','voiceSpace'].includes(a[6])).length+` ${tr("tiếng")}`:activeHasMaster?tr('Beatmap 4 cấp độ'):activeChartEntry?.cues?.length?tr('Theo lời LRC'):tr('Tự động theo nhạc')} · ${!state.spaceEvery?tr('Đã tắt Space'):activeChartEntry?.masterBeatmap?.notes?.some(a=>a[6]==='voiceSpace')?tr('Space theo mốc đã đánh dấu'):tr('Space theo lời hoặc phách cuối chu kỳ.')}</small>`:''}
            <div class="lbRow">
              <b>${tr("Phím")}</b>
              <button class="${state.keyMode === 4 ? 'on' : ''}" data-keymode="4" ${lock}>4K &nbsp; ← ↓ ↑ →</button>
              ${beatUpOn()?`<button class="${state.keyMode===6?'on':''}" data-keymode="6" ${lock}>6K &nbsp; ↙ ← ↖ ↗ → ↘</button>`:''}
              ${beatUpOn()?'':`<button class="${state.keyMode === 8 ? 'on' : ''}" data-keymode="8" ${lock}>8K &nbsp; Numpad</button>`}
            </div>

            <div class="lbRow">
              <b>${tr("Độ khó")}</b>
              ${['Easy', 'Normal', 'Hard', 'Expert'].map((d) =>
                `<button class="${d === state.difficulty ? 'on' : ''}" data-diff="${d}" ${lock}>${d}</button>`
              ).join('')}
            </div>

            <div class="lbRow">
              <b>${tr("Tính điểm")}</b>
              ${Game.SCORING_MODES.map((sm) =>
                `<button class="${state.scoringMode === sm.id ? 'on' : ''}" data-scoremode="${sm.id}" title="${beatUpOn() ? (sm.id==='combo'?'Combo Attack · ×1–1.4 · ':sm.id==='accuracy'?'Accuracy 1M · ':'Perfect 500 · Great 400 · Cool 250 · Bad 100 · ')+'100 Combo ×1.3 · 400 Combo ×1.6' : sm.desc}" ${lock}>${sm.id==='audition'?'Classic':sm.name}</button>`
              ).join('')}
            </div>

            <div class="lbRow">
              <label for="challengePick">${tr("Mục tiêu cá nhân")}</label>
              <select id="challengePick" style="max-width:100%;min-width:0;background:#142136;color:#f2f5ff;border:1px solid #384961;border-radius:7px;padding:7px">
                <option value="">${tr("Tắt")}</option>
                ${Object.entries(Game.challenges).filter(([id])=>id!==(beatUpOn()?'streak':'combo')).map(([id,title])=>`<option value="${id}" ${id===chosenGoal()?'selected':''}>${title}</option>`).join('')}
              </select>
            </div>
            ${!beatUpOn()?`<small class="battleHint"><b>Del</b> ${tr("từ cấp 6 · Bấm ngược 3 phím đỏ để thêm 30% điểm. Finish có 1 phím đỏ.")}${state.mode>=2?` ${tr("3 Perfect liên tiếp (×2) khóa điểm từ lượt sau. Đạt Perfect để phá khóa.")}`:''}</small>`:''}
            ${activeSong&&!beatUpOn()?'<div id="cycleControls" class="cycleControls"></div>':''}


          </div>
        </section>

        <button class="primary lbAction" id="lb-action-btn" ${waitingCustom && state.mobileLobbyStep ? 'disabled' : ''}>
          <span class="lbNext">${tr("Thiết lập →")}</span>
          <span class="lbLaunch"></span>
        </button>
      </div>
    `;

    if(!isHost&&state.songTab===1){
      main.querySelectorAll('.lbFile button,.lbFile input:not(#input-audio-file),.lbFile select').forEach(el=>el.disabled=true);
      const drop=$id('btn-file-drop');
      if(drop){
        drop.querySelector('small').textContent=state.hostFile.startsWith('audio|')?`${tr("Chọn cùng tệp âm thanh trên máy ·")} `+state.hostTitle:tr('MIDI được đồng bộ từ chủ phòng');
        $id('input-audio-file').disabled=!state.hostFile.startsWith('audio|');
      }
    }
    updateLobbyWhoBar();
    wireLobbyEvents(main, isHost, waitingCustom);
    const listen=$id('listenTrack');
    if(listen)listen.onclick=()=>{
      const update=on=>{
        listen.setAttribute('aria-pressed',String(on));
        listen.innerHTML=on?`<span>■</span> ${tr("Dừng")}`:`<span>▶</span> ${tr("Nghe thử")}`;
      };
      if(listen.getAttribute('aria-pressed')==='true'){audio.stopMp3Preview();update(false);return}
      update(true);
      audio.previewTrack(activeSong,failed=>{
        update(false);
        if(failed)toast(tr('Không thể phát đoạn nhạc này.'));
      });
    };
    main.querySelectorAll('button[data-tab],button[data-style],button[data-diff],button[data-keymode],button[data-scoremode],button[data-song-idx]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.classList.contains('on'))));
    $id('challengePick')?.addEventListener('change',e=>{
      goals[goalMode()]=e.target.value;
    });
    mountCycle(activeSong,isHost);

  }

  function selectedFile(){
    if(state.songTab!==1||!state.customSong)return '';
    const s=state.customSong;
    return [s.isMp3?'audio':'midi',s.id,s.fileTitle||s.title,Math.round(s.duration)].join('|');
  }
  function fileMissing(){
    if(state.songTab===0)return !getActiveSong();
    return state.songTab===1 && (!selectedFile()||state.customSyncProgress<1||state.mp3Analyzing||
      (!bridge.isEffectiveHost() && state.hostFile!==selectedFile()));
  }
  function readyIds(){
    const ids=[bridge.getEffectiveHostId()];
    for(const p of bridge.getState().participantList){
      if(ids.includes(p.id))continue;
      const data=p.id===bridge.getState().me.id?getMyPeerInfo():state.peers.get(p.id);
      if(data?.ready && (state.songTab!==1||data.file===selectedFile()))ids.push(p.id);
    }
    return ids;
  }
  function updateLobbyWhoBar(){
    const strip=$id('roomPlayers');
    if(!strip)return;
    const {me,participantList}=bridge.getState(), host=bridge.getEffectiveHostId();
    const ready=readyIds(), present=new Set(participantList.map(p=>p.id));
    for(const child of [...strip.children])if(!present.has(child.dataset.id))child.remove();
    for(const p of participantList){
      let item=[...strip.children].find(el=>el.dataset.id===p.id);
      if(!item){
        item=document.createElement('div');
        item.dataset.id=p.id;
        item.className='roomPlayer';
        item.append(createPersonNode(p.id,{small:true,hideRole:true}));
        item.append(document.createElement('small'));
        strip.append(item);
      }
      item.classList.toggle('mine',p.id===me.id);
      item.classList.toggle('host',p.id===host);
      item.classList.toggle('ready',ready.includes(p.id));
      item.lastChild.textContent=p.id===host?tr('Chủ phòng'):ready.includes(p.id)?tr('✓ Sẵn sàng'):tr('Đang chờ');
    }
    $id('roomCount').textContent=ready.length+' / '+participantList.length+` ${tr("sẵn sàng")}`;
    const status=$id('lb-who-bar');
    const song=getActiveSong();
    status.textContent=fileMissing()?(state.hostTitle&&!bridge.isEffectiveHost()?`${tr("Cần bản nhạc ·")} `+state.hostTitle:tr('Chờ chọn nhạc')):state.songTab===2?song.title:song.title+' · '+song.bpm+' BPM';
    const btn=$id('lb-action-btn');
    btn.querySelector('.lbLaunch').textContent=state.countdownActive?tr('Đang vào trận…'):
      fileMissing()?tr('Chờ nhạc'):bridge.isEffectiveHost()?`${tr("Bắt đầu ·")} `+ready.length+` ${ready.length===1 && globalThis.JamHeroI18n.lang==="en"?"player":tr("người")}`:
      state.ready?tr('✓ Đã sẵn sàng · Hủy'):tr('Sẵn sàng');
    btn.disabled=state.countdownActive || (fileMissing() && !(window.matchMedia('(max-width:760px)').matches && !state.mobileLobbyStep));
  }

  function updateLobbySyncBar() {
    const el = $id('lb-sync-status');
    if (!el) return;
    el.innerHTML = state.customSyncProgress < 1
      ? `<progress max="1" value="${state.customSyncProgress}"></progress><small>${tr("Đang đồng bộ MIDI (")}${Math.round(state.customSyncProgress * 100)}%)…</small>`
      : `<small class="cyan">${tr("✓ Đã sẵn sàng cho cả phòng")}</small>`;
  }

  function wireLobbyEvents(main, isHost, waitingCustom) {
    $id('venueChoice').onclick=()=>{
      if(state.countdownActive || state.page!=='lobby')return;
      venues.open(venue,isHost,beatUpOn(),getActiveSong()?.bpm,id=>{
        if(!bridge.isEffectiveHost() || state.countdownActive || state.page!=='lobby')return false;
        venue=id;
        broadcastRoomState();
        renderCurrentView();
        return true;
      });
    };
    main.querySelectorAll('[data-mob]').forEach((b) =>
      b.addEventListener('click', () => {
        state.mobileLobbyStep = Number(b.dataset.mob);
        renderCurrentView();
      })
    );

    main.querySelectorAll('[data-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        audio.stopMp3Preview();
        state.songTab = Number(b.dataset.tab);
        state.ready = false;
        broadcastRoomState();
        renderCurrentView();
      })
    );

    main.querySelectorAll('[data-song-idx]').forEach((b) =>
      b.addEventListener('click', () => {
        state.selectedBuiltInIdx = Number(b.dataset.songIdx);
        state.ready = false;
        broadcastRoomState();
        renderCurrentView();
      })
    );

    // Handle MP3/WAV/OGG (bulletproof Web Audio + HTML5 Audio fallback) OR MIDI (.mid)
    const dropLabel = $id('btn-file-drop');
    const fileInput = $id('input-audio-file');
    const chartFileInput = $id('input-chart-file');

    const list26=$id('catalogRows');
    if(list26){
      const pick=$id('catalogPick');
      const openTrack=async(code,row,file)=>{
        if(!isHost||!bridge.isEffectiveHost()||state.countdownActive||loadingLocal||state.mp3Analyzing)return;
        audio.ensureContext();
        loadingLocal=true;drawCatalog();
        try{
          const cache=await loadLocal(row?.key||musicKey(file),!!row).catch(()=>null);
          if(row)file=cache?.file;
          if(!file)throw Error();
          if(!bridge.isEffectiveHost()||state.page!=='lobby'||state.countdownActive||state.songTab!==0)return;
          state.songTab=1;state.ready=false;
          if(code){state.beatUp=true;state.keyMode=6;}
          await handleUploadedFile(file,cache?.meta||null,code);
        }catch{toast(tr('Không mở được bài. Hãy thử ghép lại file nhạc.'))}
        finally{loadingLocal=false;drawLibrary();drawCatalog()}
      };
      list26.choose=(code,row)=>{
        if(row)return openTrack(code,row);
        pick.dataset.code=code;
        pick.value='';
        pick.click();
      };
      pick.onchange=()=>{if(pick.files[0])openTrack(pick.dataset.code,null,pick.files[0])};
      drawCatalog();
    }
    const localBox=$id('localMusic');
    if(localBox){
      localBox.openSong=async key=>{
        if(loadingLocal||state.mp3Analyzing)return;
        audio.ensureContext();
        loadingLocal=true;drawLibrary();
        try{
          const {file,meta}=await loadLocal(key,true);
          if(!file)throw Error();
          if(state.page==='lobby'&&state.songTab===1)await handleUploadedFile(file,meta);
        }catch{toast(tr('Không mở được bản lưu, hãy nhập lại file nhạc.'))}
        finally{loadingLocal=false;drawLibrary()}
      };
      drawLibrary();
    }

    function applyChartEntryToCurrentSong(entry, labelName = '') {
      if (!state.customSong) {
        state.pendingChartEntry = entry.masterBeatmap
          ? {...entry,...state.pendingChartEntry,masterBeatmap:entry.masterBeatmap}
          : {...state.pendingChartEntry,...entry};
        state.pendingChartLabel = labelName || 'Beatmap / LRC';
        toast(`${tr("Đã lưu sẵn \"")}${state.pendingChartLabel}${tr("\" · Bây giờ hãy chọn file nhạc .mp3 ở Bước 1!")}`, 3600);
        renderCurrentView();
        return;
      }
      state.pendingChartEntry = null;
      state.pendingChartLabel = '';
      if (entry.masterBeatmap) {
        const pm = entry.masterBeatmap;
        state.customSong.masterBeatmap = pm;
        if (pm.bpm) state.customSong.bpm = pm.bpm;
        if (pm.beatOffsetSec !== undefined) state.customSong.beatOffsetSec = pm.beatOffsetSec;
        if (Array.isArray(pm.beatGrid) && pm.beatGrid.length) {
          state.customSong.beatGrid = pm.beatGrid.slice();
        }
        charts.set(state.customSong, { text: '', delay: 0, cues: [], ...charts.get(state.customSong), masterBeatmap: pm });
        if (isHost) {if(!state.beatUp)state.keyMode=6;state.beatUp=true;}
        toast(`${tr("★ Đã gắn Master Beatmap 4 cấp độ \"")}${pm.title || labelName}${tr("\" khớp từng lời hát!")}`, 3600);
      } else if (entry.cues?.length) {
        charts.set(state.customSong, {...charts.get(state.customSong),...entry,masterBeatmap:state.customSong.masterBeatmap});
        if (isHost) {if(!state.beatUp)state.keyMode=6;state.beatUp=true;}
        toast(`${tr("✓ Đã gắn lời hát LRC (")}${entry.cues.length} ${tr("chữ) cho \"")}${state.customSong.title}"!`, 3600);
      }
      remember(state.customSong);
      broadcastRoomState();
      if (isHost && getPeerListExcludingMe().length > 0) sendBeatmapToRoom();
      renderCurrentView();
    }

    async function handleUploadedFile(file,saved,catalogCode) {
      if (!file || (!isHost && (!state.hostFile.startsWith('audio|') || /\.(json|txt|lrc|mid|midi)$/i.test(file.name)))) return;
      audio.stopMp3Preview();
      audio.ensureContext();
      if(saved===undefined && !/\.(json|lrc|txt)$/i.test(file.name)){
        try{saved=(await loadLocal(musicKey(file),false)).meta}catch{}
      }
      const name = file.name || 'Custom Track';

      if (/\.midi?$/i.test(name)) {
        if (!isHost) {
          toast(tr('Chỉ chủ phòng được nạp file .mid'));
          return;
        }
        try {
          const buf = await audio.readFileAsArrayBuffer(file);
          const parsed = Midi.parseMidiBinary(buf, name);
          if(state.customSong?.objectUrl)URL.revokeObjectURL(state.customSong.objectUrl);
          state.customSong = parsed;
          attachLocal(parsed,file,saved);
          if(state.pendingChartEntry){
            charts.set(parsed,state.pendingChartEntry);
            state.pendingChartEntry=null;
            state.pendingChartLabel='';
            if(!state.beatUp)state.keyMode=6;
            state.beatUp=true;
          }
          remember(parsed,file);
          toast(`${tr("Đã nạp MIDI \"")}${parsed.title}" (${parsed.bpm} BPM)`);
          broadcastRoomState();
          if (getPeerListExcludingMe().length > 0) sendCustomMidiToRoom(parsed);
          else {
            state.customSyncProgress = 1;
            renderCurrentView();
          }
        } catch (err) {
          toast(`${tr("Lỗi đọc file MIDI:")} ` + (err?.message || tr('Không hợp lệ')), 3200);
        }
        return;
      }

      if (/\.(json|lrc|txt)$/i.test(name)) {
        try {
          const txt = await file.text();
          const parsedMaster = Beatmaps?.parseJamHeroJson(txt);
          if (parsedMaster) {
            applyChartEntryToCurrentSong({ text: '', delay: 0, cues: [], masterBeatmap: parsedMaster }, name);
            return;
          }
          const parsedCues = JH.BeatUp?.parse ? JH.BeatUp.parse(txt, 0) : [];
          if (parsedCues.length > 0) {
            applyChartEntryToCurrentSong({ text: txt, delay: 0, cues: parsedCues }, name);
            return;
          }
          toast(tr('Tệp không chứa dữ liệu .jamhero.json hoặc mốc thời gian .lrc hợp lệ!'), 3400);
        } catch (err) {
          toast(`${tr("Lỗi đọc tệp Beatmap / LRC:")} ` + (err?.message || ''), 3200);
        }
        return;
      }

      if (/\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i.test(name) || (file.type && file.type.startsWith('audio/'))) {
        const cleanTitle = name.replace(/\.[^.]+$/, '').replace(/[<>&"'`]/g, '').slice(0, 64);
        const previousUrl=state.customSong?.objectUrl;
        const objectUrl = URL.createObjectURL(file);
        state.mp3Analyzing = true;
        if (!isHost && state.ready) { state.ready=false; broadcastHello(); }
        renderCurrentView();

        let audioBuffer = null;
        let tempo = null;
        let htmlFallback = false;
        let matchedMaster = state.pendingChartEntry?.masterBeatmap || null;

        try {
          const buf = await audio.readFileAsArrayBuffer(file);
          audioBuffer = await audio.decodeAudioFile(buf);
          if (!matchedMaster) {
            matchedMaster = Beatmaps?.findPresetForTrack(cleanTitle, audioBuffer.duration) || null;
          }
          if (matchedMaster) {
            tempo = {
              bpm: matchedMaster.bpm,
              beatOffsetSec: matchedMaster.beatOffsetSec || 0,
              firstDownbeatSec: matchedMaster.firstDownbeatSec || matchedMaster.beatOffsetSec || 0,
              chorusStartSec: 47.2,
              confidence: 100,
              candidates: [matchedMaster.bpm],
              beatGrid: (matchedMaster.beatGrid || []).slice(),
              autoCues: [],
              duration: audioBuffer.duration,
            };
          } else {
            tempo = saved?.timing?.bpm ? {...saved.timing,duration:audioBuffer.duration} : Bpm.detectFromAudioBuffer(audioBuffer);
          }
        } catch (decodeErr) {
          console.warn('[JamHero] Web Audio decodeAudioData fallback to HTML5 <audio>:', decodeErr);
          htmlFallback = true;
          try {
            const dur = await audio.loadHtmlAudioDuration(objectUrl);
            if (!matchedMaster) {
              matchedMaster = Beatmaps?.findPresetForTrack(cleanTitle, dur) || null;
            }
            tempo = matchedMaster
              ? {
                  bpm: matchedMaster.bpm,
                  beatOffsetSec: matchedMaster.beatOffsetSec || 0,
                  firstDownbeatSec: matchedMaster.firstDownbeatSec || 0,
                  confidence: 100,
                  candidates: [matchedMaster.bpm],
                  beatGrid: (matchedMaster.beatGrid || []).slice(),
                  autoCues: [],
                  duration: dur,
                }
              : { bpm: 120, beatOffsetSec: 0, confidence: 0, duration: dur };
          } catch (elErr) {
            URL.revokeObjectURL(objectUrl);
            state.mp3Analyzing = false;
            renderCurrentView();
            toast(`${tr("Trình duyệt không phát được tệp âm thanh này:")} ` + (elErr?.message || ''), 3400);
            return;
          }
        }

        if(previousUrl)URL.revokeObjectURL(previousUrl);
        state.customSong = {
          id: 'mp3-' + cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28),
          title: matchedMaster?.title ? `${matchedMaster.title} — ${matchedMaster.artist}` : cleanTitle,
          bpm: tempo.bpm,
          detectedBpm: tempo.bpm,
          beatOffsetSec: tempo.beatOffsetSec,
          detectedOffsetSec: tempo.beatOffsetSec,
          firstDownbeatSec: tempo.firstDownbeatSec || tempo.beatOffsetSec || 0,
          chorusStartSec: tempo.chorusStartSec || 0,
          confidence: tempo.confidence,
          candidates: tempo.candidates || [tempo.bpm],
          beatGrid: tempo.beatGrid || [],
          detectedBeatGrid: (tempo.beatGrid || []).slice(),
          autoCues: tempo.autoCues || [],
          masterBeatmap: matchedMaster,
          manualBpmOverride: false,
          duration: tempo.duration,
          stars: matchedMaster ? 4 : tempo.bpm >= 140 ? 4 : 3,
          isBuiltIn: false,
          isCustom: true,
          isMp3: true,
          htmlFallback,
          audioBuffer,
          objectUrl,
          availableTracks: [],
          tracks: {},
        };

        attachLocal(state.customSong,file,saved);
        const record=catalog26.find(r=>r[0]===(catalogCode||saved?.catalog));
        if(record){
          const [code,title,,bpm]=record;
          const song=state.customSong;
          personal.get(song).catalog=code;
          song.fileTitle=song.title;
          song.title=title;
          if(!saved?.timing?.manualBpmOverride&&!matchedMaster&&!saved?.master){
            song.bpm=bpm;
            song.beatGrid=Bpm.rebuildManualBeatGrid(bpm,song.beatOffsetSec,song.duration);
          }
        }
        if (state.pendingChartEntry) {
          const pend = state.pendingChartEntry;
          state.pendingChartEntry = null;
          state.pendingChartLabel = '';
          charts.set(state.customSong, {...charts.get(state.customSong),...pend});
          if(pend.masterBeatmap)state.customSong.masterBeatmap=pend.masterBeatmap;
          if (isHost) {if(!state.beatUp)state.keyMode=6;state.beatUp=true;}
        } else if (matchedMaster && isHost) {
          if(!state.beatUp)state.keyMode=6;
          state.beatUp = true;
        }

        if(!saved||isHost)remember(state.customSong,file);
        if (!isHost && syncedRoomBeatmap?.isMp3) {
          applySyncedBeatmapToSong(syncedRoomBeatmap);
        }

        state.mp3Analyzing = false;
        state.customSyncProgress = 1;
        toast(
          matchedMaster
            ? `${tr("★ Đã tự nhận diện \"")}${matchedMaster.title}" (${matchedMaster.bpm} ${tr("BPM · Beatmap 4 cấp độ khớp từng lời hát)!")}`
            : htmlFallback
              ? `${tr("Đã mở \"")}${cleanTitle}${tr("\" · HTML5 Audio, dùng tạm 120 BPM")}`
              : `${tr("Đã mở \"")}${cleanTitle}${tr("\" · Tự bắt chuẩn")} ${state.customSong.bpm} BPM & ${state.customSong.autoCues.length} ${tr("mốc nốt!")}`,
          3800
        );
        broadcastRoomState();
        if (isHost && getPeerListExcludingMe().length > 0) sendBeatmapToRoom();
        renderCurrentView();
        return;
      }

      toast(tr('Hãy chọn tệp nhạc (.mp3/.wav/.mid) hoặc tệp Beatmap/Lời hát (.jamhero.json/.lrc)'));
    }

    async function handleFileList(fileList) {
      if (!fileList || !fileList.length) return;
      const arr = Array.from(fileList);
      const isChart=f=>/\.(json|lrc|txt)$/i.test(f.name);
      const stem=f=>f.name.replace(/(?:\.jamhero)?\.[^.]+$/i,'').normalize().toLowerCase();
      const songs=arr.filter(f=>!isChart(f));
      const extras=arr.filter(isChart);
      if(!songs.length){
        for(const f of extras)await handleUploadedFile(f);
        return;
      }
      const unused=new Set(extras);
      for(const f of songs){
        const before=state.customSong;
        await handleUploadedFile(f);
        if(before===state.customSong)continue;
        for(const side of extras){
          if(songs.length>1 && (stem(side)!==stem(f)||songs.filter(other=>stem(other)===stem(f)).length!==1))continue;
          await handleUploadedFile(side);
          unused.delete(side);
        }
      }
      if(unused.size)toast(`${tr("Chưa ghép được")} `+unused.size+` ${tr("file lời hoặc beatmap. Chọn từng bài rồi thêm file tương ứng.")}`,5000);
    }

    if (dropLabel && fileInput) {
      dropLabel.addEventListener('dragover', (e) => { e.preventDefault(); dropLabel.classList.add('dragover'); });
      dropLabel.addEventListener('dragleave', () => dropLabel.classList.remove('dragover'));
      dropLabel.addEventListener('drop', (e) => {
        e.preventDefault();
        dropLabel.classList.remove('dragover');
        if (e.dataTransfer?.files?.length) handleFileList(e.dataTransfer.files);
      });
      fileInput.addEventListener('change', (e) => {
        const list = e.target.files ? Array.from(e.target.files) : [];
        e.target.value = '';
        if (list.length) handleFileList(list);
      });
    }

    chartFileInput?.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (f) handleUploadedFile(f);
    });

    $id('btn-open-lyric-studio')?.addEventListener('click', () => {
      $id('lyricsBtn')?.click();
      if (!$id('lyricsBtn') && state.customSong && isHost) {
        if(!state.beatUp)state.keyMode=6;
        state.beatUp = true;
        renderCurrentView();
        setTimeout(() => $id('lyricsBtn')?.click(), 30);
      }
    });


    $id('btn-reset-zero-offset')?.addEventListener('click', () => {
      profile.settings.audioOffset = 0;
      Storage.saveProfile(profile);
      toast(tr('✓ Đã đặt lại Độ trễ âm thanh về 0 ms chuẩn!'));
      renderCurrentView();
    });

    // MP3 BPM Direct Input, Candidate Pills & Fine-Tuning Controls
    if (state.customSong?.isMp3) {
      const cs = state.customSong;
      const updateBpm = (val, isAutoReset = false) => {
        const n = Number(val);
        if (!Number.isFinite(n)) return;
        cs.bpm = Math.max(55, Math.min(220, Number(n.toFixed(2))));
        if (isAutoReset && cs.detectedBeatGrid?.length) {
          cs.beatOffsetSec = cs.detectedOffsetSec || 0;
          cs.beatGrid = cs.detectedBeatGrid.slice();
          cs.manualBpmOverride = false;
        } else {
          cs.beatOffsetSec = (cs.beatOffsetSec || 0) % (60 / cs.bpm);
          cs.manualBpmOverride = true;
          cs.beatGrid = Bpm.rebuildManualBeatGrid(cs.bpm, cs.beatOffsetSec, cs.duration);
        }
        audio.stopMp3Preview();
        remember(cs);
        broadcastRoomState();
        if (isHost && getPeerListExcludingMe().length > 0) sendBeatmapToRoom();
        renderCurrentView();
      };
      $id('bpm-num-input')?.addEventListener('change', (e) => updateBpm(e.target.value));
      $id('bpm-reset-auto')?.addEventListener('click', () => {
        if (cs.detectedBpm) updateBpm(cs.detectedBpm, true);
      });
      const advanced = main.querySelector('.beatTools');
      if (advanced) advanced.ontoggle = () => { if (advanced.isConnected) state.beatToolsOpen = advanced.open; };
      $id('bpm-half')?.addEventListener('click', () => updateBpm(cs.bpm / 2));
      $id('bpm-double')?.addEventListener('click', () => updateBpm(cs.bpm * 2));
      $id('bpm-minus')?.addEventListener('click', () => updateBpm(cs.bpm - 0.5));
      $id('bpm-plus')?.addEventListener('click', () => updateBpm(cs.bpm + 0.5));
      $id('bpm-tap')?.addEventListener('click', () => {
        const now = performance.now();
        audio.playClick(true);
        state.tapBpmTimes = state.tapBpmTimes.filter((t) => now - t < 3500);
        state.tapBpmTimes.push(now);
        if (state.tapBpmTimes.length >= 4) {
          let sum = 0;
          for (let i = 1; i < state.tapBpmTimes.length; i++) sum += state.tapBpmTimes[i] - state.tapBpmTimes[i - 1];
          const avgMs = sum / (state.tapBpmTimes.length - 1);
          const tapped = Math.round((60000 / avgMs) * 2) / 2;
          updateBpm(tapped);
          toast(`Tap BPM: ${cs.bpm} BPM`);
        }
      });
      $id('bpm-check')?.addEventListener('click', () => {
        audio.ensureContext();
        if(!beatUpOn())return previewCycle(cs);
        audio.previewMp3Metronome(cs, cs.bpm, cs.beatOffsetSec || 0);
        toast(`${tr("Đang phát thử nhịp")} ${cs.bpm} ${tr("BPM tại đoạn điệp khúc MP3 (nhấn mạnh Beat 4)…")}`);
      });
      $id('mp3-off-range')?.addEventListener('input', (e) => {
        cs.beatOffsetSec = Number(e.target.value) / 1000;
        cs.manualBpmOverride = true;
        cs.beatGrid = Bpm.rebuildManualBeatGrid(cs.bpm, cs.beatOffsetSec, cs.duration);
        const lbl = $id('mp3-off-val');
        if (lbl) lbl.textContent = `${e.target.value} ms`;
        mountCycle(cs,isHost);
      });
      $id('mp3-off-range')?.addEventListener('change', () => {
        remember(cs);
        broadcastRoomState();
        if (isHost && getPeerListExcludingMe().length > 0) sendBeatmapToRoom();
      });
    }

    // Quick Jam controls
    main.querySelectorAll('[data-jam-style]').forEach((b) =>
      b.addEventListener('click', () => {
        state.jamCfg.style = b.dataset.jamStyle;
        state.jamSong = Songs.generateJamSong(state.jamCfg);
        broadcastRoomState();
        renderCurrentView();
      })
    );
    $id('jam-bpm-range')?.addEventListener('input', (e) => { $id('jam-bpm-out').textContent = e.target.value; });
    $id('jam-bpm-range')?.addEventListener('change', (e) => {
      state.jamCfg.bpm = Number(e.target.value);
      state.jamSong = Songs.generateJamSong(state.jamCfg);
      broadcastRoomState();
      renderCurrentView();
    });
    $id('jam-tone-sel')?.addEventListener('change', (e) => {
      state.jamCfg.tone = e.target.value;
      state.jamSong = Songs.generateJamSong(state.jamCfg);
      broadcastRoomState();
      renderCurrentView();
    });

    main.querySelectorAll('[data-style]').forEach((b) => (b.onclick = () => {
      if(!state.beatUp && b.dataset.style==='1')state.keyMode=6;
      state.beatUp = b.dataset.style === '1';
      if(!state.beatUp&&state.keyMode===6)state.keyMode=4;
      broadcastRoomState();
      renderCurrentView();
    }));
    $id('spaceEvery')?.addEventListener('change',e=>{state.spaceEvery=Number(e.target.value);broadcastRoomState()});
    $id('allowHolds')?.addEventListener('change',e=>{state.allowHolds=e.target.checked;broadcastRoomState()});
    $id('chartReset')?.addEventListener('click',()=>{
      if(isHost&&getActiveSong()?.isBuiltIn)applyChart(getActiveSong(),null);
    });
    $id('studioBtn')?.addEventListener('click',()=>{
      const song=getActiveSong();if(!isHost||!song)return;
      audio.stopMp3Preview();
      JH.Studio.open({song,old:chartFor(song),backing:collectAllSongNotes(song),audio,offset:profile.settings.audioOffset,save(entry){
        applyChart(song,entry)
      }});
    });
    $id('lyricsBtn')?.addEventListener('click', () => {
      const song = getActiveSong();
      if (!song || !isHost) return;
      audio.stopMp3Preview();
      JH.BeatUp.editor(song, chartFor(song), entry=>applyChart(song,entry));
    });
    // Beat Rush options: 4K/8K, Scoring Mode, Duet Color, Difficulty, Instrument
    main.querySelectorAll('[data-keymode]').forEach((b) =>
      b.addEventListener('click', () => {
        state.keyMode = Number(b.dataset.keymode);
        broadcastRoomState();
        broadcastHello();
        renderCurrentView();
      })
    );
    main.querySelectorAll('[data-scoremode]').forEach((b) =>
      b.addEventListener('click', () => {
        state.scoringMode = b.dataset.scoremode;
        broadcastRoomState();
        broadcastHello();
        renderCurrentView();
      })
    );
    main.querySelectorAll('[data-color]').forEach((b) =>
      b.addEventListener('click', () => {
        state.myColorPink = b.dataset.color === '1';
        broadcastHello();
        renderCurrentView();
      })
    );
    main.querySelectorAll('[data-diff]').forEach((b) =>
      b.addEventListener('click', () => {
        state.difficulty = b.dataset.diff;
        broadcastRoomState();
        state.ready = false;
        broadcastHello();
        renderCurrentView();
      })
    );
    $id('lb-action-btn')?.addEventListener('click', () => {
      audio.ensureContext();
      audio.stopMp3Preview();
      if (window.matchMedia('(max-width:760px)').matches && state.mobileLobbyStep === 0) {
        state.mobileLobbyStep = 1;
        renderCurrentView();
        return;
      }
      if (fileMissing()) {
        toast(tr('Hãy chọn tệp MP3 hoặc MIDI trước khi bắt đầu'));
        return;
      }
      if (!bridge.isEffectiveHost()) {
        state.ready = !state.ready;
        broadcastHello();
        renderCurrentView();
        return;
      }
      initiateMatchStart();
    });
  }

  // ===========================================================================
  // Match Start & Synchronized Countdown
  // ===========================================================================
  function initiateMatchStart() {
    const song = getActiveSong();
    if (!song) {
      toast(tr('Chưa có bài nhạc để bắt đầu'));
      return;
    }
    const seed = Math.floor(Math.random() * 900000) + 100000;
    const customCues = beatUpOn() ? (charts.get(song)?.cues || []) : [];
    const libraryEdit=beatUpOn()&&sendLibraryEdit(song,seed);
    if(libraryEdit===null)return toast(tr('Beatmap quá lớn để gửi cho phòng.'));
    const matchCfg = {
      libraryEdit,
      participants:readyIds(),
      cycleOffsetMs:readCycle(song),
      venue,beatUp: beatUpOn(),spaceEvery:state.spaceEvery,allowHolds:state.allowHolds,
      // Only inline small custom cue lists in START_MATCH; large beatmaps already synced via BEATMAP_CHUNK
      cues: customCues.length <= 450 ? customCues : [],
      beatDifficulty: state.difficulty,
      mode: state.mode,
      songTab: state.songTab,
      selectedBuiltInIdx: state.selectedBuiltInIdx,
      jamCfg: state.jamCfg,
      keyMode: state.keyMode,
      scoringMode: state.scoringMode,
      hostColorPink: state.myColorPink,
      seed,
    };
    bridge.broadcastTcp({ type: 'START_MATCH', matchCfg });
    runCountdownAndLaunch(matchCfg);
  }

  function runCountdownAndLaunch(matchCfg) {
    if (state.countdownActive||state.session) return;
    const myId=bridge.getState().me.id;
    const ids=matchCfg?.participants;
    if(!Array.isArray(ids)||!ids.includes(myId)||(!bridge.isEffectiveHost()&&!state.ready)||fileMissing()){
      if(state.page==='lobby')toast(tr('Trận đã bắt đầu · Bạn có thể sẵn sàng cho lượt sau'));
      return;
    }
    document.querySelector('dialog.venuePicker')?.close();
    state.matchIds=[...new Set(ids.filter(id=>typeof id==='string'))];
    state.ready=false;
    for(const id of state.matchIds){const p=state.peers.get(id);if(p)p.ready=false}
    broadcastHello();
    document.querySelector('.lyricEditor,.studio,.tapSync')?.close();
    audio.stopMp3Preview();
    if (matchCfg) {

      if (matchCfg.songTab !== undefined) state.songTab = Number(matchCfg.songTab);
      if (matchCfg.selectedBuiltInIdx !== undefined) state.selectedBuiltInIdx = Number(matchCfg.selectedBuiltInIdx);
      if (matchCfg.jamCfg) {
        state.jamCfg = { ...state.jamCfg, ...matchCfg.jamCfg };
        state.jamSong = Songs.generateJamSong(state.jamCfg);
      }
      venue=venues.valid(matchCfg.venue);
        state.beatUp = !!matchCfg.beatUp;state.spaceEvery=matchCfg.spaceEvery??-1;state.allowHolds=matchCfg.allowHolds!==false;
      if (matchCfg.beatDifficulty) state.difficulty = matchCfg.beatDifficulty;
      if (matchCfg.keyMode !== undefined) state.keyMode = Number(matchCfg.keyMode);
      if(beatUpOn()&&state.keyMode===8)state.keyMode=6;
      if (matchCfg.scoringMode !== undefined) state.scoringMode = matchCfg.scoringMode;
    }

    document.querySelector('.fashion')?.close();
    state.countdownActive = true;
    document.querySelector('.roomLobby')?.setAttribute('inert','');
    updateLobbyWhoBar();
    audio.ensureContext();
    const countEl = $id('count');
    let n = 3;
    countEl.textContent = String(n);
    audio.playClick(false);

    const id = setInterval(() => {
      n--;
      if (n > 0) {
        countEl.textContent = String(n);
        audio.playClick(false);
      } else {
        clearInterval(id);
        countEl.textContent = '';
        audio.playClick(true);
        state.countdownActive = false;
        launchGameplay(matchCfg);
      }
    }, 600);
  }

  // ===========================================================================
  // SCREEN 3: BEAT RUSH / BEAT UP GAMEPLAY STAGE
  // ===========================================================================
  function collectAllSongNotes(song) {
    if (!song || song.isMp3) return [];
    const list = [];
    for (const [tName, arr] of Object.entries(song.tracks || {})) {
      for (const n of arr) list.push({ t: n.t, d: n.d, m: n.m, v: n.v, inst: tName });
    }
    if (Array.isArray(song.extraBacking)) {
      for (const n of song.extraBacking) list.push(n);
    }
    return list;
  }

  function updateAutoSyncButton(stepMs) {
    const btn = $id('btn-auto-sync');
    if (!btn) return;
    if (!stepMs || Math.abs(stepMs) < 20) {
      btn.hidden = true;
      return;
    }
    btn.hidden = false;
    const sign = stepMs > 0 ? '+' : '';
    btn.textContent = `${tr("⚡ Tự khớp nhịp (")}${sign}${stepMs}ms)`;
  }

  function launchGameplay(matchCfg) {
    const song = getActiveSong();
    if (!song) {
      navigate('lobby');
      return;
    }
    for (const p of state.peers.values()) p.finalResult = null;

    state.activeMatchSong = song;
    const isHost = bridge.isEffectiveHost();
    const isDuet = false;
    const peer = getPrimaryPeer();
    const mySlot = isDuet ? (isHost ? 'p1' : 'p2') : 'p1';
    if (isDuet && !isHost) {
      state.myColorPink = !matchCfg?.hostColorPink;
    }

    state.showTouchPad = window.matchMedia('(max-width:820px), (pointer:coarse)').matches;
    state.page = 'play';
    ensureShell();

    const chartEntry = song.isBuiltIn && !isHost
      ? (matchCfg?.libraryEdit ? roomCharts.get(matchCfg.seed) : null)
      : charts.get(song);
    roomCharts.clear();
    const activeCues =
      matchCfg?.cues && matchCfg.cues.length > 0 ? matchCfg.cues : chartEntry?.cues || [];
    const activeMasterBeatmap = chartEntry?.masterBeatmap || song.masterBeatmap || null;
    const activeChartDelayMs = chartEntry?.delay || 0;

    state.ranks=JH.LiveRanks.create({
      me:bridge.getState().me.id||'local',players:state.matchIds.filter(id=>id!==bridge.getState().me.id),
      bot:false,beatUp:beatUpOn(),person:createPersonNode,seed:matchCfg?.seed||2026
    });
    renderStage($id('main'), song);

    state.session = Game.createBeatRushSession({
      challengeId:chosenGoal(),
      beatUp: beatUpOn(),spaceEvery:state.spaceEvery,allowHolds:state.allowHolds,
      cues: activeCues,
      masterBeatmap: activeMasterBeatmap,
      chartDelayMs: activeChartDelayMs,
      song,
      backingNotes: collectAllSongNotes(song),
      mode: state.matchIds.length>1?4:0,
      keyMode: state.keyMode,
      scoringMode: state.scoringMode,
      difficulty: state.difficulty,
      mySlot,
      myColorPink: state.myColorPink,
      myInstrument: Midi.isMidiSong(song) ? null : state.myInstrument,
      audioOffsetMs: profile.settings.audioOffset,
      cycleOffsetMs: Number(matchCfg?.cycleOffsetMs)||0,
      beatGuideEnabled: state.beatGuide,
      seed: matchCfg?.seed || 2026,
      audio,
      hasHumanPeer:true,
      onSendUdp: payload=>{
        danceHit?.(bridge.getState().me.id,payload);
        bridge.broadcastUdp(state.ranks.local(payload));
      },
      onBotJudge: (judge,stats)=>state.ranks.bot(judge,stats),
      onFinish: (summary) => handleMatchFinished(summary),
      onAutoSyncHint: (stepMs) => updateAutoSyncButton(stepMs),
      getHudEl: (id) => $id('g' + id),
    });
  }

  function renderStage(main, songObj = null) {
    $id('fashionBtn').hidden=true;
    $id('danceBtn').hidden=false;
    $id('danceBtn').textContent=dance.enabled()?tr('Tắt 3D'):tr('Bật 3D');
    const song = songObj || state.activeMatchSong || getActiveSong();
    const isDuet = false;
    const isVs = state.matchIds.length>1;
    const mineColor = isDuet && state.myColorPink ? 'var(--p)' : 'var(--c)';
    const otherColor = mineColor === 'var(--c)' ? 'var(--p)' : 'var(--c)';
    const scoreMeta = Game.SCORING_MODES.find((m) => m.id === state.scoringMode) || Game.SCORING_MODES[0];

    const statHtml = (label, id, col = 'white') =>
      `<div><small>${label}</small><b id="g${id}" style="color:${col}">0</b></div>`;

    const reaction=id=>`<span class="vsFace" id="g${id}Face"><svg viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="2" width="28" height="28" rx="10" fill="currentColor"/><g stroke="#111529" fill="none" stroke-width="2.6" stroke-linecap="round"><path class="eyes" d="M9 13h3m8 0h3"/><path class="mouth" d="M10 19q6 7 12 0"/></g></svg><small></small></span>`;
    const padHtml = state.keyMode===6
      ? '<div class="arrow-grid" style="grid-template-columns:repeat(2,50px)">'+['UL','UR','L','R','DL','DR'].map(dir=>`<button data-dir="${dir}">${Game.ARROWS[dir].glyph}</button>`).join('')+'</div>'
      : state.keyMode === 8
      ? `<div class="arrow-grid">
          <button data-dir="UL">↖</button><button data-dir="U">↑</button><button data-dir="UR">↗</button>
          <button data-dir="L">←</button><span class="empty-cell"></span><button data-dir="R">→</button>
          <button data-dir="DL">↙</button><button data-dir="D">↓</button><button data-dir="DR">↘</button>
        </div>`
      : `<div class="arrow-grid mode4">
          <button data-dir="L">←</button><button data-dir="D">↓</button><button data-dir="U">↑</button><button data-dir="R">→</button>
        </div>`;

    main.innerHTML = `
      <div id="stage" class="${beatUpOn() ? 'beatUp'+(state.spaceEvery?' withSpace':'') : ''}" style="--mine:${mineColor}">
        <div class="deckinfo">
          <strong>${escapeHtml(song?.title || '')}</strong>
          <span style="color:${mineColor}">${beatUpOn() ? 'Beat Up · ' : ''}${state.keyMode} ${tr("Phím ·")} ${beatUpOn() && !song?.isMp3 ? (charts.has(song) ? tr('Theo lời') : tr('Theo giai điệu')) : (song?.bpm || 120) + ' BPM'} · ${beatUpOn() && scoreMeta.id === 'audition' ? 'Classic' : scoreMeta.name}${dance.isExclusiveSong?.(song) ? ` · <b style="color:#ffd166">${tr("★ Vũ đạo gốc")}</b>` : ''}</span>
          <span class="clock" id="gclock">0:00 / ${Songs.formatDuration(song?.duration || 0)}</span>
        </div>
        <div class="track"><div id="gtrack" style="width:0%"></div></div>
        <div class="field">
          <div class="hud">
            ${statHtml(tr('Điểm'), 'score')}
            ${chosenGoal()?statHtml(Game.challenges[chosenGoal()].split(' · ')[0],'challenge','#72f5ce'):''}
            ${statHtml('Combo', 'combo', mineColor)}
            ${statHtml('Max Perfect', 'max', 'var(--g)')}
            ${isVs ? statHtml('Perfect', 'chain', 'var(--g)') : ''}
          </div>
          <div class="board">
            <div class="runway"></div><canvas id="gcanvas"></canvas>
          </div>
          <aside class="liveRanks" aria-label="${tr("Xếp hạng trong trận")}">
            <div class="liveTitle">${icon('trophy')} ${tr("Xếp hạng")} ${isVs&&!beatUpOn()?reaction('me'):''} <span class="liveCount"></span></div>
            <div class="liveRows" role="list"></div>
            <div class="liveMetrics"><span>${tr("Hạng")} <b id="ggrade">SSS</b></span><span>Accuracy <b id="gacc">—</b></span></div>
          </aside>
        </div>

        ${state.showTouchPad ? `
          <div class="touch-pad" id="stage-touch-pad">
            ${padHtml}
            <button class="space-trigger" id="btn-touch-space">SPACE</button>
          </div>
        ` : ''}

        <div id="timing">
          <span>${tr("Sớm")}</span><div class="aim"><i id="gpin"></i></div><span>${tr("Muộn")}</span>
          <b id="gdelta">${beatUpOn() ? (state.keyMode===6?tr('Chạm vòng đích'):tr('Chạm vạch vàng')) : tr('Space ở nhịp 4')}</b>
          <button id="btn-auto-sync" hidden title="${tr("Tự động bù độ trễ loa/tai nghe dựa trên các nhịp bạn vừa bấm")}"></button>
        </div>
        <div class="toolbar">
          <span class="hint">
            ${beatUpOn()
              ? (state.allowHolds?`${tr("Giữ đến hết đuôi ·")} `:'')+(state.spaceEvery?tr('Bấm Space khi hai vệt sáng gặp nhau ở giữa'):tr('Bấm khi chạm vạch'))
              : state.keyMode === 8
                ? `<b>${tr("8 Phím:")}</b> ${tr("Numpad 1-4, 6-9 hoặc Q W E / A D / Z X C ·")} <b>SPACE</b> ${tr("đúng nhịp Beat 4")}`
                : `<b>${tr("4 Phím:")}</b> ${tr("Mũi tên ← ↓ ↑ → hoặc W A S D ·")} <b>SPACE</b> ${tr("đúng nhịp Beat 4")}`}
          </span>
          <span class="push"></span>
          ${beatUpOn()?'':`<button id="gdel" aria-pressed="false" title="${tr("Từ cấp 6, đảo 3 mũi tên đỏ để nhận thêm 30%. Finish Move luôn có 1 phím đỏ.")}">${tr("DEL · Tắt")}</button>`}
          <button id="btn-beat-guide"  class="${state.beatGuide ? 'on' : ''}" title="${beatUpOn() ? tr('Gõ khi mũi tên đến vạch') : tr('Gõ nhịp 1-2-3-4')}">${icon('volume-2')} ${beatUpOn() ? tr('Gõ theo nốt') : tr('Nhịp 1-2-3-4')}: ${state.beatGuide ? tr('Bật') : tr('Tắt')}</button>
          <button id="btn-toggle-pad">${state.showTouchPad ? tr('Ẩn phím ảo') : tr('Hiện phím ảo')}</button>
          <button id="btn-stage-cal">${icon('settings')} Loa (${profile.settings.audioOffset}ms)</button>
          <button class="end" id="btn-stage-finish">${icon('flag')} ${tr("Kết thúc")}</button>
        </div>
      </div>
    `;

    state.ranks?.mount(main);
    const me=bridge.getState().me.id;
    danceHit=dance.show(main.querySelector('.runway'),{venue,
      session:()=>state.session?.danceState(),
      players:()=>[{id:me,look:dance.look()},...state.matchIds.filter(id=>id!==me&&state.peers.has(id)).map(id=>({id,look:dance.clean(state.peers.get(id)?.look)}))],
      name:id=>bridge.getProfileElement('name',id,{width:'86px',height:'20px',fontSize:'11px',color:'#ffffff'})
    });
    if(dance.enabled() && !danceHit) toast(tr("Không thể hiện nhân vật. Kiểm tra WebGL trên trình duyệt."));
    if(beatUpOn())queueMicrotask(()=>{
      if(state.page==='play'&&state.session&&!state.session.getBars().some(a=>a.space&&a.mine)){
        $id('stage')?.classList.remove('withSpace');
        const hint=main.querySelector('.toolbar .hint');
        if(hint)hint.textContent=(state.keyMode===6?tr('Bấm khi vào vòng'):tr('Bấm khi chạm vạch'))+(state.allowHolds?` ${tr("· Giữ đến hết đuôi")}`:'');
      }
    });
    main.querySelectorAll('#stage-touch-pad [data-dir]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        if (state.session) state.session.pressArrow(btn.dataset.dir);
      });
    });
    main.querySelectorAll('#stage-touch-pad [data-dir]').forEach(btn=>{
      btn.onlostpointercapture=()=>state.session?.releaseArrow(btn.dataset.dir);
    });
    $id('btn-touch-space')?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (state.session) state.session.pressSpace();
    });

    $id('btn-auto-sync')?.addEventListener('click', () => {
      if (!state.session) return;
      const nextOff = state.session.applySuggestedAutoSync();
      profile.settings.audioOffset = nextOff;
      Storage.saveProfile(profile);
      const calBtn = $id('btn-stage-cal');
      if (calBtn) calBtn.innerHTML = `${icon('settings')} Loa (${nextOff}ms)`;
      toast(`${tr("⚡ Đã tự khớp nhịp loa/tai nghe:")} ${nextOff > 0 ? '+' : ''}${nextOff} ms!`);
    });

    $id('gdel')?.addEventListener('click',()=>state.session?.toggleDel());
    $id('btn-beat-guide')?.addEventListener('click', (e) => {
      state.beatGuide = !state.beatGuide;
      if (state.session && state.session.setBeatGuide) state.session.setBeatGuide(state.beatGuide);
      const btn = e.currentTarget;
      btn.classList.toggle('on', state.beatGuide);
      btn.innerHTML = `${icon('volume-2')} ${beatUpOn() ? tr('Gõ theo nốt') : tr('Nhịp 1-2-3-4')}: ${state.beatGuide ? tr('Bật') : tr('Tắt')}`;
      toast(state.beatGuide ? (beatUpOn() ? tr('Bật tiếng gõ theo mũi tên') : tr('Bật tiếng gõ theo phách')) : tr('Tắt tiếng gõ'));
    });
    $id('btn-toggle-pad')?.addEventListener('click', () => {
      state.showTouchPad = !state.showTouchPad;
      renderStage(main, song);
    });
    $id('btn-stage-cal')?.addEventListener('click', () => openModal('settings'));
    $id('btn-stage-finish')?.addEventListener('click', () => {
      if (state.session) state.session.finish();
    });
  }

  function handleMatchFinished(summary) {
    state.session = null;
    const song = state.activeMatchSong || getActiveSong();
    const peer = getPrimaryPeer();
    const liveScores=state.ranks?.scores()||new Map();
    const won = summary.stats.score >= Math.max(0,...liveScores.values());

    bridge.broadcastTcp({
      type: 'FINAL_SCORE',round:state.ranks?.seed,
      counts: summary.stats.counts.slice(0,5),
      maxCombo: summary.stats.maxCombo,
      skipped: summary.stats.skipped || 0,
      score: summary.stats.score,
      accuracy: summary.stats.counts.some(Boolean)?Number(summary.stats.accuracy.toFixed(1)):0,
      maxPerfect: summary.stats.maxPerfect,
    });

    const unplayed=!summary.stats.counts.some(Boolean);
    const outcome = unplayed ? {
      gradeInfo:{grade:'—',color:'#aeb9d5'},rpDelta:0,rankInfo:Storage.getRankInfo(profile.rp),
    } : Storage.recordSongResult(profile, {
      songId: beatUpOn()?'beatup-'+song?.id:song?.id,
      isBuiltIn: Boolean(song?.isBuiltIn),
      mode: state.matchIds.length>1?2:0,
      score: summary.stats.score,
      accuracy: summary.stats.accuracy,
      maxPerfect: summary.stats.maxPerfect,
      won,
      opponentCount: Math.max(0,liveScores.size-1),
    });

    state.lastResult = {
      ...summary,unplayed,cash:unplayed?0:dance.reward(summary.stats),liveScores,beatUp:beatUpOn(),difficulty:state.difficulty,
      players: [...liveScores.keys()].filter(id=>id!==bridge.getState().me.id),
      songTitle: song?.title || '',
      isBuiltIn: Boolean(song?.isBuiltIn),
      won,
      ...outcome,
    };

    broadcastHello();
    navigate('result');
  }

  // ===========================================================================
  // SCREEN 4: RESULTS & ROOM LEADERBOARD
  // ===========================================================================
  function renderResult(main) {
    $id('fashionBtn').hidden=true;
    $id('danceBtn').hidden=true;
    const res = state.lastResult;
    if (!res) {
      navigate('lobby');
      return;
    }
    const { stats, gradeInfo, rpDelta, rankInfo, duetSynergy, won } = res;
    const isHost = bridge.isEffectiveHost();
    const scoreMeta = Game.SCORING_MODES.find((m) => m.id === res.scoringMode) || Game.SCORING_MODES[0];

    main.innerHTML = `
      <div class="results scoreSheet">
        <div class="scoreTitle">
          <div><small>${res.beatUp?'BEAT UP':'AUDITION'} ${tr("&nbsp; / &nbsp; Sảnh nhảy ·")} ${res.keyMode||4}K · ${res.difficulty}</small>
          <h2>${escapeHtml(res.songTitle)}</h2></div>
          <div class="runway podium"></div><b id="res-status"></b>
        </div>
        <section class="scoreHero">
          <span class="scoreGrade" style="color:${gradeInfo.color}">${gradeInfo.grade}</span>
          <div class="scoreTotal"><small>${tr("Điểm của bạn · +")}${res.cash} ${tr("xu")}</small><strong>${Math.round(stats.score).toLocaleString('en-US')}</strong></div>
          <div><small>${tr("Chính xác")}</small><b>${res.unplayed?'—':stats.accuracy.toFixed(1)+'%'}</b></div>
          <div><small>${tr("Combo cao nhất")}</small><b class="cyan">${stats.maxCombo}</b></div>
          <div><small>${tr("Chuỗi Perfect")}</small><b class="gold">${Game.perfectLabel(stats.maxPerfect,res.beatUp)}</b></div>
        </section>
        ${res.challenge?`<div class="scoreMeta" style="border-bottom:1px solid #ffffff22;padding-bottom:8px"><span>${tr("Mục tiêu ·")} ${res.challenge.label} · ${res.challenge.text}</span><b style="color:${res.challenge.passed?'#72f5ce':'#ffc078'}">${res.challenge.passed?tr('✓ Hoàn thành'):tr('Chưa đạt')}</b></div>`:''}
        <div class="scoreCaption"><h3>${tr("Bảng xếp hạng")}</h3><span>${res.beatUp&&scoreMeta.id==='audition'?'Classic':scoreMeta.name}</span></div>
        <section class="scoreTable" id="res-leaderboard" aria-label="${tr("Xếp hạng và kết quả từng người")}"></section>
        <div class="scoreMeta">
          <span id="res-gap"></span>
          <span>${rpDelta!==0 ? `${rankInfo.name} · ${rankInfo.rp.toLocaleString('en-US')} RP &nbsp; <b class="${rpDelta>0?'cyan':'pink'}">${rpDelta>0?'+':''}${rpDelta} RP</b>` : tr('Không tính RP')}</span>
        </div>
        ${rpDelta!==0?`<div class="meter"><i style="width:${rankInfo.progressPct.toFixed(1)}%"></i></div>`:''}
        <div class="row actions">

          <button id="res-lobby" class="${isHost?'primary':''}">${tr("Về sảnh")}</button>
          ${isHost?'':`<button class="primary" id="res-rematch">${icon('rotate-ccw')} ${tr("Sẵn sàng lại")}</button>`}
        </div>
      </div>
    `;

    updateResultLeaderboard(won, duetSynergy);

    $id('res-home')?.addEventListener('click', () => navigate('lobby'));
    dance.show(main.querySelector('.podium'),{venue,result:true,session:()=>({songId:state.activeMatchSong?.id||'',songTitle:state.activeMatchSong?.title||''}),players:()=>[{id:'me',look:dance.look(),winner:main.querySelector('.playerRow.mine')?.classList.contains('leader')}]});
    $id('res-lobby')?.addEventListener('click', () => { state.mobileLobbyStep = 0; navigate('lobby'); });
    $id('res-rematch')?.addEventListener('click', () => {
      if (isHost) {state.mobileLobbyStep=0;navigate('lobby');}
      else {
        state.ready = !fileMissing();
        broadcastHello();
        navigate('lobby');
      }
    });
  }

  function updateResultLeaderboard(won, duetSynergy) {
    const res = state.lastResult;
    const lb = $id('res-leaderboard');
    if (!res || !lb) return;
    const entries=[{id:bridge.getState().me.id||'local',data:res.stats,mine:true}];
    for(const [ix,id] of res.players.entries()){
      const final=state.peers.get(id)?.finalResult;
      entries.push({id,data:final || {score:res.liveScores.get(id) ?? (ix===0?res.peerStats.score:undefined)},pending:!final && state.peers.has(id)});
    }

    entries.sort((a,b)=>(b.data.score??-1)-(a.data.score??-1));
    let rank=0;
    const labels=['Perfect','Great','Cool','Bad','Miss'];
    lb.replaceChildren();
    const head=document.createElement('div');
    head.className='scoreRow scoreHead';
    head.innerHTML=[tr('Hạng'),tr('Người chơi'),tr('Điểm'),'Max combo',...labels,'Max P',...res.beatUp?[]:[tr('Bỏ lượt')]].map(v=>'<span>'+v+'</span>').join('');
    lb.append(head);
    const fmt=v=>Number.isFinite(v)?Math.round(v).toLocaleString('en-US'):'—';
    for(const [i,e] of entries.entries()){
      const d=e.data;
      if(i===0 || d.score!==entries[i-1].data.score) rank=i+1;
      const row=document.createElement('div');
      row.className='scoreRow playerRow'+(e.mine?' mine':'')+(rank===1?' leader':'');
      const cell=(label,value)=>{
        const el=document.createElement('div');
        el.dataset.label=label;
        el.textContent=value;
        row.append(el);
        return el;
      };
      cell(tr('Hạng'),d.score==null?'—':'#'+rank);
      const who=cell(tr('Người chơi'),'');
      who.append(createPersonNode(e.id,{small:true,hideRole:true}));
      cell(tr('Điểm'),fmt(d.score));
      cell('Max combo',fmt(d.maxCombo));
      labels.forEach((label,k)=>cell(label,fmt(d.counts?.[k])));
      cell('Max P',Game.perfectLabel(d.maxPerfect,res.beatUp));
      if(!res.beatUp)cell(tr('Bỏ lượt'),fmt(d.skipped??(e.mine||e.id==='bot-partner'?0:null)));
      lb.append(row);
    }
    lb.classList.toggle('beatTable',res.beatUp);
    const pending=entries.some(e=>e.pending);
    const vs=res.players.length>0, delta=entries[0].data.score-(entries[1]?.data.score||0);
    const top=entries[0].data.score===res.stats.score;
    const tie=top && entries.length>1 && !delta;
    const status=$id('res-status');
    status.textContent=pending?tr('Tạm tính'):state.mode===1?`${tr("Đồng điệu")} `+duetSynergy+'%':!vs?tr('Hoàn thành'):tie?tr('Hòa'):top?tr('Chiến thắng'):tr('Về nhì');
    if(vs && !top && entries.length>2)status.textContent=`${tr("Hạng")} `+(1+entries.filter(e=>e.data.score>res.stats.score).length);
    if(res.unplayed)status.textContent=tr('Chưa có điểm');
    status.className=vs&&!top?'pink':'gold';
    $id('res-gap').textContent=pending?tr('Đang chờ điểm cuối trận'):!vs?`${tr("Tổng số lần chấm ·")} `+res.stats.counts.reduce((a,b)=>a+b,0):
      tie?tr('Đồng hạng nhất'):top?`${tr("Dẫn trước")} `+fmt(delta)+` ${tr("điểm")}`:`${tr("Cách hạng nhất")} `+fmt(entries[0].data.score-res.stats.score)+` ${tr("điểm")}`;
  }

  // ===========================================================================
  // SCREEN 5: SETTINGS, METRONOME CALIBRATION & DEVICE TRANSFER MODAL
  // ===========================================================================
  function closeModal() {
    state.modalType = null;
    stopCalibration();
    $id('veil').innerHTML = '';
  }

  function stopCalibration() {
    if (state.calTimer) {
      clearInterval(state.calTimer);
      state.calTimer = null;
    }
    state.calBeatAt = 0;
    state.calTaps = [];
  }

  function openModal(type) {
    stopCalibration();
    state.modalType = type;
    const veil = $id('veil');

    if (type === 'device') {
      const exportStr = Storage.exportTransferCode(profile);
      veil.innerHTML = `
        <section class="modal">
          <div class="row">
            <h2>${tr("Mã thiết bị & Chuyển hồ sơ")}</h2>
            <button class="push" id="mod-close">${icon('x')}</button>
          </div>
          <p class="hint">${tr("Free4Talk không dùng tài khoản riêng. Hồ sơ Rank & kỷ lục lưu cục bộ theo Mã thiết bị trên trình duyệt này.")}</p>
          <div class="row">
            <h2 class="cyan">${escapeHtml(profile.deviceId)}</h2>
            <button class="push" id="btn-copy-transfer">${icon('copy')} ${tr("Chép chuỗi chuyển máy")}</button>
          </div>
          <input type="text" id="input-sync-code" placeholder="${tr("Dán mã JAM-XXX-XXX hoặc chuỗi JH1:... từ máy cũ")}" />
          <button class="primary" id="btn-do-sync">${tr("Khôi phục / Đồng bộ")}</button>
        </section>`;

      $id('mod-close').addEventListener('click', closeModal);
      $id('btn-copy-transfer').addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(exportStr);
          toast(tr('Đã sao chép chuỗi chuyển hồ sơ!'));
        } catch (_) {
          $id('input-sync-code').value = exportStr;
          $id('input-sync-code').select();
          toast(tr('Hãy copy chuỗi trong ô bên dưới'));
        }
      });
      $id('btn-do-sync').addEventListener('click', () => {
        const res = Storage.importTransferCode(profile, $id('input-sync-code').value);
        toast(res.message);
        if (res.ok) {
          updateHeader();
          broadcastHello();
          closeModal();
        }
      });
      return;
    }

    const s = profile.settings;
    veil.innerHTML = `
      <section class="modal">
        <div class="row">
          <h2>${tr("Cài đặt & Căn chỉnh nhịp")}</h2>
          <button class="push" id="mod-close">${icon('x')}</button>
        </div>
        <div class="row hint">${icon('headphones')} ${tr("Đeo tai nghe khi căn chỉnh độ trễ Bluetooth")}</div>

        <label>
          <span>${tr("Độ trễ âm thanh")}</span>
          <input id="set-offset" type="range" min="-200" max="200" step="5" value="${s.audioOffset}" />
          <b id="val-offset">${s.audioOffset} ms</b>
        </label>
        <label><span>${tr("Âm phím")}</span><select id="keySound"><option value="snap">${tr("Tạch · Arcade")}</option><option value="soft" ${s.keySound==='soft'?'selected':''}>${tr("Gõ nhẹ")}</option></select><button id="listenKey">${tr("Thử")}</button></label>
        <small>${tr("Âm chấm điểm · Audition")}</small>
        <div class="judgePreview" aria-label="${tr("Nghe thử Audition")}">
          <button data-sfx="MISS">Miss</button><button data-sfx="BAD">Bad</button>
          <button data-sfx="COOL">Cool</button><button data-sfx="GREAT">Great</button>
          <button data-sfx="PERFECT">Perfect</button><button data-sfx="DOUBLE">Perfect ×1</button>
          <button data-sfx="CHAIN">Perfect ×4</button><button data-sfx="PK">PK</button>
        </div>
        <button id="listenSpace">${tr("Nghe thử Space · Trống và chũm chọe")}</button>
        <label>
          <span>${tr("Tiếng phím Beat Up")}</span><input id="keyVol" type="range" min="0" max="100" value="${s.keysVolume??0}"/>
          <b id="keyVolVal">${s.keysVolume?s.keysVolume+'%':tr('Tắt')}</b>
        </label>
        <button id="btn-calibrate">${tr("Tap theo tiếng bíp để tự đo độ trễ (0/4)")}</button>

        <label>
          <span>${tr("Nhạc nền / MP3")}</span>
          <input id="set-vback" type="range" min="0" max="100" value="${s.volBacking}" />
          <b id="val-vback">${s.volBacking}%</b>
        </label>
        <label>
          <span>SFX / Perfect ×N</span>
          <input id="set-vmine" type="range" min="0" max="100" value="${s.volMine}" />
          <b id="val-vmine">${s.volMine}%</b>
        </label>
        <label>
          <span>${tr("Âm thanh đồng đội")}</span>
          <input id="set-vpart" type="range" min="0" max="100" value="${s.volPartner}" />
          <b id="val-vpart">${s.volPartner}%</b>
        </label>

        <div class="bpm-note">
          <b>${tr("Phím tắt 4K:")}</b> ${tr("Mũi tên")} <code>← ↓ ↑ →</code> ${tr("hoặc")} <code>W A S D</code> + <code>SPACE</code><br/>
          <b>Beat Up 6K</b> · <code>Z A Q / E D C</code> ${tr("hoặc")} <code>1 4 7 / 9 6 3</code> + SPACE<br/>
          <b>Audition 8K:</b> Numpad <code>1 2 3 4 6 7 8 9</code> ${tr("hoặc")} <code>Q W E / A D / Z X C</code> + <code>SPACE</code>
        </div>
        <button class="primary" id="mod-done">${tr("Lưu & Đóng")}</button>
      </section>`;

    $id('mod-close').addEventListener('click', closeModal);
    $id('mod-done').addEventListener('click', closeModal);

    document.querySelectorAll('[data-sfx]').forEach(b=>b.onclick=()=>{
      audio.ensureContext();const name=b.dataset.sfx;
      const chain = name==='CHAIN'?5:name==='DOUBLE'?2:1;
      audio.playJudgeSfx(chain>1?'PERFECT':name,chain);
    });
    $id('listenSpace').onclick=()=>{audio.ensureContext();if(!s.keysVolume)return toast(tr('Tăng âm lượng Tiếng phím để nghe thử'));audio.playSpaceHit()};
    $id('listenKey').onclick=()=>{audio.ensureContext();if(!s.keysVolume)return toast(tr('Tăng âm lượng Tiếng phím để nghe thử'));audio.playArrowTick()};
    $id('keySound').onchange=e=>{s.keySound=e.target.value;audio.setKeySound(s.keySound);Storage.saveProfile(profile);$id('listenKey').click()};
    $id('keyVol').oninput=e=>{
      s.keysVolume=+e.target.value;audio.setKeyVolume(s.keysVolume);
      $id('keyVolVal').textContent=s.keysVolume?s.keysVolume+'%':tr('Tắt');
      Storage.saveProfile(profile);
    };
    $id('keyVol').onchange=()=>{audio.ensureContext();audio.playArrowTick()};
    $id('set-offset').addEventListener('input', (e) => {
      s.audioOffset = Number(e.target.value);
      state.session?.setOffset(s.audioOffset);
      $id('val-offset').textContent = `${s.audioOffset} ms`;
      Storage.saveProfile(profile);
    });
    $id('set-vback').addEventListener('input', (e) => {
      s.volBacking = Number(e.target.value);
      $id('val-vback').textContent = `${s.volBacking}%`;
      audio.setVolumes({ backing: s.volBacking });
      Storage.saveProfile(profile);
    });
    $id('set-vmine').addEventListener('input', (e) => {
      s.volMine = Number(e.target.value);
      $id('val-vmine').textContent = `${s.volMine}%`;
      audio.setVolumes({ mine: s.volMine });
      Storage.saveProfile(profile);
    });
    $id('set-vpart').addEventListener('input', (e) => {
      s.volPartner = Number(e.target.value);
      $id('val-vpart').textContent = `${s.volPartner}%`;
      audio.setVolumes({ partner: s.volPartner });
      Storage.saveProfile(profile);
    });

    $id('btn-calibrate').addEventListener('click', () => {
      const btn = $id('btn-calibrate');
      audio.ensureContext();
      if (!state.calTimer) {
        state.calTaps = [];
        const baseNow = audio.getCurrentTime() + 0.08;
        state.calBeatAt = baseNow;
        audio.scheduleClickAt(baseNow, true);
        btn.style.background = '#067984';
        setTimeout(() => { if (btn) btn.style.background = ''; }, 140);
        btn.textContent = tr('Bấm đúng lúc nghe tiếng bíp · 0/4');
        let beatStep = 0;
        state.calTimer = setInterval(() => {
          beatStep++;
          const targetWhen = baseNow + beatStep * 0.6;
          state.calBeatAt = targetWhen;
          audio.scheduleClickAt(Math.max(audio.getCurrentTime(), targetWhen), beatStep % 4 === 0);
          if (btn) {
            btn.style.background = '#067984';
            setTimeout(() => { if (btn) btn.style.background = ''; }, 140);
          }
        }, 600);
        return;
      }
      const outNow = audio.getOutputTime ? audio.getOutputTime() : audio.getCurrentTime();
      let diffSec = outNow - state.calBeatAt;
      diffSec -= Math.round(diffSec / 0.6) * 0.6;
      state.calTaps.push(diffSec * 1000);
      btn.textContent = `${tr("Bấm đúng lúc nghe tiếng bíp ·")} ${state.calTaps.length}/4`;
      if (state.calTaps.length >= 4) {
        const avg = Math.round(state.calTaps.reduce((a, b) => a + b, 0) / state.calTaps.length / 5) * 5;
        s.audioOffset = Math.max(-200, Math.min(200, avg));
        Storage.saveProfile(profile);
        stopCalibration();
        openModal('settings');
        state.session?.setOffset(s.audioOffset);
        const calBtn = $id('btn-stage-cal');
        if (calBtn) calBtn.innerHTML = `${icon('settings')} Loa (${s.audioOffset}ms)`;
        toast(`${tr("Đã căn chỉnh độ trễ âm thanh:")} ${s.audioOffset} ms`);
      }
    });
  }

  // ===========================================================================
  // Keyboard Input for Audition Beat Rush & Beat Up (4K / 8K + SPACE)
  // ===========================================================================
  window.addEventListener('keyup',e=>{
    if(!state.session)return;
    const a=Game.mapKeyboardEventToAction(e,state.keyMode);
    if(a?.type==='ARROW')state.session.releaseArrow(a.dir);
  });
  window.addEventListener('blur',()=>state.session?.releaseArrow());
  window.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    if (e.repeat || state.countdownActive) return;
    if (e.key === 'Escape') {
      if (state.modalType) closeModal();
      return;
    }

    if (state.page === 'play' && state.session && !state.modalType) {
      if(!beatUpOn()&&(e.code==='Delete'||e.key==='Delete')){
        e.preventDefault();state.session.toggleDel();return;
      }
      if (e.code === 'Tab') {
        const step = state.session.getSuggestedOffsetStepMs?.() || 0;
        if (Math.abs(step) >= 20) {
          e.preventDefault();
          $id('btn-auto-sync')?.click();
          return;
        }
      }
      const action = Game.mapKeyboardEventToAction(e, state.keyMode);
      if (!action) return;
      e.preventDefault();
      if (action.type === 'SPACE') state.session.pressSpace();
      else if (action.type === 'ARROW') state.session.pressArrow(action.dir);
    }
  });

  // ===========================================================================
  // Free4Talk Event Wiring
  // ===========================================================================
  bridge.on('me', () => updateHeader());

  bridge.on('participantList', ({ data: list }) => {
    const activeIds = new Set(list.map((p) => p.id));
    if(state.page==='play')state.ranks?.roster(state.matchIds.filter(id=>activeIds.has(id)));
    const signature=JSON.stringify([bridge.getState().me.id,list]);
    if(state.listSignature===signature)return;
    state.listSignature=signature;
    for (const id of state.peers.keys()) {
      if (!activeIds.has(id)) {
        if(state.page==='result' && state.peers.get(id)?.finalResult) state.peers.get(id).ready=false;
        else state.peers.delete(id);
      }
    }

    const previous = state.previousHost;
    const host = bridge.getEffectiveHostId();
    state.previousHost = host;
    if (previous && previous !== host && !activeIds.has(previous)) {
      // Wait for transient incomplete snapshots to settle before announcing a handoff.
      setTimeout(() => {
        if (bridge.getEffectiveHostId() === host &&
            !bridge.getState().participantList.some(p=>p.id===previous)) {
          toast(bridge.isEffectiveHost() ? tr('Bạn đã trở thành chủ phòng') : tr('Phòng đã có chủ mới'));
        }
      }, 1200);
    }

    broadcastHello();
    if (bridge.isEffectiveHost()) {
      broadcastRoomState();
      if (state.songTab === 1 && state.customSong && !state.customSong.isMp3) {
        sendCustomMidiToRoom(state.customSong);
      }
      if (list.length > 1) {
        sendBeatmapToRoom();
      }
    }

    if (state.page === 'lobby') renderCurrentView();
    else if (state.page === 'result' && state.lastResult) {
      updateResultLeaderboard(state.lastResult.won, state.lastResult.duetSynergy);
    }
  });

  bridge.on('displayMode', ({ data: mode }) => {
    state.displayMode = mode;
    if (mode === 'MINIMIZED') document.querySelector('.lyricEditor,.studio,.tapSync,.fashion')?.close();
    audio.setSystemMuted(mode === 'MINIMIZED');
    ensureShell();
    if (mode === 'NORMAL') renderCurrentView();
  });

  bridge.on('ready', () => {
    const identity=bridge.getState();
    openLibrary(identity.mode==='free4talk'?'user:'+identity.me.id:'local');
    dance.init(identity.mode==='free4talk'?identity.me.id:'local');
    navigate('lobby');
    broadcastHello();
    if (bridge.isEffectiveHost()) broadcastRoomState();
    else if (identity.mode==='free4talk') {
      // A host may have sent its first snapshot before the new iframe was ready.
      bridge.sendTcpMessage(bridge.getEffectiveHostId(), {type:'REQUEST_ROOM'});
    }
  });

  bridge.on('message', ({ from, data }) => {
    if (!from || !data || typeof data !== 'object') return;

    // Fast path: Gameplay UDP packets (Arrow hit A, Space judge H, Miss M)
    if (data.t === 'A' || data.t === 'H' || data.t === 'M') {
      if(state.session && from!==bridge.getState().me.id && state.ranks?.ingest(from,data)){
        danceHit?.(from,data);
        state.session.handlePeerUdp(data,from);
      }
      return;
    }

    switch (data.type) {
      case 'REQUEST_ROOM':
        if (bridge.isEffectiveHost() && getPeerListExcludingMe().some(p=>p.id===from)) {
          broadcastRoomState();
          bridge.sendTcpMessage(from,{type:'HELLO',info:getMyPeerInfo()});
          if(state.songTab===1 && state.customSong && !state.customSong.isMp3)
            sendCustomMidiToRoom(state.customSong);
          if(state.songTab===1)sendBeatmapToRoom(from);
        }
        break;
      case 'HELLO':
        state.peers.set(from, { ...(state.peers.get(from) || {}), ...(data.info || {}) });
        if (state.page === 'lobby') updateLobbyWhoBar();
        break;

      case 'ROOM_STATE':
        if (from !== bridge.getEffectiveHostId()) break;
        roomCycleMs=Number(data.cycleOffsetMs)||0;
        if(state.session || state.countdownActive)break;
        state.hostFile=data.file||'';
        state.hostTitle=data.hostTitle||'';
        if(data.difficulty)state.difficulty=data.difficulty;
        state.songTab = Number(data.songTab) || 0;
        state.selectedBuiltInIdx = Number(data.selectedBuiltInIdx) || 0;
        venue=venues.valid(data.venue);
        state.beatUp = !!data.beatUp;state.spaceEvery=data.spaceEvery??-1;state.allowHolds=data.allowHolds!==false;
        if (data.keyMode) state.keyMode = Number(data.keyMode);
        if (data.scoringMode) state.scoringMode = data.scoringMode;
        if (data.jamCfg) {
          state.jamCfg = { ...state.jamCfg, ...data.jamCfg };
          state.jamSong = Songs.generateJamSong(state.jamCfg);
        }
        if (data.customMp3Meta && state.customSong?.isMp3) {
          state.customSong.bpm = data.customMp3Meta.bpm;
          state.customSong.beatOffsetSec = data.customMp3Meta.beatOffsetSec;
          state.customSong.manualBpmOverride = Boolean(data.customMp3Meta.manualBpmOverride);
        }
        if(state.ready && fileMissing()){state.ready=false;broadcastHello()}
        if (state.page === 'lobby') renderCurrentView();
        break;

      case 'BEATMAP_CHUNK': {
        if (from !== bridge.getEffectiveHostId()) break;
        const { xferId, idx, total, part } = data;
        if (!xferId || !Number.isInteger(idx) || !Number.isInteger(total) || total < 1 || total > 64) break;
        let rec = incomingBeatmapBuf.get(xferId);
        if (!rec) {
          rec = { parts: new Array(total).fill(null), received: 0, total };
          incomingBeatmapBuf.set(xferId, rec);
        }
        if (rec.parts[idx] === null) {
          rec.parts[idx] = String(part || '');
          rec.received++;
        }
        if (rec.received >= rec.total) {
          incomingBeatmapBuf.delete(xferId);
          try {
            const parsed = JSON.parse(rec.parts.join(''));
            if(parsed.librarySong){
              if(parsed.librarySong===getActiveSong()?.id && parsed.entry){
                roomCharts.clear();
                roomCharts.set(parsed.seed,parsed.entry);
              }
              break;
            }
            syncedRoomBeatmap = parsed;
            applySyncedBeatmapToSong(parsed);
            toast(`${tr("✓ Đã đồng bộ Beatmap \"")}${parsed.title || ''}${tr("\" từ chủ phòng")}`);
            if (state.page === 'lobby') renderCurrentView();
          } catch (_) {}
        }
        break;
      }

      case 'SONG_CHUNK': {
        if(from!==bridge.getEffectiveHostId())break;
        const res = reassembleChunk(data);
        if (!res) break;
        state.customSyncProgress = res.progress;
        if (res.done && res.song) {
          state.customSong = res.song;
          toast(`${tr("Đã nhận bài MIDI \"")}${res.song.title}${tr("\" từ chủ phòng")}`);
          if (state.page === 'lobby') renderCurrentView();
        } else if (state.page === 'lobby') {
          updateLobbySyncBar();
        }
        break;
      }

      case 'START_MATCH':
        if (from !== bridge.getEffectiveHostId()) break;
        runCountdownAndLaunch(data.matchCfg || {});
        break;

      case 'FINAL_SCORE': {
        if(!state.matchIds.includes(from))break;
        if(data.round!=null && data.round!==state.ranks?.seed)break;
        if(state.page==='play')state.ranks?.finish(from,data.score);
        const prev = state.peers.get(from) || {};
        const validCount = n => Number.isSafeInteger(n) && n>=0;
        prev.finalResult = {
          counts: Array.isArray(data.counts) && data.counts.length===5 && data.counts.every(validCount) ? data.counts : null,
          maxCombo: validCount(data.maxCombo) ? data.maxCombo : null,
          skipped: validCount(data.skipped) ? data.skipped : null,
          score: Number(data.score) || 0,
          accuracy: Number(data.accuracy) || 0,
          maxPerfect: Number(data.maxPerfect) || 0,
        };
        state.peers.set(from, prev);
        if (state.page === 'result' && state.lastResult) {
          updateResultLeaderboard(state.lastResult.won, state.lastResult.duetSynergy);
        }
        break;
      }
      default:
        break;
    }
  });

  function frame(now) {
    if (state.page === 'play' && state.session && state.displayMode === 'NORMAL') {
      state.session.tick(now);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Prevent browser from navigating away if user drops an MP3/MIDI slightly outside the drop box
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    if (!e.target.closest?.('#btn-file-drop')) e.preventDefault();
  });

  bridge.sendReady();
})();

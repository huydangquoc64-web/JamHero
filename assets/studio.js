(function(J){
  const tr = globalThis.JamHeroI18n?.text || (s => s);
  const drafts=new WeakMap();
  const levels=['Easy','Normal','Hard','Expert'];
  const ms=t=>Math.round(t*1000);
  const byTime=(a,b)=>a[0]-b[0];
  const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0')+'.'+String(Math.floor(t*100)%100).padStart(2,'0');
  function background(song,backing){
    if(!song.isMp3)return backing.map(n=>[ms(n.t),n.v>.7?3:2,n.inst==='Drums'?0:ms(n.d)]).sort(byTime);
    if(song.autoCues?.length&&!song.manualBpmOverride)return song.autoCues.map(([at,tier])=>[at,tier,0]).sort(byTime);
    const grid=song.beatGrid?.length?song.beatGrid:song.masterBeatmap?.beatGrid;
    if(grid?.length&&!song.manualBpmOverride)return grid.map((t,i)=>[ms(t),i%2?2:3,0]);
    const out=[],b=60/Math.max(50,song.bpm||120);
    for(let t=song.beatOffsetSec||0;t<song.duration&&out.length<12000;t+=b)out.push([ms(t),3,0]);
    return out;
  }
  function build(song,raw,lyrics,bg,shift=0,enableBG=true,snap=false){
    const grid=song.beatGrid?.length>1?song.beatGrid:song.masterBeatmap?.beatGrid;
    function nearest(t){
      let start=(song.beatOffsetSec||0)*1000,step=15000/(song.bpm||120);
      if(grid?.length>1 && t>=grid[0]*1000 && t<=grid[grid.length-1]*1000){
        let lo=0,hi=grid.length-1;
        while(hi-lo>1){const mid=(lo+hi)>>1;if(grid[mid]*1000<=t)lo=mid;else hi=mid}
        start=grid[lo]*1000;
        if(grid[hi]>grid[lo])step=(grid[hi]-grid[lo])*250;
      }
      return Math.round(start+Math.round((t-start)/step)*step);
    }
    const end=ms(song.duration), result=[],vocals=[];
    let last=-Infinity,core=-Infinity;
    const words=lyrics.split('\n').flatMap((line,i)=>line.trim().split(/\s+/).filter(Boolean).map(w=>[w.slice(0,100),i]));
    raw.slice().sort(byTime).forEach(([start,len,accent],i,ordered)=>{
      let t=start+shift;
      if(snap){
        const candidate=nearest(t);
        const next=ordered[i+1]?.[0]??Infinity;
        if(candidate>=0&&candidate<end-60&&candidate-last>=40&&candidate<=next+shift-40)t=candidate;
      }
      if(t<0||t>=end-60||t-last<40)return;
      const hold=!accent&&len>=320?Math.max(0,Math.min(len,end-t-60)):0;
      const layer=accent||t-core>=490||hold&&t-core>=310?1:2;
      if(layer===1)core=t;
      const note=[t,words[i]?.[0]||'',words[i]?.[1]??-1,layer,-1,-1,accent?'voiceSpace':'voice',hold];
      vocals.push(note);result.push(note);last=t;
    });
    let idx=0;
    const recent=[-Infinity,-Infinity,-Infinity,-Infinity,-Infinity,-Infinity];
    if(enableBG)for(const [t,strength,len] of bg){
      if(t<400||t>=end-250)continue;
      while(idx<vocals.length&&vocals[idx][0]<=t)idx++;
      const before=vocals[idx-1],after=vocals[idx];
      const left=before?t-before[0]-before[7]:Infinity,right=after?after[0]-t:Infinity;
      const gap=Math.min(left,right);
      if(gap<135||t-recent[5]<125)continue;
      let layer=5;
      if(gap>=480&&strength>=2&&t-recent[3]>=480)layer=3;
      else if(gap>=250&&t-recent[4]>=255&&strength>=2)layer=4;
      for(let j=layer;j<=5;j++)recent[j]=t;
      result.push([t,'',-1,layer,-1,-1,'music',len>=560?Math.min(len,right-100,end-t-60):0]);
    }
    result.sort(byTime);
    // Assign stable, alternating patterns independently for both lane counts.
    for(const size of [4,8]){
      let prev=-1,direction=1;
      result.forEach((note,i)=>{
        if(i%5===0)direction=-direction;
        const step=note[3]>=3?2:1;
        const lane=(prev+direction*step+size*2)%size;
        note[size===4?4:5]=lane;prev=lane;
      });
    }
    return {format:'jamhero-beatmap-v2',id:'recorded-'+song.id,title:song.title,bpm:song.bpm,firstDownbeatSec:song.firstDownbeatSec||0,beatOffsetSec:song.beatOffsetSec||0,durationSec:song.duration,notes:result};
  }
  function open({song,old,backing,audio,save,offset}){
    const d=document.createElement('dialog');d.className='studio';
    d.innerHTML=`<div class="recHead"><div><small>JAMHERO  /  BEAT UP</small><h2>${tr("Ghi nhịp lời hát")}</h2></div><button id="recClose" aria-label="${tr("Đóng")}">✕</button></div>`+
      '<div class="recHead"><b id="recTitle"></b><output id="recClock"></output></div>'+
      `<canvas height="120" id="recWave" aria-label="${tr("Dòng thời gian")}"></canvas><input id="recSeek" aria-label="${tr("Vị trí phát")}" type="range" step=".001" min="0" value="0">`+
      `<div class="recActions"><button id="recPlay">${tr("▶ Phát")}</button><select id="recRate" aria-label="${tr("Tốc độ")}"><option value="1">1×</option><option value=".75">0.75×</option><option value=".5">0.5×</option></select><button id="recBack">${tr("↶ 3 giây")}</button><button id="recUndo">${tr("Hoàn tác")}</button><button id="recClear">${tr("Xóa mốc")}</button></div>`+
      `<div class="recPads"><button id="recPad">${tr("Gõ theo lời · Giữ khi ngân")}</button><button id="recAccent">Space<br>Shift</button></div><div class="recHint">${tr("Gõ từng tiếng bằng Space hoặc phím chữ. Giữ từ 0,32 giây để tạo nốt dài. Gõ Shift thay cho tiếng muốn chơi bằng Space. Nếu có mốc Shift, game chỉ dùng các mốc đó.")}</div>`+
      `<textarea id="recWords" rows="2" placeholder="${tr("Dán lời nếu muốn hiện chữ. Không cần nhập hướng hay thời gian.")}"></textarea>`+
      `<div class="recHead"><label><input type="checkbox" id="recBG" checked> ${tr("Tự thêm nốt nền")}</label><label title="${tr("Căn đầu nốt theo BPM và offset, giữ bản gõ gốc")}"><input type="checkbox" id="recSnap"> ${tr("Căn 1/16")}</label><label>${tr("Dịch mốc")} <input id="recShift" type="number" min="-1500" max="1500" step="5"> ms</label></div>`+
      `<div id="recLevels"></div><div id="recMsg" aria-live="polite"></div><div class="recActions"><button id="recLoad">${tr("Mở tệp")}</button><input id="recFile" hidden type="file" accept=".json"><button id="recExport">${tr("Lưu JSON")}</button><button class="primary push" id="recApply">${tr("Dùng beatmap")}</button></div>`;
    document.body.append(d);
    const q=id=>d.querySelector('#rec'+id),pad=q('Pad'),wave=q('Wave'),seek=q('Seek'),rate=q('Rate'),words=q('Words'),shift=q('Shift');
    const music=background(song,backing), src=song.objectUrl?new Audio(song.objectUrl):null;
    const clips=backing.slice().sort((a,b)=>a.t-b.t);
    let raw=[],undo=[],active=null,session=0,base=0,anchor=0,playing=false,speed=1,next=0,raf=0,chart;
    q('Title').textContent=song.title;seek.max=song.duration;shift.value=-Math.round(offset||0);
    function hydrate(master){
      const recording=master?.recording;
      if(Array.isArray(recording?.raw)&&recording.raw.length){
        // Raw taps precede the export shift. Gameplay uses the compiled notes as-is.
        raw=recording.raw.map(a=>a.slice());words.value=recording.words||'';
        shift.value=Number(recording.shift)||0;q('BG').checked=recording.bg!==false;q('Snap').checked=!!recording.snap;
        return true;
      }
      const items=master?.notes?.filter(a=>['voice','voiceSpace'].includes(a[6]))||[];
      if(!items.length)return false;
      raw=items.map(a=>[a[0],a[7]||0,+(a[6]==='voiceSpace')]);shift.value=0;
      words.value=items.map((a,i)=>(i&&items[i-1][2]!==a[2]?'\n':' ')+a[1]).join('').trim();
      q('BG').checked=master.notes.some(a=>a[6]==='music');return true;
    }
    const prev=drafts.get(song);
    if(prev&&prev.chart===old?.masterBeatmap){
      raw=prev.raw.slice();words.value=prev.words;shift.value=prev.shift;q('BG').checked=prev.bg;q('Snap').checked=!!prev.snap;
      base=prev.time;if(src)src.currentTime=base;
    }else if(!hydrate(old?.masterBeatmap)){
      const prior=old?.cues?.length?old.cues:(old?.masterBeatmap||song.masterBeatmap)?.notes||[];
      words.value=prior.filter(a=>a[1]).map((a,i,all)=>(i&&all[i-1][2]!==a[2]?'\n':' ')+a[1]).join('').trim();
    }
    const now=()=>src?src.currentTime:base+(playing?(audio.getCurrentTime()-anchor)*speed:0);
    function draft(){return {raw,words:words.value,shift:+shift.value||0,bg:q('BG').checked,snap:q('Snap').checked,time:now()}}
    let owner=old?.masterBeatmap;
    function refresh(){
      chart=build(song,raw,words.value,music,Math.round(+shift.value||0),q('BG').checked,q('Snap').checked);
      const v=chart.notes.filter(n=>['voice','voiceSpace'].includes(n[6])),tokens=words.value.trim().split(/\s+/).filter(Boolean);
      q('Levels').innerHTML=levels.map(l=>'<span>'+l+' <b>'+J.Beatmaps.compileForDifficulty(chart,l).length+'</b></span>').join('');
      q('Msg').textContent=v.length+` ${tr("tiếng ·")} `+v.filter(n=>n[6]==='voiceSpace').length+` ${tr("Space chỉ định ·")} `+v.filter(n=>n[7]).length+` ${tr("nốt giữ ·")} `+(chart.notes.length-v.length)+` ${tr("nốt nền")}`+(tokens.length?' · '+tokens.length+` ${tr("chữ")}`:'');
      q('Apply').disabled=q('Export').disabled=!v.length;q('Undo').disabled=!undo.length;
      q('Clear').disabled=!raw.length;
    }
    function up(key){
      if(!active||key&&active.key!==key)return;
      const len=Math.max(0,ms(now())-active.t);
      undo.push(raw);if(undo.length>80)undo.shift();
      raw=raw.filter(a=>Math.abs(a[0]-active.t)>38).concat([[active.t,active.accent?0:len,+active.accent]]).sort(byTime);
      active=null;pad.classList.remove('lit');q('Accent').classList.remove('lit');refresh();
    }
    function down(key){
      if(active?.key===key)return;
      if(!playing){q('Msg').textContent=tr('Bấm Phát để bắt đầu ghi.');return}
      up();active={key,t:ms(now()),accent:key.startsWith('Shift')};
      if(active.accent){audio.playSpaceHit();q('Accent').classList.add('lit')}
      else{audio.playArrowTick(true);pad.classList.add('lit')}
    }
    function pause(){
      up();session++;base=now();playing=false;src?.pause();q('Play').textContent=tr('▶ Phát');
    }
    async function play(){
      if(playing){pause();return}
      if(now()>=song.duration-.02)jump(0);
      audio.ensureContext();const id=++session;
      if(src){src.playbackRate=speed;try{await src.play()}catch{q('Msg').textContent=tr('Không phát được tệp âm thanh');return}}
      else{audio.ensureContext();anchor=audio.getCurrentTime();next=clips.findIndex(a=>a.t>=base-.01);if(next<0)next=clips.length}
      if(id!==session||!d.open){src?.pause();return}
      playing=true;q('Play').textContent=tr('Ⅱ Dừng');
    }
    function jump(t){
      const resume=playing;pause();base=Math.max(0,Math.min(song.duration,t));if(src)src.currentTime=base;
      if(resume)play();
    }
    function paint(){
      if(!d.open)return;
      const t=now();
      if(playing&&!src)while(next<clips.length&&clips[next].t<=t+.08*speed){
        const a=clips[next++];audio.playNote({instrument:a.inst,midi:a.m,duration:a.d/speed,velocity:a.v,channel:'backing',when:anchor+(a.t-base)/speed});
      }
      if(playing&&(t>=song.duration||src?.ended))pause();
      seek.value=t;q('Clock').textContent=stamp(t)+' / '+stamp(song.duration);
      const width=Math.max(4,wave.clientWidth*2);if(wave.width!==width)wave.width=width;
      const ctx=wave.getContext('2d'),x=v=>width*(.36+(v-t)/8);ctx.clearRect(0,0,width,120);
      ctx.fillStyle='#253957';
      for(const [at,strength] of music){
        const pos=x(at/1000);if(pos<0)continue;if(pos>width)break;
        const h=8+Math.min(3,strength||1)*13;ctx.fillRect(pos,60-h,3,h*2)
      }
      ctx.fillStyle='#00f0ff';
      for(const [at,len,accent] of raw){
        ctx.fillStyle=accent?'#ffd166':'#00f0ff';
        ctx.fillRect(x(at/1000),accent?22:44,accent?10:len>=320?width*len/8000:7,accent?76:32);
      }
      if(active){ctx.fillStyle='#ff2e93';ctx.fillRect(x(active.t/1000),41,Math.max(6,x(t)-x(active.t/1000)),38)}
      ctx.fillStyle='#ffd166';ctx.fillRect(x(t),0,4,120);
      pad.textContent=active?`${tr("Đang giữ ·")} `+Math.max(0,t-active.t/1000).toFixed(2)+' s':(words.value.trim().split(/\s+/)[raw.length]||tr('Gõ theo lời · Giữ khi ngân'));
      raf=requestAnimationFrame(paint);
    }
    d.addEventListener('keydown',e=>{
      if(e.code==='Enter'&&e.target!==words&&e.target===pad){e.preventDefault();if(!e.repeat)play();return}
      if(['TEXTAREA','INPUT','SELECT'].includes(e.target.tagName)&&e.code!=='Space'||e.target===words)return;
      if(!/^(Space|ShiftLeft|ShiftRight|Key[A-Z]|Arrow\w+|Numpad\d)$/.test(e.code)||e.ctrlKey||e.metaKey||e.altKey)return;
      e.preventDefault();if(!e.repeat)down(e.code);
    });
    d.onkeyup=e=>up(e.code);
    wave.onpointerdown=e=>{
      const box=wave.getBoundingClientRect();jump(now()+8*((e.clientX-box.left)/box.width-.36));
    };
    const accent=q('Accent');
    accent.onpointerdown=e=>{e.preventDefault();accent.setPointerCapture(e.pointerId);down('ShiftPad')};
    accent.onpointerup=accent.onpointercancel=()=>up('ShiftPad');
    pad.onpointerdown=e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);down('pad')};
    pad.onpointerup=pad.onpointercancel=()=>up('pad');
    q('Play').onclick=()=>{pad.focus();play()};
    q('Back').onclick=()=>jump(now()-3);seek.oninput=()=>jump(+seek.value);
    rate.onchange=()=>{const resume=playing;pause();speed=Number(rate.value);if(resume)play()};
    q('Undo').onclick=()=>{if(undo.length){raw=undo.pop();refresh()}};
    q('Clear').onclick=()=>{pause();undo.push(raw);raw=[];refresh()};
    words.oninput=shift.oninput=q('Snap').onchange=q('BG').onchange=refresh;
    q('Load').onclick=()=>q('File').click();
    q('File').onchange=async e=>{
      const f=e.target.files[0];if(!f)return;pause();
      const contents=await f.text();let saved;
      try{saved=JSON.parse(contents)?.recording}catch{}
      if(saved&&Array.isArray(saved.raw)&&saved.raw.length<20000&&saved.raw.every(a=>Array.isArray(a)&&(a.length===2||a.length===3)&&a.every(Number.isFinite))){
        raw=saved.raw.slice().sort(byTime);words.value=String(saved.words||'');shift.value=Number(saved.shift)||0;q('BG').checked=saved.bg!==false;q('Snap').checked=!!saved.snap;
        jump(Number(saved.time)||0);
      }else if(!hydrate(J.Beatmaps.parseJamHeroJson(contents))){q('Msg').textContent=tr('Chọn JSON đã lưu từ Ghi nhịp');return}
      undo=[];refresh();
    };
    q('Export').onclick=()=>{
      pause();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...chart,recording:draft()})],{type:'application/json'}));
      a.download=song.title+'.jamhero.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
    };
    q('Apply').onclick=()=>{pause();owner=chart;chart.recording=draft();save({masterBeatmap:chart,delay:0,cues:[],text:''});d.close()};
    q('Close').onclick=()=>d.close();
    window.addEventListener('blur',pause);
    d.onclose=()=>{pause();drafts.set(song,{...draft(),chart:owner});window.removeEventListener('blur',pause);cancelAnimationFrame(raf);d.remove()};
    d.showModal();refresh();paint();
  }
  J.Studio={open,build,background};
})(window.JamHero);

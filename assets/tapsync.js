// Find the nearest fourth beat in the original schedule, including silent
// measures. Never fold by a single beat or accumulate the previous tap.
(function(J){
  const tr = globalThis.JamHeroI18n?.text || (s => s);
  function anchors(schedule,duration){
    const {bars,barSec}=schedule;
    const out=[];
    for(const bar of bars){
      out.push(bar.spaceTargetTime);
      if(bar.hasRestAfter)out.push(bar.restBeatTimes?.[3] ?? bar.spaceTargetTime+bar.playEndTime-bar.startTime);
    }
    if(!out.length)return out;
    const startPeriod=bars[0].playEndTime-bars[0].startTime||barSec;
    const last=bars[bars.length-1];
    const endPeriod=last.playEndTime-last.startTime||barSec;
    if(startPeriod>0)while(out[0]>0)out.unshift(out[0]-startPeriod);
    if(endPeriod>0)while(out[out.length-1]<duration+barSec)out.push(out[out.length-1]+endPeriod);
    return out;
  }

  function offsetAt(times, tapSec, min, max){
    let best=null;
    for(const beat of times){
      const delta=Math.round((tapSec-beat)*1000);
      if(delta<min || delta>max)continue;
      if(best===null || Math.abs(delta)<Math.abs(best))best=delta;
    }
    return best;
  }

  function open({song,schedule,notes,audio,initial,latency,min,max,apply}){
    if(document.querySelector('.tapSync'))return;
    const times=anchors(schedule,song.duration);
    const dlg=document.createElement('dialog');
    dlg.className='tapSync';
    dlg.setAttribute('aria-labelledby','tapTitle');
    dlg.innerHTML=`
      <div class="tapHead"><span>${tr("AUDITION &nbsp; / &nbsp; CĂN VÒNG BEAT")}</span><button data-close aria-label="${tr("Đóng")}">✕</button></div>
      <h2 id="tapTitle"></h2>
      <p>${tr("Nghe đến đoạn có nhịp rõ rồi bấm")} <b>Space</b> ${tr("đúng lúc muốn đạt Perfect. Bấm lại để thay mốc.")}</p>
      <div class="tapTransport"><button data-play aria-label="${tr("Tạm dừng")}">Ⅱ</button>
        <input type="range" min="0" step="0.01" value="0" aria-label="${tr("Tua nhạc")}">
        <output data-time></output></div>
      <button class="tapKey" data-tap><strong>SPACE</strong><span>${tr("Chạm để bắt nhịp")}</span></button>
      <div class="tapInfo" aria-live="polite"></div>
      <div class="tapActions"><label><input type="checkbox" data-guide disabled> ${tr("Nghe nhịp đã căn")}</label>
        <button data-undo disabled>${tr("Hoàn tác")}</button><button data-done class="primary">Xong</button></div>`;
    const el=q=>dlg.querySelector(q);
    const key=el('[data-tap]'), range=el('[type=range]'), play=el('[data-play]'), info=el('.tapInfo');
    const guide=el('[data-guide]'), undo=el('[data-undo]');
    el('h2').textContent=song.title;
    range.max=song.duration;
    const fmt=v=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0');
    const signed=n=>(n>0?'+':'')+n+' ms';
    const html=song.isMp3 && !song.audioBuffer;
    let playing=false, start=0, position=0, cursor=0, tickId, pulseId, guiding=-1;
    let dragging=false, resume=false, ms=initial, tapped=false, previousPulse=-1;
    const voices=new Map();
    notes.sort((a,b)=>a.t-b.t);
    function clock(){
      if(!playing)return position;
      const t=html?audio.getHtmlAudioTime():audio.getOutputTime()-start;
      return Math.min(song.duration,Math.max(0,t??position));
    }
    function pause(){
      position=clock();
      playing=false;
      audio.stopMp3Track();
      for(const voice of voices.keys())voice.stop();
      voices.clear();
      audio.stopMp3Preview();
      play.textContent='▶';play.setAttribute('aria-label',tr('Phát tiếp'));
    }
    function begin(){
      if(position>=song.duration-.01)position=0;
      audio.ensureContext();
      start=audio.getCurrentTime()+.055-position;
      if(song.isMp3)audio.startMp3Track(song,start+position,position,()=>{
        if(!dlg.open)return;
        pause();info.textContent=tr('Không phát được bản thu. Hãy chọn lại tệp nhạc.');
      });
      cursor=0;
      while(cursor<notes.length && notes[cursor].t<position)cursor++;
      playing=true;
      guiding=previousPulse=-1;
      play.textContent='Ⅱ';play.setAttribute('aria-label',tr('Tạm dừng'));
    }
    function flash(){
      key.classList.remove('pulse');
      void key.offsetWidth;
      key.classList.add('pulse');
      clearTimeout(pulseId);
      pulseId=setTimeout(()=>key.classList.remove('pulse'),145);
    }
    function beatAfter(t){
      let lo=0,hi=times.length;
      while(lo<hi){
        const mid=(lo+hi)>>1;
        if(times[mid]+ms/1000<t)lo=mid+1;else hi=mid;
      }
      return lo;
    }
    function tick(){
      if(!dlg.open)return;
      const t=clock();
      if(!dragging)range.value=t;
      el('[data-time]').textContent=fmt(dragging?Number(range.value):t)+' / '+fmt(song.duration);
      if(!playing)return;
      if(t>=song.duration-.002){pause();position=song.duration;return}
      const raw=html?t:audio.getCurrentTime()-start;
      for(const [voice,end] of voices)if(end<raw)voices.delete(voice);
      while(cursor<notes.length && notes[cursor].t<=raw+.12){
        const n=notes[cursor++];
        if(n.t<raw-.08)continue;
        const voice=audio.playNote({instrument:n.inst,midi:n.m,duration:n.d,velocity:n.v,channel:'backing',when:start+n.t});
        if(voice)voices.set(voice,n.t+(n.d||.35)+2);
      }
      if(!tapped)return;
      const i=beatAfter(t-.04-latency/1000);
      const at=times[i]+(ms+latency)/1000;
      if(i!==previousPulse && Math.abs(at-t)<.025){flash();previousPulse=i}
      if(guide.checked && i!==guiding && at<=raw+.1 && at>=raw-.04){
        audio.scheduleClickAt(audio.getCurrentTime()+Math.max(0,at-raw),true,true);
        guiding=i;
      }
    }
    function tap(e){
      if(!playing||dragging){info.textContent=tr('Phát nhạc trước khi bắt nhịp.');return}
      const lag=(performance.now()-e.timeStamp)/1000;
      const t=clock()-(lag>=0&&lag<.15?lag:0);
      if(t<=0)return;
      const next=offsetAt(times,t-latency/1000,min,max);
      if(next===null){info.textContent=tr('Hãy thử lại ở đoạn giữa bài.');return}
      ms=next;
      apply(ms);
      tapped=true;undo.disabled=false;
      guide.disabled=false;
      guiding=previousPulse=beatAfter(t-latency/1000-.03);
      flash();
      info.textContent=`${tr("Đã áp dụng ·")} `+signed(ms)+` ${tr("· Bắt tại")} `+t.toFixed(3)+' s';
    }
    dlg.onkeydown=e=>{
      if(e.code==='Space'||e.key===' '){
        e.preventDefault();e.stopPropagation();
        if(!e.repeat)tap(e);
      }
    };
    key.onpointerdown=e=>{if(e.button===0){e.preventDefault();tap(e)}};
    key.onclick=e=>{if(e.detail===0)tap(e)};
    play.onclick=()=>playing?pause():begin();
    range.oninput=()=>{
      if(!dragging){resume=playing;pause();dragging=true}
      position=Number(range.value);
    };
    range.onchange=()=>{
      if(!dragging)return;
      dragging=false;position=Number(range.value);
      if(resume)begin();
    };
    guide.onchange=()=>{if(!guide.checked)audio.stopMp3Preview()};
    undo.onclick=()=>{
      tapped=false;ms=initial;apply(ms);guide.disabled=undo.disabled=true;guide.checked=false;
      info.textContent=`${tr("Đã khôi phục ·")} `+signed(ms);
    };
    dlg.onclose=()=>{clearInterval(tickId);clearTimeout(pulseId);pause();dlg.remove()};
    el('[data-close]').onclick=el('[data-done]').onclick=()=>dlg.close();
    info.textContent=tr('Có thể tua đến bất kỳ đoạn nào.');
    document.body.append(dlg);dlg.showModal();
    audio.stopMp3Preview();
    begin();tick();tickId=setInterval(tick,16);
  }
  J.TapSync={open,offsetAt,anchors};
})(window.JamHero);

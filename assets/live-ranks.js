// Free4Talk owns the profile frames. Move rows by transform so a rank change
// never detaches or reloads a player's avatar or name.
(function(J){
  const labels={P:'Perfect',G:'Great',C:'Cool',B:'Bad',M:'Miss'};
  function create({me,players,bot,beatUp,person,seed}){
    let list=null, count=null, order=[], seq=0;
    const entries=new Map();
    const botId='bot-partner';
    function attach(e){
      const row=document.createElement('div');
      row.className='liveEntry'+(e.id===me?' mine':'');
      row.setAttribute('role','listitem');
      row.innerHTML='<span class="livePlace"></span><div class="liveWho"></div><strong class="liveScore"></strong><span class="liveJudge"></span>';
      row.querySelector('.liveWho').append(person(e.id,{small:true,hideRole:true}));
      row.dataset.player=e.id;
      e.row=row;
      list.append(row);
    }
    function refresh(){
      if(!list?.isConnected)return;
      order.sort((a,b)=>b.score-a.score);
      count.textContent=order.length;
      list.style.setProperty('--players',order.length);
      let place=0;
      order.forEach((e,i)=>{
        if(!i||e.score!==order[i-1].score)place=i+1;
        if(!e.row?.isConnected)attach(e);
        const row=e.row;
        if(e.slot!==i){
          row.style.transform='translateY('+(100*i)+'%)';
          e.slot=i;
        }
        row.setAttribute('aria-posinset',String(i+1));
        row.setAttribute('aria-setsize',String(order.length));
        row.classList.toggle('leading',place===1&&e.score>0);
        const text=(sel,v)=>{const el=row.querySelector(sel);if(el.textContent!==v)el.textContent=v};
        text('.livePlace','#'+place);
        text('.liveScore',e.score.toLocaleString('en-US'));
        text('.liveJudge',e.label);
        row.dataset.grade=e.grade;
      });
    }
    function roster(ids){
      const members=new Set([me,...ids]);
      if(bot)members.add(botId);
      for(const [id,e] of entries)if(!members.has(id)){
        e.row?.remove();entries.delete(id);
      }
      order=order.filter(e=>entries.has(e.id));
      for(const id of members)if(!entries.has(id)){
        const e={id,score:0,label:'—',grade:'',last:-1};
        entries.set(id,e);order.push(e);
      }
      refresh();
    }
    function mount(root){
      list=root.querySelector('.liveRows');count=root.querySelector('.liveCount');
      for(const e of entries.values()){e.row=null;e.slot=null}
      refresh();
    }
    function ingest(id,msg){
      const e=entries.get(id);
      if(!e || e.finished || (msg.round!=null && msg.round!==seed))return false;
      if(msg.t==='A')return true;
      const grade=msg.t==='M'?'M':String(msg.j||'')[0]?.toUpperCase();
      if(!labels[grade] || !Number.isSafeInteger(msg.s) || msg.s<0)return false;
      if(msg.q!=null){
        if(!Number.isSafeInteger(msg.q)||msg.q<=e.last)return false;
        e.last=msg.q;
      }else if(msg.s<e.score)return false;
      const mult=!beatUp && Number.isInteger(msg.p) ? msg.p-1 : 0;
      e.score=msg.s;e.grade=grade;
      e.label=labels[grade]+(grade==='P'&&mult>0?' ×'+mult:'');
      refresh();
      if(e.row?.isConnected && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
        const badge=e.row.querySelector('.liveJudge');
        badge.getAnimations().forEach(a=>a.cancel());
        badge.animate([{opacity:.65,transform:'scale(1.09)'},{opacity:1,transform:'scale(1)'}],{duration:180});
      }
      return true;
    }
    roster(players);
    return {
      mount,roster,ingest,seed,
      local(msg){
        const packet={...msg,round:seed,q:++seq};
        ingest(me,packet);return packet;
      },
      bot(j,s){ingest(botId,{t:'H',j,s:s.score,p:s.perfect})},
      finish(id,score){
        const e=entries.get(id);
        if(e&&Number.isSafeInteger(score)&&score>=0){e.score=score;e.finished=true;refresh()}
      },
      scores(){return new Map(order.map(e=>[e.id,e.score]))}
    };
  }
  J.LiveRanks={create};
})(window.JamHero);

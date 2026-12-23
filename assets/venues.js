(function (J) {
  const tr = globalThis.JamHeroI18n?.text || (s => s);
  const names = ['Vinyl Club', 'Tokyo Rooftop', 'Sunset Pier'];
  const valid = id => Number.isInteger(id) && names[id] ? id : 0;
  const key = 'jamhero.venue.v1';
  function read() {
    try { return valid(Number(localStorage.getItem(key))); } catch { return 0; }
  }
  function button(id, host) {
    return `<button id="venueChoice" type="button" class="venueChoice">
      <span class="venueArt" data-venue="${id}"></span>
      <span>${tr("Sàn nhảy")} <b>${names[id]}</b></span>
      <strong>${host ? tr('Đổi sàn') : tr('Xem sàn')} ›</strong></button>`;
  }
  function open(id, host, beatUp, bpm, commit) {
    if (document.querySelector('dialog[open]')) return;
    const d = document.createElement('dialog');
    d.className = 'venuePicker';
    d.setAttribute('aria-labelledby','venueTitle');
    const tempo = Math.max(30, Math.min(400, Number(bpm) || 120));
    d.innerHTML = `
      <div class="venueHead"><h2 id="venueTitle">${host?tr('Chọn'):tr('Xem')} ${tr("sàn nhảy")}</h2>
        <button class="plainView">${tr("Chỉ xem nền")}</button><button class="venueClose" aria-label="${tr("Đóng")}">×</button></div>
      <div class="venueScreen">
        <div class="runway venueArt"><div class="venueCast"></div><b class="venueLabel"></b><b class="venueLabel right">${beatUp?"Beat Up · 6K":"Audition"} · ${+tempo.toFixed(2)} BPM</b></div>
      </div>
      <div class="venueList">${names.map((n,i)=>`<button data-pick="${i}"><span class="venueArt" data-venue="${i}"></span><b>${n}</b></button>`).join('')}</div>
      <div class="venueFoot"><span></span><button class="chooseVenue">${host?tr('Chọn sàn này　→'):tr('Đóng')}</button></div>`;
    document.body.append(d);
    const q = sel => d.querySelector(sel);
    let current = id;
    const select = n => {
      current = n;
      q('.venueScreen .venueArt').dataset.venue = n;
      q('.venueLabel').textContent = '0'+(n+1)+'　/　'+names[n];
      q('.venueFoot span').textContent = (host?`${tr("Sàn hiện tại ·")} `:`${tr("Chủ phòng chọn ·")} `)+names[id];
      for (const b of d.querySelectorAll('[data-pick]')) b.setAttribute('aria-pressed', Number(b.dataset.pick) === n);
    };
    for (const b of d.querySelectorAll('[data-pick]')) b.onclick = () => select(Number(b.dataset.pick));
    q('.venueClose').onclick = () => d.close();
    q('.plainView').onclick = e => {
      e.currentTarget.textContent = d.classList.toggle('onlyArt')?tr('Xem nhân vật'):tr('Chỉ xem nền');
    };
    q('.chooseVenue').onclick = () => {
      d.close();
      if (host && commit(current)) {
        try { localStorage.setItem(key,String(current)); } catch {}
      }
    };
    d.onkeydown = e => {
      if (!['ArrowRight','ArrowLeft'].includes(e.key)) return;
      e.preventDefault();
      select((current+(e.key==='ArrowRight'?1:2))%3);
      q('[data-pick="'+current+'"]').focus();
    };
    select(id);
    d.showModal();
    const cast = q('.venueCast');
    const people = [{id:'me', look:J.Dance.look()},{id:'left',look:[1,2,1,2,2,1,1,0,0]},{id:'right',look:[0,0,2,3,1,1,1,0,0]}];
    d.onclose = () => {
      if (cast.querySelector('canvas')) J.Dance.stop();
      d.remove();
    };
    J.Dance.show(cast, {preview:true, players:()=>people, session:()=>({demo:true,level:6,beat:performance.now()*tempo/60000})});
    if (!cast.querySelector('canvas')) q('.plainView').hidden = true;
  }
  J.Venues = {read, valid, button, open};
})(window.JamHero);

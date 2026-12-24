// Scena i sterowanie aktywnością w głównym widoku świata.
const IdleUI = (() => {
  const labels = {HUNT_MOBS:'Polowanie',DESTROY_METINS:'Kamienie',FISHING:'Łowienie'};
  function render(ch) {
    const area = ExpAreas.byId(ch.mapIndex,ch.expArea);
    return `<div class="world-heading"><div class="section-kicker">Aktywność</div><h1>Wyprawa</h1>
      <p>${area && ch.mode === 'HUNT_MOBS' ? 'Obszar · ' + area.name : 'Wybierz aktywność. Postać wykonuje ją automatycznie.'}</p></div>
      <section class="world-box idle-panel"><canvas id="idle-canvas" width="900" height="320"></canvas>
      <div class="idle-controls">${IdleEngine.maps().length ? `<label>Mapa <select id="idle-map">${IdleEngine.maps().map(m =>
        `<option value="${m.index}" ${m.index === (ch.mapIndex || (ch.city === 'M2' ? 3 : 1)) ? 'selected' : ''}>${escapeHTML(m.name)}</option>`).join('')}</select></label>` : ''}
      ${Object.entries(labels).map(([id,label]) =>
        `<button class="secondary ${ch.mode === id && !ch.paused ? 'active-mode' : ''}" data-idle-mode="${id}">${label}</button>`).join('')}
      <button class="secondary" id="idle-pause">${ch.paused ? 'Wznów' : 'Pauza'}</button></div></section>
      <section class="world-box"><div class="box-title">Dziennik wyprawy</div><div class="detail-body" id="idle-log"></div></section>
      <section class="world-box"><div class="box-title">Zebrane łupy</div><div class="detail-body" id="idle-loot"></div></section>`;
  }
  let animation = 0, canvas = null, x = 90;
  function bind(root,ch,changed) {
    root.querySelectorAll('[data-idle-mode]').forEach(b => b.onclick = () => {
      IdleEngine.setMode(ch,b.dataset.idleMode); ch.paused = false; changed();
    });
    const pause = root.querySelector('#idle-pause');
    if (pause) pause.onclick = () => { ch.paused = !ch.paused; changed(); };
    const map = root.querySelector('#idle-map');
    if (map) map.onchange = () => { if (IdleEngine.warp(ch,Number(map.value))) changed(); };
    cancelAnimationFrame(animation);
    canvas = root.querySelector('#idle-canvas');
    if (!canvas) return;
    x = ch.x;
    const ctx = canvas.getContext('2d');
    let visibleSpots = [], lastSpotUpdate = -1000;
    function frame(t) {
      if (!canvas?.isConnected) return;
      x += (ch.x-x)*.12;
      const sky = ctx.createLinearGradient(0,0,0,320);
      sky.addColorStop(0,'#191727'); sky.addColorStop(1,'#755c40');
      ctx.fillStyle = sky; ctx.fillRect(0,0,900,320);
      ctx.fillStyle = '#292737'; ctx.beginPath(); ctx.moveTo(0,250);
      for (let i=0;i<=900;i+=12) ctx.lineTo(i,185+25*Math.sin(i*.02)+17*Math.cos(i*.033));
      ctx.lineTo(900,250); ctx.fill();
      ctx.fillStyle = '#393125'; ctx.fillRect(0,240,900,80);
      if (ch.mode === 'FISHING') {
        ctx.fillStyle = '#38556a'; ctx.fillRect(720,240,180,80);
        ctx.strokeStyle = '#819aa7';
        for (let i=0;i<5;i++) { ctx.beginPath(); ctx.moveTo(725+i*34,257+Math.sin(t*.002+i)*3); ctx.lineTo(746+i*34,257+Math.sin(t*.002+i)*3); ctx.stroke(); }
      } else {
        const stone = ch.mode === 'DESTROY_METINS';
        if (t-lastSpotUpdate > 500) {
          visibleSpots = IdleEngine.maps().length ? IdleEngine.sceneSpots(ch)
            : (stone ? IdleEngine.WORLD.stones : IdleEngine.WORLD.mobs).map(xScreen => ({xScreen}));
          lastSpotUpdate = t;
        }
        for (const spot of visibleSpots) {
          const p = spot.xScreen;
          ctx.fillStyle = stone ? '#856c94' : spot.mob?.level >= 10 ? '#817061' : '#655141';
          if (stone) {
            ctx.beginPath(); ctx.moveTo(p-17,240); ctx.lineTo(p-12,170);
            ctx.lineTo(p+4,155); ctx.lineTo(p+19,240); ctx.fill();
          } else {
            ctx.beginPath(); ctx.ellipse(p,226,16,9,0,0,Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(p+13,219,7,0,Math.PI*2); ctx.fill();
            ctx.fillRect(p-12,231,4,9); ctx.fillRect(p+7,231,4,9);
            ctx.fillStyle = '#b84537'; ctx.fillRect(p-17,205,34,3);
          }
          if (spot.mob) {
            ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
            ctx.fillStyle = '#f1dfba'; ctx.fillText(spot.mob.name,p,stone ? 148 : 199,100);
            ctx.textAlign = 'start';
          }
        }
      }
      if (ch.spawned) {
        ctx.fillStyle = '#ad7659'; ctx.fillRect(ch.spawned.x-12,210,24,30);
        ctx.fillStyle = '#b84537'; ctx.fillRect(ch.spawned.x-18,202,36,3);
      }
      const bob = ch.action === 'walk' ? Math.sin(t*.015)*3 : Math.sin(t*.004)*1.5;
      ctx.fillStyle = '#c9a36c'; ctx.beginPath(); ctx.arc(x,204+bob,8,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = '#756248'; ctx.fillRect(x-9,213+bob,18,20);
      ctx.fillStyle = '#302822'; ctx.fillRect(x-8,231+bob,6,9); ctx.fillRect(x+2,231+bob,6,9);
      if (ch.action === 'strike') { ctx.strokeStyle = '#f2d896'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x,219,23,-1.2,.7); ctx.stroke(); ctx.lineWidth = 1; }
      if (ch.mode === 'FISHING' && ch.action !== 'walk') {
        ctx.strokeStyle = '#d1b993'; ctx.beginPath(); ctx.moveTo(x,215); ctx.lineTo(x+25,195); ctx.lineTo(x+37,253); ctx.stroke();
        ctx.fillStyle = '#ce6d50'; ctx.fillRect(x+34,250+Math.sin(t*.005)*2,6,5);
      }
      animation = requestAnimationFrame(frame);
    }
    animation = requestAnimationFrame(frame);
    refresh();
  }
  function refresh() {
    const log = document.querySelector('#idle-log');
    if (log) log.textContent = current().idleLog.join(' · ') || 'Oczekiwanie na pierwsze zdarzenia.';
    const loot = document.querySelector('#idle-loot');
    if (loot) loot.textContent = IdleEngine.lootEntries(current().character)
      .map(item => item.name + ' × ' + item.count).join(' · ') || 'Brak łupów.';
  }
  return { render, bind, refresh };
})();

/* Okno kowala i narzędzia testowe prototypu. */
const RefinementUI = (() => {
  let selected = '', message = '';
  const failureText = { destroy:'Przedmiot zostaje zniszczony.', downgrade:'Poziom ulepszenia spada o 1, minimum +0.', keep:'Przedmiot zachowuje poziom.' };
  const names = { smith:'Kowal', spark:'Bodziec', stone:'Magiczny kamień', blessing:'Zwój błogosławieństwa', armorFragment:'Fragment zbroi' };
  const materialNames = { spark:'Bodziec', stone:'Magiczny kamień', blessing:'Zwój błogosławieństwa', armorFragment:'Fragment zbroi' };
  function render(ch) {
    const items = ch.bag.map(Equipment.byId).filter(i => i && Equipment.allowed(ch,i));
    if (!items.some(i => i.id === selected)) selected = items[0]?.id || '';
    const item = Equipment.byId(selected), rank = Refinement.level(ch,selected);
    const quote = item ? Refinement.quote(ch,item,'smith') : null;
    return `<div class="world-heading"><div class="section-kicker">Kuźnia</div><h1>Kowal</h1><p>Ulepszaj wyposażenie do +9. Od +7 zbroja zyskuje poświatę.</p></div>
      <div class="smith-layout"><section class="world-box"><div class="box-title">Przedmiot</div><div class="detail-body smith-body">
        <label>Wybierz wyposażenie<select id="smith-item" ${items.length ? '' : 'disabled'}>${items.map(i =>
          `<option value="${i.id}" ${i.id === selected ? 'selected' : ''}>${i.name} +${Refinement.level(ch,i.id)}</option>`).join('')}</select></label>
        ${item ? `<div class="smith-selected">${item.icon ? `<img src="${item.icon}" alt="">` : ''}<div><h3>${item.name} +${rank}</h3>
          <p>Wymagany poziom ${item.level}</p></div></div>` : '<p>Brak przedmiotów do ulepszenia.</p>'}
        ${quote ? `<p>Próba <b>+${rank} → +${quote.next}</b> · Szansa <b>${quote.chance}%</b></p>`
          : item ? '<p>' + (rank >= 9 ? 'Osiągnięto maksymalne ulepszenie.' : 'Brak receptury ulepszenia dla tego przedmiotu.') + '</p>' : ''}
        <div class="smith-methods">${quote ? (item.slot === 'body' || item.id.startsWith('proto-') || item.id.startsWith('m2-') ? ['smith','blessing','stone'] : ['smith','spark','stone']).map(method => {
          const q = Refinement.quote(ch,item,method);
          if (!q) return '';
          const enough = Refinement.canAfford(ch,q);
          const ingredients = q.ingredients
            ? q.ingredients.map(m => m.count + ' × ' + Refinement.materialName(m.vnum)).join(' + ')
            : q.quantity ? q.quantity + ' × ' + materialNames[q.material] : '';
          return `<article class="smith-method"><div><strong>${method === 'blessing' ? 'Zwój błogosławieństwa' : names[method]}</strong>
            <p>Szansa ${q.chance}% · ${q.gold.toLocaleString('pl-PL')} złota${ingredients ? ' + ' + ingredients : ''}</p>
            <small>Niepowodzenie · ${failureText[q.failure]}</small></div>
            <button class="secondary" data-refine="${method}" ${enough ? '' : 'disabled'}>Ulepsz</button></article>`;
        }).join('') : ''}</div>
        <p class="smith-message" role="status">${message}</p>
      </div></section><section class="world-box"><div class="box-title">Zasoby</div><div class="detail-body smith-body">
        <p>Fragment zbroi <b>${ch.materials.armorFragment || 0}</b></p><p>Złoto <b>${ch.gold.toLocaleString('pl-PL')}</b></p><p>Bodziec <b>${ch.materials.spark}</b></p>
        <p>Magiczny kamień <b>${ch.materials.stone}</b></p><p>Zwój błogosławieństwa <b>${ch.materials.blessing || 0}</b></p>
        ${[25040,25041].filter(v => (ch.loot?.['vnum:'+v] || 0) > 0).map(v =>
          `<p draggable="true" data-refine-scroll="${v}">${Refinement.materialName(v)} <b>${ch.loot['vnum:'+v]}</b> · przeciągnij na wybrany przedmiot</p>`).join('')}
        <button class="secondary" id="smith-test">Dodaj zasoby testowe</button>
        <p class="muted">Tryb prototypu · 100 000 złota, 20 bodźców, 5 kamieni 10 zwojów i 30 fragmentów zbroi.</p>
      </div></section></div>`;
  }
  function bind(root,ch,onChange) {
    const select = root.querySelector('#smith-item');
    if (select) select.onchange = () => { selected = select.value; message = ''; onChange(false); };
    const target = root.querySelector('.smith-selected');
    root.querySelectorAll('[data-refine-scroll]').forEach(scroll => {
      scroll.ondragstart = event => event.dataTransfer.setData('text/plain',scroll.dataset.refineScroll);
    });
    if (target) {
      target.ondragover = event => event.preventDefault();
      target.ondrop = event => {
        event.preventDefault();
        const method = {'25040':'blessing','25041':'stone'}[event.dataTransfer.getData('text/plain')];
        const quote = method && Refinement.quote(ch,Equipment.byId(selected),method);
        if (!quote?.ingredients) return;
        const result = Refinement.attempt(ch,selected,method,Equipment);
        message = !result.ok ? result.reason : result.success ? 'Ulepszono do +' + result.rank + '.' : 'Niepowodzenie. ' + failureText[result.failure];
        onChange(result.ok);
      };
    }
    root.querySelectorAll('[data-refine]').forEach(button => button.onclick = () => {
      const method = button.dataset.refine, q = Refinement.quote(ch,Equipment.byId(selected),method);
      if (!q) return;
      if (q.failure === 'destroy' && q.chance < 100 &&
          !window.confirm('Nieudana próba u kowala zniszczy przedmiot. Kontynuować?')) return;
      const result = Refinement.attempt(ch,selected,method,Equipment);
      message = !result.ok ? result.reason : result.success ? 'Ulepszono do +' + result.rank + '.'
        : 'Niepowodzenie. ' + failureText[result.failure];
      onChange(result.ok);
    });
    const test = root.querySelector('#smith-test');
    if (test) test.onclick = () => { Refinement.testSupplies(ch); message = 'Dodano zasoby testowe.'; onChange(true); };
  }
  return { render, bind };
})();

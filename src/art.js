/* Własne ilustracje wektorowe. Stałe ziarno zapewnia identyczny krajobraz po odświeżeniu. */
const Art = (() => {
  function random(seed) {
    return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  }
  function landscape() {
    const r = random(72);
    const stars = Array.from({length: 105}, () => `<circle cx="${(r()*1000).toFixed(1)}" cy="${(r()*290).toFixed(1)}" r="${(r()*1.3+.3).toFixed(1)}" fill="#e1c59a" opacity="${(r()*.55+.15).toFixed(2)}"/>`).join('');
    function ridge(base, amp, color, step) {
      let d = `M0 620 L0 ${base}`;
      for (let x=0; x<=1000; x+=step) d += ` L${x} ${Math.round(base-r()*amp)}`;
      return `<path d="${d} L1000 620Z" fill="${color}"/>`;
    }
    function trees(count, top, bottom, color) {
      return Array.from({length:count}, () => {
        const x=r()*1020-10, y=top+r()*(bottom-top), h=22+r()*75, w=h*.29;
        return `<path d="M${x} ${y-h} l${w*.65} ${h*.43} h${-w*.28} l${w*.63} ${h*.31} h${-w*.35} l${w*.58} ${h*.23} h${-w*1.72} l${w*.58} ${-h*.23} h${-w*.35} l${w*.63} ${-h*.31} h${-w*.28}Z" fill="${color}"/>`;
      }).join('');
    }
    return `<svg class="landscape" viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#161625"/><stop offset=".53" stop-color="#55404b"/><stop offset="1" stop-color="#a56a4c"/></linearGradient>
        <radialGradient id="glow"><stop stop-color="#d49768" stop-opacity=".68"/><stop offset="1" stop-color="#b66d50" stop-opacity="0"/></radialGradient>
        <linearGradient id="mist" x2="0" y2="1"><stop stop-color="#a67c70" stop-opacity=".4"/><stop offset="1" stop-color="#302b37" stop-opacity="0"/></linearGradient>
      </defs>
      <path fill="url(#sky)" d="M0 0H1000V620H0Z"/><ellipse cx="560" cy="275" rx="380" ry="240" fill="url(#glow)"/>
      ${stars}
      <circle cx="570" cy="173" r="67" fill="#d2a27c" opacity=".85"/>
      <circle cx="570" cy="173" r="75" fill="none" stroke="#ddba91" opacity=".24"/>
      <path d="M0 195 Q130 164 280 195 T560 191 T1000 175 M80 230 Q210 205 360 224 T740 210 T1000 215" fill="none" stroke="#b48b82" stroke-width="9" opacity=".16"/>
      ${ridge(350,112,'#564754',65)}${ridge(391,118,'#403746',53)}
      <path d="M340 385 L428 315 452 323 492 257 523 323 550 307 637 391Z" fill="#393340"/>
      <g fill="#292735">
        <path d="M416 346 L422 294 431 294 431 275 438 275 438 294 447 294 451 346Z"/>
        <path d="M455 340 L458 267 465 267 465 245 470 245 470 267 478 267 481 340Z"/>
        <path d="M481 335 L486 229 493 229 497 206 501 229 509 229 514 335Z"/>
        <path d="M514 345 L520 275 529 275 529 254 535 254 535 275 543 275 549 345Z"/>
        <path d="M544 349 L549 301 557 301 557 288 563 288 563 301 571 301 579 349Z"/>
        <path d="M430 322 Q494 299 562 324 L571 358 421 358Z"/>
      </g>
      <g fill="#c58d5b" opacity=".85"><path d="M494 249h3v10h-3z M494 270h3v8h-3z M466 281h3v8h-3z M531 289h3v8h-3z M428 307h3v7h-3z"/></g>
      ${ridge(423,54,'#35313d',54)}
      <path d="M0 395 Q220 369 430 405 T1000 379 V458 H0Z" fill="url(#mist)"/>
      ${trees(100,423,480,'#292a35')}${ridge(515,55,'#20222b',64)}
      ${trees(75,496,560,'#1b1e26')}
      <path d="M0 570 Q180 520 360 553 T710 545 T1000 520 V620 H0Z" fill="#171a21"/>
      ${trees(45,559,630,'#14171e')}
    </svg>`;
  }
  const symbols = {
    north: '<path d="M50 13 61 39 85 29 71 52 83 68 59 64 50 88 41 64 17 68 29 52 15 29 39 39Z"/><path d="M50 24v49 M30 44l20 12 20-12" fill="none"/>',
    south: '<path d="M50 12 Q59 36 70 42 Q85 57 68 76 Q50 91 32 76 Q16 60 31 43 Q31 57 40 56 Q52 43 50 12Z"/><path d="M50 48 Q66 65 51 77 Q37 70 50 48Z" fill="#252127"/>',
    west: '<path d="M50 10 57 39 81 20 67 46 90 50 67 56 79 81 56 65 50 91 44 65 21 81 33 56 10 50 33 46 19 20 43 39Z"/><circle cx="50" cy="51" r="9" fill="#252127"/>'
  };
  function crest(type) {
    return `<svg viewBox="0 0 100 100" class="crest" aria-hidden="true"><g fill="currentColor" stroke="currentColor" stroke-width="2">${symbols[type]}</g></svg>`;
  }
  function portrait(type) {
    const cfg = {
      warrior: ['#9a7350','#51444a','<path d="M66 110 112 22 119 26 79 116Z" fill="#c6b7a0"/><path d="M64 98 88 109 84 115 60 104Z" fill="#ad8656"/>'],
      assassin: ['#718e91','#35444d','<path d="M26 94 13 48 32 81 36 103Z M94 93 111 47 90 80 85 103Z" fill="#b9c9c4"/>'],
      knight: ['#9b789e','#46364e','<path d="M90 105 109 30 115 23 119 34 99 109Z" fill="#c7afc9"/><path d="M84 94 108 100 105 107 82 101Z" fill="#98769f"/>'],
      mystic: ['#769b80','#384d45','<path d="M101 118 107 38 112 38 107 118Z" fill="#a88c62"/><path d="M110 13 120 30 109 44 100 30Z" fill="#a2c6a2"/>']
    }[type];
    return `<svg viewBox="0 0 130 140" class="portrait" aria-hidden="true">
      <defs><radialGradient id="p-${type}"><stop stop-color="${cfg[0]}"/><stop offset="1" stop-color="${cfg[1]}"/></radialGradient></defs>
      <circle cx="65" cy="64" r="51" fill="url(#p-${type})" opacity=".6"/>
      <circle cx="65" cy="64" r="47" fill="none" stroke="${cfg[0]}" opacity=".5"/>
      ${cfg[2]}
      <path d="M15 139 22 106 40 94 52 89 78 89 93 95 108 109 116 139Z" fill="${cfg[1]}" stroke="${cfg[0]}" stroke-width="2"/>
      <path d="M24 111 38 99 50 103 43 122 22 128Z M106 111 92 99 80 103 87 122 109 128Z" fill="${cfg[0]}" opacity=".75"/>
      <path d="M46 64 44 50 51 35 65 29 80 36 87 51 84 69 77 84 65 92 53 83Z" fill="#28252c" stroke="${cfg[0]}" stroke-width="2"/>
      <path d="M51 58 57 48 72 46 80 57 77 72 65 82 54 72Z" fill="#9b8272"/>
      <path d="M48 56 56 40 75 38 84 54 73 50 64 54 57 51Z" fill="#373039"/>
      <path d="M53 62l8 2 M69 64l8-2" stroke="#e0b778" stroke-width="2"/>
      <path d="M50 89 65 101 80 89 78 109 65 121 51 109Z" fill="#292833" stroke="${cfg[0]}"/>
      <path d="M65 101 71 109 65 116 59 109Z" fill="${cfg[0]}"/>
    </svg>`;
  }
  return { landscape, crest, portrait };
})();

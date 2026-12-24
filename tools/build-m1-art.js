// Autorskie ilustracje map M1. Generator jest deterministyczny.
const fs = require('node:fs');
const path = require('node:path');
const out = path.join(__dirname,'../assets/maps');
fs.mkdirSync(out,{recursive:true});
const palettes = {
  north:{land:'#64754b',low:'#354b36',high:'#8b9061',water:'#305968',foam:'#72959a',tree:'#354b32',leaf:'#61754a',roof:'#393c32',light:'#666550'},
  south:{land:'#a18150',low:'#695338',high:'#c2a371',water:'#3b6365',foam:'#86a19a',tree:'#665b38',leaf:'#827245',roof:'#5a4434',light:'#916449'},
  west:{land:'#626d61',low:'#374940',high:'#88907a',water:'#315668',foam:'#7997a0',tree:'#384d43',leaf:'#647763',roof:'#3d4141',light:'#69726a'}
};
function make(theme,seed) {
  let state = seed;
  const rand = () => { state = (state*1664525+1013904223) >>> 0; return state/4294967296; };
  const p = palettes[theme], n = x => Math.round(x*10)/10;
  const coast = y => 414 + 48*Math.sin(y/118+seed*.01) + 22*Math.sin(y/47);
  const shore = Array.from({length:42},(_,i) => {
    const y = i*16; return `${n(coast(y))},${y}`;
  }).join(' ');
  const land = `M0 0 L${shore} L0 656 Z`;
  const shapes = [];
  for (let i=0;i<100;i++) {
    const x=rand()*620,y=rand()*640,r=12+rand()*55;
    shapes.push(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r)}" ry="${n(r*.36)}" fill="${i%2?p.high:p.low}" opacity=".21"/>`);
  }
  const trees = [];
  for (let i=0;i<540;i++) {
    const x=rand()*450,y=rand()*640;
    if (x > coast(y)-12 || (x>115 && x<365 && y>170 && y<435) ||
      Math.abs(x-(230+75*Math.sin(y/105))) < 20) continue;
    const s=.45+rand()*.7;
    if (theme === 'south' && i%4) continue;
    trees.push(`<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">
      <ellipse cx="4" cy="5" rx="8" ry="3" fill="#222b20" opacity=".45"/>
      <path d="M0-15 6-5 3-5 9 2 4 2 10 7 -9 7 -4 1 -8 1 -3-6 -6-6Z" fill="${p.tree}" stroke="${p.low}" stroke-width="1"/>
      <path d="M0-15 1-4 -3 1 4 0 0 5 -7 5 -3 0 -6 0 -2-7Z" fill="${p.leaf}" opacity=".85"/>
    </g>`);
  }
  const rocks = [];
  for (let i=0;i<115;i++) {
    const y=rand()*640,x=coast(y)-11+rand()*24,s=3+rand()*9;
    rocks.push(`<path d="M${n(x-s)} ${n(y)}l${n(s*.7)} ${n(-s*.65)} ${n(s*.8)} ${n(s*.2)} ${n(s*.5)} ${n(s*.65)} -${n(s)} ${n(s*.4)}Z" fill="${i%2?p.high:p.low}" stroke="${p.low}" stroke-width="1"/>`);
  }
  const waves = Array.from({length:140},() => {
    const x=380+rand()*260,y=rand()*640;
    if (x<coast(y)+10) return '';
    return `<path d="M${n(x)} ${n(y)}q8-3 17 0" fill="none" stroke="${p.foam}" stroke-width="1.5" opacity=".42"/>`;
  }).join('');
  const house = (x,y,s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#302b20" stroke-linejoin="round" stroke-width="1.8">
    <path d="M-23 0 1 10 25-2 2-13Z" fill="#27281e" opacity=".45" stroke="none"/>
    <path d="M-21-9 0 1 0 12 -21 2Z" fill="#806b47"/>
    <path d="M0 1 22-10 22 1 0 12Z" fill="#5b5038"/>
    <path d="M-26-10 -3-28 25-13 1 2Z" fill="${p.roof}"/>
    <path d="M-26-10 -3-28 25-13 1-21Z" fill="${p.light}"/>
    <path d="M-20-10 -2-23 20-12 M-13-7 5-18 M-5-3 13-14" fill="none" stroke="${p.light}" stroke-width="1"/>
    <path d="M-14 3v-6l5 2v7" fill="#3c3425"/>
  </g>`;
  const houses = [[188,235,1.1],[244,217,1],[296,239,1.15],[154,280,.9],[208,292,1.35],
    [267,282,1.15],[322,302,1],[172,343,1.05],[238,349,1.2],[289,373,1],[130,375,.9]]
    .map(h=>house(...h)).join('');
  const road = 'M-20 458 C85 440 122 388 204 319 S329 220 355 135 S367 35 400 -20';
  const relief = theme === 'west' ? Array.from({length:28},(_,i) => {
    const x=(i*47)%180-15,y=(i*31)%185+20,s=14+(i%5)*4;
    return `<g transform="translate(${x} ${y})"><path d="M-${s} 6 0 -${s} ${s} 5 0 12Z" fill="#43534d"/>
      <path d="M0 -${s} -${s} 6 0 2Z" fill="#899589"/><path d="M0 -${s} 7 -3 0 2 -7 -3Z" fill="#b3b7a3"/></g>`;
  }).join('') : theme === 'south' ? Array.from({length:50},(_,i) => {
    const x=(i*57)%320,y=(i*39)%620;
    return `<path d="M${x} ${y}q22-16 48-5" fill="none" stroke="#dac18b" stroke-width="2" opacity=".55"/>`;
  }).join('') : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
  <defs>
    <linearGradient id="sea" x2=".8" y2="1"><stop stop-color="${p.foam}"/><stop offset=".45" stop-color="${p.water}"/><stop offset="1" stop-color="#213d4a"/></linearGradient>
    <radialGradient id="earth" cx=".35" cy=".4" r=".8"><stop stop-color="${p.high}"/><stop offset=".5" stop-color="${p.land}"/><stop offset="1" stop-color="${p.low}"/></radialGradient>
    <clipPath id="land"><path d="${land}"/></clipPath>
    <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".48" numOctaves="3" stitchTiles="stitch"/></filter>
  </defs>
  <rect width="640" height="640" fill="url(#sea)"/>${waves}
  <path d="${land}" fill="url(#earth)" stroke="${p.foam}" stroke-width="13"/>
  <g clip-path="url(#land)">${shapes.join('')}${relief}
    <g fill="none" stroke="#342e22" stroke-linecap="round" opacity=".55"><path d="${road}" stroke-width="29"/>
      <path d="M211 317Q310 333 405 320M210 317Q155 245 75 225" stroke-width="17"/></g>
    <g fill="none" stroke="#b09a6b" stroke-linecap="round"><path d="${road}" stroke-width="20"/>
      <path d="M211 317Q310 333 405 320M210 317Q155 245 75 225" stroke-width="11"/></g>
    ${trees.join('')}
    <ellipse cx="226" cy="309" rx="51" ry="27" fill="#a28d63" opacity=".8"/>
    ${houses}
  </g>${rocks.join('')}
  <g fill="#816746" stroke="#473c2b" stroke-width="2">
    <path d="M371 297 466 306 464 316 368 307Z"/><path d="M380 350 453 360 450 370 377 360Z"/>
    <path d="M392 299v14m18-12v15m18-13v15m18-14v15m-48 34v12m19-9v12m18-9v12" fill="none"/>
  </g>
  <g transform="translate(507 275)" stroke="#443829" stroke-width="2">
    <path d="M-24 8Q0 24 24 5L12 16Q0 26-18 17Z" fill="#715638"/>
    <path d="M0 11V-26M1-24 17-5 1-7Z" fill="#b9a57a"/><path d="M-2-20-15-4-2-5Z" fill="#9d8b63"/>
  </g>
  <rect width="640" height="640" filter="url(#grain)" opacity=".10" style="mix-blend-mode:soft-light"/>
  </svg>`;
}
Object.keys(palettes).forEach((theme,i) => fs.writeFileSync(path.join(out,'m1-'+theme+'.svg'),make(theme,41+i*77)));

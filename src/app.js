/* Stan całej aplikacji jest przechowywany pod jednym kluczem localStorage. */
const Kingdoms = [
  { id: 'north', name: 'Królestwo Północy', description: 'Twierdze skute lodem strzegą przełęczy, przez które niegdyś przeszły pradawne bestie.', bonus: '+5% do Obrony' },
  { id: 'south', name: 'Królestwo Południa', description: 'Czerwone pustkowia i kupieckie miasta żyją rytmem karawan oraz ognistych obrzędów.', bonus: '+5% do zdobywanego Złota' },
  { id: 'west', name: 'Królestwo Zachodu', description: 'Za zachodnimi górami płoną kuźnie, a ostrza wojowników noszą znak złotej gwiazdy.', bonus: '+5% do Ataku' }
];
const Classes = [
  { id: 'warrior', name: 'Wojownik', description: 'Wytrzymały mistrz walki wręcz.', stats: { WIT: 7, INT: 3, SIŁ: 8, ZRĘ: 4 }, skills: ['Żelazna Wola','Rozłamujące Cięcie'], hp: 140, mp: 60 },
  { id: 'assassin', name: 'Ninja', description: 'Szybkie ciosy i wysoka szansa na krytyk.', stats: { WIT: 4, INT: 4, SIŁ: 5, ZRĘ: 9 }, skills: ['Cichy Krok','Podwójny Sztych'], hp: 100, mp: 80 },
  { id: 'knight', name: 'Drakan', description: 'Miecz spleciony z mroczną magią.', stats: { WIT: 6, INT: 7, SIŁ: 7, ZRĘ: 4 }, skills: ['Mroczna Klauzula','Ostrze Zmierzchu'], hp: 115, mp: 110 },
  { id: 'mystic', name: 'Mag', description: 'Zaklęcia żywiołów i wsparcie sojuszników.', stats: { WIT: 5, INT: 9, SIŁ: 3, ZRĘ: 6 }, skills: ['Szept Żywiołów','Koło Odnowy'], hp: 90, mp: 150 }
];
const Storage = (() => {
  const key = 'vesperfall.save.v1';
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(key));
      if (data && data.version === 1 && Array.isArray(data.accounts)) return data;
    } catch (error) { console.warn('Nie udało się odczytać zapisu.', error); }
    return { version: 1, session: null, accounts: [] };
  }
  function save(data) { localStorage.setItem(key, JSON.stringify(data)); }
  return { load, save };
})();

/* Hasła w prototypie są zapisywane jako skróty PBKDF2 z losową solą.
   Konto lokalne nie zapewnia ochrony przed osobą mającą dostęp do przeglądarki. */
const Passwords = {
  async hash(password, salt) {
    if (!window.crypto?.subtle) throw new Error('Wymagany jest bezpieczny kontekst. Otwórz grę przez localhost.');
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations: 100000, hash: 'SHA-256' }, key, 256);
    return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('');
  },
  salt() { return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); }
};
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const app = document.querySelector('#app');
let state = Storage.load();
let authMode = 'login';
let view = 'auth';
let selected = null;
let gameTab = 'Polowanie';
const current = () => state.accounts.find(a => a.id === state.session);
function persist() {
  try { Storage.save(state); return true; }
  catch (error) { alert('Nie można zapisać gry w localStorage. Sprawdź ustawienia pamięci przeglądarki.'); return false; }
}
function resume() {
  const account = current();
  view = !account ? 'auth' : account.character ? 'game' : account.kingdom ? 'class' : 'kingdom';
  selected = null;
  render();
}
function render() {
  if (view === 'auth') renderAuth();
  else if (view === 'kingdom') renderKingdom();
  else if (view === 'class') renderClass();
  else renderGame();
}
function showError(message) {
  const el = app.querySelector('.error');
  if (el) el.textContent = message;
}
function renderAuth() {
  app.innerHTML = `<div class="welcome">
    <section class="hero">
      ${Art.landscape()}
      <span class="hero-meta">✧ &nbsp; ZIEMIE VESPERFALL</span>
      <div class="hero-content">
        <div class="eyebrow">Kroniki ciemnego fantasy</div>
        <h1>U progu<br>Vesperfall</h1>
        <p>Trzy królestwa. Zapomniane ruiny. Jedna historia, którą zapiszesz własnym imieniem.</p>
      </div>
    </section>
    <section class="panel auth">
      <div class="section-kicker">Brama świata</div>
      <h2>Witaj, wędrowcze</h2>
      <p class="subtext">Zaloguj się lub utwórz konto, aby rozpocząć swoją kronikę.</p>
      <div class="tabs" role="tablist" aria-label="Dostęp do konta">
        <button class="tab ${authMode === 'login' ? 'active' : ''}" role="tab" aria-selected="${authMode === 'login'}" data-mode="login">Zaloguj się</button>
        <button class="tab ${authMode === 'register' ? 'active' : ''}" role="tab" aria-selected="${authMode === 'register'}" data-mode="register">Rejestracja</button>
      </div>
      <form id="auth-form">
        <label class="field"><span class="field-label">Login</span><input name="login" placeholder="Twój login" autocomplete="username" minlength="3" maxlength="24" required></label>
        <label class="field"><span class="field-label">Hasło</span><input name="password" type="password" placeholder="Wpisz hasło" autocomplete="${authMode === 'login' ? 'current-password' : 'new-password'}" minlength="8" maxlength="128" required></label>
        ${authMode === 'register' ? '<label class="field"><span class="field-label">Powtórz hasło</span><input name="repeat" type="password" placeholder="Powtórz hasło" autocomplete="new-password" minlength="8" maxlength="128" required></label>' : ''}
        <div class="error" role="alert"></div>
        <button class="primary" type="submit">${authMode === 'login' ? 'Zaloguj się' : 'Utwórz konto'} &nbsp; →</button>
      </form>
      <p class="note">◇ &nbsp; Postępy są zapisywane lokalnie w tej przeglądarce.</p>
    </section>
  </div>`;
  app.querySelectorAll('[data-mode]').forEach(button => button.onclick = () => {
    authMode = button.dataset.mode; render();
  });
  app.querySelector('#auth-form').onsubmit = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const login = String(data.get('login')).trim();
    const password = String(data.get('password'));
    const normalized = login.toLowerCase();
    if (!/^[\p{L}\p{N}_-]{3,24}$/u.test(login)) return showError('Login musi mieć 3–24 litery, cyfry, znaki _ lub -.');
    const existing = state.accounts.find(a => a.login.toLowerCase() === normalized);
    if (authMode === 'register' && existing) return showError('Ten login jest już zajęty.');
    if (authMode === 'register' && password !== data.get('repeat')) return showError('Hasła muszą być identyczne.');
    if (authMode === 'login' && !existing) return showError('Nieprawidłowy login lub hasło.');
    const submit = form.querySelector('button');
    submit.disabled = true;
    try {
      let account = existing;
      if (authMode === 'register') {
        const salt = Passwords.salt();
        const hash = await Passwords.hash(password, salt);
        account = { id: crypto.randomUUID(), login, password: { salt, hash }, kingdom: null, character: null };
        state.accounts.push(account);
      } else if (await Passwords.hash(password, account.password.salt) !== account.password.hash) {
        return showError('Nieprawidłowy login lub hasło.');
      }
      state.session = account.id;
      if (persist()) resume();
    } catch (error) { showError(error.message || 'Nie udało się zalogować.'); }
    finally { submit.disabled = false; }
  };
}
function heading(step, title, description) {
  return `<div class="page-heading"><div class="section-kicker step">${step}</div><h1>${title}</h1><p class="subtext">${description}</p></div>`;
}
function bindCards() {
  app.querySelectorAll('[data-id]').forEach(button => button.onclick = () => {
    selected = button.dataset.id;
    app.querySelectorAll('[data-id]').forEach(b => {
      b.classList.toggle('selected', b.dataset.id === selected);
      b.setAttribute('aria-pressed', String(b.dataset.id === selected));
    });
    if (view === 'class') updateCreatorPreview();
    const next = app.querySelector('#confirm-kingdom');
    if (next) next.disabled = false;
  });
}
function renderKingdom() {
  app.innerHTML = heading('Krok 01 / 02','Wybierz królestwo','Twój wybór określi początkowy bonus postaci. Królestwo wybierasz raz.') +
    `<div class="cards kingdoms">${Kingdoms.map(k => `<button class="card ${selected === k.id ? 'selected' : ''}" data-id="${k.id}" aria-pressed="${selected === k.id}">
      <div class="card-art ${k.id}">${Art.crest(k.id)}</div><div class="card-body"><h3>${k.name}</h3><p>${k.description}</p><span class="tag">${k.bonus}</span></div></button>`).join('')}</div>
      <div class="actions"><button class="primary" id="confirm-kingdom" ${selected ? '' : 'disabled'}>Zatwierdź królestwo →</button></div>`;
  bindCards();
  app.querySelector('#confirm-kingdom').onclick = () => {
    if (!Kingdoms.some(k => k.id === selected)) return;
    current().kingdom = selected;
    if (persist()) { view = 'class'; selected = null; render(); }
  };
}
function updateCreatorPreview() {
  const box = app.querySelector('#creator-preview');
  if (!box) return;
  const gender = app.querySelector('[name="gender"]').value;
  const model = CharacterModels.get(selected, gender);
  box.innerHTML = model
    ? `<character-viewer model="${model}">${Art.portrait(selected)}</character-viewer><span>Podgląd 3D · przeciągnij, aby obrócić</span>`
    : '<span>Wybierz klasę, aby zobaczyć model 3D.</span>';
}
function renderClass() {
  app.innerHTML = heading('Krok 02 / 02','Stwórz postać','Wybierz klasę i nadaj swojemu bohaterowi imię.') +
    `<div class="cards classes">${Classes.map(c => `<button class="card ${selected === c.id ? 'selected' : ''}" data-id="${c.id}" aria-pressed="${selected === c.id}">
      <div class="card-art class-art">${Art.portrait(c.id)}</div><div class="card-body"><h3>${c.name}</h3><p>${c.description}</p>
      <div class="stat-grid">${Object.entries(c.stats).map(([name,value]) => `<span>${name} <b>${value}</b></span>`).join('')}</div>
      <p><strong>Specjalizacje od poziomu 5</strong><br>${SkillTree.options(c.id).map(p => p.name).join(' · ')}</p></div></button>`).join('')}</div>
      <div class="creator-model"><label class="field"><span class="field-label">Płeć postaci</span><select name="gender"><option value="male">Mężczyzna</option><option value="female">Kobieta</option></select></label><div id="creator-preview" class="creator-preview"></div></div>
      <form class="creator-form"><label class="field"><span class="field-label">Nick postaci</span><input name="nickname" placeholder="Imię bohatera" minlength="3" maxlength="20" required></label>
      <button class="primary" type="submit">Rozpocznij przygodę →</button><div class="error" role="alert"></div></form>`;
  bindCards();
  app.querySelector('[name="gender"]').onchange = updateCreatorPreview;
  updateCreatorPreview();
  app.querySelector('.creator-form').onsubmit = event => {
    event.preventDefault();
    if (!selected) return showError('Wybierz klasę postaci.');
    const nickname = String(new FormData(event.currentTarget).get('nickname')).trim();
    if (!/^[\p{L}\p{N}_-]{3,20}$/u.test(nickname)) return showError('Nick musi mieć 3–20 liter, cyfr, znaki _ lub -.');
    const c = Classes.find(item => item.id === selected);
    if (!c) return;
    current().character = { nickname, gender: app.querySelector('[name="gender"]').value, classId: c.id, stats: { ...c.stats }, skills: [...c.skills], level: 1, exp: 0, gold: 0, hp: c.hp, maxHp: c.hp, mp: c.mp, maxMp: c.mp };
    Progression.initialize(current().character);
    if (persist()) { view = 'game'; selected = null; render(); }
  };
}
function renderGame() { World.render(); }
function logout() {
  state.session = null;
  persist();
  authMode = 'login';
  gameTab = 'Polowanie';
  resume();
}
document.querySelector('#brand').onclick = event => {
  event.preventDefault();
  // Logo prowadzi do bieżącego etapu, zachowując rozpoczęty zapis.
  resume();
};


// Private Translate landing page.
// Copy lives in i18n/<language>.js. This file holds the links, language choice and the demo.

// Links to the public repository and its latest release.
const REPO_URL = 'https://github.com/takechanman1228/private-translate';
const DOWNLOAD_URL = REPO_URL + '/releases/latest';

const I18N = window.TH_I18N || {};
// Order shown in the language menu.
const LANGUAGES = ['en', 'ja', 'zh-Hans', 'zh-Hant', 'ko', 'es', 'fr', 'de'].filter(code => I18N[code]);
const CJK = ['ja', 'zh-Hans', 'zh-Hant', 'ko'];
const STORAGE_KEY = 'private-translate.lang';

let lang = 'en', sample = 'read', view = 'text', selectedFile = 'docx';
const qs = s => document.querySelector(s);
const qsa = s => Array.from(document.querySelectorAll(s));
const t = key => (I18N[lang].copy[key] !== undefined ? I18N[lang].copy[key] : I18N.en.copy[key]);

// The demo pairs the page language with English. The English page is paired with Japanese.
const pairOf = code => (code === 'en' ? 'ja' : 'en');

// Map a browser language tag (for example "zh-TW" or "es-MX") to a language this page has.
function matchLanguage(tag) {
  if (!tag) return null;
  const s = String(tag).toLowerCase();
  if (s.startsWith('zh')) {
    const traditional = /hant|-tw|-hk|-mo/.test(s);
    const code = traditional ? 'zh-Hant' : 'zh-Hans';
    return I18N[code] ? code : null;
  }
  const base = s.split('-')[0];
  return LANGUAGES.find(code => code.toLowerCase() === base) || null;
}

// How the first language is chosen:
// 1. ?lang= in the address
// 2. the language the visitor picked from the menu earlier
// 3. the browser's language list, when it names a language other than English that this page has
// 4. English
// Nothing here asks a server: the page makes no request beyond its own files.
function detectLanguage() {
  const fromUrl = matchLanguage(new URLSearchParams(location.search).get('lang'));
  if (fromUrl) return fromUrl;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && I18N[saved]) return saved;
  } catch (e) { /* storage can be blocked; ignore */ }
  const preferred = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
  for (const tag of preferred) {
    const found = matchLanguage(tag);
    if (found && found !== 'en') return found;
  }
  return 'en';
}

function currentExample() {
  const own = I18N[lang].samples[sample];
  const other = I18N[pairOf(lang)].samples[sample];
  // Reading: the other language comes in, your language comes out. Replying: the reverse.
  const writing = sample === 'reply';
  return {
    from: writing ? lang : pairOf(lang),
    to: writing ? pairOf(lang) : lang,
    source: writing ? own.text : other.text,
    target: writing ? other.text : own.text,
    context: own.context
  };
}

function renderExample() {
  const item = currentExample();
  const nameOf = code => (code === lang ? t('ui.self') : t('ui.pair'));
  qs('#source-language').textContent = nameOf(item.from);
  qs('#target-language').textContent = nameOf(item.to);
  qs('#source-text').textContent = item.source;
  qs('#target-text').textContent = item.target;
  qs('#source-text').lang = item.from;
  qs('#target-text').lang = item.to;
  qs('#example-context').textContent = item.context;
  qs('#sample-content').setAttribute('aria-labelledby', 'sample-' + sample);
  qsa('[data-sample]').forEach(b => {
    const on = b.dataset.sample === sample;
    b.setAttribute('aria-selected', on);
    b.tabIndex = on ? 0 : -1;
  });
}

function renderFiles() {
  qs('#file-detail').textContent = I18N[lang].files[selectedFile];
  qsa('[data-file]').forEach(b => {
    const on = b.dataset.file === selectedFile;
    b.classList.toggle('selected', on);
    b.setAttribute('aria-pressed', on);
  });
}

// The glossary card shows English terms and how to render them in the page language.
// The English page shows the Japanese example.
function glossaryLanguage() { return lang === 'en' ? 'ja' : lang; }
function renderGlossary() {
  const code = glossaryLanguage();
  const g = I18N[code].glossary;
  const active = qs('#glossary-switch').getAttribute('aria-checked') === 'true';
  const body = qs('#glossary-terms');
  body.textContent = '';
  g.terms.forEach(([original, preferred]) => {
    const row = document.createElement('tr');
    const a = document.createElement('td');
    const b = document.createElement('td');
    a.textContent = original;
    b.textContent = preferred;
    b.lang = code;
    row.append(a, b);
    body.append(row);
  });
  const out = qs('#glossary-output');
  out.lang = code;
  out.innerHTML = active ? g.on : g.off;
}

function setView(next) {
  view = next;
  qs('#text-panel').hidden = next !== 'text';
  qs('#files-panel').hidden = next !== 'files';
  qsa('[data-view]').forEach(b => {
    const on = b.dataset.view === view;
    b.setAttribute('aria-selected', on);
    b.tabIndex = on ? 0 : -1;
  });
}

function setLanguage(next, remember) {
  lang = I18N[next] ? next : 'en';
  if (remember) { try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ } }
  const root = document.documentElement;
  root.lang = lang;
  root.toggleAttribute('data-cjk', CJK.includes(lang));
  qsa('[data-i18n]').forEach(el => {
    const value = t(el.dataset.i18n);
    if (value !== undefined) el.innerHTML = value;
  });
  // The app screenshot exists in English and Japanese.
  qsa('[data-shot]').forEach(img => {
    img.src = './assets/app-' + (lang === 'ja' ? 'ja' : 'en') + '.png';
    img.alt = t('shot.alt');
  });
  const emailLang = t('story.emailLang');
  qsa('[data-email]').forEach(el => { el.lang = emailLang; });
  qs('#language-select').value = lang;
  qs('#language-select').setAttribute('aria-label', t('ui.language'));
  qs('#copy-example').setAttribute('aria-label', t('ui.copy'));
  qs('#close-dialog').setAttribute('aria-label', t('ui.close'));
  qs('#glossary-switch').setAttribute('aria-label', t('ui.glossarySwitch'));
  document.title = t('ui.title');
  renderExample();
  renderFiles();
  renderGlossary();
}

function showExample(which) {
  if (which === 'files' || which === 'pptx') {
    if (which === 'pptx') selectedFile = 'pptx';
    setView('files');
    renderFiles();
  } else {
    sample = which;
    setView('text');
    renderExample();
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  qs('#examples').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
  setTimeout(() => qs(view === 'text' ? '#sample-' + sample : '#files-tab').focus({ preventScroll: true }), 150);
}

// Language menu
const select = qs('#language-select');
LANGUAGES.forEach(code => {
  const option = document.createElement('option');
  option.value = code;
  option.lang = code;
  option.textContent = I18N[code].name;
  select.append(option);
});
select.addEventListener('change', () => setLanguage(select.value, true));

// Links
qsa('[data-repo]').forEach(a => { a.href = REPO_URL; });
qsa('[data-download]').forEach(a => { a.href = DOWNLOAD_URL; });

// Demo
qsa('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
qsa('[data-sample]').forEach(b => b.addEventListener('click', () => { sample = b.dataset.sample; renderExample(); }));
qsa('[data-show-example]').forEach(b => b.addEventListener('click', () => showExample(b.dataset.showExample)));
qsa('[data-file]').forEach(b => b.addEventListener('click', () => { selectedFile = b.dataset.file; renderFiles(); }));
qsa('[role=tablist]').forEach(list => list.addEventListener('keydown', e => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  const buttons = Array.from(list.querySelectorAll('[role=tab]'));
  const current = buttons.indexOf(document.activeElement);
  if (current < 0) return;
  e.preventDefault();
  const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1
    : (current + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
  buttons[next].click();
  buttons[next].focus();
}));
qs('#glossary-switch').addEventListener('click', () => {
  const button = qs('#glossary-switch');
  button.setAttribute('aria-checked', button.getAttribute('aria-checked') !== 'true');
  renderGlossary();
});

let toastTimer;
function toast(message) {
  clearTimeout(toastTimer);
  qs('#toast').textContent = message;
  qs('#toast').classList.add('visible');
  toastTimer = setTimeout(() => qs('#toast').classList.remove('visible'), 2600);
}
qs('#copy-example').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(currentExample().target);
    toast(t('ui.copied'));
  } catch (e) {
    toast(t('ui.copyFailed'));
  }
});

// Download dialog
const dialog = qs('#release-dialog');
qsa('[data-release]').forEach(b => b.addEventListener('click', () => dialog.showModal()));
qs('#close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
});

setLanguage(detectLanguage(), false);

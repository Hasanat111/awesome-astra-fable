/* Can It Do That?  |  front end. No dependencies, no build step. */
(() => {
  'use strict';

  /* ---------- tiny helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const el = (tag, attrs, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(c));
    return n;
  };
  const svg = (html, size = 16) => { const d = document.createElement('div'); d.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${html}</svg>`; return d.firstChild; };
  const PLAY = '<path fill="currentColor" d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/>';
  const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
  const num = new Intl.NumberFormat('en');
  const safe = u => typeof u === 'string' && /^https:\/\//i.test(u);
  const fmtDate = d => { if (!d || !/^\d{4}-\d\d-\d\d/.test(d)) return ''; try { return new Date(d.slice(0, 10) + 'T00:00:00Z').toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); } catch { return d; } };
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { } } };
  // Optional: only used if the host provides /_v/ and /_i/ forwarding and the page has <meta name="media-proxy">.
  const viaProxy = u => !document.querySelector('meta[name="media-proxy"]') ? '' : /^https:\/\/video\.twimg\.com\//.test(u) ? u.replace('https://video.twimg.com/', '/_v/') : /^https:\/\/pbs\.twimg\.com\//.test(u) ? u.replace('https://pbs.twimg.com/', '/_i/') : '';
  const xid = u => { const m = /(?:x|twitter)\.com\/[^/]+\/status\/(\d+)/.exec(u || ''); return m ? m[1] : ''; };
  const slug = s => (s || 'demo').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'demo';

  const LOGO_D = {"openai": "M9.205 8.658v-2.26c0-.19.072-.333.238-.428l4.543-2.616c.619-.357 1.356-.523 2.117-.523 2.854 0 4.662 2.212 4.662 4.566 0 .167 0 .357-.024.547l-4.71-2.759a.797.797 0 00-.856 0l-5.97 3.473zm10.609 8.8V12.06c0-.333-.143-.57-.429-.737l-5.97-3.473 1.95-1.118a.433.433 0 01.476 0l4.543 2.617c1.309.76 2.189 2.378 2.189 3.948 0 1.808-1.07 3.473-2.76 4.163zM7.802 12.703l-1.95-1.142c-.167-.095-.239-.238-.239-.428V5.899c0-2.545 1.95-4.472 4.591-4.472 1 0 1.927.333 2.712.928L8.23 5.067c-.285.166-.428.404-.428.737v6.898zM12 15.128l-2.795-1.57v-3.33L12 8.658l2.795 1.57v3.33L12 15.128zm1.796 7.23c-1 0-1.927-.332-2.712-.927l4.686-2.712c.285-.166.428-.404.428-.737v-6.898l1.974 1.142c.167.095.238.238.238.428v5.233c0 2.545-1.974 4.472-4.614 4.472zm-5.637-5.303l-4.544-2.617c-1.308-.761-2.188-2.378-2.188-3.948A4.482 4.482 0 014.21 6.327v5.423c0 .333.143.571.428.738l5.947 3.449-1.95 1.118a.432.432 0 01-.476 0zm-.262 3.9c-2.688 0-4.662-2.021-4.662-4.519 0-.19.024-.38.047-.57l4.686 2.71c.286.167.571.167.856 0l5.97-3.448v2.26c0 .19-.07.333-.237.428l-4.543 2.616c-.619.357-1.356.523-2.117.523zm5.899 2.83a5.947 5.947 0 005.827-4.756C22.287 18.339 24 15.84 24 13.296c0-1.665-.713-3.282-1.998-4.448.119-.5.19-.999.19-1.498 0-3.401-2.759-5.947-5.946-5.947-.642 0-1.26.095-1.88.31A5.962 5.962 0 0010.205 0a5.947 5.947 0 00-5.827 4.757C1.713 5.447 0 7.945 0 10.49c0 1.666.713 3.283 1.998 4.448-.119.5-.19 1-.19 1.499 0 3.401 2.759 5.946 5.946 5.946.642 0 1.26-.095 1.88-.309a5.96 5.96 0 004.162 1.713z", "claude": "M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z", "gemini": "M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z"};
  const vendorOf = m => /^GPT/.test(m) ? 'openai' : /^Claude/.test(m) ? 'claude' : /^Gemini/.test(m) ? 'gemini' : '';
  const MAKER = { openai: 'OpenAI', claude: 'Anthropic', gemini: 'Google' };
  const logo = (m, size = 14) => { const v = vendorOf(m); if (!v) return null; const n = svg('<path fill="currentColor" fill-rule="evenodd" d="' + LOGO_D[v] + '"/>', size); n.setAttribute('class', 'mlogo v-' + v); return n; };
  const MODELS = {
    'GPT-6.3 Astra': ['Astra 6.3', 'm63'], 'GPT-6.2 Astra': ['Astra 6.2', 'm62'],
    'Claude Fable 5.2': ['Fable 5.2', 'mfa'], 'Claude Opus 5.5': ['Opus 5.5', 'mop'], 'Gemini 4 Neon': ['Gemini 4', 'mge'], 'GPT-6 Astra': ['Astra 6', 'm62'],
  };
  const QUICK = [
    ['Edit a photo', 'photo'], ['From a voice note', 'voice'], ['Read a screen', 'screen'], ['Make a game', 'game'],
    ['Robots and drones', 'robot'], ['Hacking and security', 'hack'], ['Medical scans', 'scan'], ['Make music', 'music'],
    ['Solve maths', 'proof'], ['Build 3D scenes', '3D'], ['Spreadsheets', 'spreadsheet'], ['Legal and contracts', 'contract'],
  ];

  /* ---------- state ---------- */
  const S = { q: '', tp: new Set(), md: new Set(), wf: new Set(), ac: new Set(), cl: new Set(), vid: false, sort: 'new', userSort: false, size: 'm' };
  const FACETS = [['tp', 'Topic'], ['wf', 'You give it'], ['md', 'Model'], ['ac', 'What it does'], ['cl', 'Collection']];
  let ALL = [], META = null, VIEW = [], shown = 0, DET = null, DET_P = null, byId = new Map();
  const PAGE = 48;

  /* ---------- data ---------- */
  // The single-file build embeds the data in the page; the website build fetches it.
  const inline = id => { const n = document.getElementById(id); return n ? JSON.parse(n.textContent) : null; };
  function decode(raw, meta) {
    const T = meta.tables, P = meta.prefix, hue = new Map(meta.topics.map((t, i) => [t.n, i % 12]));
    return raw.map((o, idx) => {
      const it = { ...o, idx };
      it.tp = T.tp[o.tp]; it.gr = o.gr != null ? T.gr[o.gr] : '';
      it.md = (o.md || []).map(i => T.md[i]); it.wf = (o.wf || []).map(i => T.wf[i]); it.ac = (o.ac || []).map(i => T.ac[i]); it.cl = (o.cl || []).map(i => T.cl[i]);
      for (const k of ['po', 'mp', 'cv']) if (it[k] && !/^https?:/.test(it[k])) it[k] = P[k] + it[k];
      if (!it.h) { const m = /(?:x|twitter)\.com\/([^/]+)\/status/.exec(it.po || ''); it.h = m ? m[1] : ''; }
      it.v = it.v || 0; it.l = it.l || 0; it.d = it.d || ''; it.hue = hue.get(it.tp) ?? 0;
      it.hay = [it.t, it.w, it.si, it.gr, it.au, it.h, it.tp, it.wf.join(' '), it.ac.join(' '), it.md.join(' '), it.cl.join(' '), it.nt].join(' ').toLowerCase();
      it.tl = (it.t || '').toLowerCase();
      return it;
    });
  }

  async function loadDetails() {
    if (DET) return DET;
    DET_P = DET_P || Promise.resolve(inline('d-details') || fetch('data/details.json').then(r => r.json())).then(d => (DET = d)).catch(() => (DET = {}));
    return DET_P;
  }

  /* ---------- filtering ---------- */
  const tokens = q => q.toLowerCase().split(/[\s,]+/).filter(Boolean);
  function matches(it, skip, toks) {
    if (skip !== 'tp' && S.tp.size && !S.tp.has(it.tp)) return false;
    if (skip !== 'md' && S.md.size && !it.md.some(x => S.md.has(x))) return false;
    if (skip !== 'wf' && S.wf.size && !it.wf.some(x => S.wf.has(x))) return false;
    if (skip !== 'ac' && S.ac.size && !it.ac.some(x => S.ac.has(x))) return false;
    if (skip !== 'cl' && S.cl.size && !it.cl.some(x => S.cl.has(x))) return false;
    if (S.vid && !it.mp) return false;
    for (const t of toks) if (!it.hay.includes(t)) return false;
    return true;
  }
  function relevance(it, toks) {
    let s = 0;
    for (const t of toks) { if (it.tl.includes(t)) s += 4; if (it.tl.startsWith(t) || it.tl.includes(' ' + t)) s += 2; if (it.hay.includes(t)) s += 1; }
    return s + Math.log10(it.v + 10) * 0.3;
  }
  function compute() {
    const toks = tokens(S.q);
    VIEW = ALL.filter(it => matches(it, null, toks));
    const by = { new: (a, b) => (!!b.nw - !!a.nw) || (b.d > a.d ? 1 : b.d < a.d ? -1 : a.idx - b.idx), views: (a, b) => b.v - a.v, likes: (a, b) => b.l - a.l, az: (a, b) => a.t.localeCompare(b.t) };
    if (S.sort === 'rel' && toks.length) { const sc = new Map(VIEW.map(i => [i.id, relevance(i, toks)])); VIEW.sort((a, b) => sc.get(b.id) - sc.get(a.id)); }
    else VIEW.sort(by[S.sort] || by.new);
    return toks;
  }

  /* ---------- URL state ---------- */
  function readUrl() {
    const p = new URLSearchParams(location.search);
    S.q = p.get('q') || '';
    for (const [k, key] of [['tp', 't'], ['md', 'm'], ['wf', 'i'], ['ac', 'a'], ['cl', 'c']]) S[k] = new Set(p.getAll(key));
    S.vid = p.get('v') === '1';
    if (['new', 'views', 'likes', 'az', 'rel'].includes(p.get('s'))) { S.sort = p.get('s'); S.userSort = true; }
    if (['s', 'm', 'l'].includes(p.get('z'))) S.size = p.get('z'); else S.size = store.get('cidt-size') || 'm';
    return p.get('d');
  }
  function writeUrl(extra) {
    const p = new URLSearchParams();
    if (S.q) p.set('q', S.q);
    for (const [k, key] of [['tp', 't'], ['md', 'm'], ['wf', 'i'], ['ac', 'a'], ['cl', 'c']]) for (const v of S[k]) p.append(key, v);
    if (S.vid) p.set('v', '1');
    if (S.userSort) p.set('s', S.sort);
    const d = extra !== undefined ? extra : new URLSearchParams(location.search).get('d');
    if (d) p.set('d', d);
    const qs = p.toString();
    try { history.replaceState(history.state, '', location.pathname + (qs ? '?' + qs : '') + location.hash); } catch { }
  }

  /* ---------- cards ---------- */
  function tile(it) { return el('div', { class: 'tile h' + it.hue }, el('small', { text: it.tp }), el('b', { text: it.t })); }
  function modelMeta(it) { const m = it.md[0]; return m && MODELS[m] ? el('span', null, logo(m, 13), ' ' + MODELS[m][0] + (it.md.length > 1 ? ' +' + (it.md.length - 1) : '')) : null; }
  function card(it, cls = '') {
    const thumb = el('div', { class: 'card__thumb' });
    if (it.cv) {
      const img = el('img', { src: it.cv, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
      img.addEventListener('error', () => { const p = viaProxy(it.cv); if (p && !img.dataset.px) { img.dataset.px = 1; img.src = p; img.addEventListener('error', () => img.replaceWith(tile(it)), { once: true }); } else img.replaceWith(tile(it)); }, { once: true });
      thumb.append(img);
    } else thumb.append(tile(it));
    const tags = [];
    if (it.nw) tags.push(el('span', { class: 'pill pill--new', text: 'New' }));
    if (!it.mp && xid(it.po)) tags.push(el('span', { class: 'pill', text: 'Watch on X' }));
    else if (!it.mp) tags.push(el('span', { class: 'pill', text: 'Article' }));
    if (tags.length) thumb.append(el('div', { class: 'card__tag' }, tags));
    if (it.mp) thumb.append(el('span', { class: 'card__play', 'aria-hidden': 'true' }, svg(PLAY, 16)));
    const meta = el('div', { class: 'card__meta' }, modelMeta(it),
      it.au ? el('span', { class: 'hide-s', text: it.au.length > 22 ? it.au.slice(0, 21) + '…' : it.au }) : null,
      it.v ? el('span', { class: 'hide-s', text: compact.format(it.v) + ' views' }) : null);
    return el('button', { class: 'card ' + cls, type: 'button', 'data-id': it.id, 'aria-label': it.t + (it.mp ? ', video' : '') }, thumb, el('div', { class: 'card__body' }, el('div', { class: 'card__title', text: it.t }), meta));
  }

  /* hover preview: one video at a time, only on devices that can hover */
  const canHover = matchMedia('(hover:hover) and (pointer:fine)').matches;
  let pvTimer = 0, pvEl = null, pvCard = null;
  function stopPreview() {
    clearTimeout(pvTimer);
    if (pvEl) { try { pvEl.pause(); pvEl.removeAttribute('src'); pvEl.load(); } catch { } pvEl.remove(); }
    if (pvCard) pvCard.classList.remove('is-previewing');
    pvEl = pvCard = null;
  }
  function startPreview(c) {
    const it = byId.get(c.dataset.id);
    if (!it || !it.mp || viewer.open) return;
    stopPreview();
    const v = el('video', { class: 'pv', referrerpolicy: 'no-referrer', muted: true, loop: true, playsinline: true, preload: 'auto', 'aria-hidden': 'true', tabindex: '-1' });
    v.muted = true; v.src = it.mp;
    v.addEventListener('playing', () => { v.classList.add('on'); c.classList.add('is-previewing'); }, { once: true });
    v.addEventListener('error', () => { const p = viaProxy(it.mp); if (p && pvEl === v) { v.src = p; v.play().catch(() => { }); v.addEventListener('error', stopPreview, { once: true }); } else stopPreview(); }, { once: true });
    c.querySelector('.card__thumb').append(v);
    pvEl = v; pvCard = c;
    v.play().catch(() => { });
  }
  function bindPreview(root) {
    if (!canHover) return;
    root.addEventListener('mouseover', e => { const c = e.target.closest('.card'); if (!c || c === pvCard) return; clearTimeout(pvTimer); pvTimer = setTimeout(() => startPreview(c), 260); });
    root.addEventListener('mouseout', e => { const c = e.target.closest('.card'); if (c && !c.contains(e.relatedTarget)) stopPreview(); });
    root.addEventListener('focusin', e => { const c = e.target.closest('.card'); if (c) { clearTimeout(pvTimer); pvTimer = setTimeout(() => startPreview(c), 400); } });
    root.addEventListener('focusout', stopPreview);
  }

  /* ---------- grid ---------- */
  const grid = $('#grid'), moreBox = $('#more'), emptyBox = $('#empty'), loadingBox = $('#loading');
  function renderGrid(reset) {
    if (reset) { grid.textContent = ''; shown = 0; stopPreview(); }
    const frag = document.createDocumentFragment();
    const end = Math.min(VIEW.length, shown + PAGE);
    for (let i = shown; i < end; i++) frag.append(card(VIEW[i]));
    grid.append(frag); shown = end;
    moreBox.hidden = shown >= VIEW.length;
    emptyBox.hidden = VIEW.length > 0;
  }
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting && shown < VIEW.length) renderGrid(false); }, { rootMargin: '900px 0px' });
  io.observe(moreBox);
  $('#moreBtn').addEventListener('click', () => renderGrid(false));
  grid.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) openViewer(c.dataset.id, true); });
  bindPreview(grid);

  /* ---------- rail ("most watched") ---------- */
  function renderRail() {
    const top = [...ALL].filter(i => i.cv && i.mp).sort((a, b) => b.v - a.v).slice(0, 16);
    const tr = $('#railTrack');
    top.forEach(it => tr.append(el('div', { class: 'rail__item' }, card(it))));
    $('#rail').hidden = !top.length;
    tr.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) openViewer(c.dataset.id, true, top); });
    bindPreview(tr);
    $('#railPrev').addEventListener('click', () => tr.scrollBy({ left: -tr.clientWidth * .8, behavior: 'smooth' }));
    $('#railNext').addEventListener('click', () => tr.scrollBy({ left: tr.clientWidth * .8, behavior: 'smooth' }));
  }
  const filtersActive = () => !!(S.q || S.tp.size || S.md.size || S.wf.size || S.ac.size || S.cl.size || S.vid);

  /* ---------- models section ---------- */
  function renderModels() {
    const grid = $('#modelsGrid'); grid.textContent = '';
    for (const m of META.models) {
      const items = ALL.filter(i => i.md.includes(m.n)); if (!items.length) continue;
      const withVid = items.filter(i => i.mp).length;
      const count = (key, multi) => { const c = new Map(); for (const i of items) for (const v of (multi ? i[key] : [i[key]])) if (v) c.set(v, (c.get(v) || 0) + 1); return [...c].sort((a, b) => b[1] - a[1]); };
      const acts = count('ac', true).filter(a => !a[0].includes('+')).slice(0, 4), maxA = acts.length ? acts[0][1] : 1;
      const ins = count('wf', true).slice(0, 4), tops = count('tp', false).filter(t => !t[0].startsWith('Community')).slice(0, 3);
      const best = items.filter(i => i.cv && i.mp).sort((a, b) => b.v - a.v)[0];
      const v = vendorOf(m.n);
      const bars = acts.map(([n, c]) => { const row = el('div', { class: 'bar' }, el('span', { text: n }), el('i'), el('b', { text: Math.round(c / items.length * 100) + '%' })); row.querySelector('i').style.setProperty('--w', Math.round(c / maxA * 100) + '%'); return row; });
      grid.append(el('article', { class: 'mcard' },
        el('div', { class: 'mcard__head' }, el('span', { class: 'mbadge v-' + v }, logo(m.n, 24)), el('div', null, el('h3', { text: m.n }), el('p', { text: 'by ' + (MAKER[v] || 'Unknown') }))),
        el('p', { class: 'mcard__stat' }, el('strong', { text: num.format(items.length) }), ' demos, ', el('strong', { text: num.format(withVid) }), ' with video'),
        bars.length ? el('div', null, el('h4', { text: 'Most shown doing' }), bars) : null,
        ins.length ? el('div', null, el('h4', { text: 'Works from' }), el('div', { class: 'tags' }, ins.map(([n]) => el('span', { class: 'tag', text: n })))) : null,
        tops.length ? el('div', null, el('h4', { text: 'Common topics' }), el('p', { class: 'mcard__stat', text: tops.map(t => t[0]).join(', ') })) : null,
        el('div', { class: 'mcard__actions' },
          el('button', { class: 'btn btn--primary btn--sm', type: 'button', text: 'See all ' + num.format(items.length) + ' demos', onclick: () => { clearAll(); S.md.add(m.n); update(); $('#browse').scrollIntoView({ behavior: 'smooth' }); } }),
          best ? el('button', { class: 'mcard__best', type: 'button', text: 'Most watched: ' + (best.t.length > 60 ? best.t.slice(0, 58) + '…' : best.t), onclick: () => openViewer(best.id, true, [best]) }) : null)));
    }
    $('#models').hidden = !grid.children.length;
  }

  /* ---------- filter panel ---------- */
  const fbody = $('#filtersBody'), optRefs = new Map();
  function buildFilters() {
    fbody.textContent = '';
    const mk = (k, v, label) => {
      const cb = el('input', { type: 'checkbox', 'data-k': k, 'data-v': v });
      const cnt = el('span', { class: 'opt__c' });
      const row = el('label', { class: 'opt' }, cb, el('span', { class: 'opt__n', text: label || v }), cnt);
      optRefs.set(k + '|' + v, { cb, cnt, row });
      return row;
    };
    const vidRow = el('label', { class: 'opt opt--toggle' }, el('input', { type: 'checkbox', id: 'fVid' }), el('span', { class: 'opt__n', text: 'Only demos with a video' }));
    fbody.append(el('fieldset', { class: 'fset' }, el('legend', { text: 'Show' }), vidRow));

    const topicsCur = META.topics.filter(t => !t.cm), topicsCom = META.topics.filter(t => t.cm);
    const tlist = el('div', { class: 'tlist' }, topicsCur.map(t => mk('tp', t.n)),
      topicsCom.length ? el('div', { class: 'tsub', text: 'More from the community' }) : null, topicsCom.map(t => mk('tp', t.n, t.n.replace(/^Community: /, ''))));
    fbody.append(el('fieldset', { class: 'fset' }, el('legend', { text: 'Topic' }), tlist));
    const row = $('#collRow'); row.textContent = '';
    if ((META.collections || []).length) {
      row.append(el('span', { class: 'colls__label', text: 'Collections' }));
      for (const x of META.collections) {
        const cb = el('input', { type: 'checkbox', 'data-k': 'cl', 'data-v': x.n }), cnt = el('em', { class: 'opt__c' });
        const lab = el('label', { class: 'cchip' }, cb, el('span', { text: x.n }), cnt);
        optRefs.set('cl|' + x.n, { cb, cnt, row: lab }); row.append(lab);
      }
    } else row.hidden = true;
    fbody.append(el('fieldset', { class: 'fset' }, el('legend', { text: 'You give it' }), META.inputs.map(x => mk('wf', x.n))));
    fbody.append(el('fieldset', { class: 'fset' }, el('legend', { text: 'Model' }), META.models.map(x => { const r = mk('md', x.n); const lg = logo(x.n, 15); if (lg) r.querySelector('.opt__n').prepend(lg); return r; })));
    fbody.append(el('fieldset', { class: 'fset' }, el('legend', { text: 'What it does' }), META.actions.filter(a => a.c > 5 && !a.n.includes('+')).map(x => mk('ac', x.n))));
  }
  function syncFilters(toks) {
    $('#fVid').checked = S.vid;
    for (const [k] of FACETS) {
      const counts = new Map();
      for (const it of ALL) if (matches(it, k, toks)) for (const v of (k === 'tp' ? [it.tp] : it[k])) counts.set(v, (counts.get(v) || 0) + 1);
      for (const [key, r] of optRefs) {
        if (!key.startsWith(k + '|')) continue;
        const v = key.slice(k.length + 1), c = counts.get(v) || 0, on = S[k].has(v);
        r.cb.checked = on; r.cnt.textContent = num.format(c); r.row.classList.toggle('is-zero', c === 0 && !on);
      }
    }
  }
  const onFilter = e => {
    const t = e.target;
    if (t.id === 'fVid') S.vid = t.checked;
    else if (t.dataset.k) { const set = S[t.dataset.k]; t.checked ? set.add(t.dataset.v) : set.delete(t.dataset.v); }
    update();
  };
  fbody.addEventListener('change', onFilter); $('#collRow').addEventListener('change', onFilter);
  function clearAll() { S.q = ''; S.tp.clear(); S.md.clear(); S.wf.clear(); S.ac.clear(); S.cl.clear(); S.vid = false; $('#q').value = ''; if (S.sort === 'rel') S.sort = 'new'; update(); }
  $('#clearAll').addEventListener('click', clearAll);
  $('#emptyClear').addEventListener('click', clearAll);

  function renderChips() {
    const box = $('#chips'); box.textContent = '';
    const add = (label, fn) => box.append(el('button', { class: 'chip', type: 'button', 'aria-label': 'Remove filter ' + label, onclick: fn }, label, el('i', { text: '✕' })));
    if (S.q) add('“' + S.q + '”', () => { S.q = ''; $('#q').value = ''; update(); });
    for (const [k] of FACETS) for (const v of S[k]) add(v, () => { S[k].delete(v); update(); });
    if (S.vid) add('With video', () => { S.vid = false; update(); });
    const n = S.tp.size + S.md.size + S.wf.size + S.ac.size + S.cl.size + (S.vid ? 1 : 0);
    const pill = $('#filterPill'); pill.hidden = !n; pill.textContent = n;
  }

  /* ---------- update loop ---------- */
  function update({ keepScroll = false } = {}) {
    if (S.q && !S.userSort && S.sort !== 'rel') S.sort = 'rel';
    if (!S.q && S.sort === 'rel') S.sort = 'new';
    const toks = compute();
    renderGrid(true);
    syncFilters(toks); renderChips();
    $('#sort').value = S.sort;
    $('#rail').hidden = filtersActive() || !$('#railTrack').children.length;
    $('#models').hidden = filtersActive() || !$('#modelsGrid').children.length;
    const h = $('#resH'); h.textContent = '';
    h.append(num.format(VIEW.length) + (VIEW.length === 1 ? ' demo' : ' demos'));
    if (S.q) h.append(el('small', { text: '  for “' + S.q + '”' }));
    $('#applyCount').textContent = num.format(VIEW.length);
    $$('[data-size]', $('.seg')).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.size === S.size)));
    grid.dataset.size = S.size;
    writeUrl();
  }

  /* ---------- viewer ---------- */
  const viewer = $('#viewer'), vStage = $('#vStage');
  let cur = null, curList = [], pushed = false, closingFromPop = false;

  function openViewer(id, push, list) {
    const it = byId.get(id); if (!it) return;
    stopPreview();
    curList = list || (VIEW.includes(it) ? VIEW : [it, ...VIEW]);
    showItem(it);
    if (!viewer.open) { viewer.showModal(); document.body.classList.add('is-locked'); }
    if (push && !new URLSearchParams(location.search).get('d')) { try { history.pushState({ v: 1 }, '', location.href); pushed = true; } catch { } }
    writeUrl(it.id);
    viewer.querySelector('.viewer__info').scrollTop = 0;
  }

  function mediaFallback(it) {
    vStage.textContent = '';
    const box = el('div', { class: 'nofile' }, tile(it),
      el('p', { text: it.mp ? 'The video could not be loaded here. It may have been removed or blocked by X.' : 'This one lives on the creator\'s post. Open it there to watch.' }),
      safe(it.po) ? el('a', { class: 'btn btn--primary', href: it.po, target: '_blank', rel: 'noopener noreferrer', text: /x\.com|twitter\.com/.test(it.po) ? 'Open the post on X' : 'Open the source page' }) : null);
    vStage.append(box);
  }

  function showItem(it) {
    cur = it;
    const i = curList.indexOf(it);
    $('#vPrev').disabled = i <= 0; $('#vNext').disabled = i < 0 || i >= curList.length - 1;
    // media
    vStage.textContent = '';
    if (it.mp) {
      const spin = el('div', { class: 'spinner' });
      const v = el('video', { referrerpolicy: 'no-referrer', controls: true, autoplay: true, muted: true, loop: true, playsinline: true, preload: 'auto', poster: it.cv || null, 'aria-label': it.t });
      v.muted = true; v.src = it.mp;
      v.addEventListener('playing', () => spin.remove()); v.addEventListener('canplay', () => spin.remove());
      v.addEventListener('error', () => { const p = viaProxy(it.mp); if (p && cur === it) { v.src = p; v.play().catch(() => { }); v.addEventListener('error', () => mediaFallback(it), { once: true }); } else mediaFallback(it); }, { once: true });
      vStage.append(v, spin);
      v.play().catch(() => { });
    } else if (xid(it.po)) {
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      const fr = el('iframe', { class: 'embed', src: 'https://platform.twitter.com/embed/Tweet.html?dnt=true&theme=' + (dark ? 'dark' : 'light') + '&id=' + xid(it.po), title: 'The post on X', loading: 'lazy', referrerpolicy: 'strict-origin-when-cross-origin', allow: 'autoplay; fullscreen', allowfullscreen: true });
      vStage.append(fr);
    } else if (it.cv) {
      const img = el('img', { src: it.cv, alt: it.t, referrerpolicy: 'no-referrer' });
      img.addEventListener('error', () => mediaFallback(it), { once: true });
      vStage.append(img);
    } else mediaFallback(it);

    // text
    $('#vCrumb').textContent = it.tp + (it.gr ? '  ›  ' + it.gr : '');
    $('#vTitle').textContent = it.t;
    const tags = $('#vTags'); tags.textContent = '';
    for (const m of it.md) tags.append(el('span', { class: 'tag' }, logo(m, 14), m));
    const facts = $('#vFacts'); facts.textContent = '';
    const fact = (k, v) => v && facts.append(el('div', null, el('dt', { text: k }), el('dd', { text: v })));
    fact('You give it', it.si); fact('Works from', it.wf.join(' + ')); fact('What it does', it.ac.join(' + '));
    fact('Collection', it.cl.join(', ')); fact('Evidence', it.ev); fact('Posted', fmtDate(it.d)); fact('Views', it.v ? num.format(it.v) + (it.l ? '  ·  ' + num.format(it.l) + ' likes' : '') : '');
    facts.hidden = !facts.children.length;
    $('#vWhat').textContent = it.w || '';
    const extra = $('#vExtra'); extra.textContent = '';
    if (it.nt) extra.append(el('p', { class: 'viewer__what', text: 'Note: ' + it.nt }));
    loadDetails().then(det => {
      if (cur !== it) return;
      const d = det[it.id]; if (!d) return;
      if (d.dw) $('#vWhat').textContent = d.dw;
      if (d.pr) {
        const pre = el('div', { class: 'prompt', tabindex: '0', text: d.pr });
        extra.append(el('section', { class: 'sect' }, el('h3', { text: 'The prompt used' }), pre, el('button', { class: 'btn btn--ghost btn--sm', type: 'button', text: 'Copy prompt', onclick: () => copy(d.pr, 'Prompt copied') })));
      }
      if (d.sy && d.sy.length) extra.append(el('section', { class: 'sect' }, el('h3', { text: 'What the creator says' }), el('ul', null, d.sy.map(s => el('li', { text: s })))));
      if (d.tl && d.tl.length) extra.append(el('section', { class: 'sect' }, el('h3', { text: 'Tools used' }), el('div', { class: 'tags' }, d.tl.map(t => el('span', { class: 'tag', text: t })))));
      const lks = (d.lk || []).filter(l => safe(l.url || l.href || l));
      if (lks.length) extra.append(el('section', { class: 'sect' }, el('h3', { text: 'Links from the post' }), el('ul', null, lks.map(l => { const u = l.url || l.href || l; return el('li', null, el('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: l.title || l.label || u.replace(/^https:\/\//, '').slice(0, 60) })); }))));
    });
    // actions
    const act = $('#vActions'); act.textContent = '';
    if (safe(it.po)) act.append(el('a', { class: 'btn btn--primary', href: it.po, target: '_blank', rel: 'noopener noreferrer', text: /x\.com|twitter\.com/.test(it.po) ? 'Open on X' : 'Open source page' }));
    if (it.mp) act.append(el('button', { class: 'btn btn--ghost', type: 'button', text: 'Download video', onclick: ev => download(it, ev.currentTarget) }),
      el('button', { class: 'btn btn--ghost', type: 'button', text: 'Copy video link', onclick: () => copy(it.mp, 'Video link copied') }));
    act.append(el('button', { class: 'btn btn--ghost', type: 'button', text: 'Share', onclick: () => share(it) }));
    const by = $('#vBy'); by.textContent = '';
    if (it.au || it.h) {
      const handle = it.h && /^[A-Za-z0-9_]+$/.test(it.h) ? it.h : '';
      by.append('Made by ', el('strong', { text: it.au || '@' + handle }));
      if (handle && it.au && !it.au.includes(handle)) by.append(' (', el('a', { href: 'https://x.com/' + handle, target: '_blank', rel: 'noopener noreferrer', text: '@' + handle }), ')');
      by.append('. Shown here with a link back to the original.');
    }
    // more like this
    const more = $('#vMore'); more.textContent = '';
    const sim = ALL.filter(x => x !== it && x.tp === it.tp && x.cv).sort((a, b) => b.v - a.v).slice(0, 6);
    if (sim.length) {
      more.append(el('h3', { text: 'More in ' + it.tp }), el('div', { class: 'mini' }, sim.map(s => {
        const img = el('img', { src: s.cv, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' });
        img.addEventListener('error', () => { const p = viaProxy(s.cv); if (p && !img.dataset.px) { img.dataset.px = 1; img.src = p; img.addEventListener('error', () => img.replaceWith(tile(s)), { once: true }); } else img.replaceWith(tile(s)); }, { once: true });
        const th = el('div', { class: 'card__thumb' }, img);
        return el('button', { type: 'button', onclick: () => showItem2(s) }, th, el('span', { text: s.t }));
      })));
    }
    document.title = it.t + ' | ' + (document.body.dataset.brand || 'Can It Do That?');
  }
  function showItem2(it) { curList = [it, ...VIEW.filter(x => x !== it)]; showItem(it); writeUrl(it.id); viewer.querySelector('.viewer__info').scrollTop = 0; viewer.querySelector('.viewer__in').scrollTop = 0; }

  function step(d) { const i = curList.indexOf(cur), n = curList[i + d]; if (n) { showItem(n); writeUrl(n.id); } }
  $('#vPrev').addEventListener('click', () => step(-1));
  $('#vNext').addEventListener('click', () => step(1));
  $('#vClose').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('keydown', e => {
    if (e.target.matches('input,textarea,video,.prompt')) return;
    if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
  });
  viewer.addEventListener('close', () => {
    document.body.classList.remove('is-locked');
    vStage.textContent = '';
    cur = null; document.title = defaultTitle;
    if (closingFromPop) { closingFromPop = false; return; }
    if (pushed) { pushed = false; history.back(); } else writeUrl(null);
  });
  addEventListener('popstate', () => {
    const d = new URLSearchParams(location.search).get('d');
    if (d && byId.has(d)) { if (!viewer.open) openViewer(d, false); }
    else if (viewer.open) { closingFromPop = true; pushed = false; viewer.close(); }
  });

  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); toast(msg || 'Copied'); }
    catch { const t = el('textarea', { text }); document.body.append(t); t.select(); try { document.execCommand('copy'); toast(msg || 'Copied'); } catch { toast('Copy failed'); } t.remove(); }
  }
  async function share(it) {
    const url = location.origin + location.pathname + '?d=' + it.id;
    if (navigator.share) { try { await navigator.share({ title: it.t, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    copy(url, 'Link to this demo copied');
  }
  async function download(it, btn) {
    const old = btn.textContent; btn.disabled = true; btn.textContent = 'Preparing…';
    try {
      let r;
      try { r = await fetch(it.mp, { mode: 'cors', referrerPolicy: 'no-referrer', credentials: 'omit' }); if (!r.ok) throw new Error(r.status); }
      catch (e) { const p = viaProxy(it.mp); if (!p) throw e; r = await fetch(p); if (!r.ok) throw new Error(r.status); }
      const url = URL.createObjectURL(await r.blob());
      const a = el('a', { href: url, download: slug(it.t) + '.mp4' }); document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 8000); toast('Download started');
    } catch {
      window.open(it.mp, '_blank', 'noopener,noreferrer');
      toast('Opened the video in a new tab. Long-press or right-click to save it.');
    } finally { btn.disabled = false; btn.textContent = old; }
  }
  let toastT = 0;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 2800); }

  /* ---------- chrome: header, theme, sizes, mobile filters, shortcuts ---------- */
  const defaultTitle = document.title;
  function bindChrome() {
    const top = $('#top'), totop = $('#toTop');
    addEventListener('scroll', () => { top.classList.toggle('is-stuck', scrollY > 8); totop.hidden = scrollY < 1100; }, { passive: true });
    totop.addEventListener('click', () => scrollTo({ top: 0 }));
    $('#themeBtn').addEventListener('click', () => {
      const root = document.documentElement, cur = root.getAttribute('data-theme');
      const dark = cur === 'dark' || (cur === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches);
      const next = dark ? 'light' : 'dark'; root.setAttribute('data-theme', next); store.set('cidt-theme', next);
    });
    $$('.js-linkedin').forEach(a => { if (a.getAttribute('href')) a.hidden = false; });
    $$('.js-email').forEach(a => { if (a.getAttribute('href') && a.getAttribute('href') !== 'mailto:') a.hidden = false; });
    $('.seg').addEventListener('click', e => { const b = e.target.closest('[data-size]'); if (!b) return; S.size = b.dataset.size; store.set('cidt-size', S.size); grid.dataset.size = S.size; $$('[data-size]', $('.seg')).forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    $('#sort').addEventListener('change', e => { S.sort = e.target.value; S.userSort = true; update(); });
    const sheet = $('#filters'), scrim = $('#scrim');
    const setSheet = open => { sheet.classList.toggle('is-open', open); scrim.hidden = !open; document.body.classList.toggle('is-locked', open); };
    $('#filtersOpen').addEventListener('click', () => setSheet(true));
    for (const id of ['#filtersClose', '#filtersApply']) $(id).addEventListener('click', () => setSheet(false));
    scrim.addEventListener('click', () => setSheet(false));
    const q = $('#q');
    q.addEventListener('input', debounce(() => { S.q = q.value.trim(); update(); }, 140));
    $('#searchForm').addEventListener('submit', e => { e.preventDefault(); S.q = q.value.trim(); update(); $('#browse').scrollIntoView(); });
    q.addEventListener('keydown', e => { if (e.key === 'Escape' && q.value) { q.value = ''; S.q = ''; update(); } });
    addEventListener('keydown', e => {
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.target.matches('input,textarea,select') && !viewer.open) { e.preventDefault(); q.focus(); q.select(); }
    });
    const quick = $('#quick');
    QUICK.forEach(([label, term]) => quick.append(el('button', { type: 'button', text: label, onclick: () => { q.value = term; S.q = term; S.userSort = false; update(); $('#browse').scrollIntoView({ behavior: 'smooth' }); } })));
  }

  /* ---------- boot ---------- */
  async function boot() {
    document.body.dataset.brand = $('.brand__word').textContent.replace(/\s+/g, ' ').trim();
    bindChrome();
    try {
      const [raw, meta] = await Promise.all([inline('d-demos') || fetch('data/demos.json').then(r => r.json()), inline('d-meta') || fetch('data/meta.json').then(r => r.json())]);
      META = meta; ALL = decode(raw, meta); byId = new Map(ALL.map(i => [i.id, i]));
    } catch (err) {
      loadingBox.textContent = ''; loadingBox.append('Could not load the demos. ', el('button', { class: 'link', type: 'button', text: 'Try again', onclick: () => location.reload() }));
      return;
    }
    $$('.js-total').forEach(n => (n.textContent = num.format(ALL.length)));
    $('#statTopics').textContent = META.topics.length; $('#statModels').textContent = META.models.length;
    const deep = readUrl();
    $('#q').value = S.q;
    buildFilters(); renderRail(); renderModels();
    loadingBox.hidden = true;
    update();
    if (deep && byId.has(deep)) openViewer(deep, false);
    if (!deep) writeUrl(null);
    (window.requestIdleCallback || setTimeout)(() => loadDetails());
  }
  boot();
})();

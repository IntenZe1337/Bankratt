'use strict';
(() => {
  const select = selector => document.querySelector(selector);
  const theme = select('.theme');
  const root = document.documentElement;
  const preference = matchMedia('(prefers-color-scheme: dark)');
  const themeKey = 'fmr:v1:theme';
  let saved;
  try { saved = localStorage.getItem(themeKey); } catch {}
  function setTheme(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    theme.title = dark ? 'Använd ljust läge' : 'Använd mörkt läge';
    theme.setAttribute('aria-label', theme.title);
  }
  setTheme(['light', 'dark'].includes(saved) ? saved === 'dark' : preference.matches);
  theme.hidden = false;
  theme.onclick = () => {
    setTheme(root.dataset.theme !== 'dark');
    saved = root.dataset.theme;
    try { localStorage.setItem(themeKey, saved); } catch {}
  };
  preference.addEventListener?.('change', e => { if (!saved) setTheme(e.matches); });

  const moduleUrl = key => select('[data-module="' + key + '"]').href.split('#')[0];
  const irk = moduleUrl('irk'), oup = moduleUrl('oup'), law = moduleUrl('law');
  const short = [
    ['IRK', 'Interna riskklassificeringsmetoden för kreditrisk', irk + '#start'],
    ['ÖUP', 'Översyns- och utvärderingsprocessen', oup],
    ['Tillsynslagen', 'Lag (2014:968)', law],
  ];
  const areas = Array.from(document.querySelectorAll('.area'), area => [
    area.querySelector('h2').textContent, 'Rättsområde', '#' + area.id
  ]);
  const sources = Array.from(document.querySelectorAll('a.source'), a => [
    a.querySelector('strong').textContent, a.querySelector('span').textContent, a.href, a.dataset.keywords
  ]);
  const statutes = Array.from(document.querySelectorAll('.collection a'), a => [
    a.textContent, 'Lagtext', a.href
  ]).filter(([, , href]) => !href.startsWith(law));
  // Kontrollerade id:n för paragrafuppslag. Lydelsen bestäms av lagmodulen.
  const ids = new Set('K1P1 K1P2 K1P3 K1P3a K1P3b K1P4 K1P4a K1P5 K1P6 K1P14 K1aP1 K1aP2 K1aP3 K1aP4 K1aP5 K1aP6 K1aP7 K1aP8 K1aP9 K1aP10 K1aP11 K1aP12 K1aP13 K1aP14 K1aP15 K1aP16 K1aP17 K1aP18 K1aP19 K1aP20 K1aP21 K1aP22 K1aP23 K1aP24 K1aP25 K1aP26 K1aP27 K1aP28 K1aP29 K1aP30 K1aP31 K1aP32 K1aP33 K1aP34 K1aP35 K1aP36 K1aP37 K1aP38 K1aP39 K1aP40 K1aP41 K1aP42 K1aP43 K1aP44 K1aP45 K1aP46 K1aP47 K1aP48 K1aP49 K1aP50 K1aP51 K1aP52 K1aP53 K1aP54 K1aP55 K2P1 K2P1a K2P1b K2P1c K2P1d K2P1e K2P1f K2P2 K2P3 K2aP1 K2aP2 K2aP3 K2aP4 K2aP5 K2aP6 K3P1 K3P2 K3P3 K3P4 K3P5 K3P6 K3P7 K3P8 K3P9 K3P10 K3P11 K3aP1 K3aP2 K4P1 K4P2 K4P3 K4P4 K4P5 K4P6 K4P7 K4P8 K4P9 K4P10 K4P11 K4aP1 K4aP2 K4aP3 K4aP4 K5P1 K5P2 K5P3 K5P4 K5P5 K5P6 K5aP1 K5aP2 K5aP3 K5aP4 K5aP5 K6P1 K6P2 K6P3 K6P4 K6P5 K6P6 K6P7 K6P8 K6P9 K6P10 K6P10a K6P11 K6P12 K7P1 K7P2 K7P3 K7P4 K7P5 K7P6 K7aP1 K7aP2 K7aP3 K8P1 K8P2 K8P2a K8P2b K8P2c K8P2d K8P3 K8P4 K8P5 K8P6 K8P7 K8P8 K8P9 K9P1 K10P1 K10P1a K10P2 K10P3 K10P4 K11P1'.split(' '));
  // Den statiska lagtexten behåller positionen vid kapitel- och paragrafuppslag.
  const sourceUrl = fragment => sources.find(([, , href]) => href.endsWith(fragment))[2].split('#')[0];
  const direct = { lbf: sourceUrl('#K15'), fl: sourceUrl('#P25') };
  const links = [
    ['15 kap. 1 § LBF', 'Ingripanden mot kreditinstitut', direct.lbf + '#K15P1'],
    ...short, ...areas, ...sources, ...statutes,
    ['Lärobok om ÖUP', 'Så fungerar ÖUP', oup + '#larobok-oup-1-start', 'översyn kapital'],
    ['Lärobok om IRK', 'Så fungerar en kreditriskmodell', irk + '#larobok-irk-1-start', 'riskklassificering'],
    ['5 kap. 2 § tillsynslagen', 'Lagtext och förarbeten', law + '#K5P2~comment', 'väsentliga brister interna metoder'],
    ['5 kap. 3 § tillsynslagen', 'Lagtext och förarbeten', law + '#K5P3~comment', 'åtgärdsplan'],
    ['2 kap. 1 § tillsynslagen', 'Lagtext och förarbeten', law + '#K2P1~comment', 'särskilt kapitalbaskrav'],
    ['Förarbetsförteckning', 'Tillsynslagen', law + '#forarbetsforteckning', 'propositioner förarbeten'],
    ['ÖUP punkt 22 b', 'Rekommendationer · Svenska', oup + '#sv-p22-b', 'åtgärder förväntningar EBA'],
    ['ÖUP punkt 21 b', 'Recommendations · Engelska', oup + '#en-p21-b', 'EBA engelska recommendations'],
    ['ÖUP punkt 10', 'Tillämpningsdatum', oup + '#sv-p10', 'EBA'],
    ['ÖUP punkt 73 · Avdelning 4', 'Affärsmodellsanalys · Svenska', oup + '#sv-p73'],
    ['ÖUP punkt 73 · Avdelning 5', 'Intern styrning och kontroll · Svenska', oup + '#sv-p73-2'],
    ['Artikel 178 i CRR', 'Fallissemang', irk + '#crr-178', 'definition default'],
    ['Artikel 143 i CRR', 'Tillstånd att använda IRK-metoden', irk + '#crr-143'],
    ['Artikel 3 i 529/2014', 'Klassificering av ändringar', irk + '#d529-3', 'RTS'],
    ['Rättsfrågor om IRK', 'Analys', irk + '#rattsfragor', 'temakartor'],
    ['Brister efter ett godkännande', 'IRK · Analys', irk + '#tema-brister', 'modellbrister'],
    ['Kapitalpåslag och modellbrister', 'IRK · Analys', irk + '#tema-kapital', 'kapitaltillägg'],
    ['Kapitalets uppgift', 'Lärobok om ÖUP', oup + '#larobok-oup-1-forluster', 'förluster'],
    ['Vad betyder PD?', 'Lärobok om IRK', irk + '#larobok-irk-1-pd', 'sannolikhet för fallissemang']
  ];
  const byEnd = suffix => links.filter(x => x[2].endsWith(suffix));
  const normalize = s => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
  function find(value) {
    const literal = value.trim().toLowerCase();
    const q = normalize(value);
    if (!literal) return ['#K5P2~comment', '#sv-p22-b', '#crr-178', '#K2P3~comment'].flatMap(byEnd);
    if (!q) return [];
    // Lagens namn styr uppslaget när flera rättsakter har samma paragrafnummer.
    const cite = literal.replace(/lagen om bank- och finansieringsrörelse/g,'lbf')
      .replace(/förvaltningsprocesslagen/g,'fpl').replace(/förvaltningslagen/g,'fl');
    const code = cite.match(/\b(lbf|fl|fpl)\b/);
    if (code) {
      const term = cite.replace(code[0], '').trim();
      const statute = statutes.find(([title]) => title.toLowerCase().includes('(' + code[0] + ')'));
      if (!term) return statute ? [statute] : [];
      let part;
      const chapter = term.match(/^(\d+)\s*(?:kap\.?\s*|:\s*)?(\d+)?\s*§?$/);
      if (code[0] === 'lbf' && chapter) part = 'K' + chapter[1] + (chapter[2] ? 'P' + chapter[2] : '');
      const para = term.match(/^(\d+)\s*§?$/);
      if (code[0] === 'fl' && para) part = 'P' + para[1];
      if (part) return links.filter(([, , href]) => href === direct[code[0]] + '#' + part);
      if (/\d/.test(term)) return [];
    }
    const m = literal.replace(/tillsynslagen/g,'').trim().match(/^(\d+\s*[ab]?)\s*(?:kap\.?|:|\.)\s*(\d+\s*[a-z]?)\s*§?$/);
    if (m) {
      const id = ('K' + m[1] + 'P' + m[2]).replace(/\s/g,'');
      if (!ids.has(id)) return [];
      const known = byEnd('#' + id + '~comment');
      return known.length ? known : [[m[1].trim() + ' kap. ' + m[2].trim() + ' §', 'Tillsynslagen', law + '#' + id]];
    }
    const article = q.match(/^(?:crr )?(?:art |artikel )?(143|178)(?: i crr)?$/);
    if (article) return byEnd('#crr-' + article[1]);
    if (/^(?:rts )?529 2014 (?:artikel |art )?3$/.test(q)) return byEnd('#d529-3');
    if (/^(oup |sv |punkt |p )*73$/.test(q)) return links.filter(x => x[2].includes('#sv-p73'));
    if (/^(oup |sv |punkt |p )*22 ?b$/.test(q)) return byEnd('#sv-p22-b');
    if (/^(oup |en |paragraph |punkt |p )*21 ?b$/.test(q)) return byEnd('#en-p21-b');
    if (/^(oup |sv |punkt |p )*10$/.test(q)) return byEnd('#sv-p10');
    if (/^\d+$/.test(q)) return [];
    const exact = links.filter(x => normalize(x[0]) === q);
    if (exact.length) return exact;
    return links.filter(([name, sub, , extra='']) => {
      const haystack = normalize([name,sub,extra].join(' '));
      return q.split(' ').every(word => haystack.includes(word));
    });
  }

  const field = select('#q'), results = select('#results'), hits = select('#hits');
  const close = () => { results.hidden = true; };
  function render() {
    const found = find(field.value);
    hits.replaceChildren();
    select('#count').textContent = found.length ? found.length + (found.length === 1 ? ' träff' : ' träffar') : 'Ingen träff bland genvägarna';
    for (const [title, sub, href] of found) {
      const a = document.createElement('a');
      a.href = href;
      const name = document.createElement('strong');
      const detail = document.createElement('small');
      name.textContent = title;
      detail.textContent = sub;
      a.append(name,detail);
      hits.append(a);
    }
    results.hidden = false;
    results.scrollTop = 0;
    return found;
  }
  select('.search').hidden = false;
  field.oninput = () => field.value.trim() ? render() : close();
  select('form').onsubmit = e => {
    e.preventDefault();
    const found = render();
    if (found.length === 1) { close(); location.assign(found[0][2]); }
    else if (found.length) hits.firstElementChild.focus();
  };
  select('.close').onclick = () => { close(); field.focus(); };
  document.addEventListener('keydown', e => {
    if (e.key === '/' && e.target !== field && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault(); field.focus(); field.select(); render(); return;
    }
    if (!e.target.closest('.lookup')) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); field.focus(); }
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    if (results.hidden) render();
    const items = Array.from(hits.children);
    const pos = items.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1);
    (items[pos] || field).focus();
  });
  for (const event of ['pointerdown','focusin']) {
    document.addEventListener(event, e => { if (!e.target.closest('.search')) close(); });
  }
  hits.addEventListener('click', close);
  window.addEventListener('pageshow', close);
})();

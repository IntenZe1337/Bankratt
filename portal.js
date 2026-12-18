'use strict';
(() => {
  const select = selector => document.querySelector(selector);
  const root = document.documentElement;
  const moduleUrl = key => select('[data-module="' + key + '"]').href.split('#')[0];
  const irk = moduleUrl('irk'), oup = moduleUrl('oup'), law = moduleUrl('law');
  const views = Array.from(document.querySelectorAll('.view'));
  const menu = Array.from(document.querySelectorAll('header nav a'));
  const heading = select('h1');
  const field = select('#q'), results = select('#results'), hits = select('#hits');
  const close = () => { results.hidden = true; };

  // Alla förklaringar står i dokumentet och kan läsas även utan skript.
  for (const group of document.querySelectorAll('[data-switch]')) {
    const choices = group.querySelector('.choices');
    const buttons = Array.from(choices.querySelectorAll('button'));
    function activate(current) {
      for (const button of buttons) {
        const panel = document.getElementById(button.getAttribute('aria-controls'));
        panel.hidden = button !== current;
        button.setAttribute('aria-pressed', String(!panel.hidden));
      }
      const value = current.getAttribute('aria-controls');
      if (group.classList.contains('example')) group.dataset.level = value;
    }
    for (const button of buttons) {
      button.addEventListener('click', () => activate(button));
      button.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
        event.preventDefault();
        const step = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1;
        const next = buttons[(buttons.indexOf(button) + step + buttons.length) % buttons.length];
        next.focus();
        activate(next);
      });
    }
    activate(choices.querySelector('[aria-pressed="true"]'));
    choices.hidden = false;
  }

  // Vanliga fragmentlänkar fungerar även när skript saknas.
  function showView(follow = false) {
    const target = document.getElementById(location.hash.slice(1));
    if (target === select('main') && follow) return;
    const view = target?.closest('.view') || select('#rattskallor');
    const inGuide = view.classList.contains('guide');
    select('.crumb').hidden = !inGuide;
    select('.eyebrow').hidden = inGuide;
    for (const section of views) section.hidden = section !== view;
    for (const link of menu) {
      if (link.hash === '#' + (inGuide ? 'amnesomraden' : view.id)) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    const label = view.getAttribute('aria-label');
    heading.textContent = label;
    select('.eyebrow').textContent = view.id === 'larobocker' ? 'Fördjupning' : 'Svensk rätt och EU-rätt';
    document.title = label + ' · Bankrätt';
    close();
    if (target && target !== view && view.contains(target)) {
      if (target.matches('details')) target.open = true;
      const panel = target.closest('.answers > div');
      if (panel) select('[aria-controls="' + panel.id + '"]')?.click();
      target.scrollIntoView({block: 'start'});
      const focus = target.hasAttribute('tabindex') ? target : target.querySelector('summary, a');
      if (follow) focus?.focus({preventScroll: true});
    } else if (follow || target === view) {
      window.scrollTo(0, 0);
      if (follow) heading.focus({preventScroll: true});
    }
  }
  window.addEventListener('hashchange', () => showView(true));
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.classList.contains('skip')) return;
    if (link.hash === location.hash && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      showView(true);
    }
  });
  root.classList.add('enhanced');
  showView();

  // WebKit kan återställa rullningsläget efter att en direktlänk har öppnat ett avsnitt.
  const initialHash = location.hash;
  const initialSection = document.getElementById(initialHash.slice(1));
  if (initialSection?.matches('.guide [id]') && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
    window.addEventListener('pageshow', () => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (location.hash !== initialHash || !initialSection.getClientRects().length) return;
        const top = initialSection.getBoundingClientRect().top;
        if (top < 0 || top >= window.innerHeight) initialSection.scrollIntoView({block: 'start'});
      }));
    }, {once: true});
  }

  // Ett och samma köp bedöms i förhållande till två olika företag.
  const deal = select('.deal');
  const axes = Array.from(deal.querySelectorAll('.deal-axis'));
  function updateDeal() {
    const [share, stake] = axes.map(axis => axis.querySelector('[aria-pressed="true"]').dataset.value);
    const key = share + '-' + stake;
    axes[0].querySelector('.measurement').textContent = share + ' % av Bank B · gräns 10 %';
    axes[1].querySelector('.measurement').textContent = stake + ' / 1 000 = ' + Number(stake) / 10 + ' % · gräns 15 %';
    for (const result of deal.querySelectorAll('[data-outcome]')) result.hidden = result.dataset.outcome !== key;
  }
  for (const axis of axes) {
    const options = Array.from(axis.querySelectorAll('button'));
    for (const option of options) {
      option.addEventListener('click', () => {
        for (const button of options) button.setAttribute('aria-pressed', String(button === option));
        updateDeal();
      });
      option.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
        event.preventDefault();
        const other = options.find(button => button !== option);
        other.focus();
        other.click();
      });
    }
  }
  updateDeal();
  deal.querySelector('.deal-inputs').hidden = false;

  // Bevara öppna förklaringar och val i just den här historikposten vid modulbesök.
  for (const guide of document.querySelectorAll('.guide')) {
    const guideLinks = Array.from(guide.querySelectorAll('a[href^="https://"],a[href^="lagar.html"]'));
    guide.addEventListener('click', event => {
      const link = event.target.closest('a');
      const index = guideLinks.indexOf(link);
      if (index < 0 || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const bankrattGuide = {
        guideId: guide.id,
        index,
        open: Array.from(guide.querySelectorAll('details[open]'), item => item.id),
        panels: Array.from(guide.querySelectorAll('.choices [aria-pressed="true"]'), button => button.getAttribute('aria-controls') || button.id)
      };
      try { history.replaceState({...history.state, bankrattGuide}, ''); } catch {}
    });
    const back = history.state?.bankrattGuide;
    if (!back || guide.hidden || (back.guideId && back.guideId !== guide.id)) continue;
    if (performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') continue;
    for (const item of guide.querySelectorAll('details')) item.open = back.open.includes(item.id);
    for (const button of guide.querySelectorAll('.choices button')) {
      if (back.panels.includes(button.getAttribute('aria-controls') || button.id)) button.click();
    }
    window.addEventListener('pageshow', () => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        guideLinks[back.index]?.scrollIntoView({block: 'nearest'});
      }));
    }, {once: true});
  }


  // Lagar med redaktionella genvägar finns direkt i HTML. Lägg övriga registerposter
  // på samma hylla så att en ny lag automatiskt går att hitta efter import.
  for (const meta of Object.values(window.bankrattLagar || {})) {
    const href = 'lagar.html#' + meta.slug;
    for (const [shelf, path, title, sub] of [
      ['svenska-forfattningar', href, meta.abbr, meta.sfs],
      ['forarbeten', href + '/forarbeten', 'Förarbetsförteckning', meta.abbr]
    ]) {
      const area = document.getElementById(shelf);
      if (area.querySelector('a[href="' + path + '"]')) continue;
      const link = document.createElement('a');
      link.href = path;
      link.className = 'source';
      link.dataset.keywords = meta.name;
      const name = document.createElement('strong');
      const code = document.createElement('span');
      name.textContent = title;
      code.textContent = sub;
      link.append(name, code);
      if (shelf === 'forarbeten') area.querySelector('.entries').append(link);
      else {
        const entries = document.createElement('div');
        entries.className = 'entries';
        entries.append(link);
        const description = document.createElement('p');
        description.className = 'longname';
        description.textContent = meta.name;
        area.append(entries, description);
      }
    }
  }

  // Sök bara i publicerat innehåll. Områden under uppbyggnad saknar länkar.
  const navigation = [...views, ...document.querySelectorAll('.shelf')].map(section => [
    section.getAttribute('aria-label') || section.querySelector('h2').textContent,
    'Bankrätt', '#' + section.id
  ]);
  const sources = Array.from(document.querySelectorAll('.source'), a => [
    a.querySelector('strong').textContent, a.querySelector('span').textContent, a.href, a.dataset.keywords
  ]);
  const books = Array.from(document.querySelectorAll('.book'), book => {
    const title = book.querySelector('h2 span').textContent;
    const cover = book.querySelector('h2 a');
    const chapters = Array.from(book.querySelectorAll('li a'), a => [
      a.querySelector('strong').textContent, title, a.href, a.dataset.keywords
    ]);
    return [[title, cover.lastChild.textContent, cover.href, chapters[0][0] + ' ' + chapters[0][3]], ...chapters.slice(1)];
  }).flat();
  // Kontrollerade id:n för paragrafuppslag. Lydelsen bestäms av lagmodulen.
  const ids = new Set('K1P1 K1P2 K1P3 K1P3a K1P3b K1P4 K1P4a K1P5 K1P6 K1P14 K1aP1 K1aP2 K1aP3 K1aP4 K1aP5 K1aP6 K1aP7 K1aP8 K1aP9 K1aP10 K1aP11 K1aP12 K1aP13 K1aP14 K1aP15 K1aP16 K1aP17 K1aP18 K1aP19 K1aP20 K1aP21 K1aP22 K1aP23 K1aP24 K1aP25 K1aP26 K1aP27 K1aP28 K1aP29 K1aP30 K1aP31 K1aP32 K1aP33 K1aP34 K1aP35 K1aP36 K1aP37 K1aP38 K1aP39 K1aP40 K1aP41 K1aP42 K1aP43 K1aP44 K1aP45 K1aP46 K1aP47 K1aP48 K1aP49 K1aP50 K1aP51 K1aP52 K1aP53 K1aP54 K1aP55 K2P1 K2P1a K2P1b K2P1c K2P1d K2P1e K2P1f K2P2 K2P3 K2aP1 K2aP2 K2aP3 K2aP4 K2aP5 K2aP6 K3P1 K3P2 K3P3 K3P4 K3P5 K3P6 K3P7 K3P8 K3P9 K3P10 K3P11 K3aP1 K3aP2 K4P1 K4P2 K4P3 K4P4 K4P5 K4P6 K4P7 K4P8 K4P9 K4P10 K4P11 K4aP1 K4aP2 K4aP3 K4aP4 K5P1 K5P2 K5P3 K5P4 K5P5 K5P6 K5aP1 K5aP2 K5aP3 K5aP4 K5aP5 K6P1 K6P2 K6P3 K6P4 K6P5 K6P6 K6P7 K6P8 K6P9 K6P10 K6P10a K6P11 K6P12 K7P1 K7P2 K7P3 K7P4 K7P5 K7P6 K7aP1 K7aP2 K7aP3 K8P1 K8P2 K8P2a K8P2b K8P2c K8P2d K8P3 K8P4 K8P5 K8P6 K8P7 K8P8 K8P9 K9P1 K10P1 K10P1a K10P2 K10P3 K10P4 K11P1'.split(' '));
  const articles = [...new Set(Array.from(document.querySelectorAll('.guide a[href]'), a => a.href)
    .filter(href => href.startsWith(irk) && /#(?:crr|dcrd)-[0-9]+[a-z]?$/.test(href) && !href.endsWith('#crr-143')))]
    .map(href => {
      const [code, n] = href.split('#')[1].split('-');
      const act = code === 'crr' ? 'CRR' : 'CRD';
      return ['Artikel ' + n + ' i ' + act, act === 'CRR' ? 'Tillsynsförordningen' : 'Kapitaltäckningsdirektivet', href];
    });
  const permitSections = [...new Set(Array.from(document.querySelectorAll('.permits a[href]'), a => a.href)
    .filter(href => href.startsWith(law + '#K1aP') && !href.endsWith('#K1aP1~comment')))]
    .map(href => ['1 a kap. ' + href.split('#K1aP')[1].split('~')[0] + ' § tillsynslagen', 'Lagtext och förarbeten', href]);
  const links = [
    ['IRK', 'Interna riskklassificeringsmetoden för kreditrisk', irk + '#start'],
    ['ÖUP', 'Översyns- och utvärderingsprocessen', oup, 'EBA/GL/2026/06 EBA:s riktlinjer om ÖUP SREP'],
    ...navigation,
    ['Ingripanden och sanktioner', '15 kap. LBF', 'lagar.html#lbf/K15P1', 'sanktionsavgift förelägganden varning'],
    ['Rörelsetillstånd', 'Bank- och finansieringsrörelse', '#rorelsetillstand', 'banktillstånd starta bank tillståndsplikt'],
    ['Bankrörelse', 'Tillstånd', '#bankrorelse', 'betalningsförmedling betalsystem'],
    ['Finansieringsrörelse', 'Tillstånd', '#finansieringsrorelse', 'leasing kredit'],
    ['Kreditgivning', 'Tillstånd och undantag', '#kreditgivning', 'konsumentkrediter utlåning'],
    ['Tillståndsprövning', 'Svenska företag', '#tillstandskrav', 'bolagsordning verksamhetsplan'],
    ['Startkapital', 'Tillstånd och kapitaltäckning', '#startkapital'],
    ['Ledningsprövning', 'Styrelse, vd och nyckelpersoner', '#ledningsprovning', 'lämplighet'],
    ['Ägarledningsprövning', 'Ledning i ett ägarbolag', '#agarledning'],
    ['Utländska institut', 'EES och tredjelandsfilialer', '#utlandska-institut', 'gränsöverskridande filial utländsk bank'],
    ['Ägarprövning', 'Ägande och förvärv', '#agarprovning', 'ägarförändring ägartillstånd'],
    ['Kvalificerat innehav', 'Ägarprövning', '#kvalificerat-innehav', 'ägarandel inflytande'],
    ['Väsentligt förvärv', 'Köparens kapital', '#vasentligt-forvarv', 'godtagbart kapital'],
    ['Avyttring', 'Ägande och förvärv', '#avyttring', 'säljare'],
    ['Förvärvsexempel', 'En affär, två gränsvärden', '#forvarvsexempel', 'räkneexempel tillstånd'],
    ['Holdingföretag', 'Godkännande och undantag', '#holdingforetag', 'holdingbolag koncern'],
    ['Väsentlig överföring', 'Tillgångar och skulder', '#vasentlig-overforing', 'låneportfölj'],
    ['Fusion och delning', 'Strukturändringar', '#fusion-delning', 'fusionsplan delningsplan'],
    ['IRK-tillstånd', 'Metodtillstånd och rörelsetillstånd', '#t-irk', 'tillstånd för IRK'],
    ['Total kapitalrelation', 'Bankens beräkning', '#kapitalberakning', 'TREA kvot kapitalbas'],
    ['ÖUP:s fyra delar', 'Kapitaltäckning och ÖUP', '#oup-delar', 'SREP samband affärsmodell styrning finansiering'],
    ['Kapitalbas', 'Kapitaltäckning', '#kapitalbas', 'primärkapital kärnprimärkapital supplementärkapital CET1 AT1'],
    ['Riskvägning', 'Kapitaltäckning', '#riskvagning', 'TREA IRK kapitalgolv kreditrisk schablonmetoden'],
    ['Pelare 1', 'Minimikrav', '#pelare-1', 'kapitalrelation minimikrav'],
    ['Bruttosoliditet', 'Kapitaltäckning', '#bruttosoliditet', 'bruttosoliditetsgrad exponeringsmått'],
    ['Pelare 2', 'Intern kapitalutvärdering och ÖUP', '#kapitalkrav', 'IKU ICAAP P2R P2G'],
    ['Pelare 2-krav', 'Särskilt kapitalbaskrav', '#p2r', 'P2R'],
    ['Pelare 2-vägledning', 'Lämpliga kapitalbasnivåer', '#p2g', 'P2G'],
    ['Kapitalbuffertar', 'Kombinerat buffertkrav', '#kapitalbuffertar', 'kontracyklisk kapitalkonserveringsbuffert systemriskbuffert'],
    ['Pelare 3', 'Offentliggörande', '#pelare-3', 'offentliggörande'],
    ['Räkneexempel', 'Samlat kapitalkrav och vägledning', '#kapitalexempel', 'TSCR SKK OCR'],
    ...permitSections, ...articles, ...sources.filter(item => item[2] !== oup), ...books,
    ['1 a kap. 1 § tillsynslagen', 'Lagtext och förarbeten', law + '#K1aP1~comment', 'holdingföretag'],
    ['2 kap. 3 § tillsynslagen', 'Lagtext och förarbeten', law + '#K2P3~comment', 'ingripande särskilda kapitalbas- och likviditetskrav'],
    ['8 kap. 1 § tillsynslagen', 'Lagtext och förarbeten', law + '#K8P1~comment', 'ingripanden'],
    ['5 kap. 2 § tillsynslagen', 'Lagtext och förarbeten', law + '#K5P2~comment', 'väsentliga brister interna metoder'],
    ['5 kap. 3 § tillsynslagen', 'Lagtext och förarbeten', law + '#K5P3~comment', 'åtgärdsplan'],
    ['2 kap. 1 § tillsynslagen', 'Lagtext och förarbeten', law + '#K2P1~comment', 'särskilt kapitalbaskrav'],
    ['ÖUP punkt 22 b', 'Rekommendationer · Svenska', oup + '#sv-p22-b', 'åtgärder förväntningar EBA'],
    ['ÖUP punkt 21 b', 'Recommendations · Engelska', oup + '#en-p21-b', 'EBA engelska recommendations'],
    ['2 kap. 1 a § tillsynslagen', 'Bruttosoliditet', law + '#K2P1a~comment'],
    ['2 kap. 1 b § tillsynslagen', 'Särskilt kapitalbaskrav för andra risker', law + '#K2P1b~comment'],
    ['2 kap. 1 c § tillsynslagen', 'Lämpliga kapitalbasnivåer', law + '#K2P1c~comment'],
    ['2 kap. 1 d § tillsynslagen', 'Kapital för att följa en underrättelse', law + '#K2P1d~comment'],
    ['2 kap. 1 e § tillsynslagen', 'Undantag', law + '#K2P1e~comment'],
    ['2 kap. 2 § tillsynslagen', 'Särskilt likviditetskrav', law + '#K2P2~comment'],
    ['ÖUP punkt 37', 'Fyra delar · Svenska', oup + '#sv-p37'],
    ['ÖUP punkt 292', 'Kapitalbedömning · Svenska', oup + '#sv-p292'],
    ['ÖUP punkt 333', 'Totalt ÖUP-kapitalkrav · Svenska', oup + '#sv-p333'],
    ['ÖUP punkt 337', 'Samlat kapitalkrav · Svenska', oup + '#sv-p337'],
    ['ÖUP punkt 342', 'Vägledning · Svenska', oup + '#sv-p342'],
    ['ÖUP punkt 10', 'Tillämpningsdatum', oup + '#sv-p10', 'EBA'],
    ['ÖUP punkt 73 · Avdelning 4', 'Affärsmodellsanalys · Svenska', oup + '#sv-p73'],
    ['ÖUP punkt 73 · Avdelning 5', 'Intern styrning och kontroll · Svenska', oup + '#sv-p73-2'],
    ['Artikel 178 i CRR', 'Fallissemang', irk + '#crr-178', 'definition default'],
    ['Artikel 143 i CRR', 'Tillstånd att använda IRK-metoden', irk + '#crr-143'],
    ['Artikel 3 i 529/2014', 'Klassificering av ändringar', irk + '#d529-3', 'RTS'],
    ['Rättsfrågor om IRK', 'Analys', irk + '#rattsfragor', 'temakartor'],
    ['Brister efter ett godkännande', 'IRK · Analys', irk + '#tema-brister', 'modellbrister'],
    ['Kapitalpåslag och modellbrister', 'IRK · Analys', irk + '#tema-kapital', 'kapitaltillägg'],
  ];
  const byEnd = suffix => links.filter(x => x[2].endsWith(suffix));
  const normalize = s => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
  function find(value) {
    const literal = value.trim().toLowerCase();
    const q = normalize(value);
    if (!literal) return ['#K5P2~comment', '#sv-p22-b', '#crr-178', '#K2P3~comment'].flatMap(byEnd);
    if (!q) return [];
    if (q === 'tillsynslagen' || q === '2014 968') return links.filter(x => x[2] === law);
    if (q === 'crr' || q === 'crd') return byEnd(q === 'crr' ? '#crr-top' : '#dcrd-top');
    if (['p2r', 'p2g'].includes(q)) return byEnd('#' + q);
    const prefix = q.match(/^(crr|crd) (?:artikel |art )?(\d+ ?[a-z]?)$/);
    const suffix = q.match(/^(?:artikel |art )?(\d+ ?[a-z]?) (?:i )?(crr|crd)$/);
    if (prefix || suffix) {
      const [, act, n] = prefix || [null, suffix[2], suffix[1]];
      return byEnd('#' + (act === 'crr' ? 'crr' : 'dcrd') + '-' + n.replace(' ', ''));
    }
    if (q === 'forarbeten') return [...byEnd('#forarbetsforteckning'), ...byEnd('/forarbeten')];
    for (const meta of Object.values(window.bankrattLagar || {})) {
      if (q === meta.slug || q === normalize(meta.sfs) || q === 'sfs ' + normalize(meta.sfs)) {
        return [[meta.abbr, meta.name, 'lagar.html#' + meta.slug]];
      }
      if (q === meta.slug + ' forarbeten' || q === 'forarbeten ' + meta.slug) return byEnd('#' + meta.slug + '/forarbeten');
    }
    const matches = window.bankrattUppslag?.(literal) || [];
    if (matches.length && !/^\d/.test(literal)) return matches;
    const reference = sources.filter(item => normalize(item[1]) === q);
    if (reference.length) return reference;
    const m = literal.replace(/tillsynslagen/g,'').trim().match(/^(\d+\s*[ab]?)\s*(?:kap\.?|:|\.)\s*(\d+\s*[a-z]?)\s*§?$/);
    if (m) {
      const id = ('K' + m[1] + 'P' + m[2]).replace(/\s/g,'');
      if (!ids.has(id)) return matches;
      const known = byEnd('#' + id + '~comment');
      const original = known.length ? known : [[m[1].trim() + ' kap. ' + m[2].trim() + ' §', 'Tillsynslagen', law + '#' + id]];
      return [...original, ...matches];
    }
    if (matches.length) return matches;
    if (q.split(' ').some(word => Object.hasOwn(window.bankrattLagar || {}, word)) && /\d/.test(q)) return [];
    const article = q.match(/^(?:crr )?(?:art |artikel )?(143|178)(?: i crr)?$/);
    if (article) return byEnd('#crr-' + article[1]);
    if (/^(?:rts )?529 2014 (?:artikel |art )?3$/.test(q)) return byEnd('#d529-3');
    if (/^(oup |sv |punkt |p )*73$/.test(q)) return links.filter(x => x[2].includes('#sv-p73'));
    if (/^(oup |sv |punkt |p )*22 ?b$/.test(q)) return byEnd('#sv-p22-b');
    if (/^(oup |en |paragraph |punkt |p )*21 ?b$/.test(q)) return byEnd('#en-p21-b');
    const point = q.match(/^(?:oup |sv |punkt |p )*(10|37|292|333|337|342)$/);
    if (point) return byEnd('#sv-p' + point[1]);
    if (/^\d+$/.test(q)) return [];
    const exact = links.filter(x => normalize(x[0]) === q);
    if (exact.length) return exact;
    return links.filter(([name, sub, , extra='']) => {
      const haystack = normalize([name,sub,extra].join(' '));
      return q.split(' ').every(word => haystack.includes(word));
    });
  }

  function render() {
    const found = find(field.value);
    hits.replaceChildren();
    select('#count').textContent = found.length ? found.length + (found.length === 1 ? ' träff' : ' träffar') : 'Ingen träff i Bankrätt';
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
    if (found.length === 1) {
      close();
      const href = found[0][2];
      if (href === location.hash) showView(true);
      else location.assign(href);
    }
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

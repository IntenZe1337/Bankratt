'use strict';
(() => {
  const select = selector => document.querySelector(selector);
  const root = document.documentElement;
  const moduleUrl = key => select('[data-module="' + key + '"]').href.split('#')[0];
  const irk = moduleUrl('irk'), oup = moduleUrl('oup'), law = moduleUrl('law');
  const crr = moduleUrl('crr');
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
    const inLexikon = view.classList.contains('lexikon');
    const entry = inGuide ? 'amnesomraden' : inLexikon ? 'aktorer' : view.id;
    select('.crumb').hidden = !inGuide;
    select('.eyebrow').hidden = inGuide;
    for (const section of views) section.hidden = section !== view;
    for (const link of menu) {
      if (link.hash === '#' + entry) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    const label = view.getAttribute('aria-label');
    heading.textContent = label;
    select('.eyebrow').textContent = view.id === 'faq' ? 'FAQ' :
      view.id === 'larobocker' ? 'Fördjupning' : inLexikon ? 'Lexikon' : 'Svensk rätt och EU-rätt';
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
  if (initialSection?.matches('.guide [id], .lexikon [id], #faq details') && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
    window.addEventListener('pageshow', () => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (location.hash !== initialHash || !initialSection.getClientRects().length) return;
        const {top, bottom} = initialSection.getBoundingClientRect();
        if (top < 0 || top >= innerHeight || (initialSection.matches('details') && bottom > innerHeight)) {
          initialSection.scrollIntoView({block: 'start'});
        }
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


  // Lägg till importerade lagar som ännu saknar en statisk länk i katalogen.
  for (const meta of Object.values(window.bankrattLagar || {})) {
    const href = 'lagar.html#' + meta.slug;
    for (const [shelf, path, title, ref] of [
      ['svenska-forfattningar', href, meta.abbr, meta.sfs],
      ['forarbeten', href + '/forarbeten', meta.abbr, 'Förarbetsförteckning']
    ]) {
      const area = document.getElementById(shelf);
      if (area.querySelector('a[href="' + path + '"]')) continue;
      const link = document.createElement('a');
      link.href = path;
      link.className = 'source';
      link.dataset.keywords = meta.name;
      link.dataset.ref = ref;
      if (shelf === 'forarbeten') link.setAttribute('aria-label', 'Förarbeten till ' + title);
      const name = document.createElement('strong');
      name.textContent = title;
      link.append(name);
      area.querySelector('.entries').append(link);
    }
  }

  // Sök bara i publicerat innehåll. Områden under uppbyggnad saknar länkar.
  const navigation = [...views, ...document.querySelectorAll('.shelf')].map(section => [
    section.getAttribute('aria-label') || section.querySelector('h2').textContent,
    section.classList.contains('lexikon') ? 'Lexikon' : 'Bankrätt', '#' + section.id, section.dataset.keywords
  ]);
  const actors = Array.from(document.querySelectorAll('#aktorer dl > div'), item => {
    const link = item.querySelector('dt a'), short = link.querySelector('span');
    return [link.firstChild.textContent.trim() + (short ? ' (' + short.textContent + ')' : ''),
      'Aktörer · ' + item.closest('section').querySelector('h2').textContent, '#' + item.id, item.dataset.keywords];
  });
  // Sista fältet rymmer termens förkortningar, engelska namn och synonymer, åtskilda med komma.
  const concepts = Array.from(document.querySelectorAll('#begrepp dl > div'), item => {
    const term = item.querySelector('dt');
    return [term.firstChild.textContent.trim(), 'Begrepp · ' + item.closest('section').querySelector('h2').textContent,
      '#' + item.id, [term.querySelector('span')?.textContent, item.dataset.keywords].filter(Boolean).join(', ')];
  });
  const sources = Array.from(document.querySelectorAll('.source'), a => [
    a.getAttribute('aria-label') || a.textContent, a.dataset.topic || a.dataset.ref, a.href,
    a.dataset.keywords, a.dataset.ref
  ]);
  const books = Array.from(document.querySelectorAll('.book'), book => {
    const title = book.querySelector('h2 span').textContent;
    const cover = book.querySelector('h2 a');
    const chapters = Array.from(book.querySelectorAll('li a'), a => [
      a.querySelector('strong').textContent, title, a.href, a.dataset.keywords
    ]);
    return [[title, cover.lastChild.textContent, cover.href, chapters[0][0] + ' ' + chapters[0][3]], ...chapters.slice(1)];
  }).flat();
  // Visa återvägen och repetitionsbehovet utan att lägga dubbletter i sökindexet.
  function showReadingProgress() {
    for (const book of document.querySelectorAll('.manuals .book')) {
      const code = book.querySelector('h2').id.slice(5);
      const review = book.querySelector('.rehearse');
      book.querySelector('.resume')?.remove();
      try {
        const last = localStorage.getItem('fmr:v1:laslage:' + code);
        let due = 0;
        for (const chapter of book.querySelectorAll('li a')) {
          const key = chapter.hash.slice(1);
          let row;
          try { row = JSON.parse(localStorage.getItem('fmr:v1:studier:' + key)); }
          catch { continue; }
          if (Number.isFinite(row?.due) && row.due <= Date.now()) due++;
          if (last && key === code + '/' + last) {
            const a = document.createElement('a');
            a.className = 'resume';
            a.textContent = 'Fortsätt i kapitel ' + chapter.querySelector('span').textContent + ' →';
            a.href = chapter.href;
            book.querySelector('.art').after(a);
          }
        }
        review.textContent = due ? 'Repetera nu · ' + due + ' kort →' : 'Repetera med minneskort →';
      } catch { /* Vanliga kapitellänkar fungerar även utan lagring. */ }
    }
  }
  window.addEventListener('pageshow',showReadingProgress);
  window.addEventListener('storage',showReadingProgress);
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
    ...navigation,
    ...actors,
    ['Förvaltningsrätt', 'Förvaltningslagen', '#forvaltningsratt'],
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
    ...permitSections, ...articles, ...sources, ...books,
    ...Array.from(document.querySelectorAll('#faq details'), item => [
      item.querySelector('summary').textContent, 'FAQ · ' + item.closest('section').querySelector('h2').textContent,
      '#' + item.id
    ]),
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
    ['Artikel 178 i CRR', 'Fallissemang', crr + '#crr-178', 'definition default'],
    ['Artikel 143 i CRR', 'Tillstånd att använda IRK-metoden', crr + '#crr-143'],
    ['Artikel 3 i 529/2014', 'Klassificering av ändringar', crr + '#d529-3', 'RTS'],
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
    if (q === 'faq') return byEnd('#faq');
    if (q==='fi' || q==='finansinspektionen') return [...byEnd('#aktor-fi'), ...byEnd('#foreskrifter')];
    if (q==='fffs' || q==='bank och kredit') return byEnd('#foreskrifter');
    if (/^(?:fffs|bffs)\s*\d/.test(literal)) {
      const code=literal.replace(/\s/g,'');
      return (window.bankrattFFFS?.rows||[])
        .filter(row=>(row.series+row.id).toLowerCase()===code)
        .map(row=>[row.series+' '+row.id+' · '+row.title,
          'Finansinspektionen · '+(window.bankrattFFFS.statusText?.(row)||'Se FI:s register'),row.url]);
    }
    if (q==='forvaltningslagen' || q==='forvaltningslag') return byEnd('#fl');
    if (q === 'tillsynslagen' || q === '2014 968') return byEnd('#tillsynslagen');
    if (q === 'tillsynsforordningen') return byEnd('#crr-top');
    if (q === 'crr' || q === 'crd') return byEnd(q === 'crr' ? '#crr-top' : '#dcrd-top');
    if (/^p2[rg]( lr)?$/.test(q)) {
      const chapter = '#larobok-oup-1-' + q.replace(' ', '-');
      return [...byEnd('#' + q), ...byEnd(chapter), ...byEnd('#kapital/uppbyggnad')];
    }
    const direct=window.bankrattModuluppslag(literal,{irk,crr,oup,law});
    if (direct) return direct;
    if (q === 'forarbeten') return [...byEnd('#forarbetsforteckning'), ...byEnd('/forarbeten')];
    for (const meta of Object.values(window.bankrattLagar || {})) {
      if (q === meta.slug || q === normalize(meta.sfs) || q === 'sfs ' + normalize(meta.sfs)) {
        return [[meta.abbr, meta.name, 'lagar.html#' + meta.slug]];
      }
      const act=literal.match(/^(?:sfs\s+)?(\d{4}:\d+)$/i)?.[1];
      if (act && meta.acts?.includes(act)) {
        return [['SFS '+act,meta.abbr+' · Förarbeten','lagar.html#'+meta.slug+'/forarbeten:S'+act.replace(':','-')]];
      }
      if (q === meta.slug + ' forarbeten' || q === 'forarbeten ' + meta.slug) return byEnd('#' + meta.slug + '/forarbeten');
    }
    const matches = window.bankrattUppslag?.(literal) || [];
    if (matches.length && !/^\d/.test(literal)) return matches;
    const reference = sources.filter(item => normalize(item[4]) === q);
    if (reference.length) return reference;
    if (matches.length) return matches;
    if (q.split(' ').some(word => Object.hasOwn(window.bankrattLagar || {}, word)) && /\d/.test(q)) return [];
    const article = q.match(/^(?:crr )?(?:art |artikel )?(143|178)(?: i crr)?$/);
    if (article) return byEnd('#crr-' + article[1]);
    if (/^\d+$/.test(q)) return [];
    const exact = links.filter(x => normalize(x[0]) === q);
    const terms = concepts.filter(([name, , , names]) => [name, ...names.split(',')].some(x => normalize(x) === q));
    if (exact.length) return [...exact, ...terms];
    const others = [...links, ...concepts].filter(item => {
      const [name, sub, , extra=''] = item;
      const haystack = normalize([name,sub,extra].join(' '));
      return !terms.includes(item) && q.split(' ').every(word => haystack.includes(word));
    });
    return [...terms, ...others];
  }

  const versions=select('#versions');
  let originalIndex;
  function showActs(value) {
    const box=select('#amendments');
    box.replaceChildren();box.hidden=true;
    const input=value.toLowerCase().trim().replace(/\s+/g,' ');
    const key=({'575/2013':'crr','2013/36/eu':'crd','529/2014':'d529','2022/439':'d439',
      '2018/171':'d171','2021/930':'d930','crd':'crd','crr':'crr'})[input];
    if (!key || !Object.hasOwn(window.bankrattEut||{},key)) return;
    const acts=window.bankrattEut[key];
    const details=document.createElement('details'),head=document.createElement('summary');
    const changes=acts.filter(([code])=>!code.includes('(')).length;
    head.textContent='EUT · ändringsakter ('+changes+') och rättelser ('+(acts.length-changes)+')';
    details.append(head);
    const note=document.createElement('p');
    note.textContent='Datum avser publicering i EUT. Uppgifter per 2026-12-19.';
    details.append(note);
    for(const [code,day,urls,languages] of acts) {
      const row=document.createElement('p');
      row.dataset.celex=code;
      const title=code.includes('(')?'Rättelse':(code[5]==='R'?'Förordning':'Direktiv')+' '+code.slice(1,5)+'/'+Number(code.slice(6));
      const heading=document.createElement('strong');
      heading.textContent=title+(day?' · '+day:'');
      row.append(heading,document.createElement('br'),code+' ');
      for(const [lang,url] of Object.entries(urls)) {
        const a=document.createElement('a');
        a.href=url;
        a.textContent=lang.toUpperCase()+' ↗';
        a.setAttribute('aria-label',code+' · '+lang.toUpperCase()+' · EUT');
        row.append(a,' ');
      }
      if (!urls.sv || !urls.en) {
        const a=document.createElement('a');
        a.href='https://eur-lex.europa.eu/legal-content/SV/ALL/?uri=CELEX:'+code;
        a.textContent='Registrerade språk · '+languages.join(', ')+' ↗';
        row.append(a);
      }
      details.append(row);
    }
    box.append(details);box.hidden=false;
  }
  function showVersions(value,matched) {
    versions.replaceChildren();
    versions.hidden=true;
    const national=value.trim().toLowerCase().match(/^(\w+)\s+(\d{4}-\d\d-\d\d)(?:\s+(.+))?$/);
    if (!matched && national && Object.hasOwn(window.bankrattLagar,national[1])) {
      const meta=window.bankrattLagar[national[1]];
      if (meta.dates?.includes(national[2]) && national[3]) return;
      versions.hidden=false;
      select('#count').textContent=meta.dates?.includes(national[2])?(meta.ids[0].startsWith('P')?'Ange paragraf':'Ange kapitel och paragraf'):'Utgåvan saknas';
      const link=document.createElement('a');
      link.href='lagar.html#'+meta.slug+'/forarbeten';
      link.textContent='Ändringsförfattningar och original';
      const day=national[2], lookup=national[3]||'';
      const valid=day.slice(0,4)!=='0000' && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().slice(0,10)===day;
      if (!valid) select('#count').textContent='Ogiltigt datum';
      const ref=lookup.match(/^(\d+\s*[a-z]?)\s*(?:kap\.?|:|\.)\s*(\d+\s*[a-z]?)\s*§?$/);
      const single=lookup.match(/^(\d+\s*[a-z]?)\s*§?$/);
      if (valid && (ref || single) && meta.historyOnly) {
        const id=(ref?'K'+ref[1]+'P'+ref[2]:'P'+single[1]).replace(/\s/g,'');
        if (meta.ids.includes(id) || meta.historyOnly.includes(id)) {
          const past=document.createElement('a');
          past.href='lagar.html#'+meta.slug+'/forarbeten:'+id+':D'+day;
          past.textContent='Sök ändring av '+lookup+' till och med '+day;
          versions.append(past,document.createElement('br'));
        }
      }
      versions.append('Datum i läsaren · '+(meta.dates||[]).join(', ')+'. ',link);
      return;
    }
    const m=value.trim().toLowerCase().match(/^(crr|crd)(?:\s+(\d{4}-\d\d-\d\d)(?:\s+(?:artikel\s+)?(.*))?)?$/);
    if(!m || (matched && m[2])) return;
    if(!window.bankrattOriginal) {
      if(originalIndex) return;
      originalIndex=document.createElement('script');
      originalIndex.src='lagar/euoriginal.js?v=20261219';
      originalIndex.onload=()=>{if (!results.hidden) render();};
      originalIndex.onerror=()=>{
        versions.hidden=false;
        versions.textContent='Originalregistret kunde inte hämtas.';
        originalIndex=null;
      };
      document.head.append(originalIndex);
      return;
    }
    const [,doc,day,point]=m;
    const earlier=window.bankrattOriginal[doc];
    const current=doc==='crd'?['2026-07-11','2027-01-11']:
      ['20260626',...Object.keys(window.bankrattModuler.crr)].sort().map(x=>x.slice(0,4)+'-'+x.slice(4,6)+'-'+x.slice(6));
    if(current.includes(day) && point) return;
    versions.hidden=false;
    const showLink=(name,url)=>{
      const a=document.createElement('a');
      a.href=url;
      a.textContent=name;
      versions.append(a,' ');
    };
    if(day && earlier[day]){
      const [sv,en,articles]=earlier[day];
      const number=point?.match(/^(\d+[a-z]*)(?:[. (]|$)/)?.[1];
      const links=articles[number];
      const exact=number && point===number;
      select('#count').textContent='Äldre utgåva hos EU';
      versions.append(doc.toUpperCase()+' '+day+' finns utanför läsaren. ');
      if (number && !links) versions.append('Artikelnumret saknas i den utgåvans rubrikförteckning. ');
      if (point && !exact && links) versions.append('Kontrollera undernivån i originalet. ');
      if (links && !links.length) versions.append('Sök efter artikel '+number+' i dokumentet. ');
      [sv,en].forEach((url,i)=>showLink((i?'EN':'SV')+(links?.[i]?' · artikel '+number:' · dokument'),url+(links?.[i]?'#'+links[i]:'')));
      versions.append('Konsolideringsdatum. Kontrollera tillämpningsregler och rättelser i EUT.');
      return;
    }
    if(day && !current.includes(day)) select('#count').textContent='Utgåvan saknas';
    versions.append('I läsaren · '+current.join(', ')+'. ');
    const label=document.createElement('label'),list=document.createElement('select');
    label.textContent='Äldre original ';
    list.add(new Option('Välj konsolidering',''));
    for (const date of Object.keys(earlier).sort().reverse()) list.add(new Option(date,date));
    list.onchange=()=>{
      if (!list.value) return;
      field.value=doc.toUpperCase()+' '+list.value+(point?' '+point:'');
      field.focus(); render();
    };
    label.append(list);versions.append(label,' ');
    showLink('EUR-Lex ↗','https://eur-lex.europa.eu/legal-content/SV/ALL/?uri=CELEX:'+(doc==='crr'?'32013R0575':'32013L0036'));
  }
  function render() {
    const found = find(field.value);
    hits.replaceChildren();
    select('#count').textContent = found.length ? found.length + (found.length === 1 ? ' träff' : ' träffar') : !window.bankrattModuler ? 'Modulindex saknas. Öppna läsaren för kontroll.' :
      /\d/.test(field.value) ? 'Inget sådant mål i den indexerade utgåvan' : 'Ingen träff i Bankrätt';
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
    showActs(field.value);
    showVersions(field.value,found.length);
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
    if (e.key === '/' && !e.target.matches('input,select,textarea') && !e.altKey && !e.ctrlKey && !e.metaKey) {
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

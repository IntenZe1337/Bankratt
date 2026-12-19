'use strict';
(() => {
  const {bankBooks: books, bookTitles: titles} = window;
  const shelf = document.querySelector('#shelf');
  const page = document.querySelector('#lektion');
  const sections = Object.entries(books).flatMap(([code, lessons]) =>
    lessons.map(lesson => ({...lesson, code, key: code + '/' + lesson.id})));
  const byKey = new Map(sections.map(s => [s.key, s]));
  const number = n => String(n).padStart(2, '0');
  const href = item => '#' + item.key;
  const storageKey = 'fmr:v1:studier:';
  const memory = new Map();
  let temporary = false;
  function read(item) {
    if (temporary) return memory.get(item.key) || {};
    try {
      const row = JSON.parse(localStorage.getItem(storageKey + item.key));
      if (row && typeof row === 'object' && !Array.isArray(row)) {
        memory.set(item.key, row);
        return row;
      }
    } catch (e) {
      if (!(e instanceof SyntaxError)) temporary = true;
    }
    return memory.get(item.key) || {};
  }

  function save(item, patch) {
    const row = {...read(item), ...patch};
    memory.set(item.key, row);
    if (!temporary) {
      try { localStorage.setItem(storageKey + item.key, JSON.stringify(row)); }
      catch { temporary = true; }
    }
    progress();
  }

  function due(item) {
    const row = read(item);
    return Number.isFinite(row.due) && row.due <= Date.now();
  }
  // Ett fel ligger kvar i repetitionskön tills läsaren själv klarat minneskortet.
  function record(item, right, test) {
    const patch = test ? {test: right} : {solved: right || read(item).solved === true};
    if (!right) Object.assign(patch, {due: 0, step: 0});
    else if (!Number.isFinite(read(item).due)) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate()+1);
      Object.assign(patch,{step:1,due:tomorrow.getTime()});
    }
    save(item, patch);
  }

  function el(tag, css, text) {
    const node = document.createElement(tag);
    if (css) node.className = css;
    if (text != null) node.textContent = text;
    return node;
  }
  function link(label, target, css) {
    const a = el('a', css, label);
    a.href = target;
    return a;
  }
  function button(label, css, action) {
    const b = el('button', css, label);
    b.type = 'button';
    b.onclick = action;
    return b;
  }
  function focus(node) {
    node.tabIndex = -1;
    node.focus({preventScroll:true});
    node.scrollIntoView({block:'start'});
  }
  function shuffle(items) {
    const order = items.slice();
    for (let n = order.length - 1; n > 0; n--) {
      const other = Math.floor(Math.random() * (n + 1));
      [order[n],order[other]] = [order[other],order[n]];
    }
    return order;
  }
  function sourceHref(ref) {
    const [type, a, b] = ref.split(':');
    if (type === 'https') return ref;
    if (type === 'lbf') return 'lagar.html#lbf/K' + a + 'P' + b;
    const base = 'https://intenze1337.github.io/';
    if (type === 'tl') return base + 'tillsynslagen-lasare/#K' + a + 'P' + b;
    return base + 'crr-rts-lasare/#' + (type === 'crd' ? 'dcrd-' : 'crr-') + a;
  }
  function sources(item) {
    const group = el('div', 'citations');
    group.append(el('strong', '', 'Rättskällor'));
    for (const [label, ref] of item.sources) {
      const a = link(label + ' ↗', sourceHref(ref));
      a.target = '_blank';
      a.rel = 'noopener';
      a.title = 'Öppna i ny flik';
      group.append(a);
    }
    return group;
  }

  let code, local, place;
  function progress() {
    const solved = local.filter(s => read(s).solved).length;
    shelf.querySelector('progress').value = solved;
    shelf.querySelector('.score').textContent = solved + ' av ' + local.length + ' övningar lösta';
    shelf.querySelectorAll('li a').forEach((a,i) => {
      const done = read(local[i]).solved;
      a.lastChild.textContent = done ? '✓' : '';
      a.lastChild.setAttribute('aria-label', done ? 'Löst' : '');
    });
    const results = local.map(s => read(s).test);
    shelf.querySelector('.test-link small').textContent = results.every(v => typeof v === 'boolean')
      ? results.filter(Boolean).length + '/' + results.length : local.length + ' frågor';
    const count = sections.filter(due).length;
    shelf.querySelector('.repeat-link small').textContent = count ? count + ' att öva' : 'Alla böcker';
    shelf.querySelector('.storage').textContent = temporary
      ? 'Lagring är avstängd. Framstegen gäller tills sidan laddas om.'
      : 'Dina framsteg sparas i den här webbläsaren.';
  }
  function contents() {
    const box = el('details', 'toc');
    box.open = !matchMedia('(max-width: 880px)').matches;
    const summary = el('summary');
    summary.append(el('span', '', 'Innehåll'), el('strong','',titles[code]));
    const bar = el('progress');
    bar.setAttribute('aria-label','Lösta övningar');
    bar.max = local.length;
    const list = el('ol');
    local.forEach((s,i) => {
      const li = el('li');
      const a = link('',href(s));
      a.append(el('span','num',number(i+1)),el('span','',s.title),el('span','tick'));
      li.append(a);
      list.append(li);
    });
    const test = link('Kunskapstest', '#' + code + '/test','test-link');
    const review = link('Repetera', '#' + code + '/repetition','repeat-link');
    test.title = 'Antal rätt vid senaste försöket på varje provfråga';
    test.append(el('small'));
    review.append(el('small'));
    box.append(summary, el('div','score'),bar,list,test,review,el('p','storage'));
    shelf.replaceChildren(link('← Alla läroböcker','index.html#larobocker','back'),box);
    for (const a of box.querySelectorAll('a')) {
      if (a.hash.slice(1) === place) a.setAttribute('aria-current','page');
    }
    progress();
  }

  // I kapitlet får man rätta sitt svar. I testet räknas bara första valet.
  function challenge(item, mode, onAnswer) {
    const [prompt, ...options] = item[mode];
    const section = el('section','challenge');
    const feedback = el('div','feedback');
    feedback.setAttribute('role','status');
    const buttons = el('div','answers');
    const heading = el('h2','',prompt);
    if (mode === 'quiz') section.append(el('div','eyebrow','Pröva själv'));
    section.append(heading,buttons,feedback);
    const letters = ['A','B','C'];
    shuffle(options).forEach((option,i) => {
      const b = button('', 'choice', () => {
        if (b.getAttribute('aria-disabled') === 'true') return;
        const right = option === options[0];
        const done = mode === 'exam' || right;
        b.classList.add(right ? 'right' : 'wrong');
        b.firstChild.textContent = right ? '✓' : '×';
        for (const answer of buttons.children) {
          if (done || answer === b) answer.setAttribute('aria-disabled','true');
        }
        feedback.className = 'feedback ' + (right ? 'yes' : 'no');
        feedback.replaceChildren(el('strong','',right ? 'Rätt tänkt! ' : 'Inte riktigt. '), option[1]);
        if (!right && done) {
          feedback.append(el('p','','Rätt svar är ”' + options[0][0] + '” ' + options[0][1]));
        }
        if (!done) feedback.append(' Prova igen.');
        record(item, right, mode === 'exam');
        if (done) onAnswer?.(right,section);
        if (feedback.getBoundingClientRect().bottom > innerHeight)
          feedback.scrollIntoView({block:'nearest'});
      });
      b.append(el('span','letter',letters[i]),el('span','',option[0]));
      buttons.append(b);
    });
    return section;
  }

  function recall(item, reviewing) {
    const box = el('details','recall');
    box.append(el('summary','','Visa modellsvar'),el('p','',item.recall[1]));
    if (reviewing) box.append(link('Läs kapitlet igen →',href(item),'under'));
    return box;
  }
  function chapter(item) {
    const index = local.indexOf(item);
    try { localStorage.setItem('fmr:v1:laslage:' + code,item.id); }
    catch { temporary = true; progress(); }
    const next = local[index+1];
    const example = el('section','worked');
    example.append(el('h2','','I praktiken'),el('p','',item.example));
    const scene = el('div','scene');
    scene.append(el('div','eyebrow','Fallet Åbanken'),el('p','',item.scene));
    page.append(el('p','eyebrow', 'Kapitel ' + number(index+1) + ' / ' + local.length + '   ·   ' + item.title),
      el('h1','',item.question),scene);
    const origin = item.history || (item.code === 'kapital' && window.capitalHistory?.[item.id]);
    if (origin) {
      const past = el('section','history');
      past.append(el('div','eyebrow','Hur regeln växte fram'),el('h2','',origin.title));
      for (const p of origin.text) past.append(el('p','',p));
      const purpose = el('p','reason');
      purpose.append(el('strong','','Syftet. '),origin.purpose);
      const notes = el('details');
      notes.append(el('summary','','Källor till bakgrunden'));
      for (const [label,url] of origin.links) {
        const a = link(label + ' ↗',url,'under');
        a.target = '_blank';
        a.rel = 'noopener';
        notes.append(a);
      }
      past.append(purpose,notes);
      page.append(past,el('h2','apply','Tillbaka till Åbanken'));
    }
    const prose = el('div','prose');
    for (const p of item.body) prose.append(el('p','',p));
    page.append(prose);
    const overview = item.code === 'kapital' && item.id === 'uppbyggnad';
    if (overview) {
      page.append(window.capitalOverview(), el('p','','Läs varje kolumn för sig. De tre riskbaserade minimikraven gäller samtidigt. Kärnprimärkapital ingår i primärkapitalet som i sin tur ingår i kapitalbasen. Därför ska du aldrig summera 4,5, 6 och 8 procent.'));
    }
    page.append(example);
    const lab = overview ? window.capitalLab() : window.bankLab(item.key);
    if (lab) page.append(lab);
    page.append(sources(item), challenge(item,'quiz'));
    const recap = el('section','recap');
    recap.append(el('div','eyebrow','Förklara med egna ord'),el('h2','',item.recall[0]),recall(item));
    if (origin?.review) {
      const review = el('div','past-question');
      const answer = el('details');
      answer.append(el('summary','','Visa förklaringen'),el('p','',origin.review[1]));
      review.append(el('div','eyebrow','Tillbaka till historien'),el('h2','',origin.review[0]),answer);
      recap.append(review);
    }
    const note = el('p','takeaway');
    note.append(el('strong','','Kom ihåg. '),item.takeaway);
    const nav = el('div','next');
    if (index) nav.append(link('← Föregående',href(local[index-1])));
    nav.append(link(next ? next.title + ' →' : 'Till kunskapstestet →',next ? href(next) : '#' + code + '/test','primary'));
    page.append(recap,note);
    const deeper = {
      uppbyggnad:['utfall','Vad kan FI göra efter en ÖUP?'],
      pelare:['p2r','Så bedöms en banks särskilda risker'],
      vagledning:['p2g','Från stresstest till vägledning'],
      buffert:['underskridanden','Vad händer vid ett underskridande?'],
      bruttosoliditet:['p2r-lr','När behöver FI ställa ett särskilt krav på bruttosoliditet?'],
      helhet:['beslut','Beslut och underrättelser från FI']
    };
    if (item.code === 'kapital' && deeper[item.id]) {
      const [id,label] = deeper[item.id];
      page.append(link('I ÖUP-boken · ' + label + ' ↗',
        'https://intenze1337.github.io/oup-lasare/#larobok-oup-1-' + id,'under deeper'));
    }
    page.append(nav);
  }

  function test(items = local) {
    const queue = shuffle(items);
    const wrong = [];
    function ask(i) {
      const current = queue[i];
      page.replaceChildren(el('p','eyebrow', 'Fråga ' + (i+1) + ' av ' + queue.length),
        el('h1','','Kunskapstest'), el('p','lead',titles[code]),
        challenge(current,'exam',(correct,section) => {
          if (!correct) wrong.push(current);
          section.append(sources(current));
          section.append(button(i+1 === queue.length ? 'Visa resultat →' : 'Nästa fråga →','primary',
            () => i+1 === queue.length ? result() : ask(i+1)));
        }));
      focus(page);
    }
    function result() {
      page.replaceChildren(el('p','eyebrow','Ditt resultat · ' + (items === local ? 'Kunskapstest' : 'Omprov')),
        el('h1','', (queue.length - wrong.length) + ' av ' + queue.length + ' rätt'));
      if (wrong.length) {
        page.append(el('p','lead','Gå tillbaka till kapitlen nedan eller öva en gång till. Frågorna finns också bland dina minneskort.'));
        const list = el('ul','errors');
        for (const q of wrong) {
          const li = el('li');
          li.append(link(q.title,href(q),'under'), el('p','',q.takeaway));
          list.append(li);
        }
        page.append(list,button('Gör om missade frågor','primary',() => test(wrong)));
      } else {
        page.append(el('p','lead','Du klarade hela omgången. Pröva om du kan förklara samma begrepp utan svarsalternativ.'));
      }
      page.append(link('Repetera med minneskort →','#' + code + '/repetition','under'),
        button('Gör hela testet igen','under',() => test()));
      focus(page);
    }
    ask(0);
  }

  function review() {
    const waiting = sections.filter(due);
    const start = (items) => {
      const deck = shuffle(items);
      let i = 0;
      function grade(known, item) {
        const last = read(item);
        // Förhandsövning flyttar inte fram ett redan inbokat repetitionsdatum.
        if (!known) save(item,{step:0,due:0});
        else if (!Number.isFinite(last.due) || due(item)) {
          const days = [1,3,7,21];
          const step = [0,1,2,3].includes(last.step) ? last.step : 0;
          const next = new Date();
          next.setDate(next.getDate() + days[step]);
          save(item,{step:Math.min(step + 1,3),due:next.getTime()});
        }
        i++;
        show();
      }
      function show() {
        const item = deck[i];
        if (!item) {
          review();
          page.prepend(el('p','eyebrow','Omgång klar · ' + deck.length + ' kort'));
        } else {
          const details = recall(item,true);
          const controls = el('div','actions');
          controls.append(button('Öva igen','secondary',() => grade(false,item)),
            button('Jag kunde','primary',() => grade(true,item)));
          details.append(controls);
          page.replaceChildren(el('div','eyebrow','Minneskort ' + (i+1) + ' av ' + deck.length),
            el('h1','',item.recall[0]),el('p','lead','Svara först högt eller för dig själv. Jämför sedan med modellsvaret.'),
            details,sources(item));
        }
        focus(page);
      }
      show();
    };
    page.replaceChildren(el('div','eyebrow','Repetition · Tre böcker'),
      el('h1','','Vad minns du?'),
      el('p','lead','Försök svara utan alternativ. Fel i övningar och test läggs i kön direkt. När du svarar rätt kommer kortet tillbaka efter en dag. Klarar du det igen ökar intervallet till 3, 7 och sedan 21 dagar.'),
      el('p','lead','Välj ”Öva igen” för att behålla kortet till nästa omgång. Du kan alltid öva i förväg.'));
    if (waiting.length) {
      page.append(button('Repetera nu · ' + waiting.length + ' kort','primary',() => start(waiting)));
    } else {
      const dates = sections.map(s => read(s).due).filter(Number.isFinite);
      page.append(el('p','takeaway',dates.length
        ? 'Nästa repetition ' + new Date(Math.min(...dates)).toLocaleString('sv-SE',{dateStyle:'long',timeStyle:'short'}) + '.'
        : 'Gör en kapitelövning för att starta ditt repetitionsschema.'));
    }
    page.append(el('h2','minor','Öva när du vill'),
      button('Den här boken · ' + local.length + ' kort','secondary',() => start(local)),
      button('Blanda alla tre böcker · 9 kort','secondary',
        () => start(Object.keys(books).flatMap(k => shuffle(sections.filter(s => s.code === k)).slice(0,3)))));
  }

  function render() {
    place = location.hash.slice(1);
    if (place === 'lektion') return;
    code = place.split('/')[0];
    local = sections.filter(s => s.code === code);
    const item = byKey.get(place);
    const exam = place === code + '/test';
    const repeat = place === code + '/repetition';
    shelf.replaceChildren();
    page.replaceChildren();
    if (!local.length || !(item || exam || repeat)) {
      page.append(el('h1','',place ? 'Kapitlet hittades inte' : 'Välj lärobok'));
      for (const [k,name] of Object.entries(titles)) {
        const first = sections.find(s => s.code === k);
        if (first) page.append(link(name,href(first),'under'));
      }
      page.append(link('Alla läroböcker','index.html#larobocker','under'));
      document.title = 'Läroböcker · Bankrätt';
    } else {
      document.body.dataset.book = code;
      document.title = (item?.title || (exam ? 'Kunskapstest' : 'Repetition')) + ' · ' + titles[code];
      contents();
      if (exam) test();
      else if (repeat) review();
      else chapter(item);
    }
    page.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  document.querySelector('.skip').onclick = event => {
    event.preventDefault();
    focus(page);
  };
  window.addEventListener('hashchange',render);
  window.addEventListener('pageshow', event => { if (event.persisted && shelf.firstChild) progress(); });
  render();
})();

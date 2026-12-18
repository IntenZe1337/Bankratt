'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const laws = window.bankrattLagar;
  const data = window.bankrattData = Object.create(null);
  const loads = new Map();
  const narrow = matchMedia('(max-width: 880px)');
  const small = matchMedia('(max-width: 745px)');
  const icons = {
    split:'M3 4h18v16H3z M12 4v16', pin:'M6 3h12v18l-6-4-6 4z',
    menu:'M3 6h18M3 12h18M3 18h18', list:'M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11',
    x:'M5 5l14 14M19 5L5 19', find:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
    date:'M4 5h16v16H4z M4 10h16M8 3v4m8-4v4M8 15h3', book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    link:'M10 14l4-4M7 11l-2 2a4 4 0 0 0 6 6l2-2m4-4 2-2a4 4 0 0 0-6-6l-2 2',
    note:'M20 13v7H4V4h9M10 14l1-4 8-8 3 3-8 8z', copy:'M9 8h11v13H9z M5 16H3V3h11v2',
    left:'M14 5l-7 7 7 7', right:'M10 5l7 7-7 7'
  };
  function icon(key) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    const path = document.createElementNS(svg.namespaceURI,'path');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    path.setAttribute('d',icons[key]); svg.append(path);
    return svg;
  }
  for (const e of document.querySelectorAll('[data-icon]')) e.prepend(icon(e.dataset.icon));
  function tag(name, text, cls) {
    const e = document.createElement(name);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }
  function button(text, fn, glyph, title) {
    const b = tag('button',text);
    if (glyph) b.prepend(icon(glyph));
    if (title) { b.title = title; b.setAttribute('aria-label',title); }
    b.onclick = fn;
    return b;
  }
  function anchor(label,url) {
    const a = tag('a',label);
    a.href = location.protocol==='file:' ? url.replace(/^\.\/#/,'index.html#') : url;
    if (url.startsWith('https:')) { a.target='_blank'; a.rel='noopener noreferrer'; }
    return a;
  }
  function choice(title, entries, value, change) {
    const select = tag('select');
    select.setAttribute('aria-label',title);
    select.title = title;
    for (const [k,v] of entries) select.add(new Option(v,k));
    select.value = value;
    select.onchange = () => change(select.value);
    return select;
  }
  const pressed = (b,flag) => b.setAttribute('aria-pressed',String(flag));
  const dayText = d => new Date(d+'T12:00:00Z').toLocaleDateString('sv-SE',{day:'numeric',month:'short',year:'numeric'});
  const plain = s => s.toLocaleLowerCase('sv').replace(/\s+/g,' ').trim();
  const chLabel = ch => ch === 'overgang' ? 'Övergångsbestämmelser' : ch.slice(1).replace(/(\d)([a-z])/,'$1 $2')+' kap.';
  const label = r => r.chapter === 'overgang' ? 'SFS '+r.number : chLabel(r.chapter)+' '+r.number;
  const modal = $('modal'), detail = $('detail');
  function open(title,...nodes) {
    $('modalHeading').textContent = title;
    detail.replaceChildren(...nodes);
    if (!modal.open) modal.showModal();
    detail.scrollTop = 0;
    $('dismiss').focus();
  }
  $('dismiss').onclick = () => modal.close();
  let timer;
  function notify(s) {
    $('toast').textContent = s;
    clearTimeout(timer);
    timer = setTimeout(() => $('toast').textContent='',2600);
  }
  async function copy(s) {
    try { await navigator.clipboard.writeText(s); notify('Kopierat'); }
    catch {
      const area = tag('textarea'); area.value=s; area.readOnly=true;
      open('Kopiera den markerade texten',area); area.select();
    }
  }

  // Varje ruta har en egen lag, vald bestämmelse och daterad text.
  let states=[], active=0, generation=0, hitIndex=-1, results=[], query='', filters=[];
  let tocVisible = !narrow.matches, focused=false;
  const current = () => states[active];
  const encode = s => s.slug+'/'+s.id+'@'+s.date;
  const hash = list => '#'+list.map(encode).join('~');
  const ready = slug => {
    if (!loads.has(slug)) loads.set(slug,new Promise((resolve,reject) => {
      const script = tag('script');
      script.src = 'lagar/'+slug+'.js?v='+laws[slug].hash;
      script.onload = () => data[slug] ? resolve() : reject();
      script.onerror = reject;
      document.head.append(script);
    }));
    return loads.get(slug);
  };
  function parse(part) {
    const match = /^([a-z][a-z0-9]*)(?:\/([A-Za-z0-9-]+))?(?:@(\d{4}-\d\d-\d\d))?$/.exec(part);
    if (!match || !Object.hasOwn(laws,match[1])) throw Error('Okänd lag.');
    const [,slug,id,day] = match, meta=laws[slug];
    if (day && !meta.dates.includes(day)) throw Error('Den begärda lydelsen finns inte i denna utgåva.');
    if (id && id !== 'forarbeten' && !meta.ids.includes(id)) throw Error('Lagrum saknas i den här utgåvan.');
    return {slug,id:!id || id==='forarbeten' ? meta.ids[0] : id,date:day||meta.checked};
  }
  function edition(s) {
    const doc = data[s.slug], rows=[], byId=new Map(), sections=new Map(), defs=new Map();
    const headings=new Map();
    for (const row of doc.rows) {
      if (row.headings && !row.headings.some(t=>t.startsWith('/'))) headings.set(row.id,row.headings);
      if (row.from && row.from>s.date) continue;
      const expired = row.until && row.until<=s.date;
      if (expired && !row.repeal) continue;
      const r = expired ? {...row,act:row.repeal,status:'Upphävd',text:'',expired:true,headings:[]} :
        row.from && !row.headings && headings.has(row.id) ? {...row,headings:headings.get(row.id)} : row;
      if (!sections.has(r.chapter)) sections.set(r.chapter,[]);
      sections.get(r.chapter).push(r);
      rows.push(r); byId.set(r.id,r);
    }
    for (const id of doc.definitions) {
      const text=byId.get(id)?.text || '';
      let term;
      for (const line of text.split('\n')) {
        const name = line.match(/^([\p{L} -]+):/u);
        if (name) { term=plain(name[1]); defs.set(term,{id,name:name[1],lines:[line]}); }
        else if (term && line) defs.get(term).lines.push(line);
      }
    }
    const names=[...defs.keys()].sort((a,b)=>b.length-a.length);
    const re = names.length ? new RegExp('(?<![\\p{L}\\d-])('+names.join('|')+')(?![\\p{L}\\d-])','giu') : null;
    return {doc,meta:laws[s.slug],rows,byId,sections,defs,re};
  }
  let editions=[];
  function navigate(next, index=active) {
    if (modal.open) modal.close();
    active=index;
    if (narrow.matches) tocVisible=false;
    $('result').hidden=true;
    const dest=hash(next);
    if (location.hash!==dest) {
      try {
        history.pushState(null,'',dest);
      } catch {
        location.hash=dest;
        return;
      }
    }
    render();
  }
  function go(id,i=active) {
    const sync=states.length===2 && states[0].slug===states[1].slug && $('follow').checked;
    navigate(states.map((s,n)=>n===i||sync ? {...s,id} : s),i);
  }
  function update(i,changes) {
    navigate(states.map((s,n)=>n===i ? {...s,...changes} : s),i);
  }
  function compare(i=active, date, id=states[i].id) {
    const base={...states[i],id}, second={...base,date:date||base.date};
    $('follow').checked=!!date;
    if (!date) {
      notify('Välj ett lagrum i ruta 2 via sökfältet eller innehållet.');
    }
    navigate([base,second],date ? 0 : 1);
  }
  function otherDate(r,i) {
    const prior = laws[states[i].slug].dates.filter(d=>d<(r.from||r.until));
    return r.from || r.expired ? prior.at(-1) : r.until;
  }
  async function render() {
    const run=++generation;
    if (modal.open) modal.close();
    try {
      const parts=(location.hash.slice(1)||Object.keys(laws)[0]).split('~');
      if (parts.length>2) throw Error('Länken innehåller för många läsrutor.');
      const next=parts.map(parse);
      await Promise.all(next.map(s=>ready(s.slug)));
      if (run!==generation) return;
      const old=states;
      const structureChanged=old.length!==next.length || next.some((s,i)=>s.slug!==old[i].slug || s.date!==old[i].date);
      const changed=next.findIndex((s,i)=>s.id!==old[i]?.id || s.date!==old[i]?.date);
      if (changed!==-1 && old.length===next.length && next.length===2 && next[1-changed].id===old[1-changed].id) active=changed;
      if (active>=next.length) active=0;
      states=next;
      if (structureChanged) {
        editions=states.map(edition);
        $('filter').value='';
        if (query) clearSearch();
      }
      $('reader').classList.remove('invalid');
      $('panes').classList.toggle('dual',states.length===2);
      $('comparebar').hidden=states.length===1;
      if (states.length===1) pressed($('second'),false);
      $('followLabel').hidden=states.length===1||states[0].slug!==states[1].slug;
      pressed($('compare'),states.length===2);
      const keep=[];
      states.forEach((s,i)=>{
        const pane=$('panes').children[i];
        if (!structureChanged && old[i].id===s.id && i!==active && pane) keep.push(pane);
        else keep.push(makePane(s,i));
      });
      const positions=keep.map(el=>el.querySelector('.scroll').scrollTop);
      $('panes').replaceChildren(...keep);
      activate(active);
      states.forEach((s,i)=>{
        const box=keep[i].querySelector('.scroll');
        if (positions[i]) box.scrollTop=positions[i];
        else position(box,s.id);
      });
      if (parts[0].endsWith('/forarbeten')) works();
      if (old.length && !modal.open) $('panes').children[active].querySelector('.selected')?.focus({preventScroll:true});
    } catch (error) {
      if (run!==generation) return;
      states=[]; editions=[];
      $('reader').classList.add('invalid');
      $('panes').replaceChildren(tag('p',error?.message||'Kunde inte hämta lagtexten. Försök igen.'),anchor('Till rättskällorna','./#rattskallor'));
      console.error(error);
    }
  }
  function position(box,id) {
    const article = box.querySelector('[data-id="'+id+'"]');
    if (!article) return;
    if (!box.clientHeight) { box.dataset.pending = id; return; }
    delete box.dataset.pending;
    box.scrollTop=0;
    if (article!==box.querySelector('article')) box.scrollTop=article.getBoundingClientRect().top-box.getBoundingClientRect().top-6;
  }
  function activate(i) {
    active=i;
    const s=current(), ed=editions[i], r=ed.byId.get(s.id);
    document.title=label(r)+' '+ed.meta.abbr+' · Bankrätt';
    $('lawname').textContent=ed.meta.name;
    $('series').textContent='Svenska författningar · '+ed.meta.abbr;
    $('review').textContent='Svenska · Kontrollerad '+dayText(ed.meta.checked)+' · Ändrad t.o.m. SFS '+ed.meta.version;
    $('query').placeholder=states.length>1 ? ($('both').checked?'Sök i båda rutorna':'Sök i ruta '+(i+1)) : 'Sök i '+ed.meta.abbr+' · '+ed.meta.example;
    $('tocname').textContent=states.length===2?'Innehåll · Ruta '+(i+1):'Innehåll';
    [...$('panes').children].forEach((el,n)=>{
      el.classList.toggle('active',n===i);
      el.querySelector('.scroll').id=n===i?'lagtext':'lagtext-'+n;
      pressed($(n?'second':'first'),n===i);
    });
    showPending();
    syncToc(); drawToc();
  }
  function showPending() {
    for (const box of $('panes').querySelectorAll('[data-pending]')) {
      if (box.clientHeight) position(box,box.dataset.pending);
    }
  }
  small.onchange=showPending;
  function syncToc() {
    $('contents').hidden=!tocVisible;
    $('toggle').setAttribute('aria-expanded',String(tocVisible));
    $('desk').classList.toggle('toc',tocVisible);
  }
  function drawToc() {
    const s=current(), ed=editions[active], visible=ed.byId.get(s.id).chapter;
    const list=$('chapters'), filter=plain($('filter').value);
    list.replaceChildren();
    for (const [ch,rows] of ed.sections) {
      const title=ed.doc.chapters[ch], cap=chLabel(ch);
      const items=plain(title).includes(filter)?rows:rows.filter(r=>plain(label(r)+' '+(r.headings||[]).join(' ')).includes(filter));
      if (!items.length) continue;
      const group=tag('details'), summary=tag('summary');
      group.open=ch===visible || !!filter;
      if (ch===visible) group.className='here';
      if (ch==='overgang') summary.append(title);
      else summary.append(tag('b',cap),tag('span',title.slice(cap.length).trim()));
      const links=tag('div',null,'numbers');
      for (const r of items) {
        const title=(r.headings||[]).at(-1);
        if (title) links.append(tag('p',title));
        const link=anchor(r.number,hash(states.map((state,n)=>n===active?{...state,id:r.id}:state)));
        link.title=label(r)+' · '+(r.status||r.text.slice(0,100));
        if (r.id===s.id) link.setAttribute('aria-current','location');
        if (r.status) link.className='expired';
        link.onclick=e=>{ if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {e.preventDefault(); go(r.id);} };
        links.append(link);
      }
      group.append(summary,links); list.append(group);
    }
    if (!list.children.length) list.append(tag('p','Ingen rubrik matchar filtret.'));
    const selected=list.querySelector('[aria-current]');
    if (selected && !filter) {
      const start=list.querySelector('.here').offsetTop-list.offsetTop;
      list.scrollTop=Math.max(0,start-50,selected.getBoundingClientRect().bottom-list.getBoundingClientRect().bottom+24);
    }
  }
  $('filter').oninput=drawToc;
  $('toggle').onclick=()=>{tocVisible=!tocVisible;syncToc();if(tocVisible){ drawToc(); $('filter').focus(); }};
  $('hide').onclick=()=>{tocVisible=false;syncToc();$('toggle').focus();};
  narrow.onchange=()=>{tocVisible=!narrow.matches; syncToc();};
  $('compare').onclick=()=>states.length===1?compare():$('single').click();
  $('single').onclick=()=>navigate([states[0]],0);
  $('first').onclick=()=>activate(0);
  $('second').onclick=()=>activate(1);
  $('both').onchange=()=>{activate(active); if ($('query').value) search();};
  $('follow').onchange=()=>{if ($('follow').checked) go(current().id);};
  $('layout').onclick=()=>{const stack=$('panes').classList.toggle('stack'); $('layout').textContent=stack?'Kolumner':'Stapla';};

  function makePane(s,i) {
    const ed=editions[i], r=ed.byId.get(s.id), title=ed.doc.chapters[r.chapter];
    const section=tag('section',null,'pane'), bar=tag('div',null,'panehead');
    section.setAttribute('aria-label','Ruta '+(i+1)+' · '+ed.meta.abbr);
    function selectPane() { if (i!==active) activate(i); }
    section.addEventListener('pointerdown',selectPane);
    section.addEventListener('focusin',selectPane);
    if (Object.keys(laws).length>1) bar.append(choice('Lag i ruta '+(i+1),Object.values(laws).map(m=>[m.slug,m.abbr]),s.slug,
      slug=>update(i,parse(slug))));
    const caption=tag('div',null,'captionline');
    if (states.length===2) caption.append(tag('span','Ruta '+(i+1)+' · '+ed.meta.abbr));
    caption.append(tag('h2',title));
    const version=choice('Lydelse i ruta '+(i+1),ed.meta.dates.map(day=>[day,dayText(day)]),s.date,date=>update(i,{date}));
    const prev=button('',()=>adjacent(-1),'left','Föregående kapitel');
    const next=button('',()=>adjacent(1),'right','Nästa kapitel');
    const chapters=[...ed.sections.keys()], idx=chapters.indexOf(r.chapter);
    function adjacent(step) { go(ed.sections.get(chapters[idx+step])[0].id,i); }
    prev.disabled=idx===0; next.disabled=idx===chapters.length-1;
    const group=tag('div',null,'versions');
    group.append(version,prev,next);
    bar.append(caption,group);
    const box=tag('div',null,'scroll');
    box.tabIndex=0;
    box.setAttribute('role','region'); box.setAttribute('aria-label',title);
    if (s.date!==ed.meta.checked) {
      const strip=tag('div','Beslutade ändringar t.o.m. '+dayText(s.date)+' enligt underlaget den '+dayText(ed.meta.checked)+'.','warning');
      bar.classList.add('future');
      bar.append(strip);
    }
    const body=tag('div',null,'reading');
    for (const item of ed.sections.get(r.chapter)) body.append(article(item,i));
    const jump=tag('div',null,'next');
    if (!next.disabled) jump.append(button('Nästa • '+ed.doc.chapters[chapters[idx+1]],()=>adjacent(1),'right'));
    body.append(jump); box.append(body); section.append(bar,box);
    return section;
  }
  function article(r,i) {
    const s=states[i],ed=editions[i], meta=ed.meta, ref=label(r)+' '+meta.abbr;
    const el=tag('article');
    el.dataset.id=r.id;
    el.setAttribute('aria-label',ref);
    if (s.id===r.id) { el.className='selected'; el.tabIndex=-1; }
    const h=tag('div',null,'arthead');
    const heading=tag('h3');
    heading.append(tag('span',r.number));
    if (r.headings?.length) heading.append(' '+r.headings.at(-1));
    const key={...s,id:r.id}, tools=tag('div',null,'mini');
    const pin=button('',()=>bookmark(key,pin),'pin','Bokmärke för '+ref);
    pressed(pin,!!read(key).star);
    const note=button('',()=>edit(key,r,note),'note','Anteckning till '+ref);
    pressed(note,!!read(key).note);
    tools.append(pin,note,button('',()=>copy(new URL(hash([key]),location.href).href),'link','Kopiera direktlänk till '+ref));
    if (r.text && !r.status) tools.append(button('',()=>copy(ref+' ('+s.date+')\n\n'+r.text+'\n\n'+sourceLink(ed,r)),'copy','Kopiera lagtext med källa'));
    h.append(heading,tools); el.append(h);
    if (r.until || r.from) {
      const date=otherDate(r,i);
      const notice=tag('div',null,'dateflag');
      const status=r.expired?'Upphävd den '+dayText(r.until)+' genom SFS '+r.repeal :
        r.until ? 'Upphör att gälla den '+dayText(r.until) : 'Träder i kraft den '+dayText(r.from);
      notice.append(tag('strong',status),button('Jämför lydelser',()=>compare(i,date,r.id),'split'));
      el.append(notice);
    } else if (r.status) el.append(tag('p',r.status,'statusline'));
    if (r.text) {
      const body=tag('div',null,'lawtext');
      for (const paragraph of r.text.split(/\n{2,}/)) {
        const p=tag('p');
        for (const line of paragraph.split('\n')) {
          const lineNode=tag('span',null,'line');
          if (/^(\d+\.|[a-z]\)|[–-]) /.test(line)) lineNode.classList.add('point');
          if (ed.doc.definitions.includes(r.id) && /^[\p{L} -]+:/u.test(line)) {
            const t=line.indexOf(':')+1;
            lineNode.append(tag('strong',line.slice(0,t)));
            marked(lineNode,line.slice(t));
          } else fillLine(lineNode,line,r,i);
          p.append(lineNode,document.createTextNode('\n'));
        }
        body.append(p);
      }
      el.append(body);
    }
    const links=tag('div',null,'citations');
    links.append(button('Källor och förarbeten',()=>sources(r,i),'book'));
    for (const [name,url] of ed.doc.related[r.id]||[]) links.append(anchor(name,url));
    const targets=ed.doc.references[r.id]?.filter(([phrase])=>r.text.includes(phrase))||[];
    if (targets.length) links.append(button('Hänvisningar ('+targets.length+')',()=>{
      const list=tag('div',null,'options');
      for (const [,id] of targets) {
        const target=ed.byId.get(id);
        const row=tag('div',null,'refrow');
        row.append(button(label(target),()=>go(id,i),'book'),
          button('Visa intill',()=>{ $('follow').checked=false; navigate([key,{...key,id}],1); },'split'));
        list.append(row,tag('p',target.status||target.text.slice(0,164)+(target.text.length>164?'…':'')));
      }
      open('Hänvisningar i '+label(r),tag('p','Urval av hänvisningar inom '+ed.meta.abbr+'.'),list);
    },'link'));
    el.append(links);
    return el;
  }
  function marked(parent,text) {
    if (!filters.length) { parent.append(text); return; }
    const pattern=new RegExp('('+filters.map(t=>t.replace(/[.*+?^\x24{}()|[\]\\]/g,'\\$&')).join('|')+')','ig');
    text.split(pattern).forEach((value,k)=>parent.append(k%2?tag('mark',value):value));
  }
  function fillLine(parent,line,r,i) {
    const ed=editions[i];
    if (!ed.re || ed.doc.definitions.includes(r.id) || r.status) return marked(parent,line);
    let from=0;
    for (const match of line.matchAll(ed.re)) {
      const def=ed.defs.get(plain(match[0]));
      marked(parent,line.slice(from,match.index));
      const b=button('',()=>definition(def,i));
      b.className='term'; b.title=def.lines.join('\n');
      b.setAttribute('aria-label',match[0]+', visa definition');
      marked(b,match[0]); parent.append(b);
      from=match.index+match[0].length;
    }
    marked(parent,line.slice(from));
  }
  function definition(def,i) {
    const r=editions[i].byId.get(def.id);
    open(def.name,tag('p',def.lines.join('\n'),'quote'),button('Läs '+label(r)+' '+editions[i].meta.abbr,()=>go(def.id,i),'book'),
      button('Visa i andra rutan',()=>{ $('follow').checked=false; navigate([states[i],{...states[i],id:def.id}],1); },'split'));
  }
  function glossary() {
    const list=tag('div',null,'options'), i=active;
    for (const def of editions[i].defs.values()) list.append(button(def.name,()=>definition(def,i)));
    open('Definitioner i '+editions[i].meta.abbr,list);
  }
  function sourceLink(ed,r) {
    return ed.meta.url+'#'+(r.chapter==='overgang'?'overgang':r.id);
  }
  function actBlock(ed,act) {
    const {records,links}=ed.doc, entry=records[act];
    const group=tag('section',null,'sourceblock');
    group.append(links[act]?anchor('SFS '+act,links[act]):tag('strong','SFS '+act));
    if (entry.start) group.append(tag('p','Ikraftträdande enligt registret · '+entry.start));
    if (entry.works) {
      const text=tag('p');
      const [bills,...rest]=entry.works.split(/(?=, bet\. )/i);
      for (const bit of bills.split(/(\d{4}\/\d{2}:\d+)/)) text.append(links[bit]?anchor(bit,links[bit]):bit);
      text.append(rest.join(''));
      group.append(text);
    }
    const trans=ed.byId.get('T'+act.replace(':','-'));
    if (trans) group.append(button('Övergångsbestämmelser',()=>go(trans.id,editions.indexOf(ed))));
    return group;
  }
  function sources(r,i) {
    const ed=editions[i];
    const info=tag('div');
    info.append(tag('p',ed.meta.name+' · Svenska · '+dayText(states[i].date)),anchor('Öppna hos riksdagen ↗',sourceLink(ed,r)));
    for (const heading of r.headings||[]) if (heading.startsWith('/')) info.append(tag('p',heading,'source-note'));
    if (r.notice) info.append(tag('p',r.notice,'source-note'));
    info.append(tag('h3',r.act?'SFS och förarbeten':'Grundförfattning och förarbeten'));
    info.append(tag('p',r.act?'Förarbetena gäller hela den angivna författningen.':'Paragrafen saknar avslutande ändringsnot. Här visas grundförfattningens förarbeten.'));
    const acts=new Set([r.act||ed.meta.sfs]);
    if (r.repeal) acts.add(r.repeal);
    for (const version of ed.doc.rows.filter(v=>v.id===r.id && v.from && v.act)) acts.add(version.act);
    for (const act of acts) info.append(actBlock(ed,act));
    info.append(anchor('Regeringskansliets ändringsregister ↗',ed.doc.register));
    open(label(r)+' '+ed.meta.abbr,info);
  }
  function works() {
    const ed=editions[active], input=tag('input'), list=tag('div');
    input.type='search'; input.placeholder='Sök på SFS eller proposition';
    input.setAttribute('aria-label',input.placeholder);
    input.oninput=()=>{
      list.replaceChildren();
      for (const key of Object.keys(ed.doc.records).reverse()) {
        if (plain(key+' '+ed.doc.records[key].works).includes(plain(input.value))) list.append(actBlock(ed,key));
      }
      if (!list.children.length) list.append('Ingen träff.');
    };
    input.oninput();
    open('Förarbeten · '+ed.meta.abbr,tag('p','Grundförfattningen och ändringarna enligt Regeringskansliets register. Uppgifterna gäller respektive författning som helhet.'),anchor('Öppna ändringsregistret ↗',ed.doc.register),input,list);
  }
  function changes() {
    const ed=editions[active], s=current(), list=tag('div',null,'options');
    for (const day of ed.meta.dates.slice(1)) {
      list.append(tag('h3',dayText(day)));
      for (const row of ed.doc.rows.filter(r=>r.until===day)) {
        const after=ed.doc.rows.find(r=>r.id===row.id && r.from===day);
        const description=label(row)+(after?' · Ny lydelse · '+after.act:' · Upphävs · '+row.repeal);
        list.append(button(description,()=>{
          $('follow').checked=true;
          navigate([{...s,id:row.id,date:ed.meta.checked},{...s,id:row.id,date:day}],0);
        },'split'));
      }
    }
    open('Beslutade ändringar',tag('p','Välj en bestämmelse för att jämföra med lydelsen den '+dayText(ed.meta.checked)+'. Kontrollera alltid övergångsbestämmelserna.'),list);
  }
  $('changes').onclick=changes;
  $('works').onclick=works;
  $('info').onclick=()=>{
    const ed=editions[active];
    open('Om källorna',tag('h3',ed.meta.name),tag('p',$('review').textContent),
      tag('p','Bankrätt är en fristående lästjänst. Lagtexten bygger på Regeringskansliets och riksdagens konsoliderade text. Radbrytningar och avstavningar har anpassats för skärm.'),
      tag('p','Datumvalen visar den kontrollerade texten samt beslutade ändringar i samma underlag. Senare lagstiftning kan ändra utfallet. Övergångsbestämmelser kan göra äldre regler tillämpliga.'),
      anchor('Riksdagens lagtext ↗',ed.meta.url),anchor('Regeringskansliets fulltext ↗',ed.doc.full),
      anchor('Ändringsregistret ↗',ed.doc.register),anchor('Svensk författningssamling ↗','https://svenskforfattningssamling.se/'));
  };

  // Sökresultat lagras endast i den öppna fliken.
  function clearSearch() {
    results=[]; query=''; filters=[]; hitIndex=-1;
    $('repeat').hidden=true; $('result').hidden=true; $('query').value='';
    for (const mark of $('panes').querySelectorAll('mark')) mark.replaceWith(mark.textContent);
  }
  function search() {
    query=plain($('query').value);
    if (!query) {clearSearch();return;}
    hitIndex=-1;results=[];
    filters=Array.from(query.matchAll(/"([^"]+)"|([^\s"]+)/g),m=>m[1]||m[2]);
    for (let i=0;i<states.length;i++) {
      if (i!==active && !$('both').checked) continue;
      const ed=editions[i];
      const direct=window.bankrattUppslag(query,states[i].slug)[0]?.[3];
      const short=query.match(/^(\d+\s*[a-z]?)\s*§$/);
      if (short) {
        const ch=ed.byId.get(states[i].id).chapter;
        const id=ch+'P'+short[1].replace(/\s/g,'');
        if (ed.byId.has(id)) results.push({i,r:ed.byId.get(id)});
        continue;
      }
      if (direct) {results.push({i,r:ed.byId.get(direct)}); continue;}
      if (!filters.length || /^(?:[a-z]+ *)?\d+ *[a-z]? *(?:kap\.?|:|\.) *\d+ *[a-z]? *§?(?: *[a-z]+)?$/.test(query) && !/^\d{4}:/.test(query)) continue;
      for (const r of ed.rows) {
        const hay=plain([label(r),r.text,...(r.headings||[]),r.act||'',r.status||''].join(' '));
        if (filters.every(t=>hay.includes(t))) results.push({i,r});
      }
    }
    const list=$('list');
    list.replaceChildren();
    $('count').textContent=results.length ? results.length+(results.length===1?' träff':' träffar')+' · F3 för nästa' : 'Ingen träff';
    results.forEach(({i,r},n)=>{
      const b=button('',()=>jump(n));
      const extra=states.length===2?' · Ruta '+(i+1):'';
      b.append(tag('strong',label(r)+' '+editions[i].meta.abbr+extra));
      const start=Math.max(0,plain(r.text).indexOf(filters[0])-42);
      const desc=tag('span');
      marked(desc,(start?'…':'')+(r.status||r.text.slice(start,start+135)));
      b.append(desc);list.append(b);
    });
    $('repeat').hidden=!results.length; $('repeat').textContent='Träffar ('+results.length+')';
    $('result').hidden=false; list.scrollTop=0;
  }
  function jump(n) {
    if (!results.length) return;
    hitIndex=(n+results.length)%results.length;
    const {i,r}=results[hitIndex];
    $('repeat').textContent=(hitIndex+1)+' av '+results.length;
    go(r.id,i);
  }
  $('query').oninput=search;
  $('query').form.onsubmit=e=>{e.preventDefault();search();if(results.length===1) jump(0);else $('list').firstElementChild?.focus();};
  $('repeat').onclick=()=>{$('result').hidden=false; ($('list').children[hitIndex]||$('list').firstElementChild)?.focus();};
  $('result').querySelector('button').onclick=()=>{$('result').hidden=true;$('query').focus();};
  document.addEventListener('pointerdown',e=>{if (!e.target.closest('.finder,#repeat')) $('result').hidden=true;});
  $('query').onfocus=()=>{if(query) search();};

  // Spara bara uttryckligen valda uppgifter, med lag och version i nyckeln.
  const keyOf = s => 'fmr:lagar:v1:'+encode(s);
  function read(s) {
    try {return JSON.parse(localStorage.getItem(keyOf(s)))||{};} catch {return {};}
  }
  function store(s,entry) {
    try {
      if (entry.note || entry.star) localStorage.setItem(keyOf(s),JSON.stringify(entry));
      else localStorage.removeItem(keyOf(s));
      return true;
    } catch { notify('Webbläsaren tillåter inte att uppgiften sparas.');return false; }
  }
  function bookmark(key,b) {
    const item=read(key);
    item.star=!item.star;
    if (store(key,item)) {pressed(b,item.star);notify(item.star?'Bokmärke sparat':'Bokmärke borttaget');}
  }
  function edit(key,r,b) {
    const area=tag('textarea');
    area.value=read(key).note||'';
    area.setAttribute('aria-label','Anteckning');
    const save=button('Spara',()=>{
      if (!store(key,{...read(key),note:area.value.trim()})) return;
      pressed(b,!!area.value.trim());modal.close();notify('Anteckningen har uppdaterats.');
    });
    open('Anteckning · '+label(r)+' '+laws[key.slug].abbr,
      tag('p','Sparas i den här webbläsaren för '+dayText(key.date)+'. Skriv inga skyddade uppgifter. Töm fältet och spara för att ta bort anteckningen.'),area,save);
    area.focus();
  }
  function saved() {
    const rows=[],list=tag('div',null,'options');
    try {
      for (const key of Object.keys(localStorage).filter(k=>k.startsWith('fmr:lagar:v1:')).sort()) {
        const id=key.slice('fmr:lagar:v1:'.length);
        const item=JSON.parse(localStorage.getItem(key));
        rows.push({id,...item});
        try {
          const s=parse(id);
          const title=s.id[0]==='T'?'SFS '+s.id.slice(1).replace('-',':'):s.id.replace(/^K(\d+[a-z]?)P(\d+[a-z]?)$/,'$1 kap. $2 §').replace(/(\d)([a-z])/g,'$1 $2');
          const line=button(title+' '+laws[s.slug].abbr+' · '+dayText(s.date),()=>navigate([s],0),item.star?'pin':'note');
          list.append(line);
        } catch { list.append(tag('p',id+' · Äldre utgåva')); }
        if (item.note) list.append(tag('p',item.note,'quote'));
      }
    } catch {list.append(tag('p','Kunde inte läsa lokal lagring.'));}
    if (!rows.length) list.append(tag('p','Bokmärken och anteckningar visas här när du har sparat dem i en lag.'));
    else list.append(button('Hämta sparade uppgifter',()=>{
      const u=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}));
      const link=anchor('',u);link.download='Bankratt-sparat.json';link.click();setTimeout(()=>URL.revokeObjectURL(u),5000);
    }));
    open('Sparat i webbläsaren',list);
  }
  $('saved').onclick=saved;
  function readingMode() {
    focused=!focused;
    document.body.classList.toggle('focusmode',focused);
    tocVisible=!focused&&!narrow.matches;syncToc();
    $('menu').title=focused?'Lämna läsläge (Alt+L)':'Läsmeny';
    modal.close();
  }
  $('menu').onclick=()=>{
    const ed=editions[active], controls=tag('div',null,'options');
    controls.append(button(focused?'Lämna läsläge · Alt+L':'Läsläge · Alt+L',readingMode,'book'),
      button('Kopiera länk till vyn',()=>{modal.close();copy(new URL(hash(states),location.href).href);},'link'),
      button('Ändringar',changes,'date'),button('Förarbeten',works,'book'));
    if (ed.defs.size) controls.append(button('Definitioner',glossary,'list'));
    if (ed.sections.has('overgang')) controls.append(button('Övergångsbestämmelser',()=>go(ed.sections.get('overgang')[0].id),'list'));
    controls.append(button('Bokmärken och anteckningar',saved,'pin'),
      button('Källor och versioner',$('info').onclick,'book'),
      button('Skriv ut kapitlet',()=>{modal.close();window.print();}));
    open('Läsmeny',controls,tag('p','Tryck / för att söka. Skriv kapitel och paragraf eller ange en exakt fras inom citattecken. F3 och Skift+F3 bläddrar mellan träffarna. Understrukna ord med prickad linje visar lagens definition.'));
  };
  document.addEventListener('keydown',e=>{
    if (modal.open || !states.length) return;
    if (e.key==='Escape') {
      if (!$('result').hidden) {$('query').focus();$('result').hidden=true;}
      else if (tocVisible&&narrow.matches) $('hide').click();
      else if (focused) readingMode();
    }
    if (e.key==='F3' && results.length) {e.preventDefault();jump(e.shiftKey?(hitIndex<0?-1:hitIndex-1):hitIndex+1);}
    if (e.altKey && e.key.toLowerCase()==='l') {e.preventDefault();readingMode();}
    if (e.key==='/' && !e.target.closest('input,textarea,select') && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();$('query').focus();$('query').select();
    }
    if (['ArrowDown','ArrowUp'].includes(e.key) && e.target.closest('.finder') && !$('result').hidden) {
      e.preventDefault();
      const items=Array.from($('list').children),idx=items.indexOf(e.target);
      (items[idx+(e.key==='ArrowDown'?1:-1)]||$('query')).focus();
    }
  });
  document.querySelector('.skip').onclick=e=>{e.preventDefault();$('lagtext')?.focus();};
  window.addEventListener('hashchange',render);
  render();
})();

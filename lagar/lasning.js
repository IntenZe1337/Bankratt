'use strict';
(() => {
  if ('scrollRestoration' in history) history.scrollRestoration='manual';
  const $ = id => document.getElementById(id);
  const laws = window.bankrattLagar;
  const data = window.bankrattData = Object.create(null);
  const loads = new Map();
  const narrow = matchMedia('(max-width: 880px)');
  const small = matchMedia('(max-width: 745px)');
  const icons = {
    comment:'M7 18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-7l-5 4zM7 8h10M7 12h7',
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
  const dayText = d => new Date(d+'T12:00:00Z').toLocaleDateString('sv-SE',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
  const plain = s => s.toLocaleLowerCase('sv').replace(/\s+/g,' ').trim();
  const chLabel = ch => ch.startsWith('K') ? ch.slice(1).replace(/(\d)([a-z])/,'$1 $2')+' kap.' : '';
  const label = r => r.chapter==='overgang' ? 'SFS '+r.number : [chLabel(r.chapter),r.number].filter(Boolean).join(' ');
  const shortLabel = id => id.startsWith('P') ? id.slice(1)+' §' : id.replace(/^K/,'').replace('P',':');
  const modal = $('modal'), detail = $('detail');
  function open(title,...nodes) {
    hidePeek();modal.querySelector('.ref-preview')?.close();modal.classList.remove('wide');
    $('faqShortcut')?.remove();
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
  const encode = s => s.slug+'/'+s.id+(s.level?'!'+s.level:'')+'@'+s.date;
  const hash = list => '#'+list.map(encode).join('~');
  const ready = slug => {
    const meta=laws[slug];
    function script(url) {
      return new Promise(resolve=>{
        const el=tag('script');
        el.src=url;
        el.onload=()=>resolve(true);
        el.onerror=()=>{el.remove();resolve(false);};
        document.head.append(el);
      });
    }
    if (!loads.has(slug)) loads.set(slug,(async()=>{
      const main='lagar/'+slug+'.js?v='+meta.hash;
      const archive='lagar/'+slug+'.kallor.js?v='+meta.hash+'-202612190219';
      async function load(url) { if (!await script(url)) await script(url+'&retry=1'); }
      // Länkar till andra rättskällor. Lagtexten kan läsas även om filen inte går att hämta.
      const links='lagar/hanvisningar.js?v=20261225190000';
      const cited='lagar/forarbeten.js?v=20261225190000';
      await Promise.all([load(main),meta.historyOnly&&load(archive),!window.bankrattHanvisningar&&load(links),
        !window.bankrattForarbeten&&load(cited)]);
      if (!data[slug]) throw Error('Kunde inte hämta lagtexten. Ladda om sidan eller öppna originalet.');
    })());
    return loads.get(slug).catch(e=>{loads.delete(slug);throw e;});
  };
  function parse(part) {
    const match = /^([a-z][a-z0-9]*)(?:\/([A-Za-z0-9-]+)(?:!([sd][0-9a-z]+))?)?(?:@(\d{4}-\d\d-\d\d))?$/.exec(part);
    if (!match || !Object.hasOwn(laws,match[1])) throw Error('Okänd lag.');
    const [,slug,id,level,day] = match, meta=laws[slug];
    if (day && !meta.dates.includes(day)) throw Error('Den begärda lydelsen finns inte i denna utgåva.');
    if (id && id !== 'forarbeten' && !meta.ids.includes(id)) throw Error('Lagrum saknas i den här utgåvan.');
    return {slug,level,id:!id || id==='forarbeten' ? meta.ids[0] : id,date:day||window.bankrattDatum(meta)};
  }
  // Rubriken står på lydelsen där den infördes. Beslutade rubrikändringar är märkta.
  function rubrics(row,date) {
    const list=[],all=row.headings||[];
    for (let i=0;i<all.length;i++) {
      const mark=/^\/Rubriken (upphör att gälla|träder i kraft) [UI]:(\d{4}-\d\d-\d\d)/.exec(all[i]);
      if (!mark || mark[2]>date) list.push(all[i]);
      else if (mark[1]==='upphör att gälla') i++;
    }
    return list;
  }
  function edition(s) {
    const source=data[s.slug], doc={...source,chapters:{...source.chapters}};
    const rows=[], byId=new Map(), sections=new Map(), defs=new Map();
    let section='lag';
    const headings=new Map();
    for (const row of doc.rows) {
      const pending=row.from && row.from>s.date;
      if (row.headings && !pending) headings.set(row.id,rubrics(row,s.date));
      if (pending && (byId.has(row.id)||doc.rows.some(other=>other.id===row.id&&
        (!other.from||other.from<row.from)))) continue;
      const expired = row.until && row.until<=s.date;
      // En upphävd paragraf kan senare ha ersatts av en ny med samma nummer.
      if (expired && (!row.repeal || doc.rows.some(other=>other.id===row.id &&
        other.from>=row.until && other.from<=s.date))) continue;
      let r = pending ? {...row,status:'Ännu inte i kraft',pending:true,text:'',headings:[]} :
        expired ? {...row,act:row.repeal,status:'Upphävd',text:'',expired:true,headings:[]} :
        headings.has(row.id) ? {...row,headings:headings.get(row.id)} : row;
      // I en lag utan kapitel inleder en överrubrik och en underrubrik ett avsnitt.
      // Använd rubriken i navigeringen, behåll paragrafens SFS-ankare och nummer.
      if (r.chapter==='lag') {
        if (r.headings?.length===2) {
          section='lag-'+r.id;
          doc.chapters[section]=r.headings[0];
        }
        r={...r,chapter:section};
      }
      if (!sections.has(r.chapter)) sections.set(r.chapter,[]);
      sections.get(r.chapter).push(r);
      rows.push(r); byId.set(r.id,r);
    }
    for (const id of doc.definitions) {
      const text=byId.get(id)?.text || '';
      let term,count=0;
      for (const line of text.split('\n')) {
        const name = line.match(/^([\p{L} -]+):/u);
        if (name) { term=plain(name[1]); defs.set(term,{id,name:name[1],lines:[line],level:'d'+(++count),scope:doc.definitionScopes?.[term]}); }
        else if (term && line) defs.get(term).lines.push(line);
      }
    }
    for (const id of doc.definitionRows||[]) {
      const row=byId.get(id);
      for (const [j,block] of (row?.text.split('\n\n')||[]).entries()) {
        const name=block.match(/^Med ([\p{L} -]+) avses /u)?.[1];
        if (name) defs.set(plain(name),{id,name,lines:[block],level:'s'+(j+1)});
      }
    }
    const forms=new Map(defs);
    for (const [word,def] of defs) {
      for (const form of doc.forms?.[word]||[]) {
        if (!forms.has(form)) forms.set(form,def);
        else if (forms.get(form)!==def) forms.set(form,null);
      }
    }
    const names=[...forms.keys()].filter(k=>forms.get(k)).sort((a,b)=>b.length-a.length)
      .map(t=>t.replace(/[.*+?^\x24{}()|[\]\\]/g,'\\$&'));
    const re = names.length ? new RegExp('(?<![\\p{L}\\d-])('+names.join('|')+')(?![\\p{L}\\d-])','giu') : null;
    const archive=window.bankrattKallor?.[s.slug];
    return {doc,meta:laws[s.slug],rows,byId,sections,defs,forms,re,
      archive:archive && archive.checksum===doc.checksum ? archive : null};
  }
  let editions=[];
  function positionOf(box) {
    if (!box?.clientHeight) return box?.dataset.restore;
    const top=box.getBoundingClientRect().top;
    const article=[...box.querySelectorAll('article')].find(a=>a.getBoundingClientRect().bottom>top+12);
    if (!article) return;
    return JSON.stringify([article.dataset.id,article.getBoundingClientRect().top-top]);
  }
  function remember() {
    if (!states.length) return;
    const offsets=[...$('panes').querySelectorAll('.scroll')].map(positionOf);
    try { history.replaceState({view:hash(states),active,offsets},''); } catch {}
  }
  window.addEventListener('pagehide',remember);
  function navigate(next, index=active) {
    remember();
    if (modal.open) modal.close();
    active=index;
    if (narrow.matches) tocVisible=false;
    $('result').hidden=true;
    $('suggestions').hidden=true;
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
  function go(id,i=active,level='') {
    const sync=states.length===2 && states[0].slug===states[1].slug && $('follow').checked;
    navigate(states.map((s,n)=>n===i||sync ? {...s,id,level:n===i?level:''} : s),i);
  }
  function update(i,changes) {
    navigate(states.map((s,n)=>n===i ? {...s,level:'',...changes} : s),i);
  }
  function compare(i=active, date, id=states[i].id) {
    const base={...states[i],id,level:''}, second={...base,date:date||base.date};
    $('follow').checked=!!date;
    if (!date) {
      notify('Välj ett lagrum i ruta 2 via sökfältet eller innehållet.');
    }
    navigate([base,second],date ? 0 : 1);
  }
  function otherDate(r,i) {
    const prior = laws[states[i].slug].dates.filter(d=>d<(r.from||r.until));
    return r.pending ? r.from : (r.from || r.expired ? prior.at(-1) : r.until);
  }
  async function render() {
    hidePeek();
    const run=++generation;
    if (modal.open) modal.close();
    try {
      const dest=location.hash.slice(1)||Object.keys(laws)[0];
      const arch=dest.match(/:S(\d{4})-(\d+)$/);
      const event=arch?arch[1]+':'+arch[2]:'';
      const till=dest.match(/:D(\d{4}-\d\d-\d\d)$/);
      const route=arch||till?dest.slice(0,(arch||till).index):dest;
      const historic=(arch||till) && route.match(/^([a-z][a-z0-9]*)\/forarbeten:((?:K\d+[a-z]?)?P\d+[a-z]?)$/);
      if (till) {
        const day=till[1];
        if (!historic || day.startsWith('0000') || Number.isNaN(Date.parse(day)) || new Date(day).toISOString().slice(0,10)!==day)
          throw Error('Ogiltigt datum eller arkivmål.');
      }
      const parts=historic?[historic[1]+'/forarbeten']:route.split('~');
      if (parts.length>2) throw Error('Länken innehåller för många läsrutor.');
      const next=parts.map(parse);
      await Promise.all(next.map(s=>ready(s.slug)));
      if (run!==generation) return;
      const old=states, origins=[...$('panes').querySelectorAll('.scroll')].map(positionOf);
      const fresh=!old.length && performance.getEntriesByType('navigation')[0]?.type==='reload';
      const back=!fresh && history.state?.view===hash(next) ? history.state : null;
      const structureChanged=old.length!==next.length || next.some((s,i)=>s.slug!==old[i].slug || s.date!==old[i].date);
      const changed=next.findIndex((s,i)=>!old[i] || encode(s)!==encode(old[i]));
      if (changed!==-1 && old.length===next.length && next.length===2 && next[1-changed].id===old[1-changed].id) active=changed;
      if (back) active=back.active;
      if (active>=next.length) active=0;
      states=next;
      if (structureChanged) {
        editions=states.map(edition);
        $('filter').value='';
        $('jumpbox').value='';
        $('suggestions').hidden=true;
        if (query) clearSearch();
      }
      for (const [i,s] of states.entries()) {
        const row=editions[i].byId.get(s.id);
        if (!row || (s.level && !window.bankrattNivaer(row).some(p=>p.id===s.level)))
          throw Error('Den begärda delen finns inte i den valda lydelsen. Kontrollera originalet.');
      }
      $('reader').classList.remove('invalid');
      $('panes').classList.toggle('dual',states.length===2);
      $('comparebar').hidden=states.length===1;
      if (states.length===1) pressed($('second'),false);
      $('followLabel').hidden=states.length===1||states[0].slug!==states[1].slug;
      pressed($('compare'),states.length===2);
      const offsets=states.map((s,i)=>{
        if (back) return back.offsets[i]||undefined;
        if (old[i] && encode(old[i])===encode(s) && (i!==active || structureChanged))
          return origins[i];
      });
      const keep=states.map(makePane);
      $('panes').replaceChildren(...keep);
      activate(active);
      for (const control of document.querySelectorAll('.tools form :disabled')) control.disabled=false;
      states.forEach((s,i)=>{
        const box=keep[i].querySelector('.scroll');
        if (offsets[i]!==undefined) box.dataset.restore=offsets[i];
        position(box,s.id);
      });
      const settle=()=> {
        if (generation!==run) return;
        for (const [i,s] of states.entries()) {
          const box=keep[i].querySelector('.scroll');
          if (offsets[i]!==undefined || !box.clientHeight || box.dataset.moved) continue;
          const el=box.querySelector('.targetPart')||box.querySelector('.selected');
          const bounds=box.getBoundingClientRect(), top=el.getBoundingClientRect().top;
          if (top<bounds.top-1 || top>bounds.bottom-24) position(box,s.id);
        }
      };
      document.fonts.ready.then(()=>requestAnimationFrame(settle));
      recordVisit();
      if (event && !editions[0].doc.records[event]) throw Error('SFS-numret finns inte i denna utgåva.');
      if (historic) {
        const ed=editions[0];
        if (!ed.archive) throw Error('Arkivet för vald utgåva kunde inte öppnas. Ladda om eller kontrollera originalet.');
        const chain=ed.archive.history[historic[2]];
        if (!chain || (event && !chain[event])) throw Error('Ingen belagd koppling till den angivna ändringen.');
        timeline(archivedRow(ed,historic[2]),0,event,till?.[1]);
      } else if (parts[0].endsWith('/forarbeten')) works(event);
      else if (event) {
        const ed=editions[0], row=ed.byId.get(states[0].id);
        if (!ed.archive) throw Error('Arkivet för vald utgåva kunde inte öppnas. Ladda om eller kontrollera originalet.');
        if (!ed.archive.history[row.id]?.[event]) throw Error('Ingen belagd koppling till den angivna ändringen.');
        timeline(row,0,event);
      }
      if (old.length && !modal.open) $('panes').children[active].querySelector('.selected')?.focus({preventScroll:true});
    } catch (error) {
      if (run!==generation) return;
      states=[]; editions=[];
      $('reader').classList.add('invalid');
      $('panes').replaceChildren(tag('p',error?.message||'Kunde inte hämta lagtexten. Försök igen.'),anchor('Till rättskällorna','./#rattskallor'));
      const slug=location.hash.slice(1).split(/[\/@~]/)[0];
      if (Object.hasOwn(laws,slug)) $('panes').append(tag('p','Original och ändringar'),anchor(laws[slug].name,laws[slug].url));
      if (!error?.message) console.error(error);
    }
  }
  function position(box,id) {
    const article = box.querySelector('[data-id="'+id+'"]');
    if (!article) return;
    if (!box.clientHeight) { box.dataset.pending = id; return; }
    delete box.dataset.pending;
    if (box.dataset.restore!==undefined) {
      const [id,delta]=JSON.parse(box.dataset.restore);
      delete box.dataset.restore;
      const origin=[...box.querySelectorAll('article')].find(a=>a.dataset.id===id);
      if (origin) {
        box.scrollTop+=origin.getBoundingClientRect().top-box.getBoundingClientRect().top-delta;
        return;
      }
    }
    const part=article.querySelector('.targetPart');
    box.scrollTop=0;
    if (part) {
      box.scrollTop=part.getBoundingClientRect().top-box.getBoundingClientRect().top-18;
      return;
    }
    if (article!==box.querySelector('article')) box.scrollTop=article.getBoundingClientRect().top-box.getBoundingClientRect().top-6;
  }
  const reviewText=ed=>'Svenska · Kontrollerad '+dayText(ed.meta.checked)+' · Ändrad t.o.m. SFS '+ed.meta.version;
  function activate(i) {
    for (const box of $('panes').querySelectorAll('.active .scroll')) {
      if (!small.matches || !box.clientHeight) continue;
      const offset=positionOf(box);
      if (offset) box.dataset.restore=offset;
      box.dataset.pending=box.querySelector('.selected').dataset.id;
    }
    active=i;
    const s=current(), ed=editions[i], r=ed.byId.get(s.id);
    document.title=label(r)+' '+ed.meta.abbr+' · Bankrätt · '+$('build').textContent;
    $('lawname').textContent=ed.meta.name;
    $('review').textContent=reviewText(ed);

    const example=ed.meta.example;
    $('jumpbox').placeholder='t.ex. '+example;
    const flat=!!ed.doc.chapters.lag;
    $('jumpbox').title='Skriv '+example+' eller '+(flat?ed.meta.abbr+' '+example:example.replace(':',' kap. ')+' §');
    $('filter').placeholder=flat?'Filtrera avsnitt och rubriker':'Filtrera kapitel och rubriker';
    $('scope').querySelector('[value=chapter]').textContent=flat?'Aktuellt avsnitt':'Aktuellt kapitel';
    $('suggestions').hidden=true;
    const withComments=!!ed.archive||($('both').checked && editions.some(e=>e.archive));
    $('querylabel').textContent=withComments?'Fritext i lag och kommentarer':'Fritext i lagen';
    $('scope').querySelector('[value=comment]').disabled=!withComments;
    if (!withComments && $('scope').value==='comment') $('scope').value='all';
    $('query').placeholder=states.length>1 ? ($('both').checked?'Båda rutorna':'Ruta '+(i+1)) : 'Sök ord eller fras';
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
      if (!cap) summary.append(title);
      else summary.append(tag('b',cap),tag('span',title.slice(cap.length).trim()));
      const links=tag('div',null,'numbers');
      for (const r of items) {
        const title=(r.headings||[]).at(-1);
        if (title) links.append(tag('p',title));
        const link=anchor(r.number,hash(states.map((state,n)=>n===active?{...state,id:r.id,level:''}:state)));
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
    const version=ed.meta.dates.length===1 ? tag('small',dayText(s.date)) :
      choice('Lydelse i ruta '+(i+1),ed.meta.dates.map(day=>[day,dayText(day)]),s.date,date=>{
      if (s.level) notify('Ny lydelse. Kontrollera stycke och led i den nya texten.');
      update(i,{date});
    });
    const unit=ed.doc.chapters.lag?'avsnitt':'kapitel';
    const prev=button('',()=>adjacent(-1),'left','Föregående '+unit);
    const next=button('',()=>adjacent(1),'right','Nästa '+unit);
    const chapters=[...ed.sections.keys()], idx=chapters.indexOf(r.chapter);
    function adjacent(step) { go(ed.sections.get(chapters[idx+step])[0].id,i); }
    prev.disabled=idx===0; next.disabled=idx===chapters.length-1;
    const group=tag('div',null,'versions');
    if (ed.meta.dates.length===1) version.title='Kontrollerad lydelse.'+(ed.archive?' Se Historik och kommentar för äldre lydelser.':'');
    group.append(version,prev,next);
    bar.append(caption,group);
    const box=tag('div',null,'scroll');
    box.tabIndex=0;
    for (const event of ['pointerdown','wheel','touchstart','keydown']) box.addEventListener(event,()=>{box.dataset.moved='1';},{passive:true});
    box.onscroll=()=>{
      if (!box.clientHeight) return;
      clearTimeout(box.saveTimer);
      box.saveTimer=setTimeout(()=>{if(box.isConnected) remember();},140);
    };
    box.setAttribute('role','region'); box.setAttribute('aria-label',title);
    const valid=window.bankrattDatum(ed.meta);
    if (s.date!==valid) {
      const strip=tag('div',s.date>valid ?
        'Beslutade ändringar t.o.m. '+dayText(s.date)+' enligt underlaget den '+dayText(ed.meta.checked)+'.' :
        'Äldre lydelse. Lagen har ändrats sedan dess, senast den '+dayText(valid)+'. ','warning');
      if (s.date<valid) strip.append(button('Visa gällande lydelse',()=>update(i,{date:valid})));
      bar.classList.add('future');
      bar.append(strip);
    }
    if (ed.meta.historyOnly && !ed.archive) {
      bar.classList.add('future');
      bar.append(tag('div','Arkivet saknas eller avser en annan version. Ladda om eller kontrollera originalet.','warning'));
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
    const key={...s,id:r.id,level:s.id===r.id?s.level:''}, tools=tag('div',null,'mini');
    const pin=button('',()=>bookmark(key,pin),'pin','Bokmärke för '+ref);
    pressed(pin,!!read(key).star);
    const note=button('',()=>edit(key,r,note),'note','Anteckning till '+ref);
    pressed(note,!!read(key).note);
    if (r.chapter!=='overgang' && ed.archive) tools.append(button('',()=>timeline(r,i),'date','Ändringskedja för '+ref));
    tools.append(pin,note,button('',()=>copy(viewLink([key])),'link','Kopiera direktlänk till '+ref));
    if (r.text && !r.status) tools.append(button('',()=>copy(formatQuote(excerpt(key,r,ed))),'copy','Kopiera lagtext med källa'));
    h.append(heading,tools); el.append(h);
    if (r.until || r.from) {
      const date=otherDate(r,i);
      const notice=tag('div',null,'dateflag');
      const past=day=>day<=window.bankrattIdag();
      const status=r.pending?(past(r.from)?'Infördes den ':'Införs den ')+dayText(r.from)+' genom SFS '+r.act : r.expired?'Upphävd den '+dayText(r.until)+' genom SFS '+r.repeal :
        r.until ? (past(r.until)?'Upphörde att gälla den ':'Upphör att gälla den ')+dayText(r.until) : (past(r.from)?'I kraft sedan den ':'Träder i kraft den ')+dayText(r.from);
      notice.append(tag('strong',status),button('Jämför lydelser',()=>compare(i,date,r.id),'split'));
      el.append(notice);
    } else if (r.status) el.append(tag('p',r.status,'statusline'));
    if (r.text) {
      const body=tag('div',null,'lawtext');
      let lineNumber=0;
      for (const paragraph of r.text.split(/\n{2,}/)) {
        const p=tag('p');
        for (const line of paragraph.split('\n')) {
          const lineNode=tag('span',null,'line');
          if (/^(\d+\.|[a-z]\)|[–-]) /.test(line)) lineNode.classList.add('point');
          if (ed.doc.definitions.includes(r.id) && /^[\p{L} -]+:/u.test(line)) {
            const t=line.indexOf(':')+1;
            fillLine(lineNode,line,r,i,lineNumber,t);
          } else fillLine(lineNode,line,r,i,lineNumber);
          lineNumber++;

          p.append(lineNode,document.createTextNode('\n'));
        }
        body.append(p);
        lineNumber++;

      }
      if (key.level) {
        const part=window.bankrattNivaer(r).find(p=>p.id===key.level);
        const lines=[...body.querySelectorAll('.line')].slice(part.at,part.end);
        for (const line of lines) line.classList.add('targetPart');
        h.append(tag('span',window.bankrattDel(key.level,r),'statusline'));
      }
      el.append(body);
    }
    const variant=ed.archive?.variants?.[r.id];
    if (variant) el.append(tag('p',variant,'source-note'));
    for (const [message,url] of ed.archive?.unresolved?.[r.id]||[]) {
      const note=tag('p',message+' ','source-note');
      note.append(anchor('Kontrollera förordningen hos EUR-Lex ↗',url));
      el.append(note);
    }
    const links=tag('div',null,'citations');
    links.append(button('Källor och förarbeten',()=>sources(r,i),'book'));
    if (r.chapter!=='overgang' && ed.archive) links.append(button('Historik och kommentar',()=>timeline(r,i),'date'));
    if (r.chapter!=='overgang' && ed.archive?.history[r.id])
      links.append(allComments(r,i),otherPrep(r,i));
    if (r.text && !r.status) links.append(button('Citera',()=>cite(key,r,ed,i),'copy'),button('Fäst',()=>pinText(key,r,ed),'pin'));
    for (const [name,url] of ed.doc.related[r.id]||[]) links.append(anchor(name,url));
    const targets=ed.doc.references[r.id]?.filter(([phrase])=>r.text.includes(phrase))||[];
    if (targets.length) links.append(button('Hänvisningar ('+targets.length+')',()=>{
      const list=tag('div',null,'options');
      for (const [,id] of targets) {
        const target=ed.byId.get(id);
        const row=tag('div',null,'refrow');
        row.append(button(label(target),()=>go(id,i),'book'),
          button('Visa intill',()=>{ $('follow').checked=false; navigate([key,{...key,id,level:''}],1); },'split'));
        list.append(row,tag('p',target.status||target.text.slice(0,164)+(target.text.length>164?'…':'')));
      }
      open('Hänvisningar i '+label(r),tag('p','Urval av hänvisningar inom '+ed.meta.abbr+'.'),list);
    },'link'));
    el.append(links);
    return el;
  }
  function matchRanges(text) {
    if (!filters.length) return [];
    const pattern=new RegExp('('+filters.map(t=>t.replace(/[.*+?^\x24{}()|[\]\\]/g,'\\$&').replace(/ /g,'\\s+')).join('|')+')','ig');
    return Array.from(text.matchAll(pattern),m=>[m.index,m.index+m[0].length]);
  }
  function marked(parent,text,ranges=matchRanges(text),offset=0) {
    let from=0;
    for (const [a,b] of ranges) {
      if (b<=offset || a>=offset+text.length) continue;
      const start=Math.max(0,a-offset),end=Math.min(text.length,b-offset);
      parent.append(text.slice(from,start),tag('mark',text.slice(start,end)));
      from=end;
    }
    parent.append(text.slice(from));
  }
  const tip=tag('aside',null,'peek');
  tip.id='quickpeek';tip.hidden=true;tip.setAttribute('role','tooltip');
  document.body.append(tip);
  let owner;
  function hidePeek() {
    owner?.removeAttribute('aria-describedby');owner=null;tip.hidden=true;
    if (tip.parentElement!==document.body) document.body.append(tip);
  }
  function preview(b,title,text) {
    function show() {
      const dialog=b.closest('dialog');
      if (modal.open&&!dialog || !b.isConnected) return;
      hidePeek();owner=b;
      // Rutan måste ligga i samma dialog som länken för att synas ovanpå den.
      (dialog||document.body).append(tip);
      const rect=b.getBoundingClientRect();
      tip.replaceChildren(tag('strong',title),tag('p',text.slice(0,350)+(text.length>350?'…':'')),
        tag('small','Öppna för att läsa mer eller jämföra'));
      tip.hidden=false;
      b.setAttribute('aria-describedby',tip.id);
      tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,rect.left))+'px';
      tip.style.top=Math.max(6,rect.bottom+tip.offsetHeight+12<innerHeight?
        rect.bottom+6:rect.top-tip.offsetHeight-6)+'px';
    }
    b.onpointerenter=e=>{if(e.pointerType==='mouse')show();};
    b.onpointerleave=()=>{if(owner===b&&b!==document.activeElement)hidePeek();};
    b.onfocus=show;b.onblur=hidePeek;
    b.addEventListener('click',()=>{b.focus({preventScroll:true});hidePeek();},true);
  }
  document.addEventListener('scroll',hidePeek,true);
  window.addEventListener('resize',hidePeek);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&owner){e.preventDefault();e.stopImmediatePropagation();hidePeek();}
  },true);
  function showReference(items,i,key,trigger) {
    const body=tag('div');
    for (const item of items) {
      const bar=tag('div',null,'options');
      if(item.act) {
        const ed=editions[i];
        bar.append(button('Öppna ändringskedja och jämför',()=>timeline(ed.byId.get(item.id),i,item.act),'date'),
          anchor('SFS-original ↗',item.source));
      } else if(item.href) {
        const own=!item.original;
        const target=anchor(own?'Öppna i läsaren':item.original+' ↗',item.href);
        if(own) target.removeAttribute('target');
        bar.append(target);
        if(own&&location.protocol!=='file:') bar.append(anchor('Jämför intill',compareLink(key,item.href)));
      } else {
        const next={...key,id:item.id,level:''};
        bar.append(button('Öppna i samma ruta',()=>go(item.id,i),'book'),
          button('Visa intill',()=>{ $('follow').checked=false; navigate([key,next],1); },'split'));
      }
      body.append(tag('h3',item.title),tag('p',item.text,'quote'),bar);
    }
    const host=trigger?.closest('dialog');
    if (!host) return open('Hänvisning i källtexten',body);
    // Från ett förarbete visas hänvisningen ovanpå, så att läsposition och utfällda avsnitt finns kvar.
    const layer=tag('dialog',null,'law-preview ref-preview'),head=tag('div',null,'modalhead'),pane=tag('div',null,'ref-body');
    layer.setAttribute('aria-label','Hänvisning i källtexten');
    head.append(tag('strong','Hänvisning i källtexten'),button('Tillbaka',()=>layer.close(),'left'));
    pane.append(body);layer.append(head,pane);
    layer.onclose=()=>{layer.remove();if(trigger.isConnected)trigger.focus({preventScroll:true});hidePeek();};
    host.append(layer);
    layer.showModal();
  }
  function crossItems(ids,i,external) {
    const ed=editions[i],refs=ed.archive?.refs;
    return ids.map(id=>{
      if (id.includes('@')&&!id.includes('#')) {
        const [target,act]=id.split('@');
        const info=ed.archive.history[target]?.[act];
        if (!info?.extract) return;
        return {id:target,act,title:label(archivedRow(ed,target))+' · SFS '+act+
          ' · '+(info.effective?'ikraftträdande '+info.effective:'före ikraftträdandet')+' · utdrag',text:info.extract,
          source:ed.archive.sources[act].url+'#page='+info.page};
      }
      const local=ed.byId.get(id);
      if (local) return {id,title:label(local)+' '+ed.meta.abbr+' · '+states[i].date,text:local.status||local.text};
      const whole=external?.[id], x=refs?.external[id]||whole;
      if (!x) return;
      const url=new URL(x[3],location.protocol==='file:'?'https://intenze1337.github.io/':new URL('../',location.href));
      if (/^#(crr|dcrd)-/.test(url.hash)) url.searchParams.set('portal','bankratt');
      const href=url.href;
      const original=/riksdagen\.se$/.test(url.hostname)?'Läs hos riksdagen':/regeringen\.se$/.test(url.hostname)?'Läs hos regeringen':/europa\.eu$/.test(url.hostname)?'Läs i EUR-Lex':/svenskforfattningssamling\.se$/.test(url.hostname)?'Läs i SFS':'';
      if (x===whole) return {id,title:[x[0],x[1]].filter(Boolean).join(' · '),text:x[2],href,original};
      return {id,title:x[0]+' · '+x[1]+' · utdrag',text:x[2]+' …',href};
    });
  }
  function crossButton(phrase,ids,items,i,id) {
    const b=button('',()=>showReference(items,i,{...states[i],id,level:''},b));
    b.className='term cross';b.dataset.targets=ids.join(' ');
    b.setAttribute('aria-label',phrase+', visa hänvisning');
    preview(b,items.length>2?items[0].title+' och '+(items.length-1)+' till':items.map(x=>x.title).join(' · '),items[0].text);
    return b;
  }
  // Samma beräkning som i verktyg/forarbeten.py. En ändrad text får inga länkar.
  function textMark(text) {
    let h=2166136261;
    for (let n=0;n<text.length;n++) h=Math.imul(h^text.charCodeAt(n),16777619);
    return text.length+'-'+(h>>>0);
  }
  // Stycken och punkter. "4 § första stycket 2" blir en länk. Ett stycke eller en punkt utan
  // paragraf hör till den egna paragrafen, om inte orden runt om anger en annan bestämmelse.
  const ordinal='(?:första|andra|tredje|fjärde|femte|sjätte|sjunde|åttonde|nionde|tionde|sista)';
  const numeral='\\d+(?!\\d)(?:[a-z](?![a-zåäö])| (?!i [a-zåäö])[a-z](?![a-zåäö]))?';
  const several='(?:[–-]|, | och | eller | samt | respektive )';
  const numerals=numeral+'(?:'+several+numeral+'(?! ?(?:§|kap\\.)))*';
  const paragraphs=ordinal+'(?:'+several+ordinal+')* styck(?:et|ena|en)(?![a-zåäö])'+
    '(?: (?:punkt(?:en|erna)? )?'+numerals+'(?! ?(?:§|kap\\.|januari|februari|mars|april|maj|juni|juli|augusti|september|oktober|november|december))(?![\\d:/.]\\d))?'+
    '(?: '+ordinal+' (?:meningen|strecksatsen))?';
  const points='punkt(?:en|erna)? '+numerals+'(?![\\d:/])';
  const attached=new RegExp('^,? (?:'+paragraphs+'|'+points+')','i');
  const detached=new RegExp('(?<![\\wåäö])(?:'+paragraphs+'|'+points+')','gi');
  // refs är [läge, fras, mål]. own(tidigare) ger målet för den egna paragrafen.
  function withParts(text,refs,own) {
    const out=[];
    refs.forEach(([at,phrase,ids],n)=>{
      let end=at+phrase.length;
      if (/(?:§|\d|\d ?[a-z]|styck(?:et|ena))$/.test(phrase) && !/\d[:/]\d+$/.test(phrase)) {
        const tail=attached.exec(text.slice(end,refs[n+1]?.[0]??text.length));
        if (tail) end+=tail[0].length;
      }
      out.push([at,text.slice(at,end),ids]);
    });
    const stop=ref=>ref[0]+ref[1].length;
    for (const m of text.matchAll(detached)) {
      const at=m.index,end=at+m[0].length;
      if (out.some(ref=>ref[0]<end && at<stop(ref))) continue;
      const next=out.find(ref=>ref[0]>=end),last=out.filter(ref=>stop(ref)<=at).at(-1);
      const before=last?text.slice(stop(last),at):text.slice(0,at),after=text.slice(end);
      const joined=last && /styck(?:et|ena)/.test(last[1]) &&
        /^(?: \d+(?: ?[a-z])?(?:[–-]\d+)?)?(?:, samt|,| och| eller| samt) $/.test(before);
      let ids;
      // "4 kap. 1 § första stycket och femte stycket i lagen": båda gäller 4 kap. 1 §.
      if (next && !(joined && !/§|artik/i.test(next[1])) && /^,? i (?:den |samma |definitionen i )?$/.test(text.slice(end,next[0]))) ids=next[2];
      else if (/^ i lagrådsremissen/.test(after)) continue;
      else if (last && (joined || /^ samma (?:paragraf|artikel)/.test(after))) ids=last[2];
      // "Vid tillämpning av 23 kap. 11 § aktiebolagslagen ska vad som där sägs i första stycket 2 om ..."
      else if (/^ om /.test(after) &&
        /(?:^|[.\n]\s*)Vid tillämpning(?:en)? av [^\n]* ska(?:ll)? (?:det|vad) som (?:där )?(?:sägs|anges) i $/.test(text.slice(0,at)))
        ids=out.filter(ref=>stop(ref)<=at && ref[1].includes('§')).at(-1)?.[2];
      // Ett lagrum utan länk får inte ge stycket ett mål i den egna paragrafen.
      else if (!/(?:§|artik(?:el|eln|larna|lar) [\da-z.,–\- ]{1,60}) $/.test(before)) 
        ids=own(/(?:nuvarande|hittillsvarande) $/i.test(before) || /^(?:, [^.]*,)? (?:tas bort|slopas|upphävs|upphör)/.test(after));
      if (!ids) continue;
      out.push([at,m[0],ids]);
      out.sort((a,b)=>a[0]-b[0]);
    }
    return out;
  }
  // Den egna paragrafen i lydelsen enligt en ändring, eller i lydelsen före den.
  function ownWording(ed,id,act) {
    const history=ed.archive?.history||{},info=history[id]?.[act];
    if (!info) return ()=>undefined;
    const start=info.effective||ed.archive.sources[act].sortDate;
    const name=info.from||id;
    const prior=Object.entries(history[name]||{}).filter(([,x])=>x.extract && !x.superseded && x.effective && x.effective<start)
      .sort((a,b)=>a[1].effective.localeCompare(b[1].effective)).at(-1);
    return earlier=>earlier?prior&&[name+'@'+prior[0]]:info.extract?[id+'@'+act]:undefined;
  }
  function citedText(node,text,ed,id,from=0,to=text.length,act='') {
    const source=window.bankrattForarbeten,i=editions.indexOf(ed);
    const mark=ed.meta.slug+'/'+textMark(text),day=act&&ed.archive?.history?.[id]?.[act]?.effective;
    // Samma lagtext kan ha gällt från flera dagar. Länkarna följer den dag som visas.
    const refs=(i<0?[]:source?.rader[mark+'@'+day]||source?.rader[mark]||[]).filter(([at,phrase])=>text.startsWith(phrase,at));
    let pos=from;
    for (const [at,phrase,ids] of i<0||!source?[]:withParts(text,refs,act?ownWording(ed,id,act):()=>undefined)) {
      if (at<pos || at+phrase.length>to) continue;
      const items=crossItems(ids,i,source.utdrag);
      if (!items.every(Boolean)) continue;
      const b=crossButton(phrase,ids,items,i,ed.byId.has(id)?id:states[i].id);
      b.append(phrase);
      node.append(text.slice(pos,at),b);
      pos=at+phrase.length;
    }
    node.append(text.slice(pos,to));
    return node;
  }
  function fillLine(parent,line,r,i,n,start=0) {
    const ed=editions[i], refs=ed.archive?.refs, tokens=[], found=[];
    const added=window.bankrattHanvisningar;
    const rowkey=r.id+(r.from?'@'+r.from:'');
    for (const [row,offset,phrase,ids] of [...refs?.matches[rowkey]||[],...added?.matches[ed.meta.slug]?.[rowkey]||[]]) {
      if (row!==n || offset<start || !line.startsWith(phrase,offset)) continue;
      if (found.some(([at,words])=>at<offset+phrase.length && at+words.length>offset)) continue;
      const items=crossItems(ids,i,added?.external);
      if (items.length && items.every(Boolean)) found.push([offset,phrase,ids]);
    }
    found.sort((a,b)=>a[0]-b[0]);
    for (const [offset,phrase,ids] of withParts(line,found,()=>r.chapter==='overgang'?undefined:[r.id])) {
      const items=crossItems(ids,i,added?.external);
      if (offset<start) continue;
      const b=crossButton(phrase,ids,items,i,r.id);
      tokens.push({pos:offset,text:phrase,b});
    }
    if (ed.re && r.chapter!=='overgang' && !ed.doc.definitions.includes(r.id) && !r.status) for(const match of line.matchAll(ed.re)) {
      if (match.index<start || tokens.some(t=>t.pos<match.index+match[0].length&&t.pos+t.text.length>match.index)) continue;
      let def=ed.forms.get(plain(match[0]));
      if (def.id===r.id) continue;
      if(def.scope && r.chapter!=='overgang') {
        const choices=Object.entries(def.scope);
        const part=(choices.find(([,chs])=>chs.includes(r.chapter))||choices.find(([,chs])=>chs.includes('*')))?.[0];
        const clause=def.lines.find(t=>t.startsWith(part+') '));
        if(clause) def={...def,lines:[def.lines[0],clause],level:def.level+'l'+part};
      }
      const b=button('',()=>definition(def,i));
      b.className='term';
      b.setAttribute('aria-label',match[0]+', visa definition');
      preview(b,def.name+' · '+label(ed.byId.get(def.id))+' · '+states[i].date,def.lines.join('\n'));
      tokens.push({pos:match.index,text:match[0],b});
    }
    // Matcha hela raden innan den delas upp i definitioner och hänvisningar.
    const ranges=matchRanges(line);
    if (start) {
      const term=tag('strong');
      marked(term,line.slice(0,start),ranges);
      parent.append(term);
    }
    let from=start;
    for(const {pos,text,b} of tokens.sort((a,b)=>a.pos-b.pos)){
      marked(parent,line.slice(from,pos),ranges,from);
      marked(b,text,ranges,pos);parent.append(b);from=pos+text.length;
    }
    marked(parent,line.slice(from),ranges,from);
  }
  function definition(def,i) {
    const ed=editions[i],r=ed.byId.get(def.id);
    open(def.name,tag('p',label(r)+' '+ed.meta.abbr+' · '+states[i].date),
      tag('p',def.lines.join('\n'),'quote'),button('Läs '+label(r)+' '+ed.meta.abbr,()=>go(def.id,i,def.level),'book'),
      button('Visa i andra rutan',()=>{ $('follow').checked=false; navigate([states[i],{...states[i],id:def.id,level:def.level}],1); },'split'));
  }
  function compareLink(key,url) {
    const dest=new URL(url,location.href);
    return 'jamfor.html#'+[viewLink([key]),dest.href].map(x=>encodeURIComponent(new URL(x).pathname+new URL(x).search+new URL(x).hash)).join('|');
  }
  function glossary() {
    const list=tag('div',null,'options'), i=active;
    for (const def of editions[i].defs.values()) list.append(button(def.name,()=>definition(def,i)));
    open('Definitioner i '+editions[i].meta.abbr,list);
  }
  function sourceLink(ed,r) {
    return ed.meta.url+'#'+(r.chapter==='overgang'?'overgang':r.id);
  }
  function archivedRow(ed,id) {
    return ed.byId.get(id)||{
      id,chapter:id.split('P')[0]||'lag',number:id.split('P')[1].replace(/(\d)([a-z])/,'$1 $2')+' §',
      status:'Historisk beteckning'
    };
  }
  function background(node,archive,act) {
    const prep=archive?.preparation?.[act];
    if (prep) {
      const row=tag('p',prep[0]+' ','source-note');
      row.append(anchor(prep[1]+' ↗',prep[2]));
      node.append(row);
    }
    const link=archive?.background?.[act];
    if (!link) return;
    const note=tag('p',null,'source-note');
    note.append(anchor('Bakgrund till ändringslagen · '+link[0]+' ↗',link[1]));
    node.append(note);
  }
  function actBlock(ed,act) {
    const {records,links}=ed.doc, entry=records[act];
    const group=tag('section',null,'sourceblock');
    group.append(links[act]?anchor('SFS '+act,links[act]):tag('strong','SFS '+act));
    const source=ed.archive?.sources[act];
    if (source) group.append(anchor('SFS-original · '+(source.public?'Publicerad '+source.public:'PDF'),source.url));
    if (entry.scope) group.append(tag('p','Omfattning enligt registret · '+entry.scope));
    if (entry.start) group.append(tag('p','Ikraftträdande enligt registret · '+entry.start));
    if (entry.works) {
      const text=tag('p');
      const [bills,...rest]=entry.works.split(/(?=, bet\. )/i);
      for (const bit of bills.split(/(\d{4}\/\d{2}:\d+)/)) text.append(links[bit]?anchor(bit,links[bit]):bit);
      text.append(rest.join(''));
      group.append(text);
    }
    for (const [kind,url,title] of ed.archive?.related?.[act]||[]) {
      const row=tag('p');
      row.append(anchor(kind+' ↗',url));
      if (kind.startsWith('Bet.')) row.append(' · '+title);
      group.append(row);
    }
    background(group,ed.archive,act);
    const trans=ed.byId.get('T'+act.replace(':','-'));
    if (trans) group.append(button('Övergångsbestämmelser',()=>go(trans.id,editions.indexOf(ed))));
    if (ed.archive) {
      const chain=Object.entries(ed.archive.history).filter(([,seq])=>seq[act]);
      const links=chain.filter(([,seq])=>seq[act].comments);
      if (links.length) {
        const choices=tag('details');
        choices.append(tag('summary',links.length+' paragrafnummer med kommentarutdrag'));
        for (const [id] of links) {
          const row=archivedRow(ed,id);
          choices.append(button(label(row),()=>timeline(row,editions.indexOf(ed),act)));
        }
        group.append(choices);
      } else group.append(tag('p','Ingen säkerställd kommentarkoppling i denna förteckning.'));
      const rest=chain.filter(([,seq])=>!seq[act].comments);
      if (rest.length) {
        const choices=tag('details');
        choices.append(tag('summary',rest.length+' paragrafnummer utan kopplat utdrag'));
        for (const [id] of rest) {
          const row=archivedRow(ed,id);
          choices.append(button(label(row),()=>timeline(row,editions.indexOf(ed),act)));
        }
        group.append(choices);
      }
    }
    return group;
  }
  function sources(r,i) {
    const ed=editions[i];
    const info=tag('div');
    info.append(tag('p',ed.meta.name+' · Svenska · '+dayText(states[i].date)),anchor('Öppna hos riksdagen ↗',sourceLink(ed,r)));
    for (const heading of r.headings||[]) if (heading.startsWith('/')) info.append(tag('p',heading,'source-note'));
    if (r.notice) info.append(tag('p',r.notice,'source-note'));
    info.append(tag('h3',r.act?'SFS och förarbeten':'Grundförfattning och förarbeten'));
    const acts=new Set([r.act||ed.meta.sfs]);
    if (r.repeal) acts.add(r.repeal);
    for (const version of ed.doc.rows.filter(v=>v.id===r.id && v.from && v.act)) acts.add(version.act).add(version.change||version.act);
    for (const act of acts) info.append(actBlock(ed,act));
    if (ed.archive && r.chapter!=='overgang') info.append(button('Visa ändringskedja och kommentarer',()=>timeline(r,i),'date'));
    info.append(anchor('Regeringskansliets ändringsregister ↗',ed.doc.register));
    openWithFaq(ed,label(r)+' '+ed.meta.abbr,info);
  }
  function archiveKey(id) {
    const m=/^([a-z][a-z0-9]*)\/forarbeten:((?:K\d+[a-z]?)?P\d+[a-z]?):S(\d{4})-(\d+)!(sfs|c\d+)$/.exec(id);
    if (!m || !Object.hasOwn(laws,m[1])) return;
    return {slug:m[1],id:m[2],date:laws[m[1]].dates[0],act:m[3]+':'+m[4],part:m[5],archive:id};
  }
  const pageSpan=info=>info.page+(info.lastPage>info.page?'–'+info.lastPage:'');
  const scopeText=c=>c.group?'Gemensam kommentar · '+c.group+' · ':'';
  function archivedExcerpt(key,ed) {
    const rec=ed.archive?.history[key.id]?.[key.act], row=archivedRow(ed,key.id);
    if (!rec) throw Error('Arkivposten saknas i denna utgåva.');
    const title=label(row)+' '+ed.meta.abbr+' · ';
    const suffix='#'+key.archive.split('!')[0];
    const link=location.protocol==='file:'?suffix:location.origin+location.pathname+suffix;
    if (key.part==='sfs' && rec.extract) return {
      title:title+'Utdrag ur SFS '+key.act,text:rec.extract,link,footnotes:rec.footnotes,
      source:['Svenska · PDF-sida '+pageSpan(rec),rec.superseded?'Ersatt före ikraftträdandet genom SFS '+rec.superseded:
        rec.effective?'Ikraftträdande '+rec.effective:'Kontrollera ikraftträdande i SFS',
        ed.archive.sources[key.act].url+'#page='+rec.page].join(' · ')
    };
    const c=key.part.startsWith('c') && rec.comments?.[key.part.slice(1)];
    if (!c) throw Error('Utdrag saknas i arkivet.');
    return {title:title+'Utdrag ur författningskommentaren till förslaget',text:c.text,link,
      source:scopeText(c)+'Prop. '+c.prop+' · '+c.section+' · PDF-sida '+c.page+' · Svenska · SFS '+key.act+' · '+c.url};
  }
  function excerptActions(ed,r,act,part) {
    const key=archiveKey(ed.meta.slug+'/forarbeten:'+r.id+':S'+act.replace(':','-')+'!'+part);
    const item=archivedExcerpt(key,ed);
    const group=tag('details'), star=button('Bokmärke',()=>bookmark(key,star),'pin');
    const note=button('Anteckna',()=>edit(key,r,note),'note');
    pressed(star,!!read(key).star);pressed(note,!!read(key).note);
    group.append(tag('summary',part==='sfs'?'Citera eller spara SFS-utdrag':'Citera eller spara kommentar'),
      button('Kopiera citat med källa',()=>copy(formatQuote(item))),
      button('Lägg i citatsamling',()=>collect(key,item)),star,note);
    return group;
  }
  function sameQuote(key,quote,item) {
    if (quote?.text!==item.text || quote?.title!==item.title ||
        JSON.stringify(quote?.footnotes)!==JSON.stringify(item.footnotes)) return false;
    if (quote.source===item.source) return true;
    if (key.archive || typeof quote.source!=='string') return false;
    // Underlaget kan ha fått senare ändringar sedan citatet sparades. Text och datum är redan jämförda.
    const known=source=>source.replace(/ · underlag t\.o\.m\. (\d{4}:\d+) · /,
      (all,act)=>laws[key.slug].acts?.includes(act)?' · underlag · ':all);
    const stored=known(quote.source),expected=known(item.source);
    if (stored===expected) return true;
    // Äldre LBF-exporter använde obestämd form. Resten av källraden måste vara identisk.
    return key.slug==='lbf' &&
      expected.startsWith('Lagen (2004:297) om bank- och finansieringsrörelse · ') &&
      stored===expected.replace(/^Lagen /,'Lag ');
  }
  function collect(pin,item) {
    const entry=read(pin);
    if (entry.quote && !sameQuote(pin,entry.quote,item))
      return open('Textkonflikt',tag('p','Ett annat citat är sparat på adressen. Det sparade citatet ligger kvar.'));
    if (store(pin,{...entry,quote:item})) saved();
  }
  function appendLaw(node,ed,r,act,info) {
    node.append(citedText(tag('p',null,'quote archiveText'),info.extract,ed,r.id,0,info.extract.length,act));
    for (const note of info.footnotes||[]) node.append(tag('p','Not '+note,'source-note'));
    node.append(excerptActions(ed,r,act,'sfs'));
  }
  function reasonPreview(panel,c,nums,ed,id) {
    const source=window.bankrattOvervaganden.sections[c.prop];
    for (const sec of nums) {
      const item=source[sec],part=tag('span',null,'reason-section');
      part.append(tag('strong','Avsnitt '+sec+(item?' · '+item.title:'')));
      if (item) {
        part.append(anchor('Öppna prop. '+c.prop+' · PDF-sida '+item.page+' ↗',item.url));
        if (item.note) part.append(tag('span',item.note,'source-note'));
        if (item.excerpt) {
          const label=item.heading?item.heading+' · utdrag':'Utdrag ur avsnittets inledning';
          const note=tag('span',label,'source-note');
          if (item.from && item.from!==item.page)
            note.append(' · ',anchor('PDF-sida '+item.from+' ↗',item.url.split('#')[0]+'#page='+item.from));
          part.append(note,citedText(tag('span',null,'reason-excerpt'),item.excerpt,ed,id));
        }
      } else {
        part.append(tag('span','Avsnittsnumret står i kommentaren men kunde inte beläggas i prop. '+c.prop+'.','source-note'),
          anchor('Öppna kommentaren i original · PDF-sida '+c.page+' ↗',c.url));
      }
      panel.append(part);
    }
  }
  let reasonId=0;
  function commentText(key,c,ed,id) {
    const node=tag('p',null,'quote archiveText'),index=window.bankrattOvervaganden;
    const ref=index?.refs[key],act=key.split('/').slice(2,-1).join('/');
    let pos=0;
    if (ref && ref[0]===c.prop) for (const [start,phrase,nums] of ref[1]) {
      // Vid ändrat källunderlag ska originaltexten stå kvar utan gissade länkar.
      if (start<pos || !c.text.startsWith(phrase,start) || !index.sections[c.prop] ||
          !nums.every(n=>Object.hasOwn(index.sections[c.prop],n))) continue;
      const panel=tag('span',null,'reason-preview');
      panel.id='reason-'+(++reasonId);
      panel.hidden=true;
      const cite=button(phrase,()=>{
        const opening=panel.hidden;
        if (opening) reasonPreview(panel,c,nums,ed,id);
        else panel.replaceChildren();
        panel.hidden=!opening;
        cite.setAttribute('aria-expanded',String(opening));
        if (opening) panel.firstElementChild.scrollIntoView({block:'nearest'});
      });
      cite.className='reason-cite';
      cite.setAttribute('aria-expanded','false');
      cite.setAttribute('aria-controls',panel.id);
      citedText(node,c.text,ed,id,pos,start,act).append(cite);
      pos=start+phrase.length;
      const suffix=c.text.slice(pos).match(/^[.,)\]]*/)[0];
      node.append(suffix,panel);
      pos+=suffix.length;
    }
    return citedText(node,c.text,ed,id,pos,c.text.length,act);
  }
  // Markera även sökfraser som korsar en avsnittslänk utan att ersätta knappen.
  function markExcerpt(node,ranges) {
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT),parts=[];
    while (walker.nextNode()) parts.push(walker.currentNode);
    let offset=0;
    for (const part of parts) {
      const fragment=document.createDocumentFragment();
      marked(fragment,part.data,ranges,offset);
      offset+=part.length;
      part.replaceWith(fragment);
    }
  }
  function appendComment(node,ed,r,act,c,idx) {
    const text=commentText([ed.meta.slug,r.id,act,idx].join('/'),c,ed,r.id);
    node.append(anchor(scopeText(c)+'Prop. '+c.prop+' · '+c.section+' · PDF-sida '+c.page+' ↗',c.url),
      text,excerptActions(ed,r,act,'c'+idx));
    return text;
  }
  function allComments(r,i,act=r.act) {
    const b=button('Alla författningskommentarer',()=>commentReading(r,i,act),'book');
    b.className='all-comments';
    b.title='Läs alla författningskommentarer';
    b.setAttribute('aria-haspopup','dialog');
    return b;
  }
  function otherPrep(r,i,act=r.act||editions[i].meta.sfs) {
    const b=button('Övriga förarbeten',()=>otherPrepDialog(r,i,act),'book');
    b.className='other-prep';
    b.setAttribute('aria-haspopup','dialog');
    return b;
  }
  const eventDate=(archive,act,info)=>info.effective||archive.sources[act].sortDate||'';
  function commentTimeline(ed,id,act) {
    const archive=ed.archive;
    // Dela vid återanvända nummer. En flytt i en SFS avser den gamla
    // bestämmelsen även när en annan flyttar in på samma nummer samma dag.
    function segments(key) {
      const groups=[];
      const events=Object.entries(archive.history[key]||{}).map(([sfs,info])=>({
        row:archivedRow(ed,key),sfs,info,date:eventDate(archive,sfs,info)
      })).sort((a,b)=>a.date.localeCompare(b.date)||a.sfs.localeCompare(b.sfs,'sv',{numeric:true}));
      for (const entry of events) {
        const {info,sfs}=entry,prev=groups.at(-1);
        if (info.to && prev) {
          prev.move={id:info.to,sfs};
          if (!info.from && !info.extract && !info.comments) continue;
        }
        if (!prev || info.from || info.to || prev.entries.at(-1).info.repeal) groups.push({entries:[]});
        groups.at(-1).entries.push(entry);
      }
      return groups;
    }
    const groups=segments(id);
    const current=groups.find(g=>g.entries.some(e=>e.sfs===act))||groups.at(-1);
    const rows=[...current.entries],seen=new Set([id]);
    while (rows[0].info.from && !seen.has(rows[0].info.from)) {
      const {info,sfs,row}=rows[0];
      const prev=segments(info.from).find(g=>g.move?.id===row.id && g.move.sfs===sfs);
      if (!prev) break;
      seen.add(info.from);
      rows.unshift(...prev.entries);
    }
    let move=current.move;
    while (move && !seen.has(move.id)) {
      const next=segments(move.id).find(g=>g.entries[0].sfs===move.sfs && g.entries[0].info.from===rows.at(-1).row.id);
      if (!next) break;
      seen.add(move.id);
      rows.push(...next.entries);
      move=next.move;
    }
    return {rows,groups,current};
  }
  function historyChoice(intro,groups,current,change) {
    if (groups.length<2) return;
    const first=g=>g.entries[0];
    intro.append(choice('Olika bestämmelser med samma paragrafnummer',groups.map(g=>
      [first(g).sfs,'Numret från '+dayText(first(g).date)]),first(current).sfs,change));
  }
  function historyHeading(r,row,date,info,source) {
    let heading=info.effective?dayText(date):'Publicerad '+source.public+' · ikraftträdande ej fastställt';
    if (info.superseded) heading='Avsett datum '+heading+' · trädde aldrig i kraft';
    else if (info.repeal) heading+=' · upphävd';
    else if (info.from) heading+=' · omnumrerad';
    if (row.id!==r.id) heading+=' · då '+label(row);
    return heading;
  }
  function historySource(sfs,info,source) {
    const meta=tag('p',null,'reading-source');
    meta.append(anchor('SFS '+sfs+(info.page?' · PDF-sida '+pageSpan(info)+'\u00a0↗':' ↗'),
      source.url+(info.page?'#page='+info.page:'')));
    if (info.superseded) meta.append(' · Ersatt genom SFS '+info.superseded);
    if (info.event) meta.append(' · '+info.event);
    return meta;
  }
  function prepEntries(group,ed,sfs) {
    const {archive,doc}=ed, prep=archive.preparation?.[sfs], link=archive.background?.[sfs];
    function entry(heading,name,url,note) {
      const details=tag('details',null,'prep-entry'),body=tag('div',null,'prep-entry-body');
      if (note) body.append(tag('p',note));
      body.append(anchor(name+'\u00a0↗',url));
      details.append(tag('summary',heading),body);
      group.append(details);
    }
    if (link) entry('Bakgrund till ändringslagen · '+link[0].split(' · ')[0],link[0],link[1]);
    // Läs bara propositionsdelen. Ett betänkande eller en riksdagsskrivelse
    // kan ha samma år och nummer som en proposition.
    const works=doc.records[sfs].works||'';
    const bills=works.split(/,\s*bet\./i)[0];
    if (/^Prop\./i.test(bills)) {
      for (const id of bills.match(/\d{4}\/\d{2}:\d+/g)||[]) {
        if (doc.links[id]) entry('Proposition · Prop. '+id,'Öppna hela prop. '+id,doc.links[id]);
      }
    }
    for (const [kind,url,title] of archive.related?.[sfs]||[]) {
      if (kind.startsWith('Bet.')) {
        const detail=prep?.[2]===url?prep:null;
        entry('Utskottsbetänkande · '+kind,detail?.[1]||kind,url,[title,detail?.[0]].filter(Boolean).join('\n'));
      } else entry('Riksdagsskrivelse · '+kind,kind,url);
    }
    if (!group.querySelector('.prep-entry'))
      group.append(tag('p',works||'Inga separata förarbeten i läsaren för denna händelse.','source-note'));
  }
  function otherPrepDialog(r,i,act) {
    const ed=editions[i],{rows,groups,current}=commentTimeline(ed,r.id,act);
    const pane=tag('div',null,'reading-history prep-related'),intro=tag('div',null,'reading-intro');
    const scroller=tag('div',null,'reading-scroll');
    scroller.tabIndex=0;
    scroller.setAttribute('role','region');
    scroller.setAttribute('aria-label','Förarbeten efter lydelse');
    historyChoice(intro,groups,current,k=>otherPrepDialog(r,i,k));
    // Vid en ren flytt finns materialet på målnumret.
    const selected=rows.find(e=>e.sfs===act && e.row.id===r.id)||rows.find(e=>e.sfs===act)||rows.at(-1);
    const index=rows.indexOf(selected);
    for (const e of [selected,...rows.slice(0,index).reverse(),...rows.slice(index+1)]) {
      const {sfs,row,info,date}=e,source=ed.archive.sources[sfs];
      const when=e===selected?'Vald':date===selected.date?'Samtidig':date<selected.date?'Tidigare':'Senare';
      const type=info.notice||info.superseded||info.repeal?'händelse':'lydelse';
      const group=tag('section',null,'reading-entry'),meta=historySource(sfs,info,source);
      meta.prepend(historyHeading(r,row,date,info,source)+' · ');
      group.append(tag('h3',when+' '+type+' · SFS '+sfs),meta);
      prepEntries(group,ed,sfs);
      scroller.append(group);
    }
    pane.append(intro,scroller);
    openWithFaq(ed,label(r)+' · övriga förarbeten',pane);
  }
  // Flytta samma utdrag för närläsning. Citat, noter och läsläge finns kvar vid återgång.
  function showLaw(frame,title,trigger) {
    const home=frame.parentElement,top=frame.scrollTop;
    const preview=tag('dialog',null,'law-preview'),head=tag('div',null,'modalhead');
    preview.setAttribute('aria-label','Laglydelse · '+title);
    head.append(tag('strong',title),button('Tillbaka',()=>preview.close(),'left'));
    preview.onclose=()=>{
      home.append(frame);
      preview.remove();
      frame.scrollTop=top;
      trigger.focus({preventScroll:true});
    };
    home.closest('.reading-entry').append(preview);
    preview.append(head,frame);
    preview.showModal();
    frame.scrollTop=0;
  }
  function commentReading(r,i,act,hit) {
    const ed=editions[i],{rows,groups,current}=commentTimeline(ed,r.id,act);
    const pane=tag('div',null,'reading-history comment-history'),intro=tag('div',null,'reading-intro');
    const rail=tag('div',null,'reading-rail'),scroller=tag('div',null,'reading-scroll');
    rail.setAttribute('role','navigation');
    rail.setAttribute('aria-label','Hoppa till ändringsdatum');
    scroller.tabIndex=0;
    scroller.setAttribute('role','region');
    scroller.setAttribute('aria-label','Kronologisk läsvy');
    function jump(n,text,title) {
      const b=button(text,()=>{
        const entry=scroller.children[n];
        scroller.scrollTop+=entry.getBoundingClientRect().top-scroller.getBoundingClientRect().top;
        entry.querySelector('h3').focus({preventScroll:true});
      },null,title);
      b.className='reading-jump';
      return b;
    }
    const shown=new Map();
    let match;
    rows.forEach(({row,sfs,info,date},n)=>{
      const source=ed.archive.sources[sfs],earlier=new Set(),fresh=[];
      for (const [idx,c] of (info.comments||[]).entries()) {
        const key=JSON.stringify([c.prop,c.section,c.page,c.text]);
        if (shown.has(key)) earlier.add(shown.get(key));
        else {shown.set(key,n);fresh.push([idx,c]);}
      }
      const year=date.slice(0,4);
      const repeated=rows.some((v,j)=>j!==n && v.date.slice(0,4)===year);
      const sameDay=rows.some((v,j)=>j!==n && v.date===date);
      let short=info.effective?(repeated?dayText(date):year):'Publ. '+source.public;
      if (sameDay) short+=' · SFS '+sfs;
      const heading=historyHeading(r,row,date,info,source);
      if (info.superseded) short+=' · ej i kraft';
      else if (info.repeal) short+=' · upphävd';
      rail.append(jump(n,short,heading+' · SFS '+sfs+(fresh.length?'':' · ingen ny kommentar')));
      const entry=tag('section',null,'reading-entry'),h=tag('h3',heading);
      h.tabIndex=-1;
      const top=tag('div',null,'entry-top'),pair=tag('div',null,'reading-pair');
      const ref=label(row)+' '+ed.meta.abbr,meta=historySource(sfs,info,source);
      top.append(h,tag('span',ref));
      entry.append(top);
      if (info.extract) {
        const column=tag('div',null,'law-column'),frame=tag('div',null,'law-frame');
        frame.tabIndex=0;
        frame.setAttribute('role','region');
        frame.setAttribute('aria-label','Laglydelse · '+ref+' · SFS '+sfs);
        frame.append(tag('h4','Laglydelse'));
        if (fresh.length) frame.append(meta);
        else {
          entry.append(meta);
          frame.append(meta.querySelector('a').cloneNode(true));
        }
        appendLaw(frame,ed,row,sfs,info);
        column.append(frame);
        pair.append(column);
        const show=button('Visa laglydelse',()=>showLaw(frame,ref+' · '+heading,show));
        show.className='show-law';
        show.setAttribute('aria-haspopup','dialog');
        show.setAttribute('aria-label','Visa laglydelse · SFS '+sfs);
        top.append(show);
      } else entry.append(meta);
      const comments=tag('div',null,'reading-comments');
      if (fresh.length) {
        const title=tag('h4','Författningskommentar');
        title.prepend(icon('comment'));
        comments.append(title);
        pair.append(comments);
      }
      if (pair.childElementCount) entry.append(pair);
      for (const [idx,c] of fresh) {
        const quote=tag('div',null,'reading-quote');
        const text=appendComment(quote,ed,row,sfs,c,idx);
        if (hit && row.id===r.id && sfs===act && idx===hit.idx) match=text;
        comments.append(quote);
      }
      if (earlier.size) {
        const old=tag('p','Redan visad vid ','source-note');
        for (const j of earlier) old.append(jump(j,'SFS '+rows[j].sfs));
        entry.append(old);
      } else if (!fresh.length && !info.repeal) {
        entry.append(tag('p','Ingen separat författningskommentar i läsaren.','source-note'));
        background(entry,ed.archive,sfs);
      }
      scroller.append(entry);
    });
    intro.append(shown.size+(shown.size===1?' kommentar':' kommentarer')+' · äldst först');
    historyChoice(intro,groups,current,k=>commentReading(r,i,k));
    pane.append(intro,rail,scroller);
    openWithFaq(ed,label(r)+' · alla författningskommentarer',pane);
    if (match) {
      markExcerpt(match,matchRanges(hit.text));
      const first=match.querySelector('mark')||match;
      scroller.scrollTop+=first.getBoundingClientRect().top-scroller.getBoundingClientRect().top-50;
      pane.classList.add('search-hit');
      intro.append(button('Till träfflistan',()=>{modal.close();$('repeat').click();}));
    }
  }
  function timeline(r,i,act,onDate='') {
    const ed=editions[i], archive=ed.archive, records=ed.doc.records;
    const sequence=archive.history[r.id]||{};
    const day=k=>sequence[k].effective||'se SFS';
    const ordered=Object.keys(records).filter(k=>sequence[k]).sort((a,b)=>
      eventDate(archive,a,sequence[a]).localeCompare(eventDate(archive,b,sequence[b])));
    const entry=r.act||ed.meta.sfs;
    const name=k=>'SFS '+k+' · '+day(k);
    const applicable=k=>!sequence[k].notice&&!sequence[k].superseded&&sequence[k].effective;
    const byDate=day=>ordered.filter(k=>applicable(k)&&sequence[k].effective<=day).at(-1);
    const dated=onDate&&byDate(onDate);
    const currentAct=act||dated||(ordered.includes(entry)?entry:ordered.at(-1));
    if (!currentAct) return open(label(r),tag('p','Koppling saknas.'),anchor('Ändringsregistret',ed.doc.register));
    const date=tag('input'), search=tag('div',null,'archivedate');
    date.type='date';date.value=onDate||sequence[currentAct].effective||states[i].date;
    date.setAttribute('aria-label','Händelser till och med');
    const evidence=tag('p',onDate?'Senaste daterade ändring till och med '+onDate+'. Kontrollera övergångsreglerna.':'','source-note');
    evidence.hidden=!onDate;
    const select=()=>{
      const k=date.value&&byDate(date.value);
      if (k) timeline(r,i,k,date.value);
      else {
        grid.hidden=true;
        for (const el of search.querySelectorAll('button:not(:first-of-type),select')) el.disabled=true;
        evidence.hidden=false;
        evidence.textContent='Ingen säker daterad ändring för valt datum. Se ändringsregistret och SFS-originalet.';
        for(const k of ordered.filter(k=>sequence[k].notice&&!sequence[k].effective))
          evidence.append(' ',anchor('Odaterat ikraftträdande · SFS '+k,archive.sources[k].url));
        for(const b of steps.children) pressed(b,false);
      }
    };
    search.append('Till och med ',date,button('Visa ändring',select),anchor('Register ↗',ed.doc.register));
    const steps=tag('div',null,'steps');
    for (const k of ordered) {
      const rec=sequence[k];
      const b=button(name(k)+(rec.comments?' · kommentar':'')+
        (rec.from?' · omnumrerad':'')+(rec.repeal?' · upphävd':'')+
        (rec.superseded?' · ersatt':'')+(rec.notice?' · upplysning':''),()=>timeline(r,i,k));
      pressed(b,k===currentAct);steps.append(b);
    }
    const grid=tag('div',null,'historyGrid');
    const law=tag('section'), commentary=tag('section'), rec=sequence[currentAct];
    const pages=pageSpan;
    const base=ed.byId.has(r.id)?viewLink([{...states[i],id:r.id,level:''}]):
      (location.protocol==='file:'?'':location.origin+location.pathname)+'#'+states[i].slug+'/forarbeten:'+r.id;
    const exact=base+':S'+currentAct.replace(':','-');
    if (exact) search.append(button('Kopiera arkivlänk',()=>copy(exact),'link'));
    const items=[];
    if (rec.extract) items.push({
      title:label(r)+' '+ed.meta.abbr+' · Utdrag ur SFS '+currentAct,
      text:rec.extract, link:archive.sources[currentAct].url+'#page='+rec.page,
      footnotes:rec.footnotes, source:['Svenska · PDF-sida '+pages(rec),
        rec.superseded?'Ersatt före ikraftträdandet genom SFS '+rec.superseded:rec.effective?'Ikraftträdande '+rec.effective:'Kontrollera ikraftträdande i SFS',exact].filter(Boolean).join(' · ')
    });
    const scope=scopeText;
    for (const c of rec.comments||[]) items.push({
      title:label(r)+' '+ed.meta.abbr+' · Utdrag ur författningskommentaren till förslaget',
      text:c.text, link:c.url, source:scope(c)+'Prop. '+c.prop+' · '+c.section+' · PDF-sida '+c.page+' · Svenska · SFS '+currentAct
    });
    if (items.length) search.append(button('Utdrag till Word',()=>window.bankrattWord(items)));
    function original(node,k) {
      const info=sequence[k], source=archive.sources[k];
      node.append(tag('h3','Författningstext · SFS '+k),
        tag('p','Publicerad '+source.public+(info.superseded||!info.effective?'':' · Ikraftträdande '+info.effective)+'.','source-note'));
      if (info.superseded) node.append(tag('strong','Ersatt före ikraftträdandet genom SFS '+info.superseded+'.'));
      if (info.event) node.append(tag('p',info.event+'.'));
      if (info.repeal) node.append(tag('strong','Bestämmelsen upphävs.'));
      const transition=ed.byId.get('T'+k.replace(':','-'));
      if (transition) {
        const d=tag('details');
        d.append(tag('summary','Övergångsbestämmelser'),tag('p',transition.text,'quote'));
        node.append(d);
      }
      if (info.from||info.to) node.append(tag('p',[
        info.from?'Tidigare beteckning '+(ed.byId.has(info.from)?label(ed.byId.get(info.from)):info.from):'',
        info.to?'Numret flyttades till '+(ed.byId.has(info.to)?label(ed.byId.get(info.to)):info.to):''
      ].filter(Boolean).join('. ')+'. Kontrollera vilket paragrafnummer som avses i respektive original.','source-note'));
      for (const [other,before] of [[info.from,true],[info.to,false]]) {
        if (!other || !archive.history[other]) continue;
        const row=archivedRow(ed,other);
        const target=before ? Object.keys(archive.history[other]).filter(a=>
          archive.history[other][a].effective<info.effective&&!archive.history[other][a].notice
          &&!archive.history[other][a].superseded).sort((a,b)=>
            archive.history[other][a].effective.localeCompare(archive.history[other][b].effective)).at(-1) : k;
        if (target) node.append(button('Följ till '+label(row)+' · SFS '+target,()=>timeline(row,i,target)));
      }
      if (info.extract) appendLaw(node,ed,r,k,info);
      else node.append(tag('p','Ingen säkerställd separat lydelsetext här. Kontrollera ändringen i originalet.'));
      node.append(anchor('Läs SFS '+k+(info.page?' · PDF-sida '+pages(info):''),source.url+(info.page?'#page='+info.page:'')));
    }
    if (!onDate && currentAct===entry && !rec.superseded) law.append(tag('h3','Lagtext · '+states[i].date),tag('p',r.text||r.status,'quote'));
    original(law,currentAct);
    commentary.append(tag('h3','Författningskommentar'));
    if (rec.comments) for (const [idx,c] of rec.comments.entries()) appendComment(commentary,ed,r,currentAct,c,idx);
    else commentary.append(tag('p','Kommentar saknas eller kopplingen är oklar. Se förarbetena till hela författningen.'));
    background(commentary,archive,currentAct);
    const works=ed.archive?.related?.[currentAct]||[];
    for (const [kind,url,title] of works) if(kind.startsWith('Bet.')) {
      commentary.append(tag('h3','Utskottsbetänkande'),anchor(kind+' · '+title,url));
    }
    if (records[currentAct].scope) commentary.append(tag('h3','Ändringens omfattning'),tag('p',records[currentAct].scope));
    function together(k) {
      if (!k) return;
      commentary.replaceChildren(button('Visa kommentaren igen',()=>timeline(r,i,currentAct)));
      original(commentary,k);
      commentary.scrollTop=0;
    }
    const prev=ordered.slice(0,ordered.indexOf(currentAct)).filter(applicable).at(-1);
    if (prev) law.prepend(button('Jämför med SFS '+prev,()=>together(prev),'split'));
    if (ordered.length>1) search.append(choice('Jämför med annan ändring',
      [['','Jämför med …'],...ordered.filter(k=>k!==currentAct).map(k=>[k,name(k)])],'',together));
    grid.append(law,commentary);
    openWithFaq(ed,label(r)+' · '+ed.meta.abbr,
      search,evidence,steps,grid,allComments(r,i,currentAct),otherPrep(r,i,currentAct),
      button('Till förarbetena för hela författningen',()=>sources(r,i),'book'));
    modal.classList.add('wide');
    if (onDate && !dated) { select(); return; }
    const selected=steps.querySelector('[aria-pressed=true]');
    if (selected) steps.scrollLeft=selected.offsetLeft-steps.firstElementChild.offsetLeft;
  }
  function archivedSearch(ed,input,mode,list) {
    const terms=Array.from(plain(input.value).matchAll(/"([^"]+)"|([^\s"]+)/g),m=>m[1]||m[2]);
    if (!terms.length) {list.append('Skriv ord eller en fras inom citationstecken.');return;}
    const hits=[];
    for (const [id,chain] of Object.entries(ed.archive.history)) {
      const row=archivedRow(ed,id);
      for (const [act,info] of Object.entries(chain)) {
        const entries=mode.value==='sfs'?[info.extract]:(info.comments||[]).map(c=>c.text);
        for (const [n,text] of entries.entries()) {
          if (!text) continue;
          const body=plain(text);
          if (!terms.every(s=>body.includes(s))) continue;
          const source=mode.value==='sfs'?'SFS '+act:'Prop. '+info.comments[n].prop+' · s. '+info.comments[n].page+' · SFS '+act;
          hits.push({row,act,source,text:text.replace(/\s+/g,' '),n});
        }
      }
    }
    const expression=new RegExp('('+terms.map(t=>t.replace(/[.*+?^\x24{}()|[\]\\]/g,'\\$&').replace(/ /g,'\\s+')).join('|')+')','ig');
    const highlight=(node,text)=>text.split(expression).forEach((value,k)=>node.append(k%2?tag('mark',value):value));
    const show=n=>{
      const hit=hits[n];
      timeline(hit.row,active,hit.act);
      const blocks=detail.querySelectorAll('.historyGrid section');
      const target=mode.value==='sfs'?blocks[0].querySelector('.archiveText'):
        blocks[1].querySelectorAll('.archiveText')[hit.n];
      const text=target.textContent;
      markExcerpt(target,Array.from(text.matchAll(expression),m=>[m.index,m.index+m[0].length]));
      const prev=button('Föregående träff',()=>show(n-1)),next=button('Nästa träff',()=>show(n+1));
      prev.disabled=!n;next.disabled=n===hits.length-1;
      const nav=tag('div',null,'archivedate');
      nav.append(button('Till träfflistan',()=>works(input.value,mode.value,n)));
      if (hits.length>1) nav.append(prev,tag('span',(n+1)+' av '+hits.length),next);
      detail.prepend(nav);
      const first=target.querySelector('mark');
      if(first) {
        const column=blocks[mode.value==='sfs'?0:1];
        column.scrollTop+=first.getBoundingClientRect().top-column.getBoundingClientRect().top-28;
      }
    };
    list.append(tag('p',hits.length?hits.length+(hits.length===1?' träff':' träffar'):'Ingen träff.'));
    const page=begin=>{
      const more=list.querySelector('.more');
      if (more) more.remove();
      for (let n=begin;n<Math.min(hits.length,begin+25);n++) {
        const {row,source,text}=hits[n];
        const start=Math.max(0,plain(text).indexOf(terms[0])-45);
        const b=button(label(row)+' · '+source,()=>show(n)), snippet=tag('p');
        b.dataset.hit=n;
        highlight(snippet,(start?'… ':'')+text.slice(start,start+170)+(text.length>start+170?' …':''));
        list.append(b,snippet);
      }
      if (begin+25<hits.length) {
        const b=button('Visa fler',()=>page(begin+25));b.className='more';list.append(b);
      }
    };
    page(0);
    return page;
  }
  function works(requested='',filter='register',selected=-1) {
    const ed=editions[active], input=tag('input'), list=tag('div');
    const mode=choice('Sök i förarbeten',[['register','Ändringsregister'],['comment','Författningskommentarer'],['sfs','SFS-utdrag']],filter,()=>{
      input.value='';input.oninput();input.focus();
    });
    input.type='search';
    if (typeof requested==='string') input.value=requested;
    input.oninput=()=>{
      input.placeholder=mode.value==='register'?'Sök på SFS eller proposition':'Sök ord eller "exakt fras"';
      input.setAttribute('aria-label',input.placeholder);
      list.replaceChildren();
      if (mode.value!=='register') return archivedSearch(ed,input,mode,list);
      for (const key of Object.keys(ed.doc.records).reverse()) {
        const rec=ed.doc.records[key], q=plain(input.value).replace(/^(?:sfs|prop\.?)\s*/,'');
        const unique=/^\d{4}:\d+$/.test(q) && Object.hasOwn(ed.doc.records,q);
        if (unique ? key===q : plain([key,rec.works,rec.scope,rec.start].join(' ')).includes(q))
          list.append(actBlock(ed,key));
      }
      if (!list.children.length) list.append('Ingen träff.');
    };
    const add=input.oninput();
    const n=ed.archive?.counts;
    openWithFaq(ed,'Förarbeten · '+ed.meta.abbr,anchor('Öppna ändringsregistret ↗',ed.doc.register),
      n?mode:tag('p',ed.meta.historyOnly?'Paragrafkommentarer har inte kunnat läsas in för denna utgåva.':'Författningskommentarer och äldre lydelser ingår inte för den här lagen. Läs dem i propositionerna.'),input,list);
    if (selected>=0 && add) {
      for (let k=25;k<=selected;k+=25) add(k);
      list.querySelector('[data-hit="'+selected+'"]')?.focus();
    }
  }
  function changes() {
    const ed=editions[active], s=current(), list=tag('div',null,'options');
    if (ed.meta.dates.length===1) {
      for (const [act,record] of Object.entries(ed.doc.records).reverse()) {
        if (act===ed.meta.sfs) continue;
        list.append(tag('h3','SFS '+act+' · '+record.start));
        list.append(tag('p',record.scope));
        for (const [id,chain] of Object.entries(ed.archive?.history||{})) {
          if (chain[act]) {
            const row=archivedRow(ed,id);
            list.append(button(label(row)+' · Historik och kommentar',()=>timeline(row,active,act),'date'));
          }
        }
      }
      if (!list.children.length) list.append(tag('p','Inga ändringar i underlaget.'));
      open('Ändringar · '+ed.meta.abbr,list,anchor('Ändringsregistret ↗',ed.doc.register));
      return;
    }
    for (const [n,day] of ed.meta.dates.entries()) {
      if (!n) continue;
      const before=ed.meta.dates[n-1];
      list.append(tag('h3',dayText(day)+(day<=window.bankrattIdag()?' · I kraft':'')));
      for (const row of ed.doc.rows.filter(r=>r.until===day ||
          (r.from===day && !ed.doc.rows.some(p=>p.id===r.id&&p.until===day)))) {
        const after=ed.doc.rows.find(r=>r.id===row.id && r.from===day);
        const description=label(row)+(row.from===day?' · Införs · '+(row.change||row.act):after?' · Ny lydelse · '+(after.change||after.act):' · Upphävs · '+row.repeal);
        list.append(button(description,()=>{
          $('follow').checked=true;
          navigate([{...s,id:row.id,level:'',date:before},{...s,id:row.id,level:'',date:day}],0);
        },'split'));
      }
    }
    open('Beslutade ändringar',tag('p','Välj en bestämmelse för att jämföra med närmast föregående lydelse. Kontrollera alltid övergångsbestämmelserna.'),list);
  }
  $('changes').onclick=changes;
  $('works').onclick=works;
  function faqContent(ed) {
    const faq=tag('div',null,'faq'),n=ed.archive?.counts;
    function question(title,...answers) {
      const item=tag('details');
      item.append(tag('summary',title),...answers.map(text=>tag('p',text)));
      faq.append(item);
    }
    // En lag utan arkiv saknar kommentarer och historik. Då behövs inte frågorna om dem.
    const archived=!!ed.meta.historyOnly;
    if (archived) question('Vad är skillnaden mellan laglydelse och kommentar?',
      'Laglydelsen i historiken är ett utdrag ur den utfärdade författningen i Svensk författningssamling (SFS). Författningskommentaren är ett utdrag ur propositionen och beskriver regeringens förslag. Den antagna texten kan skilja sig från förslaget.');
    if (archived) question('Hur kopplas en kommentar till rätt paragraf?',
      'Läsaren jämför normalt rubriker i SFS och propositionen automatiskt. I äldre eller avvikande tryck har enskilda textställen kontrollerats särskilt. Följ länken till PDF-sidan för att läsa hela sammanhanget.');
    if (archived) question('Varför får jag flera träffar på samma kommentar?',
      'En gemensam kommentar gäller flera paragrafer. Sökningen i förarbeten räknar varje kombination av utdrag och paragrafnummer som en träff.');
    if (archived) question('Var hittar jag regeringens överväganden?',
      'Välj ett understruket avsnittsnummer i kommentaren. Då visas en länk till avsnittet i propositionen och ibland ett kort utdrag. Välj numret igen för att fälla ihop avsnittet.');
    question('Vad visar datumen i lagläsaren?',
      'Läsaren öppnar den lydelse som gäller i dag enligt det kontrollerade underlaget. Du kan också välja äldre lydelser och beslutade ändringar. Lagstiftning efter kontrolldatumet kan ändra utfallet.',
      archived?'Historiken visar originalutdrag per paragrafnummer. Ett nummer kan ha använts för olika bestämmelser. Kontrollera numreringen och övergångsbestämmelserna i originalet. Äldre regler kan fortfarande vara tillämpliga.':
        'Lydelser från tiden före '+dayText(ed.meta.dates[0])+' ingår inte. Äldre regler kan fortfarande vara tillämpliga. Kontrollera övergångsbestämmelserna.');
    question('Vilka förarbeten ingår?',
      'Förteckningen följer Regeringskansliets ändringsregister. Om paragrafen saknar en avslutande ändringsnot visas grundförfattningens förarbeten. Dokumenten gäller hela författningen och behöver inte nämna den valda paragrafen.'+(archived?' Kommentarerna är ett urval.':''),
      ...(n?[ed.meta.abbr+' · '+n.SFS+' författningar · '+Object.keys(ed.doc.links).filter(k=>k.includes('/')).length+
        ' propositioner · '+n['betänkanden']+' betänkanden · '+n.skrivelser+' skrivelser.',
        'Läsaren visar '+n.unika+' olika kommentarutdrag ur '+n.propositioner+' propositioner. De är kopplade till '+
        n['kommenterade nummer']+' paragrafnummer med totalt '+n.kommentarutdrag+' kopplingar.']:[]));
    question('Varifrån kommer lagtexten?',
      'Bankrätt är en fristående lästjänst. Den sammanställda lagtexten kommer från '+(ed.doc.reserve?
        'riksdagen och från '+ed.doc.reserve+', som återger Regeringskansliets databas. Gällande paragrafer är jämförda med de tryckta ändringarna i Svensk författningssamling eller, när de är oförändrade, med lagförslaget i propositionen.':
        'Regeringskansliet och riksdagen.')+' Radbrytningar och avstavningar har anpassats för skärm.');
    faq.append(tag('h3',ed.meta.name),tag('p',reviewText(ed),'source-note'),
      anchor('Riksdagens lagtext ↗',ed.meta.url),anchor('Regeringskansliets fulltext ↗',ed.doc.full),
      anchor('Ändringsregistret ↗',ed.doc.register),anchor('Svensk författningssamling ↗','https://svenskforfattningssamling.se/'),
      tag('small',$('build').textContent,'source-note'));
    return faq;
  }
  $('info').onclick=()=>open($('info').textContent,faqContent(editions[active]));
  modal.onclose=()=>{for (const layer of modal.querySelectorAll('.faq-preview[open],.ref-preview[open]')) layer.close();};
  function openWithFaq(ed,title,...nodes) {
    open(title,...nodes);
    // Lägg frågorna ovanpå läsvyn så att läsposition och utfällda avsnitt bevaras.
    const shortcut=button('FAQ',()=>{
      const preview=tag('dialog',null,'faq-preview'),head=tag('div',null,'modalhead');
      preview.setAttribute('aria-label',$('info').textContent);
      head.append(tag('strong',$('info').textContent),button('Tillbaka',()=>preview.close(),'left'));
      preview.append(head,faqContent(ed));
      preview.onclose=()=>{
        preview.remove();
        shortcut.focus({preventScroll:true});
      };
      detail.append(preview);
      preview.showModal();
    });
    shortcut.id='faqShortcut';
    shortcut.setAttribute('aria-haspopup','dialog');
    $('dismiss').before(shortcut);
  }

  // Sökresultat lagras endast i den öppna fliken.
  function clearSearch() {
    results=[]; query=''; filters=[]; hitIndex=-1;
    $('repeat').hidden=true; $('result').hidden=true; $('query').value='';
    for (const mark of $('panes').querySelectorAll('mark')) mark.replaceWith(mark.textContent);
  }
  function lookup(q,i) {
    const ed=editions[i],short=q.match(/^(\d+\s*[a-z]?)\s*§$/);
    if (short && !ed.doc.chapters.lag) {
      const ch=ed.byId.get(states[i].id).chapter;
      const r=ed.byId.get(ch+'P'+short[1].replace(/\s/g,''));
      return r && {i,r};
    }
    const direct=window.bankrattUppslag(q,states[i].slug,ed.byId)[0];
    if (direct) return {i,r:ed.byId.get(direct[3]),level:direct[4]};
  }
  function hitTitle({i,r,level}) {
    return [label(r),window.bankrattDel(level,r),editions[i].meta.abbr].filter(Boolean).join(' ')+
      (states.length===2?' · Ruta '+(i+1):'');
  }
  const jumpbox=$('jumpbox'),suggestions=$('suggestions');
  function suggest(submit=false) {
    const q=plain(jumpbox.value);
    $('result').hidden=true;
    suggestions.replaceChildren();
    const hits=[];
    if (q) states.forEach((s,i)=>{
      if (i!==active && !$('both').checked) return;
      const hit=lookup(q,i);
      if (hit) hits.push(hit);
    });
    const openHit=({r,i,level})=>go(r.id,i,level);
    if (submit && hits.length===1) return openHit(hits[0]);
    for (const hit of hits) {
      const b=button(hitTitle(hit),()=>openHit(hit));
      b.append(tag('span','Gå till ↵'));
      suggestions.append(b);
    }
    if (submit && !hits.length) suggestions.append(tag('p','Ingen paragraf hittades. Prova '+editions[active].meta.example+'.'));
    suggestions.hidden=!suggestions.childElementCount;
    if (submit) suggestions.querySelector('button')?.focus();
  }
  jumpbox.oninput=jumpbox.onfocus=()=>suggest();
  $('jump').onsubmit=e=>{e.preventDefault();suggest(true);};
  function commentIndex(ed) {
    if (!ed.commentIndex) {
      ed.commentIndex=[];
      for (const [id,chain] of Object.entries(ed.archive.history)) {
        const r=archivedRow(ed,id);
        for (const [act,info] of Object.entries(chain)) {
          for (const [idx,c] of (info.comments||[]).entries()) {
            ed.commentIndex.push({r,act,idx,text:c.text,body:plain(c.text),prop:c.prop});
          }
        }
      }
    }
    return ed.commentIndex;
  }
  function search() {
    suggestions.hidden=true;
    query=plain($('query').value);
    if (!query) {clearSearch();return;}
    hitIndex=-1;results=[];
    filters=Array.from(query.matchAll(/"([^"]+)"|([^\s"]+)/g),m=>m[1]||m[2]);
    const scope=$('scope').value,comments=[];
    for (let i=0;i<states.length;i++) {
      if (i!==active && !$('both').checked) continue;
      const ed=editions[i];
      const direct=lookup(query,i);
      if (direct) {results.push(direct);continue;}
      if (/\d+\s*(?:st\.|stycket)|§|^övergång.*\d/.test(query) && !query.startsWith('"')) continue;
      if (!filters.length || /^(?:[a-z]+ *)?\d+ *[a-z]? *(?:kap\.?|:|\.) *\d+ *[a-z]? *§?(?: *[a-z]+)?$/.test(query) && !/^\d{4}:/.test(query)) continue;
      if (ed.archive && ['all','chapter','comment'].includes(scope)) {
        for (const hit of commentIndex(ed)) {
          if (scope==='chapter' && ed.byId.get(states[i].id).chapter!==hit.r.chapter) continue;
          if (filters.every(t=>hit.body.includes(t))) comments.push({...hit,i});
        }
      }
      if (scope==='comment') continue;
      for (const r of ed.rows) {
        if (scope==='chapter' && ed.byId.get(states[i].id).chapter!==r.chapter) continue;
        if (scope==='transition' && r.chapter!=='overgang') continue;
        if (scope==='text' && (r.status || r.chapter==='overgang')) continue;
        const hay=scope==='heading' ? plain((r.headings||[]).join(' ')) : scope==='text' ? plain(r.text) :
          plain([label(r),r.text,...(r.headings||[]),r.act||'',r.status||''].join(' '));
        if (filters.every(t=>hay.includes(t))) results.push({i,r});
      }
    }
    results.push(...comments);
    const list=$('list');
    list.replaceChildren();
    $('count').textContent=results.length ? results.length+(results.length===1?' träff':' träffar')+' · F3 för nästa' : 'Ingen träff';
    results.forEach((hit,n)=>{
      const b=button('',()=>jumpHit(n));
      b.append(tag('strong',hitTitle(hit)+(hit.prop?' · Kommentar · Prop. '+hit.prop+' · SFS '+hit.act:'')));
      const text=hit.text||hit.r.status||hit.r.text;
      const start=Math.max(0,plain(text).indexOf(filters[0])-42);
      const desc=tag('span');
      marked(desc,(start?'…':'')+text.slice(start,start+135));
      b.append(desc);list.append(b);
    });
    $('repeat').hidden=!results.length; $('repeat').textContent='Träffar ('+results.length+')';
    $('result').hidden=false; list.scrollTop=0;
  }
  function jumpHit(n) {
    if (!results.length) return;
    hitIndex=(n+results.length)%results.length;
    const hit=results[hitIndex],{i,r,level}=hit;
    $('repeat').textContent=(hitIndex+1)+' av '+results.length;
    if (hit.act) {
      $('result').hidden=true;
      return commentReading(r,i,hit.act,hit);
    }
    go(r.id,i,level);
  }
  $('scope').onchange=search;
  $('query').oninput=search;
  $('query').form.onsubmit=e=>{e.preventDefault();search();if(results.length===1) jumpHit(0);else $('list').firstElementChild?.focus();};
  $('repeat').onclick=()=>{
    suggestions.hidden=true;
    $('result').hidden=false;
    ($('list').children[hitIndex]||$('list').firstElementChild)?.focus();
  };
  $('result').querySelector('button').onclick=()=>{$('query').focus();$('result').hidden=true;};
  function dismissSearch(e) {
    if (!e.target.closest('.finder,#repeat')) $('result').hidden=true;
    if (!e.target.closest('.jumpfield')) suggestions.hidden=true;
  }
  document.addEventListener('pointerdown',dismissSearch);
  document.addEventListener('focusin',dismissSearch);
  $('query').onfocus=()=>{if(query) search();};

  // Spara bara uttryckligen valda uppgifter, med lag och version i nyckeln.
  const keyOf = s => 'fmr:lagar:v1:'+(s.archive||encode(s));
  function localItem(key) {
    const raw=localStorage.getItem(key);
    if (raw===null) return {};
    const item=JSON.parse(raw);
    if (!item || typeof item!=='object' || Array.isArray(item) ||
      Object.keys(item).some(k=>!['note','star','quote'].includes(k)) ||
      ('note' in item && typeof item.note!=='string') ||
      ('star' in item && typeof item.star!=='boolean') ||
      ('quote' in item && !['text','title','source','link'].every(k=>typeof item.quote?.[k]==='string')))
      throw Error('Okänd post');
    return item;
  }
  function read(s) {
    try {return localItem(keyOf(s));} catch {return {};}
  }
  function store(s,entry) {
    try {localItem(keyOf(s));}
    catch {notify('Lagringen är otillgänglig eller posten skadad. Ingen ändring har sparats.');return false;}
    try {
      if (entry.note || entry.star || entry.quote) localStorage.setItem(keyOf(s),JSON.stringify(entry));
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
    const previous=area.value;
    const save=button('Spara',()=>{
      const latest=read(key);
      if ((latest.note||'')!==previous) {
        area.before(tag('p','Anteckningen har ändrats i en annan flik. Kopiera din text och öppna igen.'));
        save.disabled=true;
        return;
      }
      if (!store(key,{...latest,note:area.value.trim()})) return;
      pressed(b,!!area.value.trim());modal.close();notify('Anteckningen har uppdaterats.');
    });
    const binding=key.archive?'SFS '+key.act+' · '+(key.part==='sfs'?'lagutdrag':'kommentar '+(Number(key.part.slice(1))+1)):dayText(key.date);
    open('Anteckning · '+label(r)+' '+laws[key.slug].abbr,
      tag('p','Sparas i den här webbläsaren för '+binding+'. Skriv inga skyddade uppgifter. Töm fältet och spara för att ta bort anteckningen.'),area,save);
    area.focus();
  }
  function viewLink(list) {
    // Ta aldrig med filsystemets sökväg, frågesträng eller en privat notis.
    return location.protocol==='file:' ? hash(list) :
      new URL(location.pathname+hash(list),location.origin).href;
  }
  function excerpt(key,r,ed) {
    const part=key.level && window.bankrattNivaer(r).find(p=>p.id===key.level);
    if (!r?.text || r.status || (key.level&&!part)) throw Error('Texten är inte tillgänglig i vald utgåva.');
    return {
      title:[label(r),window.bankrattDel(key.level,r),ed.meta.abbr,'·',key.date].filter(Boolean).join(' '),
      text:part ? part.text : r.text,
      source:ed.meta.name+' · Svenska · SFS '+(r.act||ed.meta.sfs)+' · underlag t.o.m. '+ed.meta.version+' · '+sourceLink(ed,r),
      link:viewLink([key])
    };
  }
  const formatQuote=item=>[item.title,item.text,item.source,item.link].join('\n\n');
  function cite(key,r,ed,i) {
    const levels=window.bankrattNivaer(r);
    const select=choice('Välj citatnivå',[['','Hela bestämmelsen'],...levels.map(p=>[p.id,window.bankrattDel(p.id,r)+' · '+p.text.slice(0,44)])],
      key.level||'',draw);
    const body=tag('div'), content=tag('div',null,'options');
    function draw() {
      const pin={...key,level:select.value};
      const item=excerpt(pin,r,ed);
      const quote=tag('p',item.text,'quote');
      body.replaceChildren(tag('h3',item.title),quote,tag('p',item.source),tag('p',item.link));
      if(ed.archive?.variants?.[r.id]) body.append(tag('p',ed.archive.variants[r.id],'source-note'));
      content.replaceChildren(
        button('Visa valt stycke i lagen',()=>go(pin.id,i,pin.level)),
        button('Kopiera citat med källa',()=>copy(formatQuote(item))),
        button('Lägg i citatsamling',()=>collect(pin,item)),
        button('Hämta Word',()=>window.bankrattWord([item])));
    }
    draw();open('Citat',select,content,body);
  }
  function pinText(key,r,ed) {
    const panel=$('pinned');
    const item=excerpt(key,r,ed);
    panel.replaceChildren(button('Lossa',()=>{panel.hidden=true;panel.replaceChildren();},'x'),
      button(item.title,()=>navigate([key],0)),tag('p',item.text,'quote'));
    panel.hidden=false;
  }
  async function restore(file) {
    let written=[];
    try {
      if (!file || file.size>12000000) throw Error('Välj en JSON-fil på högst 12 MB.');
      const rows=JSON.parse(await file.text());
      if (!Array.isArray(rows) || !rows.length) throw Error('Ogiltig eller tom säkerhetskopia.');
      const entries=new Map();
      for (const row of rows) {
        const {id,note,star,quote}=row;
        if (typeof id!=='string' || (note!==undefined && typeof note!=='string') ||
            (star!==undefined && typeof star!=='boolean') || (!note&&!star&&!quote) ||
            Object.keys(row).some(k=>!['id','note','star','quote'].includes(k))) throw Error('Ogiltig post.');
        const key=archiveKey(id)||parse(id);
        if((key.archive||encode(key))!==id || entries.has(id)) throw Error('Felaktig eller dubbel versionsnyckel.');
        await ready(key.slug);
        const ed=edition(key), r=ed.byId.get(key.id);
        const special=key.archive && archivedExcerpt(key,ed);
        if (!special && (!r || (key.level&&!window.bankrattNivaer(r).some(p=>p.id===key.level)))) throw Error('Nivån saknas i denna utgåva.');
        const entry={star,note};
        if (quote!==undefined) {
          const item=special||excerpt(key,r,ed);
          if (!sameQuote(key,quote,item))
            throw Error('Citat och vald utgåva stämmer inte överens.');
          entry.quote=item;
        }
        entries.set(id,JSON.stringify(entry));
      }
      let skipped=0;
      for (const [id,json] of entries) {
        const k='fmr:lagar:v1:'+id;
        if (localStorage.getItem(k)!==null) { skipped++;continue; }
        localStorage.setItem(k,json);written.push([k,json]);
      }
      await render();
      open('Återläsning',tag('p',written.length+' återlästa. '+skipped+' redan sparade poster lämnades orörda.'),button('Visa sparat',saved));
    } catch (e) {
      for (const [k,v] of written) if (localStorage.getItem(k)===v) localStorage.removeItem(k);
      open('Återläsning avbruten',tag('p',e.message));
    }
  }
  function saved() {
    const rows=[],quotes=[],list=tag('div',null,'options');
    try {
      for (const key of Object.keys(localStorage).filter(k=>k.startsWith('fmr:lagar:v1:')).sort()) {
        const id=key.slice('fmr:lagar:v1:'.length);
        let item;
        try {item=localItem(key);} catch {
          list.append(tag('p','En oläsbar post har lämnats orörd och ingår inte i säkerhetskopian.'));
          continue;
        }
        rows.push({id,...item});
        try {
          const archived=archiveKey(id);
          if (archived) {
            const suffix=archived.part==='sfs'?'SFS-utdrag':'Kommentar '+(Number(archived.part.slice(1))+1);
            const ref=shortLabel(archived.id);
            list.append(button(laws[archived.slug].abbr+' '+ref+' · '+suffix+' · '+archived.act,()=>{
              const dest='#'+id.split('!')[0];
              if (location.hash===dest) render();
              else location.hash=dest;
            },item.star?'pin':'note'));
          } else {
            const s=parse(id);
            const title=s.id[0]==='T'?'SFS '+s.id.slice(1).replace('-',':'):s.id.replace(/^K(\d+[a-z]?)P(\d+[a-z]?)$/,'$1 kap. $2 §').replace(/^P(\d+[a-z]?)$/,'$1 §').replace(/(\d)([a-z])/g,'$1 $2');
            const line=button(title+' '+window.bankrattDel(s.level)+' '+laws[s.slug].abbr+' · '+dayText(s.date),()=>navigate([s],0),item.star?'pin':'note');
            list.append(line);
          }
        } catch { list.append(tag('p',id+' · Äldre utgåva')); }
        if (item.note) list.append(tag('p','Anteckning · '+item.note,'quote'));
        if (item.quote) {
          quotes.push(item.quote);
          list.append(tag('p',item.quote.text,'quote'),tag('p',item.quote.source),button('Ta bort citat',()=>{
            const s=archiveKey(id)||parse(id), entry=read(s);
            delete entry.quote;
            if(store(s,entry)) saved();
          }));
        }
      }
    } catch {list.append(tag('p','Kunde inte läsa lokal lagring.'));}
    if (!rows.length) list.append(tag('p','Bokmärken och anteckningar visas här när du har sparat dem i en lag.'));
    else list.append(button('Hämta sparade uppgifter',()=>{
      const u=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}));
      const link=anchor('',u);link.download='Bankratt-sparat.json';link.click();setTimeout(()=>URL.revokeObjectURL(u),5000);
    }));
    const upload=tag('input');upload.type='file';upload.accept='.json';upload.setAttribute('aria-label','Återläs säkerhetskopia');
    upload.onchange=()=>restore(upload.files[0]);
    const manual=tag('details'), area=tag('textarea');
    area.setAttribute('aria-label','Inklistrad säkerhetskopia');
    manual.append(tag('summary','Klistra in JSON om lokal filåtkomst är spärrad'),area,
      button('Läs in från text',()=>restore(new Blob([area.value]))));
    if (quotes.length) list.prepend(button('Citatsamling till Word ('+quotes.length+')',()=>window.bankrattWord(quotes)));
    open('Sparat i webbläsaren',list,tag('h3','Återläs säkerhetskopia'),
      tag('p','Välj en lokal JSON-fil. Befintliga poster behålls. Endast citat ingår i Word-exporten.'),upload,manual);
  }
  $('saved').onclick=saved;
  function recordVisit() {
    try {
      const key='fmr:lagar:historik', trail=JSON.parse(sessionStorage.getItem(key)||'[]');
      const view=hash(states);
      sessionStorage.setItem(key,JSON.stringify([view,...trail.filter(x=>x!==view)].slice(0,60)));
    } catch {}
  }
  function trail() {
    const list=tag('div',null,'options');
    try {
      for (const view of JSON.parse(sessionStorage.getItem('fmr:lagar:historik')||'[]')) {
        const next=view.slice(1).split('~').map(parse);
        list.append(button(next.map(s=>s.slug.toUpperCase()+' '+shortLabel(s.id)+
          ' '+window.bankrattDel(s.level)+' · '+s.date).join(' / '),()=>navigate(next,0)));
      }
    } catch {list.append(tag('p','Historiken kan inte läsas i denna flik.'));}
    open('Lästa vyer i fliken',list,button('Rensa flikens historik',()=>{
      try {sessionStorage.removeItem('fmr:lagar:historik');modal.close();} catch {notify('Kunde inte rensa.');}
    }));
  }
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
      button('Kopiera länk till vyn',()=>{modal.close();copy(viewLink(states));},'link'),
      button('Ändringar',changes,'date'),button('Förarbeten',works,'book'));
    if (location.protocol!=='file:') controls.append(anchor('Jämför med annan läsare',
      compareLink(current(),'../tillsynslagen-lasare/')));
    if (ed.defs.size) controls.append(button('Definitioner',glossary,'list'));
    if (ed.sections.has('overgang')) controls.append(button('Övergångsbestämmelser',()=>go(ed.sections.get('overgang')[0].id),'list'));
    controls.append(button('Lästa vyer i fliken',trail,'list'),button('Bokmärken och anteckningar',saved,'pin'),
      button($('info').textContent,$('info').onclick,'book'),
      button(ed.doc.chapters.lag?'Skriv ut avsnittet':'Skriv ut kapitlet',()=>{modal.close();window.print();}));
    open('Läsmeny',controls,tag('p',$('build').textContent),tag('p','Skriv exempelvis '+ed.meta.example+' i Paragrafsök. Tryck / för fritextsökning. Sätt en exakt fras inom citattecken. F3 och Skift+F3 bläddrar mellan träffarna.'+(ed.defs.size?' Understrukna ord med prickad linje visar lagens definition.':'')));
  };
  document.addEventListener('keydown',e=>{
    if (!states.length || detail.querySelector('.faq-preview[open]')) return;
    if (e.key==='F3' && results.length && (!modal.open || detail.querySelector('.search-hit'))) {
      e.preventDefault();jumpHit(e.shiftKey?(hitIndex<0?-1:hitIndex-1):hitIndex+1);return;
    }
    if (modal.open) return;
    if (e.key==='Escape') {
      if (!suggestions.hidden) {e.preventDefault();jumpbox.focus();suggestions.hidden=true;}
      else if (!$('result').hidden) {$('query').focus();$('result').hidden=true;}
      else if (tocVisible&&narrow.matches) $('hide').click();
      else if (focused) readingMode();
    }
    if (e.altKey && e.key.toLowerCase()==='l') {e.preventDefault();readingMode();}
    if (e.key==='/' && !e.target.closest('input,textarea,select') && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();$('query').focus();$('query').select();
    }
    const field=e.target.closest('.finder,.jumpfield');
    if (['ArrowDown','ArrowUp'].includes(e.key) && field && !field.querySelector('#result,#suggestions').hidden && !e.target.closest('select')) {
      e.preventDefault();
      const items=Array.from(field.querySelectorAll('#list button,#suggestions button')),idx=items.indexOf(e.target);
      (items[idx+(e.key==='ArrowDown'?1:-1)]||field.querySelector('input')).focus();
    }
  });
  document.querySelector('.skip').onclick=e=>{e.preventDefault();$('lagtext')?.focus();};
  window.addEventListener('hashchange',render);
  render();
})();

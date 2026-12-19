'use strict';
(() => {
  const data=window.bankrattFFFS;
  if (!data?.rows?.length) return; // Låt länkarna till FI fungera även utan datafil.
  const get=id=>document.getElementById('fi-'+id);
  const search=get('search'), type=get('type'), count=get('count'), list=get('list');
  const statuses=[...document.querySelectorAll('input[name="fi-status"]')];
  const size=10;
  let start=0, expanded=false;
  const rows=data.rows.slice().sort((a,b)=>b.id.localeCompare(a.id,'sv',{numeric:true}));
  const bases=new Map(rows.filter(r=>r.type==='Grundförfattning').map(r=>[r.series+r.id,r]));
  const normalize=s=>s.toLocaleLowerCase('sv').normalize('NFD').replace(/\p{Diacritic}/gu,'');
  const searchText=new Map(rows.map(r=>[r,normalize(r.series+' '+r.id+' '+r.title)]));
  // FI:s bankfilter saknar vissa grundförfattningar. För dessa och de som
  // upphävs gäller datumen i originaltrycken, räknat i svensk tid.
  const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Stockholm'});
  for (const row of rows) {
    if (row.status==='upcoming' && today>=row.effective) row.status='active';
    if (row.repealedOn && today>=row.repealedOn) row.status='repealed';
  }
  data.statusText=row=>{
    if (row.status==='upcoming') return 'Träder i kraft '+row.effective;
    if (row.status==='repealed') return 'Upphävd'+(row.repealedOn?' '+row.repealedOn:'');
    return 'Gällande'+(row.effective?' från '+row.effective:'');
  };
  function item(row) {
    const li=document.createElement('li'), a=document.createElement('a');
    const code=document.createElement('strong'), title=document.createElement('span');
    const meta=document.createElement('small');
    a.href=row.url;
    a.target='_blank';
    a.rel='noopener noreferrer';
    code.textContent=row.series+' '+row.id;
    title.textContent=row.title;
    meta.textContent=data.statusText(row)+' · '+row.type;
    if (row.replaces) meta.textContent+=' · Ersätter FFFS '+row.replaces;
    if (row.repealedBy) meta.textContent+=row.status==='repealed' ?
      ' · Upphävd genom FFFS '+row.repealedBy : ' · Upphör '+row.repealedOn+' genom FFFS '+row.repealedBy;
    if (row.registerDate) meta.textContent+=' · FI:s registerrad anger '+row.registerDate+
      '. Här används datumet i den utfärdade föreskriften.';
    const base=bases.get(row.series+row.parent);
    if (row.status==='active' && base?.status==='repealed') {
      meta.textContent+=' · Grundförfattningen '+base.id+' är upphävd';
    }
    a.append(code,title,meta);
    li.append(a);
    if (row.original) {
      const source=document.createElement('a');
      source.href=row.original;
      source.target='_blank';
      source.rel='noopener noreferrer';
      source.className='fi-original';
      source.textContent='Ikraftträdande i FFFS '+row.id+' (PDF, s. '+row.original.split('#page=')[1]+') ↗';
      li.append(source);
    }
    return li;
  }
  function render() {
    const status=statuses.find(r=>r.checked).value;
    const q=normalize(search.value.trim());
    const code=q.match(/^(?:([bf]ffs)\s*)?(\d{4})\s*:\s*(\d+)$/);
    const numbered=r=>(!code[1] || code[1]===r.series.toLowerCase()) && code[2]+':'+code[3]===r.id;
    const words=q.split(/\s+/);
    const matches=rows.filter(r=>{
      if (status!=='all' && r.status!==status || type.value && r.type!==type.value) return false;
      if (code) return numbered(r);
      return words.every(w=>searchText.get(r).includes(w));
    });
    const total=matches.length, end=expanded?total:Math.min(start+size,total);
    list.replaceChildren(...matches.slice(start,end).map(item));
    count.textContent=total ? (start+1)+'–'+end+' av '+total+(total===1?' träff':' träffar') :
      'Inga träffar. Prova en annan status, typ eller sökning.';
    const other=!total && code && rows.find(numbered);
    get('other').hidden=!other;
    if (other) {
      const radio=statuses.find(r=>r.value===other.status);
      count.textContent=other.series+' '+other.id+' · '+data.statusText(other);
      get('other').textContent='Visa under '+radio.parentElement.textContent;
      get('other').onclick=()=>{
        type.value='';
        radio.checked=true;
        filter();
        list.querySelector('a').focus();
      };
    }
    get('reset').hidden=status==='active' && !type.value && !q;
    get('pages').hidden=total<=size;
    get('prev').disabled=start===0;
    get('next').disabled=end===total;
    get('expand').textContent=expanded?'Visa 10 i taget':'Visa alla '+total;
  }
  function filter() {
    start=0;
    expanded=false;
    render();
  }
  function page(offset) {
    start+=offset;
    render();
    count.focus({preventScroll:true});
    count.scrollIntoView({block:'start'});
  }
  get('next').onclick=()=>page(size);
  get('prev').onclick=()=>page(-size);
  get('expand').onclick=()=>{
    expanded=!expanded;
    page(-start);
  };
  get('reset').onclick=()=>{
    statuses[0].checked=true;
    type.value=search.value='';
    filter();
    search.focus();
  };
  for (const radio of statuses) radio.onchange=filter;
  type.onchange=filter;
  search.oninput=filter;
  get('checked').textContent='Kontrollerat '+data.checked;
  get('fallback').hidden=true;
  get('catalog').hidden=false;
  filter();
  window.addEventListener('pageshow',e=>{ if (!e.persisted) filter(); });
})();

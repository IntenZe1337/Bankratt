'use strict';
// Delad tolkning för portalens sökfält och läsrutorna. Slå bara upp kända lagrum.
window.bankrattDel = function (key,row) {
  const def=key?.match(/^d(\d+)(?:l([a-z]))?$/);
  if(def) {
    const term=row?.terms?.[Number(def[1])-1];
    return (term?'Uttrycket '+term.name:'Definitionspost '+def[1])+(def[2]?' led '+def[2]:'');
  }
  const part=key?.match(/^s(\d+)(?:p(\d+[a-z]?))?(?:l([a-z]))?$/);
  return part ? part[1]+' st.'+(part[2]?' '+part[2]+' p.':'')+(part[3]?' led '+part[3]:'') : '';
};

window.bankrattNivaer = function (row) {
  const parts=[], seen=new Set(), duplicates=new Set();
  if (!row?.text || row.status) return parts;
  function add(id,text,at,end) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
    parts.push({id,text,at,end});
  }
  let offset=0;
  row.text.split(/\n{2,}/).forEach((text,index)=>{
    const parent='s'+(index+1), lines=text.split('\n');
    add(parent,text,offset,offset+lines.length);
    let point=parent;
    lines.forEach((line,j)=>{
      const item=line.match(/^(\d+(?: [a-z])?)\. /), sub=line.match(/^([a-z])\) /);
      if (item) {
        point=parent+'p'+item[1].replace(/ /g,'');
        let end=j+1;
        while (end<lines.length && /^[a-z]\) /.test(lines[end])) end++;
        add(point,lines.slice(j,end).join('\n'),offset+j,offset+end);
      } else if (sub) add(point+'l'+sub[1],line,offset+j,offset+j+1);
    });
    offset+=lines.length;
  });
  if (row.terms?.length) {
    const lines=row.text.split('\n').filter(Boolean);
    let at=0;
    for(const [i,t] of row.terms.entries()){
      at=lines.findIndex((line,j)=>j>=at&&line.startsWith(t.name+':'));
      if(at<0) break;
      const end=at+1+t.led.length, key='d'+(i+1);
      add(key,lines.slice(at,end).join('\n'),at,end);
      t.led.forEach((v,j)=>add(key+'l'+v,lines[at+1+j],at+1+j,at+2+j));
      at=end;
    }
  }
  return parts.filter(p=>!duplicates.has(p.id));
};

// Välj den senaste lydelsen som har börjat gälla enligt svensk tid.
window.bankrattIdag = () => new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Stockholm'});
window.bankrattDatum = function (law) {
  const today=window.bankrattIdag();
  return law.dates.filter(day=>day<=today).at(-1) || law.dates[0];
};

window.bankrattUppslag = function (value, within, byId, date) {
  const input = value.trim().toLowerCase();
  const found = [];
  for (const law of Object.values(window.bankrattLagar)) {
    if (within && within !== law.slug) continue;
    const name=law.slug==='fl'?'(?:fl|förvaltningslagen)':law.slug;
    let stripped = input.replace(new RegExp('^' + name + '\\s*|\\s*(?:i\\s+)?' + name + '$'), '').trim();
    if ((stripped!==input && !/^\d/.test(stripped)) || /^(definition|uttrycket) /.test(input)) {
      const term=stripped.replace(/^(?:definition(?: av)?|uttrycket)\s+/,'');
      for (const [name,[target,code]] of Object.entries(law.terms||{})) {
        const [title,sub]=term.split(' led ');
        if(title!==name&&!law.forms?.[name]?.includes(title)) continue;
        const level=code+(sub?'l'+sub:'');
        const row=byId?.get(target);
        const parts=law.changedParts?.[date||window.bankrattDatum(law)]?.[target] || law.parts?.[target] || [];
        if (!parts.includes(level) || (byId && !window.bankrattNivaer(row).some(p=>p.id===level))) continue;
        found.push([name+(sub?' led '+sub:''),law.abbr+' · Definition','lagar.html#'+law.slug+'/'+target+'!'+level,target,level]);
      }
      if(found.length)continue;
    }
    const transition=stripped.match(/^(?:övergång(?:sbestämmelser)?\s+)(?:sfs\s*)?(\d{4}):(\d+)$/);
    if (transition) {
      const id='T'+transition[1]+'-'+transition[2];
      if (law.ids.includes(id)) found.push(['Övergångsbestämmelser '+transition[1]+':'+transition[2],law.abbr,'lagar.html#'+law.slug+'/'+id,id]);
      continue;
    }
    const definition=stripped.match(/\s+definitionspost\s+(\d+)(?:\s+led\s+([a-z]))?$/);
    if(definition) stripped=stripped.slice(0,definition.index);
    const words=['första','andra','tredje','fjärde','femte','sjätte','sjunde','åttonde','nionde','tionde'];
    let level=definition?'d'+definition[1]+(definition[2]?'l'+definition[2]:''):'';
    const part=stripped.match(/\s+(första|andra|tredje|fjärde|femte|sjätte|sjunde|åttonde|nionde|tionde|\d+)\s*(?:st(?:\.|ycket)?)(?:\s+(?:punkt(?:en)?\s+)?(\d+[a-z]?)(?:\s*p\.?)?)?(?:\s+(?:led\s+)?([a-z])\)?)?$/);
    if (part) {
      stripped=stripped.slice(0,part.index).trim();
      level='s'+(Number(part[1])||words.indexOf(part[1])+1)+(part[2]?'p'+part[2]:'')+(part[3]?'l'+part[3]:'');
    }
    const ref = stripped.match(/^(\d+\s*[a-z]?)\s*(?:kap\.?|:|\.)\s*(\d+\s*[a-z]?)\s*§?$/);
    const chapter = stripped.match(/^(\d+\s*[a-z]?)\s*kap\.?$/);
    // Ett ensamt tal i portalens sökfält kan också vara en punkt i en riktlinje.
    const single = (within || stripped!==input || stripped.endsWith('§')) && stripped.match(/^(\d+\s*[a-z]?)\s*§?$/);
    if (!ref && !chapter && !single) continue;
    const prefix = single ? 'P' : 'K' + (ref || chapter)[1].replace(/\s/g, '') + 'P';
    const id = single ? 'P'+single[1].trim().replace(/\s/g,'') :
      ref ? prefix + ref[2].replace(/\s/g, '') : law.ids.find(id => id.startsWith(prefix));
    if (!law.ids.includes(id)) continue;
    if (level && (chapter || !(byId ? window.bankrattNivaer(byId.get(id)).some(p=>p.id===level) : (law.changedParts?.[date||window.bankrattDatum(law)]?.[id] || law.parts?.[id])?.includes(level)))) continue;
    const display = text => text.replace(/(\d)([a-z])/, '$1 $2');
    const [ch, nr] = id.slice(1).split('P');
    const provision = single ? display(id.slice(1))+' §' : display(ch) + ' kap.' + (ref ? ' ' + display(nr) + ' §' : '');
    const label = provision + (level?' '+window.bankrattDel(level):'') + ' ' + law.abbr;
    found.push([label, law.name, 'lagar.html#' + law.slug + '/' + id + (level?'!'+level:''), id, level]);
  }
  return found;
};

'use strict';
// Håll direkta uppslag åtskilda från portalens ämnes- och titelsökning.
(() => {
  const data = window.bankrattModuler;
  const norm = s => s.trim().toLowerCase().replace(/\s+/g,' ')
    .replace(/, /g,' ').replace(/(\d)\s*\.\s*(?=\d)/g,'$1.')
    .replace(/\s*\(\s*([a-z]+|\d+)\s*\)/g,' $1')
    .replace(/(\d)\s+([a-z])(?=\.|$)/g,'$1$2');
  const eu = new Map(), points = new Map();
  function add(map, key, value) {
    if (!map.has(key)) map.set(key,[]);
    map.get(key).push(value);
  }
  for (const [id,label] of Object.entries(data?.irk || {})) {
    add(eu,norm(label),[label,id]);
  }
  for (const [id,[point,section]] of Object.entries(data?.oup || {})) {
    const lang=id.slice(0,2);
    add(points,lang+' '+norm(point),['ÖUP '+point,lang.toUpperCase()+' · '+section.replace(/^t/,'Avdelning '),id]);
  }
  const ids = new Set(data?.law);
  const euName = /^(crr|crd|575\/2013|2013\/36\/eu|529\/2014|2022\/439|2018\/171|2021\/930|eba\/(?:gl|rep)\/\d{4}\/\d+)(?:\s+|$)/;
  const clean = q => q.replace(/^(?:rts |(?:delegerad )?(?:förordning|direktiv) (?:\(eu\) )?(?:nr )?)/,'');
  function euro(q) {
    q=clean(q);
    const suffix=q.match(/^(.+?) (?:i )?(crr|crd|\d+\/\d+(?:\/eu)?|eba\/(?:gl|rep)\/\d{4}\/\d+)$/);
    if (suffix) q=suffix[2]+' '+suffix[1];
    const m=q.match(euName);
    if (!m) return;
    const source=({'575/2013':'crr','2013/36/eu':'crd'})[m[1]]||m[1];
    const rest=q.slice(m[0].length).replace(/^(?:artikel|art\.?|punkt|p\.?)\s*/,'');
    return norm(source+' '+rest);
  }
  function lookup(value,{irk,oup,law}) {
    const q=value.trim().toLowerCase().replace(/\s+/g,' ');
    const sw=q.replace(/^tillsynslagen\s*|\s*(?:i )?tillsynslagen$/,'');
    if (/^(?:sfs\s*)?2014:\s*968$/.test(q)) return [['Tillsynslagen','2014:968',law]];
    const p=sw.match(/^(\d+\s*[a-z]?)\s*(?:kap\.?|:|\.)\s*(\d+\s*[a-z]?)\s*§?$/);
    if (p && !/^\d{4}:/.test(sw)) {
      const id=('K'+p[1]+'P'+p[2]).replace(/\s/g,'');
      const rows=sw===q ? window.bankrattUppslag(q) : [];
      if (ids.has(id)) rows.unshift([p[1]+' kap. '+p[2]+' §','Tillsynslagen',law+'#'+id+'~comment']);
      return rows;
    }
    const asked=q.replace(/^(?:öup|oup|srep|eba\/gl\/2026\/06) +/,'');
    const language=asked.match(/^(en|sv|engelska|svenska) /);
    if (q==='eba/gl/2026/06') return [['ÖUP','EBA/GL/2026/06',oup]];
    if (asked!==q || language || /^(?:paragraph|punkt|p\.?) \d/.test(q) || /^(?:73|22 ?b|21 ?b|10|37|292|333|337|342)$/.test(q)) {
      const lang=language?.[1].slice(0,2)||(/^(?:paragraph |21 ?b$)/.test(q)?'en':'sv');
      const key=norm(asked.replace(/^(?:en|sv|engelska|svenska) /,'').replace(/^(?:paragraph|punkt|p\.?)\s*/, ''));
      if (/^\d/.test(key)) return (points.get(lang+' '+key)||[]).map(([label,section,id])=>[label,section,oup+'#'+id]);
    }
    const key=eu.has(norm(q)) ? norm(q) : euro(q);
    if (key && (eu.has(key) || /\d/.test(key))) {
      const items=eu.get(key);
      if (!items && !/\d/.test(key.split(' ').slice(1).join(' ')) && !euName.test(key)) return;
      return (items||[]).map(([label,id])=>[label,'IRK · '+id.split('-')[0].toUpperCase(),
        irk+(id.startsWith('crr-')&&!id.endsWith('-top')?'?v=20260626':'')+'#'+id]);
    }
  }
  window.bankrattModuluppslag=lookup;
})();

'use strict';
// Håll direkta uppslag åtskilda från portalens ämnes- och titelsökning.
(() => {
  const data = window.bankrattModuler;
  const norm = s => s.trim().toLowerCase().replace(/\s+/g,' ')
    .replace(/\b([ivx]+)\)?\.(?=\d)/g,'$1 ').replace(/\b([ivx]+)\)(?=\s|$)/g,'$1')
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
  for (const [id,[point,section,aliases=[]]] of Object.entries(data?.oup || {})) {
    const lang=id.slice(0,2);
    const item=['ÖUP '+point,lang.toUpperCase()+' · '+section.replace(/^t/,'Avdelning '),id];
    add(points,lang+' '+norm(point),item);
    for (const alias of aliases) add(points,lang+' '+norm(alias),item);
    if (id.includes('-h-p') && point.includes(' · ')) add(points,lang+' '+norm(point.split(' · ')[0]),item);
  }
  // Nya dokument indexeras på de enheter som finns i respektive utgåva.
  for (const [prefix,code,units,recitals] of [
    ['d598','2021/598',7,12],['d183','183/2014',7,15],
    ['i100','2016/100',14,16],['gcrm','EBA/GL/2020/05',47,0]
  ]) {
    const index=(name,num)=>add(eu,norm(code+name),[code+name,prefix+'-'+num]);
    index('','top');
    for(let n=1;n<=units;n++) index(' '+n,n);
    for(let n=1;n<=recitals;n++) index(' skäl '+n,'s'+n);
    if(prefix==='d598') ['I','II','III','IV'].forEach((nr,i)=>index(' bilaga '+nr,'bil'+(i+1)));
  }
  const ids = new Set(data?.law);
  const euName = /^(crr|crd|575\/2013|2013\/36\/eu|529\/2014|2022\/439|2018\/171|2021\/930|183\/2014|2016\/100|2021\/598|eba\/(?:gl|rep)\/\d{4}\/\d+)(?:\s+|$)/;
  const clean = q => q.replace(/^(?:rts |(?:kommissionens )?(?:(?:delegerade? )?(?:förordning|direktiv)|genomförandeförordning) (?:\(eu\) )?(?:nr )?)/,'');
  function euro(q) {
    q=clean(q);
    const suffix=q.match(/^(.+?) (?:i )?(crr|crd|\d+\/\d+(?:\/eu)?|eba\/(?:gl|rep)\/\d{4}\/\d+)$/);
    if (suffix) q=suffix[2]+' '+suffix[1];
    const m=q.match(euName);
    if (!m) return;
    const source=({'575/2013':'crr','2013/36/eu':'crd'})[m[1]]||m[1];
    const rest=q.slice(m[0].length).replace(/^(?:artikel|art\.?|punkt|p\.?)\s*/,'');
    const precise=rest.replace(/(\d[a-z]?)\s*\((\d+)\)/g,'$1.$2')
      .replace(/(\d+)\s*\(([a-z])\)/g,'$1 $2')
      .replace(/(\d)\s+(?:punkt|p\.)\s*(\d+)/,'$1.$2').replace(/ led | punkt (?=[a-z]$)/,' ');
    return norm(source+' '+precise);
  }
  const same=new Set(data?.same);
  const datedCrr=new Map();
  function crrEdition(date,query,crr) {
    const code=date.replaceAll('-','');
    if(code!=='20260626' && !data?.crr?.[code]) return [];
    if (!datedCrr.has(code)) {
      const byName=new Map(), [removed,extra]=data.crr[code]||[[],{}];
      const skip=new Set([...removed,...Object.keys(extra)]);
      for (const [id,label] of Object.entries(data.irk)) {
        if(id.startsWith('crr-')&&!skip.has(id)) add(byName,norm(label),[label,id]);
      }
      for(const [id,label] of Object.entries(extra)) add(byName,norm(label),[label,id]);
      datedCrr.set(code,byName);
    }
    const names=datedCrr.get(code);
    const key=names.has(norm(query)) ? norm(query) : euro(query);
    return (names.get(key)||[]).map(([label,id])=>[label,'CRR · '+date,crr+'&v='+code+'#'+id]);
  }
  function supervision(input,law) {
    const split=input.match(/^(?:(\d{4}-\d\d-\d\d) )?(\d+\s*[a-z]?)\s*(?:kap\.?|:|\.)\s*(\d+(?:\s*[a-z](?!\w))?)\s*§?(?:\s+(.+))?$/);
    if(!split || (!split[1]&&!split[4])) return;
    const day=split[1]||window.bankrattIdag();
    if (Number.isNaN(Date.parse(day)) || new Date(day).toISOString().slice(0,10)!==day) return [];
    const key=('K'+split[2]+'P'+split[3]).replace(/\s/g,'');
    const versions=data?.units?.[key]||[];
    const chosen=versions.find(([start,end])=>start<=day && (!end||day<end));
    if(!chosen) return [];
    const title=split[2]+' kap. '+split[3]+' §';
    const target=law+'?lydelse='+day;
    const sub='Tillsynslagen · '+day;
    if(!split[4]) return [[title,sub,target+'#'+key]];
    const words=['första','andra','tredje','fjärde','femte','sjätte','sjunde','åttonde','nionde','tionde'];
    const raw=split[4].replace(/,\s*/g,' ').replace(/^(\S+) stycket/, (s,w)=>words.includes(w)?(words.indexOf(w)+1)+' st.':s);
    const level=raw.match(/^(?:(\d+) (?:st\.?|stycket)\s*)?(?:(?:punkt(?:en)? |p\.? )?(\d+[a-z]?)(?: p\.?)?\s*)?(?:(?:led(?:et)? )?([a-z])\)?)?$/);
    if (!level) return [];
    const rows=[];
    for (const [id,line] of Object.entries(chosen[2])) {
      const [,st,num,led]=id.match(/^s(\d+)(?:p(\d+[a-z]?))?(?:l([a-z]))?$/);
      if ((level[1] && level[1]!==st) || (level[2]||'')!==(num||'') || (level[3]||'')!==(led||'')) continue;
      rows.push([title+' '+window.bankrattDel(id),sub,target+'&rad='+line+'#'+key]);
    }
    return rows;
  }
  // Juni 2026. Numreringen börjar om i varje kapitel. Kreditrisk hoppar från 311 till 325.
  const ecbChapters=[
    ['foreword','Förord',9,/^(?:forord|foreword)$/],
    ['principles','Övergripande principer',101,/^(?:(?:(?:allmanna|overgripande) )?principer|(?:general )?principles)$/],
    ['credit','Kreditrisk',335,/^(?:kreditrisk|credit(?: risk)?)$/],
    ['market2','Marknadsrisk CRR2',191,/^(?:(?:marknadsrisk|market risk)(?: crr ?2)?|market2)$/],
    ['market3','Marknadsrisk CRR3',184,/^(?:(?:marknadsrisk|market risk)(?: crr ?3)?|market3)$/],
    ['counterparty','Motpartskreditrisk',125,/^(?:motpartskreditrisk|motpartsrisk|counterparty(?: credit risk)?)$/]
  ];
  const ecbTopics=[
    ['principles','Övergripande principer · alla 101 punkter',/^(?:(?:allmanna|overgripande) )?principer$|^(?:overarching |general )?principles$/],
    ['matrix','Granskningsmatris · ECB och rättskällorna',/^(?:(?:gransknings|kall)?matris(?:en)?|matrix)$/],
    ['matrix-178','Granskningsmatris · CRR artikel 178',/^(?:granskningsmatris|matris|matrix) (?:crr )?(?:artikel )?178$/],
    ['credit','Kreditrisk · alla 319 punkter',/^(?:kreditrisk|credit risk|irk)$/],
    ['pd','Kalibrering av PD',/^(?:pd(?: calibration| kalibrering)?|kalibrering (?:av )?pd|calibration of pd)$/],
    ['lgd','LGD vid ekonomisk nedgång',
      /^(?:lgd(?: (?:vid )?(?:downturn|lagkonjunktur|konjunkturnedgang|ekonomisk nedgang))?|(?:downturn|nedgangs) lgd)$/],
    ['moc','Försiktighetsmarginal (MoC)',/^(?:moc|margins? of conservatism|forsiktighetsmarginal(?:er)?)$/],
    ['178','Hänvisningar till artikel 178 i CRR',/^(?:crr )?(?:art\.?|artikel|article) 178(?: (?:i |of the )?crr)?$/],
    ['own','Egna bedömningar',/^(?:egna bedomningar|own assessments?|ai(?: bedomningar)?)$/]
  ];
  function ecb(input,crr) {
    const root=crr+'#ecb-', title='ECB guide to internal models';
    if(!input) return [[title,'Juni 2026',root+'top']];
    // Ett nummer utan kapitel eller ordet ”punkt” avser som tidigare PDF-sidan.
    const page=input.match(/^(?:pdf[- ]?)?(?:sida|s\.|page)?\s*(\d+)$/);
    if(page) {
      const n=Number(page[1]);
      return n>0 && n<=374 ? [[title,'PDF-sida '+n,root+'p'+n]] : [];
    }
    const q=input.normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/([a-z])[-–](?=[a-z])/g,'$1 ');
    for(const [key,label,pattern] of ecbTopics) {
      if(pattern.test(q)) return [[label,'Sök i '+title,root+'find-'+key]];
    }
    const ref=q.replace(/\b(?:punkt(?:en)?|p\.?|paragraph|para\.?)\s*(?=\d)/,'');
    const first=ref.match(/^(\d+)(?: (?:i )?(.+))?$/);
    const last=ref.match(/^(.+) (\d+)$/);
    if(!first && !last) return;
    const n=Number(first ? first[1] : last[2]);
    const chapter=first ? first[2] : last[1];
    return ecbChapters.filter(([key, , end, pattern])=>
      (!chapter || pattern.test(chapter)) && n>=1 && n<=end &&
      !(key==='credit' && n>311 && n<325)
    ).map(([key,label])=>[label+' · punkt '+n,title,root+key+'-'+n]);
  }
  function lookup(value,{irk,crr,oup,law}) {
    const q=value.trim().toLowerCase().replace(/\s+/g,' ');
    const guide=q.match(/^ecb(?: guide to internal models)?(?: (.+))?$/);
    if(guide) return ecb(guide[1],crr);
    const pdf=q.match(/^(eba\/(?:gl|rep)\/\d{4}\/\d+)(?: (sv|en|svenska|engelska))? (?:s\.?|sid\.?|sida|page|pdf)\s*(\d+)$/);
    if(pdf) {
      const [,doc,lang,page]=pdf;
      const matches=Object.entries(data?.pdf||{}).filter(([,v])=>v[0]===doc);
      if(matches.length) return matches.filter(([,v])=>
        (!lang || v[1]===lang.slice(0,2)) && v[2]<=Number(page) && Number(page)<=v[3])
        .map(([code,v])=>[doc.toUpperCase()+' · '+v[1].toUpperCase()+' · s. '+Number(page),
          'PDF-sida · textutdrag',irk+'#ebapdf-'+code+'-'+Number(page)]);
    }
    const date=q.match(/^(\w+) (\d{4}-\d\d-\d\d) (.+)$/);
    if (date?.[1]==='crr') return crrEdition(date[2],'crr '+date[3],crr);
    if (date && Object.hasOwn(window.bankrattLagar,date[1])) {
      const meta=window.bankrattLagar[date[1]];
      if (!meta.dates.includes(date[2])) return [];
      return window.bankrattUppslag(date[3],meta.slug,null,date[2]).map(([a,b,c])=>[a,b+' · '+date[2],c+'@'+date[2]]);
    }
    const sw=q.replace(/^tillsynslagen\s*|\s*(?:i )?tillsynslagen$/,'');
    if(sw!==q) {
      const precise=supervision(sw,law);
      if(precise) return precise;
    }
    if (/^(?:sfs\s*)?2014:\s*968$/.test(q)) return [['Tillsynslagen','2014:968',law+'#tillsynslagen']];
    const p=sw.match(/^(\d+\s*[a-z]?)\s*(?:kap\.?|:|\.)\s*(\d+\s*[a-z]?)\s*§?$/);
    if (p && !/^\d{4}:/.test(sw)) {
      const id=('K'+p[1]+'P'+p[2]).replace(/\s/g,'');
      const rows=sw===q ? window.bankrattUppslag(q) : [];
      if (ids.has(id)) rows.unshift([p[1]+' kap. '+p[2]+' §','Tillsynslagen',law+'#'+id+'~comment']);
      return rows;
    }
    const asked=q.replace(/^(?:öup|oup|srep|eba\/gl\/2026\/06) +/,'');
    const language=asked.match(/^(en|sv|engelska|svenska) /);
    if (['öup','oup','srep','eba/gl/2026/06'].includes(q))
      return [['EBA:s riktlinjer om ÖUP','EBA/GL/2026/06',oup+'#eba-gl-2026-06']];
    if (asked!==q || language || /^(?:paragraph|punkt|p\.?) \d/.test(q) || /^(?:73|22 ?b|21 ?b|10|37|292|333|337|342)$/.test(q)) {
      const lang=language?.[1].slice(0,2)||(/^(?:paragraph |21 ?b$)/.test(q)?'en':'sv');
      const key=norm(asked.replace(/^(?:en|sv|engelska|svenska) /,'').replace(/^(?:paragraph|punkt|p\.?)\s*(?=\d)/, ''));
      const key2=lang+' '+key.replace(/^diagram /,'figur ');
      if (/^\d/.test(key)||points.has(key2)) return [...new Set(points.get(key2)||[])].map(([label,section,id])=>[label,section,oup+'#'+id]);
    }
    const dated=q.match(/^crd (2027-01-11|2026-07-11) (.+)$/);
    const plain=dated?'crd '+dated[2]:q;
    const key=eu.has(norm(plain)) ? norm(plain) : euro(plain);
    if (key && (eu.has(key) || /\d/.test(key))) {
      const items=eu.get(key);
      if (!items && !/\d/.test(key.split(' ').slice(1).join(' ')) && !euName.test(key)) return;
      // En oförändrad artikel ligger bara en gång i indexet. Behåll källdatumet.
      const selected=(items||[]).map(([label,id])=>{
        if (dated?.[1]==='2027-01-11' && id.startsWith('dcrd-') && same.has(id.split('-')[1]))
          return [label,'crd2027-'+id.slice(5)];
        return [label,id];
      });
      // Från den 11 januari 2027 visas den nya CRD-lydelsen först.
      if (!dated && window.bankrattIdag()>='2027-01-11')
        selected.sort((a,b)=>b[1].startsWith('crd2027-')-a[1].startsWith('crd2027-'));
      return selected.filter(([,id])=>!dated||id.startsWith('crd2027-')===(dated[1]==='2027-01-11'))
        .map(([label,id])=>{
          if (id.startsWith('crr-')) {
            const href=crr+(id.endsWith('-top')?'':'&v=20260626')+'#'+id;
            return [label,'Tillsynsförordningen (CRR)',href];
          }
          const source=id.startsWith('crd2027-')?'CRD 2027-01-11':
            id.startsWith('dcrd-')?'CRD 2026-07-11':'IRK · '+id.split('-')[0].toUpperCase();
          const base=/^(dcrd|d529|d439|gdod|gpd|hval|gdt|d171|d930|d598|d183|i100|ecb|gcrm)-/.test(id)?crr:irk;
          return [label,source,base+'#'+id];
        });
    }
  }
  window.bankrattModuluppslag=lookup;
})();

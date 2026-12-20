'use strict';
(async()=>{
  const message=document.querySelector('#message'), panes=[...document.querySelectorAll('iframe')];
  const paths=['lagar.html','../crr-rts-lasare/','../oup-lasare/','../tillsynslagen-lasare/']
    .map(x=>new URL(x,location.href).pathname);
  function checked(value) {
    const url=new URL(value,location.href);
    const allowed={
      v:/^\d{8}$/,sv:/^[01]$/,en:/^(?:l|r|lr)$/,lydelse:/^\d{4}-\d\d-\d\d$/,
      rad:/^\d{1,5}$/,d:/^\d{4}-?\d\d-?\d\d$/,compareDay:/^1$/,w:/^\d{8}$/,c:/^\d{8}$/,
      b:/^[a-z][a-z0-9]+-[a-zA-Z0-9_.-]+$/
    };
    if (url.pathname===paths[1] && /^#(crr|dcrd|d529|d439|gdod|gpd|hval|gdt|d171|d930|d598|d183|i100|ecb|gcrm)-/.test(url.hash)) allowed.portal=/^bankratt$/;
    if(url.origin!==location.origin || url.username || url.password || !paths.includes(url.pathname) ||
       !/^#[a-zA-Z0-9!._@~:\/-]+$|^$/.test(url.hash) ||
       [...url.searchParams].some(([k,v])=>!Object.hasOwn(allowed,k)||!allowed[k].test(v)||url.searchParams.getAll(k).length!==1))
      throw Error('Vyn kan bara innehålla adresser till de fyra läsarna med lagrum och datum.');
    return url;
  }
  try {
    const res=await fetch('./index.html');
    if(!res.ok) throw Error('Katalogen är inte tillgänglig.');
    const dom=new DOMParser().parseFromString(await res.text(),'text/html');
    const catalog=[...dom.querySelectorAll('.catalog a.source:not(#irk-kallor a)')].map(a=>[
      a.getAttribute('aria-label') || a.textContent.trim(), checked(a.getAttribute('href'))
    ]);
    const choices=[...document.querySelectorAll('select')];
    const start=location.hash?location.hash.slice(1).split('|').map(v=>checked(decodeURIComponent(v))):catalog.slice(0,2).map(x=>x[1]);
    if(start.length!==2) throw Error('Adressen måste innehålla två källor.');
    function assign(i,url) {
      const row=catalog.find(([,href])=>href.href===url.href);
      const select=choices[i];
      select.querySelector('[data-custom]')?.remove();
      if (!row) {
        const key=url.hash.slice(1).split('-')[0];
        const from=catalog.find(([,u])=>u.pathname===url.pathname &&
          (!url.pathname.includes('crr-rts') || u.hash.startsWith('#'+key+'-')));
        const label=(from?.[0]||key)+' · '+url.hash.slice(1)+(url.searchParams.get('lydelse')?' · '+url.searchParams.get('lydelse'):'');
        const opt=new Option(label,url.href);opt.dataset.custom='1';select.add(opt);
      }
      select.value=url.href;
      panes[i].src=url.href;
    }
    function syncTheme() {
      for (const pane of panes) {
        // Den andra rutan kan ha ett dokument men ännu inget rotelement.
        const root=pane.contentDocument?.documentElement;
        if(root) root.dataset.theme=document.documentElement.dataset.theme;
      }
    }
    choices.forEach((select,i)=>{
      for(const [name,url] of catalog) select.add(new Option(name,url.href));
      select.onchange=()=>assign(i,checked(select.value));
      panes[i].onload=syncTheme;
      assign(i,start[i]);
    });
    document.querySelector('.theme').addEventListener('click',syncTheme);
    document.querySelector('#share').onclick=async()=>{
      try {
        const links=panes.map(frame=>checked(frame.contentWindow.location.href));
        const hash='#'+links.map(url=>encodeURIComponent(url.pathname+url.search+url.hash)).join('|');
        history.replaceState(null,'',location.pathname+hash);
        try {
          await navigator.clipboard.writeText(location.href);
          message.textContent='Länk till båda adresserna kopierad. Dela daterade länkar för att bevara lydelsen.';
        } catch { message.textContent=location.href; }
      } catch(e) {message.textContent=e.message;}
    };
  } catch(e) {message.textContent=e.message;}
})();

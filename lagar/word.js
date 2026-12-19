'use strict';
(() => {
// ZIP, XML-escaping och nedladdning från IRK:s app/reader.js (87ab1e8).
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zip(files){
  const enc=new TextEncoder(),parts=[],cd=[];let off=0;
  const u16=n=>[n&255,(n>>>8)&255],u32=n=>[n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255];
  files.forEach(([name,str])=>{const nm=enc.encode(name),data=str instanceof Uint8Array?str:enc.encode(str),c=crc32(data);
    const lh=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(data.length),...u32(data.length),...u16(nm.length),...u16(0)]);
    parts.push(lh,nm,data);
    cd.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(data.length),...u32(data.length),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nm);
    off+=lh.length+nm.length+data.length});
  const cdl=cd.reduce((s,x)=>s+x.length,0);
  const end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cdl),...u32(off),...u16(0)]);
  return new Blob([...parts,...cd,end],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
function xe(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'')}

window.bankrattWord=items=>{
  const ns='http://schemas.openxmlformats.org/';
  const para=(text,style='')=>'<w:p><w:r><w:rPr>'+style+'</w:rPr><w:t xml:space="preserve">'+xe(text)+'</w:t></w:r></w:p>';
  const relations=[];
  function linked(text,italic=false) {
    const target=text.split(' · ').at(-1);
    const style=italic?'<w:i/>':'';
    if (!/^https?:\/\//.test(target)) return para(text,style);
    let u;
    try { u=new URL(target); } catch {return para(text,style);}
    const reader=u.origin===location.origin && u.pathname===location.pathname &&
      !u.search && /^#[a-z0-9]+\/[A-Za-z0-9:!@-]+$/.test(u.hash);
    const printed=u.protocol==='https:' && /^(?:www\.)?(?:data\.riksdagen\.se|riksdagen\.se|svenskforfattningssamling\.se|rkrattsdb\.gov\.se)$/.test(u.hostname);
    if(u.username||u.password||(!reader&&!printed)) return para(text,style);
    const id='rId'+(relations.length+1);
    relations.push('<Relationship Id="'+id+'" Type="'+ns+'officeDocument/2006/relationships/hyperlink" Target="'+xe(u.href)+'" TargetMode="External"/>');
    return '<w:p><w:hyperlink r:id="'+id+'"><w:r><w:rPr>'+style+'<w:color w:val="145E52"/><w:u w:val="single"/></w:rPr><w:t xml:space="preserve">'+xe(text)+'</w:t></w:r></w:hyperlink></w:p>';
  }
  const notes=[];
  function footnotes(entries=[]) {
    if (!entries.length) return '';
    const markers=entries.map(note=>{
      const id=notes.length+1;
      notes.push('<w:footnote w:id="'+id+'"><w:p><w:r><w:footnoteRef/><w:t xml:space="preserve"> SFS-not '+xe(note)+'</w:t></w:r></w:p></w:footnote>');
      return '<w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:footnoteReference w:id="'+id+'"/></w:r>';
    });
    return '<w:p><w:r><w:t xml:space="preserve">Noter till SFS-utdraget </w:t></w:r>'+markers.join('<w:r><w:t>, </w:t></w:r>')+'</w:p>';
  }
  const content=items.map(({title,text,source,link,footnotes:entries})=>[
    para(title,'<w:b/><w:color w:val="145E52"/><w:sz w:val="26"/>'),
    ...text.split('\n').map(line=>para(line)),
    footnotes(entries),linked(source,true),linked(link),para('')
  ].join('')).join('');
  if(notes.length) relations.push('<Relationship Id="notes" Type="'+ns+'officeDocument/2006/relationships/footnotes" Target="footnotes.xml"/>');
  const files=[
    ['[Content_Types].xml','<Types xmlns="'+ns+'package/2006/content-types">'+
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'+
      (notes.length?'<Override PartName="/word/footnotes.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml"/>':'')+
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels','<Relationships xmlns="'+ns+'package/2006/relationships">'+
      '<Relationship Id="rId1" Type="'+ns+'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/_rels/document.xml.rels','<Relationships xmlns="'+ns+'package/2006/relationships">'+relations.join('')+'</Relationships>'],
    ['word/document.xml','<w:document xmlns:r="'+ns+'officeDocument/2006/relationships" xmlns:w="'+ns+'wordprocessingml/2006/main"><w:body>'+content+'<w:sectPr/></w:body></w:document>']
  ];
  if (notes.length) files.push(['word/footnotes.xml',
    '<w:footnotes xmlns:w="'+ns+'wordprocessingml/2006/main">'+
    '<w:footnote w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:footnote>'+
    '<w:footnote w:type="continuationSeparator" w:id="0"><w:p><w:r><w:continuationSeparator/></w:r></w:p></w:footnote>'+
    notes.join('')+'</w:footnotes>']);
  dl(zip(files),'Bankratt-citat.docx');
};
})();

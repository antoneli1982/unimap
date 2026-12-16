'use strict';
// XLSX local. As células são valores de texto, inclusive códigos com zeros à esquerda.
const FlowExcel=(()=>{
const Zip = (() => {
  const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = crcTable[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  async function deflateRaw(u8) {
    if (typeof CompressionStream === 'undefined') return null;
    try {
      const cs = new CompressionStream('deflate-raw');
      const w = cs.writable.getWriter(); w.write(u8); w.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      return new Uint8Array(buf);
    } catch (e) { return null; }
  }

  const td = new TextDecoder('utf-8'), te = new TextEncoder();

  function read(buf) {
    const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let e = u8.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Arquivo ZIP inválido (sem diretório central)');
    const total = dv.getUint16(e + 10, true), cdOff = dv.getUint32(e + 16, true);
    const entries = [];
    let p = cdOff;
    for (let i = 0; i < total; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('ZIP corrompido');
      const method = dv.getUint16(p + 10, true);
      const time = dv.getUint16(p + 12, true), date = dv.getUint16(p + 14, true);
      const csize = dv.getUint32(p + 20, true), usize = dv.getUint32(p + 24, true);
      const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
      const lho = dv.getUint32(p + 42, true);
      const name = td.decode(u8.subarray(p + 46, p + 46 + nlen));
      const lnlen = dv.getUint16(lho + 26, true), lxlen = dv.getUint16(lho + 28, true);
      const ds = lho + 30 + lnlen + lxlen;
      const raw = u8.subarray(ds, ds + csize);
      entries.push({ name, method, time, date, csize, usize, raw, crc:dv.getUint32(p+16,true) });
      p += 46 + nlen + xlen + clen;
    }
    return entries;
  }
  /* files: [{name, data:Uint8Array}] */
  async function write(files, when = new Date()) {
    const parts = [], central = [];
    let off = 0;
    const dosT = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1);
    const dosD = ((when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
    for (const f of files) {
      const nameB = te.encode(f.name), crc = crc32(f.data);
      let method = 8, comp = await deflateRaw(f.data);
      if (!comp || comp.length >= f.data.length) { method = 0; comp = f.data; }
      const lh = new Uint8Array(30 + nameB.length), dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true);
      dv.setUint16(8, method, true); dv.setUint16(10, dosT, true); dv.setUint16(12, dosD, true);
      dv.setUint32(14, crc, true); dv.setUint32(18, comp.length, true); dv.setUint32(22, f.data.length, true);
      dv.setUint16(26, nameB.length, true); lh.set(nameB, 30);
      parts.push(lh, comp);
      const ch = new Uint8Array(46 + nameB.length), cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, method, true); cv.setUint16(12, dosT, true); cv.setUint16(14, dosD, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, comp.length, true); cv.setUint32(24, f.data.length, true);
      cv.setUint16(28, nameB.length, true); cv.setUint32(42, off, true); ch.set(nameB, 46);
      central.push(ch);
      off += lh.length + comp.length;
    }
    const cdSize = central.reduce((s, c) => s + c.length, 0);
    const end = new Uint8Array(22), ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true); ev.setUint32(16, off, true);
    const all = new Uint8Array(off + cdSize + 22);
    let p = 0;
    for (const a of [...parts, ...central, end]) { all.set(a, p); p += a.length; }
    return all;
  }
 return {read,write,crc32};
})();
const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pkg='http://schemas.openxmlformats.org/package/2006/relationships';
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const encode=v=>String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/_x[0-9a-f]{4}_/gi,s=>'_x005F_'+s.slice(1)).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const yn=b=>b?'Sim':'Não';
const ports={up:'Cima',down:'Baixo',left:'Esquerda',right:'Direita'};
const styles=`<styleSheet xmlns="${main}"><fonts count="2"><font><sz val="11"/><color rgb="FF183249"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF164C70"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEAF3FA"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4">${[0,2,3,0].map((f,i)=>`<xf numFmtId="${i?49:0}" fontId="${i===1?1:0}" fillId="${f}" borderId="0" xfId="0" applyNumberFormat="1" applyFill="1" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`).join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
function worksheet({rows,widths}){
 const cols=widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1" style="3"/>`).join('');
 const data=rows.map((r,j)=>{
   const lines=Math.max(1,...r.map((v,i)=>String(v??'').split('\n').reduce((s,t)=>s+Math.max(1,Math.ceil(t.length/(widths[i]*.77))),0)));
   const cells=r.map((v,i)=>`<c r="${letters(i)}${j+1}" s="${j?2+j%2:1}" t="inlineStr"><is><t xml:space="preserve">${encode(v)}</t></is></c>`).join('');
   return `<row r="${j+1}" ht="${j?Math.min(400,lines*16+12):34}" customHeight="1">${cells}</row>`;
 }).join('');
 return `<worksheet xmlns="${main}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${data}</sheetData><autoFilter ref="A1:${letters(widths.length-1)}${rows.length}"/><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
}
function tables(d){
 const cfg=d.sese,free=!!d.free,book=[];
 const add=(name,widths,fields,rows,hidden=false)=>book.push({name,widths,rows:[fields,...rows],hidden});
 const metaRows=Object.entries(headerNames).map(([k,name])=>[name,headValue(k),k]);
 metaRows.push(['Modelo SESÉ',yn(cfg?.active),'sese'],['Modo',free?'Livre':'Automático','mode'],['Número de folhas',d.free?.length||'','pages'],['Estilo dos responsáveis',cfg?.roleStyle||'numbers','roleStyle'],['Estilo das observações',cfg?.noteStyle||'lower','noteStyle'],['Prévia para validação',yn(cfg?.preview),'preview']);
 add('Cabeçalho',[32,72,23],['Campo','Valor','Chave UniMap'],metaRows);
 const refs=n=>[(n.roleIds||[]).join(', '),n.boxRef,n.noteRef];
 if(free){
   const nodes=[],edges=[];
   d.free.forEach((p,j)=>{
     p.nodes.forEach((m,i)=>nodes.push([j+1,letters(i),symbols[m.kind],m.label,m.person,m.remarks,...refs(m),m.x,m.y,m.w,m.equalHeight,ports[m.yesPort],ports[m.noPort]]));
     p.edges.forEach(e=>edges.push([j+1,letters(e.a),letters(e.b),e.tag,ports[e.port]]));
   });
   add('Atividades',[10,9,23,42,23,54,18,19,19,10,10,12,12,15,15],['Folha','ID','Símbolo','Atividade','Responsável','Observações','IDs das funções','Ref. caixa','Ref. observação','X','Y','Largura','Altura','Lado Sim','Lado Não'],nodes);
   add('Ligações',[12,18,18,28,20],['Folha','Origem','Destino','Resposta','Lado'],edges);
 }else{
   add('Etapas',[42,23,24,50,33,33,16,15,18,18,20],['Atividade','Símbolo','Responsável','Observações','Sim','Não','Nova folha','Invertido','IDs das funções','Ref. caixa','Ref. observação'],d.steps.map(s=>[s.name,symbols[s.type],s.owner,s.notes,s.yes,s.no,yn(s.page),yn(s.flipped),...refs(s)]));
 }
 add('Responsáveis',[14,18,55],['ID','Referência','Função'],(cfg?.roles||[]).map(r=>[r.id,r.code,r.name]));
 add('Textos',[12,64,14,14],['Folha','Texto','X','Y'],(d.texts||[]).map(t=>[t.page+1,t.value,t.x,t.y]));
 add('Orientações',[27,92],['UniMap','Como editar'],[
  ['Importação','Mantenha os nomes das abas e colunas. Salve como .xlsx e use Importar Excel no Fluxograma Funcional.'],
  ['Cabeçalho','Edite a coluna Valor. Mantenha as chaves e o modo de desenho. Use {n} e {total} na paginação.'],
  ['Responsáveis','Na aba Responsáveis, associe cada ID a uma função. No modelo SESÉ, use os IDs separados por vírgula nas atividades.'],
  ['Referências','Deixe as referências em branco para a numeração automática. Estilos disponíveis: numbers, letters, lower e roman.'],
  ...(free?[['Atividades','Use um ID único por folha. X e Y indicam o centro do símbolo. Mantenha os símbolos dentro da área de atividades.'],['Ligações','Uma linha por seta. Use os IDs da mesma folha. Em uma decisão, informe Sim ou Não e escolha Cima, Baixo, Esquerda ou Direita. Deixe o lado vazio para o traçado automático.']]:[['Etapas','Edite na ordem do fluxo. Para uma decisão, escreva uma ação por linha em Sim e Não.']]),
  ['Símbolos',Object.values(symbols).join(' • ')],['Textos','Informe a folha, o texto livre e as coordenadas. Para mudar o logo, clique na imagem no próprio editor.']]);
 if(d.logo)add('Imagem',[35],['Logo UniMap'],d.logo.match(/.{1,28000}/g).map(v=>[v]),true);
 return book;
}
async function exportBytes(d){
 const data=tables(d),files=[],te=new TextEncoder();
 const add=(name,str)=>files.push({name,data:te.encode(xml+str)});
 const link=(id,type,target)=>`<Relationship Id="rId${id}" Type="${rel}/${type}" Target="${target}"/>`;
 const override=(name,type)=>`<Override PartName="/xl/${name}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${type}+xml"/>`;
 add('[Content_Types].xml',`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${override('workbook','sheet.main')}${override('styles','styles')}${data.map((t,i)=>override('worksheets/sheet'+(i+1),'worksheet')).join('')}</Types>`);
 add('_rels/.rels',`<Relationships xmlns="${pkg}">${link(1,'officeDocument','xl/workbook.xml')}</Relationships>`);
 add('xl/workbook.xml',`<workbook xmlns="${main}" xmlns:r="${rel}"><sheets>${data.map((t,i)=>`<sheet name="${t.name}" sheetId="${i+1}" r:id="rId${i+1}"${t.hidden?' state="hidden"':''}/>`).join('')}</sheets></workbook>`);
 add('xl/_rels/workbook.xml.rels',`<Relationships xmlns="${pkg}">${data.map((t,i)=>link(i+1,'worksheet','worksheets/sheet'+(i+1)+'.xml')).join('')}${link(data.length+1,'styles','styles.xml')}</Relationships>`);
 add('xl/styles.xml',styles);
 data.forEach((t,i)=>add('xl/worksheets/sheet'+(i+1)+'.xml',worksheet(t)));
 return Zip.write(files);
}
function check(ok,msg){if(!ok)throw Error(msg)}
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const all=(el,name)=>Array.from(el.getElementsByTagNameNS('*',name));
async function unpack(bytes){
 check(bytes.byteLength<=15e6,'Arquivo acima de 15 MB.');
 const map=new Map(Zip.read(bytes).map(e=>[e.name,e]));
 let remaining=36e6;
 async function readXML(path){
   const e=map.get(path);
   check(e&&e.usize<=remaining,'Planilha incompleta ou grande demais. Salve novamente como .xlsx.');
   remaining-=e.usize;
   let raw=e.raw;
   if(e.method===8){
     const reader=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
     raw=new Uint8Array(e.usize);let offset=0;
     while(true){
       const {done,value}=await reader.read();if(done)break;
       if(offset+value.length>raw.length){await reader.cancel();throw Error('Tamanho inválido no arquivo.')}
       raw.set(value,offset);offset+=value.length;
     }
   }
   check(raw.length===e.usize&&Zip.crc32(raw)===e.crc,'O arquivo está corrompido.');
   const str=new TextDecoder().decode(raw);
   check(!/<!DOCTYPE|<!ENTITY/i.test(str),'XML não suportado.');
   const root=new DOMParser().parseFromString(str,'application/xml');
   check(!all(root,'parsererror').length,'XML inválido na planilha.');return root;
 }
 const wb=await readXML('xl/workbook.xml'),rels=await readXML('xl/_rels/workbook.xml.rels');
 const files=new Map(all(rels,'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
 const val=t=>all(t,'t').map(e=>e.textContent).join('').replace(/_x([0-9a-f]{4})_/gi,(_,v)=>String.fromCharCode(parseInt(v,16))).replaceAll('\r\n','\n');
 const shared=map.has('xl/sharedStrings.xml')?all(await readXML('xl/sharedStrings.xml'),'si').map(val):[];
 const book=new Map();
 for(const sh of all(wb,'sheet')){
   const name=sh.getAttribute('name'),target=files.get(sh.getAttributeNS(rel,'id')||sh.getAttribute('r:id'));
   if(!target||!target.includes('worksheets/'))continue;
   const root=await readXML(target.startsWith('/')?target.slice(1):'xl/'+target);
   const rows=[];
   for(const row of all(root,'row')){
     const r=[];r.line=Number(row.getAttribute('r'))||rows.length+1;
     for(const cell of all(row,'c')){
       const ref=cell.getAttribute('r')||'',col=(ref.match(/^[A-Z]+/)||[''])[0];
       const i=col?[...col].reduce((a,v)=>a*26+v.charCodeAt(0)-64,0)-1:r.length;
       if(i>255)continue;
       const t=cell.getAttribute('t'),v=all(cell,'v')[0]?.textContent??'';
       check(t!=='e'&&(!all(cell,'f').length||v!==''),name+' · '+ref+' precisa de um valor válido. Cole como valores.');
       r[i]=t==='s'?shared[+v]:t==='inlineStr'?val(cell):v;
     }
     if(r.some(s=>s?.trim()))rows.push(r);
     check(rows.length<=10001,'Limite de 10 mil linhas por aba.');
   }
   book.set(name,rows);
 }
 return book;
}
function importTables(book,title){
 const full=book.has('Cabeçalho')&&book.get('Cabeçalho')[0]?.includes('Chave UniMap');
 const d=fresh(),cfg={active:false,procedure:'PROCEDIMENTO',sectionTitle:'6.2. DETALHAMENTO DAS ATIVIDADES',roleStyle:'numbers',noteStyle:'lower',roles:[]};
 const bool=v=>['sim','true','1','x','verdadeiro'].includes(norm(v));
 const num=(v,place,lo,hi,whole=false)=>{
   const n=Number(String(v).replace(',','.'));
   check(String(v??'').trim()&&Number.isFinite(n)&&n>=lo&&n<=hi&&(!whole||Number.isInteger(n)),place+' deve estar entre '+lo+' e '+hi+'.');return n;
 };
 const getRows=(name,required)=>{
   const rows=book.get(name);
   check(rows?.length,'Falta a aba '+name+'.');
   const cols=rows[0].map(norm);
   for(const c of required)check(cols.includes(norm(c)),name+' · falta a coluna '+c+'.');
   return rows.slice(1).map((r,j)=>{
     const place=name+' · linha '+(r.line||j+2);
     const get=(key,max=32767)=>{
       const value=String(r[cols.indexOf(norm(key))]??'');
       check(value.length<=max,place+' · '+key+' aceita até '+max+' caracteres.');return value;
     };
     return {get,place};
   });
 };
 const kindOf=(value,place)=>{
   const k=kinds.find(k=>[k,symbols[k]].some(s=>norm(s)===norm(value)));
   check(k,place+' · símbolo desconhecido “'+value+'”.');return k;
 };
 const side=(v,place)=>{
   if(!v)return;
   const key=Object.keys(ports).find(k=>norm(ports[k])===norm(v));
   check(key,place+' · lado inválido. Use Cima, Baixo, Esquerda ou Direita.');return key;
 };
 const roles=new Set(),metadata=new Map();
 if(full){
   for(const {get,place} of getRows('Cabeçalho',['Campo','Valor','Chave UniMap'])){
     const k=get('Chave UniMap').trim();
     check(!metadata.has(k),place+' · chave repetida '+k+'.');
     metadata.set(k,get('Valor',headerLimit[k]||90));
   }
   for(const k of ['title','rev','code','mode','sese'])check(metadata.has(k),'Falta a chave '+k+' no cabeçalho.');
   for(const k of meta)d[k]=metadata.get(k);
   d.header={};
   for(const k of Object.keys(headerDefaults))if(metadata.has(k)&&metadata.get(k)!==headerDefaults[k])d.header[k]=metadata.get(k);
   cfg.active=bool(metadata.get('sese'));cfg.preview=bool(metadata.get('preview'));
   for(const k of ['procedure','sectionTitle','roleStyle','noteStyle'])if(metadata.has(k))cfg[k]=metadata.get(k);
   for(const {get,place} of getRows('Responsáveis',['ID','Referência','Função'])){
     const id=num(get('ID'),place+' · ID',1,1e9,true);
     check(!roles.has(id),place+' · ID repetido '+id+'.');roles.add(id);
     cfg.roles.push({id,name:get('Função',100),code:get('Referência',10)});
   }
   if(cfg.active||roles.size||cfg.preview)d.sese=cfg;
   if(book.has('Imagem'))d.logo=book.get('Imagem').slice(1).map(r=>r[0]).join('');
   d.texts=getRows('Textos',['Folha','Texto','X','Y']).map(({get,place})=>({page:num(get('Folha'),place,1,500,true)-1,value:get('Texto',300),x:num(get('X'),place,0,900),y:num(get('Y'),place,-78,1290)}));
 }else d.title=title.slice(0,65);
 function references(n,get,place){
   const list=get('IDs das funções').split(/[,; ]+/).filter(Boolean).map(Number);
   for(const id of list)check(roles.has(id),place+' · ID de função não cadastrado '+id+'.');
   const boxRef=get('Ref. caixa',22),noteRef=get('Ref. observação',10);
   if(full&&(list.length||boxRef||noteRef||d.sese)){d.sese=cfg;Object.assign(n,{roleIds:list,boxRef,noteRef})}
 }
 if(full&&norm(metadata.get('mode'))==='livre'){
   const pages=num(metadata.get('pages'),'Quantidade de folhas',1,500,true);
   d.free=Array.from({length:pages},emptyPage);
   const ids=d.free.map(()=>new Map());
   for(const {get,place} of getRows('Atividades',['Folha','ID','Símbolo','Atividade','Responsável','Observações','IDs das funções','Ref. caixa','Ref. observação','X','Y','Largura'])){
     const j=num(get('Folha'),place+' · folha',1,pages,true)-1,id=norm(get('ID'));
     check(id&&!ids[j].has(id),place+' · ID vazio ou repetido “'+id+'” na folha '+(j+1)+'.');
     const n=freeNode(kindOf(get('Símbolo'),place),get('Atividade',155),num(get('X'),place+' · X',152,640),num(get('Y'),place+' · Y',112,1289),num(get('Largura'),place+' · largura',84,274),get('Responsável',100),get('Observações',520));
     if(get('Altura'))n.equalHeight=num(get('Altura'),place+' · altura',0,1200);
     for(const [key,col] of [['yesPort','Lado Sim'],['noPort','Lado Não']])if(get(col))n[key]=side(get(col),place);
     references(n,get,place);ids[j].set(id,d.free[j].nodes.push(n)-1);
   }
   for(const {get,place} of getRows('Ligações',['Folha','Origem','Destino','Resposta','Lado'])){
     const j=num(get('Folha'),place+' · folha',1,pages,true)-1;
     const a=ids[j].get(norm(get('Origem'))),b=ids[j].get(norm(get('Destino')));
     check(a!==undefined&&b!==undefined&&a!==b,place+' · confira a ligação '+get('Origem')+' → '+get('Destino')+' na folha '+(j+1)+'.');
     const edge={a,b,tag:get('Resposta',16)};
     if(get('Lado'))edge.port=side(get('Lado'),place);
     d.free[j].edges.push(edge);
   }
   check(!d.texts.some(t=>t.page>=pages),'Confira as folhas na aba Textos.');
 }else{
   const sheet=full?'Etapas':[...book.keys()].find(k=>book.get(k)[0]?.some(col=>norm(col)==='atividade'));
   check(sheet&&(!full||norm(metadata.get('mode'))==='automatico'),'Use o modelo UniMap ou uma planilha com a coluna Atividade na primeira linha.');
   d.steps=getRows(sheet,full?['Atividade','Símbolo','Sim','Não','Observações','Responsável']:['Atividade']).map(({get,place})=>{
     const n=step(get('Atividade',110),get('Responsável',100),get('Observações',520),kindOf(get('Símbolo')||'Processo',place),get('Sim',155),get('Não',155),bool(get('Nova folha')));
     if(bool(get('Invertido')))n.flipped=true;
     if(full)references(n,get,place);
     return n;
   });
   check(d.steps.length,'Preencha ao menos uma atividade.');
 }
 return parse(JSON.stringify(d));
}
async function read(bytes,title='Fluxograma importado'){return importTables(await unpack(bytes),title)}
return {exportBytes,read};
})();

el('excelOut').onclick=async()=>{
 const btn=el('excelOut');btn.disabled=true;
 try{
   const original=structuredClone(doc),bytes=await FlowExcel.exportBytes(original);
   const verified=await FlowExcel.read(bytes);
   if(verified.free?.length!==original.free?.length||verified.title!==original.title)throw Error('O arquivo gerado não passou na conferência.');
   const a=document.createElement('a');
   a.download=(original.title.trim()||'Fluxograma').replace(/[\\/:*?"<>|]/g,'_')+'.unimap.xlsx';
   a.href=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
   el('status').textContent='Excel gerado e conferido · '+a.download;
 }catch(e){alert('Não foi possível gerar o Excel. '+e.message)}
 finally{btn.disabled=false}
};
el('excelIn').onclick=()=>el('xlsxFile').click();
el('openExcel').onclick=()=>el('xlsxFile').click();
el('xlsxFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
   if(!/\.xlsx$/i.test(file.name)||file.size>15e6)throw Error('Escolha um arquivo .xlsx de até 15 MB.');
   const next=await FlowExcel.read(await file.arrayBuffer(),file.name.replace(/\.xlsx$/i,''));
   const summary=next.free?next.free.length+' folha(s), '+next.free.reduce((s,p)=>s+p.nodes.length,0)+' símbolos e '+next.free.reduce((s,p)=>s+p.edges.length,0)+' ligações':next.steps.length+' etapas no fluxo automático';
   if(!confirm('Importar “'+(next.title||file.name)+'”?\n'+summary+'.\n\nO fluxo atual será substituído. Use Desfazer para voltar.'))return;
   snapshot();doc=next;pick=sheet=selected=0;
   el('startFlow').close();refresh();canvas.scrollTop=0;
   el('status').textContent='Importação concluída · '+summary;
 }catch(err){alert('Importação cancelada. '+err.message+'\nO fluxo atual foi mantido.')}
};

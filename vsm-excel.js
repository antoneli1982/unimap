'use strict';
/* UniMap • VSM: planilha .xlsx com fórmulas vivas. Textos entram como texto, nunca como fórmula. */
const VSMExcel=(()=>{
const te=new TextEncoder(),crcT=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c>>>0});
const crc=u=>{let c=~0;for(const b of u)c=crcT[(c^b)&255]^(c>>>8);return ~c>>>0};
function zip(files,when=new Date()){
 const parts=[],central=[];let off=0;
 const t=when.getHours()<<11|when.getMinutes()<<5|when.getSeconds()>>1,d=when.getFullYear()-1980<<9|when.getMonth()+1<<5|when.getDate();
 for(const [name,body] of files){
  const n=te.encode(name),b=te.encode(body),c=crc(b),h=new Uint8Array(30+n.length),v=new DataView(h.buffer),q=new Uint8Array(46+n.length),w=new DataView(q.buffer);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(10,t,true);v.setUint16(12,d,true);v.setUint32(14,c,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);h.set(n,30);
  w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(12,t,true);w.setUint16(14,d,true);w.setUint32(16,c,true);w.setUint32(20,b.length,true);w.setUint32(24,b.length,true);w.setUint16(28,n.length,true);w.setUint32(42,off,true);q.set(n,46);
  parts.push(h,b);central.push(q);off+=h.length+b.length;
 }
 const size=central.reduce((s,c)=>s+c.length,0),e=new Uint8Array(22),v=new DataView(e.buffer);
 v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,size,true);v.setUint32(16,off,true);
 return new Blob([...parts,...central,e],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const x=v=>String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replace(/_x[0-9a-f]{4}_/gi,s=>'_x005F'+s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const col=i=>i<26?String.fromCharCode(65+i):col(Math.floor(i/26)-1)+col(i%26);
/* célula: texto, número, null ou {f:fórmula, v:valor calculado, s:estilo} */
const ST={text:0,head:1,num:2,pct:3,input:4,title:5};
function sheet({rows,widths,head}){
 const data=rows.map((r,j)=>`<row r="${j+1}">`+r.map((c,i)=>{
  const a=col(i)+(j+1),o=c&&typeof c==='object'?c:{v:c};
  const s=ST[o.s]??(j===head?ST.head:typeof o.v==='number'||o.f?ST.num:ST.text);
  if(o.f){const n=typeof o.v==='number'&&Number.isFinite(o.v);return `<c r="${a}" s="${s}"${n?'':' t="str"'}><f>${x(o.f)}</f><v>${n?o.v:''}</v></c>`}
  if(o.v==null||o.v==='')return `<c r="${a}" s="${s}"/>`;
  if(typeof o.v==='number')return `<c r="${a}" s="${s}"><v>${o.v}</v></c>`;
  return `<c r="${a}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${x(o.v)}</t></is></c>`;
 }).join('')+'</row>').join('');
 const pane=head===0?'<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>':'';
 return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0">${pane}</sheetView></sheetViews><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${data}</sheetData><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
}
const styles='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.###"/></numFmts><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF0000FF"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF174C78"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"><color rgb="FFCBD5DF"/></left><right style="thin"><color rgb="FFCBD5DF"/></right><top style="thin"><color rgb="FFCBD5DF"/></top><bottom style="thin"><color rgb="FFCBD5DF"/></bottom></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="6">'
 +[[0,0,0],[0,1,2],[164,0,0],[10,0,0],[164,2,0],[0,3,0]].map(([n,f,b],i)=>`<xf numFmtId="${n}" fontId="${f}" fillId="${b}" borderId="${i===5?0:1}" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="${i===5?0:1}"/></xf>`).join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
const inp=v=>({v,s:'input'}),F=(f,v,s)=>({f,v,s});
function sheets(doc,which){
 const m=doc.maps[which],r=VSM.calc(m),tag=which==='future'?'Futuro':'Atual',P=`'${tag} Processos'!`,E=`'${tag} Esperas'!`,D=`'${tag} Dados'!`,n=m.steps.length;
 const last=n+1,lastE=n+2;
 const dados={name:tag+' Dados',widths:[42,26,48],head:3,rows:[
  [{v:doc.title||'Mapa de fluxo de valor',s:'title'}],[which==='future'?'Estado futuro':'Estado atual',doc.family,doc.author],[],
  ['Parâmetro','Valor','Observação'],
  ['Demanda do cliente',inp(m.demand),doc.unit+(m.period==='month'?' por mês':' por dia')],
  ['Período da demanda',m.period==='month'?'Mês':'Dia','Use Mês ou Dia'],
  ['Dias úteis por mês',inp(m.daysMonth)],['Turnos por dia',inp(m.shifts)],['Duração do turno (min)',inp(m.shiftMin)],['Paradas programadas (min/turno)',inp(m.breakMin)],
  ['Tempo disponível (s/dia)',F('IFERROR(IF((B9-B10)*B8>0,(B9-B10)*60*B8,""),"")',r.day),'(turno − paradas) × turnos'],
  ['Demanda por dia',F('IFERROR(IF(B5>0,IF(B6="Mês",B5/B7,B5),""),"")',r.demand)],
  ['Takt (s)',F('IFERROR(B11/B12,"")',r.takt),'tempo disponível ÷ demanda'],
  ['Esperas (dias úteis)',F(`SUM(${E}G2:G${lastE})`,r.waitDays)],
  ['Processamento (s)',F(`SUM(${P}D2:D${last})`,r.process)],
  ['Tempo que agrega valor (s)',F(`SUM(${P}N2:N${last})`,r.va)],
  ['Lead time (dias úteis)',F('IFERROR(B14+B15/B11,"")',r.lead),r.complete?'':'Parcial: há dados não informados'],
  ['Agregação de valor',r.pce==null?{v:'Dados incompletos'}:F('IFERROR(B16/(B17*B11),"")',r.pce,'pct'),'valor agregado ÷ lead time']]};
 const proc={name:tag+' Processos',widths:[6,30,24,12,12,10,12,12,12,14,12,10,14,14,16,18,18,12,30],head:0,rows:[
  ['Nº','Processo','Responsável','T/C (s)','Unidades por ciclo','Postos','Operadores','T/R (min)','Lote','Disponib. (%)','Perdas (%)','Turnos','Dedicação (%)','Agrega valor (s)','Entrada necessária/dia','Tempo por unidade (s)','Capacidade boa/dia','Ocupação','Observação'],
  ...m.steps.map((s,i)=>{const k=i+2,c=r.steps[i],T=`(${D}$B$9-${D}$B$10)*60*IF(L${k}="",${D}$B$8,L${k})*IF(M${k}="",100,M${k})/100`;return [i+1,s.name,s.owner,inp(s.ct),inp(s.pcs),inp(s.stations),inp(s.ops),inp(s.co),inp(s.lot),inp(s.uptime),inp(s.scrap),inp(s.shifts),inp(s.share),
   s.cls==='va'?F(`IF(D${k}="","",D${k})`,c.va):inp(c.va),
   F(`IFERROR(${i===n-1?D+'$B$12':'O'+(k+1)}/(1-K${k}/100),"")`,c.need),
   F(`IF(D${k}="","",D${k}/E${k}/F${k}/(IF(J${k}="",100,J${k})/100)+IF(N(I${k})>0,N(H${k})*60/I${k}/F${k},0))`,c.unit),
   F(`IFERROR(${T}/P${k}*(1-K${k}/100),"")`,c.cap),
   F(`IFERROR(O${k}*P${k}/(${T}),"")`,c.load,'pct'),s.note]})]};
 const esp={name:tag+' Esperas',widths:[6,40,26,18,16,16,18,30],head:0,rows:[
  ['Nº','Entre','Tipo','Informado em','Valor','Limite máximo','Espera (dias úteis)','Observação'],
  ...m.links.map((l,i)=>{const k=i+2;return [i+1,VSM.linkName(m,i),VSM.LINKS[l.kind],l.kind==='flow'?'—':VSM.MODES[l.mode],inp(l.kind==='flow'?null:l.mode==='pieces'?l.qty:l.time),inp(l.max),
   l.kind==='flow'?0:F(l.mode==='days'?`IF(E${k}="","",E${k})`:l.mode==='hours'?`IFERROR(IF(E${k}="","",E${k}*3600/${D}$B$11),"")`:`IFERROR(IF(E${k}="","",E${k}/${D}$B$12),"")`,r.waits[i]),l.note]})]};
 const plan={name:tag+' Plano',widths:[6,50,40,26,14,18],head:0,rows:[['Nº','Ação','Onde','Responsável','Prazo','Situação'],...m.kaizens.map((k,i)=>[i+1,k.text,VSM.targetName(m,k.target),k.owner,k.due.split('-').reverse().join('/'),VSM.STATUS[k.status]])]};
 return [dados,proc,esp,plan];
}
function build(doc){
 const book=[...sheets(doc,'current'),...(doc.maps.future?sheets(doc,'future'):[])],h='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',K='http://schemas.openxmlformats.org/package/2006/';
 return zip([
  ['[Content_Types].xml',h+`<Types xmlns="${K}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${book.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
  ['_rels/.rels',h+`<Relationships xmlns="${K}relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
  ['xl/workbook.xml',h+`<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${book.map((s,i)=>`<sheet name="${x(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
  ['xl/_rels/workbook.xml.rels',h+`<Relationships xmlns="${K}relationships">${book.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${R}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${book.length+1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
  ['xl/styles.xml',h&&styles],...book.map((s,i)=>[`xl/worksheets/sheet${i+1}.xml`,sheet(s)])]);
}
return {build};
})();

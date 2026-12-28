'use strict';
/* UniMap • VSM: transforma os dados do mapa em SVG. O layout é calculado, portanto as caixas nunca se sobrepõem. */
const VSMDraw=(()=>{
const esc=t=>String(t??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const ctx=document.createElement('canvas').getContext('2d');
const width=(t,size,bold)=>{ctx.font=(bold?'bold ':'')+size+'px Arial';return ctx.measureText(t).width};
/* quebra em até "max" linhas, corta palavras longas e termina com reticências se não couber */
function wrap(t,w,size=12,bold=false,max=2){
 const out=[];let line='';
 const words=String(t||'').trim().split(/\s+/).filter(Boolean).flatMap(word=>{
  const bits=[];let bit='';
  for(const ch of word){if(bit&&width(bit+ch,size,bold)>w){bits.push(bit);bit=''}bit+=ch}
  return bits.concat(bit);
 });
 for(const word of words){
  if(line&&width(line+' '+word,size,bold)>w){out.push(line);line=word}else line=line?line+' '+word:word;
 }
 if(line)out.push(line);
 if(out.length>max){
  let last=out[max-1];
  while(last&&width(last+'…',size,bold)>w)last=last.slice(0,-1);
  out.length=max;out[max-1]=last.trimEnd()+'…';
 }
 return out;
}
const INK='#1f3247',MUTE='#526478',LINE='#3f546b',C={falha:'#b4232f',risco:'#a35c00',ok:'#0b6b57'};
const text=(x,y,t,{size=12,bold=false,fill=INK,anchor='middle'}={})=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${fill}"${bold?' font-weight="700"':''}>${esc(t)}</text>`;
const lines=(x,y,list,o={})=>list.map((t,i)=>text(x,y+i*((o.size||12)*1.22),t,o)).join('');
const path=(d,o='')=>`<path d="${d}" fill="none" stroke="${LINE}" stroke-width="1.5" ${o}/>`;
const head=(x,y,dir)=>{const s=7,p={r:[[-s,-4],[-s,4]],l:[[s,-4],[s,4]],d:[[-4,-s],[4,-s]],u:[[-4,s],[4,s]]}[dir];return `<path d="M${x} ${y}L${x+p[0][0]} ${y+p[0][1]}L${x+p[1][0]} ${y+p[1][1]}Z" fill="${LINE}"/>`};
/* sinal de troca eletrônica: raio no meio da seta */
const bolt=(x,y,vertical)=>vertical?`<path d="M${x-5} ${y-7}L${x+4} ${y-1}L${x-4} ${y+1}L${x+5} ${y+7}" fill="none" stroke="white" stroke-width="5"/><path d="M${x} ${y-12}V${y-7}L${x+5} ${y+3}L${x-5} ${y-3}L${x} ${y+7}V${y+12}" fill="white" stroke="${LINE}" stroke-width="1.5"/>`
 :`<path d="M${x-11} ${y}H${x+11}" stroke="white" stroke-width="5"/><path d="M${x-12} ${y}H${x-6}L${x+3} ${y-6}L${x-3} ${y+6}L${x+6} ${y}H${x+12}" fill="none" stroke="${LINE}" stroke-width="1.5"/>`;
const factory=(x,y,w,h)=>{const r=16,n=3,s=w/n;let d=`M${x} ${y+h}V${y+r}`;for(let i=0;i<n;i++)d+=`L${x+s*(i+1)} ${y}V${y+r}`;return `<path d="${d}V${y+h}Z" fill="#f4f7fa" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"/>`};
const truck=(x,y)=>`<g fill="white" stroke="${LINE}" stroke-width="1.4"><rect x="${x-22}" y="${y-11}" width="28" height="18"/><path d="M${x+6} ${y-5}H${x+15}L${x+21} ${y+1}V${y+7}H${x+6}Z"/><circle cx="${x-13}" cy="${y+8}" r="4"/><circle cx="${x+13}" cy="${y+8}" r="4"/></g>`;
const person=(x,y)=>`<g fill="none" stroke="${LINE}" stroke-width="1.5"><circle cx="${x}" cy="${y}" r="4.2" fill="white"/><path d="M${x-8} ${y+9}A8 8 0 0 1 ${x+8} ${y+9}"/></g>`;
function burst(x,y,w,h,label,status){
 const n=22,cx=x+w/2,cy=y+h/2;let d='';
 for(let i=0;i<n*2;i++){const a=Math.PI*i/n-Math.PI/2,k=i%2?.86:1;d+=(i?'L':'M')+(cx+Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.62*w/2*k).toFixed(1)+' '+(cy+Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.62*h/2*k).toFixed(1)}
 const done=status==='done';
 return `<path d="${d}Z" fill="${done?'#dff3ea':'#fff1b8'}" stroke="${done?C.ok:'#b07a00'}" stroke-width="1.3" stroke-linejoin="round"/>`+label;
}
const PW=158,PH=88,ROW=19,BW=116,BH=66;
/* linhas da caixa de dados, iguais em todos os processos para facilitar a comparação */
const ROWS=[
 ['T/C',(s)=>s.ct==null?'?':VSM.fmtSec(s.ct)+(s.pcs>1?' / '+VSM.fmt(s.pcs)+' un.':'')],
 ['T/R',(s)=>s.co==null?'—':VSM.fmt(s.co)+' min'],
 ['Lote',(s)=>s.lot==null?'—':VSM.fmt(s.lot,0)],
 ['Disponib.',(s)=>s.uptime==null?'—':VSM.fmt(s.uptime)+'%'],
 ['Perdas',(s)=>s.scrap==null?'—':VSM.fmt(s.scrap)+'%'],
 ['Turnos',(s,r,m)=>s.shifts??m.shifts??'—'],
 ['Ocupação',(s,r)=>VSM.pct(r.load,0)]];
const loadColor=v=>v==null?MUTE:v>1.0000001?C.falha:v>.85?C.risco:C.ok;

function map(doc,which,{ui=false,selected='',title=true}={}){
 const m=doc.maps[which],r=VSM.calc(m),n=m.steps.length,unit=doc.unit||'peças';
 const LW=Math.max(120,Math.ceil((900-2*56-n*PW)/(n+1))),L0=56,flowW=(n+1)*LW+n*PW;
 const W=L0+flowW+56,right=L0+flowW;
 const top=title?64:14;
 const xl=i=>L0+i*(LW+PW),xp=i=>L0+LW+i*(LW+PW);
 const by=new Map();m.kaizens.forEach((k,i)=>{if(!by.has(k.target))by.set(k.target,[]);by.get(k.target).push([k,i+1])});
 const rows=Math.min(2,Math.max(0,...[...by.values()].map(a=>a.length)));
 const boxH=84,bus=top+boxH+58,burstY=bus+20,py=burstY+rows*(BH+8)+42;
 const dy=py+PH,ty=dy+ROWS.length*ROW+58,H=ty+110;
 const sx=20,sw=176,cx=W-20-sw,pw=200,px=Math.round((sx+sw+cx)/2-pw/2),mid=py+PH/2;
 let o='';
 const pickable=(id,label,body,hit='')=>ui?`<g data-id="${esc(id)}" tabindex="0" role="button" aria-label="${esc(label)}" class="${id===selected?'sel':''}">${hit}${body}</g>`:`<g>${body}</g>`;
 const hit=(x,y,w,h)=>`<rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="transparent"/>`;
 if(title){
  o+=text(20,28,doc.title||'Mapa de fluxo de valor',{size:19,bold:true,anchor:'start'});
  const meta=[which==='future'?'Estado futuro':'Estado atual',doc.family&&'Família: '+doc.family,doc.author&&'Elaborado por: '+doc.author,doc.date&&doc.date.split('-').reverse().join('/')].filter(Boolean).join('   •   ');
  o+=text(20,48,meta,{size:12,fill:MUTE,anchor:'start'});
 }
 /* fluxo de informação */
 const iy=top+34,box=(x,w,name,sub,id,label,shape)=>pickable(id,label,shape+lines(x+w/2,top+44,wrap(name,w-20,13,true,2),{size:13,bold:true})+(sub?lines(x+w/2,top+76,wrap(sub,w-12,11,false,1),{size:11,fill:MUTE}):''),hit(x-4,top-4,w+8,boxH+8));
 const arrowInfo=(from,to,mode,label)=>{const c=(from+to)/2;return path(`M${from} ${iy}H${to}`)+head(to,iy,'l')+(mode==='electronic'?bolt(c,iy):'')+lines(c,iy+22,wrap(label,Math.abs(from-to)-16,11,false,2),{size:11,fill:MUTE})};
 o+=arrowInfo(px,sx+sw,m.control.outMode,m.control.outText);
 o+=arrowInfo(cx,px+pw,m.control.inMode,m.control.inText);
 const drops=m.steps.map((s,i)=>[s,xp(i)+129]).filter(([s])=>s.info!=='none');
 if(drops.length){
  const pc=px+pw/2,xs=drops.map(d=>d[1]).concat(pc);
  o+=path(`M${pc} ${top+boxH}V${bus}M${Math.min(...xs)} ${bus}H${Math.max(...xs)}`);
  for(const [s,x] of drops)o+=path(`M${x} ${bus}V${py-1}`)+head(x,py,'d')+(s.info==='electronic'?bolt(x,py-24,true):'');
 }
 o+=box(sx,sw,m.supplier.name||'Fornecedor','','supplier','Fornecedor',factory(sx,top,sw,boxH));
 o+=box(px,pw,m.control.name||'PCP','Controle da produção','control','Controle da produção',`<rect x="${px}" y="${top}" width="${pw}" height="${boxH}" fill="#eaf1fb" stroke="${LINE}" stroke-width="1.6"/><path d="M${px} ${top+20}H${px+pw}" stroke="${LINE}"/>`);
 o+=box(cx,sw,m.customer.name||'Cliente',r.demand==null?'Demanda não informada':VSM.fmt(r.demand,r.demand<10?2:0)+' '+unit+'/dia','customer','Cliente',factory(cx,top,sw,boxH));
 /* transporte externo pelas margens, fora da área das ações */
 const lx=36,rx=W-36;
 o+=path(`M${lx} ${top+boxH}V${mid}H${L0+LW/2-34}`)+head(L0+LW/2-34,mid,'r')+truck(lx,top+boxH+22)+lines(lx+28,top+boxH+20,wrap(m.supplier.freq,px-lx-70,11,false,1),{size:11,fill:MUTE,anchor:'start'});
 o+=path(`M${xl(n)+LW/2+34} ${mid}H${rx}V${top+boxH}`)+head(rx,top+boxH,'u')+truck(rx,top+boxH+26)+lines(rx-28,top+boxH+24,wrap(m.customer.freq,170,11,false,1),{size:11,fill:MUTE,anchor:'end'});
 /* esperas */
 m.links.forEach((l,i)=>{
  const x=xl(i),c=x+LW/2,w=r.waits[i];let b='';
  const between=i>0&&i<n;
  if(l.kind==='flow'){if(between)b+=path(`M${x+6} ${mid}H${x+LW-8}`,'style="stroke-width:3"')+`<path d="M${x+LW-2} ${mid}l-13 -7v14Z" fill="${LINE}"/>`;else b+=`<circle cx="${c}" cy="${mid}" r="26" fill="white" stroke="${LINE}" stroke-width="1.4"/>`+lines(c,mid-3,['Fluxo','direto'],{size:11})}
  else{
   if(between){
    if(l.kind==='push'){b+=`<path d="M${x+3} ${mid+27}H${x+LW-16}v-5l13 10l-13 10v-5H${x+3}Z" fill="white" stroke="${LINE}" stroke-width="1.2"/>`;for(let a=x+8;a<x+LW-28;a+=20)b+=`<rect x="${a}" y="${mid+27}" width="10" height="10" fill="${LINE}"/>`}
    else if(l.kind==='super'){b+=`<path d="M${c+14} ${mid-4}a11 11 0 1 1 9 12" fill="none" stroke="${LINE}" stroke-width="1.6"/>`+head(c+18,mid+8,'l');b+=path(`M${c+36} ${mid}H${x+LW-5}`)+head(x+LW-1,mid,'r');
     const kx=xp(i-1)+PW-9;b+=path(`M${c-17} ${mid-23}V${py-20}H${kx}V${py-1}`,'stroke-dasharray="5 3"')+head(kx,py,'d')+`<path d="M${kx+22} ${py-29}h20l6 6v12h-26Z" fill="#fff" stroke="${LINE}" stroke-width="1.2"/>`+text(kx+35,py-15,'K',{size:10,bold:true})}
    else b+=path(`M${x+LW-14} ${mid}H${x+LW-5}`)+head(x+LW-1,mid,'r');
   }
   if(l.kind==='push')b+=`<path d="M${c} ${mid-32}L${c+27} ${mid+15}H${c-27}Z" fill="#fff6d9" stroke="${LINE}" stroke-width="1.5" stroke-linejoin="round"/>`+text(c,mid+8,'E',{size:16,bold:true});
   if(l.kind==='super'){const a=between?c-40:c-23;b+=`<path d="M${a} ${mid-23}h46v40h-46M${a} ${mid-10}h46M${a} ${mid+4}h46" fill="none" stroke="${LINE}" stroke-width="2"/>`}
   if(l.kind==='fifo')b+=path(`M${x+14} ${mid-15}H${x+LW-14}M${x+14} ${mid+15}H${x+LW-14}`,'style="stroke-width:2"')+text(c,mid+5,'FIFO',{size:14,bold:true})+path(`M${x+20} ${mid}H${c-24}M${c+24} ${mid}H${x+LW-26}`);
  }
  const y0=py+PH+8,val=l.kind==='flow'?['']:l.mode==='pieces'?[l.qty==null?'? '+unit:VSM.fmt(l.qty,0)+' '+unit]:[l.time==null?'? tempo':VSM.fmt(l.time,2)+(l.mode==='days'?' dias úteis':' horas úteis')];
  if(val[0])b+=lines(c,y0+4,wrap(val[0],LW-8,13,true,1),{size:13,bold:true,fill:/^\?/.test(val[0])?C.falha:INK});
  if(l.kind!=='flow'&&l.kind!=='push')b+=text(c,y0+20,'máx. '+(l.max==null?'?':VSM.fmt(l.max,0)),{size:11,fill:l.max==null?C.risco:MUTE});
  if(l.note)b+=lines(c,y0+36,wrap(l.note,LW-14,10.5,false,3),{size:10.5,fill:MUTE});
  const name='Espera '+VSM.linkName(m,i);
  o+=pickable(l.id,name,`<title>${esc(name+' · '+VSM.LINKS[l.kind]+(l.note?'\n'+l.note:''))}</title>`+b,hit(x+5,py-2,LW-10,PH+72));
 });
 /* processos */
 m.steps.forEach((s,i)=>{
  const x=xp(i),c=x+PW/2,q=r.steps[i];
  let b=`<title>${esc(VSM.stepName(s,i)+(s.note?'\n'+s.note:''))}</title><rect class="body" x="${x}" y="${py}" width="${PW}" height="${PH}" fill="${s.cls==='waste'?'#fdeeee':s.cls==='nva'?'#f5f6f8':'#eaf4f1'}" stroke="${LINE}" stroke-width="1.6"/><path d="M${x} ${py+40}H${x+PW}" stroke="${LINE}" stroke-width="1"/>`;
  const nm=wrap(s.name||'Processo sem nome',PW-14,13,true,2);
  b+=lines(c,py+(nm.length>1?17:25),nm,{size:13,bold:true,fill:s.name?INK:C.falha});
  b+=person(x+18,py+53)+text(x+32,py+60,s.ops==null?'—':VSM.fmt(s.ops),{size:13,bold:true,anchor:'start'});
  if(s.stations>1)b+=text(x+PW-8,py+60,s.stations+' postos',{size:11,anchor:'end',fill:MUTE});
  b+=text(s.pacemaker?x+8:c,py+80,s.pacemaker?'▶ Puxador':wrap(s.owner,PW-14,11,false,1)[0]||'',{size:11,bold:s.pacemaker,anchor:s.pacemaker?'start':'middle',fill:s.pacemaker?'#1d55a5':MUTE});
  if(s.pacemaker&&s.owner)b+=text(x+PW-8,py+80,wrap(s.owner,PW-88,11,false,1)[0],{size:11,anchor:'end',fill:MUTE});
  b+=`<rect x="${x}" y="${dy}" width="${PW}" height="${ROWS.length*ROW}" fill="white" stroke="${LINE}" stroke-width="1.2"/>`;
  ROWS.forEach(([k,f],j)=>{const y=dy+j*ROW,last=j===ROWS.length-1,v=String(f(s,q,m));if(j)b+=`<path d="M${x} ${y}H${x+PW}" stroke="#cfd8e1"/>`;b+=text(x+8,y+14,k,{size:11.5,anchor:'start',fill:MUTE})+text(x+PW-8,y+14,v,{size:Math.max(8.5,Math.min(12,12*(PW-(j?66:42))/width(v,12,true))),bold:true,anchor:'end',fill:last?loadColor(q.load):v==='?'?C.falha:INK})});
  if(r.bottleneck===i&&n>1)b+=`<rect x="${x+66}" y="${dy+(ROWS.length-1)*ROW+3}" width="44" height="13" rx="6.5" fill="${loadColor(q.load)}"/>`+text(x+88,dy+(ROWS.length-1)*ROW+13,'gargalo',{size:9.5,bold:true,fill:'white'});
  o+=pickable(s.id,'Processo '+VSM.stepName(s,i),b,hit(x-4,py-4,PW+8,PH+ROWS.length*ROW+8));
 });
 /* melhorias */
 for(const [id,list] of by){
  let i=m.steps.findIndex(s=>s.id===id),x;
  if(i>=0)x=xp(i)+3;else{i=m.links.findIndex(l=>l.id===id);if(i<0)continue;x=xl(i)+(LW-BW)/2}
  list.slice(0,2).forEach(([k,num],j)=>{
   const extra=j===1&&list.length>2?list.length-2:0,y=burstY+(rows-Math.min(2,list.length)+j)*(BH+8);
   const t=wrap((extra?'(+'+extra+') ':'')+num+'. '+(k.text||'Descreva a ação'),BW-30,10.5,true,3);
   o+=pickable(k.id,'Ação '+num+': '+(k.text||'sem descrição'),`<title>${esc(num+'. '+(k.text||'Ação sem descrição')+(k.owner?'\nResponsável: '+k.owner:'')+'\n'+VSM.STATUS[k.status]+(extra?'\nHá mais '+extra+' ação(ões) neste ponto. Veja o Plano de ação.':''))}</title>`+burst(x,y,BW,BH,lines(x+BW/2,y+BH/2+4-(t.length-1)*6.4,t,{size:10.5,bold:true,fill:'#3d2f00'}),k.status));
  });
 }
 /* linha do tempo: esperas em cima, processamento embaixo */
 let d=`M${L0} ${ty}`;
 for(let i=0;i<=n;i++){d+=`H${xl(i)+LW}`;if(i<n)d+=`V${ty+22}H${xp(i)+PW}V${ty}`}
 o+=path(d,'style="stroke-width:1.8"');
 m.links.forEach((l,i)=>{const v=r.waits[i];o+=text(xl(i)+LW/2,ty-7,v==null?'?':VSM.fmtDays(v,r.day),{size:12.5,bold:true,fill:v==null?C.falha:INK})});
 m.steps.forEach((s,i)=>o+=text(xp(i)+PW/2,ty+39,s.ct==null?'?':VSM.fmtSec(s.ct),{size:12.5,bold:true,fill:s.ct==null?C.falha:INK}));
 const bw=Math.min(W-40,760),bx=W-20-bw,by0=ty+58;
 o+=`<rect x="${bx}" y="${by0}" width="${bw}" height="40" rx="6" fill="#f4f7fa" stroke="${LINE}"/>`;
 [['Lead time',VSM.fmtDays(r.show.lead,r.day)],['Processamento',VSM.fmtSec(r.show.process)],['Agrega valor',VSM.fmtSec(r.show.va)],['Agregação',VSM.pct(r.pce,2)]].forEach(([k,v],i)=>{const c=bx+bw*(i+.5)/4;if(i)o+=`<path d="M${bx+bw*i/4} ${by0+7}v26" stroke="#cfd8e1"/>`;o+=text(c,by0+15,k,{size:11,fill:MUTE})+text(c,by0+32,v,{size:14,bold:true})});
 if(!r.complete)o+=text(bx,by0-6,'Resultado parcial: faltam dados',{size:11.5,fill:C.falha,bold:true,anchor:'start'});
 /* inserir processo */
 if(ui&&n<VSM.MAX_STEPS)for(let i=0;i<=n;i++){const x=xl(i)+LW/2,y=ty+24;o+=`<g data-add="${i}" class="plus" tabindex="0" role="button" aria-label="Inserir processo em ${esc(VSM.linkName(m,i))}"><title>Inserir processo aqui</title><circle cx="${x}" cy="${y}" r="11" fill="#e7f6f3" stroke="${C.ok}"/><path d="M${x-5} ${y}h10M${x} ${y-5}v10" stroke="${C.ok}" stroke-width="2"/></g>`}
 return wrapSvg(o,W,H,(which==='future'?'Estado futuro':'Estado atual')+' do fluxo de valor');
}
const wrapSvg=(body,W,H,label)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial,Helvetica,sans-serif" role="group" aria-label="${esc(label)}"><rect width="${W}" height="${H}" fill="white"/>${body}</svg>`;

/* balanceamento: tempo de cada processo na mesma base do takt */
function balance(doc,which){
 const m=doc.maps[which],r=VSM.calc(m),n=m.steps.length;
 if(!r.takt||r.steps.every(s=>s.equivalent==null))return '';
 const max=Math.max(r.takt,...r.steps.map(s=>s.equivalent??0))*1.16,col=Math.max(96,Math.min(170,700/n)),x0=70,W=x0+n*col+150,h=290,y0=34,base=y0+h,H=base+88;
 const y=v=>base-v/max*h;let o='';
 const raw=max/5,p=10**Math.floor(Math.log10(raw)),step=[1,2,5,10].map(k=>k*p).find(k=>k>=raw);
 for(let v=0;v<=max;v+=step)o+=`<path d="M${x0} ${y(v)}H${x0+n*col}" stroke="#e2e8ee"/>`+text(x0-8,y(v)+4,VSM.fmt(v,step<1?3:0),{size:11,anchor:'end',fill:MUTE});
 o+=text(x0-8,18,'s / unidade',{size:11,anchor:'middle',fill:MUTE});
 r.steps.forEach((s,i)=>{
  const c=x0+col*(i+.5),w=Math.min(64,col*.56),name=wrap(VSM.stepName(m.steps[i],i),col-10,11.5,false,3);
  if(s.equivalent!=null){
   const over=s.equivalent>r.takt*1.0000001,cy=Math.min(s.cycle,s.equivalent);
   o+=`<g><title>${esc(VSM.stepName(m.steps[i],i)+'\nCiclo por unidade: '+VSM.fmtSec(s.cycle)+'\nPerdas, trocas e dedicação: '+VSM.fmtSec(s.equivalent-cy)+'\nOcupação: '+VSM.pct(s.load))}</title><rect x="${c-w/2}" y="${y(cy)}" width="${w}" height="${base-y(cy)}" fill="#2f6f9f"/><rect x="${c-w/2}" y="${y(s.equivalent)}" width="${w}" height="${Math.max(0,y(cy)-y(s.equivalent))}" fill="#e0a13a"/></g>`+text(c,y(s.equivalent)-20,VSM.fmtSec(s.equivalent),{size:12,bold:true})+text(c,y(s.equivalent)-6,VSM.pct(s.load,0),{size:11,bold:true,fill:over?C.falha:loadColor(s.load)});
  }else o+=text(c,base-10,'sem T/C',{size:11,fill:C.falha});
  o+=lines(c,base+18,name,{size:11.5});
 });
 o+=`<path d="M${x0} ${base}H${x0+n*col}" stroke="${LINE}" stroke-width="1.4"/><path d="M${x0} ${y(r.takt)}H${x0+n*col+8}" stroke="${C.falha}" stroke-width="2" stroke-dasharray="7 4"/>`+text(x0+n*col+14,y(r.takt)-2,'Takt',{size:12,bold:true,anchor:'start',fill:C.falha})+text(x0+n*col+14,y(r.takt)+13,VSM.fmtSec(r.takt),{size:12,bold:true,anchor:'start',fill:C.falha});
 [['#2f6f9f','Ciclo por unidade'],['#e0a13a','Perdas, trocas e dedicação']].forEach(([c,t],i)=>o+=`<rect x="${x0+i*170}" y="${H-18}" width="12" height="12" fill="${c}"/>`+text(x0+18+i*170,H-8,t,{size:11.5,anchor:'start'}));
 return wrapSvg(o,W,H,'Balanceamento dos processos em relação ao takt');
}
return {map,balance,esc};
})();

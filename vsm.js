'use strict';
/* UniMap • VSM: editor. Os cálculos ficam em vsm-calculo.js e o desenho em vsm-desenho.js. */
(()=>{
const KEY='unimap.vsm.rascunho',$=id=>document.getElementById(id),V=VSM;
const fresh=()=>V.newDoc({date:today()});
function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
let doc=fresh(),state='current',view='map',sel='map',zoom=0,undo=[],redo=[],lastKey='',lastAt=0,stored=null,conflict=false,unsaved=false,busy=false,hintTimer=0;
const M=()=>doc.maps[state];
const isBlank=d=>{const c=structuredClone(d);if(c.maps.future||c.maps.current.kaizens.length)return false;c.date='';const b=fresh();b.date='';const strip=(k,v)=>k==='id'?undefined:v;return JSON.stringify(c,strip)===JSON.stringify(b,strip)};

/* ---------- elementos ---------- */
function h(tag,props={},...kids){
 const n=document.createElement(tag);
 for(const [k,v] of Object.entries(props))if(k in n&&k!=='list')n[k]=v;else if(v!==false&&v!=null)n.setAttribute(k,v);
 n.append(...kids.filter(k=>k!=null&&k!==false));return n;
}
function toast(msg,action){
 clearTimeout(hintTimer);const t=$('toast');t.replaceChildren(h('span',{textContent:msg}));
 if(action)t.append(h('button',{textContent:action[0],onclick(){t.hidden=true;action[1]()}}));
 t.hidden=false;hintTimer=setTimeout(()=>t.hidden=true,action?8000:4500);
}

/* ---------- histórico e rascunho ---------- */
const snap=()=>JSON.stringify({doc,state});
function checkpoint(key=''){
 const now=Date.now();
 if(key&&key===lastKey&&now-lastAt<1500){lastAt=now;return}
 undo.push(snap());if(undo.length>100)undo.shift();
 redo=[];lastKey=key;lastAt=now;
}
function change(fn,key='',{panel=!key}={}){checkpoint(key);fn();unsaved=true;persist();draw();if(panel||!$('panel').contains(document.activeElement))drawPanel()}
function travel(from,to){
 if(!from.length)return;
 to.push(snap());const s=JSON.parse(from.pop());doc=s.doc;state=s.state;lastKey='';unsaved=true;persist();refresh();
}
function persist(){
 if(conflict)return;
 try{stored=JSON.stringify(doc);localStorage.setItem(KEY,stored);$('status').textContent='Rascunho salvo neste navegador'}
 catch{stored=null;$('status').textContent='Rascunho não gravado. Use Salvar no computador.'}
}
window.addEventListener('storage',e=>{
 if(e.key!==KEY||e.newValue===stored||e.newValue===null)return;
 conflict=true;$('conflict').hidden=false;
});
$('keepMine').onclick=()=>{conflict=false;$('conflict').hidden=true;persist()};
$('useOther').onclick=()=>{
 try{const next=V.parse(localStorage.getItem(KEY));checkpoint();doc=next;state='current';sel='map'}catch(e){return toast('Não foi possível ler a outra versão. '+e.message)}
 conflict=false;$('conflict').hidden=true;stored=localStorage.getItem(KEY);refresh();
};
window.addEventListener('beforeunload',e=>{if(unsaved&&(stored===null||conflict)){e.preventDefault();e.returnValue=''}});

/* ---------- painel ---------- */
function field(label,input,hint=''){
 const em=h('em',{textContent:hint});em.hidden=!hint;
 const l=h('label',{className:'f'},label,input,em);l.note=(t,err)=>{em.textContent=t||hint;em.hidden=!em.textContent;em.classList.toggle('err',!!err);input.setAttribute('aria-invalid',String(!!err))};
 return l;
}
function txt(obj,key,label,{max=60,area=false,hint='',place='',type}={}){
 const i=h(area?'textarea':'input',{value:obj[key],maxLength:max,placeholder:place});if(type)i.type=type;
 i.oninput=()=>change(()=>obj[key]=i.value,label+(obj.id||''));
 return field(label,i,hint);
}
function num(group,obj,key,label,{hint='',place='',empty=null,live}={}){
 const i=h('input',{value:V.fmtEdit(obj[key]),inputMode:'decimal',autocomplete:'off',placeholder:place}),l=field(label,i,hint);
 i.oninput=()=>{
  let v=V.parseNum(i.value);const bad=V.checkNum(group,key,v);
  if(bad){l.note(bad+' Valor em uso: '+(obj[key]==null?'nenhum':V.fmtEdit(obj[key]))+'.',true);return}
  if(v===null)v=empty;
  if(v!==obj[key])change(()=>obj[key]=v,group+key+(obj.id||''));
  l.note(live?.(v)||'');
 };
 i.onblur=()=>{if(i.getAttribute('aria-invalid')!=='true')i.value=V.fmtEdit(obj[key])};
 if(live)l.note(live(obj[key])||'');
 return l;
}
function pick(obj,key,label,options,{hint='',after}={}){
 const s=h('select',{},...Object.entries(options).map(([k,t])=>new Option(t,k,false,k===obj[key])));
 s.onchange=()=>change(()=>{obj[key]=s.value;after?.()});
 return field(label,s,hint);
}
const btn=(t,fn,cls='',o={})=>h('button',{type:'button',textContent:t,onclick:fn,className:cls,...o});
const two=(...k)=>h('div',{className:'two'},...k);
let live=null;                                                        // atualiza os resultados sem recriar os campos
function results(fn){
 const d=h('dl',{className:'res'});
 live=()=>d.replaceChildren(...fn().flatMap(([k,v,c])=>[h('dt',{textContent:k}),h('dd',{textContent:v,className:c||''})]));
 live();return d;
}
function actions(id){
 const list=M().kaizens.filter(k=>k.target===id);
 return [h('h3',{textContent:'Melhorias neste ponto'}),
  ...list.map(k=>btn(k.text||'Ação sem descrição',()=>select(k.id,true),'act'+(k.status==='done'?' done':''))),
  btn('+ Ação de melhoria',()=>addKaizen(id))];
}
function drawPanel(){
 const p=$('panel'),m=M(),out=[];live=null;
 const step=m.steps.find(s=>s.id===sel),link=m.links.find(l=>l.id===sel),kz=m.kaizens.find(k=>k.id===sel);
 if(!step&&!link&&!kz&&!['supplier','customer','control'].includes(sel))sel='map';
 const back=btn('‹ Dados gerais do mapa',()=>select('map',true));back.style.marginBottom='12px';
 if(sel!=='map')out.push(back);
 if(step){
  const i=m.steps.indexOf(step);
  out.push(h('h2',{textContent:'Processo '+(i+1)}),h('p',{textContent:'Registre o que foi observado no local. Campo vazio significa não informado.'}),
   txt(step,'name','Nome do processo',{place:'Conferir volumes'}),txt(step,'owner','Responsável ou recurso'),
   num('step',step,'ct','Tempo de ciclo T/C (s)',{live:v=>v>=60?'= '+V.fmtSec(v):'Do início de uma unidade ao início da próxima, em um posto.'}),
   two(num('step',step,'pcs','Unidades por ciclo',{empty:1}),num('step',step,'stations','Postos em paralelo',{empty:1})),
   two(num('step',step,'ops','Operadores por turno'),num('step',step,'uptime','Disponibilidade (%)',{place:'100'})),
   two(num('step',step,'co','Tempo de troca T/R (min)'),num('step',step,'lot','Lote entre trocas')),
   two(num('step',step,'scrap','Refugo ou retrabalho (%)',{place:'0'}),num('step',step,'shifts','Turnos, se diferente',{place:V.fmtEdit(m.shifts)})),
   num('step',step,'share','Capacidade dedicada à família (%)',{place:'100',hint:'Use menos de 100 quando o recurso atende outras famílias.'}),
   pick(step,'cls','Classificação da etapa',V.CLASSES,{hint:'Agrega valor o que transforma aquilo que o cliente recebe e aceita pagar.'}));
  if(step.cls==='part')out.push(num('step',step,'va','Parte que agrega valor (s)'));
  out.push(results(()=>{const r=V.calc(m),c=r.steps[m.steps.indexOf(step)]||{};return [['Ocupação',V.pct(c.load),c.load>1.0000001?'bad':c.load>.85?'warn':c.load!=null?'good':''],['Capacidade por dia',V.fmt(c.cap,0)],['Precisa entregar por dia',V.fmt(c.out,0)],['Tempo real por unidade',V.fmtSec(c.unit)],['Takt',V.fmtSec(r.takt)]]}),
   h('h3',{textContent:'Fluxo de informação'}),pick(step,'info','Programação do PCP',V.INFO),
   h('label',{className:'check'},h('input',{type:'checkbox',checked:step.pacemaker,onchange(){const on=this.checked;change(()=>{for(const s of m.steps)s.pacemaker=false;step.pacemaker=on})}}),'Processo puxador'),
   txt(step,'note','Observação',{area:true,max:400}),...actions(step.id),
   h('h3',{textContent:'Organizar'}),
   h('div',{className:'row'},btn('← Mover',()=>move(-1),'',{disabled:!i}),btn('Mover →',()=>move(1),'',{disabled:i===m.steps.length-1}),btn('Duplicar',duplicate,'',{disabled:m.steps.length>=V.MAX_STEPS})),
   h('p'),btn('Excluir processo',removeSelected,'danger',{disabled:m.steps.length<2}));
 }else if(link){
  const i=m.links.indexOf(link);
  out.push(h('h2',{textContent:'Espera'}),h('p',{textContent:V.linkName(m,i)}),pick(link,'kind','Tipo de ligação',V.LINKS));
  if(link.kind!=='flow'){
   out.push(pick(link,'mode','Informar a espera em',V.MODES,{hint:'A quantidade vira tempo pela divisão pela demanda diária.'}),
    link.mode==='pieces'?num('link',link,'qty','Quantidade em espera ('+doc.unit+')'):num('link',link,'time',link.mode==='days'?'Dias úteis em espera':'Horas úteis em espera'));
   if(link.kind!=='push')out.push(num('link',link,'max','Limite máximo ('+doc.unit+')'));
  }else out.push(h('p',{textContent:'No fluxo contínuo a unidade passa direto ao próximo processo, sem espera.'}));
  out.push(results(()=>{const r=V.calc(m),v=r.waits[m.links.indexOf(link)];return [['Tempo de espera',V.fmtDays(v,r.day)],['Parte da espera total',v!=null&&r.waitDays?V.pct(v/r.waitDays):'—'],['Demanda por dia',V.fmt(r.demand,1)]]}),
   txt(link,'note','Observação',{area:true,max:400}),...actions(link.id));
 }else if(kz){
  out.push(h('h2',{textContent:'Ação de melhoria '+(m.kaizens.indexOf(kz)+1)}),h('p',{textContent:'Em '+V.targetName(m,kz.target)}),...kaizenFields(kz,m),
   btn('Ver plano de ação',()=>setView('plan')),h('p'),btn('Excluir ação',removeSelected,'danger'));
 }else if(sel==='supplier'||sel==='customer'){
  const o=m[sel],s=sel==='supplier';
  out.push(h('h2',{textContent:s?'Fornecedor':'Cliente'}),txt(o,'name','Nome'),txt(o,'freq',s?'Frequência de entrega':'Frequência de coleta',{place:s?'2 entregas por semana':'1 coleta por dia'}));
  if(!s)out.push(...demand(m));
 }else if(sel==='control'){
  const mode={electronic:'Eletrônica',manual:'Manual'},c=m.control;
  out.push(h('h2',{textContent:'Controle da produção'}),txt(c,'name','Nome'),pick(c,'inMode','Informação recebida do cliente',mode),txt(c,'inText','O que o cliente envia',{place:'Pedido diário'}),pick(c,'outMode','Informação enviada ao fornecedor',mode),txt(c,'outText','O que o fornecedor recebe',{place:'Programa semanal'}),h('p',{textContent:'Para programar um processo, selecione o processo no mapa e escolha a programação.'}));
 }else{
  out.push(h('h2',{textContent:state==='future'?'Estado futuro':'Estado atual'}),h('p',{textContent:'Clique em uma caixa, espera ou estrela do mapa para editar. Use o + sobre a linha do tempo para inserir um processo.'}),
   txt(doc,'title','Título do mapa',{max:90,place:'Transbordo de embalagens'}),txt(doc,'family','Família de produtos ou serviços',{max:90}),
   two(txt(doc,'author','Elaborado por'),txt(doc,'date','Data',{type:'date'})),
   txt(doc,'unit','Unidade contada',{max:20,hint:'No plural, como peças, volumes ou pedidos.'}),
   h('h3',{textContent:'Demanda'}),...demand(m),
   h('h3',{textContent:'Jornada'}),num('map',m,'shifts','Turnos por dia'),two(num('map',m,'shiftMin','Duração do turno (min)'),num('map',m,'breakMin','Paradas programadas (min)')),
   h('p',{textContent:'Inclua nas paradas refeição, ginástica, reuniões e limpeza de cada turno. Quebras entram na disponibilidade.'}),
   results(()=>{const r=V.calc(m);return [['Tempo útil por dia',V.fmtSec(r.day)],['Demanda por dia',V.fmt(r.demand,1)],['Takt',V.fmtSec(r.takt)]]}));
  if(state==='future')out.push(h('h3',{textContent:'Estado futuro'}),btn('Excluir estado futuro',()=>{change(()=>{doc.maps.future=null;state='current';sel='map'});refresh();toast('Estado futuro excluído.',['Desfazer',()=>travel(undo,redo)])},'danger'));
 }
 p.replaceChildren(...out);
}
function demand(m){
 const a=[two(num('map',m,'demand','Demanda do cliente'),pick(m,'period','Período',{day:'Por dia',month:'Por mês'}))];
 if(m.period==='month')a.push(num('map',m,'daysMonth','Dias úteis por mês'));
 return a;
}
function kaizenFields(k,m){
 const spots=Object.fromEntries([...m.steps.map(s=>[s.id,V.targetName(m,s.id)]),...m.links.map(l=>[l.id,'Espera: '+V.targetName(m,l.id)])]);
 return [txt(k,'text','O que será feito',{area:true,max:200}),pick(k,'target','Onde',spots),txt(k,'owner','Responsável'),two(txt(k,'due','Prazo',{type:'date'}),pick(k,'status','Situação',V.STATUS))];
}

/* ---------- ações ---------- */
function select(id,panel){
 sel=id;if(view!=='map'&&id!=='map')view='map',draw();
 $('view').querySelectorAll('[data-id]').forEach(g=>g.classList.toggle('sel',g.dataset.id===id));
 drawPanel();if(panel)$('panel').scrollTop=0;
}
function addStep(i){const s=V.newStep();change(()=>{V.insertStep(M(),i,s);sel=s.id});focusPanel()}
function addKaizen(target){
 if(M().kaizens.length>=V.MAX_KAIZEN)return toast('O limite é de '+V.MAX_KAIZEN+' ações por mapa.');
 const k=V.newKaizen({target});change(()=>{M().kaizens.push(k);sel=k.id});if(view==='map')focusPanel();
}
const focusPanel=()=>{$('panel').scrollTop=0;const i=$('panel').querySelector('input,textarea');i?.focus();i?.select?.()};
function removeSelected(){
 const m=M(),i=m.steps.findIndex(s=>s.id===sel),k=m.kaizens.findIndex(x=>x.id===sel);
 const back=['Desfazer',()=>travel(undo,redo)];
 if(i>=0){
  if(m.steps.length<2)return toast('O mapa precisa de pelo menos um processo.');
  let w='';change(()=>{w=V.removeStep(m,i);sel=m.links[i].id});toast('Processo excluído. As esperas vizinhas foram reunidas. '+w,back);
 }else if(k>=0){change(()=>{sel=m.kaizens[k].target;m.kaizens.splice(k,1)});toast('Ação excluída.',back)}
}
function move(d){const m=M(),i=m.steps.findIndex(s=>s.id===sel);if(i<0||i+d<0||i+d>=m.steps.length)return;change(()=>V.moveStep(m,i,i+d));toast('Processo movido com a espera que vem antes dele.')}
function duplicate(){const m=M(),i=m.steps.findIndex(s=>s.id===sel);if(i<0||m.steps.length>=V.MAX_STEPS)return;const s={...structuredClone(m.steps[i]),id:V.uid('p'),pacemaker:false};s.name=(s.name+' (cópia)').slice(0,60);change(()=>{V.insertStep(m,i+1,s);sel=s.id})}

/* ---------- telas ---------- */
const loadClass=v=>v==null?'':v>1.0000001?'bad':v>.85?'warn':'good';
function kpis(m){
 const r=V.calc(m),b=r.bottleneck==null?null:r.steps[r.bottleneck],part=r.complete?'':' (parcial)';
 return [['Takt',V.fmtSec(r.takt),r.demand==null?'Informe demanda e jornada':V.fmt(r.demand,1)+' '+doc.unit+' por dia','','Tempo útil por dia ÷ demanda por dia'],
  ['Lead time',V.fmtDays(r.show.lead,r.day),'em dias úteis'+part,'','Soma das esperas e do processamento'],
  ['Processamento',V.fmtSec(r.show.process),'agrega valor: '+V.fmtSec(r.show.va),'','Soma dos tempos de ciclo'],
  ['Agregação de valor',V.pct(r.pce,2),r.pce==null?'faltam dados':'do lead time útil','','Tempo que agrega valor ÷ lead time em tempo útil'],
  ['Gargalo',b?V.pct(b.load,0):'—',b?V.stepName(m.steps[r.bottleneck],r.bottleneck):'Informe os tempos de ciclo',loadClass(b?.load),'Processo com a maior ocupação'],
  ['Capacidade do fluxo',V.fmt(r.capacity,0),r.capacity==null?'faltam dados':r.demand&&r.capacity<r.demand*.9999999?'abaixo da demanda':doc.unit+' por dia',r.capacity!=null&&r.demand&&r.capacity<r.demand*.9999999?'bad':'','Limite de entrega no processo mais restrito']];
}
const kpiNodes=m=>kpis(m).map(([k,v,s,c,t])=>h('div',{className:'kpi',title:t},h('span',{textContent:k}),h('strong',{textContent:v,className:c}),h('small',{textContent:s})));
const COMPARE=[
 ['Demanda por dia',r=>r.demand,v=>V.fmt(v,1),0],['Takt',r=>r.takt,V.fmtSec,0],['Lead time',r=>r.complete?r.lead:null,(v,r)=>V.fmtDays(v,r.day),-1],
 ['Tempo de processamento',(r,m)=>m.steps.every(s=>s.ct!=null)?r.process:null,V.fmtSec,-1],['Tempo que agrega valor',(r)=>r.steps.every(s=>s.va!=null)?r.va:null,V.fmtSec,0],
 ['Agregação de valor',r=>r.pce,v=>V.pct(v,2),1],['Quantidade contada em espera',r=>r.stock,v=>V.fmt(v,0),-1],['Ocupação do gargalo',r=>r.bottleneck==null?null:r.steps[r.bottleneck].load,v=>V.pct(v),0],
 ['Capacidade do fluxo por dia',r=>r.capacity,v=>V.fmt(v,0),1],['Operadores por dia, todos os turnos',r=>r.ops,v=>V.fmt(v,1),-1],['Processos',(r,m)=>m.steps.length,v=>V.fmt(v,0),-1],
 ['Pontos que recebem programação',(r,m)=>m.steps.filter(s=>s.info!=='none').length,v=>V.fmt(v,0),0]];
function compareView(){
 const a=doc.maps.current,b=doc.maps.future,box=h('div',{className:'sheet'},h('h2',{textContent:'Estado atual × estado futuro'}));
 if(!b){box.append(h('p',{textContent:'Crie o estado futuro a partir de uma cópia do atual. Depois altere esperas, tempos e ligações para ver o ganho.'}),btn('Criar estado futuro',createFuture));return box}
 const x=V.calc(a),y=V.calc(b);
 box.append(h('p',{textContent:x.demand!==y.demand||x.day!==y.day?'Atenção: demanda ou jornada diferem entre os estados. Parte da diferença vem dessa mudança, não das melhorias.':'Demanda e jornada iguais nos dois estados.'}));
 const body=h('tbody');
 for(const [name,get,f,dir] of COMPARE){
  const p=get(x,a),q=get(y,b),d=p==null||q==null?null:q-p,rel=d!=null&&p?d/p:null;
  const shown=d==null?'—':Math.abs(d)<1e-9?'igual':rel==null?'—':(d>0?'+':'−')+V.pct(Math.abs(rel));
  body.append(h('tr',{},h('td',{textContent:name}),h('td',{className:'n',textContent:f(p,x)}),h('td',{className:'n',textContent:f(q,y)}),h('td',{className:'n '+(!dir||d==null||Math.abs(d)<1e-9?'':d*dir>0?'good':'bad'),textContent:shown})));
 }
 box.append(h('div',{className:'scroll'},h('table',{},h('thead',{},h('tr',{},h('th',{textContent:'Indicador'}),h('th',{className:'n',textContent:'Atual'}),h('th',{className:'n',textContent:'Futuro'}),h('th',{className:'n',textContent:'Variação'}))),body)));
 return box;
}
function planView(){
 const m=M(),box=h('div',{className:'sheet'},h('h2',{textContent:'Plano de ação · '+(state==='future'?'estado futuro':'estado atual')}));
 if(!m.kaizens.length)box.append(h('p',{textContent:'Nenhuma ação registrada. Selecione um processo ou uma espera no mapa e use + Ação de melhoria.'}));
 else{
  const bare=l=>{const i=l.querySelector('input,select,textarea');i.setAttribute('aria-label',l.firstChild.textContent);return i};
  box.append(h('div',{className:'scroll'},h('table',{},h('thead',{},h('tr',{},...['Nº','Ação','Onde','Responsável','Prazo','Situação',''].map(t=>h('th',{textContent:t})))),h('tbody',{},...m.kaizens.map((k,i)=>{
   const [text,where,who,row]=kaizenFields(k,m),late=k.status!=='done'&&k.due&&k.due<today();
   return h('tr',{},h('td',{textContent:i+1}),h('td',{},bare(text)),h('td',{},bare(where)),h('td',{},bare(who)),h('td',{},bare(row.children[0]),late&&h('small',{className:'bad',textContent:'Vencido'})),h('td',{},bare(row.children[1])),h('td',{},btn('Excluir',()=>{sel=k.id;removeSelected()},'danger',{'aria-label':'Excluir ação '+(i+1)})));
  })))));
 }
 return box;
}
function balanceView(){
 const svg=VSMDraw.balance(doc,state),box=h('div',{className:'sheet'},h('h2',{textContent:'Balanceamento · '+(state==='future'?'estado futuro':'estado atual')}));
 box.append(h('p',{textContent:svg?'Cada barra mostra o tempo que o processo gasta por unidade entregue, já com perdas, trocas, turnos e dedicação. Acima da linha do takt, ele não atende à demanda.':'Informe demanda, jornada e tempo de ciclo para comparar os processos com o takt.'}));
 if(svg){const d=h('div',{className:'scroll'});d.innerHTML=svg;d.firstChild.style.cssText='width:100%;min-width:620px;height:auto';box.append(d)}
 return box;
}
function fitScale(w){const a=$('view').clientWidth-32;return Math.max(matchMedia('(max-width:820px)').matches?.5:.45,Math.min(1.25,a/w))}
function draw(){
 const box=$('view'),m=M(),had=document.activeElement?.closest?.('#view svg [data-id],#view svg [data-add]'),inPlan=view==='plan'&&box.contains(document.activeElement);
 $('kpis').replaceChildren(...kpiNodes(m));
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 document.querySelectorAll('[data-state]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.state===state));if(b.dataset.state==='future')b.textContent=doc.maps.future?'Estado futuro':'+ Estado futuro'});
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
 $('zoom').hidden=view!=='map';live?.();
 document.title=(doc.title?doc.title+' · ':'')+'VSM | UniMap';
 if(view==='map'){
  const {scrollLeft:l,scrollTop:t}=box;box.innerHTML=VSMDraw.map(doc,state,{ui:true,selected:sel});
  const svg=box.firstChild,W=svg.viewBox.baseVal.width,z=zoom||fitScale(W);svg.setAttribute('width',W*z);svg.removeAttribute('height');
  $('zv').textContent=Math.round(z*100)+'%';box.scrollTo(l,t);
  if(had){const q=had.dataset.id?`[data-id="${CSS.escape(had.dataset.id)}"]`:`[data-add="${had.dataset.add}"]`;box.querySelector(q)?.focus({preventScroll:true})}
 }else if(!inPlan||document.activeElement.tagName==='BUTTON'||document.activeElement.tagName==='SELECT')box.replaceChildren(view==='plan'?planView():view==='compare'?compareView():balanceView());
}
function refresh(){if(!doc.maps[state])state='current';draw();drawPanel()}
function setView(v){view=v;draw();$('view').scrollTo(0,0)}
function createFuture(){
 change(()=>{doc.maps.future=V.cloneMap(doc.maps.current);state='future';sel='map'});view='map';refresh();
 toast('Estado futuro criado como cópia. O estado atual fica preservado.');
}

/* ---------- arquivos ---------- */
const baseName=()=>(doc.title.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').replace(/[. ]+$/,'')||'Mapa VSM');
function download(blob,name){
 const a=h('a',{href:URL.createObjectURL(blob),download:name});document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),60000);$('status').textContent='Download solicitado · '+name;
}
async function saveFile(copy){
 if(busy)return;
 const data=new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}),name=baseName()+'.vsm.json',at=JSON.stringify(doc);
 const saved=()=>{if(JSON.stringify(doc)===at)unsaved=false};
 if(copy||!window.showSaveFilePicker){download(data,name);saved();return}
 busy=true;let file;
 try{
  file=await showSaveFilePicker({id:'unimap-vsm',suggestedName:name,types:[{description:'Mapa VSM editável do UniMap',accept:{'application/json':['.json']}}]});
  const w=await file.createWritable();await w.write(data);await w.close();saved();$('status').textContent='Salvo no computador · '+file.name;
 }catch(e){
  if(e.name==='AbortError'&&!file)$('status').textContent='Salvamento cancelado';
  else if(!file||confirm('Não foi possível gravar o arquivo escolhido. Baixar uma cópia?')){download(data,name);saved()}
  else $('status').textContent='Arquivo não salvo';
 }finally{busy=false}
}
function replace(next){
 if(!isBlank(doc)&&unsaved&&!confirm('Substituir o mapa atual? Há alterações que ainda não foram salvas em arquivo.'))return false;
 checkpoint();doc=next;state='current';view='map';sel='map';zoom=0;unsaved=false;persist();refresh();$('view').scrollTo(0,0);return true;
}
async function openFile(file){
 if(!file)return;
 if(file.size>5e6)return alert('O arquivo é grande demais para um mapa VSM.');
 try{const d=V.parse(await file.text());if(replace(d)){$('startFlow').close();toast('Aberto: '+file.name)}}
 catch(e){alert('Não foi possível abrir “'+file.name+'”.\n'+e.message)}
}
function exportSvg(){return VSMDraw.map(doc,state)}
const suffix=()=>state==='future'?' - Estado futuro':' - Estado atual';
async function exportPng(){
 const svg=exportSvg(),[,w,ht]=svg.match(/width="(\d+)" height="(\d+)"/).map(Number),k=Math.min(2,12000/w),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 try{
  const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(Error('imagem'));img.src=url});
  const c=h('canvas',{width:Math.round(w*k),height:Math.round(ht*k)});c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  const b=await new Promise(ok=>c.toBlob(ok,'image/png'));if(!b)throw Error('imagem');download(b,baseName()+suffix()+'.png');
 }catch{alert('Não foi possível gerar a imagem. Tente exportar em SVG.')}finally{URL.revokeObjectURL(url)}
}
function preparePrint(){
 const size=$('size').value,out=[];
 let css=$('pageCss');if(!css){css=h('style',{id:'pageCss'});document.head.append(css)}
 css.textContent=`@page{size:${size} landscape;margin:9mm}#paper{--h:${size==='A3'?235:150}mm}`;
 for(const s of ['current','future']){
  const m=doc.maps[s];if(!m)continue;
  const name=s==='future'?'estado futuro':'estado atual',map=h('div');map.innerHTML=VSMDraw.map(doc,s);
  out.push(h('section',{},h('div',{className:'pk'},...kpiNodes(m)),map));
  if(!$('extras').checked)continue;
  const b=VSMDraw.balance(doc,s);
  if(b){const d=h('div');d.innerHTML=b;out.push(h('section',{},h('h2',{textContent:'Balanceamento · '+name}),d))}
  if(m.kaizens.length)out.push(h('section',{},h('h2',{textContent:'Plano de ação · '+name}),h('table',{},h('thead',{},h('tr',{},...['Nº','Ação','Onde','Responsável','Prazo','Situação'].map(t=>h('th',{textContent:t})))),h('tbody',{},...m.kaizens.map((k,i)=>h('tr',{},...[i+1,k.text,V.targetName(m,k.target),k.owner,k.due.split('-').reverse().join('/'),V.STATUS[k.status]].map(t=>h('td',{textContent:t}))))))));
 }
 $('paper').replaceChildren(...out);
}
window.addEventListener('beforeprint',preparePrint);window.addEventListener('afterprint',()=>$('paper').replaceChildren());

/* ---------- revisão ---------- */
function locate(id){
 $('reviewDialog').close();
 const k=M().kaizens.find(x=>x.id===id);view='map';sel=id;refresh();
 const g=$('view').querySelector(`[data-id="${CSS.escape(id)}"]`)||(k&&$('view').querySelector(`[data-id="${CSS.escape(k.target)}"]`));
 g?.scrollIntoView({block:'center',inline:'center'});$('panel').scrollTop=0;
}
const alerts=()=>V.review(M(),{future:state==='future',unit:doc.unit,today:today()});
function openReview(){
 const list=alerts(),b=$('reviewBody');
 $('rt').textContent='Revisar VSM · '+(state==='future'?'estado futuro':'estado atual');
 b.replaceChildren(h('p',{textContent:list.length?'Clique em um item para ir ao ponto do mapa.':'Nenhum alerta nas verificações automáticas. Valide os números com quem executa o processo.'}));
 for(const [type,title,text] of [['falha','Falhas','Impedem o atendimento à demanda ou tornam o cálculo incoerente.'],['risco','Riscos','O fluxo funciona, mas fica exposto a filas, paradas ou perdas.'],['dado','Dados a completar','Informações que deixam o resultado parcial ou sem dono.']]){
  const part=list.filter(a=>a.type===type);if(!part.length)continue;
  b.append(h('h3',{textContent:title+' ('+part.length+')'}),h('p',{textContent:text}),...part.map(a=>h('button',{type:'button',className:'alert '+type,onclick:()=>locate(a.target)},a.title,h('span',{textContent:a.text}))));
 }
 b.append(h('h3',{textContent:'Critérios usados'}),h('p',{textContent:'Falha: ocupação acima de 100%. Risco: ocupação acima de 85%, disponibilidade abaixo de 85%, perdas acima de 3%, trocas acima de 10% do tempo ou um único ponto com 40% da espera. São referências de triagem da ferramenta. Ajuste a leitura às metas da sua operação.'}));
 $('reviewDialog').showModal();$('reviewDialog').scrollTop=0;
}
/* leitura do mapa pela Dona Fluxoana */
window.reviewVSM=function(inspect=false){
 if(!inspect)return openReview();
 const m=M(),r=V.calc(m);
 const nodes=m.steps.map((s,i)=>({id:s.id,label:s.name,name:V.stepName(s,i),kind:'Processo do VSM',selected:s.id===sel,start:!i,end:i===m.steps.length-1,out:[],ins:[],
  info:['T/C '+V.fmtSec(s.ct),'ocupação '+V.pct(r.steps[i].load),s.owner].filter(Boolean).join(' · ')}));
 const links=[];
 for(let i=1;i<nodes.length;i++){const tag=V.LINKS[m.links[i].kind];nodes[i-1].out.push({to:nodes[i],tag});nodes[i].ins.push({to:nodes[i-1]});links.push({a:nodes[i-1].id,b:nodes[i].id,tag})}
 const owner=id=>nodes.find(n=>n.id===id)||nodes.find(n=>n.id===m.kaizens.find(k=>k.id===id)?.target);
 const label={falha:'Falha',risco:'Risco',dado:'Dado'};
 const notes=alerts().map(a=>({n:owner(a.target)||{id:a.target,name:label[a.type]},text:(owner(a.target)?label[a.type]+'. ':'')+a.title+'. '+a.text}));
 return {nodes,links,notes,starts:nodes.slice(0,1),ends:nodes.slice(-1),locate:n=>locate(n.id),
  summary:kpis(m).map(([k,v,s])=>k+': '+v+(s?' ('+s+')':'')).join(' · ')};
};

/* ---------- eventos ---------- */
$('view').addEventListener('click',e=>{
 const add=e.target.closest('[data-add]'),g=e.target.closest('[data-id]');
 if(add)addStep(+add.dataset.add);else if(g)select(g.dataset.id,true);else if(e.target.closest('svg')&&view==='map')select('map',true);
});
$('view').addEventListener('dblclick',e=>{if(e.target.closest('[data-id]'))focusPanel()});
$('view').addEventListener('keydown',e=>{
 if(e.key!=='Enter'&&e.key!==' ')return;
 const g=e.target.closest('[data-add],[data-id]');if(!g||!g.closest('svg'))return;
 e.preventDefault();if(g.dataset.add!==undefined)addStep(+g.dataset.add);else{select(g.dataset.id,true);if(e.key==='Enter')focusPanel()}
});
document.querySelectorAll('[data-state]').forEach(b=>b.onclick=()=>{if(b.dataset.state==='future'&&!doc.maps.future)return createFuture();state=b.dataset.state;sel='map';refresh()});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
const scale=()=>$('view').firstChild.getAttribute('width')/$('view').firstChild.viewBox.baseVal.width;
$('zi').onclick=()=>{zoom=Math.min(3,scale()*1.2);draw()};$('zo').onclick=()=>{zoom=Math.max(.3,scale()/1.2);draw()};$('zf').onclick=()=>{zoom=0;draw()};
window.addEventListener('resize',()=>{if(view==='map'&&!zoom)draw()});
$('undo').onclick=()=>travel(undo,redo);$('redo').onclick=()=>travel(redo,undo);
$('save').onclick=()=>saveFile(false);$('copyFile').onclick=()=>saveFile(true);
$('open').onclick=()=>$('upload').click();$('openSaved').onclick=()=>$('upload').click();
$('upload').onchange=async e=>{await openFile(e.target.files[0]);e.target.value=''};
window.addEventListener('dragover',e=>{if([...e.dataTransfer?.types||[]].includes('Files'))e.preventDefault()});
window.addEventListener('drop',e=>{if(e.dataTransfer?.files.length){e.preventDefault();openFile(e.dataTransfer.files[0])}});
$('xlsx').onclick=()=>download(VSMExcel.build(doc),baseName()+'.xlsx');
$('svg').onclick=()=>download(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n'+exportSvg()],{type:'image/svg+xml'}),baseName()+suffix()+'.svg');
$('png').onclick=exportPng;$('review').onclick=openReview;
$('print').onclick=()=>{$('size').value=Math.max(...Object.values(doc.maps).map(m=>m?m.steps.length:0))>=6?'A3':'A4';$('printDialog').showModal()};
$('doPrint').onclick=()=>{$('printDialog').close();window.print()};
function startMenu(){const b=isBlank(doc);$('resume').hidden=b;$('resume').textContent='Continuar · '+(doc.title||'Rascunho');$('startFlow').showModal()}
$('new').onclick=startMenu;$('resume').onclick=()=>$('startFlow').close();
$('blank').onclick=()=>{if(replace(fresh()))$('startFlow').close()};
document.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>{const d=V.example(b.dataset.example);d.date=today();if(replace(d))$('startFlow').close()});
window.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey,open=document.querySelector('dialog[open]');
 if(ctrl&&k==='s'){e.preventDefault();if(!open)saveFile(false);return}
 if(ctrl&&k==='p'){e.preventDefault();if(!open)$('print').click();return}
 if(open||e.isComposing||e.target.closest?.('input,textarea,select'))return;
 if(ctrl&&k==='z'){e.preventDefault();e.shiftKey?travel(redo,undo):travel(undo,redo)}
 else if(ctrl&&k==='y'){e.preventDefault();travel(redo,undo)}
 else if(view==='map'&&(k==='delete'||k==='backspace')&&M().steps.concat(M().kaizens).some(o=>o.id===sel)){e.preventDefault();removeSelected()}
 else if(view==='map'&&e.altKey&&(k==='arrowleft'||k==='arrowright')&&M().steps.some(s=>s.id===sel)){e.preventDefault();move(k==='arrowleft'?-1:1)}
 else if(k==='escape'&&sel!=='map')select('map',true);
});

/* ---------- início ---------- */
let raw=null;try{raw=localStorage.getItem(KEY)}catch{}
if(raw)try{doc=V.parse(raw);stored=raw;unsaved=!isBlank(doc)}catch(e){
 try{localStorage.setItem(KEY+'.danificado',raw)}catch{}
 setTimeout(()=>toast('O rascunho anterior não pôde ser lido e foi guardado à parte. '+e.message),300);
}
refresh();$('status').textContent=raw&&stored?'Rascunho recuperado deste navegador':'';
startMenu();
})();

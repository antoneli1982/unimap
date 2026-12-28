'use strict';
/* UniMap • VSM: modelo de dados, validação, cálculos e alertas.
   Sem acesso à tela, para que possa ser testado isoladamente (testes/vsm-calculo.test.js). */
const VSM=(()=>{
const APP='unimap-vsm',VERSION=1,MAX_STEPS=30,MAX_KAIZEN=60;
const LINKS={push:'Estoque empurrado',super:'Supermercado (puxado)',fifo:'Faixa FIFO',flow:'Fluxo contínuo'};
const CLASSES={va:'Agrega valor',nva:'Necessária, não agrega valor',waste:'Desperdício a eliminar',part:'Agrega valor em parte'};
const INFO={none:'Não recebe programação',electronic:'Programação eletrônica',manual:'Programação manual'};
const STATUS={open:'Aberta',doing:'Em andamento',done:'Concluída'};
const MODES={pieces:'Quantidade contada',days:'Dias úteis',hours:'Horas úteis'};

/* [mínimo, máximo, inteiro, rótulo, unidade] */
const NUM={
 map:{
  demand:[0.001,1e9,false,'Demanda do cliente'],daysMonth:[1,31,false,'Dias úteis por mês'],
  shifts:[1,4,true,'Turnos por dia'],shiftMin:[1,1440,false,'Duração do turno (min)'],breakMin:[0,1439,false,'Paradas programadas (min/turno)']
 },
 step:{
  ct:[0,1e6,false,'Tempo de ciclo T/C (s)'],pcs:[1,1e6,false,'Unidades por ciclo'],stations:[1,500,true,'Postos em paralelo'],
  ops:[0,5000,false,'Operadores por turno'],co:[0,10080,false,'Tempo de troca T/R (min)'],lot:[1,1e9,false,'Lote entre trocas'],
  uptime:[1,100,false,'Disponibilidade (%)'],scrap:[0,99,false,'Refugo / retrabalho (%)'],shifts:[1,4,true,'Turnos deste processo'],
  share:[1,100,false,'Capacidade dedicada à família (%)'],va:[0,1e6,false,'Parte que agrega valor (s)']
 },
 link:{qty:[0,1e9,false,'Quantidade em espera'],time:[0,1e5,false,'Tempo de espera'],max:[0,1e9,false,'Limite máximo']}
};
let seq=0;
const uid=p=>p+Date.now().toString(36)+(seq++).toString(36)+Math.random().toString(36).slice(2,6);

const newLink=(o={})=>({id:uid('l'),kind:'push',mode:'pieces',qty:null,time:null,max:null,note:'',...o});
const newStep=(o={})=>({id:uid('p'),name:'',owner:'',ct:null,pcs:1,stations:1,ops:null,co:null,lot:null,uptime:null,scrap:null,shifts:null,share:null,cls:'va',va:null,info:'none',pacemaker:false,note:'',...o});
const newKaizen=(o={})=>({id:uid('k'),target:'',text:'',owner:'',due:'',status:'open',...o});
const newMap=(o={})=>({
 demand:null,period:'day',daysMonth:22,shifts:1,shiftMin:480,breakMin:0,
 supplier:{name:'Fornecedor',freq:''},customer:{name:'Cliente',freq:''},
 control:{name:'PCP',inMode:'electronic',inText:'',outMode:'electronic',outText:''},
 links:[newLink(),newLink()],steps:[newStep({name:'Processo 1'})],kaizens:[],...o});
const newDoc=(o={})=>({app:APP,version:VERSION,title:'',family:'',author:'',date:'',unit:'peças',maps:{current:newMap(),future:null},...o});

/* ---------- números no padrão brasileiro ---------- */
/* '' -> null; inválido -> NaN. "1.234" é milhar, "0.5" e "12.5" são decimais. */
function parseNum(text){
 let t=String(text??'').trim().replace(/[\s\u00a0]/g,'');
 if(!t)return null;
 if(!/^[+-]?[\d.,]+$/.test(t))return NaN;
 if(t.includes(',')){
  if((t.match(/,/g)||[]).length>1)return NaN;
  const [a,b]=t.split(',');
  if(b.includes('.')||(a.includes('.')&&!/^[+-]?\d{1,3}(\.\d{3})+$/.test(a)))return NaN;
  t=a.replaceAll('.','')+'.'+b;
 }else if(/^[+-]?[1-9]\d{0,2}(\.\d{3})+$/.test(t))t=t.replaceAll('.','');
 if((t.match(/\./g)||[]).length>1||!/\d/.test(t))return NaN;
 return Number(t);
}
const fmt=(v,d=1)=>v==null||!Number.isFinite(v)?'—':v.toLocaleString('pt-BR',{maximumFractionDigits:d});
const fmtEdit=v=>v==null?'':v.toLocaleString('pt-BR',{maximumFractionDigits:6});
const pct=(v,d=1)=>v==null||!Number.isFinite(v)?'—':v>99.99?'> 9.999%':fmt(v*100,v&&v<.01?2:d)+'%';
function fmtSec(s){
 if(s==null||!Number.isFinite(s))return '—';
 if(s<60)return fmt(s,s<10?2:1)+' s';
 if(s<3600){let m=Math.floor(s/60),r=Math.round(s-m*60);if(r===60){m++;r=0}return m===60?'1 h':m+' min'+(r?' '+r+' s':'')}
 let h=Math.floor(s/3600),m=Math.round((s-h*3600)/60);if(m===60){h++;m=0}
 return fmt(h,0)+' h'+(m?' '+m+' min':'');
}
/* esperas em dias úteis; abaixo de um dia mostra horas úteis */
function fmtDays(d,day){
 if(d==null||!Number.isFinite(d))return '—';
 if(d===0)return '0';
 if(d<1&&day)return fmtSec(d*day);
 const k=10**(d<10?2:1);
 return fmt(d,d<10?2:1)+(Math.round(d*k)/k<2?' dia':' dias');
}
const checkNum=(group,key,v)=>{
 if(v===null)return '';
 const [lo,hi,whole]=NUM[group][key];
 if(!Number.isFinite(v))return 'Digite um número, como 12,5.';
 if(v<lo||v>hi)return 'Use um valor entre '+fmtEdit(lo)+' e '+fmtEdit(hi)+'.';
 if(whole&&!Number.isInteger(v))return 'Use um número inteiro.';
 return '';
};

/* ---------- leitura de arquivo: reconstrói o documento campo a campo ---------- */
function parse(raw){
 let d=raw;
 if(typeof raw==='string'){
  try{d=JSON.parse(raw.replace(/^\uFEFF/,''))}catch{throw Error('O arquivo não é um JSON válido ou está incompleto.')}
 }
 if(!d||typeof d!=='object'||Array.isArray(d))throw Error('O arquivo não contém um mapa VSM.');
 if(d.app!==APP){
  if(Array.isArray(d.steps)||d.free||d.sese)throw Error('Este arquivo é do Fluxograma Funcional. Abra-o naquele editor.');
  throw Error('O arquivo não foi criado pelo VSM do UniMap.');
 }
 if(!(Number.isInteger(d.version)&&d.version>=1))throw Error('Versão do arquivo não identificada.');
 if(d.version>VERSION)throw Error('O arquivo foi criado em uma versão mais nova do UniMap. Atualize a página.');
 const text=(v,max)=>v==null?'':typeof v==='string'||typeof v==='number'?String(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g,'').slice(0,max):'';
 const pick=(v,set,def)=>Object.hasOwn(set,v)?v:def;
 const num=(o,g,k,place)=>{
  const v=o[k]??null;
  if(v===null)return null;
  const bad=typeof v!=='number'?'Digite um número.':checkNum(g,k,v);
  if(bad)throw Error(place+' · '+NUM[g][k][3]+': '+bad);
  return v;
 };
 const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
 const iso=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&!Number.isNaN(Date.parse(v))?v:'';
 function map(m,name){
  if(!m||!Array.isArray(m.steps)||!Array.isArray(m.links))throw Error(name+': faltam os processos ou as esperas.');
  if(!m.steps.length)throw Error(name+': o mapa precisa de pelo menos um processo.');
  if(m.steps.length>MAX_STEPS)throw Error(name+': o limite é de '+MAX_STEPS+' processos.');
  if(m.links.length!==m.steps.length+1)throw Error(name+': a quantidade de esperas não corresponde aos processos.');
  const ids=new Set(),ref=new Map();
  const id=(v,p)=>{let x=typeof v==='string'&&/^[\w-]{1,40}$/.test(v)&&!ids.has(v)?v:uid(p);ids.add(x);if(typeof v==='string'&&!ref.has(v))ref.set(v,x);return x};
  const s=obj(m.supplier),c=obj(m.customer),q=obj(m.control),mode={electronic:1,manual:1};
  const out={
   demand:num(m,'map','demand',name),period:m.period==='month'?'month':'day',daysMonth:num(m,'map','daysMonth',name),
   shifts:num(m,'map','shifts',name),shiftMin:num(m,'map','shiftMin',name),breakMin:num(m,'map','breakMin',name),
   supplier:{name:text(s.name,60),freq:text(s.freq,60)},customer:{name:text(c.name,60),freq:text(c.freq,60)},
   control:{name:text(q.name,60),inMode:pick(q.inMode,mode,'electronic'),inText:text(q.inText,60),outMode:pick(q.outMode,mode,'electronic'),outText:text(q.outText,60)}
  };
  out.steps=m.steps.map((r,i)=>{
   r=obj(r);const place=name+', processo '+(i+1),n={id:id(r.id,'p'),name:text(r.name,60),owner:text(r.owner,60)};
   for(const k of Object.keys(NUM.step))n[k]=num(r,'step',k,place);
   n.pcs??=1;n.stations??=1;
   n.cls=pick(r.cls,CLASSES,'va');n.info=pick(r.info,INFO,'none');n.pacemaker=r.pacemaker===true;n.note=text(r.note,400);
   return n;
  });
  out.links=m.links.map((r,i)=>{
   r=obj(r);const place=name+', espera '+(i+1),n={id:id(r.id,'l'),kind:pick(r.kind,LINKS,'push'),mode:pick(r.mode,MODES,'pieces')};
   for(const k of Object.keys(NUM.link))n[k]=num(r,'link',k,place);
   n.note=text(r.note,400);return n;
  });
  const list=m.kaizens===undefined?[]:m.kaizens;
  if(!Array.isArray(list)||list.length>MAX_KAIZEN)throw Error(name+': plano de ação inválido ou com mais de '+MAX_KAIZEN+' ações.');
  const targets=new Map(ref);
  out.kaizens=list.map(r=>{
   r=obj(r);
   return {id:id(r.id,'k'),target:targets.get(r.target)||out.steps[0].id,text:text(r.text,200),owner:text(r.owner,60),due:iso(r.due),status:pick(r.status,STATUS,'open')};
  });
  return out;
 }
 const maps=obj(d.maps);
 return {app:APP,version:VERSION,title:text(d.title,90),family:text(d.family,90),author:text(d.author,60),date:iso(d.date),unit:text(d.unit,20).trim()||'peças',
  maps:{current:map(maps.current,'Estado atual'),future:maps.future==null?null:map(maps.future,'Estado futuro')}};
}

/* ---------- cálculos ---------- */
function calc(m){
 const net=m.shiftMin!=null&&m.shiftMin-(m.breakMin??0)>0?(m.shiftMin-(m.breakMin??0))*60:null;
 const day=net!=null&&m.shifts?net*m.shifts:null;                       // segundos úteis por dia
 const demand=!m.demand?null:m.period==='month'?(m.daysMonth?m.demand/m.daysMonth:null):m.demand;
 const takt=day&&demand?day/demand:null;
 const waits=m.links.map(l=>{
  if(l.kind==='flow')return 0;
  if(l.mode==='pieces')return l.qty==null?null:l.qty===0?0:demand?l.qty/demand:null;
  if(l.time==null)return null;
  return l.mode==='days'?l.time:l.time===0?0:day?l.time*3600/day:null;
 });
 /* a perda de um processo aumenta o que todos os anteriores precisam produzir */
 let good=demand;
 const steps=new Array(m.steps.length);
 for(let i=m.steps.length-1;i>=0;i--){
  const s=m.steps[i],y=1-(s.scrap??0)/100,up=(s.uptime??100)/100,share=(s.share??100)/100,st=s.stations||1,pcs=s.pcs||1;
  const need=good==null?null:good/y;                                    // unidades que entram por dia
  const time=net!=null?net*(s.shifts??m.shifts??0)*share||null:null;    // segundos dedicados por dia
  const base=s.ct==null?null:s.ct/pcs/st;
  const setup=s.co&&s.lot?s.co*60/s.lot/st:0;
  const unit=base==null?null:base/up+setup;                             // segundos por unidade processada
  const cap=unit&&time?time/unit*y:null;                                // unidades boas por dia
  const load=unit!=null&&time&&need!=null?need*unit/time:null;
  const cycle=base!=null&&m.shifts?base*m.shifts/(s.shifts??m.shifts):null;
  steps[i]={need,time,base,setup,unit,cap,load,out:good,
   cycle,equivalent:load!=null&&takt?load*takt:null,
   setupShare:setup&&need!=null&&time?need*setup/time:0,
   va:s.ct==null?null:s.cls==='va'?s.ct:s.cls==='part'?s.va:0};
  good=need;
 }
 const sum=a=>a.reduce((x,y)=>x+(y??0),0);
 const waitDays=sum(waits),process=sum(m.steps.map(s=>s.ct)),va=sum(steps.map(s=>s.va));
 const waitOk=waits.every(v=>v!=null),ctOk=m.steps.every(s=>s.ct!=null),vaOk=steps.every(s=>s.va!=null);
 const lead=day?waitDays+process/day:null;
 const complete=waitOk&&ctOk&&lead!=null;
 const loaded=steps.map((s,i)=>({i,load:s.load})).filter(s=>s.load!=null).sort((a,b)=>b.load-a.load);
 const pieces=m.links.filter(l=>l.kind!=='flow'&&l.mode==='pieces');
 const timed=m.steps.some(s=>s.ct!=null),any=timed||m.links.some((l,i)=>l.kind!=='flow'&&waits[i]!=null);
 /* show: valores para a tela, vazios enquanto nada foi medido */
 return {net,day,demand,takt,waits,steps,waitDays,process,va,lead,complete,show:{process:timed?process:null,va:timed?va:null,lead:any?lead:null},
  pce:complete&&vaOk&&lead>0?va/(lead*day):null,
  bottleneck:loaded.length&&loaded[0].load>0?loaded[0].i:null,
  capacity:steps.length&&steps.every(s=>s.cap!=null)?Math.min(...steps.map((s,i)=>s.cap*m.steps.slice(i+1).reduce((v,x)=>v*(1-(x.scrap??0)/100),1))):null,
  ops:m.steps.every(s=>s.ops!=null)?sum(m.steps.map(s=>s.ops*(s.shifts??m.shifts??1))):null,
  stock:pieces.length?sum(pieces.map(l=>l.qty)):null};
}

const stepName=(s,i)=>(i+1)+'. '+(s.name.trim()||'Processo sem nome');
function linkName(m,i){
 const a=i?m.steps[i-1].name.trim()||'processo '+i:m.supplier.name.trim()||'fornecedor';
 const b=i<m.steps.length?m.steps[i].name.trim()||'processo '+(i+1):m.customer.name.trim()||'cliente';
 return a+' → '+b;
}
function targetName(m,id){
 const i=m.steps.findIndex(s=>s.id===id);if(i>=0)return stepName(m.steps[i],i);
 const j=m.links.findIndex(l=>l.id===id);return j>=0?linkName(m,j):'';
}

/* ---------- alertas: dado (falta informação), falha (inconsistência), risco (merece plano) ---------- */
function review(m,{future=false,unit='peças',today=''}={}){
 const r=calc(m),list=[];
 const add=(type,target,title,text)=>list.push({type,target,title,text});
 const hasTime=m.shifts&&m.shiftMin!=null;
 if(!m.demand)add('dado','map','Demanda não informada','Sem a demanda não há takt, cobertura de estoque nem ocupação. Use a média real do período, não o pico.');
 if(m.period==='month'&&!m.daysMonth)add('dado','map','Dias úteis não informados','Informe quantos dias por mês a operação trabalha para converter a demanda mensal.');
 if(!hasTime)add('dado','map','Jornada incompleta','Informe turnos e duração do turno.');
 else if(r.net==null)add('falha','map','Paradas maiores que o turno','As paradas programadas consomem todo o turno. Confira se o valor está em minutos por turno.');
 if(m.shifts&&m.shiftMin!=null&&m.shifts*m.shiftMin>1440)add('falha','map','Jornada acima de 24 horas','Turnos × duração passam de 24 h por dia. Confira a duração de cada turno.');
 m.steps.forEach((s,i)=>{
  const c=r.steps[i],n=stepName(s,i),t=s.id;
  if(!s.name.trim())add('dado',t,'Processo '+(i+1)+' sem nome','Use verbo e objeto, como “Conferir volumes”.');
  if(s.ct==null)add('dado',t,n+': falta o T/C','Cronometre de 5 a 10 ciclos no local e registre o tempo típico. O lead time fica parcial sem ele.');
  else if(s.ct===0)add('falha',t,n+': T/C igual a zero','Um processo sempre consome tempo. Se a etapa deixou de existir, exclua o processo.');
  if(s.ct&&r.net&&s.ct>r.net)add('falha',t,n+': T/C maior que um turno','O campo usa segundos. Confira se o valor foi digitado em outra unidade.');
  if(s.co&&!s.lot)add('dado',t,n+': troca sem lote','Informe quantas unidades são feitas entre duas trocas. Sem isso o tempo de troca não entra na ocupação.');
  if(s.cls==='part'&&s.va==null)add('dado',t,n+': falta a parte que agrega valor','Informe quantos segundos do ciclo transformam o que o cliente recebe.');
  if(s.cls==='part'&&s.va!=null&&s.ct!=null&&s.va>s.ct)add('falha',t,n+': valor agregado maior que o T/C','A parte que agrega valor não pode passar do tempo de ciclo.');
  if(s.ops===0)add('risco',t,n+': nenhum operador','Confirme se a etapa é automática e quem age quando ela para.');
  if(m.shiftMin&&(s.shifts??0)*m.shiftMin>1440)add('falha',t,n+': jornada acima de 24 horas','Os turnos deste processo somam mais de 24 h por dia.');
  if(c.load!=null){
   if(c.load>1.0000001)add('falha',t,n+': não atende à demanda','Ocupação de '+pct(c.load)+'. Entrega até '+fmt(c.cap,0)+' '+unit+' por dia e precisa entregar '+fmt(c.out,0)+'. Reduza T/C, troca ou perdas, ou acrescente posto ou turno.');
   else if(c.load>.85)add('risco',t,n+': pouca folga','Ocupação de '+pct(c.load)+'. Uma parada curta ou variação da demanda já forma fila.');
   if(c.setupShare>.1)add('risco',t,n+': troca pesada','As trocas consomem '+pct(c.setupShare)+' do tempo do processo. Avalie SMED antes de aumentar o lote.');
  }
  if(s.uptime!=null&&s.uptime<85)add('risco',t,n+': disponibilidade de '+fmt(s.uptime)+'%','As paradas exigem estoque de proteção. Levante as causas antes de reduzir o estoque vizinho.');
  if(s.scrap!=null&&s.scrap>3)add('risco',t,n+': perda de '+fmt(s.scrap)+'%','A perda aumenta o que todas as etapas anteriores precisam produzir.');
  if(s.cls==='waste')add('risco',t,n+': etapa marcada como desperdício',future?'Ela ainda aparece no estado futuro. Elimine, combine ou justifique.':'Trate a eliminação no estado futuro.');
 });
 const known=r.waits.filter(v=>v!=null),big=Math.max(0,...known);
 m.links.forEach((l,i)=>{
  const n=linkName(m,i),v=r.waits[i],t=l.id;
  if(l.kind==='flow'){
   if(i&&i<m.steps.length){
    const a=r.steps[i-1],b=r.steps[i];
    if(a.equivalent&&b.equivalent&&Math.max(a.equivalent,b.equivalent)/Math.min(a.equivalent,b.equivalent)>1.3)
     add('risco',t,n+': fluxo contínuo desbalanceado','Os tempos dos dois processos diferem mais de 30%. Sem balancear, a fila reaparece entre eles.');
   }
   return;
  }
  if(l.mode==='pieces'?l.qty==null:l.time==null)add('dado',t,n+': espera não informada','Conte o que está parado neste ponto no momento da visita. Se não há espera, registre zero.');
  if(l.kind!=='push'&&l.max==null)add('dado',t,n+': sem limite máximo',l.kind==='fifo'?'Uma faixa FIFO sem limite volta a ser estoque empurrado. Defina quando o processo anterior deve parar.':'Defina o máximo do supermercado para dimensionar os cartões kanban.');
  if(l.kind!=='push'&&l.mode==='pieces'&&l.max!=null&&l.qty!=null&&l.qty>l.max)add('falha',t,n+': acima do limite','Há '+fmt(l.qty,0)+' '+unit+' para um limite de '+fmt(l.max,0)+'. A regra de parada não está sendo respeitada.');
  if(v&&v===big&&known.length>1&&v/r.waitDays>=.4&&v>=1)add('risco',t,n+': maior concentração de espera','Sozinho, este ponto responde por '+pct(v/r.waitDays,0)+' da espera total ('+fmtDays(v,r.day)+').');
 });
 const scheduled=m.steps.filter(s=>s.info!=='none'),pace=m.steps.filter(s=>s.pacemaker);
 if(pace.length>1)add('falha',pace[1].id,'Mais de um processo puxador','Escolha um único ponto para receber a programação do cliente.');
 if(future){
  if(!pace.length)add('dado','map','Processo puxador não definido','No estado futuro, marque o processo que recebe a programação e dita o ritmo dos demais.');
  if(scheduled.length>1)add('risco',scheduled[1].id,'Programação em '+scheduled.length+' pontos','No fluxo puxado, só o puxador recebe programação. Os demais seguem supermercado, FIFO ou fluxo contínuo.');
  const push=m.links.filter((l,i)=>l.kind==='push'&&i>0&&i<m.steps.length);
  if(push.length)add('risco',push[0].id,push.length+(push.length>1?' esperas empurradas':' espera empurrada')+' entre processos','Avalie fluxo contínuo, FIFO ou supermercado em cada uma.');
 }else if(!scheduled.length&&m.steps.length>1)add('dado','map','Fluxo de informação ausente','Indique quais processos recebem programação. Sem isso o mapa mostra só o fluxo de material.');
 if(r.pce!=null&&r.pce>.25)add('risco','map','Agregação de '+pct(r.pce)+', acima do habitual','Confira as unidades, a contagem das esperas e a classificação das etapas.');
 if(!m.kaizens.length)add('dado','map','Nenhuma ação registrada','Marque os pontos de melhoria e defina responsável e prazo.');
 for(const k of m.kaizens){
  const n='“'+(k.text.trim()||'Ação sem descrição').slice(0,60)+'”';
  if(!k.text.trim())add('dado',k.id,'Ação sem descrição','Descreva a melhoria e o resultado esperado.');
  if(k.status!=='done'&&(!k.owner.trim()||!k.due))add('dado',k.id,n+': falta '+(!k.owner.trim()?!k.due?'responsável e prazo':'responsável':'prazo'),'Sem dono e data a ação tende a parar.');
  if(k.status!=='done'&&k.due&&today&&k.due<today)add('risco',k.id,n+': prazo vencido','Atualize a situação ou renegocie a data.');
 }
 const order={falha:0,risco:1,dado:2};
 return list.sort((a,b)=>order[a.type]-order[b.type]);
}

/* ---------- edição estrutural ---------- */
function insertStep(m,i,s=newStep()){m.steps.splice(i,0,s);m.links.splice(i+1,0,newLink());return s}
/* ao excluir, as duas esperas vizinhas viram uma e nenhuma quantidade some sem aviso */
function removeStep(m,i){
 const r=calc(m),a=m.links[i],b=m.links[i+1],gone=m.steps[i].id;
 let warning='';
 const val=(l,j)=>l.kind==='flow'?0:l.mode==='pieces'?l.qty:l.time;
 const va=val(a),vb=val(b);
 if(b.kind!=='flow'){
  if(a.kind==='flow'){a.kind=b.kind;a.mode=b.mode;a.qty=b.qty;a.time=b.time;a.max=b.max}
  else if(va==null||vb==null){if(va==null&&vb!=null){a.mode=b.mode;a.qty=b.qty;a.time=b.time}if(va!=null||vb!=null)warning='Uma das esperas vizinhas estava vazia. Confira o valor que ficou.'}
  else if(a.mode===b.mode){if(a.mode==='pieces')a.qty=va+vb;else a.time=va+vb;if(a.max!=null&&b.max!=null)a.max+=b.max}
  else if(r.waits[i]!=null&&r.waits[i+1]!=null){a.mode='days';a.time=Math.round((r.waits[i]+r.waits[i+1])*1e6)/1e6;a.qty=null;a.max=null}
  else warning='As esperas vizinhas usam unidades diferentes. Confira o valor que ficou.';
 }
 if(b.note.trim())a.note=[a.note,b.note].filter(t=>t.trim()).join('\n').slice(0,400);
 for(const k of m.kaizens)if(k.target===gone||k.target===b.id)k.target=a.id;
 m.steps.splice(i,1);m.links.splice(i+1,1);
 return warning;
}
/* a espera anterior acompanha o processo movido */
function moveStep(m,i,to){
 if(to<0||to>=m.steps.length)return;
 const [s]=m.steps.splice(i,1),[l]=m.links.splice(i,1);
 m.steps.splice(to,0,s);m.links.splice(to,0,l);
}
function cloneMap(m){
 const c=structuredClone(m),ids=new Map();
 for(const o of [...c.steps,...c.links]){const n=uid(o.id[0]==='l'?'l':'p');ids.set(o.id,n);o.id=n}
 for(const k of c.kaizens){k.id=uid('k');k.target=ids.get(k.target)||c.steps[0].id}
 return c;
}

/* ---------- exemplos com números ilustrativos ---------- */
function example(kind){
 const L=(kind,qty,o={})=>newLink({kind,qty,...o}),S=newStep;
 if(kind==='transbordo'){
  const steps=[
   S({name:'Receber e conferir',owner:'Conferente',ct:75,ops:1,uptime:95,scrap:1,cls:'nva',info:'manual'}),
   S({name:'Transbordar embalagem',owner:'Operador logístico',ct:165,ops:2,stations:2,co:10,lot:60,uptime:92,scrap:2,cls:'va',info:'electronic'}),
   S({name:'Identificar volume',owner:'Operador logístico',ct:38,ops:1,uptime:90,scrap:1,cls:'nva'}),
   S({name:'Armazenar',owner:'Operador de empilhadeira',ct:140,pcs:4,ops:1,uptime:88,cls:'nva',info:'electronic'})];
  const links=[L('push',1300),L('push',420),L('push',260),L('push',180),L('push',900)];
  const m=newMap({demand:480,shifts:2,shiftMin:480,breakMin:60,steps,links,
   supplier:{name:'Fornecedor',freq:'2 entregas por dia'},customer:{name:'Linha de montagem',freq:'1 coleta por hora'},
   control:{name:'PCP / Logística',inMode:'electronic',inText:'Programa semanal',outMode:'electronic',outText:'Pedido diário'}});
  m.kaizens=[
   newKaizen({target:links[0].id,text:'Janela de entrega por doca',owner:'Líder de recebimento',status:'doing'}),
   newKaizen({target:steps[1].id,text:'Kit de troca pronto no posto',owner:'Líder do transbordo'}),
   newKaizen({target:links[2].id,text:'Unir transbordo e identificação',owner:'Engenharia de processos'})];
  return newDoc({title:'Transbordo de embalagens',family:'Peças em embalagem descartável',unit:'volumes',maps:{current:m,future:null}});
 }
 const steps=[
  S({name:'Estampar',owner:'Prensa 200 t',ct:4,ops:1,co:45,lot:3000,uptime:88,scrap:1.5,info:'electronic'}),
  S({name:'Soldar',owner:'Célula de solda',ct:52,stations:2,ops:2,co:8,lot:300,uptime:92,scrap:1,info:'electronic'}),
  S({name:'Montar',owner:'Linha de montagem',ct:41,stations:1,ops:3,uptime:97,scrap:.5,info:'manual'}),
  S({name:'Inspecionar e embalar',owner:'Qualidade',ct:28,ops:1,uptime:99,cls:'nva'})];
 const links=[L('push',4800),L('push',3600),L('push',1500),L('push',700),L('push',2100)];
 const m=newMap({demand:18000,period:'month',daysMonth:20,shifts:2,shiftMin:480,breakMin:50,steps,links,
  supplier:{name:'Usina de aço',freq:'2 entregas por semana'},customer:{name:'Montadora',freq:'1 coleta por dia'},
  control:{name:'PCP',inMode:'electronic',inText:'Previsão mensal e pedido diário',outMode:'electronic',outText:'Pedido semanal'}});
 m.kaizens=[newKaizen({target:steps[0].id,text:'SMED na prensa: 45 → 10 min',owner:'Ferramentaria'}),newKaizen({target:links[2].id,text:'Célula de solda e montagem'})];
 return newDoc({title:'Suporte metálico',family:'Suportes estampados',maps:{current:m,future:null}});
}
return {APP,VERSION,MAX_STEPS,MAX_KAIZEN,LINKS,CLASSES,INFO,STATUS,MODES,NUM,uid,newLink,newStep,newKaizen,newMap,newDoc,parseNum,checkNum,fmt,fmtEdit,pct,fmtSec,fmtDays,parse,calc,review,stepName,linkName,targetName,insertStep,removeStep,moveStep,cloneMap,example};
})();
if(typeof module!=='undefined')module.exports=VSM;

// Execute com: node --test testes/*.test.js
const test=require('node:test'),assert=require('node:assert/strict');
const V=require('../vsm-calculo.js');
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e*Math.max(1,Math.abs(b)),a+' ≠ '+b);
const S=V.newStep,L=V.newLink;

test('caso de referência conhecido: takt 60 s, 23,6 dias e 188 s de processamento',()=>{
 const m=V.newMap({demand:18400,period:'month',daysMonth:20,shifts:2,shiftMin:480,breakMin:20,
  steps:[1,39,46,62,40].map(ct=>S({ct})),
  links:[L({mode:'days',time:5}),...[7000,1700,2450,1840,4140].map(qty=>L({qty}))]});
 const r=V.calc(m);
 near(r.takt,60);near(r.demand,920);assert.equal(r.process,188);
 assert.deepEqual(r.waits.map(v=>+v.toFixed(1)),[5,7.6,1.8,2.7,2,4.5]);
 near(r.waitDays,23.6,.002);near(r.lead,r.waitDays+188/55200);
 near(r.pce,188/(r.lead*55200));
 assert.equal(r.bottleneck,3);near(r.steps[3].load,62/60);
});
test('postos, unidades por ciclo, disponibilidade, refugo, troca, turnos e dedicação',()=>{
 const m=V.newMap({demand:100,shifts:1,shiftMin:480,breakMin:0,
  steps:[S({ct:100,pcs:2,stations:2,uptime:80,scrap:10,co:10,lot:50,share:50,shifts:2}),S({ct:10,scrap:20})],links:[L({qty:0}),L({qty:0}),L({qty:0})]});
 const r=V.calc(m),a=r.steps[0],b=r.steps[1];
 near(b.need,125);near(a.need,125/.9);
 near(a.unit,100/2/2/.8+600/50/2);near(a.time,28800*2*.5);
 near(a.load,a.need*a.unit/a.time);near(a.cap,a.time/a.unit*.9);
 near(a.load,a.out/a.cap);
 near(r.capacity,Math.min(a.cap*.8,b.cap));
 assert.ok(a.equivalent>=a.cycle);
});
test('ocupação de 100% corresponde exatamente ao takt',()=>{
 const m=V.newMap({demand:480,shiftMin:480,steps:[S({ct:60})],links:[L({qty:0}),L({qty:0})]});
 const r=V.calc(m);near(r.takt,60);near(r.steps[0].load,1);near(r.steps[0].equivalent,60);
 assert.ok(!V.review(m).some(a=>a.type==='falha'));
});
test('dados ausentes nunca geram números falsos',()=>{
 const m=V.newMap(),r=V.calc(m);
 for(const k of ['takt','demand','pce','bottleneck','capacity'])assert.equal(r[k],null,k);
 assert.equal(r.complete,false);assert.deepEqual(r.show,{process:null,va:null,lead:null});assert.equal(V.pct(1e30),'> 9.999%');
 const walk=v=>{if(typeof v==='number')assert.ok(Number.isFinite(v));else if(v&&typeof v==='object')Object.values(v).forEach(walk)};
 for(const o of [{},{demand:10},{demand:10,shifts:null},{demand:10,breakMin:480},{demand:10,period:'month',daysMonth:null},{shiftMin:null},{demand:10,steps:[S({ct:0})]}])walk(V.calc(V.newMap(o)));
});
test('zero informado é diferente de não informado',()=>{
 const m=V.newMap({demand:10,steps:[S({ct:5})],links:[L({qty:0}),L()]});
 const r=V.calc(m);assert.equal(r.waits[0],0);assert.equal(r.waits[1],null);
 assert.equal(V.review(m).filter(a=>/espera não informada/.test(a.title)).length,1);
});
test('números no padrão brasileiro',()=>{
 for(const [t,v] of [['12,5',12.5],['1.234',1234],['1.234,56',1234.56],['0.5',.5],['12.5',12.5],['0.500',.5],['1.234.567',1234567],['',null],['  ',null],['480',480],['-3',-3]])assert.equal(V.parseNum(t),v,t);
 for(const t of ['abc','1,2,3','12s','1.2.3','1.23,4','.',',','1e5','∞'])assert.ok(Number.isNaN(V.parseNum(t)),t);
 for(const v of [0.001,1234.5,1e6,.125,88])assert.equal(V.parseNum(V.fmtEdit(v)),v);
 assert.equal(V.fmtSec(3599.7),'1 h');assert.equal(V.fmtSec(119.6),'2 min');assert.equal(V.fmtSec(7199),'2 h');assert.equal(V.fmtDays(1,100),'1 dia');
});
test('arquivo salvo e reaberto é idêntico',()=>{
 for(const k of ['transbordo','manufatura']){
  const d=V.example(k);d.maps.future=V.cloneMap(d.maps.current);
  assert.deepEqual(V.parse(JSON.stringify(d)),d);
 }
});
test('arquivos inválidos são recusados com explicação',()=>{
 const good=()=>JSON.parse(JSON.stringify(V.example('transbordo')));
 const bad=(f,re)=>{const d=good();f(d);assert.throws(()=>V.parse(JSON.stringify(d)),re)};
 assert.throws(()=>V.parse('{'),/JSON/);assert.throws(()=>V.parse('[]'),/VSM/);assert.throws(()=>V.parse('null'),/VSM/);
 assert.throws(()=>V.parse('{"title":"x","steps":[]}'),/Funcional/);
 bad(d=>d.app='x',/criado pelo VSM/);bad(d=>d.version=99,/mais nova/);
 bad(d=>d.maps.current.links.pop(),/esperas/);bad(d=>d.maps.current.steps=[],/pelo menos um/);
 bad(d=>d.maps.current.steps[1].uptime=0,/processo 2 · Disponibilidade/);bad(d=>d.maps.current.steps[0].ct='9',/T\/C/);
 bad(d=>d.maps.current.demand=-5,/Demanda/);bad(d=>delete d.maps.current,/Estado atual/);
 bad(d=>{while(d.maps.current.steps.length<31){d.maps.current.steps.push({});d.maps.current.links.push({})}},/limite/);
});
test('conteúdo estranho é normalizado sem perder vínculos',()=>{
 const d=JSON.parse(JSON.stringify(V.example('transbordo'))),m=d.maps.current;
 m.steps[1].id=m.steps[0].id;m.kaizens[0].target='inexistente';m.kaizens[1].due='31/12/2026';m.steps[0].cls='constructor';m.steps[0].name='a\u0000b'+'x'.repeat(200);d.x='<b>';
 const p=V.parse(d),ids=[...p.maps.current.steps,...p.maps.current.links,...p.maps.current.kaizens].map(o=>o.id);
 assert.equal(new Set(ids).size,ids.length);
 assert.equal(p.maps.current.steps[0].cls,'va');assert.equal(p.maps.current.steps[0].name.length,60);assert.equal(p.maps.current.kaizens[1].due,'');
 assert.ok(!('x' in p));assert.ok(p.maps.current.kaizens.every(k=>ids.includes(k.target)));
});
test('excluir processo preserva esperas e ações',()=>{
 const d=V.example('transbordo'),m=d.maps.current,before=V.calc(m),k=m.kaizens[1];
 V.removeStep(m,1);
 near(V.calc(m).waitDays,before.waitDays);assert.equal(m.links.length,m.steps.length+1);
 assert.ok(V.targetName(m,k.target));
 const x=V.newMap({demand:100,steps:[S({ct:1}),S({ct:1})],links:[L({qty:50}),L({mode:'days',time:2}),L({qty:0})]});
 V.removeStep(x,0);assert.equal(x.links[0].mode,'days');near(x.links[0].time,2.5);
 const f=V.newMap({demand:100,steps:[S({ct:1}),S({ct:1})],links:[L({kind:'flow',qty:9}),L({qty:70}),L({qty:0})]});
 V.removeStep(f,0);near(V.calc(f).waitDays,.7);
});
test('inserir e mover mantêm a estrutura',()=>{
 const m=V.example('manufatura').maps.current,sum=V.calc(m).waitDays,l=m.links[2].id,s=m.steps[2].id;
 V.moveStep(m,2,0);assert.equal(m.steps[0].id,s);assert.equal(m.links[0].id,l);near(V.calc(m).waitDays,sum);
 V.moveStep(m,0,-1);assert.equal(m.steps[0].id,s);
 for(let i=0;i<=m.steps.length;i+=2)V.insertStep(m,i);
 assert.equal(m.links.length,m.steps.length+1);
});
test('estado futuro é independente do atual',()=>{
 const a=V.example('transbordo').maps.current,b=V.cloneMap(a);
 b.steps[0].ct=1;b.supplier.name='x';assert.equal(a.steps[0].ct,75);assert.notEqual(a.supplier.name,'x');
 assert.ok(b.kaizens.every(k=>V.targetName(b,k.target)&&!V.targetName(a,k.target)));
 assert.deepEqual(V.calc(V.cloneMap(a)),V.calc(a));
});
test('alertas de falha, risco e dado',()=>{
 const has=(m,re,o)=>assert.ok(V.review(m,o).some(a=>re.test(a.title)),re+'');
 const m=V.newMap({demand:480,shifts:4,shiftMin:480,breakMin:0,steps:[S({name:'A',ct:300,pacemaker:true,info:'manual',co:5}),S({name:'B',ct:10,pacemaker:true,info:'manual',uptime:70,scrap:5,cls:'part',va:20})],
  links:[L({kind:'fifo',qty:10,max:5}),L({kind:'flow'}),L({kind:'super',qty:5000})]});
 for(const re of [/24 horas/,/não atende/,/troca sem lote/,/Mais de um processo puxador/,/disponibilidade/,/perda/,/valor agregado maior/,/acima do limite/,/desbalanceado/,/sem limite/,/maior concentração/])has(m,re);
 has(m,/Programação em 2/,{future:true});has(V.newMap({shiftMin:60,breakMin:60}),/Paradas maiores/);
 m.kaizens=[V.newKaizen({target:m.steps[0].id,text:'x',owner:'y',due:'2020-01-01'})];has(m,/vencido/,{today:'2026-01-01'});
});

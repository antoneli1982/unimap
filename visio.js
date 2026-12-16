'use strict';
// Pacote OPC local. Os dados de edição acompanham as formas em células User.
const FlowVisio=(()=>{
const ns='http://schemas.microsoft.com/office/visio/2012/main',rels='http://schemas.microsoft.com/visio/2010/relationships/',rns='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const esc=v=>String(v??'').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const cx=(n,v,f='')=>'<Cell N="'+n+'" V="'+esc(typeof v==='number'?+v.toFixed(8):v)+'"'+(f?' F="'+esc(f)+'"':'')+'/>';
const cells=o=>Object.entries(o).map(([k,v])=>cx(k,v)).join('');
const meta=m=>'<Section N="User"><Row N="UniMap"><Cell N="Value" U="STR" V="'+encodeURIComponent(JSON.stringify(m))+'"/></Row></Section>';
const root=(k,body)=>xml+'<'+k+' xmlns="'+ns+'" xmlns:r="'+rns+'" xml:space="preserve">'+body+'</'+k+'>';
const links=items=>xml+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+items.map(([k,v],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rels+k+'" Target="'+v+'"/>').join('')+'</Relationships>';
const unit=8.26771654/900;
function outline(k){
 const rect=[[0,0],[1,0],[1,1],[0,1],[0,0]];
 const arc=(x,y,a,b,start,end,n=12)=>Array.from({length:n+1},(_,i)=>{const t=Math.PI*(start+(end-start)*i/n);return [x+a*Math.cos(t),y+b*Math.sin(t)]});
 switch(k){
 case 'Decisão':return [[.5,0],[1,.5],[.5,1],[0,.5],[.5,0]];
 case 'Início / Fim':return [...arc(.82,.5,.18,.5,-.5,.5),...arc(.18,.5,.18,.5,.5,1.5),[.82,0]];
 case 'Conector':return arc(.5,.5,.5,.5,0,2,32);
 case 'Subprocesso':return [...rect,null,[.07,0],[.07,1],null,[.93,0],[.93,1]];
 case 'Documento':return [[0,0],[1,0],...Array.from({length:21},(_,i)=>[1-i/20,.89-.09*Math.sin(i*Math.PI/10)]),[0,0]];
 case 'Banco de dados':return [...arc(.5,.14,.5,.14,1,2),...arc(.5,.86,.5,.14,0,1),[0,.14],null,...arc(.5,.14,.5,.14,0,1)];
 case 'Arquivo lateral':return [...arc(.92,.5,.08,.5,-.5,.5),...arc(.08,.5,.08,.5,.5,1.5),[.92,0],null,...arc(.92,.5,.08,.5,.5,1.5)];
 case 'Dados armazenados':return [...arc(1,.5,.08,.5,1.5,.5),...arc(.08,.5,.08,.5,.5,1.5),[1,0]];
 case 'Display':return [[0,.5],[.1,0],...arc(.92,.5,.08,.5,-.5,.5),[.1,1],[0,.5]];
 case 'Mesclar':return [[0,0],[1,0],[.5,1],[0,0]];
 case 'Entrada / Saída':return [[.08,0],[1,0],[.92,1],[0,1],[.08,0]];
 case 'Input Manual':return [[0,.24],[1,0],[1,1],[0,1],[0,.24]];
 case 'Nota':return [[.15,0],[0,0],[0,1],[.15,1]];
 default:return rect;
 }
}
function pageXML(d,p,j,H){
 let shapes='',connections='',serial=p.nodes.length;
 const flip=y=>(H-y)*unit;
 function draw(id,name,x,y,w,h,value,m,points,opts={}){
   const W=w*unit,B=h*unit;
   let geom='<Section N="Geometry" IX="0">'+cells({NoFill:opts.fill?0:1,NoLine:opts.line?0:1,NoShow:0});
   let move=true,num=0;
   for(const pt of points){
     if(!pt){move=true;continue}
     const [u,v]=pt;
     geom+='<Row T="'+(move?'MoveTo':'LineTo')+'" IX="'+(++num)+'">'+cx('X',u*W,'Width*'+u.toFixed(8))+cx('Y',(1-v)*B,'Height*'+(1-v).toFixed(8))+'</Row>';move=false;
   }
   geom+='</Section>';
   let s=cells({PinX:x*unit,PinY:flip(y),Width:W,Height:B})+cx('LocPinX',W/2,'Width*0.5')+cx('LocPinY',B/2,'Height*0.5')+cells({Angle:0,LinePattern:opts.line?1:0,LineColor:'#283745',LineWeight:.012,FillPattern:opts.fill?1:0,FillForegnd:'#FFFFFF',LeftMargin:.012,RightMargin:.012,TopMargin:0,BottomMargin:0,VerticalAlign:1});
   if(opts.edge){
     const {a,b}=opts.edge,first=opts.path[0],last=opts.path.at(-1);
     s+=cells({BeginX:first[0]*unit,BeginY:flip(first[1]),EndX:last[0]*unit,EndY:flip(last[1]),EndArrow:4,EndArrowSize:1});
     connections+='<Connect FromSheet="'+id+'" FromCell="BeginX" FromPart="9" ToSheet="'+(a+1)+'" ToCell="PinX" ToPart="3"/><Connect FromSheet="'+id+'" FromCell="EndX" FromPart="12" ToSheet="'+(b+1)+'" ToCell="PinX" ToPart="3"/>';
   }
   const display=opts.lines||wrap(value,Math.max(25,w-10),opts.size||13);
   const visible=display.join('\n');
   if(visible!==value)m={...m,original:value,visible};
   s+=meta(m)+'<Section N="Character"><Row IX="0">'+cells({Font:0,Color:'#162f40',Size:(opts.size||13)*unit,Style:opts.bold?1:0})+'</Row></Section><Section N="Paragraph"><Row IX="0">'+cx('HorzAlign',opts.left?0:1)+'</Row></Section>';
   shapes+='<Shape ID="'+id+'" NameU="'+esc(name)+'.'+id+'" Type="Shape" LineStyle="0" FillStyle="0" TextStyle="0">'+s+geom+(value?'<Text><cp IX="0"/><pp IX="0"/>'+esc(visible).replaceAll('\n','\n<pp IX="0"/>')+'</Text>':'')+'</Shape>';
 }
 const label=(x,y,w,h,t,m,opts={})=>draw(++serial,'UniMap',x,y,w,h,t,m,outline(''),opts);
 const cfg=d.sese?.active?d.sese:null;
 label(450,50,882,44,d.title,{type:'title',code:d.code,rev:d.rev,header:d.header,sese:cfg?{...cfg,roles:[]}:undefined},{line:true,bold:true,size:18});
 label(215,17,416,22,'Código '+d.code+'    Revisão '+d.rev,{type:'info'},{left:true});
 label(765,17,245,22,'Folha '+(j+1)+' de '+d.free.length,{type:'info'});
 for(const [x,w,k,t] of [[76,152,'ownerLabel','Responsável'],[396,488,'flowLabel','Fluxo de Atividades'],[769,258,'notesLabel','Observações']]){
   label(x,93,w,36,d.header?.[k]||t,{type:'info'},{bold:true,line:true});
   label(x,(111+H-2)/2,w,H-113,'',{type:'info'},{line:true});
 }
 if(cfg)cfg.roles.forEach((r,i)=>{
   label(16,137+i*44,25,42,r.code||sequence(i,cfg.roleStyle),{type:'info'},{size:11});
   label(88,137+i*44,116,42,r.name,{type:'role',id:r.id,code:r.code},{left:true,size:12});
 });
 const boxes=nodeBoxes(p);
 p.edges.forEach((e,i)=>{
   const pts=route(e,boxes,e.a>e.b&&p.edges.some(v=>v.a===e.b&&v.b===e.a),p.nodes[e.a].kind==='Decisão',null);
   if(!pts?.length)return;
   const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(.01,Math.max(...xs)-x),h=Math.max(.01,Math.max(...ys)-y);
   const id=++serial;
   draw(id,'Dynamic connector',x+w/2,y+h/2,w,h,'',{type:'edge',edge:e},pts.map(([u,v])=>[(u-x)/w,(v-y)/h]),{edge:e,path:pts,line:true});
   if(e.tag)label(pts[0][0]+(pts[1][0]<pts[0][0]?-22:22),pts[0][1]+(pts[1][1]<pts[0][1]?-16:16),55,19,e.tag,{type:'tag',id},{bold:true,size:12});
 });
 const side=[];
 let noteIndex=d.free.slice(0,j).reduce((acc,page)=>acc+page.nodes.filter(hasNote).length,0);
 p.nodes.forEach((n,i)=>{
   const {r,h,lines}=geometry(n);
   const {label:t,x,y,...data}=n;
   draw(i+1,n.kind,x,y,2*r,h,t,{type:'node',data},outline(n.kind),{fill:n.kind!=='Nota',line:true,lines:t?lines:[]});
   const ref=cfg&&hasNote(n)?'('+(n.noteRef?.trim()||sequence(noteIndex,cfg.noteStyle))+')':'';
   if(hasNote(n))noteIndex++;
   if(ref)label(x+r-14,y-h/2-10,34,17,ref,{type:'info'},{size:11});
   if(n.remarks)side.push({y:n.obsY,order:n.y,ref,t:n.remarks,type:'remark',id:i+1});
   const who=cfg?(n.roleIds||[]).map(k=>cfg.roles.findIndex(r=>r.id===k)).filter(k=>k>=0).map(k=>'('+(cfg.roles[k].code||sequence(k,cfg.roleStyle))+')').join(' '):n.person;
   if(who)label(cfg?x-r+48:76,cfg?y-h/2-10:y,cfg?96:140,25,n.boxRef||who,{type:'info'},{left:true,size:11});
 });
 side.sort((a,b)=>a.order-b.order);side.forEach((m,i)=>m.order=2*i+1);
 (d.blocks||[]).forEach(n=>{if(n.page===j)side.push({y:n.obsY,order:2*(n.after||0),t:n.value,type:'block',after:n.after})});
 side.sort((a,b)=>a.order-b.order);
 let top=122;
 side.forEach(({y,t,type,id,after,ref})=>{
   const h=wrap(t,224,12).length*16+12;
   top=Math.max(top,y??0);
   if(ref){label(670,top+7,45,15,ref,{type:'info'},{left:true,bold:true,size:11});top+=16}
   label(770,top+h/2,239,h,t,{type,id,after,y},{left:true,size:12});top+=h+8;
 });
 (d.texts||[]).forEach(n=>{if(n.page===j){
   const h=wrap(n.value,300,15).length*19+5,w=Math.min(310,900-n.x);
   label(n.x+w/2,n.y-15+h/2,w,h,n.value,{type:'text'},{left:true,size:15});
 }});
 return root('PageContents','<Shapes>'+shapes+'</Shapes>'+(connections?'<Connects>'+connections+'</Connects>':''));
}
async function write(d){
 const files=[],te=new TextEncoder(),add=(name,value)=>files.push({name,data:te.encode(value)});
 const H=1290;
 let pages='',types='<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>';
 const part=(path,k)=>{types+='<Override PartName="/visio/'+path+'.xml" ContentType="application/vnd.ms-visio.'+k+'+xml"/>'};
 part('document','drawing.main');part('pages/pages','pages');
 add('_rels/.rels',links([['document','visio/document.xml']]));
 add('visio/document.xml',root('VisioDocument','<DocumentSettings DefaultLineStyle="0" DefaultFillStyle="0" DefaultTextStyle="0"/><FaceNames><FaceName NameU="Arial"/></FaceNames><StyleSheets><StyleSheet ID="0" NameU="No Style"/></StyleSheets>'));
 add('visio/_rels/document.xml.rels',links([['pages','pages/pages.xml']]));
 const targets=[];
 d.free.forEach((p,j)=>{
   const k=j+1,path='page'+k;
   part('pages/'+path,'page');targets.push(['page',path+'.xml']);
   pages+='<Page ID="'+j+'" Name="Folha '+k+'" NameU="Page-'+k+'"><PageSheet LineStyle="0" FillStyle="0" TextStyle="0">'+cells({PageWidth:900*unit,PageHeight:H*unit,PageScale:1,DrawingScale:1,DrawingSizeType:0,DrawingScaleType:0})+'</PageSheet><Rel r:id="rId'+k+'"/></Page>';
   add('visio/pages/'+path+'.xml',pageXML(d,p,j,H));
 });
 add('visio/pages/pages.xml',root('Pages',pages));add('visio/pages/_rels/pages.xml.rels',links(targets));
 add('[Content_Types].xml',xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+types+'</Types>');
 return FlowExcel.Zip.write(files);
}
const all=(e,k)=>Array.from(e.getElementsByTagNameNS('*',k));
const children=(e,k)=>Array.from(e?.children||[]).filter(v=>(v.localName||v.name)===k);
const attr=(e,n)=>e?.getAttribute(n)||'';
const cell=(e,n)=>attr(children(e,'Cell').find(c=>attr(c,'N')===n),'V');
const value=(e,k,f=0)=>{const v=cell(e,k);return v!==''&&Number.isFinite(+v)?+v:f};
const label=e=>(children(e,'Text')[0]?.textContent||'').replace(/\r/g,'').trimEnd();
const normalize=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function info(s){
 const u=children(s,'Section').find(r=>attr(r,'N')==='User');
 const raw=cell(children(u,'Row').find(r=>attr(r,'N')==='UniMap'),'Value');
 if(!raw)return {};
 try{return JSON.parse(decodeURIComponent(raw))||{}}catch{return {}}
}
function classify(name){
 const k=normalize(name);
 return [['Decisão',/decision|decisao|diamond|losango|gateway/],['Início / Fim',/terminator|terminador|inicio|start|end event|ellipse|oval/],['Subprocesso',/subprocess|predefined/],['Documento',/document/],['Conector',/on.page reference|circle|circulo|off.page reference/],['Banco de dados',/database|cylinder|banco de dados/],['Entrada / Saída',/input.output|parallelogram|entrada.saida|^data\b/],['Nota',/annotation|note|anotacao/],['Display',/display/],['Mesclar',/merge/],['Input Manual',/manual input/]].find(([,r])=>r.test(k))?.[0]||'Atividade';
}
async function read(bytes,title='Fluxograma'){
 const {map,readXML}=FlowExcel.xmlArchive(bytes);
 if(!map.has('visio/pages/pages.xml'))throw Error('Selecione um desenho Visio no formato .vsdx.');
 const pages=all(await readXML('visio/pages/pages.xml'),'Page').filter(p=>!['1','true'].includes(attr(p,'Background')));
 const links=all(await readXML('visio/pages/_rels/pages.xml.rels'),'Relationship');
 const masters=new Map();
 if(map.has('visio/masters/masters.xml'))for(const m of all(await readXML('visio/masters/masters.xml'),'Master'))masters.set(attr(m,'ID'),attr(m,'NameU')||attr(m,'Name'));
 if(!pages.length||pages.length>100)throw Error('Use um desenho de 1 a 100 páginas.');
 const d={...fresh(),title:title.slice(0,65),free:[],texts:[],blocks:[]};
 let lost=0,other=0,groups=0;
 for(const pg of pages){
   const j=d.free.length,p=emptyPage();d.free.push(p);
   const ref=children(pg,'Rel')[0],rid=ref?.getAttributeNS(rns,'id')||attr(ref,'r:id');
   const target=attr(links.find(e=>attr(e,'Id')===rid),'Target');
   const path=new URL(target,'https://local.invalid/visio/pages/').pathname.slice(1);
   if(!/^visio\/pages\/[^/]+\.xml$/i.test(path))throw Error('Referência de página inválida.');
   const raw=await readXML(path),contents=all(raw,'PageContents')[0]||raw;
   const list=children(children(contents,'Shapes')[0],'Shape').filter(s=>attr(s,'Del')!=='1');
   if(list.length>1800)throw Error('Divida as páginas com mais de 1.800 formas.');
   const sheet=children(pg,'PageSheet')[0],W=value(sheet,'PageWidth',8.5),H=value(sheet,'PageHeight',11);
   const own=list.some(s=>info(s).type==='title');
   const scale=own?1/unit:Math.min(430/Math.max(.01,W),1050/Math.max(.01,H));
   const xOf=v=>own?v*scale:396+(v-W/2)*scale;
   const yOf=v=>own?(H-v)*scale:702+(H/2-v)*scale;
   const ids=new Map(),edges=[],joins=new Map(),tags=new Map(),notes=[];
   for(const c of all(raw,'Connect')){
     const key=attr(c,'FromSheet'),ends=joins.get(key)||{};
     if(/^Begin/i.test(attr(c,'FromCell')))ends.a=attr(c,'ToSheet');
     if(/^End/i.test(attr(c,'FromCell')))ends.b=attr(c,'ToSheet');
     joins.set(key,ends);
   }
   const round=v=>Math.round(v*1000)/1000;
   for(const s of list){
     const id=attr(s,'ID'),m=info(s),shown=label(s),t=typeof m.original==='string'&&shown===m.visible?m.original:shown,name=(masters.get(attr(s,'Master'))||'')+' '+attr(s,'NameU')+' '+attr(s,'Name');
     const x=round(xOf(value(s,'PinX'))),y=round(yOf(value(s,'PinY'))),w=round(value(s,'Width',1)*scale),h=round(value(s,'Height',.5)*scale);
     if(m.type==='title'){
       if(!j){d.title=t.slice(0,65);d.code=m.code||'';d.rev=m.rev||'';if(m.header)d.header=m.header;if(m.sese)d.sese={...m.sese,roles:[]}}
       continue;
     }
     if(m.type==='info')continue;
     if(m.type==='role'){if(!j&&d.sese)d.sese.roles.push({id:m.id,code:m.code||'',name:t.slice(0,100)});continue}
     if(m.type==='tag'){tags.set(String(m.id),t);continue}
     if(m.type==='remark'){notes.push({m,t});continue}
     if(m.type==='block'){if(t.trim())d.blocks.push({value:t.slice(0,520),page:j,after:m.after,obsY:m.y});continue}
     if(m.type==='edge'||joins.has(id)||cell(s,'BeginX')!==''){edges.push({s,id,m,t});continue}
     if(m.type==='text'||/text box|textbox|caixa de texto/i.test(name)||(!m.type&&cell(s,'LinePattern')==='0'&&cell(s,'FillPattern')==='0'&&t)){
       if(t.trim())d.texts.push({page:j,x:round(x-w/2),y:round(y-h/2+15),value:t.slice(0,300)});
       continue;
     }
     if(attr(s,'Type')==='Foreign'){lost++;continue}
     if(attr(s,'Type')==='Group')groups++;
     const kind=m.data?.kind||classify(name.trim());
     if(!m.data&&kind==='Atividade')other++;
     const n={...freeNode(kind,'',x,y),...m.data,x,y,label:t.slice(0,155)};
     if(m.data&&!t)n.label='';
     if(!m.data||!['Conector','Mesclar'].includes(kind))n.w=Math.max(84,Math.min(274,w));
     if(!kinds.includes(n.kind))throw Error('Símbolo inválido.');
     bound(n);ids.set(id,p.nodes.push(n)-1);
   }
   for(const {m,t} of notes){const n=p.nodes[ids.get(String(m.id))];if(n)n.remarks=t.slice(0,520)}
   for(const {s,id,m,t} of edges){
     const ends=joins.get(id)||{};
     const endpoint=(id,prefix)=>{
       if(ids.has(id))return ids.get(id);
       if(!cell(s,prefix+'X')||!cell(s,prefix+'Y'))return;
       const x=xOf(value(s,prefix+'X')),y=yOf(value(s,prefix+'Y'));
       let dist=16,index;
       p.nodes.forEach((n,i)=>{
         const {r,h,lines}=geometry(n),gap=Math.hypot(Math.max(0,Math.abs(x-n.x)-r),Math.max(0,Math.abs(y-n.y)-h/2));
         if(gap<dist){dist=gap;index=i}
       });
       return index;
     };
     const a=endpoint(ends.a,'Begin'),b=endpoint(ends.b,'End');
     if(a==null||b==null||a===b){lost++;continue}
     p.edges.push({...m.edge,a,b,tag:(t||tags.get(id)||m.edge?.tag||'').slice(0,16)});
   }
 }
 if(!d.free.some(p=>p.nodes.length)&&!d.texts.length&&!d.blocks.length&&lost)throw Error('Nenhum elemento compatível.');
 return {doc:parse(JSON.stringify(d)),lost,other,groups};
}
return {write,read};
})();

el('visioMenu').onclick=()=>el('visioDialog').showModal();
el('visioOut').onclick=async()=>{
 const b=el('visioOut');b.disabled=true;
 try{
   const d=structuredClone(doc);d.free??=freePages();
   const bytes=await FlowVisio.write(d);
   const checked=await FlowVisio.read(bytes);
   if(checked.lost||checked.doc.free.length!==d.free.length||d.free.some((p,i)=>p.nodes.length!==checked.doc.free[i].nodes.length||p.edges.length!==checked.doc.free[i].edges.length))throw Error('Revise as ligações antes de exportar.');
   localCopy(new Blob([bytes],{type:'application/vnd.ms-visio.drawing'}),saveName().replace(/\.unimap\.json$/,'.vsdx'));
   el('visioDialog').close();
 }catch(err){alert('Não foi possível exportar. '+err.message)}
 finally{b.disabled=false}
};
el('openVisio').onclick=el('visioIn').onclick=()=>el('visioFile').click();
el('visioFile').onchange=async ev=>{
 const f=ev.target.files[0];ev.target.value='';if(!f)return;
 try{
   if(!/\.vsdx$/i.test(f.name)||f.size>15e6)throw Error('Escolha um arquivo .vsdx de até 15 MB.');
   const {doc:next,lost,other,groups}=await FlowVisio.read(await f.arrayBuffer(),f.name.slice(0,-5));
   const total=k=>next.free.reduce((s,p)=>s+p[k].length,0);
   if(!confirm('Importar '+f.name+'?\n'+next.free.length+' página(s), '+total('nodes')+' símbolos, '+total('edges')+' ligações.\n'+other+' formas interpretadas como processo. '+groups+' grupos simplificados. '+lost+' elementos omitidos.\nConfira a disposição e os conectores. Use Desfazer para voltar.'))return;
   snapshot();doc=next;pick=sheet=selected=0;el('visioDialog').close();el('startFlow').close();refresh();canvas.scrollTop=0;
   el('status').textContent='Visio importado · '+f.name;
 }catch(err){alert('Importação cancelada. '+err.message)}
};

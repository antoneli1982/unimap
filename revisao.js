// Revisão local, sem escrita no documento. Cada editor fornece seus próprios nós e ligações.
function openProcessReview({bpmn=false,nodes,links,notes=[],locate},inspect=false){
 const mode=bpmn?'BPMN':'Funcional';
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const starts=nodes.filter(n=>n.start),ends=nodes.filter(n=>n.end);
 const warn=(n,text)=>notes.push({n,text});
 for(const n of nodes){n.out=[];n.ins=[]}
 for(const e of links){
   const a=byId.get(e.a),b=byId.get(e.b);
   if(!a||!b){warn(a||b,'Confira uma seta com origem ou destino ausente.');continue}
   a.out.push({to:b,tag:(e.tag||'').trim()});b.ins.push({to:a});
 }
 function walk(from,key){
   const seen=new Set(from);
   for(const n of seen)for(const e of n[key])seen.add(e.to);
   return seen;
 }
 const reached=walk(starts.concat(nodes.filter(n=>n.boundary)),'out'),finishes=walk(ends,'ins');
 if(!nodes.length)warn(null,'Comece pelo evento de início e acrescente a primeira atividade.');
 else{
   if(!starts.length)warn(null,'Confira onde o processo começa. Nenhum início foi identificado.');
   if(!ends.length)warn(null,'Confira como o processo termina. Nenhum fim foi identificado.');
 }
 for(const [i,n] of nodes.entries()){
   const out=n.out,ins=n.ins;
   if(n.action&&!n.label.trim())warn(n,'Descreva a ação com verbo e objeto, como “Conferir o lote”.');
   if(!n.start&&!ins.length&&!n.boundary)warn(n,'Sem entrada. Ligue a etapa anterior ou confirme se este é outro início.');
   else if(starts.length&&!reached.has(n)&&!n.boundary)warn(n,'Nenhum caminho desde o início chega aqui. Confira o sentido das setas.');
   if(!n.end&&!out.length&&!n.openConnector&&!(n.support&&ins.some(e=>e.to.out.some(t=>!t.to.support))))warn(n,'Sem saída. Indique a próxima etapa ou o fim deste caminho.');
   else if(ends.length&&!finishes.has(n)&&out.length)warn(n,'Este caminho não alcança um fim. Confira se existe uma saída do retorno.');
   if(n.start&&ins.length&&bpmn)warn(n,'O retorno chega ao início. Direcione a seta à tarefa que deve ser repetida.');
   if(n.end&&out.length)warn(n,'Há uma saída depois do fim. Confira o destino.');
   if(n.binary||n.choice){
     if(n.binary||out.length>1){
       if(!n.label.trim())warn(n,'Escreva o critério da decisão. Por exemplo, “A embalagem está íntegra?”');
       const tags=out.map(e=>e.tag.toLowerCase());
       if(n.binary){
         for(const t of ['Sim','Não'])if(!tags.includes(t.toLowerCase()))warn(n,'Falta a saída “'+t+'”. Arraste o + até o destino e selecione a resposta.');
       }else if(tags.includes(''))warn(n,'Nomeie as saídas para que o leitor consiga distinguir os caminhos.');
       if(new Set(tags.filter(Boolean)).size<tags.filter(Boolean).length)warn(n,'Há respostas repetidas. Diferencie os critérios de saída.');
       if(out.length>1&&new Set(out.map(e=>e.to)).size===1)warn(n,'Todas as alternativas levam à mesma etapa. Verifique se há uma ação diferente em algum caminho.');
     }
   }
   if(n.gateway&&ins.length===1&&out.length===1)warn(n,'O gateway tem uma entrada e uma saída. Confira se falta uma alternativa.');
   if(n.parallel&&out.some(e=>/^(sim|não)$/i.test(e.tag)))warn(n,'O gateway paralelo abre todos os caminhos. Para escolher entre Sim e Não, confira o gateway exclusivo.');
   if(n.action&&out.filter(e=>!e.to.support).length>1)warn(n,'Há várias saídas. Indique se são alternativas ou tarefas simultâneas.');
   if(n.rect)for(let j=0;j<i;j++){
     const a=n.rect,b=nodes[j].rect;
     if(b&&a.page===b.page&&Math.min(a.r,b.r)-Math.max(a.l,b.l)>3&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>3)
       warn(n,'Sobreposição com “'+nodes[j].name+'”. Afaste uma das caixas.');
   }
 }
 if(inspect)return {nodes,links,notes,locate,starts,ends};
 const lessons=[
 [
 ['Desenhe o caminho normal','Comece pelo fato que dispara o processo. Escreva a ação, quem a executa e o resultado. No transbordo, siga a lista de prioridades até a atualização do saldo.'],
 ['Dê nomes que orientem a operação','Use “Conferir quantidade” em vez de “Conferência”. Para uma decisão, escreva “Quantidade confere?” e descreva o que fazer em cada saída.'],
 bpmn?['Use as raias','Separe as funções de quem executa. Para uma tarefa realizada por outro setor da mesma empresa, avalie uma raia no mesmo participante.']:['Insira sem refazer as setas','Arraste o símbolo do menu até a seta ficar azul. Ao soltar, o editor abre espaço e liga as duas partes. Para uma etapa independente, solte no espaço livre. Ctrl+Z desfaz a alteração.'],
 bpmn?['Edite sem procurar o comando','Use F2 para nomear, Ctrl+D para duplicar e Ctrl+Z para desfazer. Com Espaço pressionado, arraste a área de desenho.']:['Escreva e conecte','Dê dois cliques para escrever. Arraste o + até uma caixa existente para ligar. Se quiser inserir outra atividade, clique no + e escolha o símbolo.']
 ],
 [
 ['Trate a exceção','Se houver avaria, indique quem segrega, quem decide e onde registrar o parecer. Siga separadamente os casos de liberação e recusa.'],
 ['Feche o retorno','Depois de corrigir uma divergência, volte à conferência. Defina quem age se a divergência persistir. Teste uma reprovação seguida de aprovação.'],
 bpmn?['Escolha o gateway','Exclusivo escolhe uma alternativa. Inclusivo permite uma ou mais. Paralelo abre todos os caminhos. Ao reunir ramos, confira quais realmente podem chegar.']:['Mantenha a referência entre folhas','No fim da folha, use um conector como A. Repita A na entrada da folha seguinte. Reserve outra letra para o próximo par.'],
 bpmn?['Organize a tela','Shift e clique ampliam a seleção. Use as setas para pequenos ajustes e Shift com setas para deslocar dez unidades. Ctrl+1 ajusta a vista.']:['Confira o modelo SESÉ','Use o número da função na caixa e a letra da observação na instrução. Selecione uma atividade e verifique as referências antes de gerar o PDF.']
 ],
 [
 ['Teste os limites','Percorra um lote completo, um parcial, um bloqueado e um sem saldo. Compare o saldo físico, o lançamento e o registro de exceção em cada cenário.'],
 ['Evite esperas sem saída','Para cada espera, defina o responsável, o prazo, o sinal de liberação e o escalonamento. Teste também a ausência de resposta.'],
 bpmn?['Confira a sincronização','Se apenas um ramo pode ser escolhido, uma junção paralela pode esperar para sempre pelo outro. Teste todas as combinações de chegada.']:['Audite as mudanças de função','Em cada passagem entre funções, confirme quem entrega, quem aceita e qual evidência permite seguir. Registre os critérios na observação correspondente.'],
 bpmn?['Revise as fronteiras','Dentro de um participante, siga as sequências. Entre participantes, confira as mensagens enviadas e recebidas. Valide o arquivo exportado no sistema de destino.']:['Controle a revisão','Compare o PDF com a versão aprovada. Confira código, revisão, conectores, referências e legibilidade em A4. Guarde o JSON editável junto com o PDF.']
 ]];
 const dialog=document.createElement('dialog');
 dialog.className='processReview';
 dialog.setAttribute('aria-label','Revisar fluxo');
 dialog.innerHTML=`<style>
 .processReview{margin:auto;padding:0;border:1px solid #cbd5e1;border-radius:14px;background:white;color:#172a40;width:min(690px,96vw);max-height:90dvh;overflow:auto;font:14px/1.45 "Segoe UI",sans-serif;box-shadow:0 12px 48px #172a4033}
 .processReview::backdrop{background:#10233b77}
 .processReview .rvHead{background:#f4f8fc;padding:16px 20px;border-bottom:1px solid #dde6ef;position:sticky;top:0}
 .processReview .rvBar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
 .processReview strong{font-size:18px;flex:1}
 .processReview button{font:600 13px/1.4 "Segoe UI",sans-serif;padding:8px 11px;background:white;color:#1c466e;border:1px solid #cbd7e4;border-radius:7px;text-align:left;cursor:pointer}
 .processReview button:hover{border-color:#1468ad;background:#edf6ff}
 .processReview button[aria-pressed=true]{background:#174c78;color:white}
 .processReview .rvBody{padding:16px 20px}
 .processReview p{margin:6px 0 12px;color:#465a6e;font:14px/1.45 "Segoe UI",sans-serif}
 .processReview h3{font-size:15px;margin:15px 0 5px;color:#172a40}
 .processReview .rvItem{display:block;margin-top:8px;padding:12px;width:100%;white-space:normal;overflow-wrap:anywhere}
 .processReview .rvItem span{display:block;font-weight:400;color:#364e66;margin-top:4px}
 .processReview .rvAlert{border-left:4px solid #cd8525}
 .processReview .rvTabs{margin-top:12px}
 </style><div class="rvHead"><div class="rvBar"><strong>Revisar fluxo · ${mode}</strong><button type="button">Fechar</button></div><div class="rvBar rvTabs"></div></div><div class="rvBody"></div>`;
 const body=dialog.querySelector('.rvBody'),tabs=dialog.querySelector('.rvTabs');
 const make=(parent,tag,label,cls='')=>{const el=document.createElement(tag);el.textContent=label;el.className=cls;parent.append(el);return el};
 const button=(parent,label,fn,cls='')=>{const el=make(parent,'button',label,cls);el.onclick=fn;return el};
 function go(n){dialog.close();locate(n)}
 const trail=[];
 function path(){
   body.replaceChildren();
   const here=trail.at(-1);
   if(!here){
     make(body,'p','Escolha por onde começar. Acompanhe uma rota por vez, inclusive retornos. O percurso não executa regras nem sincroniza ramos paralelos.');
     for(const n of starts.length?starts:nodes)button(body,n.name,()=>{trail.push(n);path()},'rvItem');
     return;
   }
   const controls=make(body,'div','','rvBar');
   button(controls,'Voltar um passo',()=>{trail.pop();path()});
   button(controls,'Reiniciar',()=>{trail.length=0;path()});
   button(controls,'Ver no desenho',()=>go(here));
   make(body,'p',trail.slice(-5).map(n=>n.name).join(' → '));
   make(body,'h3','Passo '+trail.length+' · '+here.name);
   if(here.info)make(body,'p',here.info);
   if(trail.indexOf(here)<trail.length-1)make(body,'p','Você voltou a esta etapa. Confira a condição para sair da repetição.');
   if(here.parallel)make(body,'p','Examine cada caminho paralelo separadamente.');
   if(!here.out.length)make(body,'p',here.end?'Fim do percurso.':here.support?'Informação de apoio. Volte um passo para continuar o processo.':here.openConnector?'Confira em qual folha este conector continua.':'Não há uma próxima etapa ligada.');
   for(const e of here.out)button(body,(e.tag||(e.to.support?'Consultar':'Seguir'))+' → '+e.to.name,()=>{trail.push(e.to);path()},'rvItem');
 }
 function show(i){
   body.replaceChildren();dialog.scrollTop=0;
   [...tabs.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   if(i===1)return path();
   if(i===0){
     make(body,'p',nodes.length+' elementos · '+links.length+' ligações no percurso. A revisão orienta a conferência e não certifica o processo.');
     if(!notes.length)make(body,'h3','Nenhum alerta nas verificações automáticas.');
     for(const {n,text} of notes){
       if(!n){make(body,'p',text);continue}
       const item=button(body,n.name+'  ↗',()=>go(n),'rvItem rvAlert');
       make(item,'span',text);
     }
   }else{
     for(const [title,text] of lessons[i-2]){make(body,'h3',title);make(body,'p',text)}
   }
 }
 ['Alertas ('+notes.length+')','Percorrer fluxo','Júnior','Pleno','Sênior'].forEach((label,i)=>button(tabs,label,()=>show(i)));
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.onclose=()=>dialog.remove();
 document.body.append(dialog);show(0);dialog.showModal();
}

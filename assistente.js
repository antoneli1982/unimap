/* UniMap • pesquisa por similaridade lexical e análise de caminhos, inteiramente locais */
(()=>{
'use strict';
const manual=`
#G|Escolha do editor|Qual desenho resolve sua dúvida?|Antes de abrir o editor, escreva em uma frase qual resultado a próxima pessoa precisa conseguir com o desenho.
Qual editor escolher?|diferença bpmn funcional categoria formato escolher modelo|Para orientar a execução em uma folha A4, escolha Fluxograma Funcional. Para mostrar como áreas e sistemas trocam trabalho, abra BPMN.|Para ensinar a conferir um lote, use o funcional. Para combinar o retorno da Qualidade à Logística, desenhe raias.
Como começar um fluxo?|começar iniciar criar primeiro passo mapear montar|Defina o fato que inicia o trabalho, a entrega final e quem recebe essa entrega. Desenhe primeiro um caso sem exceções. Depois inclua desvios e retornos.|Do recebimento da lista até a confirmação do saldo, registre quem confere, quem movimenta e quem lança.
Como escrever uma etapa?|nome verbo descrição texto ação boas práticas|Use verbo e objeto. Separe ações quando muda o responsável, o sistema ou a evidência. Reserve uma pergunta com resposta verificável para cada decisão.|Troque “Material” por “Contar volumes”. Se outra pessoa registra o total, crie “Registrar quantidade” na etapa seguinte.
Como trocar de editor?|categorias voltar converter migrar compatibilidade|Salve o original antes de usar Categorias. Cada editor possui formato próprio. Para representar o mesmo processo no outro, reconstrua as etapas e confira cada ligação.|Guarde o procedimento em .unimap.json e a colaboração em .bpm. Use o mesmo código de processo nos dois.
#G|Assistente local|Como consultar a Dona Fluxoana|Clique no cérebro ao lado de Baixar apostila. A consulta usa a base instalada e os dados disponíveis no editor. Nenhum comando de ajuda grava alterações no desenho.
Posso usar sem internet?|offline internet instalar instalação privacidade ia inteligência artificial cérebro dados local|Extraia a pasta completa do pacote e abra index.html no navegador. Mantenha os arquivos JS ao lado das páginas. O assistente pesquisa localmente, sem chave, conta ou envio das perguntas a um servidor.|Antes de sair da rede, abra o pacote, faça uma pergunta e salve uma cópia de teste. O site publicado precisa de rede para carregar do zero.
Como faço uma pergunta?|ajuda conversar duvida pergunta exemplo perguntas|Digite uma dúvida por vez. Inclua o nome do comando e o que esperava. Clique em um assunto sugerido para detalhar. Peça “outro exemplo” ou digite “Localizar” e o nome de uma etapa para ver uma rota até ela.|Em vez de “não funciona”, pergunte “Como encaixar um processo na seta?” ou “Por que minha decisão ficou sem saída?”.
Como pedir uma análise?|analisar fluxo diagnostico revisar erros alertas problema atual verificação|Com o modelo aberto, use Analisar fluxo. Leia a identificação da etapa e a orientação. Clique no alerta vinculado para localizar a caixa. Corrija no editor e faça nova análise.|Se uma decisão tem apenas Sim, desenhe o destino do Não e teste se o caminho chega a uma saída válida.
O que a IA pode confirmar?|limites aprovação regra procedimento interno humano confiança|A busca compara a pergunta com assuntos conhecidos. A revisão verifica a estrutura. A ferramenta não conhece as autorizações da empresa, não executa o processo e pode interpretar uma frase de forma errada.|Uma sequência desenhada até “Liberar lote” pode estar conectada corretamente. Confirme com o dono do processo quem tem autoridade para liberar.
#F|Fluxograma funcional|Da primeira caixa à folha A4|Em Nova página, escolha Página em branco, Página SESÉ ou Exemplos. Para acrescentar uma folha ao documento aberto, use Continuar fluxo. Antes de mudar de exemplo, salve o documento que deseja preservar.
Em branco ou automático?|novo em branco automático livre desenho converter modos|Em branco abre uma folha livre para posicionar objetos. Fluxo automático organiza a sequência e cria folhas conforme o conteúdo cresce. Para controlar lados e destinos, passe ao desenho livre.|Para uma lista linear com 20 tarefas, comece no automático. Para um retorno lateral, guarde uma cópia e use o desenho livre.
Onde estão os modelos?|exemplos transbordo sesé conferência rascunho continuar|Em Nova página > Exemplos, use Conferência de material para estudar uma decisão ou Transbordo SESÉ para ver duas folhas. Continuar rascunho retoma a edição disponível no navegador.|Abra Transbordo e siga o conector A. Os textos de demonstração precisam de validação antes de qualquer uso operacional.
Como ordenar as etapas?|subir descer inserir abaixo ordenar quebra página nova folha automático|No automático, escolha a etapa e use Subir, Descer ou Inserir etapa abaixo. Para separar um assunto, marque Iniciar nova página nesta etapa. Revise as ramificações após reordenar.|Comece a parte de inspeção em uma nova página quando a leitura da decisão ficaria separada de suas ações.
Como mover uma caixa?|movimentar mover arrastar lado lateral largura alinhar posição centralizar|No desenho livre, arraste o corpo do símbolo. Ajuste Largura ou use Esquerda, Centro e Direita. Arrastar o sinal + inicia uma ligação. Revise as setas depois de mover a caixa.|Mova “Segregar material” à direita do losango e mantenha o caminho principal na vertical.
#F|Fluxograma funcional|Inserção, encaixe e edição|O local onde começa o gesto determina o resultado. Teste primeiro em uma cópia com duas caixas ligadas.
Como adicionar um símbolo?|mais botão adicionar inserir cima baixo esquerda direita avulso|Clique no + do lado desejado e escolha o símbolo. Para uma caixa independente, use + Avulso ou arraste o símbolo da lateral para um espaço vazio. Exemplo abre uma demonstração sem inserir.|No + inferior de “Contar peças”, escolha Processo e escreva “Registrar total”.
Como encaixar na seta?|encaixar encaixe inserir entre duas caixas soltar seta azul arrastar descer espaço não encaixa|Arraste o símbolo da lateral até o trecho da seta ficar azul. Solte e confira as duas ligações. Em uma sequência vertical, o editor abre espaço abaixo quando há área disponível.|Se não ficar azul, mire no meio da linha, longe das pontas. Se faltar espaço, afaste os blocos ou divida a sequência em outra folha.
Como trocar ou apagar?|trocar substituir excluir apagar remover bloco caixa menos vermelho desfazer ícone alterar símbolo|Selecione a caixa e use a paleta para alterar o tipo. O botão vermelho de menos remove o bloco. Use Desfazer ou Ctrl+Z se necessário. Confira as ligações, sobretudo ao trocar uma decisão.|Depois de trocar Processo por Decisão, transforme o título em pergunta e configure as duas saídas.
Como escrever fora da caixa?|texto auxiliar livre avulso editar escrever digitar duplo clique explicações desligar|Na área de símbolos, arraste Texto auxiliar até o ponto desejado ou clique nele e depois na folha. Escreva e salve. Arraste o texto para reposicionar. Clique nele para editar ou excluir.|Coloque “Retorno para conferência” ao lado da seta. Para instruções vinculadas à etapa, use a coluna Observações.
#F|Fluxograma funcional|Decisões e caminhos de retorno|Faça uma pergunta objetiva. Confira o caminho de cada resposta até uma tarefa identificável e dê uma saída ao ciclo de correção.
Como configurar Sim e Não?|decisão sim não inverter escolher lado saída destino pergunta ramo|No desenho livre, selecione a decisão. Defina o lado e o destino de Sim e de Não no painel. Use Criar para uma nova etapa ou escolha um bloco existente. Clique no texto Sim ou Não da seta para inverter as respostas.|Para “Quantidade confere?”, ligue Sim a “Registrar entrada” e Não a “Recontar”. Depois de inverter, leia as duas frases completas.
Como voltar à caixa de cima?|voltar retorno acima caixa de cima loop ciclo retrabalho voltar etapa anterior|No desenho livre, selecione a etapa de correção e use Voltar para. Outra opção é arrastar o + lateral até a caixa anterior na mesma folha. No BPMN, use Fluxo de sequência até a tarefa que será repetida.|Depois de corrigir a identificação, volte a “Conferir etiqueta”. Preveja o que fazer se o erro persistir.
Como conectar manualmente?|conectar ligar puxar seta manual ligação existente destino lateral remover seta|Arraste o + da caixa de origem até o destino. Também é possível clicar no +, escolher uma caixa existente e clicar em Conectar. Para ajustar as pontas, clique na linha.|Para retornar à conferência, ligue a saída Não à caixa anterior e ajuste o ponto de chegada.
Como preencher ramos automáticos?|automático caminhos ações ramo linha sim não em branco|Na etapa de decisão automática, digite uma ação por linha no caminho desejado. Deixe o caminho vazio se a resposta deve seguir diretamente à próxima etapa. Para rotas livres, use Escolher lados e destinos no desenho livre.|Em “Falta embalagem?”, escreva “Solicitar reposição” no Sim. A outra resposta pode seguir diretamente para a preparação.
#F|Procedimento SESÉ|Cabeçalho e responsabilidades|O cabeçalho identifica o documento. A coluna esquerda relaciona as funções e a direita detalha critérios ou instruções.
Como editar o cabeçalho?|cabeçalho sesé procedimento revisão código título logo logotipo seção folha numeração|Escolha Nova página > Página SESÉ ou ative Modelo SESÉ na lateral do fluxo atual. Clique diretamente nos campos da folha e use Tab para avançar. Confira título, código, revisão, procedimento e seção. Clique na imagem do cabeçalho para trocar a marca do documento.|Se usar a paginação personalizada, preserve {n} e {total} para mostrar a folha atual e o total. Verifique também a segunda página.
Como atribuir responsáveis?|responsável função adicionar responsável pessoa cargo executor quem atribuir|Selecione a atividade. Na coluna Responsável do modelo SESÉ, marque as funções ou use + Responsável e digite o nome. A nova função já fica vinculada. Clique no nome para editar.|Em “Contar volumes”, marque Conferente. Para retirar a função apenas dessa caixa, desmarque a opção.
Como editar referências?|referência número letra romano código caixa esquerda direita observação editar numeração|Escolha o estilo dos responsáveis e das observações. A referência da esquerda identifica a função. A da direita relaciona a caixa à observação. Deixe em branco para a sequência automática ou informe um código manual.|Use (2) para Conferente e (b) para o critério de contagem. Ao usar algarismos romanos, confira se as referências manuais continuam únicas.
Como escrever uma observação?|observações instrução critério detalhes notas evidência coluna|Clique no + verde ao lado de um texto para inserir um bloco abaixo. O + do cabeçalho adiciona ao final. Para vincular uma nota a uma etapa, selecione a caixa e clique em + Observação ao lado dela.|Escreva o critério de conferência na nota da atividade. Reserve um bloco independente para avisos gerais da folha.
#F|Símbolos funcionais|Limites, ação e escolha|Na paleta, clique em Exemplo e alterne entre Transbordo e Recebimento. O símbolo em verde é o foco da situação.
Começo / Fim|início fim começo terminal oval terminar evento|Use a cápsula para marcar o limite do processo. Nomeie o fato que autoriza começar e o resultado que permite encerrar. Para continuar em outra folha, use um conector.|Na expedição, comece com “Pedido liberado” e termine com “Coleta registrada”.
Processo|processo atividade tarefa retângulo ação executar|O retângulo indica uma ação executável. Escreva quem faz na coluna apropriada e deixe o verbo dentro da caixa. Divida ações que podem falhar separadamente.|Na separação, “Ler etiqueta” e “Comparar endereço” são etapas distintas se o leitor puder falhar.
Decisão|decisão losango condição desvio bifurcar pergunta|Use o losango quando uma condição muda o caminho. Escreva uma pergunta com critério observável. Configure as duas respostas e confira se a seta leva à ação certa.|Na expedição, “Endereço confere?” leva a confirmar a coleta ou corrigir o endereço e repetir a conferência.
Input/Output|entrada saída input output dados paralelogramo leitura|Use o paralelogramo para destacar a informação que entra ou sai da etapa. Se o foco for o ato de digitar, escolha Input Manual.|O leitor fornece o código da caixa. O sistema devolve o endereço de separação. Ambos são dados trocados.
#F|Símbolos funcionais|Documentos, tela e armazenamento|Identifique o que a pessoa precisa entender. O mesmo pedido pode aparecer como documento, registro, dado guardado ou informação na tela.
Documento|documento papel formulário lista relatório nota fiscal|Representa um documento usado ou emitido. Nomeie o documento no símbolo e use uma caixa de processo separada para a ação de preencher ou validar.|“Romaneio de carga” é o documento. “Conferir romaneio” é a tarefa.
Display|display tela monitor painel visualização exibição|Indica o que aparece em uma tela. Registre a informação visível. Se o operador precisa tomar uma decisão, use um losango em seguida.|O painel exibe “Doca 03”. Depois, o conferente verifica se o veículo está no local indicado.
Dados diretos|dados diretos acesso direto chave registro arquivo lateral|Destaque o acesso a um registro específico pela sua chave. Identifique o dado recuperado e a tarefa que o consulta.|Ao informar o código do pallet, o sistema recupera a ficha daquele pallet. Para mostrar o conjunto de fichas, use Base de dados.
Dados armazenados|dados armazenados histórico arquivo guardar evidências|Indique que um dado permanece disponível para uso posterior. Use esta forma quando guardar a informação importa mais que a estrutura do sistema.|As fotos da embalagem ficam no histórico do atendimento. A análise posterior consulta essas evidências.
#F|Símbolos funcionais|Continuidade e junção|Uma seta liga duas etapas. Um conector identifica a continuidade do desenho. Uma junção reúne caminhos que já existem.
Conector|conector circular letras ligar folhas outra página continuação folha seguinte|Use Continuar fluxo. Se o último conector estiver disponível, escolha Continuar para repeti-lo no início da página seguinte. Use o + do novo círculo para inserir a próxima etapa.|No transbordo, a folha 2 termina no círculo B. Ao continuar, a folha 3 começa com outro B.
Base de dados|banco base de dados cadastro repositório cilindro|Represente um conjunto estruturado de registros. Informe qual cadastro é consultado ou atualizado e deixe a ação explícita no processo.|“Cadastro de endereços” é a base. “Atualizar posição da caixa” é o processo que altera um dos registros.
Input Manual|entrada manual input manual digitação teclado digitar|Mostra que uma pessoa informa um valor manualmente. Se a entrada vier de leitura automática, use Input/Output. Indique como detectar divergências.|O operador digita o peso indicado na balança. Outra etapa compara o valor com o pedido.
Mesclar|mesclar unir juntar reunir convergir triângulo|Use o triângulo para indicar que caminhos alternativos retomam uma sequência comum. Ele não define uma espera pela conclusão de atividades simultâneas.|Tanto uma caixa retornável quanto uma descartável passam por “Identificar volume”. As alternativas se encontram antes da identificação.
#F|Símbolos funcionais|Detalhe sem poluir a folha|Use a referência certa para que a leitura do fluxo principal continue simples e a instrução possa ser localizada.
Subprocesso|subprocesso detalhar processo predefinido rotina|Use o retângulo com barras laterais para uma rotina que possui seu próprio detalhamento. Indique a referência, a entrada e o resultado que permite continuar.|“Tratar divergência” remete à instrução correspondente. O resultado pode ser “corrigida” ou “pendente”. Mostre a escolha seguinte.
Nota|nota anotação comentário orientação colchete|A nota esclarece uma etapa. Ela não executa uma tarefa. Quando a informação precisa de referência formal no modelo SESÉ, use Observações.|Junto à contagem, escreva “Considerar também os volumes avulsos”. Se for preciso separar esses volumes, desenhe uma tarefa.
Como duplicar ou mover uma página?|duplicar copiar página folha subir descer ordenar reorganizar renumerar|Na faixa acima da folha, Duplicar página insere uma cópia editável logo abaixo. Subir e Descer trocam a folha com a vizinha. A numeração acompanha a ordem. Use Desfazer para voltar. No fluxo automático, confirme a mudança para desenho livre.|Ao copiar a folha 2, a cópia vira a 3. Ajuste as letras dos conectores de continuação se precisar de um novo par. O cabeçalho e o cadastro de responsáveis são comuns ao documento.
Como excluir uma página?|apagar remover excluir folha nova desfazer recuperar|Com duas ou mais páginas em desenho livre ou SESÉ, clique em Excluir página na barra ou acima da folha. Confira o número e confirme. Desfazer recupera o conteúdo. A última folha disponível fica protegida.|Ao remover a página 2 de 3, a terceira passa a ser a segunda. Confira os conectores de continuação nas folhas restantes.
Como adicionar uma página?|paginação tamanho folhas excluir folha falta espaço dividir impressão criar nova página sequência|Clique em Continuar fluxo na barra superior. Escolha Página em branco ou a continuação oferecida. No modo automático, essa ação ativa o desenho livre. Confira o total de folhas.|Se não houver uma saída única, use uma página em branco e conectores com a mesma letra nas duas folhas.
Como evitar sobreposição?|sobreposição colisão blocos sobrepostos espaço linhas cruzadas|Use Revisar fluxo, abra o alerta e desloque uma das caixas. Ajuste a largura e verifique os textos avulsos, as referências e as setas na prévia de impressão.|Para uma seta de retorno, reserve uma faixa lateral. Não cubra a saída Não de outra decisão.
#B|BPMN|Organização do trabalho|Abra BPMN. Use Elementos à esquerda para desenhar, Explorador para localizar itens e Propriedades à direita para configurar a seleção.
Como criar um BPMN?|iniciar criar abrir bpmn primeira modelagem elementos paleta|Use Arquivo para criar ou abrir o modelo. Na paleta, arraste início, tarefa e fim para a área de desenho. Selecione Fluxo de sequência e arraste da origem ao destino. Nomeie cada tarefa com F2.|Desenhe “Pedido recebido”, “Conferir itens” e “Pedido conferido”. Insira a decisão de divergência depois de validar esse caminho.
Pool ou raia?|raias piscina pool área setor departamento adicionar raia subir descer|Em Diagrama, adicione um pool para um participante. Selecione o pool e acrescente raias para as funções internas. Nomeie e ajuste a ordem nas propriedades. A sequência pode passar de uma raia a outra no mesmo processo.|Logística e Qualidade podem ocupar raias da mesma empresa. Um transportador externo pode ser outro pool.
Como atribuir executores?|responsável participante executor atribuir pessoa papel equipe|Em Diagrama, abra Participantes e cadastre os papéis. Selecione a tarefa ou o subprocesso e marque os executores nas propriedades. Confira se a posição na raia condiz com o executor.|Uma tarefa na raia Qualidade pode ter como executor o papel Inspetor. A raia dá contexto e o cadastro detalha a atribuição.
Como organizar vários diagramas?|explorador abas duplicar renomear diagrama novo modelo|Na guia Diagrama, adicione, renomeie ou duplique diagramas. Pelo Explorador, localize o desenho e seus elementos. Salve antes de excluir e confira a aba ativa antes de exportar.|Duplique o fluxo atual e nomeie as abas “Atual” e “Proposta”. Compare os retornos removidos sem perder a referência.
#B|BPMN|Tarefas e eventos|Uma tarefa descreve trabalho. Um evento indica algo que ocorreu ou que o processo aguarda. Configure o tipo no painel de propriedades.
Qual tipo de tarefa usar?|tipos tarefa usuário manual serviço script regra negócio envio recebimento referência|Use Manual para uma ação humana fora de um sistema de tarefas e Usuário para trabalho humano apoiado por ele. Serviço e Script descrevem automações. Regra de negócio representa uma avaliação. Envio e Recebimento explicitam uma mensagem.|Contar caixas fisicamente é manual. Confirmar a contagem em uma fila de trabalho pode ser tarefa de usuário. Consultar saldo por integração pode ser serviço.
Quando repetir uma tarefa?|loop laço repetição múltiplas instâncias sequencial paralela compensação|Em Repetição, use laço para repetir a mesma atividade por condição. Use múltiplas instâncias para um conjunto de itens, em série ou em paralelo. Compensação descreve uma ação que desfaz um efeito anterior.|Inspecionar cada volume de uma lista é diferente de recontar o mesmo volume enquanto persistir uma divergência.
Como configurar eventos?|evento início intermediário fim gatilho resultado capturar lançar mensagem sinal|No início, selecione Gatilho. No intermediário, escolha o fato e se o processo captura ou lança o evento. No fim, indique Resultado. Use mensagem para comunicação dirigida e sinal para divulgação a interessados.|Uma solicitação recebida inicia o processo. Uma confirmação recebida no meio permite prosseguir. Um fim pode comunicar a conclusão.
Como representar uma espera?|aguardar espera prazo temporizador atraso limite escalonamento evento borda|Use um evento intermediário de temporizador para representar uma espera prevista. Se o prazo pertence à execução de uma tarefa, avalie um evento de borda. Defina a ação, o responsável e o destino após o prazo.|Ao aguardar um parecer, descreva separadamente a chegada da resposta e o vencimento do prazo acordado. O editor não dispara avisos reais.
#B|BPMN|Gateways e critérios de saída|Pergunte quantos caminhos precisam ser executados e o que deve acontecer quando eles se encontram. Essa escolha muda a leitura do processo.
Gateway exclusivo|exclusivo xor gateway decisão sim não lado destino losango|Escolhe uma alternativa. Em Saídas da decisão, confira Destino e Lado de Sim e Não. No fluxo de sequência, informe o nome e, quando aplicável, a condição. Reserve o padrão para o caso em que nenhuma condição é atendida.|“Etiqueta legível?” encaminha a leitura ou a reimpressão. Da reimpressão, ligue uma sequência de volta à conferência.
Gateway inclusivo|inclusivo ou or uma ou mais condições|Uma ou mais saídas podem ser ativadas conforme os critérios. Planeje a junção para os caminhos que realmente foram abertos e defina o que ocorre quando nenhum critério se aplica.|Se houver avaria, registrar foto. Se faltar quantidade, abrir divergência. Um mesmo recebimento pode exigir os dois registros.
Gateway paralelo|paralelo simultâneo and sincronizar junção esperar todos|O paralelo abre todos os ramos. Na junção, espera a chegada em todas as entradas previstas. Evite usá-lo para unir duas alternativas exclusivas. Não use Sim e Não como se fossem uma escolha nesse caso.|Conferir documentos e contar volumes são obrigatórios. Só registrar o recebimento quando ambos terminarem.
Gateway baseado em evento|baseado evento aguardar resposta complexo primeiro ocorrer|Para uma corrida entre acontecimentos, modele as esperas que seguem o gateway. Quando o primeiro evento determina a rota, use a variante exclusiva baseada em evento. Reserve o complexo para regras de sincronização documentadas.|O primeiro fato entre “Chegou parecer” e “Prazo venceu” determina o encaminhamento. Teste as duas ordens de chegada.
#B|BPMN|Ligações e documentação|Siga o sentido da seta. Ela deve esclarecer quem entrega o trabalho, quem recebe e qual é o tipo de relação.
Como conectar ou retornar no BPMN?|conectar ligar seta voltar cima retorno anterior sequência fluxo ligação retrabalho|Em Conectores, escolha Fluxo de sequência e arraste da origem à tarefa anterior dentro do mesmo processo. Use Esc para sair da ferramenta. Ajuste a rota se ela cruzar o desenho.|Volte de “Corrigir cadastro” para “Validar cadastro”. Retornar ao evento de início confunde uma correção com um novo processo.
Quando usar mensagem?|fluxo mensagem comunicação pools troca envio receber fornecedor|Use Fluxo de mensagem para a comunicação entre participantes distintos. Em cada participante, mantenha a sequência interna. Confira origem, destinatário e conteúdo.|O fornecedor envia um aviso de embarque ao recebimento. A equipe interna usa sequência para passar o trabalho ao conferente.
Associação ou objeto de dados?|associação anotação grupo artefatos objeto dados repositório imagem|Em Artefatos e dados, use Anotação para explicar, Grupo para destacar uma região, Objeto de dados para um item e Repositório para informação persistente. Associação liga o apoio à atividade. Use Diagrama para importar imagens.|Associe uma nota fiscal à conferência. Uma linha de associação não substitui a sequência até “Registrar entrada”.
Como documentar uma tarefa?|descrição documentação notas propriedades condição expressão padrão|Preencha Nome, Descrição e Notas do elemento. Registre a entrada, o critério e o resultado. Para uma seta, revise Condição, Expressão ou Fluxo padrão. Em Publicar, gere a documentação e confira os dados exportados.|“Validar pedido” recebe o número, compara quantidades e devolve a situação. Descreva a origem do dado que sustenta a decisão.
#B|BPMN|Edição, navegação e atalhos|Selecione o elemento antes de usar os comandos de edição. Para mover a vista sem tirar caixas do lugar, segure Espaço e arraste.
Como selecionar e duplicar?|atalhos teclado copiar colar recortar duplicar excluir seleção múltipla renomear|Use Shift e clique para ampliar a seleção. F2 ou Enter edita o nome. Ctrl+D duplica. Ctrl+C, Ctrl+X e Ctrl+V copiam, recortam e colam. Del exclui. Ctrl+Z desfaz e Ctrl+Y refaz.|Ao duplicar uma tarefa, revise o nome, o executor e as ligações. Ctrl+A seleciona tudo, portanto confira a seleção antes de excluir.
Como alinhar os elementos?|alinhar organizar tamanho posição frente trás grade encaixar aparência cor fonte|Na guia Início, use Organizar, Fonte e Aparência. Em Vista, ajuste a grade e o encaixe. Nas propriedades, confira posição e tamanho. As setas do teclado movem uma unidade e Shift com seta move dez.|Alinhe três tarefas pela mesma linha. Se uma seta ficar atravessada, selecione a conexão e use Refazer rota.
Como recuperar a vista?|sumiu zoom tela painel explorador localizar procurar buscar ajustar ctrl|Ctrl+1 enquadra o desenho. Ctrl+0 restaura 100%. Ctrl com a roda altera o zoom. Ctrl+F busca. Em Vista, reabra os painéis de Elementos e Propriedades.|Se o diagrama parecer vazio, ajuste a vista e confira a aba no Explorador antes de recriar os blocos.
Como usar no celular?|celular tablet toque dispositivos tela pequena menu ferramentas|Use os botões dos painéis para abrir elementos e propriedades. Toque em um item para inserir e reposicione no desenho. Para conectar, escolha o tipo e arraste da origem ao destino. Use Seleção múltipla quando necessário.|Para revisar no celular, enquadre o diagrama e amplie uma decisão por vez. Em Ajuda, consulte os atalhos disponíveis no computador.
#F|Excel e impressão|O que volta para o UniMap|O arquivo Excel oferece duas leituras. Uma mostra as folhas desenhadas. A outra contém as tabelas que reconstroem o fluxo.
Como exportar o Excel?|gerar exportar excel xlsx desenho formas editar caixas setas|No funcional, use Exportar Excel. Nas abas Fluxo, selecione formas, textos do cabeçalho e setas para editar. As setas com curvas podem exigir ajuste manual ao mover uma caixa. Guarde a versão de origem.|Para enviar só as folhas, selecione Fluxo 1 e Fluxo 2 antes de imprimir. Não imprima a pasta inteira com as tabelas.
Como importar uma lista?|importar excel planilha xlsx lista atividades cabeçalho coluna arquivo|Use Importar Excel. Em uma lista simples .xlsx, coloque Atividade na primeira linha e uma etapa por linha abaixo. Inclua Responsável e Observações quando necessário. Comece por uma cópia pequena.|Use “Conferir pedido” e “Separar volumes” como duas linhas. Após importar, confira a ordem antes de acrescentar decisões.
Por que a mudança do Excel sumiu?|reimportar excel desenho perdeu não atualizou ligações dados id erro importação|O importador lê as tabelas. Alterações gráficas não atualizam as células. Edite Cabeçalho, Responsáveis, Atividades e Ligações no modo livre ou Etapas no automático. Mantenha os nomes das colunas e IDs únicos por folha.|Para mudar uma seta, corrija origem, destino, lado e resposta em Ligações. Reimporte e gere outro Excel para reconstruir o desenho.
Como gerar o PDF funcional?|imprimir pdf a4 impressão margem corte cabeçalho rodapé vertical|Use Imprimir / PDF e selecione Salvar como PDF ou a impressora. Confira A4 vertical, páginas, margens e escala. Se aparecerem URL e data do navegador, desative os cabeçalhos e rodapés de impressão.|Na prévia, leia os textos mais longos e confirme o par A entre as folhas. Compare a revisão impressa com o arquivo editável.
#G|Arquivos e entrega|Salvar e recuperar o trabalho|Preserve um original editável antes de gerar documentos para consulta. Separe as versões de teste e as versões validadas.
Como salvar o funcional?|salvar computador máquina local pasta abrir arquivo json unimap rascunho recuperar backup continuar|Clique em Salvar no computador ou use Ctrl+S. Escolha a pasta se o navegador permitir. A seta ao lado baixa uma cópia. Para retomar, clique em Abrir e escolha o arquivo .unimap.json.|Guarde o arquivo editável antes de trocar de máquina. O rascunho do navegador não acompanha você.
Como salvar o BPMN?|salvar abrir bpm arquivo restaurar recuperar modelo salvar como|Use Ctrl+S para salvar .bpm e Ctrl+Shift+S para Salvar como. Abra com Ctrl+O ou solte o .bpm no editor. O formato de trabalho .bpm é diferente da exportação de intercâmbio .bpmn.|Antes de enviar o arquivo, reabra a cópia e confira diagramas, participantes e uma ligação de retorno.
Como publicar o BPMN?|exportar publicar bpmn pdf png svg xpdl html documentação todos diagramas|Em Publicar, escolha PNG para imagem, SVG para vetor, PDF para leitura ou impressão e HTML para documentação. Para intercâmbio, avalie BPMN 2.0 ou XPDL. Verifique se escolheu um diagrama ou todos.|Para integrar com outro sistema, teste o arquivo no destino. Compare nomes, decisões e ramos. Preserve o .bpm para continuar editando.
Como controlar revisões?|versão controle alteração histórico aprovação auditoria evidência|Dê nome, código e revisão aos arquivos. Registre o motivo da alteração, o responsável e o teste feito. Guarde o editável junto da saída que foi conferida. Controle o acesso na pasta da equipe.|Use pastas separadas para revisão em análise e revisão liberada. A indicação de prévia no exemplo SESÉ não equivale a aprovação.
#G|Verificação|Do alerta ao teste de mesa|Nos dois editores, use Revisar fluxo. O funcional examina as folhas do documento. O BPMN considera o diagrama ativo. Repita a análise nas outras abas.
Por que aparece sem entrada?|alerta sem entrada órfão isolado desconectado sentido início|Abra o alerta e verifique se uma seta chega à caixa. Se existe uma seta, siga a sequência até o início e confira o sentido. Em outras folhas, confira o par de conectores.|Duas tarefas conectadas apenas entre si formam um grupo isolado. Ligue a primeira ao caminho de entrada adequado.
Por que aparece sem saída?|alerta sem saída fim impossível ciclo infinito travado repetição caminho|Procure a próxima ação ou um fim legítimo. Em um ciclo, localize a condição que permite sair. Se a tarefa depende de resposta externa, registre o responsável pela espera e o destino da exceção.|“Recontar” retorna à conferência. Com a contagem correta, o fluxo precisa chegar ao registro e ao encerramento.
Como percorrer o fluxo?|simular percorrer testar caminho roteiro validação teste mesa histórico|Em Revisar fluxo, abra Percorrer fluxo, escolha um início e siga uma saída por vez. Repita para cada alternativa. A navegação não executa condições, não integra sistemas e não sincroniza ramos paralelos.|Teste uma aprovação direta, uma reprovação seguida de correção e um caso que exige encaminhamento. Registre o resultado de cada teste.
O que revisar em cada nível?|júnior pleno sênior dicas melhoria qualidade gargalo análise|Nas abas Júnior, Pleno e Sênior, aprofunde a revisão. Primeiro verifique clareza e sequência. Depois procure exceções e retrabalho. Por fim, avalie esperas, sincronização e responsabilidade pela entrega.|Para confirmar um gargalo, meça fila e tempo de espera. Um desenho com muitas caixas, sozinho, não prova onde está o atraso.
`.trim();
function clean(t){return t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
const stop=new Set('a o as os para de da do ao no na uma um uns das dos e ou que qual como eu esse essa isso meus meu minha me por onde quero preciso gostaria saber faz fazer faço pode consigo pra em com não nao esta tem ter posso se uso usar explique sobre favor ajuda'.split(' '));
const terms=s=>[...new Set(clean(s).split(' ').filter(x=>x&&!stop.has(x)).map(x=>x.length>4?x.replace(/oes$/,'ao').replace(/s$/,''):x))];
const grams=s=>new Set(Array.from({length:s.length-2},(_,i)=>s.slice(i,i+3)));
const similarity=(a,b)=>{
 if(a===b)return 1;
 if(Math.min(a.length,b.length)<4)return 0;
 if(a.slice(0,5)===b.slice(0,5))return .78;
 const u=grams(a),v=grams(b);
 const dice=2*[...u].filter(x=>v.has(x)).length/(u.size+v.size);
 return dice>=.45?dice*.86:0;
};
const cards=[],sections=[];
for(const row of manual.split('\n')){
 const [title,keys,answer,example]=row.split('|');
 if(title.startsWith('#'))sections.push({mode:title[1],name:answer,items:[]});
 else{
 const sec=sections.at(-1),card={title,answer,example,sec,words:terms(title+' '+keys),head:terms(title)};
 cards.push(card);sec.items.push(card);
 }
}
const pinsHelp={mode:'F',name:'Conexões e edição na folha',items:[]};
sections.push(pinsHelp);
for(const [title,keys,answer,example] of [
 ['Como adicionar blocos de observação?','novo campo texto independente observações bloco adicionar excluir remover apagar mais arrastar alinhar mover altura','Clique no + verde ao lado do texto para abrir um bloco logo abaixo. O + do cabeçalho adiciona ao final. Digite e pressione Enter. Shift + Enter quebra a linha e Esc cancela. Clique no texto para editar. Arraste o bloco para cima ou para baixo e solte quando a guia ficar verde. O menos vermelho exclui o bloco. Desfazer recupera o texto.','Crie um bloco para o turno e outro para a fonte dos dados. Eles ficam na folha sem mudar as referências das caixas.'],
 ['Como ajustar as pontas da seta?','ponta saída chegada alinhamento alinhar mover reposicionar conector seta ponto arrastar trecho lateral aumentar linha esticar cotovelo','Arraste o meio do trecho vertical para os lados ou o trecho horizontal para cima e para baixo. No desenho livre, clique na linha e arraste o ponto azul para mudar a saída ou o verde para mudar a chegada. Solte na borda desejada. Automático devolve o cálculo das pontas ao editor.','Se duas setas chegam juntas, mova a ponta verde de uma delas um pouco mais para o lado.'],
 ['Como ligar Sim e Não no gateway?','gateway gatway decisão sim não ligar destino','Use o + para criar um símbolo ou arraste o + até um bloco existente. Verifique as respostas do losango. Clique na linha para ajustar as pontas.','Em “Há danos?”, ligue Sim a “Segregar” e Não a “Efetuar transbordo”.'],
 ['Como remover um responsável?','excluir apagar retirar desmarcar desvincular responsável função pessoa menos','Para retirar de uma única atividade, selecione a caixa e desmarque a função na folha. O botão vermelho de menos exclui a função da lista e de todas as atividades vinculadas.','Se o Conferente só deixou de participar da coleta, desmarque a função na coleta e mantenha o cadastro.'],
 ['Como abrir no Microsoft Visio?','visio vsdx exportar importar salvar microsoft','Abra Visio e clique em Exportar Visio para baixar o .vsdx. Para trazer um desenho, escolha Importar Visio. Verifique a prévia da contagem antes de confirmar e confira as setas e posições depois. Guarde o .unimap.json original.','O transbordo gera uma página por folha. Desenhos com grupos, imagens ou formas personalizadas podem perder detalhes.']
]){
 const card={title,keys,answer,example,sec:pinsHelp,words:terms(title+' '+keys),head:terms(title)};
 cards.push(card);pinsHelp.items.push(card);
}
const vocab=[...new Set(cards.flatMap(c=>c.words))];
const weight=new Map(vocab.map(t=>[t,Math.log(1+cards.length/(1+cards.filter(c=>c.words.includes(t)).length))]));
function rank(query,mode){
 const q=terms(query);
 if(!q.length)return [];
 const use=q.includes('bpmn')?'B':q.includes('funcional')?'F':mode;
 return cards.map(c=>{
 let score=0,hits=0;
 for(const w of q){
 const value=Math.max(0,...c.words.map(t=>similarity(w,t)**2*weight.get(t)*(c.head.includes(t)?1.4:1)));
 if(value){hits++;score+=value}
 }
 if(!hits)return null;
 if(c.head.length&&c.head.every(t=>q.includes(t)))score+=2;
 const preferred=(
 q.some(t=>t==='visio'||t==='vsdx')?'Como abrir no Microsoft Visio?':
 use!=='B'&&q.includes('auxiliar')?'Como escrever fora da caixa?':
 use!=='B'&&q.some(t=>['pagina','folha'].includes(t))&&q.some(t=>['criar','adicionar','nova','continuar'].includes(t))?'Como adicionar uma página?':
 use!=='B'&&q.some(t=>t.startsWith('observa'))&&q.some(t=>['mover','arrastar','alinhar','altura'].includes(t))?pinsHelp.items[0].title:
 use!=='B'&&q.some(t=>['seta','conector','linha'].includes(t))&&q.some(t=>['mover','arrastar','alinhar','aumentar','esticar'].includes(t))?pinsHelp.items[1].title:
 use!=='B'&&q.some(t=>['gateway','gatway'].includes(t))?pinsHelp.items[2].title:
 use!=='B'&&q.some(t=>['ponta','pontas','alinhar','reposicionar'].includes(t))?pinsHelp.items[1].title:
 use!=='B'&&q.some(t=>t.startsWith('bloco')||t.startsWith('campo'))&&q.some(t=>t.startsWith('observac'))?pinsHelp.items[0].title:
 use!=='B'&&q.some(t=>t.startsWith('respons'))&&q.some(t=>['apagar','excluir','remover','desmarcar'].includes(t))?pinsHelp.items[3].title:
 use!=='B'&&q.some(t=>t.startsWith('observac'))?'Como escrever uma observação?':
 q.includes('salvar')&&!q.some(t=>['pdf','excel'].includes(t)) ? (use==='B'?'Como salvar o BPMN?':'Como salvar o funcional?'):
 q.some(t=>['ligar','conectar','retorno','voltar'].includes(t))&&!q.some(t=>['folha','pagina','categoria','mensagem'].includes(t)) ? (use==='B'?'Como conectar ou retornar no BPMN?':q.includes('voltar')||q.includes('retorno')?'Como voltar à caixa de cima?':'Como conectar manualmente?'):
 q.includes('decisao')&&use==='B'?'Gateway exclusivo':
 q.some(t=>['excluir','apagar','remover'].includes(t))&&q.some(t=>['bloco','simbolo','caixa'].includes(t))&&use==='F'?'Como trocar ou apagar?':'');
 if(preferred===c.title)score+=14;
 if(clean(query)===clean(c.title))score+=25;
 score*=.55+.45*hits/q.length;
 if(use!=='G'&&c.sec.mode!=='G')score*=c.sec.mode===use?1.32:.58;
 return {c,score};
 }).filter(x=>x&&x.score>1.05).sort((a,b)=>b.score-a.score).map(x=>x.c);
}
const functional=typeof reviewFunctional==='function', mode=functional?'F':new URLSearchParams(location.search).get('editor')==='bpmn'?'B':'G';
const brain=document.querySelector(functional?'header b img':'#uniLogo').src;
const host=document.createElement('div');host.id='uniHelp';host.style.cssText='margin-left:auto;flex:none';
document.querySelector(functional?'body > header':mode==='B'?'#titlebar':'#categories header').append(host);
const root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>
*{box-sizing:border-box;font-family:"Segoe UI",Arial,sans-serif}
button,input{font:inherit}button{cursor:pointer}button:focus-visible,input:focus-visible{outline:3px solid #268cde;outline-offset:1px}
#dock{display:flex;align-items:center;gap:7px;white-space:nowrap}
#pdf{display:flex;align-items:center;gap:8px;text-decoration:none;color:#123958;background:#fff;border:1px solid #acc7dc;box-shadow:0 4px 14px #10203824;border-radius:28px;padding:9px 14px;font:600 13px/1.2 "Segoe UI",sans-serif}#pdf svg{color:#b7283b}#pdf:hover{background:#edf6ff;border-color:#1472cc}#pdf small{display:block;color:#536678;font-size:11px;font-weight:400;margin-top:2px}
#launch{display:flex;align-items:center;gap:7px;background:#0b1529;color:#fff;padding:4px 14px 4px 4px;border:1px solid #568ebf;border-radius:40px;box-shadow:0 5px 17px #0c254939;font-size:13px;font-weight:600}
img{width:46px;height:46px;border-radius:50%;object-fit:cover}#launch:hover{border-color:#44ece7;box-shadow:0 0 0 3px #26c6da55}
dialog{position:fixed;inset:auto 16px 16px auto;margin:0;padding:0;width:min(430px,96vw);height:min(670px,94dvh);max-height:96dvh;max-width:98vw;color:#192f46;border:none;border-radius:19px;box-shadow:0 14px 64px #09172f50;background:#f3f7fb;font:14px/1.45 "Segoe UI",Arial,sans-serif;text-align:left}
dialog[open]{display:flex;flex-direction:column}dialog::backdrop{background:#12274140}
header,form,nav{display:flex;gap:7px;align-items:center;background:white;padding:12px}header{background:#0b1529;color:white;padding:14px 13px}header div{flex:1}header strong{font-size:17px}header small{display:block;color:#83ebda}
button{font-size:13px;color:#17527c;background:white;border:1px solid #c8d9e7;padding:7px 9px;border-radius:9px;font-weight:600}button:hover{background:#e7f3ff}
header button{color:white;background:transparent;border-color:#48647f}header button:hover{background:#23435f}
nav{flex-wrap:wrap;padding:9px;border-bottom:1px solid #dae3ef}nav button{flex:auto}
main{flex:1;overflow:auto;overscroll-behavior:contain;padding:12px;overflow-wrap:anywhere}
article{background:white;border:1px solid #dde6ef;padding:13px;border-radius:4px 15px 15px;margin-bottom:12px}
h3,p{margin:0 0 8px}h3{font-size:16px}p:last-child{margin:0}.case{padding:9px 11px;border-left:3px solid #148974;background:#ecfaf6;color:#164e48}
.user{background:#174e79;border:none;color:white;margin-left:36px;border-radius:14px 4px 14px 14px}
article button{display:block;width:100%;text-align:left;margin-top:6px}summary{font-weight:600;padding:8px 0;cursor:pointer}
form{border-top:1px solid #d7e4ee}input{flex:1;min-width:0;padding:10px;border-radius:9px;border:1px solid #9eb5ca;background:#fff;color:#10253e}
form button,nav button:first-child{background:#12685e;color:white;border-color:#12685e}
#dock #pdf,#dock #launch{height:33px;box-shadow:none;font-size:12px;padding:0 11px;gap:6px;justify-content:center}
#dock #launch{padding-left:3px}#launch img{width:29px;height:29px}#pdf svg{width:18px;height:18px}#pdf small{display:inline;font-size:10px;color:#9d2335;margin-left:5px}
@media(max-width:900px){#dock{gap:4px}#launch span,#pdf span{display:none}#dock #launch,#dock #pdf{padding:0;width:33px}dialog{right:2vw;bottom:2dvh}}
@media print{#dock,dialog,dialog[open]{display:none!important}}
</style>
<div id="dock"><a id="pdf" href="Apostila_UniMap.pdf?v=edicao08" download="Apostila_UniMap.pdf" aria-label="Baixar apostila em PDF" title="Baixar apostila em PDF"><svg width="24" height="24" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M5 2h9l5 5v14H5zM14 2v6h5M12 10v7m-3-3 3 3 3-3"/></svg><span>Baixar apostila<small>PDF</small></span></a><button id="launch" title="Dona Fluxoana · IA offline" aria-label="Abrir Dona Fluxoana"><img alt=""><span>Dona Fluxoana</span></button></div>
<dialog aria-label="Dona Fluxoana"><header><img alt=""><div><strong>Dona Fluxoana</strong><small>● Offline · consulta local</small></div><button id="clear">Limpar</button><button id="close" aria-label="Fechar assistente">✕</button></header>
<nav></nav><main role="log" aria-live="polite"></main><form><input aria-label="Pergunte à Dona Fluxoana" placeholder="Digite sua dúvida…" maxlength="360" required autocomplete="off"><button>Perguntar</button></form></dialog>`;
const get=s=>root.querySelector(s),box=get('dialog'),log=get('main'),input=get('input');
root.querySelectorAll('img').forEach(img=>img.src=brain);
const add=(parent,tag,txt,cls='')=>{const n=document.createElement(tag);n.textContent=txt;n.className=cls;parent.append(n);return n};
const btn=(p,label,go)=>{const b=add(p,'button',label);b.type='button';b.onclick=go;return b};
let last=null;
function block(title='',body=''){
 const n=add(log,'article','');
 if(title)add(n,'h3',title);
 if(body)add(n,'p',body);
 while(log.children.length>36)log.firstChild.remove();
 requestAnimationFrame(()=>log.scrollTop=n.offsetTop-log.offsetTop-10);
 return n;
}
function answer(c,more=[]){
 last=c;
 const n=block(c.title,c.answer);
 add(n,'p',c.example,'case');
 const label={B:'BPMN',F:'Funcional',G:'UniMap'}[c.sec.mode];
 add(n,'small',label+' · '+c.sec.name);
 const k=functional&&kinds.find(k=>symbols[k]===c.title);
 if(k)btn(n,'Ver o símbolo no fluxo',()=>openExample(k));
 for(const other of [...new Set([...more,...c.sec.items])].filter(x=>x!==c).slice(0,2))btn(n,other.title,()=>answer(other));
}
function topics(){
 const n=block('Guia de consulta','Abra um tema para escolher sua dúvida.');
 for(const sec of sections){
 const d=add(n,'details','');add(d,'summary',sec.name);
 for(const c of sec.items)btn(d,c.title,()=>answer(c));
 }
}
function diagnose(focus=false,query=''){
 if(functional&&document.getElementById('startFlow').open)return block('Abra um fluxo primeiro','Feche a ajuda e escolha um exemplo, um arquivo ou o rascunho. Depois clique no cérebro para consultar o desenho.');
 if(mode==='G')return answer(cards[0]);
 const report=functional?reviewFunctional(true):reviewBpmn(true);
 const {nodes,links,notes,locate}=report;
 const goto=n=>{box.close();locate(n)};
 const name=clean(query),match=nodes.find(n=>clean(n.label).length>3&&name.includes(clean(n.label)));
 const selected=match||(!/^analis(ar|e a) etapa .+/.test(name)&&nodes.find(n=>n.selected));
 if(focus){
 if(!selected)return block('Selecione uma etapa','Feche a consulta, selecione uma caixa no editor e use Minha etapa. Para buscar pelo nome, escreva “Analisar etapa” e o texto da caixa.');
 const n=block(selected.name,[selected.kind,selected.info].filter(Boolean).join(' · '));
 add(n,'p','Entradas: '+(selected.ins.map(e=>e.to.label||e.to.name).join(', ')||'nenhuma'));
 for(const e of selected.out)btn(n,(e.tag||'Seguir')+' → '+e.to.name,()=>goto(e.to));
 for(const a of notes.filter(a=>a.n===selected))add(n,'p',a.text,'case');
 const c=cards.find(c=>c.title===selected.kind)||rank(selected.kind,mode)[0];
 if(c)btn(n,'Como usar · '+c.title,()=>answer(c));
 return;
 }
 const count=(v,one,many)=>v+' '+(v===1?one:many);
 const jumps=links.filter(e=>functional&&String(e.a).split('/')[0]!==String(e.b).split('/')[0]).length;
 const n=block('Análise do '+(functional?'fluxo':'diagrama ativo'),[count(nodes.length,'elemento','elementos'),count(links.length-jumps,'seta','setas'),jumps?count(jumps,'continuação entre folhas','continuações entre folhas'):'',count(notes.length,'alerta','alertas')].filter(Boolean).join(' · '));
 add(n,'p',count(report.starts.length,'início','inícios')+' e '+count(report.ends.length,'fim','finais')+'. '+(notes.length?'Confira os pontos abaixo.':'Nenhum alerta automático. Teste também os casos de exceção.'),'case');
 const review=()=>{box.close();if(functional)reviewFunctional();else reviewBpmn()};
 btn(n,'Percorrer fluxo e ver todos os alertas',review);
 for(const a of notes.slice(0,10))if(a.n)btn(n,a.n.name+' • '+a.text,()=>goto(a.n));else add(n,'p',a.text);
 if(notes.length>10)add(n,'p','Exibindo os primeiros 10 alertas.');
 add(n,'p','A análise verifica a estrutura. Valide as regras com quem executa o processo.');
}
function findPath(report,target){
 const queue=[...report.starts],parent=new Map(queue.map(n=>[n,null]));
 for(let i=0;i<queue.length;i++){
   const node=queue[i];
   if(node===target){
     const path=[];
     for(let at=node;at;at=parent.get(at)?.prev)path.push({at,tag:parent.get(at)?.tag});
     return path.reverse();
   }
   for(const edge of node.out)if(!parent.has(edge.to)){
     parent.set(edge.to,{prev:node,tag:edge.tag});
     queue.push(edge.to);
   }
 }
 return [];
}
function routeHelp(q){
 if(mode==='G'||(functional&&document.getElementById('startFlow').open))return block('Abra um desenho','Escolha o editor e abra um modelo para procurar uma etapa.');
 const report=functional?reviewFunctional(true):reviewBpmn(true);
 const what=clean(q).replace(/^(como chegar|caminho|localizar|buscar|procurar|encontrar)\b/,'').replace(/^(\s+(ate|para|a|ao|em|na|no|etapa|caixa|tarefa|o|de|do|da))(?=\s)/g,'').trim();
 const words=terms(what);
 const matches=report.nodes.filter(n=>what&&(clean(n.label)===what||(words.length&&words.every(w=>terms(n.label).includes(w)))));
 const go=n=>{box.close();report.locate(n)};
 function walk(target){
   const path=findPath(report,target);
   const n=block(target.name,path.length?'Uma rota curta a partir do início. A busca segue as setas e não avalia condições ou sincronizações.':'Não encontrei um caminho a partir de um início identificado. Confira as entradas e os conectores.');
   if(!path.length)btn(n,'Localizar no desenho',()=>go(target));
   path.forEach(({at,tag},i)=>btn(n,(i+1)+'. '+(tag?tag+' → ':'')+at.name,()=>go(at)));
 }
 if(matches.length===1)return walk(matches[0]);
 const n=block('Procurar no desenho',matches.length?'Escolha a etapa para ver o caminho até ela.':'Digite uma parte do nome, como “Localizar conferir”.');
 for(const m of matches.slice(0,15))btn(n,m.name,()=>walk(m));
 if(matches.length>15)add(n,'p','Há mais resultados. Inclua outra palavra da etapa.');
}

function ask(t){
 if(!t.trim())return;
 add(log,'article',t,'user');
 const q=clean(t);
 if(/apostila|baixar manual/.test(q)){
 const n=block('Apostila UniMap','O guia ilustrado reúne os dois editores e os exercícios de aplicação.');
 btn(n,'Baixar apostila em PDF',()=>get('#pdf').click());return;
 }
 if(/^(oi|ola|bom dia|boa tarde|ajuda|menu|guia|temas)$/.test(q))return topics();
 if(/^(como chegar|caminho (ate|para)|localizar|buscar|procurar|encontrar)\b/.test(q))return routeHelp(t);
 if(/^(minha etapa|etapa selecionada|analisar etapa|analise a etapa|esta caixa|caixa selecionada)/.test(q))return diagnose(true,t);
 if(/^(analise|analisar|revisar|verifique|revise|diagnostico|diagnosticar|checar|verificar|erros|alertas)\b/.test(q)&&!q.includes('como'))return diagnose();
 if(last&&/^(mais|outro|exemplo|outro exemplo|mais exemplos|me de um exemplo|mais um exemplo)$/.test(q)){
 const n=block('Outras situações · '+last.sec.name);
 for(const c of last.sec.items.filter(c=>c!==last))add(n,'p',c.title+' • '+c.example,'case');return;
 }
 const results=rank(t,mode);
 if(!results.length){
 last=null;
 const n=block('Preciso de mais contexto','Não encontrei uma orientação segura. Tente o nome do comando, do símbolo ou a mensagem de erro.');
 btn(n,'Consultar todos os temas',topics);return;
 }
 answer(results[0],results.slice(1,3));
}
function reset(){
 last=null;log.replaceChildren();input.value='';
 const n=block('Como posso ajudar?','Consulte a base local ou confira o desenho aberto. As perguntas ficam nesta janela. O assistente não altera as etapas.');
 if(mode!=='G')add(n,'p','Para seguir uma rota, escreva “Localizar” e parte do nome de uma etapa.','case');
 for(const i of mode==='B'?[40,48,52,66]:mode==='F'?[72,73,20,22]:[0,1,4,5])btn(n,cards[i].title,()=>answer(cards[i]));
}
const nav=get('nav');
if(mode!=='G'){btn(nav,'Analisar fluxo',()=>diagnose());btn(nav,'Minha etapa',()=>diagnose(true))}
btn(nav,'Temas',topics);
btn(nav,'Apostila PDF',()=>get('#pdf').click());
function open(){if(last===null&&log.children.length===1)log.scrollTop=0;if(!box.open)box.showModal();input.focus()}
get('#launch').onclick=open;get('#clear').onclick=reset;get('#close').onclick=()=>box.close();
box.addEventListener('keydown',e=>e.stopPropagation());
get('form').onsubmit=e=>{e.preventDefault();const t=input.value;input.value='';ask(t);input.focus()};
reset();
if(functional){
 const start=document.getElementById('startFlow');
 const help=btn(start,'Consultar Dona Fluxoana',open);help.style.color='#086657';
 btn(start,'Baixar apostila em PDF',()=>get('#pdf').click());
}
})();

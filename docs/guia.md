# Pavlov por dentro

[Instalação e comandos rápidos](../README.pt-BR.md) · [Dados locais](../SECURITY.md) · [Notas da versão](../CHANGELOG.md)

## Momentum

O [Momentum](../plugins/pavlov/hooks/momentum.cjs) estima o que faz sentido propor depois da entrega atual. Primeiro o Codex atende ao pedido. O Pavlov pede um único prompt que ligue dois fatos do trabalho e dê uma ação com resultado útil. A meta é caber em 35 palavras, com limite orientado de 60. O cliente e o modelo determinam o texto final.

| Fase estimada | Próxima decisão no exemplo de um editor |
| --- | --- |
| Exploração | Escolher uma ideia promissora e dar a ela uma primeira forma útil. |
| Definição | Fixar o formato padrão da exportação e o que fica de fora. |
| Implementação | Ligar o exportador ao histórico já disponível. |
| Refinamento | Tirar um passo da exportação sem perder a opção de escolher o destino. |
| Fechamento | Resolver uma pendência da entrega sem reabrir o escopo. |
| Lançamento | Usar o que já existe para explicar o primeiro resultado a quem acabou de instalar. |

O roteamento começa com pesos de 50 para avançar, 20 para refinar, 20 para descobrir e 10 para investigar. O pedido, a fase, a frequência de revisões e o risco ajustam os pesos. Vence a maior pontuação. São prioridades de partida, sem sorteio nem cota de respostas. Um pedido novo pode mudar a fase imediatamente.

- Duas rodadas de revisão seguidas ou duas propostas de investigação sem entrega sinalizam um possível ciclo. Em vez de pedir uma terceira comparação, o bloco deve fechar a questão com uma escolha ou correção. Se tu pediu só análise, o limite é uma recomendação.
- Uma verificação que muda uma decisão, protege dados ou evita dano real continua válida. Autorizações e cuidados com produção permanecem em vigor. Ritmo nunca equivale a consentimento.
- O contexto recente da conversa vale por até 48 horas. O ritmo da pasta usa os últimos dez registros, com sinais como “faz isso” e “quero entender primeiro”. Um saldo de dois sinais na mesma direção já muda o estilo. Um pedido explícito atual prevalece.
- A classificação diferencia “testa a implementação” de “implementa e testa”. Usa indícios linguísticos do pedido, da resposta e da sugestão. Não observa ferramentas nem confirma por conta própria que a entrega foi feita.
- **Pavlov, ritmo** mostra estimativas da pasta. Há até 500 registros no total por até 30 dias, com data, identificadores derivados da pasta e da conversa e categorias de fase, ritmo, trabalho e sugestão. A limpeza ocorre no acesso seguinte. A memória da v0.8 continua no mesmo arquivo.
- `PAVLOV_MOMENTUM=off` pausa a classificação. Com `PAVLOV_MEMORY=off`, o Momentum usa só o pedido atual. `PAVLOV_MODE=manual` limita a sugestão do hook a pedidos que começam por Pavlov. `PAVLOV_MODE=off` silencia os hooks. Para impedir que os comandos sejam iniciados, desativa os dois em `/hooks`.

## Como funciona

1. O [hook](../plugins/pavlov/hooks/hooks.json) recebe um evento de envio. O [roteador](../plugins/pavlov/hooks/submit.cjs) decide entre silêncio, descoberta, combinação, refinamento, simplificação ou uma ação pedida sobre a sugestão anterior.
2. O hook acrescenta instruções fixas ao contexto. As pendências entram como pares de dados JSON não confiáveis, sujeitos a filtros antes da gravação e da leitura. Eventos inválidos ou grandes demais resultam em `{}`.
3. O modelo do turno usa o contexto disponível, inclusive o resultado do trabalho. A [skill](../plugins/pavlov/skills/pavlov/SKILL.md) também permite pedir uma sugestão sob demanda. Não é preciso um serviço em segundo plano ou chave de API adicional.

O hook lê o pedido na memória do processo, não acessa a rede e registra os sinais e resumos descritos neste guia. O Codex continua processando o chat segundo as configurações da pessoa. Há custo de contexto, tempo de inicialização e tokens da própria resposta. Não há importação de chats, painel, inspeção de teclas ou monitoramento contínuo das ações na v0.9.

## Contradição inteligente

O Pavlov compara o rumo do trabalho com objetivos que tu declarou. Por exemplo, depois de “Quero permitir o uso sem cadastro”, o pedido “Torna o login obrigatório” produz um aviso já no envio.

> Pavlov · Tu queria permitir o uso sem cadastro. Tornar o login obrigatório impede a primeira experiência como visitante. Dá pra pedir uma conta só ao sincronizar.

O [módulo de objetivos](../plugins/pavlov/hooks/goals.cjs) usa dois mecanismos.

- **Alertas diretos.** O evento UserPromptSubmit pode emitir um aviso do Codex antes da execução. Há sete famílias de regras para uso offline, dados locais, dependências externas, cadastro, telemetria, sugestões automáticas e separação de conteúdo entre projetos. O aviso não bloqueia o pedido. A visibilidade depende do cliente e do fluxo de eventos.
- **Análise do contexto.** O modelo recebe uma orientação para confrontar o pedido e eventuais mudanças de plano com os objetivos declarados no chat e na pasta. Quando há conflito material, deve explicar o custo e propor uma alternativa antes de agir. Se a decisão já estiver clara, deve respeitá-la. A análise depende da interpretação do modelo. Não há uma chamada extra à IA.

A detecção por expressões é aproximada e pode errar o escopo ou deixar passar um conflito. Os alertas diretos usam frases em português. Hipóteses, negações e exemplos comuns têm filtros. Não há monitoramento contínuo das ferramentas. Objetivos anteriores à instalação podem ser considerados se ainda estiverem no contexto da conversa. O plugin não importa sessões antigas nem transforma sugestões aceitas em compromissos.

### Como usar

- Trabalha normalmente. Para declarar um objetivo específico, usa uma frase curta como **Meu objetivo é reduzir o abandono do checkout**. Prefere um objetivo por frase e evita dados sensíveis.
- **Pavlov, objetivos** lista os registros da pasta e os identificadores. **Pavlov, esquece o objetivo login** remove o registro com esse identificador. Para um objetivo personalizado, usa o identificador exibido na lista. Isso não apaga o histórico da conversa.
- **Só desta vez** indica uma exceção temporária. **Mudei de ideia. Torna o login obrigatório.** remove a restrição de cadastro quando a regra reconhece a mudança. Para substituir uma meta personalizada, remove o identificador anterior e declara a nova meta.
- **Sem alertas** pula a avaliação de objetivos naquele pedido. **Sem Pavlov** também desativa as outras sugestões nesse turno. Saídas estritas, subagentes e pedidos manuais de variação não ativam o mecanismo.
- `PAVLOV_GOALS=off` pausa os alertas e o registro de objetivos. `PAVLOV_MEMORY=off` também desativa essa função. O comando de exclusão por pasta remove os registros de objetivos.

Os objetivos reconhecidos pelas regras são guardados por identificador. Metas personalizadas explícitas que passam pelos filtros são guardadas como texto legível normalizado de até 104 caracteres. O limite é de dez objetivos por pasta e 500 no total por até 30 dias. As metas entram no contexto do Codex como dados da própria pasta. Elas ficam fora do catálogo de polinização. Os filtros de dados sensíveis são heurísticos. Usa pastas de trabalho distintas para projetos que precisam de memórias separadas.

## Polinização cruzada

O Pavlov pode aproveitar uma técnica reconhecida em outra pasta da mesma conta local. O recurso é automático. Abre cada projeto em sua própria pasta no Codex. Se tu trabalhar em vários projetos com a mesma pasta raiz, o plugin enxerga todos como um único projeto e eles usam a mesma memória local, inclusive as pendências de ideias.

Por exemplo, uma entrega resolve envios repetidos usando idempotência e relata o teste que passou. Se outra pasta apresentar um problema de duplo clique, o Pavlov pode propor que o segundo clique recupere o resultado da operação anterior por meio de uma chave de idempotência. Ele monta a sugestão usando o contexto do projeto atual.

### O que pode atravessar a fronteira

O [catálogo fechado](../plugins/pavlov/hooks/pollination.cjs) tem 12 padrões. Para cada um, contém nomes reconhecíveis, indícios de problemas compatíveis e uma orientação técnica fixa.

| Técnica | Problema que pode ajudar a resolver |
|---|---|
| Idempotência | Duplo envio ou reprocessamento de eventos |
| Validação sem gravação | Erros numa importação em lote |
| Renderização isolada | Gerar quadros sem alterar a tela |
| Estados imutáveis | Desfazer edições sem perder o original |
| Virtualização | Rolagem de listas grandes |
| Debounce | Consultas a cada tecla |
| Descarte de respostas antigas | Resultados assíncronos fora de ordem |
| Invalidação de cache | Dados desatualizados após uma alteração |
| Processamento incremental | Recalcular tudo ao editar um item |
| Fila persistente | Sincronização após perda de conexão |
| Pontos de retomada | Trabalho interrompido |
| Gravação atômica | Arquivo incompleto depois de uma falha |

1. No fim do turno, o plugin procura na resposta em português ou inglês o relato de uma implementação e de uma verificação bem-sucedida. Reconhece até três técnicas por resposta. O próprio bloco de sugestões fica fora dessa identificação. A detecção é heurística e não verifica diretamente a execução dos testes.
2. O índice local registra o identificador da técnica, a data e uma impressão digital da pasta para separar origens e permitir exclusão. Mantém até 500 registros por 30 dias. Não importa conversas antigas nem abre arquivos dos outros projetos.
3. No destino, só a presença da técnica no conjunto de identificadores habilita um texto fixo do catálogo. Nenhuma descrição gerada na origem entra nessa instrução. O pedido e os requisitos pendentes da própria pasta determinam a relevância. A instrução não inclui código, conteúdo, nomes, caminhos, hashes, datas, contagens, preferências ou pendências de outra pasta.
4. Entra no máximo uma técnica por turno como hipótese para o único bloco Pavlov. Ela não comprova que um bloqueio caiu. Quando o plugin reconhece a técnica na sugestão, evita oferecê-la novamente àquela pasta por sete dias. A lista de intervalos também é limitada a 500 registros.

A separação é lógica, dentro da memória do Pavlov em `~/.pavlov/memory-v1.json`. Quem pode ler esse arquivo local pode ver os registros das diversas pastas. O recurso limita o que o plugin inclui no contexto e não altera as permissões do Codex ou de outros programas.

### Controles

- **Sem polinização** no pedido pula a troca nas duas direções durante o turno.
- **Pavlov, memória** mostra o estado da troca e quantas técnicas o plugin reconheceu naquela pasta.
- `PAVLOV_POLLINATION=off` no ambiente do Codex pausa o recurso. `PAVLOV_MEMORY=off` também impede a polinização.
- **isolate** remove os padrões daquela origem e impede que ela receba ou contribua com novas técnicas. Preserva as demais memórias da pasta. **share** permite novas trocas, sem recuperar o índice anterior. **forget** limpa a memória da pasta e preserva uma eventual opção de isolamento. Os comandos não alteram respostas já geradas.

Na pasta do Pavlov, substitui o caminho abaixo pela pasta de trabalho do Codex e usa o comando desejado.

```sh
node scripts/memory.cjs status "C:/caminho/do/projeto"
node scripts/memory.cjs isolate "C:/caminho/do/projeto"
node scripts/memory.cjs share "C:/caminho/do/projeto"
```

## Surpresa retroativa

Quando uma ideia do projeto está bloqueada por um requisito concreto, o Pavlov pede ao Codex que resuma em uma linha o que falta. Exemplo fictício de uma resposta sobre um editor de cartazes.

> Para criar um timelapse do cartaz, ainda falta exportar cada versão sem mudar a tela.

O plugin reconhece a linha no corpo da resposta em português ou inglês. A pessoa não precisa escrever a frase nem cadastrar lembretes. Nos pedidos automáticos seguintes da mesma pasta, as pendências entram no contexto antes do trabalho. O modelo deve comparar os requisitos com o resultado final e as atualizações factuais do turno. Se a nova entrega permitir a exportação, a sugestão pode aparecer no próprio turno.

**Pavlov**
> Agora que o exportador renderiza cada versão sem trocar a tela, usa as oito versões pra criar um timelapse do cartaz. Coloca “Exportar vídeo do processo” ao lado da opção de PNG.

Quando cabe na fase e no escopo, a retomada tem prioridade sobre a descoberta e não consome a vez dela. O plugin reconhece o retorno no bloco final único pela abertura “Agora que” ou “Now that”, pela mudança citada antes da vírgula e pelo título original na proposta. Verifica algumas quantidades e indícios de planos futuros. Em seguida, retira o resumo da fila e guarda a impressão digital do título por 30 dias para reduzir repetições.

A avaliação semântica é feita pelo próprio modelo. O hook de fim de turno não altera uma resposta pronta. Uma interpretação incorreta pode antecipar uma sugestão e uma frase fora do formato pode impedir o registro ou gerar repetição. Duas conversas simultâneas podem receber a mesma pendência antes de uma delas fechar o registro. Não há monitoramento em segundo plano. Mudanças externas precisam aparecer no contexto do Codex. O modelo também pode reconhecer uma ideia antiga ainda visível no chat atual. Nenhuma sessão antiga é importada.

### Privacidade e controles da retomada

O [módulo de retomada](../plugins/pavlov/hooks/retro.cjs) guarda em texto legível até oito pares de ideia e requisito por pasta, com até 68 e 112 caracteres respectivamente. São no máximo 200 pares e 400 registros de encerramento na conta local, com validade de 30 dias. A limpeza ocorre no próximo acesso. Os pares passam por filtros de formato e de possíveis dados sensíveis. Esses filtros são heurísticos. Os resumos voltam ao modelo como dados de contexto e seguem as configurações de processamento do Codex.

- **Pavlov, memória** informa quantas ideias estão pendentes e quantas voltaram.
- Para cancelar uma pendência, escreve **Esquece a ideia de** seguido do título exato usado na frase, por exemplo “Esquece a ideia de criar um timelapse do cartaz”.
- Define `PAVLOV_RETRO=off` para pausar só a retomada. Essa opção não apaga as pendências. O comando de exclusão por pasta descrito abaixo apaga também os registros de retomada.
- Pedidos de formato exato, pausas, invocações manuais, subagentes e o modo limitado à simulação em texto não ativam esse ciclo.

## Modo descoberta

Por padrão, depois de quatro sugestões automáticas reconhecidas na pasta, o Pavlov reserva a próxima oportunidade adequada pra uma categoria menos aceita. O Momentum adia essa vez durante o fechamento, o lançamento, as revisões repetidas, os pedidos de cautela e os casos de risco ou incerteza reconhecidos. O bloco continua único. Se tu costuma aceitar prévias visuais e deixa passar experimentos, por exemplo, ele pode propor uma prévia que mostre exatamente quando uma mudança começa a prejudicar a leitura. A ideia precisa fazer sentido no trabalho atual. O modelo pode escolher outro caminho se faltar evidência.

- A escolha compara taxas estimadas de aceitação com pelo menos duas reações por categoria. Começa com um acerto em duas observações fictícias por categoria para suavizar amostras pequenas. Aceite vale um ponto, adaptação sem substituição vale 0,6 e mudança de assunto pesa meia observação. O peso das reações cai pela metade a cada dez dias.
- Sem um contraste claro, a preferência vai para uma categoria pouco exibida. A mesma categoria não é alvo de duas descobertas consecutivas. Quando há um benefício com aceites recentes suficientes, ele pode servir de ponto de partida.
- Uma resposta sem bloco final reconhecido não consome a vez. Pedidos explícitos ao Pavlov, restrições a um cenário apenas hipotético, saídas exatas e sugestões desativadas ficam fora da contagem. Conversas simultâneas na mesma pasta compartilham o ciclo. Uma reserva em aberto pode adiar a descoberta em outro chat por até dez minutos.
- **Pavlov, memória** traz a frequência e quantas vezes o modo foi usado. A contagem mede orientações de descoberta seguidas de um bloco reconhecido. Ela não mede surpresa nem comprova que o modelo seguiu a categoria proposta.
- Para pausar só a descoberta, define `PAVLOV_DISCOVERY=off` no ambiente do Codex. A memória de preferências continua ativa.

O Pavlov registra até 2.000 exibições por 30 dias com identificador derivado da pasta, data, categoria estimada e categoria proposta quando houver. A opção `forget` também zera o ciclo da pasta.

## Memória automática

Abre um novo chat na pasta do projeto e trabalha normalmente. Usa **Pavlov, memória** para consultar as estimativas da pasta. Nenhuma avaliação manual é necessária.

O evento Stop identifica o último bloco **Pavlov**. No próximo UserPromptSubmit da mesma conversa, o plugin compara o pedido com esse bloco. Uma pergunta ou resposta ambígua pode encerrar a oportunidade sem pontuar. Um novo chat na mesma pasta herda o perfil, mas não responde a uma sugestão pendente de outro chat.

| Sinal estimado | Exemplo | Efeito |
|---|---|---|
| Aceite | “Faz isso” ou reutilização do prompt | Dá mais peso à categoria |
| Adaptação | “Faz isso, mas só com um exemplo” | Favorece um escopo menor ou o novo benefício reconhecido |
| Possível desinteresse | Nova tarefa sem relação aparente | Uma ocorrência isolada não penaliza. A repetição dá espaço a alternativas |
| Incerto | Pergunta, adiamento, conversa encerrada | Sem voto |

Os sinais são heurísticas de linguagem em português e inglês. Um “faz isso” pode se referir a outra coisa. Não há acesso a cliques, Tab ou confirmação de execução. Os pesos favorecem sinais recentes e caem pela metade a cada dez dias. As categorias são automação, apresentação visual, verificação, integração e personalização. Ideias sem categoria entram na contagem, mas não criam uma preferência de categoria. O perfil só desempata ideias. O pedido atual prevalece.

A pasta de trabalho informada pelo Codex separa os perfis. Se tu abrir vários projetos sob a mesma pasta raiz, eles compartilham um perfil. Abre a pasta de cada projeto separadamente para isolá-los.

### Armazenamento e controle

O [módulo local](../plugins/pavlov/hooks/memory.cjs) usa `~/.pavlov/memory-v1.json`. Mantém até 200 sessões recentes com identificadores derivados, categoria e hashes com sal de até 48 fragmentos de palavras por sugestão pendente. Esses dados expiram em 48 horas ou são substituídos no pedido seguinte. Mantém até 2.000 reações com categoria, data e sinais de adaptação por 30 dias. A limpeza ocorre no próximo acesso. Os limites de volume valem para a conta local inteira.

O perfil de reações não guarda o texto das mensagens. Os objetivos personalizados e resumos de ideias bloqueadas são salvos em texto legível conforme descrito acima. Hashes não são criptografia e palavras previsíveis podem ser inferidas por quem tem acesso ao arquivo. Nenhuma sessão antiga é importada. Em caso de erro no armazenamento, o plugin continua tentando sugerir sem personalização. O contexto inclui orientações fixas, objetivos locais, pares de ideia e requisito quando disponíveis e, na consulta de memória, contagens. Não há outra chamada ao modelo.

- `Sem Pavlov` no pedido evita usar ou pontuar a sugestão daquele turno e descarta a pendência anterior.
- `PAVLOV_MEMORY=off` no ambiente do Codex impede a leitura e a gravação dessa memória. Para impedir toda execução, desativa os dois hooks. Desinstalar não apaga o arquivo.
- Para inspecionar ou apagar o perfil de uma pasta, executa estes comandos a partir da pasta do Pavlov, substituindo o caminho. A exclusão inclui as pendências e não pode ser desfeita.

```sh
node scripts/memory.cjs status "C:/caminho/do/projeto"
node scripts/memory.cjs forget "C:/caminho/do/projeto"
```

## Testes e registros históricos

A [proposta inicial](history/PLANO.md), os [resultados da v0.1](history/VALIDACAO.md) e a [autoavaliação da v0.2](history/VALIDACAO-02.md) registram protótipos com regras diferentes. Os [16 cenários](../eval/casos.json) continuam disponíveis. As amostras antigas servem de referência histórica e não medem a qualidade da v0.9.

```sh
npm test
npm run evaluate
```

São locais. O primeiro testa o pacote, o contrato do hook e a separação de entradas. Os testes P09 e P10 usam mensagens simuladas para conferir a memória e o reconhecimento de uma retomada. O teste P15 compara o contexto de destino após alterar informações privadas na origem, preservando a técnica. O segundo percorre os 16 casos do plano e mostra a rota ou a etapa futura. Não mede qualidade semântica.

```sh
npm run test:live
npm run test:live -- P03 P13 P14
```

Os testes ao vivo consomem uso normal da conta conectada e exigem o hook revisado. O padrão é P01, P02 e P04. Cada cenário vai para um turno efêmero em pasta temporária, com sandbox de leitura. O modelo recebe os fatos do cenário, sem o gabarito. O teste confere a conclusão do hook, a presença ou ausência do bloco, o tamanho do prompt e a saída exata quando exigida. Revise também se a ideia é útil, possível e nova. Não há medição da aceitação do Tab.

Referências oficiais de [plugins](https://developers.openai.com/plugins/build/plugins), [hooks](https://learn.chatgpt.com/docs/hooks) e [previsões nativas](https://learn.chatgpt.com/docs/features/composer-predictions).

### Autoavaliação e personalização

Os comandos abaixo são optativos e usam a conta do Codex. O plugin não executa esses testes em conversas normais. O cliente de teste desativa a memória do Pavlov no processo do app-server para manter as simulações fora do perfil.

```sh
npm run test:self
npm run test:profiles
npm run test:quality
npm run test:quality -- eval/v02/perfis.json --neutral
```

- `test:self` faz três pedidos sobre o próprio código e um pedido de formato exato sem chamar a skill pelo nome. A saída inclui a pergunta, a resposta e a sugestão, se aparecer. Um silêncio é um dado do experimento.
- `test:profiles` muda a preferência antes da geração em sessões separadas e inclui um cenário com uma capacidade ausente.
- `test:quality` avalia a amostra original em dois turnos separados, com o plugin desativado no julgamento. Com um caminho, recebe um array JSON de respostas de teste que contenha P01 e P02. O parâmetro `--neutral` também requer o caso `neutro` e o usa no lugar da proposta genérica. Os casos de qualidade atuais são específicos do editor de cartazes.
- A avaliação de formato continua em `eval/score.cjs`. Um resultado positivo ali não atesta utilidade. O avaliador de qualidade não roda no hook e não gera custo extra no uso normal.

O projeto inclui apenas exemplos sintéticos. Antes de passar uma amostra própria ao teste ao vivo, confira se ela pode ser enviada ao modelo.

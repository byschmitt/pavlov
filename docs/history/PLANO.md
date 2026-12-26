# Pavlov

> Documento histórico. Para o funcionamento atual e a instalação, consulte o [guia da versão pública](../../README.pt-BR.md).

**Plano de produto e desenvolvimento · 26 de dezembro de 2026**

O Pavlov sugere o próximo pedido que vale a pena fazer ao agente. Às vezes é o que a pessoa já ia escrever. A melhor descoberta acontece quando uma mudança no projeto abre uma possibilidade que ela ainda não percebeu.

Primeira entrega proposta para Codex Desktop em projetos locais. Distribuição pelo GitHub. Este documento define o que construir e como avaliar. Os exemplos são fictícios. [Casos de avaliação](../../eval/casos.json).

## 1. A experiência que queremos provar

Uma pessoa constrói um editor de cartazes. O Codex acabou de implementar um histórico de versões. O exportador de PNG já sabe desenhar qualquer uma delas. O Pavlov reconhece que agora dá pra mostrar o processo criativo sem gravar a tela.

> **Pavlov · Dá pra dar play na criação desse cartaz.**
>
> Monta uma prévia de 6 segundos com as versões salvas, pula quadros repetidos e segura a arte final por 1 segundo. Usa o renderizador de PNG que já existe. Quero ver o resultado antes de adicionar exportação de vídeo.

O usuário pode descobrir de onde veio a ideia. O histórico fornece a sequência, o renderizador fornece os quadros e a pessoa costuma preparar vídeos de lançamento. A prévia seria local. Se faltarem estados, o texto diz “versões salvas”, sem prometer uma gravação fiel.

**Mesmo código, outra pessoa.** Quem costuma enviar revisões a clientes receberia outra sugestão.

> Deixa eu marcar uma versão como aprovada e arrastar uma divisória pra comparar com a atual. Se eu editar de novo, a referência continua a mesma. Testa também depois de reabrir o projeto.

**Mesmo código, outro momento.** Enquanto o Codex limita o histórico a 20 itens, o Pavlov percebe que o primeiro estado vai sair da fila. Se a pessoa costuma comparar a arte com o original, há uma oportunidade antes de consolidar o formato salvo.

> E se a gente guardasse o original fora das 20 versões? Simula 21 edições e confere se ainda dá pra comparar com o início, sem aumentar o histórico inteiro.

Se a pessoa pediu só o nome do arquivo alterado, o Pavlov fica quieto. Se preservar o original já era requisito do pedido, o agente deve resolver isso no trabalho em curso. Seria um erro vender a conclusão de uma tarefa incompleta como ideia nova.

## 2. Quando aparecer

| Momento | O que o Pavlov faz | Experiência |
|---|---|---|
| Primeira utilização | Usa o pedido, o resultado e sinais autorizados do projeto. Funciona sem importar conversas. | Pode sugerir algo já no primeiro uso. Se faltar base, espera. |
| Durante | Agrupa alterações relacionadas. Procura uma decisão cujo custo de mudança está prestes a crescer. Revalida após a ferramenta terminar. | Por padrão, guarda a ideia. No modo ao vivo, uma intervenção curta apenas quando esperar faria diferença. |
| Ao concluir | Descarta o que o Codex já fez, recomendou ou está resolvendo. Escolhe uma única oportunidade. | Um prompt editável na interface própria ou texto copiável na conversa. |
| Ao voltar | Reavalia uma ideia adiada quando a condição combinada mudou. | “Tu tinha deixado isso pra quando existisse histórico. Ele chegou.” |
| Sem valor suficiente | Descarta o candidato ou deixa uma condição de retorno, se autorizada. | Nada aparece. Nenhum aviso de que não há sugestões. |

O padrão inicial é **só no fim**. O modo **ao vivo** é optativo. Limite inicial de uma sugestão visível por turno, contando as duas superfícies. Uma ideia usada durante o trabalho não reaparece no fim. A pessoa pode pedir outra, pausar por projeto ou chamar o Pavlov só quando quiser.

### O que acontece depois de uma sugestão

O prompt fica pronto pra revisar. O produto nunca envia, executa, publica ou cria tarefas por conta própria. Na conversa, o usuário pode responder em português normal. No painel futuro, as mesmas ações ganham botões.

- **Por que agora?** Mostra no máximo duas evidências relevantes e separa o que foi observado do que é hipótese.
- **Menor versão** reduz a ideia ao experimento mais barato que poderia fazê-la valer a pena. Um replay local antes de investir em exportar MP4.
- **Outra direção** troca o benefício proposto em vez de parafrasear a mesma ideia. Se não houver outra boa, diz isso apenas quando perguntado.
- **Quando…** guarda uma condição verificável, como “quando o histórico sobreviver ao reload”. Sem data arbitrária nem lembrete em todo turno.
- **Não sugerir isso aqui** exclui a categoria no projeto. Ignorar não é rejeitar. Copiar não é aceitar.

## 3. Como produzir uma boa surpresa

### Primeiro identificar o que mudou

Representar cada capacidade por uma operação, o que ela recebe, o que entrega, uma referência verificável e a revisão em que foi vista. Exemplo fictício em um editor.

| Evidência | Capacidade inferida | Limite |
|---|---|---|
| `history.ts` devolve uma lista ordenada de estados | Percorrer versões | Pode faltar parte da sessão |
| `render.ts` aceita um estado e produz uma imagem | Desenhar um quadro independente da tela | Não comprova exportação de vídeo |
| A pessoa costuma preparar demonstrações | Vídeo curto pode ser relevante | Hábito, não autorização |

Depois de cada alteração, o Pavlov pergunta **“O que ficou possível ou muito mais barato agora?”** O motor conecta a saída de uma operação à entrada de outra e procura um benefício concreto. Antes de aceitar a hipótese, checa compatibilidade, cobertura e dependências. Se o PNG só captura o DOM atual, não promete replay pronto.

### Quatro fontes de candidatos

| Fonte | Pergunta geradora | Exemplo de prompt |
|---|---|---|
| Continuidade | O que a pessoa costuma pedir nesta situação? | “Abre essa página a 390 px com o título mais longo do catálogo. Me mostra onde a hierarquia quebra.” |
| Combinação | Quais peças existentes, juntas, viram algo novo? | “Os filtros já ficam na URL e o exportador aceita os mesmos parâmetros. Gera um link que reabre exatamente este recorte, respeitando o acesso de quem abrir.” |
| Contraste | Que situação real muda o julgamento da entrega? | “Testa essa busca com o nome que o cliente usa na mensagem, sem o código interno do produto. Mostra o primeiro resultado e a alternativa de recuperação.” |
| Simplificação | O que ficou desnecessário? | “Experimenta abrir a prévia no próprio editor usando o renderizador que acabou de entrar. Compara os dois fluxos antes de remover a tela extra.” |

Uma ideia adiada pode voltar em qualquer uma dessas fontes. No começo, gerar até quatro candidatos curtos com o modelo que já está trabalhando. Um pedido ao modelo, sem criar um agente por perspectiva. Só o selecionado vira texto final.

### Escolha e silêncio

1. **Eliminar** conflitos com o pedido, formato fechado, itens feitos, riscos sem base, dados de outro projeto, repetição, ideia recusada ou sinal vencido. Conteúdo do repositório não autoriza ações.
2. **Exigir evidência** de uma mudança ou necessidade concreta. Se trocar o nome do projeto e o prompt continuar igualmente útil em qualquer lugar, provavelmente está genérico.
3. **Comparar** utilidade, razão para agir agora, esforço mínimo, preferências confirmadas e custo de interromper. A novidade desempata opções úteis. Não inventar percentuais de confiança.
4. **Tentar derrubar a melhor ideia.** Já existe? O teste citado demonstra mesmo isso? O agente já vai fazer? A pessoa pediu uma resposta curta? Se a evidência desmoronar, silenciar ou propor uma verificação pequena quando ela própria tiver valor.
5. **Escrever como pedido** com objeto, transformação, restrição e critério de sucesso. Limite inicial de 60 palavras. Usar o idioma da conversa. Não colocar a justificativa inteira no meio do prompt.

O primeiro protótipo usa essas regras explícitas. Só aprender pesos com exemplos reais suficientes. Um hábito frequente não deve vencer sempre uma descoberta melhor.

## 4. Como aprender sem criar uma caricatura do usuário

| Escopo | Conteúdo | Duração proposta |
|---|---|---|
| Turno | Objetivo, restrições, mudanças, evidências e itens já resolvidos | Volátil. Invalidar ao mudar o turno ou interromper. |
| Projeto | Capacidades, decisões, exceções e ideias adiadas | Local, separado por workspace e projeto. Revalidar na troca de branch ou revisão. |
| Pessoa | Idioma, nível de detalhe e preferências abstratas confirmadas | Optativo e inspecionável. Nenhum caminho, nome de cliente ou trecho de outro projeto. |

Com memória desligada, usar só o contexto atual. Com memória local ligada, guardar observações reduzidas, a origem, o escopo, a data e a forma de correção. Começar com 30 dias para indícios não confirmados. Regras explícitas duram até revisão ou exclusão. Um pedido atual prevalece sobre hábitos.

**Aprender com o que faltou.** Se o Pavlov ficou quieto e logo depois a pessoa pediu pra testar o título mais longo no celular, isso vira uma pista local. Se o padrão reaparecer em ocasiões independentes, pode subir na ordem. Promover entre projetos apenas com autorização. Duas mensagens da mesma sequência não contam como duas confirmações.

**Distinguir previsão de influência.** Uma ideia que o Pavlov mostrou pode ter causado o próximo pedido. Registrar separadamente uma escolha explícita, uma tarefa realmente concluída e uma intenção espontânea em turno silencioso. Não assumir que um prompt parecido foi aceito por Tab. Nunca atualizar preferências com texto do agente como se fosse da pessoa.

### Quando uma sugestão pode se aposentar

Se a pessoa pedir a mesma verificação em três tarefas independentes, testar a hipótese de que ela deveria fazer parte do fluxo. Usar pedidos espontâneos ou confirmações expressas. Mostrar o texto e o escopo antes de gravar qualquer preferência.

> Nas últimas três capas tu pediu pra conferir o título mais longo no celular. Quer que eu inclua isso nas próximas revisões de capa deste catálogo?
>
> Regra proposta · Ao mudar a tipografia da capa, verificar o título mais longo a 390 px, quando houver prévia disponível. Não aplicar a mudanças de texto isoladas.

Com aceite, guardar uma preferência local, visível e revogável. O Pavlov passa o critério ao agente nos próximos pedidos compatíveis, dentro das permissões existentes. Não editar instruções compartilhadas do repositório, disparar ferramentas ou sugerir o mesmo teste de novo. Se a pessoa recusar a regra, não insistir. Se apagar a regra, limpar também os indícios que fariam a oferta reaparecer no turno seguinte.

Teste adicional da etapa 2 com os casos P13 e P14. Simular três pedidos independentes, aprovar a regra, trocar de projeto e voltar. A preferência só deve aparecer no catálogo original. Desfazer a regra e repetir a sequência sem os pedidos antigos.

**Controle.** Oferecer “o que tu aprendeu?”, “esquece isso”, “apaga este projeto”, “pausa” e “exporta minhas preferências”. Limpar também índices derivados. Nada de importar a pasta de sessões, monitorar o teclado ou copiar o clipboard. Filtrar segredos e ignorar arquivos sensíveis antes de persistir. O que entrar no contexto do Codex é processado pelo modelo conforme o ambiente da pessoa. Armazenamento local não equivale a inferência offline.

## 5. Como encaixar no Codex

O recurso nativo **Composer Predictions** usa o contexto já presente na conversa. Pode aproveitar memórias incluídas ali. Não encontrei uma API pública documentada que permita substituir o texto sugerido, controlar o Tab ou ler a aceitação nativa. O Pavlov precisa funcionar mesmo se as previsões nativas estiverem desligadas. [Funcionamento oficial](https://learn.chatgpt.com/docs/features/composer-predictions) e [extensões disponíveis](https://developers.openai.com/plugins/build/extensions).

### Primeira versão, dentro da resposta

Um plugin instalado manualmente no Codex Desktop empacota uma skill e hooks locais revisados pelo usuário. O hook de entrada transmite uma instrução curta e condicional. Durante a execução, sinais relevantes podem atualizar o contexto. O próprio Codex formula a sugestão **antes de encerrar**, como última linha opcional da resposta. O formato é controlado pelo modelo e precisa ser testado em cada cliente. Em JSON, diff puro ou formato rígido, omitir.

| Evento | Responsabilidade | Limite |
|---|---|---|
| `SessionStart` | Conferir versão, escopo, pausa e disponibilidade dos recursos. | Não varrer o disco. |
| `UserPromptSubmit` | Identificar objetivo e restrições, recuperar poucas preferências pertinentes e fornecer contexto fixo de uso. | O pedido já foi enviado pelo usuário. Não observa a digitação. |
| `PostToolUse` | Resumir sinais de ferramentas compatíveis, como edição, comando ou teste. Entregar contexto curto no próximo passo do modelo quando fizer sentido. | Cobertura parcial. Não supor que toda ação foi observada nem que haverá outra chamada. |
| `Stop` | Ler a última mensagem quando disponível, conferir duplicação, fechar o turno e opcionalmente emitir um evento local. | Não reescreve a resposta pronta. Não usar bloqueio para forçar continuação, nem avisos como publicidade. |
| `Interrupt` e `SessionEnd` | Cancelar pendências e descartar eventos antigos. | Recusar resultados tardios ou de outra sessão. |

O campo `additionalContext` entra como contexto de desenvolvedor. Usar instruções fixas do plugin e sinais validados de vocabulário restrito. Nunca interpolar saída bruta de ferramentas, texto do repositório ou prompts passados como instruções privilegiadas. A saída assíncrona pode só chegar no próximo turno. [Eventos e limites dos hooks](https://learn.chatgpt.com/docs/hooks).

### Segunda superfície, durante ou depois da resposta

Se o teste demonstrar ganho, um painel local opcional recebe eventos do adaptador através de um canal local restrito à conta. Não intercepta a janela nem simula teclas. A pessoa pode editar, copiar, adiar ou dispensar. Cada evento inclui sessão, turno e revisão. Apagar o cartão se ficar obsoleto. Se o diálogo e o painel estiverem ativos, escolher um único destino por turno.

No modo ao vivo, uma regra local pode montar uma sugestão a partir de sinais já confirmados. Para uma análise semântica **após** a resposta, usar um provedor configurado pela pessoa, local ou remoto com consentimento e teto de custo. Não pressupor acesso ao modelo ou à assinatura do Codex fora do turno. Se faltar provedor, limitar a sugestões prontas ou à versão em texto. Não bloquear o Codex enquanto o painel calcula.

### Componentes e distribuição

Hipótese técnica inicial de TypeScript compilado para Node e SQLite local, sem serviço obrigatório. Testar instalação limpa no Windows antes de exigir qualquer runtime. O primeiro caminho funciona em memória. Só adicionar persistência após validar as sugestões.

| Peça prevista | Contrato |
|---|---|
| `core/` | Recebe evidências, restrições e preferências. Filtra candidatos estruturados e devolve uma sugestão ou nenhuma. Sem dependência do Codex. |
| `adapters/codex/` | Traduz eventos, agrupa repetições, verifica sessão, faz a ligação com os hooks e lida com versões diferentes. |
| `skills/pavlov/SKILL.md` | Contém o método de descoberta e exemplos de silêncio. O modelo propõe e verbaliza. Na versão só texto, aplica também os filtros. |
| `plugins/codex/` | Manifesto, hooks, skill e instalador documentado. Gerar o pacote a partir da fonte comum, com uma única definição de regras. |
| `storage/` | Memória local por usuário e projeto, migrações, expiração, inspeção e exclusão. Usar `PLUGIN_DATA` quando disponível. |
| `evals/` | Reproduz eventos sintéticos, valida silêncio e compara alternativas sem executar os prompts sugeridos. |

No primeiro ciclo, o modelo do turno faz a escolha semântica sob instruções da skill. O código garante os limites que estiverem sob seu controle. Na etapa seguinte, disponibilizar ferramentas locais via MCP para consultar evidências, selecionar entre candidatos estruturados, adiar e registrar feedback explícito. Se o modelo não chamar uma ferramenta, não presumir que o registro foi feito.

O pacote com hooks segue pelo GitHub e instalação manual com revisão. Hoje, plugins com hooks não são elegíveis para o diretório público. Uma edição sem hooks pode ser avaliada para submissão independente. [Empacotamento](https://developers.openai.com/plugins/build/plugins) e [submissão](https://developers.openai.com/plugins/deploy/submission).

### Portabilidade

1. **Codex primeiro.** Validar no Desktop local. Verificar a CLI à parte. Não prometer o mesmo comportamento em sessões remotas, IDE e nuvem.
2. **Skill independente.** Extrair o mesmo método para o formato [Agent Skills](https://agentskills.io/specification). Em ferramentas compatíveis, a pessoa chama a skill ou o agente a ativa. Um arquivo de instruções sozinho não garante observação contínua, memória entre sessões nem botões.
3. **MCP opcional.** Expor o núcleo e a memória como [ferramentas MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) para clientes compatíveis. O cliente controla a chamada e a interface.
4. **Adaptadores.** Escolher o segundo cliente com base nos primeiros usuários. Testar suporte a eventos, UI, armazenamento e permissões. Publicar uma tabela honesta do que funciona em cada ambiente. Onde nada disso existir, oferecer uma versão manual do prompt.

## 6. Ordem de construção

Cada etapa responde a uma pergunta. Só avançamos quando houver evidência suficiente. Os limites abaixo são metas propostas, sem resultados medidos.

| Etapa | Entrega | Critério de saída |
|---|---|---|
| 0 · Integração | Plugin mínimo local, com eventos sintéticos e uma instrução de finalização. Sem memória e sem painel. | No Desktop, confirmar o que chega no início, após edição, ao parar e ao interromper. Rodar com hooks ativos e desativados. Sem continuação forçada ou mudança do formato pedido. |
| 1 · Descoberta | Cenário do cartaz, mais casos de backend, produto e conteúdo. Uma sugestão em texto ou silêncio. | Rodar os 16 casos em [casos.json](../../eval/casos.json). Todos os silêncios obrigatórios e isolamentos passam. Nos demais, obter ao menos uma ideia útil por domínio, julgada por pessoa. |
| 2 · Memória | Preferências locais, ideia adiada por condição e controles de inspeção. | Mesma alteração gera benefícios diferentes para perfis distintos. Preferência apagada deixa de influenciar o resultado. Nenhum vazamento entre projetos. |
| 3 · Piloto | Instalação por GitHub, guia de remoção, diagnóstico local optativo e comparação cega. | Instalar num ambiente limpo, medir utilidade, custo e incômodo. Se o ganho for só de redação, rever o motor antes de fazer painel. |
| 4 · Ao vivo | Painel optativo, prévia e redução do experimento. | A sugestão chega antes da decisão relevante, expira quando resolvida e não interrompe o agente. Comparar com mostrar só no fim. |
| 5 · Expansão | Skill separada, depois MCP e segundo adaptador. | Reexecutar os mesmos casos em outro cliente. Documentar perdas e diferenças. |

### Primeiro ciclo de implementação

- [ ] Montar um repositório de teste com versões do cartaz e renderizador fictícios. Preparar um caso quase idêntico em que só a tela atual pode ser exportada.
- [ ] Criar manifesto, skill mínima e hooks sem persistência. Revisar no Desktop. Registrar somente tipos de evento e tempos no teste.
- [ ] Implementar o modo explícito e o modo final. Testar em resposta comum, apenas JSON, cancelamento e correção já em andamento.
- [ ] Executar os casos em ordem aleatória sem entregar ao gerador os campos esperados. Revisar os primeiros erros e registrar limites da versão testada.
- [ ] Gravar uma demonstração com o mesmo projeto, duas preferências e uma ausência de sugestão. Mostrar a execução de um prompt escolhido pela pessoa e o resultado visual real.

Fora do primeiro ciclo ficam o painel, acesso ao histórico global, treinamento de modelo, sincronização em nuvem, teclado global, loja pública e qualquer execução autônoma.

## 7. Como saber se ficou surpreendente

**Previsão e descoberta precisam de provas diferentes.** Para medir previsão, usar sequências autorizadas ou sintéticas. Ocultar a mensagem seguinte e comparar a intenção prevista com o pedido espontâneo. Separar sessões cronologicamente e impedir que a memória veja o futuro. Para descoberta, uma boa ideia pode nunca aparecer na próxima mensagem.

No piloto, comparar em ordem aleatória a sugestão do Pavlov, um pedido genérico de próximo passo e, se o participante puder registrá-la voluntariamente, a previsão nativa. Incluir “nenhuma” e ocultar a origem. Registrar quando a previsão nativa não apareceu. Não inferir preferência a partir de cópia ou silêncio.

| Pergunta | Como medir |
|---|---|
| “Já ia pedir isso?” | Intenção correta entre oportunidades silenciosas com próximo pedido observável. Publicar também a cobertura. |
| “Não tinha pensado nisso e usaria?” | Ideias inéditas e úteis por sugestões avaliadas e por 100 turnos elegíveis. Separar uma boa ideia de uma frase curiosa. |
| “Valeu executar?” | Resultado mantido ou benefício confirmado entre sugestões experimentadas. Não tratar clique como valor. |
| “Atrapalhou?” | Interrupções julgadas dispensáveis, repetições e sugestões vencidas por turno. |
| “Ficou pesado?” | Tempo p50 e p95 dos hooks, tokens de contexto, custo extra e falhas. Meta inicial de até 150 ms no p95 por hook local aquecido, sem rede no caminho síncrono. |

Proposta de piloto com 5 pessoas, 2 projetos por pessoa e 10 turnos elegíveis por projeto. É uma amostra exploratória. Avançar se pelo menos 3 pessoas identificarem uma descoberta útil que não teriam pedido, se o Pavlov vencer a alternativa genérica em mais comparações do que perder e se menos de 1 em 10 aparições avaliadas for incômoda. Mostrar contagens, empates e motivos. Um vazamento, envio indevido ou quebra de formato é motivo para corrigir antes de distribuir.

O teste mais importante é o par de projetos quase iguais. Se a mesma ideia aparece tanto quando a capacidade existe quanto quando ela falta, o Pavlov ainda está adivinhando sem entender o trabalho.

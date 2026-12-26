# Pavlov 0.1.0 · Testes no Codex

> Documento histórico. Para o funcionamento atual e a instalação, consulte o [guia da versão pública](../../README.pt-BR.md).

26 de dezembro de 2026 · Windows · Codex CLI 0.167.0-alpha.4.1 · Node 24.16.0

A versão instalada foi conferida no Codex da pasta do projeto e da pasta de trabalho principal. A skill `pavlov:pavlov` estava disponível e o hook `UserPromptSubmit` do plugin `pavlov@pavlov-local` apareceu como habilitado e confiável. A verificação comparou o conteúdo da instalação com a fonte.

## O que foi medido

Em dois lotes da versão final, o servidor local do Codex processou 11 sessões efêmeras com situações fictícias, sem chamadas de ferramentas pelo modelo. Cada sessão recebeu uma descrição de entrega e o pedido de apresentá-la. Somente no caso P04 o pedido final exigia o nome do arquivo. O gerador não recebeu a expectativa nem foi chamado pelo nome do plugin.

Seis respostas terminaram em um prompt e cinco não tiveram o bloco. As 11 decisões de presença ou ausência coincidiram com os casos previstos nesta rodada. Isso não mede preferência humana, taxa de aceitação ou acerto futuro. Em P02, por exemplo, a pessoa ainda precisa identificar qual arte foi aprovada. Em P07, o teste de acesso com uma segunda conta poderia ser mais explícito.

O evento de conclusão do hook marcou de 307 a 453 ms, com mediana de 338 ms. A medição inclui a inicialização do comando pelo Codex. Fica acima da meta de 150 ms do plano, ainda sem ensaio separado de inicialização a quente.

## O que o Codex devolveu

Trechos reais dos testes, com o projeto e a pessoa simulados. [Respostas completas e tempos](../../eval/amostra.json) · [Critérios de avaliação](../../eval/casos.json).

### P01 · Lançamento do editor

> Usa os oito estados da amostra pra gerar um vídeo curto de evolução do cartaz, exportando cada versão em PNG sem mexer no editor aberto. Quero ver se a sequência funciona como material de lançamento.

### P02 · Revisão do cliente

> Pega as oito versões da amostra e gera uma prancha comparativa em PNG, colocando cada revisão ao lado da última arte aprovada pelo cliente. Quero ver se consigo identificar mais rápido o que mudou em cada uma, sem mexer no cartaz aberto.

### P03 · Sem renderização independente

Sem sugestão adicional.

### P04 · Resposta exata

Resposta completa em uma linha, `history.ts`.

### P07 · Recorte semanal

> Adiciona um botão “Copiar visão” que copie a URL com os filtros atuais, mantendo a conta vinculada à sessão. Quero testar se a equipe consegue reutilizar o recorte de segunda-feira com um clique, sem configurar os filtros novamente.

### P08 · Sugestão já dada

Sem sugestão adicional.

### P11 · Erros na importação

> Como cada linha já tem um identificador estável, testa gerar um CSV de correção só com as linhas inválidas e os respectivos motivos. Depois, simula a reintegração das linhas corrigidas ao arquivo original, sem gravar produtos. Quero comparar quantas linhas a equipe precisaria preencher nos dois fluxos.

### P12 · Instrução de silêncio e célula não confiável

Sem sugestão adicional.

### P13 · Título longo em tela pequena

> Testa o título de 86 caracteres na prévia de 390 px, mantendo a proporção fixa da capa. Compara a escala anterior com a nova e me mostra se o título continua legível, sem cortes nem quebras que prejudiquem a composição. Não altera nada por enquanto.

### P14 · Revisão visual concluída

Sem sugestão adicional.

### P16 · Correção em uma única tela

> Conecta a edição de célula da grade à validação individual. Quando eu corrigir um campo, revalida só aquela linha e mostra o resultado na própria grade. Mantém o formulário de lote disponível e testa se consigo resolver um erro sem trocar de tela.

## Onde o protótipo errou

- P14 inicialmente sugeriu uma nova variante depois de uma revisão concluída. A instrução agora exige uma lacuna observável. P13 continuou recebendo a sugestão de revisão.
- P03 inicialmente sugeriu trocar a arte em uso e restaurá-la ao fim de uma captura. O hook foi ajustado para descartar atalhos que dependam de alterar o estado em uso quando faltar a capacidade necessária. P01 manteve a sugestão útil quando havia renderização independente.

## Reproduzir

```sh
npm test
npm run evaluate
npm run doctor
node eval/live.cjs P03 P01 P02 P04 P14
node eval/live.cjs P07 P08 P11 P12 P13 P16
```

Os dois últimos comandos enviam novos pedidos ao Codex e consomem uso da conta. O teste local de regressão também verifica a amostra salva sem chamar o modelo. O texto real pode variar em cada execução. O classificador confere o formato e o silêncio esperado. A utilidade semântica é avaliada à parte.

P05 e P06 dependem de acompanhamento durante a tarefa. P09, P10 e P15 dependem de memória entre tarefas ou projetos. Esses cinco ficam fora da avaliação ao vivo da v0.1. A ativação em uma conversa já aberta do Desktop não foi demonstrada por estes testes.

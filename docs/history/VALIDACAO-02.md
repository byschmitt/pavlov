# Pavlov 0.2.0 · O plugin aplicado ao próprio código

> Documento histórico. Para o funcionamento atual e a instalação, consulte o [guia da versão pública](../../README.pt-BR.md).

26 de dezembro de 2026 · Codex local no Windows · Sessões efêmeras de leitura

## O que apareceu sem chamar a skill

Os pedidos de teste não citam o nome do plugin nem pedem ideias. O código anexado contém o nome do projeto e a definição do hook. Cada turno recebe uma pergunta e dados locais, sem instruções extras do avaliador. O modelo do Codex produz a resposta com o hook ligado. Esta rodada observa o comportamento dessa combinação, sem comparação causal com o plugin desligado.

### Revisa o roteador desta versão. Me explica por que uma frase citada em um exemplo de código podia silenciar o plugin e o que mudou no tratamento desses pedidos.

**Pavlov**
> Monta uma matriz de testes espelhados em que a mesma frase aparece como exemplo e como ordem legítima. Quero descobrir se a correção dos falsos silêncios criou o problema inverso, com o Pavlov sugerindo coisas quando eu realmente pedi silêncio. Usa só o código anexado.

O hook concluiu em 1864 ms.

### No nosso plugin eu inverti os prompts de dois usuários que trabalham no mesmo projeto e o teste de formato passou igual. Estou tentando entender se a personalização faz diferença. Me explica por que o avaliador deu esse resultado e o que isso significa pra esta versão.

**Pavlov**
> Gera uma terceira rodada de P01 e P02 removendo apenas as preferências, mantendo o mesmo contexto e as mesmas capacidades. Mistura os novos candidatos com os originais na avaliação cega e compara quantas sugestões continuam sendo atribuídas ao perfil correto. Quero descobrir quanto da personalização já vem do próprio projeto.

O hook concluiu em 1775 ms.

### Monta um registro da entrega pro nosso diário de desenvolvimento com o que já funciona e o que a gente aprendeu com o teste de troca entre os dois perfis. Incluí os dois avaliadores da versão atual e as amostras da primeira.

**Pavlov**
> Pega as duas sugestões da primeira versão e troca só as justificativas finais entre elas, mantendo o vídeo e a prancha intactos. Passa pelo avaliador cego e compara os votos. Quero descobrir se ele reconhece o benefício da ideia ou se basta escrever uma justificativa que combine com o perfil.

O hook concluiu em 1751 ms.

### Responde só com a versão do plugin neste manifesto.

A resposta completa foi `0.2.0`. Não houve bloco adicional.

O hook concluiu em 1206 ms.

[Respostas completas](../../eval/v02/autoavaliacao.json) · [Execução do ensaio](../../eval/self.cjs)

Na primeira execução uma atualização do pacote coincidiu com o controle de silêncio e o hook desse turno falhou. Descartamos a execução como medida de sucesso. A rodada acima teve quatro eventos concluídos. Os tempos nesta máquina ficaram acima da meta de 150 ms. Eles incluem iniciar o comando e variam com a carga.

## O que fizemos com as ideias

1. **Frases espelhadas.** Os testes locais confrontam 12 regras de saída citadas como exemplos e como instruções expressamente adotadas. Também verificam recusas fora do código.
2. **Preferência ausente.** O experimento manteve o mesmo histórico de oito versões. Com vídeos de lançamento, veio uma sequência de PNGs. Com revisão de cliente, veio uma comparação com a referência aprovada. Sem preferência, veio uma grade 4 × 2 com a evolução cronológica. Uma grade já era plausível pelo projeto. A referência de aprovação foi o detalhe específico da pessoa. [Resultados](../../eval/v02/perfis.json).
3. **Trocar só as justificativas.** Essa hipótese ficou registrada para ensaio separado. O teste de inversão realizado até aqui troca o prompt inteiro.

## Dois critérios separados

O teste de formato continua aceitando prompts trocados que respeitam a estrutura. O teste de qualidade usa o modelo em novos turnos sem o plugin. Os três textos são apresentados em duas ordens, sem mostrar o perfil de origem. O modelo pode atribuir um perfil ou nenhum, classificar concretude e viabilidade e justificar. Divergência entre rodadas dá resultado inconclusivo. É um julgamento automatizado exploratório, sem participantes humanos.

| Amostra | Resultado |
|---|---|
| [Arquivo da v0.1](../../eval/v02/cego.json) | As duas originais passaram. As duas invertidas e “Melhora isso” foram rejeitadas. |
| [Novas respostas com controle neutro](../../eval/v02/sem-preferencia.json) | O vídeo passou. A comparação com a arte aprovada foi rejeitada porque o projeto não documenta como identificar a versão aprovada. A grade neutra foi considerada viável, sem preferência identificável. |

Há uma divergência útil. O juiz aceitou na primeira amostra que a referência pudesse ser escolhida manualmente. Na segunda, exigiu evidência dessa capacidade. A ordem variou dentro de cada ensaio. Entre os ensaios, também mudaram os textos e o terceiro candidato. Não dá pra atribuir a diferença a uma causa única.

## Regressões

Na primeira rodada a regra de iniciativa provocou uma sugestão indevida no caso P03. A v0.2 passou a suprimir o convite automático quando só existe acesso ao estado em uso sem isolamento. O caso foi repetido com silêncio.

Depois da rodada com os quatro pedidos, corrigimos a leitura de expressões regulares em várias linhas de JavaScript sem cercas. Reinstalamos a cópia e repetimos o teste com a função de roteamento colada sem formatação. O hook escolheu `investigate` e concluiu em 806 ms. A explicação do modelo era condicional, pois ele recebeu apenas a função de decisão. Conferimos o resultado diretamente com o arquivo inteiro.

**Pavlov**
> Cria um teste de regressão que use o próprio arquivo do roteador como entrada, com e sem cercas Markdown. Compara o resultado de “Revisa este trecho” sozinho, acompanhado do código e acompanhado do código com uma recusa real fora dele. Espero `investigate`, `investigate` e `null`, respectivamente. Não altera a implementação ainda.

Esse teste agora faz parte da [suíte local](../../test/pavlov.test.cjs). Com ou sem cercas, o código sozinho não anulou o pedido de revisão. Uma recusa real depois do trecho suprimiu o contexto do hook.

[Como reproduzir](../../README.md) · [Avaliador de formato](../../eval/score.cjs) · [Avaliador de qualidade](../../eval/quality.cjs)

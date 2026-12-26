# Pavlov

**Um próximo prompt no fim da resposta do Codex, baseado no que tu acabou de construir.**

![Dois chats no Codex. Na segunda, o timelapse do cartaz é inviável. Na quinta, um pedido de miniaturas desbloqueia a ideia e o Pavlov volta a sugerir o vídeo.](docs/media/pavlov-pt.gif)

*Simulação de 20 segundos · Dois chats no mesmo projeto com memória local ativa. O painel à direita ilustra o editor de cartazes.*

[English](README.md) · [Novidades da v0.9](CHANGELOG.md) · [Guia completo](docs/guia.md) · [Privacidade](SECURITY.md)

<details>
<summary>Ler as duas conversas</summary>

### Segunda · A ideia precisa esperar

**Tu** — Dá pra pegar as oito versões que salvei desse cartaz e fazer um vídeo mostrando como ele foi tomando forma?

**Codex** — Hoje, exportar uma versão antiga troca o cartaz que tu está editando.

Para criar um timelapse do cartaz, ainda falta renderizar cada versão sem alterar a tela aberta.

### Quinta · Um chat novo

**Tu** — Coloca miniaturas no histórico. Quero ver o que mudou sem precisar abrir cada versão.

**Codex** — Pronto. As oito miniaturas agora são geradas em segundo plano, sem mexer na tela aberta.

**Pavlov**
> Agora que cada versão renderiza sem mexer na tela, usa as oito versões pra criar um timelapse do cartaz. Coloca “Exportar vídeo do processo” ao lado do botão de PNG.

Tu só pediu miniaturas. O Pavlov lembrou do que faltava na segunda e trouxe a ideia de volta na mesma resposta em que ela se tornou possível.

</details>

Tu pode aproveitar, adaptar ou ignorar. **O Pavlov nunca envia nem executa a sugestão.** O próprio modelo do turno escreve o prompt. O texto usa tokens da conversa, sem chamada extra à IA, serviço em segundo plano ou chave de API própria.

## Instalação

Tu precisa do Node.js 18.18 ou superior no PATH do Codex e de uma CLI do Codex com plugins locais e hooks. Na dúvida, confere `node -v` e `codex plugin --help`. Não há dependências npm.

1. Clona o repositório ou extrai o ZIP em uma pasta que tu possa manter. Preserva as pastas ocultas `.agents` e `.codex-plugin`.
2. Abre o terminal nessa pasta e roda o instalador.

   ```sh
   node install.cjs
   ```

3. Na CLI do Codex, abre `/hooks`. Revisa **UserPromptSubmit** e **Stop** de `pavlov@pavlov-local` separadamente. Confere os [comandos](plugins/pavlov/hooks/hooks.json) e o [código](plugins/pavlov/hooks/submit.cjs) antes de confiar em cada um. A ativação vale para os projetos desse perfil do Codex.
4. Abre um novo chat na pasta do teu projeto e trabalha normalmente. Pra conferir a ativação, roda `node scripts/doctor.cjs` na pasta do Pavlov.

O instalador registra o catálogo local, instala o plugin e confere a cópia do Codex arquivo por arquivo. A revisão fica com o Codex. O Pavlov aparece na resposta. O preenchimento do campo de texto e a tecla Tab continuam sob controle do aplicativo.

## O que muda na prática

| Situação | O que o Pavlov procura fazer |
| --- | --- |
| Tu já comparou as mesmas alternativas duas vezes | O **Momentum** propõe uma escolha e uma entrega. Uma verificação separada precisa mudar a decisão ou proteger de um risco concreto. |
| Tu está fechando uma versão | Resolve a pendência de entrega e guarda as descobertas fora do escopo pra depois. |
| Tu tinha definido acesso sem cadastro e agora pediu login obrigatório | Mostra a contradição e uma alternativa antes da mudança. Tu continua podendo mudar de ideia. |
| Um recurso que faltava ficou pronto | Recupera uma ideia antiga quando o resultado comprova que ela ficou viável. |
| Tu aceita sempre o mesmo tipo de ideia | Usa a preferência como desempate. Depois de quatro sugestões comuns, reserva uma oportunidade pra explorar uma categoria menos aceita. |
| Outro projeto teu resolveu um problema parecido | Usa uma das 12 técnicas de um catálogo fixo, como idempotência. Só o padrão técnico pode circular entre pastas. |

O Momentum distingue exploração, definição, implementação, refinamento, fechamento e lançamento. Ele percebe revisões em sequência, inclusive as sugeridas pelo próprio Pavlov. Respeita pedidos de análise e preserva cuidados com ações de risco. Pra ver como ele decide, roda `node eval/momentum.cjs`. Essa demonstração é local.

## Durante o trabalho

| Escreve no chat | Pra quê |
| --- | --- |
| `Pavlov, por que agora?` | Entender de onde veio a última ideia. |
| `Pavlov, menor versão` ou `Pavlov, outra direção` | Reduzir o escopo ou mudar o benefício. |
| `Pavlov, ritmo` | Ver fase, ritmo e tipos de sugestão estimados na pasta. |
| `Pavlov, memória` ou `Pavlov, objetivos` | Consultar o que ele aprendeu ou as metas registradas. |
| `Sem Pavlov` | Pular a sugestão naquele pedido. |

O hook pede uma sugestão por resposta de trabalho. Saídas exatas, agradecimentos curtos e alguns comandos ficam de fora. A presença do bloco e dos avisos depende do modelo e do cliente. As regras reconhecem principalmente português e inglês. Os alertas diretos de contradição usam frases em português.

## Memória e privacidade

**Abre cada projeto em sua própria pasta.** Se tu trabalhar sempre pela mesma pasta mãe, os projetos compartilham um perfil. A memória fica em `~/.pavlov/memory-v1.json`. Objetivos personalizados e resumos curtos de ideias bloqueadas podem ficar em texto legível e voltar ao contexto do Codex naquela pasta. Aceites e adaptações são estimativas baseadas na tua mensagem seguinte.

Pra usar o Pavlov sem ler ou gravar essa memória, define `PAVLOV_MEMORY=off` no ambiente antes de iniciar o Codex. Usa `PAVLOV_POLLINATION=off` pra pausar a troca de padrões em todos os projetos ou isola uma pasta específica a partir da pasta do Pavlov.

```sh
node scripts/memory.cjs isolate "C:/caminho/do/projeto"
```

O [guia completo](docs/guia.md) explica os controles de cada recurso, os prazos e como apagar os registros.

## Atualizar, mover ou remover

Atualiza os arquivos na pasta original. Se tu clonou pelo Git e a branch acompanha a remota, usa `git pull --ff-only`. Roda `node install.cjs` de novo, confere mudanças em `/hooks` e abre um chat novo.

Se já existe um catálogo com o mesmo nome em outro lugar, o instalador para. Confere `codex plugin marketplace list --json`. Pra desinstalar ou mudar a pasta de lugar, remove apenas o plugin e o catálogo dedicado a ele.

```sh
codex plugin remove pavlov@pavlov-local
codex plugin marketplace remove pavlov-local
```

A memória local permanece. Se tu moveu a pasta, instala a partir do novo caminho. Pra instalar manualmente em uma pasta ainda sem registro, usa `codex plugin marketplace add .` seguido de `codex plugin add pavlov@pavlov-local` e revisa os dois hooks.

**A sugestão não apareceu?** Confere `node scripts/doctor.cjs`, o perfil do Codex, a confiança nos hooks, o PATH do Node e `PAVLOV_MODE`. A CLI e o aplicativo precisam usar o mesmo perfil pra compartilhar a instalação. A instalação desta versão foi verificada no Windows. A [skill incluída](plugins/pavlov/skills/pavlov/SKILL.md) também permite chamar o Pavlov diretamente.

[Licença Apache 2.0](LICENSE)

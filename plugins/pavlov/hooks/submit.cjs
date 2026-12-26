'use strict'

const {learn} = require('./memory.cjs')
// Retro labels are validated separately from fixed routing instructions.
const LIMIT = 512 * 1024
const momentum = require('./momentum.cjs')
const COMMON = [
  'Pavlov 0.9 | Finish the request first. For EVERY work reply end with one new ready-to-send prompt. Respect exact formats and opt-outs. Never act or call tools for the suggestion.',
  'Use two observed facts and respect every technical limit. Change the benefit from recent ideas. No repeated, declined or finished work. Never invent a gap or hand back unfinished work.',
  'Give one action and its useful result. Include necessary checks in delivery. Suggest a separate check only if its result would change a decision or avoid material harm. Never require a trial by default.',
  'End with **Pavlov** on its own line then > and the prompt in the user’s voice and language, ideally under 35 words, at most 60. No other next steps.'
].join(' ')

const LENS = {
  investigate: 'Use the finding to resolve a blocker. Do not review the review.',
  combine: 'Connect existing capabilities to complete a user workflow.',
  refine: 'Make a concrete change in reading order, hierarchy or interaction.',
  paper: 'Use only a thought experiment on a fictional example in text. Never change live state or capture the screen.',
  simplify: 'Remove a concrete step without losing its benefit.',
  auto: 'Find the most useful non-obvious next outcome.',
  alternate: 'Give only a prompt for a different benefit, not a rephrasing.',
  smaller: 'Give only a prompt for the smallest usable version with the same benefit.',
  why: 'Explain the previous Pavlov suggestion with at most two observed facts, distinguishing assumptions. Do not add a new prompt.'
}

// Route on requests, not quoted material. The model still receives the
// unmodified user message. This is a conservative heuristic, not a parser.
function requestText(text) {
  const kept = []
  let fence = '', inComment = false
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    const mark = line.match(/^(~{3,}|\x60{3,})/)?.[0]
    if (fence) {
      if (mark?.startsWith(fence) && line===mark) fence = ''
      continue
    }
    if (mark && !line.slice(mark.length).includes(mark)) { fence = mark; continue }
    // Pasted JS conditions can span multiple lines after the opening "if".
    if (/^\/.*\/[dgimsuvy]*\.test\(/.test(line)) continue
    if (inComment || line.startsWith('/*')) {
      inComment = !line.includes('*/')
      continue
    }
    if (/^(?:>|\/\/|#\s*(?:TODO|example|exemplo)\b|(?:const|let|var|function|import)\s+|(?:if|for|while)\s*\(|(?:exemplo|example|log|sample|trecho de c[oó]digo)\s*:)/i.test(line)) continue
    if (/^[{\[]/.test(line)) {
      try { JSON.parse(line); continue } catch {}
    }
    // A user can explicitly adopt a quoted rule. Retain the rule for
    // classification only, never insert the quoted text in developer context.
    const directive = line.match(/^(?:minha (?:instrucao|instrução|regra)(?: é)?|siga (?:a |esta )?(?:regra|instrução)|my instruction is|follow this rule)\s*:?\s*["“'‘]([^"”'’]+)["”'’][.!]?\s*$/i)
    if (directive) { kept.push(directive[1]); continue }
    kept.push(line
      .replace(/(\x60{1,3})[^\x60]*?\1/g,' ')
      .replace(/"(?:\\.|[^"\\])*"|“[^”]*”|‘[^’]*’|«[^»]*»|(?<!\w)'(?:\\.|[^'\\])*'(?!\w)/g,' '))
  }
  return kept.join(' ').replace(/\s+/g,' ').trim()
}

function decide(payload, mode = 'auto') {
  if (payload?.hook_event_name !== 'UserPromptSubmit' || payload.agent_id ||
      typeof payload.prompt !== 'string' || !['auto', 'manual'].includes(mode)) return null

  if (payload.prompt.length > 64000) return null
  const q = requestText(payload.prompt).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  if (!q || q.startsWith('/')) return null
  const asked = /^(?:@|\$)?pavlov(?::pavlov)?(?:[ ,:.!?-]|$)/.test(q)
  if (mode === 'manual' && !asked) return null
  if (/\b(?:sem (?:o )?(?:pavlov|sugest\w*|extras?|comentarios?)|nao (?:sugira|sugere|quero sugestoes|use (?:o )?pavlov)|no (?:suggestions?|pavlov|extras?)|pavlov (?:off|pausa|silencio)|do not suggest|proibido sugerir)\b/.test(q)) return null
  if (/\b(?:so|apenas|somente|exclusivamente|only|exactly|just)\b.{0,32}\b(?:json\w*|yaml|xml|csv|diff|patch|sql|codigo|code|arquivo|file\w*|nome|name|texto|text|resposta|comando|command|linha|line|palavra|word|resultado|output)\b/.test(q) ||
      /\b(?:json\w*|yaml|xml|csv|diff|patch|code|sql) (?:only|puro|pura|valido|sem texto)\b/.test(q) ||
      /\b(?:responda|responde|responder|resposta|retorne|devolva|escreva|escreve|diga|diz|output|reply|return|respond|print)\b.{0,35}\b(?:so|apenas|somente|exatamente|only|exactly|em json|in json)\b/.test(q)) return null
  if (/^(?:ok|valeu|obrigad[oa]|obg|sim|nao|oi|ola|hello|thanks|yes|no|stop|para|cancela|feito)[!.? ]*$/.test(q)) return null
  if (asked) {
    if (/\b(?:por que agora|por que essa ideia|por que sugeriu|why now)\b/.test(q)) return 'why'
    if (/\b(?:menor versao|mais simples|simplifica|smaller|smallest)\b/.test(q)) return 'smaller'
    if (/\b(?:outra direcao|outra ideia|another direction|different angle)\b/.test(q)) return 'alternate'
    return 'auto'
  }
  // When the only surface is live and isolation is explicitly absent, do
  // not invite speculative experiments. The original task is unaffected.
  const liveOnly = /\b(?:exclusivamente|apenas|somente|so|only)\b.{0,32}\b(?:(?:tela|estado|sessao|ambiente|base|dados) (?:atual|ativa|ativo|reais|de producao)|producao|production|(?:live|current) (?:screen|session|state|data))\b/
  const noIsolation = /\b(?:nao (?:ha|existe|permite|suporta)|sem|no|without)\b.{0,40}\b(?:independente|isolad[ao]|isolamento|sandbox|simulacao|independent|isolated|isolation|dry run)\b/
  if (liveOnly.test(q) && noIsolation.test(q)) return 'paper'
  if (/\b(?:revisa(?:r|ndo)?|review|avalia(?:r|dor|ndo)?|analis\w*|diagnos\w*|investig\w*|metric\w*|medir|explica\w*|relatorio|retrospectiva|diario de desenvolvimento)\b/.test(q)) return 'investigate'
  if (/\b(?:simplific\w*|reduz\w*|remov\w*|elimin\w*|simplify|remove)\b/.test(q)) return 'simplify'
  if (/\b(?:refin\w*|tipografia|layout|typography|design|visual|responsiv\w*|polish)\b/.test(q)) return 'refine'
  if (/\b(?:adicion\w*|implement\w*|integr\w*|export\w*|historico|versoes|add|build|history)\b/.test(q)) return 'combine'
  return 'auto'
}

function render(lens, motion, learned={}) {
  if(!lens)return {}
  const review=learned.review || {}
  const scoped=motion && (motion.stage==='finish' || motion.stage==='launch' || motion.stalled)
  let text=lens==='why'?LENS.why:COMMON+(scoped?'':' '+LENS[lens])
  if(motion)text+=' '+momentum.hint(motion)
  if(learned.hint)text+=learned.hint
  if(review.context)text=review.control?review.context:review.context+' '+text
  return {
    ...(review.warning?{systemMessage:review.warning}:{}),
    hookSpecificOutput:{hookEventName:'UserPromptSubmit',additionalContext:text}
  }
}

function normal(lens) {
  return Boolean(lens && !['why','alternate','smaller','paper'].includes(lens))
}

function output(payload, mode) {
  const lens=decide(payload,mode)
  return render(lens,normal(lens)?momentum.plan(requestText(payload.prompt)):null)
}

function handle(input,env=process.env,dir) {
  const mode=env.PAVLOV_MODE||'auto'
  if(!['auto','manual'].includes(mode))return {}
  const lens=decide(input,mode)
  const eligible=Boolean(lens && lens!=='why')
  const reply=eligible?requestText(input.prompt):''
  const auto=mode==='auto' && (normal(lens)||input?.hook_event_name==='Stop')
  const motion=env.PAVLOV_MOMENTUM!=='off' && (normal(lens)||input?.hook_event_name==='Stop')
  const learned=env.PAVLOV_MEMORY==='off'?{}:learn(input,{
    eligible,reply,dir,
    discovery:auto && env.PAVLOV_DISCOVERY!=='off',
    recall:auto && env.PAVLOV_RETRO!=='off',
    exchange:auto && env.PAVLOV_POLLINATION!=='off',
    check:auto && env.PAVLOV_GOALS!=='off',
    motion:auto && motion
  })
  if(!learned.review?.control && /^(?:@|\$)?pavlov(?::pavlov)?[, ]+(?:mem[oó]ria|memory|o que (?:tu |voce )?aprendeu|metas|objetivos|goals|ritmo|momentum|pace|(?:esquece|esque[cç]a|remove|forget) .+)[?.! ]*$/i.test(reply)){
    return render(lens,null,{review:{control:true,context:'Report that the requested Pavlov history or setting is unavailable. Do not invent data, search for it, or add a suggestion.'}})
  }
  // Without memory the current request still gets stage-aware suggestions.
  const plan=motion && lens?(learned.motion || momentum.plan(reply)):null
  return render(lens,plan,learned)
}

async function main() {
  let response = {}
  try {
    let size = 0
    const chunks = []
    for await (const chunk of process.stdin) {
      size += chunk.length
      if (size <= LIMIT) chunks.push(chunk)
    }
    if (size <= LIMIT) {
      const input = JSON.parse(Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, ''))
      response = handle(input)
    }
  } catch {
    // Invalid or incomplete events should not disrupt the host or echo input.
  }
  process.stdout.write(JSON.stringify(response))
}

module.exports = { requestText, decide, output, handle, main }
if (require.main === module) main()

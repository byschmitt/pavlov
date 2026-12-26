'use strict'

// The only cross-folder input is membership in a fixed set of pattern IDs.
// Both the matching rules and the complete text presented to Codex live here.
const {prose}=require('./retro.cjs')
const DAY=86400000
const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/\s+/g,' ').trim()
const catalog=[
  ['idempotency',/\b(?:idempot\w*|deduplic\w*)\b/,
    /\b(?:duplicad\w*|duplicat\w*|duplo clique|double click|reenvio\w*|retr(?:y|ies)|tentativas repetidas|webhooks?|processad\w* duas vezes)\b/,
    'Idempotency: make retries share a stable operation key and return the committed result on repeats.'],
  ['dry-run',/\b(?:dry[ -]run|validacao sem gravacao|validacao antes da gravacao|pre[ -]?validacao|validate before write)\b/,
    /\b(?:importa\w*|imports?|migrac\w*|migrat\w*|csv|em lote|bulk edit|batch update)\b/,
    'Dry run: separate validation from writes so a user can fix invalid rows before committing a batch.'],
  ['render',/\b(?:renderizacao (?:isolada|fora da tela|independente|offscreen)|offscreen render\w*|isolated render\w*|renderizador independente)\b/,
    /\b(?:timelapse|time-lapse|miniaturas?|thumbnails?|exportar (?:as |cada )?(?:versoes|quadros?|imagens)|sem (?:alterar|mudar|trocar) a tela|image export|frame export)\b/,
    'Offscreen rendering: render each saved state on a separate surface without changing the active view.'],
  ['snapshot',/\b(?:snapshots?|instantaneos? imutaveis|historico imutavel|immutable history)\b/,
    /\b(?:desfazer|refazer|undo|redo|restaurar|historico de (?:edicoes|versoes)|version history|comparar versoes|reverter)\b/,
    'Immutable snapshots: preserve prior versions by taking a snapshot before editing.'],
  ['virtualization',/\b(?:virtualiza\w*|virtualis\w*|windowed rendering)\b/,
    /\b(?:listas? (?:longas?|grandes?|enormes?)|milhares de (?:itens|linhas)|scroll|rolagem|long lists?|large tables?|thousands of rows)\b/,
    'List virtualization: render only the visible rows and a buffer while preserving focus and scroll position.'],
  ['debounce',/\bdebounc\w*\b/,
    /\b(?:digita\w*|a cada tecla|autocomplete|busca instantanea|busca em tempo real|typeahead|keystroke\w*|while typing)\b/,
    'Debouncing: coalesce rapid input into one request for the final value.'],
  ['stale-response',/\b(?:cancelamento de (?:requisicoes|buscas)|abortcontroller|request cancellation|latest request wins|descarte de respostas obsoletas)\b/,
    /\b(?:fora de ordem|resultado antigo|resposta atrasada|respostas obsoletas|buscas simultaneas|out of order|stale (?:response|result)s?|race condition)\b/,
    'Latest request wins: cancel obsolete lookups or discard responses that no longer match the current query.'],
  ['cache',/\b(?:cache com invalidacao|invalidacao (?:do |de )?cache|cache invalidation|cache[ -]aside)\b/,
    /\b(?:consultas repetidas|recalcula\w*|cache|dados desatualizados|stale data|repeated quer\w*|recomput\w*)\b/,
    'Cache invalidation: invalidate affected entries on a write and keep unrelated cached values.'],
  ['incremental',/\b(?:processamento incremental|recalculo incremental|validacao incremental|incremental (?:processing|validation|recalculation))\b/,
    /\b(?:reprocess\w*|recalcular tudo|edicao de celulas|linha alterada|rebuild everything|changed rows?|revalidate|revalidar)\b/,
    'Incremental processing: update only changed units and their dependents to avoid recomputing the full batch.'],
  ['queue',/\b(?:fila (?:persistente|offline|de sincronizacao)|offline queue|persistent queue|transactional outbox|outbox transacional)\b/,
    /\b(?:offline|sem conexao|conexao instavel|perda de conexao|reconexao|sincronizar|reconnect\w*|unstable connection)\b/,
    'Persistent queue: retain pending operations offline and replay in order with duplicate protection.'],
  ['checkpoint',/\b(?:checkpoints?|pontos? de retomada|processamento retomavel|resumable processing)\b/,
    /\b(?:retomar|interrompid\w*|recomecar do zero|reiniciar do zero|resume|resumable|interrupted|start over)\b/,
    'Checkpointing: persist completed units so an interrupted job can resume from its last consistent state.'],
  ['atomic-write',/\b(?:gravacao atomica|escrita atomica|substituicao atomica|atomic (?:write|save|replace)\w*)\b/,
    /\b(?:arquivo corrompido|arquivos corrompidos|salvamento|gravar arquivo|escrita parcial|corrupt\w* files?|partial writes?|saving files?)\b/,
    'Atomic replacement: write and flush a temporary file before replacing the original on the same filesystem.']
]
const ids=new Set(catalog.map(([id])=>id))
const applied=/\b(?:implementei|apliquei|adicionei|adotei|integrei|introduzi|implementamos|implementad[ao]|aplicad[ao]|implemented|added|applied|integrated|introduced)\b/
const checked=/\b(?:validei|verifiquei|confirmei|validamos|validad[ao]|verificad[ao]|passou|passaram|verified|validated|passed)\b/
const uncertain=/\b(?:nao|nenhum|sem testar|ainda falta|falhou|falharam|falhas?|pendente\w*|revert\w*|desfiz|vou|vamos|pretendo|poderia|talvez|exemplos?|hipotetic\w*|fictici\w*|simulacao|sugestao|propost\w*|not|never|failed|failing|pending|undone|will|might|would|example\w*|hypothetical|proposed|untested|todo)\b/
function detect(message){
  if(typeof message!=='string')return []
  const text=prose(message)
  if(/\b(?:reverti|desfiz|testes falharam|nao foi validado|nao consegui (?:validar|testar)|tests failed|rolled back|could not verify)\b/.test(fold(text)))return []
  const found=new Set()
  const lines=text.split('\n').map(fold).filter(Boolean)
  for(const [index,line] of lines.entries()){
    const previous=lines[index-1]||''
    const next=lines[index+1]||''
    const example=/\b(?:exemplo|example|sample|hipotetico|fixture|cenario ficticio|simulacao)\b[^@.]*[:：]$/.test(previous)
    if(example || line.length>520 || /[\x60"“”<>{}?\[\]]/.test(line) || uncertain.test(line))continue
    const nextCheck=/^(?:\d+ |os |todos os |all )?(?:testes|tests|checks)\b/.test(next) &&
      checked.test(next) && !uncertain.test(next) && !/[?"\x60]/.test(next)
    if(!applied.test(line) || !(checked.test(line) || nextCheck))continue
    for(const [id,technique] of catalog)if(technique.test(line))found.add(id)
  }
  return [...found].slice(0,3)
}
function clean(rows,now,days){
  return (Array.isArray(rows)?rows:[]).filter(r=>r && ids.has(r.id) &&
    typeof r.folder==='string' && /^[a-f0-9]{32}$/.test(r.folder) &&
    Number.isFinite(r.at) && r.at>now-days*DAY && r.at<=now+3000)
    .slice(-500).map(({folder,id,at})=>({folder,id,at}))
}
function prune(db,now){
  db.isolated=[...new Set((Array.isArray(db.isolated)?db.isolated:[]).filter(k=>typeof k==='string' && /^[a-f0-9]{32}$/.test(k)))]
  const isolated=new Set(db.isolated)
  db.patterns=clean(db.patterns,now,30).filter(r=>!isolated.has(r.folder))
  db.usedPatterns=clean(db.usedPatterns,now,7).filter(r=>!isolated.has(r.folder))
}
function control(db,folder,action){
  if(action==='share')db.isolated=db.isolated.filter(f=>f!==folder)
  if(action==='isolate' || action==='forget'){
    if(action==='isolate' && !db.isolated.includes(folder))db.isolated.push(folder)
    db.patterns=db.patterns.filter(r=>r.folder!==folder)
    db.usedPatterns=db.usedPatterns.filter(r=>r.folder!==folder)
    for(const s of Object.values(db.sessions))if(s.folder===folder)delete s.exchange
  }
}
function status(db,folder){
  return {isolated:db.isolated.includes(folder),local:[...new Set(db.patterns.filter(r=>r.folder===folder).map(r=>r.id))]}
}
function record(db,field,folder,id,at){
  db[field]=db[field].filter(r=>r.folder!==folder || r.id!==id)
  db[field].push({folder,id,at})
}
function choose(available,q,needs){
  // Selection never sees any source text or source metadata.
  const candidates=catalog.filter(([id,tech])=>available.has(id) && !tech.test(q))
  return candidates.find(([, ,problem])=>problem.test(q)) ||
    candidates.find(([, ,problem])=>needs.some(n=>problem.test(n)))
}
function start(db,entry,reply){
  const {folder}=entry
  const q=fold(reply)
  if(db.isolated.includes(folder) || /\b(?:sem (?:a )?polinizacao|nao (?:use|usar) polinizacao|no cross.pollination|without cross.pollination)\b/.test(q))return
  // Only the destination can contribute matching text. Never inspect a foreign
  // summary, reaction, transcript, file, project name or model-generated label.
  const available=new Set(db.patterns.filter(r=>r.folder!==folder).map(r=>r.id))
  for(const r of [...db.patterns,...db.usedPatterns])if(r.folder===folder)available.delete(r.id)
  const needs=db.ideas.filter(r=>r.folder===folder && entry.watch?.includes(r.id)).map(r=>fold(r.need))
  entry.exchange=choose(available,q,needs)?.[0]||true
}
const REPORT=' When already reporting an implemented and successfully checked technique, name it and its verified result together in plain prose. Never claim unperformed checks.'
function context(db,entry){
  if(!entry?.exchange || db.isolated.includes(entry.folder))return ''
  const item=catalog.find(([id])=>id===entry.exchange)
  if(!item || !db.patterns.some(r=>r.id===item[0] && r.folder!==entry.folder))return REPORT
  return REPORT+' Optional technical analogy for the single Pavlov suggestion: '+item[3]+
    ' Use only if supported by this task. Adapt it from first principles using local evidence only. For this suggestion never mention an origin, access other projects, copy material or assume compatibility. This is not proof of readiness. Verified pending ideas and current constraints take priority. No extra actions.'
}
function finish(db,entry,message,hasBlock,now){
  if(!entry.exchange || db.isolated.includes(entry.folder))return
  for(const id of detect(message))record(db,'patterns',entry.folder,id,now)
  const item=catalog.find(([id])=>id===entry.exchange)
  if(item && hasBlock && item[1].test(fold(message.trim().split('\n').at(-1))))record(db,'usedPatterns',entry.folder,item[0],now)
}
module.exports={prune,control,status,start,context,finish,detect}

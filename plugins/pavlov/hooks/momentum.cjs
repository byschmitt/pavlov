'use strict'

// Decisions are made locally. Only these enums, a timestamp and the existing
// folder / session digests survive the turn. No text is replayed to the model.
const {prose}=require('./retro.cjs')
const DAY=86400000
const base=Object.freeze({advance:50,refine:20,discover:20,investigate:10})
const phases={
  explore:'Pick one promising direction and give it a concrete first deliverable.',
  define:'Settle one open choice. Specify the default and what stays out of scope.',
  build:'Complete a usable workflow or integrate the next missing link.',
  refine:'Remove a real friction point in the current flow. Keep the scope tight.',
  finish:'Freeze scope. Close a real blocker or prepare the handoff. No new features.',
  launch:'Use what is shipping. Improve distribution, onboarding or adoption. No new features or automatic publication.'
}
const commands={
  advance:'Lead with a decision or a finished change.',
  refine:'Make one specific improvement directly.',
  discover:'Find a fresh benefit within this scope and turn it into a usable change.',
  investigate:'If a material unknown still blocks a decision, name the decisive check and what to do with its result. Otherwise propose the change.'
}
const fold=text=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ').trim()
const launch=/\b(?:lancamento|lancar|lanca|distribuicao|publicar|publicacao|primeira versao publica|release notes|public release|prepar\w* (?:a |o )?release|go live|launch|rollout|ship it|publish|onboarding|adocao|adoption)\b/
const closingWords=/\b(?:finaliz\w*|consolida\w*|congel\w* (?:o )?escopo|fech\w* (?:o ciclo|a versao|a entrega|o projeto)|termina\w*|pronto pra entrega|empacot\w*|release candidate|wrap up|finish|finalize|handoff|feature freeze|package for release)\b/
const refine=/\b(?:refin\w*|ajust\w*|simplific\w*|reduz\w*|melhor\w*|otimiz\w*|tipografia|polish|refactor|refator\w*|simplify|improve|optimize|streamline)\b/
const build=/\b(?:implement\w*|integra\w*|adicion\w*|desenvolv\w*|constr\w*|cria\w*|corrig\w*|entreg\w*|resolve\w*|consert\w*|aplica\w*|build|create|add|integrate|fix|deliver|connect|apply|complete)\b/
const define=/\b(?:defin\w*|decid\w*|escolh\w*|escopo|prioriz\w*|qual (?:deles|delas|caminho|abordagem)|plano|arquitetura|choose|pick|scope|plan|settle|prioritize)\b/
const explore=/\b(?:ideias?|possibilidades|explor\w*|brainstorm\w*|imagina\w*|e se|what if|ideas?|possibilities)\b/
const analysis=/\b(?:analis\w*|avali\w*|compar\w*|investig\w*|diagnos\w*|medir|mede|revis\w*|verific\w*|audit\w*|experiment\w*|prototip\w*|test(?:a|ar|e|es|ing|s|ed)?|valid\w*|benchmark\w*|simul\w*|check\w*|analy[sz]\w*|review|verify|measure|research|evaluate)\b/
const direct=/\b(?:faz (?:isso|logo)|pode fazer|decide (?:tu|logo)|escolhe (?:tu|logo)|vamos (?:nessa|avancar)|avanca\w*|implementa (?:logo|direto|isso)|finaliza|chega de (?:test\w*|valid\w*|analis\w*|compar\w*)|sem (?:mais )?(?:rodeios|divagar|comparacoes)|vai direto|do it|go ahead|just (?:build|ship|decide)|move on|stop (?:testing|comparing))\b/
const cautious=/\b(?:com calma|apenas (?:analisa|compara|testa|valida)|antes de (?:decidir|implementar|agir)|quero entender primeiro|so (?:analisa|compara|testa|valida)|nao (?:implement\w*|alter\w*|mud\w*|execut\w*)|read.only|analysis only|do not (?:implement|change|edit)|before (?:deciding|implementing))\b/
const risk=/\b(?:producao|production|destrutiv\w*|irrevers\w*|perda de dados|data loss|migrac\w*|migrat\w*|pagamentos?|payments?|credenciais|credentials?|permissoes|privacidade|privac\w*|seguranca|security|autenticacao|authentication|delete (?:all|the database)|apaga\w* (?:tudo|a base|os dados)|dados reais|real user data)\b/
const stuck=/\b(?:desconhecid\w*|bloquead\w*|impede|incert\w*|inconclusiv\w*|nao sabemos|nao sei (?:se|qual)|blocked|unknown|inconclusive|uncertain)\b/
const delivered=/\b(?:implementei|integrei|corrigi|adicionei|entreguei|decidimos|escolhemos|conclui a integracao|lancei|publiquei|implemented|integrated|fixed|shipped|deployed|decided|merged)\b/
const noDelivery=/\b(?:nao (?:implementei|integrei|corrigi|adicionei|entreguei)|did not|not implemented|reverted|reverti)\b/
const limited=/\b(?:sem (?:implementar|alterar|executar)|apenas (?:analise|revisao)|only (?:review|analyze|test))\b/

function signals(text,previous='build'){
  // A descriptive habit is evidence for the model, not the current phase.
  const q=fold(text).replace(/\b(?:costum[oa]|usually|typically)\b[^.!?]*[.!?]?/g,' ')
  const care=cautious.test(q)||limited.test(q)
  const fast=direct.test(q) && !care && !/\b(?:nao|don't|do not) (?:faz|avanc\w*|finaliz\w*|go ahead|move on)\b/.test(q)
  const asksReview=analysis.test(q) && !/\b(?:chega de|stop (?:testing|comparing)|sem mais (?:testes|analises))\b/.test(q)
  const delivery=!care && (build.test(q)||closingWords.test(q)||launch.test(q)||refine.test(q))
  // "Test the implementation" is still a review. "Implement and test" is delivery.
  const decides=!care && /\b(?:decide|decida|escolhe|escolha|bate o martelo|choose|decide|pick)\b/.test(q)
  const onlyReview=asksReview && !decides && (!delivery || (/^(?:testa|valida|analisa|compara|revisa|verify|review|test|compare|analyze)\b/.test(q) &&
    !/\b(?:e|and|depois|then) (?:implement\w*|corrig\w*|integra\w*|aplica\w*|entreg\w*|fix|build|deliver)\b/.test(q)))
  let stage=previous
  if(launch.test(q))stage='launch'
  else if(closingWords.test(q))stage='finish'
  else if(explore.test(q) && !delivery)stage='explore'
  else if(define.test(q) && !delivery)stage='define'
  else if(!onlyReview && refine.test(q) && !build.test(q))stage='refine'
  else if(!onlyReview && build.test(q))stage='build'
  const work=onlyReview?'review':delivery?'delivery':fast||decides||define.test(q)?'decision':'other'
  return {stage,work,pace:care?'careful':fast?'direct':'neutral',guard:risk.test(q),unknown:stuck.test(q)}
}

function paceOf(rows){
  const votes=rows.slice(-10).filter(r=>r.pace!=='neutral')
  const score=votes.reduce((sum,r)=>sum+(r.pace==='direct'?1:-1),0)
  return score>=2?'direct':score<=-2?'careful':'neutral'
}

function plan(text,thread=[],folder=thread,due=false){
  const last=thread.at(-1)
  const current=signals(text,last?.stage)
  const {stage,pace,guard,unknown}=current
  const recent=thread.slice(-3)
  const streak=recent.slice().reverse().findIndex(r=>r.work!=='review')
  const reviews=streak===-1?recent.length:streak
  const repeat=recent.length>=2 && recent.slice(-2).every(r=>r.offer==='investigate' && r.work!=='delivery')
  const committing=current.work==='delivery'||(current.work==='decision' && last?.offer!=='investigate')
  const stalled=!committing && (reviews>=2 || (reviews>=1 && current.work==='review') || repeat)
  const learned=paceOf(folder)
  const fast=pace==='direct'||(pace==='neutral' && learned==='direct')
  const closing=stage==='finish'||stage==='launch'
  const careful=pace==='careful'
  const ready=!(guard||careful||closing||stalled||unknown)
  const scores={...base}
  if(stage==='explore')scores.discover+=50
  if(stage==='refine')scores.refine+=50
  if(stage==='define'||closing)scores.advance+=35
  if(fast)scores.advance+=15
  if(ready && due)scores.discover+=75
  if(stalled)scores.advance+=70
  if(guard || unknown)scores.investigate+=180
  else if(careful && !stalled)scores.investigate+=65
  const route=Object.keys(scores).sort((a,b)=>scores[b]-scores[a])[0]
  return {...current,route,stalled,fast,ready,deliberate:pace==='neutral' && learned==='careful'}
}

function hint(p){
  const lines=['Momentum.',phases[p.stage],commands[p.route]]
  if(p.stalled && p.route!=='investigate')lines.push(p.pace==='careful'?
    'Close the loop with a recommendation within the requested analysis. Do not propose implementation.':
    'Repeated analysis. Close the loop with one decision or direct fix, without another comparison round.')
  if(p.guard)lines.push('Protect data and permissions. Keep required safeguards, rollback and approvals even under time pressure.')
  if(p.pace==='careful')lines.push('Respect the requested analysis boundary. Name a clear stopping criterion.')
  if(p.deliberate && !p.stalled)lines.push('Include the key tradeoff inside the decision, without adding a research round.')
  if(p.fast && p.route!=='investigate')lines.push('Prefer a direct imperative with one default. Do not list options.')
  return lines.join(' ')
}

function offerOf(block,focus){
  if(!block)return 'none'
  if(focus)return 'discover'
  const s=signals(block)
  if(s.work==='review')return 'investigate'
  if(s.stage==='refine')return 'refine'
  return s.stage==='explore'?'discover':'advance'
}
function prune(db,now){
  // Keep the memory vocabulary closed even when reading an older or edited file.
  db.moves=(Array.isArray(db.moves)?db.moves:[]).filter(r=>r &&
    /^[a-f0-9]{32}$/.test(r.folder) && /^[a-f0-9]{32}$/.test(r.session) &&
    Number.isFinite(r.at) && r.at>now-30*DAY && r.at<=now+3000 &&
    Object.hasOwn(phases,r.stage) && ['neutral','direct','careful'].includes(r.pace) &&
    ['review','delivery','decision','other'].includes(r.work) &&
    (r.offer==='none'||Object.hasOwn(base,r.offer))).slice(-500)
}
function history(db,folder,session,now){
  const rows=db.moves.filter(r=>r.folder===folder)
  return {rows,thread:rows.filter(r=>r.session===session && r.at>now-2*DAY)}
}
function start(db,entry,session,reply,now,due){
  const {rows,thread}=history(db,entry.folder,session,now)
  const p=plan(reply,thread,rows,due)
  entry.motion=p
  return p.ready
}
function finish(db,entry,session,message,hasBlock,now){
  if(!entry.motion || typeof message!=='string' || !message.trim())return
  const {stage,pace,work}=entry.motion
  const result=fold(prose(message))
  const done=delivered.test(result)&&!noDelivery.test(result)
  const block=hasBlock?message.trim().split('\n').at(-1).replace(/^>\s*/,''):''
  db.moves.push({folder:entry.folder,session,at:now,stage,pace,
    work:done?'delivery':work,offer:offerOf(block,entry.focus)})
}
function status(db,folder){
  const rows=db.moves.filter(r=>r.folder===folder)
  const counts={advance:0,refine:0,discover:0,investigate:0}
  for(const r of rows)if(r.offer!=='none')counts[r.offer]++
  return {stage:rows.at(-1)?.stage||null,pace:paceOf(rows),counts}
}

module.exports={signals,plan,hint,prune,start,finish,status}

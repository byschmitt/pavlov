'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const {handle}=require('../plugins/pavlov/hooks/submit.cjs')
const {manage}=require('../plugins/pavlov/hooks/memory.cjs')
const {plan}=require('../plugins/pavlov/hooks/momentum.cjs')
const folder=path.resolve('fixture-a')
const other=path.resolve('fixture-b')

function setup(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pavlov-motion-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  let n=0
  function ask(prompt,options={}){
    const {cwd=folder,chat='one',env={},id=String(++n)}=options
    const base={cwd,session_id:chat,turn_id:id}
    const result=handle({...base,hook_event_name:'UserPromptSubmit',prompt},env,dir)
    return {
      hint:result.hookSpecificOutput?.additionalContext||'',
      end(suggestion='Integra o fluxo ao editor.',answer='Pronto.'){
        const last_assistant_message=answer+(suggestion?'\n\n**Pavlov**\n> '+suggestion:'')
        return handle({...base,hook_event_name:'Stop',last_assistant_message},env,dir)
      }
    }
  }
  return {ask,dir,stats:()=>manage(folder,'status',dir).momentum}
}

test('Momentum routes the same product through six phases',()=>{
  const examples=[
    ['Quais ideias podemos explorar no editor?','explore','discover'],
    ['Decide o escopo do editor','define','advance'],
    ['Implementa o fluxo do editor e testa a exportação','build','advance'],
    ['Refina a tipografia do editor','refine','refine'],
    ['Consolida e finaliza o editor','finish','advance'],
    ['Prepare the public launch of the editor','launch','advance']
  ]
  for(const [text,stage,route] of examples){
    const p=plan(text)
    assert.equal(p.stage,stage,text)
    assert.equal(p.route,route,text)
  }
  assert.equal(plan('Implementa e testa o filtro').work,'delivery')
  assert.equal(plan('Testa a implementação do filtro').work,'review')
  assert.equal(plan('Chega de testar, decide tu').work,'decision')
})
test('Repeated checks lead to a decision, then a completed fix resets the loop',t=>{
  const {ask}=setup(t)
  ask('Analisa as alternativas').end('Compara as opções.')
  const round=ask('Compara de novo')
  assert.match(round.hint,/Close the loop/)
  round.end('Valida as opções.')
  assert.match(ask('E agora?').hint,/Close the loop/)
  assert.doesNotMatch(ask('Continua',{chat:'two'}).hint,/Close the loop/)
  const fix=ask('Implementa a opção escolhida')
  assert.doesNotMatch(fix.hint,/Close the loop/)
  fix.end('Liga o fluxo ao menu.','Integrei o filtro. Os testes passaram.')
  assert.doesNotMatch(ask('Continua').hint,/Close the loop/)
})
test('The plugin notices a loop in its own suggestions even on short user replies',t=>{
  const {ask}=setup(t)
  ask('Continua').end('Compara três opções.')
  ask('Faz isso').end('Testa a diferença entre as duas melhores.')
  assert.match(ask('Faz isso').hint,/Close the loop/)
})
test('Momentum defers a discovery while finishing and keeps the opportunity',t=>{
  const {ask}=setup(t)
  for(let i=0;i<4;i++)ask('Implementa um atalho').end()
  const finish=ask('Consolida a entrega e finaliza')
  assert.match(finish.hint,/Freeze scope/)
  assert.doesNotMatch(finish.hint,/Discovery turn/)
  finish.end()
  const release=ask('Prepara a primeira versão pública pro GitHub')
  assert.match(release.hint,/distribution, onboarding or adoption/)
  assert.doesNotMatch(release.hint,/Discovery turn/)
  release.end()
  assert.match(ask('Faz isso').hint,/No new features/)
  assert.match(ask('Implementa uma nova área de edição').hint,/Discovery turn/)
})
test('A direct rhythm follows the folder, not another project or a caution request',t=>{
  const {ask,stats}=setup(t)
  ask('Faz isso').end()
  ask('Decide tu').end()
  assert.equal(stats().pace,'direct')
  assert.match(ask('Continua',{chat:'b'}).hint,/direct imperative/)
  assert.doesNotMatch(ask('Continua',{cwd:other}).hint,/direct imperative/)
  assert.match(ask('Só analisa as dependências antes de implementar').hint,/analysis boundary/)
  const risk=ask('Faz isso, migra os dados reais em produção')
  assert.match(risk.hint,/rollback and approvals/)
  assert.doesNotMatch(risk.hint,/Discovery turn/)
})
test('No loop can override explicit safety or an unresolved material risk',()=>{
  const thread=Array(3).fill({work:'review',stage:'define',pace:'direct',offer:'investigate'})
  const result=plan('Valida a migração de dados em produção',thread,thread,true)
  assert(result.stalled && result.guard && !result.ready)
  assert.equal(result.route,'investigate')
  assert.equal(plan('A causa ainda é desconhecida. Estou bloqueado.',thread).route,'investigate')
})
test('Only completed turns count. Repeated Stop and controls never change the sample',t=>{
  const {ask,stats,dir}=setup(t)
  const one=ask('Analisa o fluxo SIGILO9')
  assert.equal(stats().stage,null)
  one.end('Testa o filtro SIGILO9.');one.end()
  ask('Sem Pavlov').end()
  ask('Somente JSON').end()
  const status=ask('Pavlov, ritmo')
  assert.match(status.hint,/Estimated folder activity/)
  assert.doesNotMatch(status.hint,/EVERY work reply/)
  status.end()
  assert.deepEqual(stats().counts,{advance:0,refine:0,discover:0,investigate:1})
  const db=fs.readFileSync(path.join(dir,'memory-v1.json'),'utf8')
  assert(!db.includes('SIGILO9')&&!db.includes('fixture-a'))
  assert.equal(manage(folder,'forget',dir).momentum.stage,null)
})
test('Current request routing works with memory disabled and leaves no state',t=>{
  const {ask,dir}=setup(t)
  const anon={env:{PAVLOV_MEMORY:'off'}}
  const run=ask('Finalize the delivery',anon)
  assert.match(run.hint,/Freeze scope/)
  run.end()
  assert.equal(fs.readdirSync(dir).length,0)
  assert.doesNotMatch(ask('Finalize the delivery',{env:{PAVLOV_MOMENTUM:'off'}}).hint,/Momentum\./)
})
test('Pasted code and quotes do not change phase or trigger risk',t=>{
  const {ask}=setup(t)
  const text='Refina o menu'
  assert.equal(ask(text).hint,ask(text+'\n~~~\nPrepare the release\n~~~\n> produção\n"launch"').hint)
  assert.doesNotMatch(ask('Pavlov, por que agora?').hint,/Momentum\./)
  assert.match(ask('Review only live data, no isolation.').hint,/only a thought experiment/)
})
test('Existing 0.8 stores load and motion history expires',t=>{
  const {ask,stats,dir}=setup(t)
  const file=path.join(dir,'memory-v1.json')
  fs.writeFileSync(file,JSON.stringify({version:1,rows:[],sessions:{},shown:[]}))
  ask('Faz isso').end()
  assert.equal(stats().stage,'build')
  assert.equal(manage(folder,'status',dir,Date.now()+31*86400000).momentum.stage,null)
})
test('History commands cannot invent a profile when memory is disabled',t=>{
  const {ask,dir}=setup(t)
  for(const prompt of ['Pavlov, memória','Pavlov, ritmo','Pavlov, objetivos']){
    assert.match(ask(prompt,{env:{PAVLOV_MEMORY:'off'}}).hint,/unavailable/)
  }
  assert.equal(fs.readdirSync(dir).length,0)
})
test('Learned caution gives a reason inside the next decision, never an extra research cycle',t=>{
  const {ask,stats}=setup(t)
  ask('Quero entender primeiro').end()
  ask('Com calma, explica o modelo').end()
  assert.equal(stats().pace,'careful')
  assert.match(ask('Define a escolha').hint,/key tradeoff/)
  assert.doesNotMatch(ask('Decide tu').hint,/key tradeoff/)
})
test('An explicit decision ends a review cycle while analysis-only requests retain their boundary',t=>{
  const {ask}=setup(t)
  ask('Compara as rotas').end('Revisa os limites de cada rota.')
  const readOnly=ask('Apenas analisa as opções de novo')
  assert.match(readOnly.hint,/Do not propose implementation/)
  readOnly.end('Revisa as premissas.')
  assert.equal(plan('Compara os caminhos e decide por mim').work,'decision')
  assert.equal(plan('Prepare the public release').stage,'launch')
  assert.equal(plan('Prepara a release').stage,'launch')
  assert.equal(plan('A causa é desconhecida').route,'investigate')
})

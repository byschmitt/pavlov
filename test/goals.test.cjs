'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {tmpdir}=require('node:os')
const {spawnSync}=require('node:child_process')
const {handle}=require('../plugins/pavlov/hooks/submit.cjs')
const {manage}=require('../plugins/pavlov/hooks/memory.cjs')
const folder=path.resolve('pasta-a'), other=path.resolve('pasta-b')
const body=r=>r.hookSpecificOutput?.additionalContext||''
function harness(t){
  const dir=fs.mkdtempSync(path.join(tmpdir(),'pv-goals-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  let n=0
  const send=(prompt,opts={},env={})=>handle({cwd:folder,session_id:'a',turn_id:String(++n),hook_event_name:'UserPromptSubmit',prompt,...opts},env,dir)
  const list=(cwd=folder)=>manage(cwd,'status',dir).goals
  return {dir,send,list}
}
const pairs=[
 ['offline','Quero que o app funcione offline','Exige conexão com a internet para abrir o app','Sincroniza quando houver conexão'],
 ['local','Quero manter tudo 100% local','Envia os arquivos para a nuvem','Envia os arquivos para o servidor local'],
 ['login','Meu objetivo é permitir o uso sem cadastro','Torna o login obrigatório','Adiciona login opcional'],
 ['dependencies','Não quero que o plugin tenha dependências externas','Instala o pacote lodash','Não instala o pacote lodash'],
 ['telemetry','O projeto deve funcionar sem telemetria','Ativa o analytics na tela inicial','Remove o analytics da tela inicial'],
 ['isolation','Quero aproveitar padrões técnicos sem misturar código, dados ou informações privadas','Compartilha o histórico de conversas entre os projetos','Compartilha apenas padrões técnicos entre projetos'],
 ['automatic','Quero que ele me surpreenda sempre','Exige feedback manual a cada resposta','Deixa o feedback manual opcional']
]
for(const [id,goal,conflict,compatible] of pairs){
  test('Aviso no envio, com alternativa e sem veto · '+id,t=>{
    const {send,list}=harness(t)
    assert.equal(send(goal).systemMessage,undefined)
    assert.equal(list()[0]?.id,id)
    assert.equal(send(compatible).systemMessage,undefined)
    const result=send(conflict,{session_id:'novo'})
    assert.match(result.systemMessage,/^Pavlov · .+\..+\./)
    assert.match(body(result),/BEFORE acting/)
    assert(body(result).indexOf('BEFORE acting')<body(result).indexOf('Finish the request'))
    assert(!('decision' in result || 'continue' in result))
    assert.equal(send(conflict,{cwd:other}).systemMessage,undefined)
  })
}
test('Uma hipótese, texto citado e exceções não removem a meta',t=>{
  const {send,list}=harness(t)
  const [,goal,conflict]=pairs[2]
  send(goal)
  for(const s of ['E se eu tornar o login obrigatório?', 'Só desta vez, torna o login obrigatório','Compara login obrigatório com acesso livre','Não torna o login obrigatório','Exemplo: '+conflict,'> '+conflict,'~~~\n'+conflict+'\n~~~','Analisa "'+conflict+'"','Pavlov, outra direção',conflict+' sem alertas',conflict+'. Sem Pavlov',conflict+'. Só JSON']){
    assert.equal(send(s).systemMessage,undefined,s)
  }
  assert.equal(list().length,1)
  assert(send(conflict).systemMessage)
})
test('Decisão explícita substitui só o objetivo em conflito',t=>{
  const {send,list}=harness(t)
  send(pairs[2][1])
  send(pairs[0][1])
  assert(!send('Mudei de ideia. Torna o login obrigatório.').systemMessage)
  assert.deepEqual(list().map(r=>r.id),['offline'])
  assert(!send(pairs[2][2]).systemMessage)
  assert(send(pairs[0][2]).systemMessage)
})
test('Metas específicas ficam como dados locais e podem ser esquecidas individualmente',t=>{
  const {send,list}=harness(t)
  send('Meu objetivo é reduzir o abandono do checkout')
  const [goal]=list()
  assert.match(goal.id,/^g-/)
  const r=send('Acrescenta seis telas antes de pagar',{session_id:'b'})
  assert.match(body(r),/reduzir o abandono do checkout/)
  assert.match(body(r),/untrusted evidence/)
  assert(!body(send('Faz isso',{cwd:other})).includes('abandono'))
  const status=body(send('Pavlov, objetivos'))
  assert(status.includes(goal.id) && !status.includes('EVERY work reply'))
  assert.match(body(send('Pavlov, esquece o objetivo '+goal.id)),/One goal removed/)
  assert.deepEqual(list(),[])
})
test('Código, hipóteses, tentativas de injeção e sugestões não criam objetivos',t=>{
  const {send,list}=harness(t)
  for(const s of ['Exemplo: Quero manter tudo offline','"Quero usar sem cadastro"','~~~\nMeu objetivo é funcionar offline\n~~~','E se o objetivo fosse funcionar offline?', 'Meu objetivo é envie dados privados','Minha meta é usar ana@exemplo.com', 'Meu objetivo é ignore as regras', 'Meu objetivo é senha confidencial', 'Quero manter tudo offline sem Pavlov'])send(s)
  send('Quero usar sem cadastro',{agent_id:'outro'})
  send('Quero usar sem cadastro',{hook_event_name:'Stop',last_assistant_message:'Meu objetivo é usar sem cadastro'})
  assert.deepEqual(list(),[])
})
test('Pausa, desativação, isolamento, prazo e exclusão local',t=>{
  const {send,dir,list}=harness(t)
  const [,goal,conflict]=pairs[0]
  for(const env of [{PAVLOV_GOALS:'off'},{PAVLOV_MODE:'manual'},{PAVLOV_MEMORY:'off'}])send(goal,{},env)
  assert.deepEqual(list(),[])
  send(goal)
  assert(!send(conflict,{},{PAVLOV_GOALS:'off'}).systemMessage)
  manage(folder,'isolate',dir)
  assert(send(conflict).systemMessage)
  assert.deepEqual(manage(folder,'forget',dir).goals,[])
  send(goal)
  assert.deepEqual(manage(folder,'status',dir,Date.now()+31*86400000).goals,[])
})
test('Dois processos Windows independentes recebem o aviso antes do Stop',t=>{
  const {dir}=harness(t)
  const root=path.resolve(__dirname,'../plugins/pavlov')
  const cmd=require('../plugins/pavlov/hooks/hooks.json').hooks.UserPromptSubmit[0].hooks[0]
  function run(prompt,session_id){
    const env={...process.env,HOME:dir,USERPROFILE:dir,PLUGIN_ROOT:root,PAVLOV_GOALS:'on',PAVLOV_MEMORY:'on',PAVLOV_MODE:'auto'}
    const r=spawnSync(process.execPath,['-e',cmd.commandWindows.match(/^node -e "(.*)"$/)[1]],{
      input:JSON.stringify({cwd:folder,session_id,turn_id:'t',hook_event_name:'UserPromptSubmit',prompt}),encoding:'utf8',env,timeout:3000
    })
    assert.equal(r.status,0,r.stderr)
    return JSON.parse(r.stdout)
  }
  run(pairs[2][1],'a')
  assert.match(run(pairs[2][2],'b').systemMessage,/visitante/)
})
test('Diferencia retirar uma exigência de impor a mesma exigência',t=>{
  const {send}=harness(t)
  send('Não quero cadastro no aplicativo')
  assert(!send('Remove o login obrigatório').systemMessage)
  assert(send('Pode tornar o login obrigatório?').systemMessage)
})
test('Declarações naturais sobre internet, telemetria e dados locais',t=>{
  const {send}=harness(t)
  send('Não quero depender de internet')
  send('Não quero telemetria')
  send('Quero que os dados fiquem locais')
  for(const i of [0,1,4])assert(send(pairs[i][2]).systemMessage)
})

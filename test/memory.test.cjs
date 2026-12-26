'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {tmpdir}=require('node:os')
const {spawnSync}=require('node:child_process')
const {handle}=require('../plugins/pavlov/hooks/submit.cjs')
const {learn,extract,classify,manage}=require('../plugins/pavlov/hooks/memory.cjs')
const root=path.resolve(__dirname,'../plugins/pavlov')
const config=require('../plugins/pavlov/hooks/hooks.json')
const cwd=path.resolve('PROJETO_LARANJA'), other=path.resolve('outro')
const suggestion='Gera uma prévia em vídeo das oito versões do cartaz. Mostra o resultado em miniaturas.'
const final=(s=suggestion)=>'Entrega pronta.\n\n**Pavlov**\n\n> '+s
const submit=(turn_id,prompt='Refina o layout')=>({cwd,hook_event_name:'UserPromptSubmit',session_id:'chat-secreto',turn_id,prompt})
const stop=(turn_id,s)=>({cwd,hook_event_name:'Stop',session_id:'chat-secreto',turn_id,last_assistant_message:final(s)})
function temp(t){
  const dir=fs.mkdtempSync(path.join(tmpdir(),'pv-memory-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  return dir
}
const hint=r=>r.hookSpecificOutput?.additionalContext
function harness(t){
  const dir=temp(t)
  const run=(e,env={})=>handle(e,env,dir)
  const read=(folder=cwd)=>manage(folder,'status',dir)
  return {dir,run,read}
}
test('Apenas o bloco final único, sem exemplos e sem texto livre',()=>{
  assert.equal(extract(final()).kind,'visual')
  for(const s of [null,'','sem bloco',final()+'\nExtra',final()+'\n'+final(),'~~~\n'+final()+'\n~~~'])assert.equal(extract(s),null)
})
test('Aceite, edição, troca de direção e abstenções',()=>{
  const p=extract(final())
  const vote=q=>classify(p,q)?.outcome
  for(const q of ['Faz isso.. implementa essa memória local','Pode fazer','Do it',suggestion,'Implementa essa sugestão'])assert.equal(vote(q),'accepted',q)
  for(const q of ['Faz isso, mas só uma prévia','Mostra uma prévia do cartaz em vez do vídeo','Do it but only with one image',suggestion+' Mas só no celular'])assert.equal(vote(q),'adapted',q)
  assert.equal(vote('Corrige a cobrança duplicada no checkout'),'ignored')
  for(const q of ['Gostei','Ok','isso','Faz isso?','Não faz isso','Faz isso depois?','Agora não','Como funciona o vídeo','Pavlov, outra direção','explica o checkout','deixa pra depois'])assert.equal(vote(q),undefined,q)
  assert.equal(classify(extract('Quer publicar?\n'+'**Pavlov**\n> '+suggestion),'Faz isso'),null)
})
test('A sugestão muda o próximo contexto, outra conversa herda só o perfil da pasta',t=>{
  const {run,read,dir}=harness(t)
  const before=hint(run(submit('1','Faz isso')))
  assert.deepEqual(run(stop('1')),{})
  const after=hint(run(submit('2','Faz isso')))
  assert.notEqual(before,after)
  assert.match(after,/preview or visual/)
  assert.equal(hint(run({...submit('3','Faz isso'),session_id:'novo'})),after)
  assert.equal(hint(run({...submit('4','Faz isso'),cwd:other})),before)
  assert.equal(read().totals.accepted,1)
  assert.equal(read(other).totals.accepted,0)
  const disk=fs.readFileSync(path.join(dir,'memory-v1.json'),'utf8')
  for(const raw of ['PROJETO_LARANJA','chat-secreto','Faz isso','cartaz','vídeo','miniaturas','Entrega pronta'])assert(!disk.includes(raw) && !after.includes(raw))
  manage(cwd,'forget',dir)
  assert.equal(hint(run(submit('5','Faz isso'))),before)
})
test('Adaptação aprende a reduzir o escopo e identifica outro benefício',t=>{
  const {run,read}=harness(t)
  run(submit('1'));run(stop('1'))
  const reply=run(submit('2','Faz isso mas só automatiza uma etapa manual'))
  assert.match(hint(reply),/Reduce scope/)
  assert.match(hint(reply),/repeated manual step/)
  assert.equal(read().totals.adapted,1)
})
test('Ignorar uma vez ou não responder não vira rejeição',t=>{
  const {run,read}=harness(t)
  run(submit('0'))
  assert.equal(read().totals.ignored,0)
  for(let i=0;i<3;i++){
    run(stop(String(i)))
    const msg=hint(run(submit(String(i+1),'Corrige a cobrança duplicada do checkout')))
    assert.equal(msg.includes('Explore alternatives'),i===2)
  }
  assert.equal(read().totals.ignored,3)
})
test('Sem mistura de sessões, turnos atrasados, envios repetidos ou subagentes',t=>{
  const {run,read}=harness(t)
  run(submit('1'));run(stop('1'))
  run({...submit('2','Faz isso'),agent_id:'outro'})
  run({...submit('2','Faz isso'),session_id:'outro'})
  run({...submit('2','Faz isso'),cwd:other})
  assert.equal(read().totals.accepted,0)
  run(submit('2','Faz isso'));run(submit('2','Faz isso'))
  run(stop('1'));run({...stop('2'),agent_id:'outro'})
  run(submit('3','Faz isso'))
  assert.equal(read().totals.accepted,1)
})
test('Formato estrito, citação, opt-out e modo sem memória',t=>{
  const {run,dir,read}=harness(t)
  run(submit('0'),{PAVLOV_MEMORY:'off'});run(stop('0'),{PAVLOV_MODE:'off'})
  assert.deepEqual(fs.readdirSync(dir),[])
  for(const prompt of ['Faz isso sem Pavlov','Faz isso. Só JSON','> Faz isso','Pavlov, por que agora?']){
    run(submit('a'));run(stop('a'))
    run(submit('b',prompt));run(stop('b'))
    run(submit('c','Faz isso'))
  }
  assert.deepEqual(read().totals,{accepted:0,adapted:0,ignored:0})
})
test('Validade da sugestão e expiração dos sinais',t=>{
  const dir=temp(t), day=86400000, now=Date.now()
  const run=(event,d)=>learn(event,{eligible:true,reply:event.prompt,dir,now:now+d*day}).hint
  run(submit('1'),0);run(stop('1'),0)
  assert.equal(run(submit('2','Faz isso'),3),'')
  run(stop('2'),3)
  assert.match(run(submit('3','Faz isso'),4),/visual/)
  assert.equal(manage(cwd,'status',dir,now+35*day).totals.accepted,0)
})
test('Arquivo corrompido preserva a resposta e os dados existentes',t=>{
  const {dir,run}=harness(t)
  const file=path.join(dir,'memory-v1.json')
  fs.writeFileSync(file,'incompleto')
  assert.match(hint(run(submit('1'))),/Momentum\./)
  assert.equal(fs.readFileSync(file,'utf8'),'incompleto')
})
test('Comandos Windows reais em três processos com perfil temporário',t=>{
  const home=temp(t)
  function exec(e){
    const command=config.hooks[e.hook_event_name][0].hooks[0].commandWindows
    const r=spawnSync(process.execPath,['-e',command.match(/^node -e "(.*)"$/)[1]],{
      input:JSON.stringify(e),encoding:'utf8',timeout:3000,
      env:{...process.env,HOME:home,USERPROFILE:home,PLUGIN_ROOT:root,PAVLOV_MEMORY:'on',PAVLOV_MODE:'auto'}
    })
    assert.equal(r.status,0,r.stderr)
    return JSON.parse(r.stdout)
  }
  exec(submit('A'))
  assert.deepEqual(exec(stop('A')),{})
  assert.match(hint(exec(submit('B','Faz isso'))),/preview or visual/)
  assert(fs.existsSync(path.join(home,'.pavlov','memory-v1.json')))
})
test('Consulta natural não cria reação nem depende de acessar arquivos pelo modelo',t=>{
  const {run,read}=harness(t)
  run(submit('A'));run(stop('A','Cria uma memória local que aprenda com minhas preferências.'))
  assert.match(hint(run(submit('B','Faz isso'))),/observed user preference/)
  run(stop('B'))
  const status=hint(run(submit('C','Pavlov, o que tu aprendeu?')))
  assert.match(status,/accepted 1, adapted 0, possibly skipped 0/)
  assert.equal(read().totals.ignored,0)
})
test('Substituir um benefício não reforça o antigo',t=>{
  const {run}=harness(t)
  run(submit('A'));run(stop('A'))
  const result=hint(run(submit('B','Faz isso mas sem vídeo, automatiza o processo manual')))
  assert.match(result,/repeated manual step/)
  assert.doesNotMatch(result,/preview or visual/)
})
const {chooseFocus}=require('../plugins/pavlov/hooks/memory.cjs')
const discover=r=>Boolean(hint(r)?.includes('Discovery turn.'))
function warm(run,count=4){
  for(let i=0;i<count;i++){
    assert(!discover(run(submit('base'+i))))
    run(stop('base'+i))
  }
}
test('A taxa estimada pesa mais que o total de aceites e muda com o aprendizado',()=>{
  const now=Date.now()
  const votes=(kind,outcome,n)=>Array.from({length:n},()=>({kind,outcome,at:now}))
  const rows=[...votes('visual','accepted',2),...votes('verify','accepted',3),...votes('verify','ignored',17),...votes('connect','accepted',2),...votes('connect','ignored',4)]
  assert.equal(chooseFocus(rows,[],now),'verify')
  assert.equal(chooseFocus(rows,[{focus:'verify'}],now),'connect')
  assert.equal(chooseFocus([...rows,...votes('verify','accepted',30)],[],now),'connect')
})
test('Adaptação de troca diferencia o novo benefício do antigo',()=>{
  const rows=Array.from({length:3},()=>({kind:'automate',outcome:'adapted',target:'visual',replacing:true,at:100}))
  assert.equal(chooseFocus(rows,[],100),'automate')
})
test('Quatro sugestões comuns e uma descoberta por ciclo, com rotação',t=>{
  const {run,read}=harness(t)
  const turns=[],prompts=new Set()
  for(let i=1;i<=20;i++){
    const r=run(submit(String(i),'Segue em frente'))
    if(discover(r)){
      turns.push(i);prompts.add(hint(r))
      assert.equal(hint(run(submit(String(i),'Segue em frente'))),hint(r))
    }
    run(stop(String(i)));run(stop(String(i)))
  }
  assert.deepEqual(turns,[5,10,15,20])
  assert.equal(prompts.size,4)
  assert.deepEqual(read().discovery,{every:5,untilNext:5,attempts:4})
  assert.match(hint(run(submit('status','Pavlov, memória'))),/Discovery slots used: 4/)
})
test('A quinta explora uma categoria pouco aceita sem contradizer a orientação normal',t=>{
  const {run}=harness(t)
  const skip='Corrige a cobrança duplicada do checkout'
  const check='Valida os preços negativos na tabela e testa os limites.'
  run(submit('1'));run(stop('1'))
  run(submit('2','Faz isso'));run(stop('2'))
  run(submit('3','Faz isso'));run(stop('3',check))
  assert.match(hint(run(submit('4',skip))),/Prefer ideas that .*preview/)
  run(stop('4',check))
  const fifth=hint(run(submit('5',skip)))
  assert.match(fifth,/Discovery turn.*hidden failures/)
  assert.match(fifth,/familiar way to .*preview/)
  assert.doesNotMatch(fifth,/Prefer ideas|Explore alternatives/)
  run(stop('5',check))
  assert.match(hint(run(submit('6',skip))),/Prefer ideas that .*preview/)
})
test('Sem bloco, saída estrita, modo manual, consulta e pausa não gastam a descoberta',t=>{
  const {run,read}=harness(t)
  warm(run)
  for(const [text,env] of [['Só JSON'],['Sem Pavlov'],['Pavlov, memória'],['Pavlov, outra direção'],['Pavlov, menor versão'],['Pavlov, me surpreenda',{PAVLOV_MODE:'manual'}],['Gera uma capa',{PAVLOV_DISCOVERY:'off'}]]){
    assert(!discover(run(submit(text,text),env)))
    run(stop(text),env)
  }
  assert(discover(run(submit('empty'))))
  run({...stop('empty'),last_assistant_message:'Concluído.'})
  assert.equal(read().discovery.untilNext,1)
  assert(discover(run(submit('again'))))
})
test('A descoberta acompanha a pasta, não duplica em chats simultâneos e some ao esquecer',t=>{
  const {run,read,dir}=harness(t)
  warm(run)
  assert(!discover(run({...submit('A'),cwd:other})))
  assert(discover(run({...submit('B'),session_id:'B'})))
  assert(!discover(run({...submit('C'),session_id:'C'})))
  run({...stop('B'),session_id:'B'})
  assert.equal(read().discovery.attempts,1)
  manage(cwd,'forget',dir)
  assert.equal(read().discovery.untilNext,5)
  assert.equal(read().discovery.attempts,0)
})
test('Memória da v0.4 sem exibições segue válida e expira com o novo histórico',t=>{
  const {run,read,dir}=harness(t)
  const file=path.join(dir,'memory-v1.json')
  run(submit('x'));run(stop('x'));run(submit('y','Faz isso'))
  const db=JSON.parse(fs.readFileSync(file,'utf8'))
  delete db.shown
  fs.writeFileSync(file,JSON.stringify(db))
  warm(run)
  assert.equal(read().totals.accepted,1)
  assert.equal(read().discovery.untilNext,1)
  assert.equal(manage(cwd,'status',dir,Date.now()+31*86400000).discovery.untilNext,5)
})

'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {tmpdir}=require('node:os')
const {handle}=require('../plugins/pavlov/hooks/submit.cjs')
const {manage}=require('../plugins/pavlov/hooks/memory.cjs')
const {detect}=require('../plugins/pavlov/hooks/pollination.cjs')
const source=path.resolve('PROJETO_LARANJA'), target=path.resolve('azul')
const verified='Implementei idempotência e validei o reenvio no processamento.'
const problem='Corrige o pedido duplicado no duplo clique'
const marker='Optional technical analogy'
const block='\n\n**Pavlov**\n> Gera um vídeo das versões para o cliente PRIVADO99.'
function harness(t){
  const dir=fs.mkdtempSync(path.join(tmpdir(),'pv-catalog-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  const event=(cwd,turn_id)=>({cwd,turn_id,session_id:'mesmo-chat'})
  const send=(cwd=target,id='t',prompt=problem,env={})=>handle(
    {...event(cwd,id),hook_event_name:'UserPromptSubmit',prompt},env,dir
  ).hookSpecificOutput?.additionalContext||''
  const stop=(cwd,id,message,env={})=>handle(
    {...event(cwd,id),hook_event_name:'Stop',last_assistant_message:message},env,dir
  )
  const solve=(message=verified,env={})=>{
    send(source,'s','Ajusta o formulário',env)
    stop(source,'s',message,env)
  }
  const read=(cwd=source,action='status')=>manage(cwd,action,dir)
  const file=path.join(dir,'memory-v1.json')
  return {dir,send,stop,solve,read,file}
}
test('P15 · trocar código, dados, nomes, perfis e bloqueios da origem não altera um byte no contexto do destino',t=>{
  const a=harness(t),b=harness(t)
  const raw='PROJETO_LARANJA C:/confidencial/sku.txt contato@exemplo.com 123456 segredo'
  const baseline=a.send(target,'base')
  a.solve(raw+'\n'+verified+'\nPara animar a capa, ainda falta exportar cada imagem.'+block)
  a.send(source,'vote','Faz isso')
  b.send(path.resolve('origem-ALTERNATIVA'),'other','Ajusta o formulário')
  b.stop(path.resolve('origem-ALTERNATIVA'),'other','I implemented idempotency and verified the retry.\n~~~js\nconst segredo = 42\n~~~')
  const shared=a.send()
  assert(!baseline.includes(marker))
  assert.equal(shared,b.send())
  assert.match(shared,/Optional technical analogy.*Idempotency/)
  assert.equal(a.read().retro.pending,1)
  assert.equal(a.read().totals.accepted,1)
  for(const s of [...raw.split(' '),'PRIVADO99','exportar cada imagem','animar a capa','Prefer ideas','mesmo-chat'])assert(!shared.includes(s),s)
  const db=JSON.parse(fs.readFileSync(a.file))
  assert.deepEqual(Object.keys(db.patterns[0]).sort(),['at','folder','id'])
  assert.deepEqual(a.read(target).pollination.local,[])
  assert.deepEqual(a.read().pollination.local,['idempotency'])
})
test('Todos os padrões reconhecem resultados de implementação com validação',()=>{
  const examples=['idempotência','dry run','renderização isolada','snapshots','virtualização','debounce','cancelamento de requisições','invalidação de cache','validação incremental','fila persistente','checkpoints','gravação atômica']
  const learned=examples.flatMap(name=>detect('Implementei '+name+' e confirmei o resultado.'))
  assert.equal(new Set(learned).size,examples.length)
})
test('Sem aprendizado a partir de planos, negações, sugestões, falhas, dados citados ou código',()=>{
  assert.deepEqual(detect('Implementei idempotência.\nOs testes passaram.'),['idempotency'])
  for(const s of ['Implementei idempotência com sucesso.','Implementei idempotência e verifiquei.\nReverti o ajuste.', 'Vou implementar idempotência.','Implementei idempotência.', 'Implementei idempotência mas não validei.',
    'Implementei idempotência. Os testes passaram mas o serviço falhou.',
    'Exemplo:\n'+verified,'> '+verified,'~~~\n'+verified+'\n~~~','**Pavlov**\n> '+verified,
    'Concluído.\n**Pavlov**\n> '+verified,'Verified idempotency.','I implemented a new widget and verified it.'])assert.deepEqual(detect(s),[],s)
})
test('Exige pertinência local, evita a própria pasta e pula uma solução já implantada',t=>{
  const {send,solve,stop}=harness(t)
  solve()
  assert(!send(source,'own').includes(marker))
  assert(!send(target,'typo','Refina a tipografia').includes(marker))
  assert(!send(target,'same','Aplica idempotência nos webhooks').includes(marker))
  assert(send(target,'match','Os webhooks repetidos criam dois registros').includes(marker))
  stop(target,'match',verified)
  assert(!send(target,'again').includes(marker))
})
test('Uma condição local pode encontrar uma técnica sem promover uma retomada falsa',t=>{
  const {send,stop,solve,read}=harness(t)
  solve('Implementei renderização isolada e validei o resultado.')
  send(target,'block','Revisa o editor')
  stop(target,'block','Para criar um timelapse, ainda falta exportar cada quadro sem mudar a tela.')
  const context=send(target,'new','Revisa o editor')
  assert.match(context,/Offscreen rendering/)
  assert.match(context,/not proof of readiness/)
  assert.equal(read(target).retro.pending,1)
  assert(!send(target,'without','Revisa o editor',{PAVLOV_RETRO:'off'}).includes(marker))
})
test('Isolar retira técnicas, impede entrada e saída e sobrevive à limpeza',t=>{
  const {read,send,stop,solve}=harness(t)
  solve()
  assert(send().includes(marker))
  read(source,'isolate')
  assert(!send(target,'2').includes(marker))
  read(source,'forget')
  assert(read().pollination.isolated)
  solve()
  assert(!send(target,'3').includes(marker))
  read(source,'share')
  send(source,'old','Faz a alteração')
  stop(source,'old',verified)
  read(target,'isolate')
  assert(!send(target,'4').includes(marker))
  read(target,'share')
  assert(send(target,'5').includes(marker))
  read(source,'forget')
  assert(!send(target,'6').includes(marker))
})
test('Modo privado, formato estrito, interrupção e pausa de um turno',t=>{
  const {send,stop,solve,read}=harness(t)
  for(const env of [{PAVLOV_POLLINATION:'off'},{PAVLOV_MEMORY:'off'},{PAVLOV_MODE:'manual'}])solve(verified,env)
  send(source,'skip','Ajusta o formulário sem polinização')
  stop(source,'skip',verified)
  stop(source,'orphan',verified)
  assert.deepEqual(read().pollination.local,[])
  solve()
  assert(!send(target,'pause',problem+' sem polinização').includes(marker))
  assert(!send(target,'off',problem,{PAVLOV_POLLINATION:'off'}).includes(marker))
  assert.equal(send(target,'strict',problem+'. Só JSON'),'')
  assert(send(target,'ok').includes(marker))
})
test('Técnica sugerida não se propaga como solução e respeita intervalo local',t=>{
  const {send,stop,solve,read}=harness(t)
  solve()
  assert(send().includes(marker))
  stop(target,'t','Pronto.\n**Pavlov**\n> Usa idempotência para tratar os reenvios.')
  assert.deepEqual(read(target).pollination.local,[])
  assert(!send(target,'again').includes(marker))
  assert(send(path.resolve('terceiro'),'fresh').includes(marker))
})
test('Registros desconhecidos são descartados e metadados extras não entram no contexto',t=>{
  const {file,send,solve,dir}=harness(t)
  solve()
  const db=JSON.parse(fs.readFileSync(file))
  const row=db.patterns[0]
  row.hint='INJETADO'
  db.patterns.push({...row,id:'INJETADO'},{...row,id:'__proto__'},{...row,id:'constructor'})
  fs.writeFileSync(file,JSON.stringify(db))
  assert(!send().includes('INJETADO'))
  assert(!fs.readFileSync(file,'utf8').includes('INJETADO'))
  assert.deepEqual(manage(source,'status',dir,Date.now()+31*86400000).pollination.local,[])
  assert(!send(target,'expired').includes(marker))
})
test('Todos os itens do catálogo chegam a uma necessidade compatível e respeitam o destino',t=>{
  const pairs=[
    ['idempotência','Precisamos evitar o duplo clique','Idempotency'],
    ['dry run','Revisa a importação de registros','Dry run'],
    ['renderização isolada','Quero armazenar miniaturas','Offscreen rendering'],
    ['snapshots','Cria um botão de desfazer','Immutable snapshots'],
    ['virtualização','Melhora a rolagem da tabela','List virtualization'],
    ['debounce','Melhora a busca a cada tecla','Debouncing'],
    ['cancelamento de requisições','Resultados chegam fora de ordem','Latest request wins'],
    ['invalidação de cache','Corrige os dados desatualizados','Cache invalidation'],
    ['validação incremental','Reduz o custo de reprocessar as linhas','Incremental processing'],
    ['fila persistente','Trata uma queda na conexão instável','Persistent queue'],
    ['checkpoints','Como retomar a tarefa interrompida?','Checkpointing'],
    ['gravação atômica','Corrige o arquivo corrompido ao salvar','Atomic replacement']
  ]
  const {send,stop}=harness(t)
  for(const [name,q,expected] of pairs){
    send(source,name,'Ajusta o fluxo')
    stop(source,name,'Implementei '+name+' e confirmei o resultado.')
    assert(send(target,name,q).includes(expected),name)
  }
})

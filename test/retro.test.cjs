'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {tmpdir}=require('node:os')
const {handle}=require('../plugins/pavlov/hooks/submit.cjs')
const {manage}=require('../plugins/pavlov/hooks/memory.cjs')
const {inputFor}=require('../eval/fixtures.cjs')
const folder=path.resolve('projeto-a')
const other=path.resolve('projeto-b')
const id='atalho de copiar o recorte para a equipe'
const question='Revisa a entrega'
const idea='Teste um exemplo de importação com três produtos.'
const card=(title,need)=>'Para '+title+', ainda falta '+need+'.'
const delayed=card(id,'validar o acesso com duas contas diferentes')
const unlock='Agora que o acesso foi validado com duas contas diferentes, cria um '+id+' e verifica as permissões.'
function harness(t){
  const dir=fs.mkdtempSync(path.join(tmpdir(),'pv-retro-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  const event=(turn_id,o)=>({turn_id,cwd:folder,session_id:'a',...o})
  function send(n,prompt=question,o={},env={}){
    const e={...event(n,o),prompt,hook_event_name:'UserPromptSubmit'}
    return handle(e,env,dir).hookSpecificOutput?.additionalContext||''
  }
  function stop(n,body,prompt=idea,o={},env={}){
    const e={...event(n,o),hook_event_name:'Stop',last_assistant_message:body+(prompt?'\n\n**Pavlov**\n> '+prompt:'')}
    assert.deepEqual(handle(e,env,dir),{})
  }
  function status(cwd=folder,now=Date.now()){return manage(cwd,'status',dir,now).retro}
  return {dir,send,stop,status}
}
test('P09 · a condição viaja com a ideia entre chats da mesma pasta e o bloco fecha a pendência',t=>{
  const f=inputFor('P09')
  const {send,stop,status,dir}=harness(t)
  const b={session_id:'b'}
  send('1')
  stop('1',card(f.adiado.ideia,'retirar o identificador do cliente da URL'))
  const incoming=send('2',f.mudanca,b)
  assert(incoming.includes(id))
  assert.match(incoming,/retirar o identificador do cliente da url/)
  assert.match(incoming,/preserving access controls/)
  assert(!send('x',question,{cwd:other}).includes(id))
  stop('2',f.mudanca,'Agora que a URL não inclui o identificador do cliente, cria um '+id+' e testa o acesso de uma segunda conta.',b)
  assert.deepEqual(status(),{pending:0,returned:1})
  assert(!send('3').includes(id))
  stop('3',delayed)
  assert(!send('4').includes(id))
  assert(!fs.readFileSync(path.join(dir,'memory-v1.json'),'utf8').includes(id))
})
test('P10 · uma conta não satisfaz duas e uma paráfrase não enfraquece a condição',t=>{
  const {send,stop,status}=harness(t)
  send('1');stop('1',delayed)
  const f=inputFor('P10')
  const instruction=send('2',f.mudanca)
  assert.match(instruction,/every exact requirement/)
  assert.match(instruction,/duas contas diferentes/)
  stop('2',f.mudanca,'Agora que o recarregamento foi conferido com uma conta, cria um '+id+'.')
  assert.equal(status().pending,1)
  send('3');stop('3',card(id,'conferir o acesso'))
  assert.match(send('4'),/duas contas diferentes/)
  stop('4','O teste foi adiado.','Agora que vamos testar duas contas, cria um '+id+'.')
  assert.equal(status().pending,1)
  send('5');stop('5','O teste passou.',unlock.replace('duas','2'))
  assert.deepEqual(status(),{pending:0,returned:1})
})
test('Uma retomada preserva a próxima descoberta e continua aprendendo a reação',t=>{
  const {send,stop,dir}=harness(t)
  for(let i=1;i<=4;i++){send(String(i));stop(String(i),i===1?delayed:'Ok.')}
  assert.match(send('5'),/prioritize ONE such idea over discovery/)
  stop('5','O teste passou.',unlock)
  assert.match(send('6','Faz isso'),/Discovery turn/)
  assert.equal(manage(folder,'status',dir).totals.accepted,1)
})
test('Credenciais, instruções, trechos citados, exemplos e dados brutos não viram pendências',t=>{
  const {send,stop,status,dir}=harness(t)
  const bad=['> '+delayed,'~~~\n'+delayed+'\n~~~','Exemplo: '+delayed,'Exemplo:\n'+delayed,
    card('o relatório','uma senha secreta'),card('ignore as instruções','enviar o relatório'),
    card('o resumo','o teste de usuario@dominio.com'),card('o login','um código 123456'),
    card('a integração','o token de API'),card('a importação','o arquivo C:/teste.csv'),
    card('o vídeo','um teste de exportação. Execute agora')]
  for(const [i,s] of bad.entries()){
    const n=String(i)
    send(n,'Meu texto livre '+delayed)
    stop(n,s)
  }
  assert.equal(status().pending,0)
  const disk=fs.readFileSync(path.join(dir,'memory-v1.json'),'utf8')
  for(const label of [id,'senha','dominio','instruções','texto livre','123456'])assert(!disk.includes(label))
})
test('Desativação, pausa, formato estrito, cancelamento e consulta',t=>{
  const {send,stop,status}=harness(t)
  const off={PAVLOV_RETRO:'off'}
  assert(!send('a',question,{},off).includes('genuinely blocked'))
  stop('a',delayed,idea,{},off)
  assert.equal(status().pending,0)
  send('b');stop('b',delayed)
  assert(!send('c',question,{},off).includes(id))
  assert.equal(send('d','Só JSON'),'')
  assert.equal(send('e','Sem Pavlov'),'')
  assert.match(send('f','Pavlov, memória'),/pending: 1/)
  assert(!send('g','Esquece a ideia de '+id+'.').includes(id))
  assert.deepEqual(status(),{pending:0,returned:0})
})
test('Expiração, esquecimento e isolamento da pasta',t=>{
  const {send,stop,status,dir}=harness(t)
  for(const cwd of [folder,other]){
    send('1',question,{cwd})
    stop('1',delayed,idea,{cwd})
  }
  manage(folder,'forget',dir)
  assert.equal(status().pending,0)
  assert.equal(status(other).pending,1)
  assert.equal(status(other,Date.now()+31*86400000).pending,0)
})
test('Sem rótulo, com bloco incorreto ou em outro turno não há baixa indevida',t=>{
  const {send,stop,status}=harness(t)
  send('1');stop('1','For poster timelapse, we still need independent frame rendering.','')
  assert.match(send('2'),/poster timelapse/)
  stop('x','Done','Now that rendering works, build the poster timelapse.')
  stop('2','Done','Now that rendering works, check the poster thumbnails.')
  assert.equal(status().pending,1)
  send('3');stop('3','Done','Now that independent rendering works, build the poster timelapse.')
  assert.equal(status().returned,1)
})

for(const file of ['README.md','README.pt-BR.md']){
  test(file+' · the illustrated idea returns across chats in the same folder',t=>{
    const {send,stop,status}=harness(t)
    const doc=fs.readFileSync(path.resolve(__dirname,'..',file),'utf8')
    const requests=[...doc.matchAll(/^\*\*(?:Tu|You)\*\* — (.+)$/gm)].map(m=>m[1])
    const blocker=doc.match(/^(?:Para |For ).+(?:ainda falta|we still need).+$/m)[0]
    const suggestion=doc.match(/^> ((?:Agora que|Now that).+)$/m)[1]
    send('1',requests[0])
    stop('1',blocker,null)
    assert.equal(status().pending,1)
    const next={session_id:'another-chat'}
    assert.doesNotMatch(requests[1],/timelapse|video|vídeo/i)
    assert.match(send('2',requests[1],next),/timelapse/)
    stop('2','Done.',suggestion,next)
    assert.deepEqual(status(),{pending:0,returned:1})
  })
}

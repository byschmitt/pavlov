'use strict'

// Explicit smoke test. Never enroll trust, open a model turn or touch the normal
// Codex profile. Keep the two hook invocations in separate Node processes.
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const {spawnSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {ROOT,PLUGIN,VERSION}=require('./runtime.cjs')
const home=fs.mkdtempSync(path.join(os.tmpdir(),'pavlov clean install '))
const env={...process.env,CODEX_HOME:path.join(home,'codex'),PAVLOV_MEMORY:'on',
  PAVLOV_MODE:'auto',PAVLOV_MOMENTUM:'on',PAVLOV_GOALS:'on'}
function run(script,args=[],extra={}){
  const r=spawnSync(process.execPath,[script,...args],{cwd:ROOT,encoding:'utf8',env,timeout:90000,...extra})
  if(r.error)throw r.error
  assert.equal(r.status,0,r.stderr.slice(-500))
  return r.stdout
}
try{
  fs.mkdirSync(env.CODEX_HOME)
  for(let i=0;i<2;i++)run('install.cjs')
  const [name,market]=PLUGIN.split('@')
  const root=path.join(env.CODEX_HOME,'plugins','cache',market,name,VERSION)
  const hooks=JSON.parse(fs.readFileSync(path.join(root,'hooks','hooks.json'),'utf8')).hooks
  function event(type,turn,data){
    const command=hooks[type][0].hooks[0]
    const argv=process.platform==='win32'?['-e',command.commandWindows.match(/^node -e "(.*)"$/)[1]]:
      [path.join(root,'hooks','submit.cjs')]
    const input=JSON.stringify({hook_event_name:type,session_id:'fixture',turn_id:turn,cwd:home,...data})
    return JSON.parse(run(argv[0],argv.slice(1),{input,env:{...env,PLUGIN_ROOT:root,HOME:home,USERPROFILE:home}}))
  }
  const ask=(n,prompt)=>event('UserPromptSubmit',String(n),{prompt}).hookSpecificOutput?.additionalContext
  const stop=n=>event('Stop',String(n),{last_assistant_message:'Done.\n\n**Pavlov**\n> Compare the routes.'})
  assert.match(ask(1,'Review the options.'),/Momentum\./)
  stop(1)
  assert.match(ask(2,'Compare both routes.'),/Close the loop/)
  stop(2)
  assert.match(ask(3,'Prepare the release notes.'),/No new features/)
  assert.equal(ask(4,'Output only JSON.'),undefined)
  assert(fs.existsSync(path.join(home,'.pavlov','memory-v1.json')))
  console.log('Pavlov '+VERSION+' passed clean setup, reinstallation, both cached hooks, Momentum and strict output.')
}finally{
  fs.rmSync(home,{recursive:true,force:true,maxRetries:3})
}

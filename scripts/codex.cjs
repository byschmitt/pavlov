'use strict'

// Read-only harness for the installed Codex app-server. No calls from the plugin.
const { spawn } = require('node:child_process')
const { createInterface } = require('node:readline')
const {PLUGIN,command}=require('./runtime.cjs')

async function withCodex(cwd, run) {
  const [bin,args]=command(['app-server','--listen','stdio://'])
  const child = spawn(bin,args,{
    cwd, env:{...process.env,PAVLOV_MEMORY:'off'}, stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true
  })
  let seq = 0
  let receive = () => {}
  const pending = new Map()
  const send = msg => child.stdin.write(JSON.stringify(msg) + '\n')
  function request(method, params, timeout = 20000) {
    return new Promise((resolve, reject) => {
      const id = ++seq
      const timer = setTimeout(() => {
        pending.delete(id)
        reject(new Error('Sem resposta do Codex em ' + method))
      }, timeout)
      pending.set(id, {resolve, reject, timer})
      send({id, method, params})
    })
  }
  let onClose = () => {}
  function fail(err) {
    for (const p of pending.values()) {
      clearTimeout(p.timer)
      p.reject(err)
    }
    pending.clear()
    onClose(err)
  }
  child.on('error', fail)
  child.stdin.on('error', fail)
  child.on('exit', () => fail(new Error('Codex encerrou a conexão. Confira o acesso ao CODEX_HOME.')))
  const lines = createInterface({input: child.stdout})
  lines.on('line', line => {
    let msg
    try { msg = JSON.parse(line) } catch { return }
    if (msg.id != null && msg.method) {
      // The test runner never approves requests or supplies interactive input.
      send({id: msg.id, error:{code:-32601, message:'Approval unavailable in Pavlov tests'}})
      return
    }
    if (msg.method) return receive(msg.method, msg.params)
    const p = pending.get(msg.id)
    if (!p) return
    clearTimeout(p.timer)
    pending.delete(msg.id)
    if (msg.error) p.reject(new Error(msg.error.message))
    else p.resolve(msg.result)
  })
  try {
    await request('initialize', {clientInfo:{name:'pavlov-check',version:require('../package.json').version},capabilities:{experimentalApi:true}})
    send({method:'initialized'})
    return await run({request, listen(fn, error) { receive = fn; onClose = error }})
  } finally {
    lines.close()
    child.stdin.end()
    child.kill()
  }
}

async function inspect(client, cwd) {
  const hooks = await client.request('hooks/list', {cwds:[cwd]})
  const skills = await client.request('skills/list', {cwds:[cwd],forceReload:true})
  const hook = hooks.data.flatMap(x => x.hooks).find(h => h.pluginId === PLUGIN && h.eventName === 'userPromptSubmit')
  const stop = hooks.data.flatMap(x => x.hooks).find(h => h.pluginId === PLUGIN && h.eventName === 'stop')
  const skill = skills.data.flatMap(x => x.skills).find(s => s.pluginId === PLUGIN && s.enabled)
  return {hook, stop, skill, ready: Boolean(skill && [hook,stop].every(h=>h?.enabled && h.trustStatus==='trusted'))}
}

module.exports = {withCodex, inspect, PLUGIN}

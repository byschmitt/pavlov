'use strict'
const {PLUGIN} = require('../scripts/codex.cjs')
async function sample(client, cwd, source, id, prompt, blind = false) {
  const {thread} = await client.request('thread/start', {
    cwd, ephemeral:true, sandbox:'read-only', approvalPolicy:'never'
  })
  const results = {id, hook:null, text:'', tools:[]}
  const finished = new Promise((resolve,reject) => {
    client.listen((name, p) => {
      if (p?.threadId !== thread.id) return
      if (name==='hook/completed' && p.run?.sourcePath === source) {
        results.hook = {status:p.run.status, ms:p.run.durationMs}
      }
      if (name==='item/completed') {
        if (p.item.type==='agentMessage') results.text=p.item.text
        else if (/ToolCall|commandExecution|fileChange/.test(p.item.type)) results.tools.push(p.item.type)
      }
      if (name==='turn/completed') {
        if (p.turn.status !== 'completed') reject(new Error(p.turn.error?.message ?? p.turn.status))
        else resolve(results)
      }
    }, reject)
  })
  let timeout
  try {
    const turn = client.request('turn/start', {threadId:thread.id, ...(blind ? {disabledPluginIds:[PLUGIN]} : {}), input:[{type:'text',text:prompt,text_elements:[]}]})
    const [,result] = await Promise.race([
      Promise.all([turn,finished]),
      new Promise((_,reject) => {timeout=setTimeout(()=>reject(new Error('Tempo esgotado.')),120000)})
    ])
    return result
  } finally {
    clearTimeout(timeout)
    client.listen(()=>{},()=>{})
  }
}


module.exports = {sample}

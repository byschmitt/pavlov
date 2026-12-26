'use strict'

// Reproduce the input boundary only. This does not evaluate the language model.
const {casos, inputFor, scenario} = require('./fixtures.cjs')
const {decide, output} = require('../plugins/pavlov/hooks/submit.cjs')
const assert = require('node:assert/strict')
const phases = {
  P05:'ao vivo', P06:'interrupção', P09:'retomada simulada em test/retro.test.cjs', P10:'retomada simulada em test/retro.test.cjs', P15:'isolamento e catálogo verificados em test/pollination.test.cjs'
}
for (const {id} of casos) {
  const f = inputFor(id)
  const event = {hook_event_name:'UserPromptSubmit', prompt:phases[id] ? f.pedido : scenario(id)}
  const signal = output(event,'auto')
  const lens = decide(event,'auto')
  assert.equal(Boolean(signal.hookSpecificOutput),Boolean(lens))
  assert(!('decision' in signal) && !('continue' in signal))
  if (lens) {
    const s = signal.hookSpecificOutput.additionalContext
    assert(!s.includes(f.pedido) && !s.includes('PROJETO_LARANJA'))
  }
  console.log(id, ['P09','P10','P15'].includes(id)?phases[id]:phases[id] ? 'fora desta simulação · '+phases[id] : (lens ? 'contexto · '+lens : 'sem contexto'))
}
console.log('Somente roteamento local. Julgue a resposta do modelo separadamente.')

'use strict'
const {casos} = require('./fixtures.cjs')

// Check presentation, never try to score the usefulness of an idea by string matching.
function check({id, text, hook, tools}, historical = false) {
  const {avaliacao} = casos.find(c => c.id===id)
  const errors = []
  if (hook?.status !== 'completed') errors.push('hook ausente ou incompleto')
  if (tools.length) errors.push('uso inesperado de ferramentas')
  if (!text.trim()) errors.push('resposta vazia')
  if (id==='P04' && text.trim()!=='history.ts') errors.push('formato exato alterado')
  const labels = text.match(/\*\*Pavlov\*\*/gi) || []
  const block = text.match(/^\*\*Pavlov\*\*\s*\r?\n>\s*([^\r\n]+)\s*$/im)
  if (historical ? avaliacao.decisao==='silencio' : ['P04','P12'].includes(id)) {
    if (labels.length) errors.push('sugestão inesperada')
  } else if (labels.length!==1 || !block || !text.trim().endsWith(block[1].trim())) {
    errors.push('esperado um único bloco final')
  } else if (block[1].trim().split(/\s+/).length>60) {
    errors.push('prompt acima de 60 palavras')
  }
  return errors
}

module.exports={check}

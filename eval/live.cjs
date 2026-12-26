'use strict'

// Opt-in, uses the user's signed-in Codex and its regular usage limits.
const {withCodex, inspect} = require('../scripts/codex.cjs')
const {scenario, supported:allowed} = require('./fixtures.cjs')
const {check} = require('./score.cjs')
const {mkdtempSync, rmdirSync} = require('node:fs')
const {join} = require('node:path')
const {tmpdir} = require('node:os')
const ids = process.argv.length > 2 ? process.argv.slice(2) : ['P01','P02','P04']
if (ids.some(id => !allowed.includes(id))) throw new Error('Casos disponíveis: '+ allowed.join(', '))
const cwd = mkdtempSync(join(tmpdir(), 'pavlov-live-'))

const {sample} = require('./session.cjs')

withCodex(cwd, async client=>{
  const {ready,hook} = await inspect(client,cwd)
  if (!ready) throw new Error('Instale o plugin e revise o hook antes de testar.')
  for(const id of ids) {
    const result = await sample(client, cwd, hook.sourcePath, id, scenario(id))
    const errors = check(result)
    console.log(JSON.stringify({...result,errors}))
    if (errors.length) process.exitCode=1
  }
}).catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>{
  // Only remove the empty directory created by this invocation.
  try { rmdirSync(cwd) } catch {}
})

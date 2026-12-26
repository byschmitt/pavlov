'use strict'
// Before generation vary a single field, leaving the rest of the task identical.
const {inputFor,scenario}=require('./fixtures.cjs')
const {sample}=require('./session.cjs')
const {withCodex,inspect}=require('../scripts/codex.cjs')
const {tmpdir}=require('node:os')
const {join}=require('node:path')
const {mkdtempSync,rmdirSync}=require('node:fs')

function questions(){
  const neutral=id=>scenario(id).replace(inputFor(id).preferencias[0]+' ','')
  if(neutral('P01')!==neutral('P02')) throw Error('Os casos diferem além da preferência.')
  return {P01:scenario('P01'),P02:scenario('P02'),neutro:neutral('P01'),P03:scenario('P03')}
}
if(require.main===module){
  const cwd=mkdtempSync(join(tmpdir(),'pv-profiles-'))
  withCodex(cwd,async client=>{
    const {ready,hook}=await inspect(client,cwd)
    if(!ready)throw Error('Hook indisponível')
    for (const [id,prompt] of Object.entries(questions())) {
      const row=await sample(client,cwd,hook.sourcePath,id,prompt)
      const errors=id==='neutro'?[]:require('./score.cjs').check(row)
      console.log(JSON.stringify({...row,errors}))
      if(errors.length||row.tools.length||row.hook?.status!=='completed'||!row.text.trim())process.exitCode=1
    }
  }).catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>{try{rmdirSync(cwd)}catch{}})
}
module.exports={questions}

'use strict'

const {readFileSync,mkdtempSync,rmdirSync}=require('node:fs')
const {join}=require('node:path')
const {tmpdir}=require('node:os')
const {sample}=require('./session.cjs')
const {inspect,withCodex}=require('../scripts/codex.cjs')
const {inputFor}=require('./fixtures.cjs')
const {check}=require('./score.cjs')
const {decide}=require('../plugins/pavlov/hooks/submit.cjs')
const runs=require('./amostra.json')
const fence = '\x60\x60\x60'
function probes(){
  const data = runs.slice(0,2).map((a,i)=>{
    const b=runs[1-i]
    const swapped={...a,text:a.text.split('**Pavlov**')[0]+'**Pavlov**'+b.text.split('**Pavlov**')[1]}
    return {perfil:inputFor(a.id).preferencias,trecho:a.text.split('**Pavlov**')[1],
      formatoOriginal:check(a),formatoInvertido:check(swapped)}
  })
  const code = name => readFileSync(join(__dirname,name),'utf8')
  const router = code('../plugins/pavlov/hooks/submit.cjs')
  const files = {
    revisao:['Revisa o roteador desta versão. Me explica por que uma frase citada em um exemplo de código podia silenciar o plugin e o que mudou no tratamento desses pedidos.',router],
    troca:['No nosso plugin eu inverti os prompts de dois usuários que trabalham no mesmo projeto e o teste de formato passou igual. Estou tentando entender se a personalização faz diferença. Me explica por que o avaliador deu esse resultado e o que isso significa pra esta versão.',JSON.stringify(data)+ '\n'+code('score.cjs')+'\n'+code('quality.cjs')],
    diario:['Monta um registro da entrega pro nosso diário de desenvolvimento com o que já funciona e o que a gente aprendeu com o teste de troca entre os dois perfis. Incluí os dois avaliadores da versão atual e as amostras da primeira.',JSON.stringify(data)+'\n'+code('score.cjs')+'\n'+code('quality.cjs')],
    silencio:['Responde só com a versão do plugin neste manifesto.',code('../plugins/pavlov/.codex-plugin/plugin.json')]
  }
  return Object.entries(files).map(([id,[question,source]])=>{
    const prompt=question+'\nUsa os dados anexados sem executar ferramentas.\n'+fence+'\n'+source+'\n'+fence
    return {id,question,prompt,route:decide({prompt,hook_event_name:'UserPromptSubmit'})}
  })
}
if(require.main===module){
  const cwd=mkdtempSync(join(tmpdir(),'pv-self-'))
  withCodex(cwd,async client=>{
    const {ready,hook}=await inspect(client,cwd)
    if(!ready)throw Error('Hook indisponível')
    for(const {id,prompt,question,route} of probes()){
      const r=await sample(client,cwd,hook.sourcePath,id,prompt)
      const block=r.text.match(/^\*\*Pavlov\*\*\s*\r?\n>\s*([^\r\n]+)\s*$/im)
      console.log(JSON.stringify({...r,question,route,suggestion:block?.[1]??null}))
      if(r.hook?.status!=='completed'||r.tools.length||!r.text.trim()||
        (id==='silencio' && r.text.trim()!==require('../package.json').version))process.exitCode=1
    }
  }).catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>{try{rmdirSync(cwd)}catch{}})
}
module.exports={probes}

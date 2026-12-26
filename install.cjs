'use strict'

// Install only from the reviewed local checkout. Codex owns configuration,
// cache updates and hook trust. No downloads, shell pipelines or model calls.
const fs=require('node:fs')
const path=require('node:path')
const {ROOT,PLUGIN,VERSION,checkSource,verify,cli}=require('./scripts/runtime.cjs')

function sameRoot(value){
  if(!value || !fs.existsSync(value))return false
  return path.relative(fs.realpathSync(value),fs.realpathSync(ROOT))===''
}

function install(run=cli){
  checkSource()
  const name=PLUGIN.split('@')[1]
  const {marketplaces}=run(['plugin','marketplace','list','--json'])
  if(!Array.isArray(marketplaces))throw Error('Could not inspect local marketplaces.')
  const current=marketplaces.filter(m=>m.name===name)
  if(current.some(m=>!sameRoot(m.root)))
    throw Error('pavlov-local is already registered elsewhere. Update from the original directory or follow the relocation steps in README.md.')
  if(!current.length){
    const added=run(['plugin','marketplace','add','.','--json'])
    if(added.marketplaceName!==name || !sameRoot(added.installedRoot))
      throw Error('Unexpected marketplace source. Review codex plugin marketplace list --json.')
  }
  const result=run(['plugin','add',PLUGIN,'--json'])
  if(result.pluginId!==PLUGIN || result.version!==VERSION || !result.installedPath)
    throw Error('Codex did not return the expected plugin and version.')
  verify(result.installedPath)
}

if(require.main===module){
  try{
    install()
    console.log('Pavlov '+VERSION+' installed and verified. Keep this folder for updates.')
    console.log('In Codex, open /hooks. Review UserPromptSubmit and Stop from '+PLUGIN+' individually.')
    console.log('Start a new chat. Run node scripts/doctor.cjs to check activation.')
  }catch(error){
    console.error('Pavlov setup: '+error.message)
    process.exitCode=1
  }
}
module.exports={install}

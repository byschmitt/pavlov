'use strict'

const {withCodex, inspect}=require('./codex.cjs')
const {checkSource,verify,VERSION,PLUGIN}=require('./runtime.cjs')
const {dirname}=require('node:path')
const cwd=process.cwd()
const env=process.env
const enabled=name=>env['PAVLOV_'+name]!=='off'

withCodex(cwd,async client=>{
  checkSource()
  const {hook,stop,skill,ready}=await inspect(client,cwd)
  console.log(PLUGIN,VERSION)
  console.log('Skill:',skill?.name??'missing')
  for(const [name,item] of [['UserPromptSubmit',hook],['Stop',stop]]){
    console.log(name,item?.trustStatus??'missing',item?.enabled?'enabled':'disabled')
    if(item)verify(dirname(dirname(item.sourcePath)))
  }
  const mode=env.PAVLOV_MODE||'auto'
  console.log('Mode:',mode)
  console.log('Momentum:',enabled('MOMENTUM') && mode!=='off'?(enabled('MEMORY')?'adaptive':'current request only'):'off')
  const persistent=enabled('MEMORY') && mode==='auto'
  for(const name of ['MEMORY','GOALS','DISCOVERY','RETRO','POLLINATION']){
    console.log(name,persistent && enabled(name)?(name==='POLLINATION'?'on unless isolated':'on'):'off for automatic mode')
  }
  if(!ready || mode!=='auto'){
    console.error('Automatic mode is not ready. Check /hooks for '+PLUGIN+' and PAVLOV_MODE.')
    process.exitCode=1
  }else console.log('Ready. Both hooks are trusted and match the local source.')
}).catch(e=>{console.error(e.message);process.exitCode=1})

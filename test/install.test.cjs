'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const {install}=require('../install.cjs')
const {ROOT,SOURCE,PLUGIN,VERSION}=require('../scripts/runtime.cjs')

test('Clean checkout registers only the local marketplace and installs one plugin',()=>{
  const calls=[]
  install(args=>{
    calls.push(args)
    if(args[2]==='list')return {marketplaces:[]}
    if(args[1]==='marketplace')return {marketplaceName:'pavlov-local',installedRoot:ROOT}
    return {pluginId:PLUGIN,version:VERSION,installedPath:SOURCE}
  })
  assert.deepEqual(calls,[
    ['plugin','marketplace','list','--json'],
    ['plugin','marketplace','add','.','--json'],
    ['plugin','add',PLUGIN,'--json']
  ])
})
test('Update reuses the checkout, refuses conflicting roots and catches a stale cache',()=>{
  const current={marketplaces:[{name:'pavlov-local',root:ROOT}]}
  const installed={pluginId:PLUGIN,version:VERSION,installedPath:SOURCE}
  const calls=[]
  install(args=>{calls.push(args);return args[1]==='marketplace'?current:installed})
  assert.equal(calls.length,2)
  assert.throws(()=>install(()=>({marketplaces:[{name:'pavlov-local',root:SOURCE}]})),/already registered/)
  assert.throws(()=>install(args=>args[1]==='marketplace'?current:{...installed,version:'0.0.0'}),/expected plugin/)
  assert.throws(()=>install(args=>args[1]==='marketplace'?current:{...installed,installedPath:ROOT}),/ENOENT|differs/)
})

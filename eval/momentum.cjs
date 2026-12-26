'use strict'

// Small offline illustration of the actual local router. No model or real memory.
const {plan}=require('../plugins/pavlov/hooks/momentum.cjs')
const thread=[]
const requests=[
  'Explore ideas for the editor',
  'Choose the default workflow',
  'Implement the import flow',
  'Refine the navigation',
  'Review the options',
  'Compare the alternatives again',
  'Finish the package',
  'Prepare the release notes'
]
console.log('Pavlov Momentum · local routing demo\n')
for(const request of requests){
  const p=plan(request,thread)
  console.log(p.stage.padEnd(10),p.route.padEnd(13),request,p.stalled?'→ close the loop':'')
  thread.push(p)
}
console.log('\nOnly routing decisions are shown. Codex writes the actual suggestion during a conversation.')

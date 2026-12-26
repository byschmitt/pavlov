'use strict'

const fs=require('node:fs')
const path=require('node:path')
const {spawnSync}=require('node:child_process')

const ROOT=path.resolve(__dirname,'..')
const SOURCE=path.join(ROOT,'plugins','pavlov')
const PLUGIN='pavlov@pavlov-local'
const VERSION=require('../package.json').version
const files=[
  '.codex-plugin/plugin.json','skills/pavlov/SKILL.md','hooks/hooks.json',
  'hooks/submit.cjs','hooks/memory.cjs','hooks/goals.cjs','hooks/retro.cjs',
  'hooks/pollination.cjs','hooks/momentum.cjs'
]

function listFiles(root,dir=''){
  return fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(item=>{
    const rel=dir?dir+'/'+item.name:item.name
    if(item.isDirectory())return listFiles(root,rel)
    if(!item.isFile())throw Error('Unexpected non-file in plugin: '+rel)
    return [rel]
  })
}

function checkSource(){
  const manifest=require('../plugins/pavlov/.codex-plugin/plugin.json')
  const catalog=require('../.agents/plugins/marketplace.json')
  const entry=catalog.plugins[0]
  if(catalog.plugins.length!==1 || entry.name!==manifest.name || manifest.version!==VERSION ||
    manifest.name+'@'+catalog.name!==PLUGIN || path.resolve(ROOT,entry.source.path)!==SOURCE)
    throw Error('Plugin version or marketplace mismatch.')
  const actual=listFiles(SOURCE)
  if(actual.length!==files.length || !files.every(f=>actual.includes(f)))
    throw Error('Unexpected or missing files in plugins/pavlov. Use a clean release directory.')
}

function verify(installed){
  for(const name of files){
    const src=fs.readFileSync(path.resolve(SOURCE,name))
    if(!src.equals(fs.readFileSync(path.resolve(installed,name))))
      throw Error('Installed plugin differs from source: '+name)
  }
}

// Prefer the native executable. Some Windows installations only have an npm
// shim. In that case pass fixed CLI tokens, never paths or user input, to cmd.
function command(args){
  if(process.platform==='win32'){
    const probe=spawnSync('where.exe',['codex.exe'],{encoding:'utf8',windowsHide:true})
    if(probe.status!==0){
      if(!args.every(s=>/^[a-zA-Z0-9@._:/-]+$/.test(s)))throw Error('Invalid CLI argument')
      return [process.env.ComSpec||'cmd.exe',['/d','/c','codex.cmd',...args]]
    }
  }
  return ['codex',args]
}

function cli(args){
  const [bin,argv]=command(args)
  const run=spawnSync(bin,argv,{cwd:ROOT,windowsHide:true,encoding:'utf8',timeout:60000})
  if(run.error?.code==='ENOENT')throw Error('Install the Codex CLI and add it to PATH.')
  if(run.error)throw run.error
  if(run.status!==0)throw Error(run.stderr.trim()||'Codex CLI failed. Check codex plugin --help.')
  try{return JSON.parse(run.stdout)}catch{throw Error('Expected JSON from Codex. Check codex plugin --help.')}
}

module.exports={ROOT,SOURCE,PLUGIN,VERSION,files,checkSource,verify,cli,command}

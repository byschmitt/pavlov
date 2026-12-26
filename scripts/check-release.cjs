'use strict'

// Inspect only the public source tree. No hooks, Codex profile or model needed.
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const {ROOT,VERSION,files,checkSource}=require('./runtime.cjs')

function git(...args){
  return execFileSync('git',args,{cwd:ROOT,encoding:'utf8',windowsHide:true})
}

function inspect(){
  checkSource()
  if(!/^\d+\.\d+\.\d+$/.test(VERSION))throw Error('Expect a stable three-part package version.')
  const tracked=new Set()
  for(const entry of git('ls-files','--stage','-z').split('\0').filter(Boolean)){
    const [mode,file]=entry.split('\t')
    if(!/^100(644|755) [0-9a-f]+ 0$/.test(mode) || !file || !/^[a-zA-Z0-9./_-]+$/.test(file))
      throw Error('Unexpected file, symlink or unresolved conflict in Git index.')
    if(/(^|\/)(?:\.env[^/]*|\.codex|\.local-lab|\.pavlov|dist|node_modules|memory-v1\.json|auth\.json|config\.toml)(\/|$)|\.(?:key|pem|zip|log|tmp)$/i.test(file))
      throw Error('Local data in release: '+file)
    tracked.add(file)
  }
  for(const file of ['.agents/plugins/marketplace.json','.github/workflows/ci.yml','.gitattributes','.gitignore',
      'README.md','README.pt-BR.md','LICENSE','SECURITY.md','CONTRIBUTING.md','CHANGELOG.md',
      'package.json','install.cjs','scripts/runtime.cjs','scripts/doctor.cjs','scripts/codex.cjs',
      'scripts/check-release.cjs','scripts/check-install.cjs','scripts/memory.cjs','eval/casos.json',
      ...files.map(f=>'plugins/pavlov/'+f)]){
    if(!tracked.has(file))throw Error('Stage the missing release file: '+file)
  }

  for(const file of tracked){
    const src=path.join(ROOT,file)
    if(!fs.lstatSync(src).isFile())throw Error('Expected regular file: '+file)
    const text=fs.readFileSync(src,'utf8')
    if(/(?:[a-z]:[\\/]+users[\\/]+|\/(?:home|Users)\/)[^/\\\s]+[\\/]|-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|\b(?:ghp_|github_pat_|sk-(?:proj-)?)[\w-]{25,}/i.test(text))
      throw Error('Possible local path or secret. Inspect '+file)
    if(file.endsWith('.json'))JSON.parse(text)
    if(file.endsWith('.cjs'))new vm.Script(text,{filename:file})
    if(file.endsWith('.md')){
      for(const [,url] of text.matchAll(/\]\(([^)\s]+)\)/g)){
        if(/^(?:https?:|mailto:|#)/.test(url))continue
        const destination=path.posix.join(path.posix.dirname(file),url.split('#')[0])
        if(!tracked.has(destination) && ![...tracked].some(f=>f.startsWith(destination+'/')))
          throw Error('Missing link in '+file+': '+url)
      }
    }
  }
  const read=name=>fs.readFileSync(path.join(ROOT,name),'utf8')
  if(!read('CHANGELOG.md').includes('## '+VERSION+' ') ||
     require('../package.json').license!=='Apache-2.0' ||
     !/Apache License\s+Version 2\.0, January 2004/.test(read('LICENSE')))
    throw Error('Check changelog and license.')
  console.log('Pavlov '+VERSION+' · checked '+tracked.size+' tracked files, runtime, manifests, license and local links.')
}

function bundle(){
  if(git('status','--porcelain','--untracked-files=normal').trim())
    throw Error('Bundle from a clean commit. Review changes first.')
  const name='pavlov-'+VERSION
  const dir=path.join(ROOT,'dist')
  fs.mkdirSync(dir,{recursive:true})
  const file=path.join(dir,name+'.zip')
  git('archive','--format=zip','--prefix='+name+'/','--output='+file,'HEAD')
  const digest=createHash('sha256').update(fs.readFileSync(file)).digest('hex')
  fs.writeFileSync(file+'.sha256',digest+'  '+path.basename(file)+'\n')
  console.log('dist/'+name+'.zip · SHA-256 '+digest)
}

try{
  inspect()
  if(process.argv.includes('--bundle'))bundle()
}catch(error){
  console.error(error.message)
  process.exitCode=1
}

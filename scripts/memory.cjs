'use strict'
const {manage}=require('../plugins/pavlov/hooks/memory.cjs')
const {resolve}=require('node:path')
const [action='status',directory]=process.argv.slice(2)
if(action!=='status' && !directory)throw Error('Informe a pasta do projeto para modificar a memória.')
const cwd=resolve(directory||'.')
if(!require('node:fs').statSync(cwd).isDirectory())throw Error('Pasta inválida')
console.log('Pasta',cwd)
console.log(JSON.stringify(manage(cwd,action),null,2))

'use strict'

// Reactions use a fixed vocabulary. retro.cjs manages short blocker summaries.
const momentum=require('./momentum.cjs')
const goals=require('./goals.cjs')
const retro=require('./retro.cjs')
const pollination=require('./pollination.cjs')
const fs = require('node:fs')
const path = require('node:path')
const {homedir} = require('node:os')
const {createHash, randomBytes} = require('node:crypto')
const DAY = 86400000
const digest = value => createHash('sha256').update(value).digest('hex').slice(0,32)
const plain = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/\s+/g,' ').trim()
const kinds = {
  personalize: /\b(memoria|preferencias?|personaliz\w*|aprend\w*|habitos?|memory|preferences?|personali[sz]\w*|learn\w*)\b/g,
  automate: /\b(automat\w*|elimin\w*|simplific\w*|atalho\w*|sem precisar|sem eu|manual\w*|um clique|shortcut\w*|one click|simplify)\b/g,
  visual: /\b(visual\w*|video\w*|timelapse|png|gif|lado a lado|previa|preview|layout|miniatura\w*|animac\w*|side by side|thumbnail\w*)\b/g,
  verify: /\b(test\w*|compar\w*|simul\w*|valid\w*|medir|mede|falh\w*|erro\w*|measure|check|verify|failure\w*)\b/g,
  connect: /\b(integr\w*|combin\w*|conect\w*|aproveit\w*|reutiliz\w*|export\w*|import\w*|link\w*|connect\w*|reuse|feed)\b/g
}
const benefit = {
  personalize:'adapt a workflow to an observed user preference without assuming consent',
  automate:'remove a repeated manual step',
  visual:'make an outcome visible in a preview or visual comparison',
  verify:'make hidden failures visible and actionable in the workflow',
  connect:'reuse one existing output as input to another capability'
}
function category(text) {
  let best='other', score=0
  for (const [k,re] of Object.entries(kinds)) {
    const n=(text.match(re)||[]).length
    if(n>score){best=k; score=n}
  }
  return best
}
const common = new Set('para pelo pela isso essa esse quero pode vamos agora como faz fazer cria gera mostra antes depois cada com sem uma que dos das por implementa deixa usando onde tambem quando mais meu minha nossa nosso make this that with from into show just build create the and'.split(' '))
function marks(text,salt) {
  const tokens=(text.match(/[a-z]{4,}/g)||[]).filter(w=>!common.has(w))
  return [...new Set(tokens.map(w=>w.slice(0,6)))].slice(0,48).map(w=>digest(salt+w))
}
function extract(message) {
  if(typeof message!=='string') return null
  const m=message.trim().match(/^\*\*Pavlov\*\*[ \t]*\r?\n\s*>[ \t]+([^\r\n]{3,1200})$/im)
  if(!m || m.index+m[0].length!==message.trim().length || (message.match(/\*\*Pavlov\*\*/gi)||[]).length!==1) return null
  const body=message.trim().slice(0,m.index).trim()
  const text=plain(m[1])
  const salt=randomBytes(16).toString('hex')
  return {kind:category(text),salt,marks:marks(text,salt),ambiguous:/\?$|(?:posso|quer que eu|would you like|shall i)\b.{0,160}$/i.test(body)}
}

// A reaction is an inferred choice, never proof that an action was completed.
function classify(p,reply) {
  const q=plain(reply)
  if(!q || q.length>2000 || q.endsWith('?') || /^(?:(?:@|\$)?pavlov\b|por que|como |explica|o que |why |how |what )/.test(q)) return null
  const refused=/\b(nao (?:faz|faca|quero|implement\w*|vamos|use|gostei)|deixa pra|deixa para|depois vemos|agora nao|esquece|cancel\w*|do not|don.t|not now|skip it)\b/.test(q)
  if(refused || /\b(faz isso (depois|nao|mais tarde)|do it later|so uma pergunta)\b/.test(q))return null
  const direct=/^(?:(?:sim|ok|boa|beleza|legal|otimo|perfeito|gostei|bora|pode|yes|sure)[,!. ]+)*(?:(?:faz|faca) (?:isso|isto|essa|a sugestao)|manda (?:ver|bala)|implementa (?:isso|essa|a (?:ideia|sugestao))|vamos (?:nessa|com isso)|pode fazer|do (?:it|that)|go ahead|implement (?:it|that))\b/.test(q)
  const words=marks(q,p.salt)
  const hits=words.filter(w=>p.marks.includes(w)).length
  const related=hits>=2 && hits>=Math.min(words.length,p.marks.length)*0.45
  const action=/^(?:(?:agora|entao|quero que|please|now)[, ]+)*(?:adicion\w*|cria\w*|implement\w*|faz\w*|gera\w*|mostr\w*|mont\w*|troca\w*|ajust\w*|corrig\w*|revisa\w*|test\w*|compar\w*|automat\w*|integra\w*|export\w*|aproveit\w*|refin\w*|usa|liga|remove|build|create|fix|add|make|show|use|compare|run|change|update)\b/.test(q)
  const change=q.match(/\b(mas|porem|em vez|ao inves|so que|apenas|somente|so|sem|troca|menor|mais simples|no lugar|but|instead|only|without|except)\b/)
  const same=hits>=2 && hits===words.length && hits===p.marks.length
  if((direct && (!p.ambiguous || /\b(sugestao|pavlov)\b/.test(q))) || same || (related && (action || change))) {
    if(!same && (change || (related && !direct && hits<words.length))) {
      const part=change?q.slice(change.index):q
      const smaller=/\b(so|apenas|somente|menor|mais simples|only|smaller|simpler)\b/.test(part)
      const replacing=/\b(sem|without|em vez|ao inves|no lugar|instead|nao|troca)\b/.test(part)
      const target=replacing?category(part.split(/[,;]|\bpor\b/).slice(1).join(' ')):category(part)
      return {outcome:'adapted',target,smaller,replacing}
    }
    return {outcome:'accepted'}
  }
  if(!direct && action && !hits && words.length>=3 && p.marks.length>=3 && !/\b(isso|essa|esse|mesmo|it|that|this)\b/.test(q)) return {outcome:'ignored'}
  return null
}

function profile(rows,now) {
  const scores=Object.fromEntries(Object.keys(benefit).map(k=>[k,0]))
  const skip={...scores}
  let small=0
  for(const r of rows) {
    const weight=2**((r.at-now)/(10*DAY))
    if(r.outcome==='adapted'){
      if(r.smaller)small+=weight
      if(Object.hasOwn(scores,r.target)) scores[r.target]+=weight
      if(r.replacing)continue
    }
    if(!Object.hasOwn(scores,r.kind))continue
    if(r.outcome==='ignored')skip[r.kind]+=weight
    else scores[r.kind]+=weight*(r.outcome==='accepted'?1:0.4)
  }
  for(const k of Object.keys(scores)) scores[k]-=Math.max(0,skip[k]-1)*0.18
  const order=Object.keys(scores).sort((a,b)=>scores[b]-scores[a])
  const first=order[0],last=order.at(-1), notes=[]
  if(scores[first]>=0.3 && scores[first]-scores[order[1]]>0.15)notes.push('Prefer ideas that '+benefit[first]+'.')
  if(small>=0.65)notes.push('Reduce scope to one useful outcome.')
  if(scores[last]<-0.25)notes.push('Explore alternatives to ideas that '+benefit[last]+'.')
  return notes.length?' Tentative local patterns, only as a tie-breaker for Pavlov. Current instructions and novelty win. Never assume consent. '+notes.join(' '):''
}

// Count blocks the Stop hook actually saw. A missing block cannot spend a slot.
const PERIOD=5
function discoveryStatus(shown) {
  const recent=shown.slice(1-PERIOD)
  const last=recent.findLastIndex(r=>r.focus)
  const distance=recent.length-1-last
  return {every:PERIOD,untilNext:PERIOD-distance,attempts:shown.filter(r=>r.focus).length}
}

function chooseFocus(rows,shown,now) {
  // Symmetric prior, recency decay and weak negative evidence from topic changes.
  const stats=Object.keys(benefit).map(kind=>{
    let yes=1,total=2,seen=0
    for(const r of rows){
      const w=2**((r.at-now)/(10*DAY))
      if(r.kind===kind){
        if(r.outcome==='accepted'){yes+=w;total+=w}
        else if(r.outcome==='ignored')total+=0.5*w
        else if(r.outcome==='adapted'){
          if(!r.replacing)yes+=0.6*w
          total+=w
        }else continue
        seen++
      }else if(r.outcome==='adapted' && r.target===kind){
        yes+=w;total+=w;seen++
      }
    }
    const views=shown.filter(r=>r.kind===kind).length
    const lastTry=shown.findLastIndex(r=>r.focus===kind)
    return {kind,seen,rate:yes/total,views,lastTry}
  })
  const previous=shown.findLast(r=>r.focus)?.focus
  const allowed=stats.filter(s=>s.kind!==previous)
  const measured=stats.filter(s=>s.seen>=2)
  const best=Math.max(0.5,...measured.map(s=>s.rate))
  const low=allowed.filter(s=>s.seen>=2 && s.rate<best-0.01)
  if(low.length)return low.sort((a,b)=>a.rate-b.rate || a.lastTry-b.lastTry || a.views-b.views)[0].kind
  // No defensible low rate yet. Find a blind spot without calling it a dislike.
  return allowed.sort((a,b)=>a.views-b.views || a.lastTry-b.lastTry || a.seen-b.seen || a.rate-b.rate)[0].kind
}

function bridge(rows,focus,now) {
  // Use only clearly accepted benefits as an optional starting point.
  const strong=Object.keys(benefit).filter(k=>k!==focus).map(kind=>{
    const support=rows.filter(r=>r.kind===kind && r.outcome==='accepted')
      .reduce((sum,r)=>sum+2**((r.at-now)/(10*DAY)),0)
    return {kind,support}
  }).sort((a,b)=>b.support-a.support)
  if(strong[0].support<1.5 || strong[0].support-strong[1].support<0.2)return ''
  return ' If relevant, build on a familiar way to '+benefit[strong[0].kind]+' while keeping the new payoff central.'
}

function discoveryHint(focus,rows,now) {
  if(!Object.hasOwn(benefit,focus))return ''
  return ' Discovery turn. For the single Pavlov prompt try a fresh way to '+benefit[focus]+'.'+bridge(rows,focus,now)+
    ' Connect this unexpected angle to the current goal. Change the payoff or mechanism, not just wording. Respect refusals and constraints. If unsupported, choose a different grounded angle. Do not mention scores, label the mode or add another prompt.'
}

function project(cwd) {
  const name=path.resolve(cwd)
  return digest(process.platform==='win32'?name.toLowerCase():name)
}
function update(db,e,options) {
  const {eligible,reply,now,discovery,recall,exchange,motion}=options
  const folder=project(e.cwd), session=digest(folder+':'+e.session_id), turn=digest(e.turn_id)
  const old=db.sessions[session]
  const history=()=>db.rows.filter(r=>r.folder===folder)
  const shown=()=>db.shown.filter(r=>r.folder===folder)
  if(e.hook_event_name==='Stop') {
    if(!old || old.turn!==turn || old.finished)return {}
    old.finished=true
    const text=e.last_assistant_message
    old.pending=extract(text)
    const hasBlock=Boolean(old.pending)
    if(exchange)pollination.finish(db,old,text,hasBlock,now)
    const returned=recall && retro.finish(db,old,text,hasBlock,now)
    if(returned)delete old.focus
    if(motion)momentum.finish(db,old,session,text,hasBlock,now)
    if(hasBlock && old.automatic && !returned)db.shown.push({folder,at:now,kind:old.pending.kind,focus:old.focus})
    return {}
  }
  const q=plain(reply)
  const command=q.match(/^(?:@|\$)?pavlov(?::pavlov)?[, ]+(memoria|o que (?:tu |voce )?aprendeu|memory|ritmo|momentum|pace)[?.! ]*$/)
  if(eligible && command){
    const pace=' Estimated folder activity (data only): '+JSON.stringify(momentum.status(db,folder))
    if(['ritmo','momentum','pace'].includes(command[1])){
      return {review:{control:true,context:'Report Momentum status in the user language. Explain phase, pace and suggestion counts as estimates for this folder over up to 30 days. No tools or suggestion.'+(motion?pace:' Momentum history disabled.')}}
    }
    const rows=history()
    const counts=['accepted','adapted','ignored'].map(k=>rows.filter(r=>r.outcome===k).length)
    const info=discoveryStatus(shown())
    const cadence=discovery?' Discovery every '+PERIOD+' eligible automatic suggestions. Discovery slots used: '+info.attempts+'.':''
    const countsRetro=retro.status(db,folder)
    const summary=recall?' Blocked ideas pending: '+countsRetro.pending+'. Returned: '+countsRetro.returned+'.':''
    const technical=pollination.status(db,folder)
    const shared=exchange && !technical.isolated?' Technical pattern exchange enabled. Techniques recorded locally for this folder: '+technical.local.length+'.':' Technical pattern exchange disabled.'
    return {review:{control:true,context:shared+summary+cadence+(motion?pace:'')+
      ' Report these estimated reactions for this folder over up to 30 days: accepted '+counts[0]+', adapted '+counts[1]+', possibly skipped '+counts[2]+'. Explain any supplied tie-breaker as tentative. No transcript access. No tools, invented examples or suggestion.'+(profile(rows,now)||' No active preference.')}}
  }
  const spontaneous=!/^(?:@|\$)?pavlov(?::pavlov)?(?:[ ,:.!?-]|$)/.test(q)
  const automatic=discovery && spontaneous
  if(old?.turn!==turn) {
    if(eligible && old?.pending) {
      const result=classify(old.pending,reply)
      if(result)db.rows.push({folder,at:now,kind:old.pending.kind,...result})
    }
    delete db.sessions[session]
    if(eligible){
      const entry=db.sessions[session]={folder,turn,at:now,automatic}
      const views=shown()
      const busy=Object.values(db.sessions).some(s=>s.folder===folder && !s.finished && s.focus && now-s.at<600000)
      const due=automatic && !busy && discoveryStatus(views).untilNext===1
      if(motion && spontaneous)momentum.start(db,entry,session,reply,now,due)
      if(due && (!entry.motion || entry.motion.ready))entry.focus=chooseFocus(history(),views,now)
      if(recall && spontaneous)retro.start(db,entry,reply,now)
      if(exchange && spontaneous)pollination.start(db,entry,reply)
    }
  }
  if(!eligible)return {}
  const entry=db.sessions[session]
  const plan=motion?entry?.motion:null
  // Context that optimizes for novelty must not reopen release scope or a decision.
  const optional=!plan || plan.ready
  const preference=(automatic && discoveryHint(entry?.focus,history(),now)) || profile(history(),now)
  // A catalog technique can also be the concrete fix that ends a review loop.
  const analogy=optional || (plan.stalled && !plan.guard && plan.pace!=='careful' && !['finish','launch'].includes(plan.stage))
  const hint=(optional?preference:'')+(exchange && analogy?pollination.context(db,entry):'')+
    (recall?retro.context(db,entry):'')
  return {hint,motion:plan}
}
const base=path.join(homedir(),'.pavlov')
function transaction(dir,now,fn) {
  fs.mkdirSync(dir,{recursive:true,mode:0o700})
  if(fs.lstatSync(dir).isSymbolicLink())throw Error('Diretório inválido')
  const lock=path.join(dir,'memory.lock'), file=path.join(dir,'memory-v1.json')
  const tmp=path.join(dir,'memory-'+randomBytes(8).toString('hex')+'.tmp')
  for(let i=0;;i++){
    try {fs.mkdirSync(lock);break} catch(err) {
      if(err.code!=='EEXIST' || i>=20)throw err
      try {
        if(Date.now()-fs.statSync(lock).mtimeMs>30000){fs.rmdirSync(lock);continue}
      } catch(race){if(race.code==='ENOENT')continue;throw race}
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,10)
    }
  }
  try {
    let db={version:1,rows:[],sessions:{}}
    if(fs.existsSync(file)){
      const stat=fs.lstatSync(file)
      if(!stat.isFile() || stat.size>2*1024*1024)throw Error('Arquivo inválido')
      db=JSON.parse(fs.readFileSync(file,'utf8'))
    }
    if(db.version!==1 || !Array.isArray(db.rows) || !db.sessions || typeof db.sessions!=='object' || Array.isArray(db.sessions))throw Error('Formato inválido')
    // A concurrent process may have acquired the lock after this one's clock sample.
    db.rows=db.rows.filter(r=>r.at>now-30*DAY && r.at<=now+3000)
    db.sessions=Object.fromEntries(Object.entries(db.sessions).filter(([,s])=>s.at>now-2*DAY && s.at<=now+3000))
    db.shown=(db.shown??[]).filter(r=>r.at>now-30*DAY && r.at<=now+3000)
    momentum.prune(db,now)
    goals.prune(db,now)
    retro.prune(db,now)
    pollination.prune(db,now)
    const result=fn(db)
    db.shown=db.shown.slice(-2000)
    db.rows=db.rows.slice(-2000)
    db.sessions=Object.fromEntries(Object.entries(db.sessions).slice(-200))
    fs.writeFileSync(tmp,JSON.stringify(db),{mode:0o600,flag:'wx'})
    fs.renameSync(tmp,file)
    return result
  } finally {
    try{fs.unlinkSync(tmp)}catch{}
    fs.rmdirSync(lock)
  }
}
function learn(e,options) {
  if(!e || e.agent_id || !['Stop','UserPromptSubmit'].includes(e.hook_event_name) ||
    ![e.cwd,e.session_id,e.turn_id].every(v=>typeof v==='string' && v.length>0) || !path.isAbsolute(e.cwd))return {}
  const {eligible,reply,check,dir=base,now=Date.now()}=options
  try{
    return transaction(dir,now,db=>{
      const review=check && eligible && e.hook_event_name==='UserPromptSubmit'?
        goals.inspect(db,project(e.cwd),reply,now):{}
      if(review.control)return {review}
      return {review,...update(db,e,{...options,now})}
    })
  }
  catch{return {}} // Memory errors must never block work.
}
function manage(cwd,action='status',dir=base,now=Date.now()) {
  const folder=project(cwd)
  if(!['status','forget','isolate','share'].includes(action))throw Error('Use status, forget, isolate ou share')
  return transaction(dir,now,db=>{
    pollination.control(db,folder,action)
    if(action==='forget'){
      goals.forget(db,folder)
      retro.forget(db,folder)
      db.moves=db.moves.filter(r=>r.folder!==folder)
      db.rows=db.rows.filter(r=>r.folder!==folder)
      db.shown=db.shown.filter(r=>r.folder!==folder)
      for(const [id,s] of Object.entries(db.sessions))if(s.folder===folder)delete db.sessions[id]
    }
    const rows=db.rows.filter(r=>r.folder===folder)
    const totals={accepted:0,adapted:0,ignored:0}
    const byKind={}
    for(const kind of [...Object.keys(benefit),'other']){
      const counts={accepted:0,adapted:0,ignored:0}
      for(const r of rows)if(r.kind===kind && Object.hasOwn(counts,r.outcome)){
        counts[r.outcome]++
        totals[r.outcome]++
      }
      if(Object.values(counts).some(Boolean))byKind[kind]=counts
    }
    return {totals,byKind,momentum:momentum.status(db,folder),goals:goals.list(db,folder),pollination:pollination.status(db,folder),retro:retro.status(db,folder),discovery:discoveryStatus(db.shown.filter(r=>r.folder===folder)),hint:profile(rows,now).trim()}
  })
}
module.exports={extract,classify,learn,manage,profile,chooseFocus}

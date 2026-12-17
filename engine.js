import {PGlite} from './pg/index.js'
import {seed,cases} from './course.js'
const db=new PGlite()
const normalize=x=>x===null?null:typeof x==='number'||typeof x==='bigint'||typeof x==='string'&&/^-?\d+(\.\d+)?$/.test(x)?Number(Number(x).toPrecision(12)):x
const rows=(res,sort)=>{let a=res.rows.map(r=>JSON.stringify(r.map(normalize)));return sort?a.sort():a}
export async function check(i,sql){
let out=[]
try{
if(!/^(select|with)\b/i.test(sql.replace(/--[^\n]*/g,'').trim()))throw Error('Start with SELECT or WITH. Run one read-only query at a time.')
for(let t=0;t<3;t++){
await db.exec('BEGIN;'+seed(t))
try{
let q=s=>db.query(s,[],{rowMode:'array'})
let ref=await q(cases[i][3]),user=await q(sql)
let cols=r=>r.fields.map(f=>f.name),same=JSON.stringify(cols(user))===JSON.stringify(cols(ref)),eq=s=>JSON.stringify(rows(user,s))===JSON.stringify(rows(ref,s))
let error=!same?'Expected columns in this order: '+cols(ref).join(', ')+'. Use AS for aliases.':user.rows.length!==ref.rows.length?'Expected '+ref.rows.length+' rows, got '+user.rows.length+'.':!eq(true)?'The values or repeated rows differ.':cases[i][7]&&!eq(false)?'Check your sort order and tie breaker.':''
out.push({error,actual:user.rows.slice(0,60),cols:cols(user),expected:ref.rows,fields:cols(ref)})
}finally{await db.exec('ROLLBACK')}
}
return {out}
}catch(e){return {error:e.message+' '+(e.hint||'')}}
}
if(typeof self!=='undefined'){self.onmessage=async e=>self.postMessage(await check(...e.data));db.waitReady.then(()=>self.postMessage('ready'))}

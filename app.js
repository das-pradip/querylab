import {schema,data,cases,seed} from './course.js'
const $=s=>document.getElementById(s),esc=x=>String(x??'NULL').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=x=>x?'<i data-lucide="'+x+'"></i>':'',btn=(label,fn,ic='',cls='',title='')=>`<button class="${cls}" onclick="${fn}" ${title?'title="'+title+'" aria-label="'+title+'"':''}>${icon(ic)}${label}</button>`,tabs=(items,sel,fn)=>items.map(([l,i],j)=>btn(l,fn+'('+j+')',i,j===sel?'active':'')).join('')
let s=JSON.parse(localStorage.getItem('ql21')||'{"log":{},"day":0}'),i=s.day,page=0,left=0,right=0,res,busy=false,worker,timeout
const save=()=>localStorage.setItem('ql21',JSON.stringify(s)),log=(n=i)=>s.log[n]??={},done=()=>cases.slice(0,21).filter((_,n)=>log(n).ok).length,day=n=>'Day '+String(n+1).padStart(2,'0'),mock=()=>i>=21,pass=()=>res?.out?.every(x=>!x.error),names=['Sample data','NULLs & boundaries','Duplicates & ties']
function init(){
worker=new Worker('engine.js',{type:'module'})
worker.onmessage=e=>{if(e.data==='ready')return
if($('sql').value!==submitted){clearTimeout(timeout);busy=false;$('run').disabled=false;$('run').innerHTML=runLabel;icons();return}
clearTimeout(timeout);busy=false;res=e.data
let a=log();a.runs=(a.runs||0)+1
if(pass()){a.weak=false;if(!mock())a.ok=true;else a.passed=a.draft}
else {a.weak=true;a.misses=(a.misses||0)+1}
save();right=res.out&&!pass()?1:0;output();$('run').disabled=false;$('run').innerHTML=runLabel;icons();if(!mock())$('progress').innerHTML=progress()
}
worker.onerror=()=>{if(busy)failed()}
}
function failed(){clearTimeout(timeout);worker.terminate();busy=false;res={error:'PostgreSQL did not respond. Try a simpler query or reload the page.'};init();render()}
init()
const progress=()=>`<div class="row"><span>Course progress</span><b>${done()} / 21 days</b></div><div class="segments">${cases.slice(0,21).map((_,n)=>'<i class="'+(log(n).ok?'done':n===s.day?'now':'')+'"></i>').join('')}</div>`
function go(p,n){
if(busy){clearTimeout(timeout);worker.terminate();busy=false;init()}
page=p;i=n??s.day;if(i<21)s.day=i
left=right=0;res=null;save();render();scrollTo(0,0)}
function render(){
$('nav').innerHTML=tabs([['Practice','book-open'],['Learning path','map'],['Review','chart-no-axes-column'],['Interviews','messages-square']],mock()?3:page,'go')
if(page)return list()
let [title,topic]=cases[i],a=log()
$('main').innerHTML=`<div class="row title"><div><div class="meta"><span class="pill">${mock()?'Mock interview':day(i)+' of 21'}</span> ${mock()?topic:'BFSI &nbsp; / &nbsp; '+topic}</div><h1>${title}${mock()?'':'<span class="pill easy">'+(i<7?'Easy':i<15?'Medium':'Hard')+'</span>'}</h1></div>${mock()?'<b id="clock"></b>':'<div class="progress" id="progress">'+progress()+'</div>'}</div>
<div class="grid"><section class="card" id="challenge"></section><div class="right"><section class="card editor" id="editor"><div class="row efile"><span>${icon('file-code-2')}query.sql</span><span>${btn('','resetQuery()','rotate-ccw','','Clear query')}${btn('','expand()','maximize-2','','Toggle full screen')}</span></div>
<div class="editorarea"><div class="gutter" id="numbers"></div><textarea id="sql" aria-label="SQL query" spellcheck="false" autocapitalize="off" wrap="off" placeholder="-- Write your SQL query here...">${esc(a.draft||'')}</textarea></div>
<div class="row foot"><span>${icon('database')}PostgreSQL</span><button class="primary run" id="run" onclick="run()">${runLabel}</button></div></section>
<section class="card output" aria-live="polite" id="output"></section></div></div>
<div class="row bottom">${btn(mock()?'Interviews':'Learning path',mock()?'go(3)':'go(1)','map')}<small>Progress saved in this browser</small>${mock()?btn('Finish interview','finish()','check','outline'):btn(i===20?'Review progress':'Next day',i===20?'go(2)':'go(0,'+(i+1)+')','', 'outline')}</div>`
challenge();output();icons();tick()
const q=$('sql')
q.oninput=()=>{log().draft=q.value;save();lines();if(res){res=null;right=0;output();icons()}}
q.onscroll=()=>$('numbers').scrollTop=q.scrollTop
q.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run()}if(e.key==='Tab'){e.preventDefault();q.setRangeText('  ',q.selectionStart,q.selectionEnd,'end');q.oninput()}}
lines()
}
function lines(){$('numbers').innerHTML=$('sql').value.split('\n').map((_,j)=>j+1).join('<br>');$('sql').onscroll()}
function expand(){$('editor').classList.toggle('expanded');$('sql').focus()}
document.onkeydown=e=>{if(e.key==='Escape')$('editor')?.classList.remove('expanded')}
function resetQuery(){if($('sql').value&&confirm('Clear this query?')){$('sql').value='';$('sql').oninput()}}
let submitted
const runLabel=icon('play')+'Run query <small>Ctrl + Enter</small>'
function run(){
if(busy)return
if($('editor').classList.contains('expanded'))expand()
if(mock()&&!log().clarified){choose(0);$('ask')?.focus();return}
if(!$('sql').value.trim()){$('sql').focus();res={error:'Write a query in the editor first.'};output();icons();return}
submitted=$('sql').value;busy=true;$('run').disabled=true;$('run').textContent='Running…';worker.postMessage([i,$('sql').value]);timeout=setTimeout(failed,25000)
}
function table(cols,rows){return '<div class="scroll"><table><thead><tr>'+cols.map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+(['SUCCESS','FAILED','PENDING'].includes(x)?'<span class="status '+x.toLowerCase()+'">'+x+'</span>':x==null?'<em class="muted">NULL</em>':esc(x instanceof Date?x.toISOString().slice(0,10):x))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function sample(k,t=0,full=false){
let r=data(t)[k],cols=schema[k].split(', ').map(c=>c.split(' ')[0])
let indices=full||k==='customers'?[...cols.keys()]:i===0?[0,2,3,4]:[0,1,2,3,4,5]
return `<div class="tabletop">${icon('table-2')}${k}<small>${r.length} rows</small></div>`+table(indices.map(j=>cols[j]),r.map(row=>indices.map(j=>row[j])))
}
function choose(j){left=j;challenge();icons()}
const fold=(label,ic,body,cls='')=>`<details class="${cls}"><summary>${icon(ic)}${label}${icon('chevron-down')}</summary>${body}</details>`
const examples=[
"SELECT channel FROM payments WHERE amount < 2000",
"SELECT payment_id FROM payments ORDER BY payment_id DESC LIMIT 2",
"SELECT * FROM payments WHERE amount IS NULL",
"SELECT CASE WHEN amount = 0 THEN 'Zero' ELSE 'Other' END AS label FROM payments",
"SELECT AVG(payment_id) AS mean_id FROM payments",
"SELECT city, COUNT(*) FROM customers GROUP BY city",
"SELECT city FROM customers GROUP BY city HAVING COUNT(*) > 1",
"SELECT COUNT(*) FILTER (WHERE amount = 0) FROM payments",
"SELECT COUNT(DISTINCT city) FROM customers",
"SELECT city, amount FROM payments JOIN customers USING (customer_id)",
"SELECT c.city, p.status FROM customers c LEFT JOIN payments p ON c.customer_id=p.customer_id",
"SELECT * FROM customers c WHERE NOT EXISTS (SELECT 1 FROM payments p WHERE c.customer_id=p.customer_id)",
"SELECT * FROM payments WHERE amount = (SELECT MAX(amount) FROM payments)",
"SELECT * FROM payments WHERE paid_on >= DATE '2026-01-02'",
"WITH big AS (SELECT * FROM payments WHERE amount > 7000) SELECT COUNT(*) FROM big",
"SELECT ROW_NUMBER() OVER (PARTITION BY channel ORDER BY amount) FROM payments",
"SELECT DENSE_RANK() OVER (ORDER BY amount) FROM payments",
"SELECT AVG(amount) OVER (ORDER BY payment_id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) FROM payments",
"SELECT LAG(status) OVER (ORDER BY payment_id) FROM payments",
"SELECT city, MIN(customer_id) FROM customers GROUP BY city",
"SELECT 100.0 * SUM(amount) / NULLIF(COUNT(amount), 0) FROM payments"]
function challenge(){
let [,topic,p,,hint,pred,ans]=cases[i],a=log()
let html='<div class="coach"><span class="bot">'+icon('bot')+'</span>'+(mock()?'Interviewer':'SQL Coach')+'</div><p class="prompt">'+(i===0?'Find all <strong>successful payments</strong> with an amount greater than <strong>₹5,000</strong>. Return <code>payment_id</code>, <code>amount</code> and <code>status</code>.':p)+'</p>'
if(mock())html+=a.clarified?'<div class="bubble mine">'+esc(a.ask)+'</div><div class="bubble">'+pred+'</div>':'<p class="muted">Ask about the output, grouping or edge cases before running SQL.</p><textarea class="notes" id="ask" placeholder="What should one row represent?"></textarea>'+btn('Ask interviewer','askReq()','message-circle','outline')
html+=sample('payments')+([9,10,11,20].includes(i)?sample('customers'):'')
if(!mock())html+=fold(a.pred?'Prediction correct':'Predict the result',a.pred?'check':'brain','<p>'+pred+'</p><form class="row" onsubmit="event.preventDefault();predict()"><input id="answer" aria-label="Predicted result" placeholder="Your prediction" required value="'+(a.pred?ans:'')+'"><button class="primary">Check</button></form><div id="reply" aria-live="polite"></div>','predict')+fold('Get a hint','lightbulb',hint+'<p>Try this pattern on a different question.</p><pre>'+esc(examples[i])+'</pre>','hint')+fold('Explain your approach','message-circle','<p>Describe the output, your logic and one edge case. Say it aloud, then compare after running.</p>'+notes())
else html+=notes()
if(left===1)html=Object.keys(schema).map(k=>'<h3>'+k+'</h3>'+table(['Column','Type'],schema[k].split(', ').map(x=>x.split(' ')))+sample(k,0,true)).join('<br>')+'<p>Join on customer_id. Each payment_id identifies one attempt. Amounts are in INR.</p>'
$('challenge').innerHTML='<div class="tabs">'+tabs([['Challenge','clipboard-list'],['Schema','database']],left,'choose')+'</div><div class="pad">'+html+'</div>'
}
function notes(){return '<textarea aria-label="Explain your query" class="notes" oninput="note(this.value)" placeholder="Explain your choices and edge cases…">'+esc(log().note||'')+'</textarea>'}
function note(v){log().note=v;save()}
function askReq(){let a=log();a.ask=$('ask').value.trim();if(!a.ask){$('ask').focus();return}a.clarified=true;save();choose(0)}
function predict(){
let v=$('answer').value.trim().replace(/[,₹%]/g,''),c=cases[i],ok=v.toLowerCase()===c[6].toLowerCase()
if(ok)log().pred=true;else log().weak=true
save();$('reply').innerHTML='<div class="bubble mine">'+esc(v)+'</div><div class="bubble">'+(ok?'Correct. '+c[4]:'Try again. '+c[4])+'</div>'
}
function switchOut(j){right=j;output();icons()}
function output(){
let [,,,sql,hint]=cases[i],a=log(),body=''
if(right===1){
body=names.map((name,t)=>{
let z=res?.out?.[t]
return fold(name+' · '+(z?z.error?'Failed':'Passed':'Preview'),z&&!z.error?'check':'flask-conical',(z?.error?'<div class="badge fail">'+esc(z.error)+' '+hint+'</div><b>Your output</b>'+table(z.cols,z.actual)+'<b>Expected</b>'+table(z.fields,z.expected):'')+'<p>'+['Original inputs.','Includes missing amounts and statuses, a zero and an exact threshold.','Repeated business records with separate IDs, equal amounts and changed values.'][t]+'</p>'+sample('payments',t,true)+sample('customers',t))
}).join('')
if(res?.out)body=body.replace('<details class=""><summary>'+icon('flask-conical'),'<details open class=""><summary>'+icon('flask-conical'))
}else if(res?.error)body='<div class="badge fail">'+esc(res.error)+'</div><p>'+hint+'</p>'
else if(res?.out){
let z=res.out[0]
body='<div class="badge '+(pass()?'pass':'fail')+'">'+(pass()?'All 3 tests passed. '+(mock()?'Explain your choices to finish.':'Day complete!'):esc(z.error||'Sample passed. Check the other test cases.'))+'</div>'+table(z.cols,z.actual)+'<p>'+hint+'</p>'
}else body='<div class="center"><div class="emptyicon">'+icon('terminal')+'</div><h3>Query results will appear here</h3><small>Run your query to see the output and feedback.</small></div>'
if(res&&!mock())body+=fold('Reference solution','code-xml','<pre>'+esc(sql)+'</pre>'+hint)
$('output').innerHTML='<div class="tabs">'+tabs([['Results','terminal'],['Test cases <span class="pill">3</span>','flask-conical']],right,'switchOut')+'</div>'+(res||right?'<div class="pad">'+body+'</div>':body)
}
function list(){
let title=['','Learning path','Review','Interviews'][page],desc=['','21 days of PostgreSQL • Choose any day or resume your practice.','Missed predictions and failed queries return here until you pass all three tests.','15 minutes per case. Clarify the output, write SQL, test it and explain your choices.'][page]
let html='<div class="title row"><div><h1>'+title+'</h1><p class="muted">'+desc+'</p></div><div class="progress">'+progress()+'</div></div>'
if(page===2)html+='<div class="card pad">'+cases.slice(0,21).filter((_,n)=>log(n).pred).length+' / 21 predictions correct &nbsp; · &nbsp; '+cases.filter((_,n)=>log(n).weak).length+' topics to revisit &nbsp; · &nbsp; '+cases.slice(21).filter((_,n)=>log(n+21).ok).length+' / 3 interviews passed</div>'
let last='',items=''
cases.forEach(([title,topic],n)=>{
let a=log(n)
if(page===1&&n>=21||page===2&&!a.weak||page===3&&n<21)return
let group=page===1?['Week 1 · Foundations','Week 2 · Analytics & joins','Week 3 · Advanced SQL'][Math.floor(n/7)]:''
if(group!==last)items+='<h2>'+group+'</h2>'
last=group
items+=`<button class="card item" onclick="${n>=21?'start('+n+')':'go(0,'+n+')'}"><span class="pill">${n>=21?'15 min':day(n)}</span><span><strong>${title}</strong><small>${topic} ${a.misses?' · '+a.misses+' missed runs':''} ${n>=21&&a.report?' · Last score '+a.report:''}</small></span><span class="muted">${a.weak?'Review':a.ok?'Passed':a.start||a.draft?'Resume':''}</span>${icon(a.ok?'check':'chevron-right')}</button>`
})
$('main').innerHTML=html+'<div class="list">'+(items||'<div class="card center">No weak topics yet.'+btn('Continue practice','go(0)','book-open','primary')+'</div>')+'</div>';icons()
}
function show(title,body){$('modal').innerHTML='<div class="row"><h2>'+title+'</h2>'+btn('','modal.close()','x','','Close')+'</div>'+body;icons();$('modal').showModal()}
function start(n){let a=log(n)
show(cases[n][1]+' interview','<p>'+cases[n][2]+'</p><p>The timer keeps running when you leave. You can finish after time expires. Your score records the three SQL tests. Compare your explanation with the rubric yourself.</p><div class="split">'+(a.start?btn('Resume','modal.close();go(0,'+n+')','','outline'):'')+btn(a.start?'Restart from blank':'Start interview','fresh('+n+')','timer','primary')+'</div>')}
function fresh(n){let a=log(n);s.log[n]={start:Date.now(),report:a.report,ok:a.ok,weak:a.weak};$('modal').close();go(0,n)}
function tick(){if(!$('clock'))return;let sec=Math.max(0,900-Math.floor((Date.now()-log().start)/1000));$('clock').textContent=sec?Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+' remaining':'Time up · overtime'}
setInterval(tick,1000)
function finish(){
let a=log()
if(!a.clarified||!res?.out||!(a.note||'').trim()){show('Before finishing','<p>Clarify the request, run your current query successfully and add your explanation below the table.</p>');choose(0);return}
let n=res.out.filter(x=>!x.error).length;a.report=n+'/3 · '+Math.ceil((Date.now()-a.start)/60000)+' min';a.ok=n===3;delete a.start;save()
let html='<p>'+cases[i][5]+'</p><b>Your explanation</b><p>'+esc(a.note)+'</p><b>Self-check</b><p>Did you name the output grain, explain the denominator or filters and test duplicates and missing data?</p>'+cases[i][4]+'<pre>'+esc(cases[i][3])+'</pre>'
go(3);show('SQL score · '+a.report,html)}
function setup(){
show('Windows 11 & VS Code','<p>Practise here without installing anything. To repeat '+(mock()?'this case':day(i))+' locally, use a disposable PostgreSQL practice database.</p><ol><li>Install <a href="https://www.postgresql.org/download/windows/" target="_blank">PostgreSQL for Windows</a> with command-line tools. Remember the port and password.</li><li>Download the script and open it in VS Code. Edit the practice query at the bottom and save with Ctrl + S.</li><li>Open the integrated PowerShell terminal in the file’s folder. Run these commands once per session, skipping createdb if the database already exists.</li></ol><pre>$bin = (Get-ChildItem "C:\\Program Files\\PostgreSQL\\*\\bin\\psql.exe" | Select-Object -Last 1).DirectoryName\n& "$bin\\createdb.exe" -U postgres querylab\n& "$bin\\psql.exe" -U postgres -d querylab -f .\\practice.sql</pre><p>Repeat the last command after each change. Tables are temporary. Paste your query back here to check all tests.</p>'+btn('Download practice.sql','download()','download','primary'))}
function download(){let a=document.createElement('a');a.download='practice.sql';a.href=URL.createObjectURL(new Blob(['-- '+cases[i][2]+'\n'+seed(0)+'\n\n-- Your query\n'+(log().draft||'SELECT * FROM payments;')]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
Object.assign(window,{setup,go,choose,expand,resetQuery,run,predict,note,switchOut,start,fresh,askReq,finish,download})
render()

'use strict';
const $=i=>document.getElementById(i), NS='http://www.w3.org/2000/svg';
const el=(t,p={},...k)=>{const e=document.createElement(t);Object.assign(e,p);e.append(...k);return e};
const sv=(t,a,txt)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;return e};
// Each project gives its own names in performance/charts.json. Without one, the name in the data is shown.
let TESTS={},config={};
const NAMES={cpu_core_pct:['CPU','% of one core'],private_mib:['Memory','MiB'],zip_bytes:['Download','MB, compressed',1e-6],installed_bytes:['Installed','MB',1e-6]};
const measure=m=>{const[t,u,k]=config.measures?.[m]||NAMES[m]||[m,'',1];return{t,u,k:k||1}}, num=v=>v>=30?v.toFixed(0):v.toFixed(1);
let all=[],tests=[],pcs=[],on=new Set,pcOn=new Set,open=null,view='time',A='pair',B=null;
const pcName=m=>`${m.cpu.replace(/ \d+-Core Processor/,'')}${m.gpu&&m.gpu!==m.cpu?' · '+m.gpu:''}`, color=d=>`var(--c${pcs.indexOf(d.machine.id)%4})`;
const commit=b=>b.commit?b.commit.slice(0,8):b.engine;
const day=d=>new Date(d.started_at).toLocaleDateString('en',{day:'numeric',month:'short',year:'numeric'});
const get=(d,q,side='head')=>{const t=d.tests.find(t=>t.subtype===q.test),r=t?.results?.[q.m];if(!r)return null;const k=q.k;return{mid:r[side]*k,all:(t.samples?.[side]?.[q.m]||[]).map(v=>v*k),version:t.version,r}};
const charts=()=>tests.filter(t=>on.has(t)).flatMap(test=>[...new Set(all.flatMap(d=>Object.keys(d.tests.find(t=>t.subtype===test)?.results||{})))].map(m=>({test,m,...measure(m)})));
function axis(box,W,H,L,R,T,B,max){box.replaceChildren();box.setAttribute('viewBox',`0 0 ${W} ${H}`);const y=v=>T+(H-T-B)*(1-v/max),raw=max/3,g=10**Math.floor(Math.log10(raw)),nice=[1,2,5,10].map(n=>n*g).find(n=>n>=raw);
 for(let v=0;v<max;v+=nice)box.append(sv('line',{x1:L,x2:W-R+8,y1:y(v),y2:y(v),stroke:'var(--line)'}),sv('text',{x:L-6,y:y(v)+4,'text-anchor':'end'},+v.toFixed(2)));return y}
function line(box,q){
 const W=box.clientWidth,H=230,L=38,R=44,B=30,T=22,pts=all.filter(d=>pcOn.has(d.machine.id)).map(d=>{const g=get(d,q);return g&&{d,x:+new Date(d.started_at),mid:g.mid,lo:Math.min(g.mid,...g.all),hi:Math.max(g.mid,...g.all),v:g.version}}).filter(Boolean);
 if(!pts.length){box.replaceChildren(sv('text',{x:W/2,y:H/2,'text-anchor':'middle'},'Not measured on these computers'));return}
 const xs=pts.map(p=>p.x),a=Math.min(...xs),z=Math.max(...xs),y=axis(box,W,H,L,R,T,B,Math.max(1,...pts.map(p=>p.hi))*1.08),x=t=>z===a?(L+W-R)/2:L+14+(W-L-R-14)*(t-a)/(z-a);
 const ends=[];
 pcs.filter(i=>pcOn.has(i)).forEach(id=>{const mine=pts.filter(p=>p.d.machine.id===id);if(!mine.length)return;const c=color(mine[0].d),runs=[];
  mine.forEach((p,i)=>i&&mine[i-1].v===p.v?runs.at(-1).push(p):runs.push([p]));
  runs.forEach(n=>{if(n.length<2)return;box.append(sv('path',{d:'M'+n.map(p=>`${x(p.x)},${y(p.hi)}`).join('L')+'L'+[...n].reverse().map(p=>`${x(p.x)},${y(p.lo)}`).join('L')+'Z',fill:c,'fill-opacity':.14}),sv('path',{d:'M'+n.map(p=>`${x(p.x)},${y(p.mid)}`).join('L'),fill:'none',stroke:c,'stroke-width':2,'stroke-linejoin':'round'}))});
  mine.forEach(p=>box.append(sv('circle',{cx:x(p.x),cy:y(p.mid),r:p.d===open?7:4.5,fill:p.v?c:'var(--card)',stroke:p.v?'var(--card)':c,'stroke-width':2})));
  const e=mine.at(-1);ends.push({x:x(e.x),y:y(e.mid),t:num(e.mid)})});
 const right=Math.max(...ends.map(e=>e.x));ends.forEach(e=>{e.at=e.x;if(right-e.x<40)e.x=right});ends.sort((p,q)=>p.y-q.y).forEach((e,i)=>{if(i&&e.y-ends[i-1].y<15&&Math.abs(e.x-ends[i-1].x)<40)e.y=ends[i-1].y+15;box.append(sv('text',{class:'v',x:e.x+11,y:e.y+5},e.t))});
 const sel=pts.find(p=>p.d===open);if(sel&&!ends.some(e=>e.at===x(sel.x)))box.append(sv('text',{class:'v',x:Math.min(W-60,Math.max(L+24,x(sel.x))),y:y(sel.hi)-9,'text-anchor':'middle'},num(sel.mid)));
 const f=t=>new Date(t).toLocaleDateString('en',{day:'numeric',month:'short',...(z-a>3e10&&{year:'2-digit'})});box.append(sv('text',{x:x(a),y:H-8,'text-anchor':z===a?'middle':'start'},f(a)));if(f(z)!==f(a))box.append(sv('text',{x:W-R+8,y:H-8,'text-anchor':'end'},f(z)));
 const hit=sv('rect',{class:'hit',x:L,y:0,width:W-L,height:H-B,tabindex:0,role:'slider','aria-label':q.t+': session','aria-valuetext':open&&sel?`${day(open)}: ${num(sel.mid)} ${q.u}`:''});
 const near=v=>{const b=box.getBoundingClientRect(),far=p=>Math.hypot(x(p.x)-(v.clientX-b.left),(y(p.mid)-(v.clientY-b.top))*.35);return pts.reduce((m,p)=>far(p)<far(m)?p:m)};
 hit.onclick=v=>{open=near(v).d;draw()};hit.onpointermove=v=>{if(v.pointerType==='mouse'){const p=near(v);if(p.d!==open){open=p.d;draw()}}};
 hit.onkeydown=v=>{const s={ArrowLeft:-1,ArrowRight:1}[v.key];if(!s)return;v.preventDefault();const i=pts.findIndex(p=>p.d===open);open=pts[Math.max(0,Math.min(pts.length-1,i+s))].d;const k=[...$('grid').querySelectorAll('svg')].indexOf(box);draw();$('grid').querySelectorAll('svg')[k].querySelector('.hit').focus()};
 box.append(hit)}
const other=()=>A==='pair'?null:all[A];
const sides=q=>[other()?get(other(),q):get(B,q,'base'),get(B,q)];
function strip(box,q){const W=box.clientWidth,H=230,L=38,[o,n]=sides(q);
 if(!o||!n){box.replaceChildren(sv('text',{x:W/2,y:H/2,'text-anchor':'middle'},'Not measured in both'));return}
 const y=axis(box,W,H,L,8,16,30,Math.max(1,o.mid,n.mid,...o.all,...n.all)*1.08);
 [[o,.28,'var(--old)','against'],[n,.72,'var(--new)','version']].forEach(([s,f,c,name])=>{const x=L+(W-L)*f;s.all.forEach((v,j)=>box.append(sv('circle',{cx:x+((j%5)-2)*7,cy:y(v),r:4,fill:c,'fill-opacity':.45})));box.append(sv('rect',{x:x-24,y:y(s.mid)-1.5,width:48,height:3,rx:1.5,fill:c}),sv('text',{class:'v',x:x+32,y:y(s.mid)+5},num(s.mid)),sv('text',{x,y:H-8,'text-anchor':'middle'},name))})}
const say=v=>v==='worse'?'▲ worse':v==='better'?'▼ better':v?'= no difference we can see':'not judged';
function table(rows){const t=el('table'),h=el('tr');['','Against','Version','Change','Result'].forEach(x=>h.append(el('th',{textContent:x})));t.append(h);rows.forEach(r=>{const tr=el('tr');r.forEach(x=>tr.append(el('td',{textContent:x})));t.append(tr)});return el('div',{className:'scroll'},t)}
const title=q=>`${q.t}${q.test==='package'?'':' · '+(TESTS[q.test]||q.test)}`;
function facts(d){const c=d.conditions,m=d.machine,dl=el('dl');[['Version',commit(d.builds.head)+' · '+d.builds.head.engine],['Against',commit(d.builds.base)+' · '+d.builds.base.engine],['Issue',d.issue?'#'+d.issue:'—'],['Computer',`${m.cpu}, ${m.gpu||'no card'}, ${m.memory_gib} GiB, ${m.os} ${m.os_version}`],['Conditions',[c.power_source&&(c.power_source==='ac'?'plugged in':'on battery'),c.power_plan&&'power plan: '+c.power_plan,c.refresh_hz&&c.refresh_hz+' Hz',c.open_windows!=null&&c.open_windows+' windows open'].filter(Boolean).join(' · ')],['Notes',d.notes||'—']].forEach(([k,v])=>dl.append(el('dt',{textContent:k}),el('dd',{textContent:v})));return dl}
function draw(){
 const time=view==='time',list=charts();$('time').setAttribute('aria-pressed',time);$('two').setAttribute('aria-pressed',!time);$('pcs').hidden=$('traits').hidden=!time;$('picks').hidden=time;
 const key=list.map(q=>q.test+q.m).join();if($('grid').dataset.k!==key){$('grid').dataset.k=key;$('grid').replaceChildren(...list.map(q=>el('figure',{},el('h2',{textContent:title(q)}),el('figcaption',{textContent:q.u}),sv('svg',{role:'group','aria-label':title(q)}))))}
 [...$('grid').querySelectorAll('svg')].forEach((s,i)=>(time?line:strip)(s,list[i]));
 $('how').textContent=time?'Lower is better. The line is the middle sample of each session, and the band goes from the lowest to the highest. Tap a point to see it below.':'Lower is better. Each dot is a sample, and the bar is the middle one.';
 const d=time?open:B,o=other(),rows=list.map(q=>{const[a,b]=time?[get(d,q,'base'),get(d,q)]:sides(q);if(!a||!b)return null;const p=(b.mid/a.mid-1)*100;return[title(q),num(a.mid),num(b.mid),(p>0?'+':'')+p.toFixed(1)+'%',!b.version||!a.version?'first test, not comparable':a.version!==b.version?'the test changed, not comparable':time||!o?say(b.r.verdict):q.test==='package'?say(p>=1?'worse':p<=-1?'better':'same'):o.machine.id!==d.machine.id?'not comparable':'a hint, not a verdict']}).filter(Boolean);
 $('one').replaceChildren(el('h2',{textContent:d.reason}),el('span',{className:'soft',textContent:day(d)}),table(rows),facts(d));
 if(!time){const f=$('fair');if(!o)f.textContent='Measured one right after the other, so the result can be trusted.';
  else if(o.machine.id!==B.machine.id)f.textContent='Two different computers: only sizes can be compared.';
  else{f.textContent='Measured on different days, so other things changed too: take it as a hint. ';if(config.compare&&o.builds.head.commit&&B.builds.head.commit)f.append('To be sure, measure both together: ',el('code',{textContent:config.compare.replace('{base}',commit(o.builds.head)).replace('{head}',commit(B.builds.head))}))}}
 const last=[...all].reverse().find(x=>pcOn.has(x.machine.id)&&x.builds.head.commit)||d;
 $('now').replaceChildren(...list.map(q=>{const g=get(last,q);return g&&el('div',{},el('span',{textContent:title(q)}),el('b',{textContent:num(g.mid)}),el('span',{textContent:q.u}))}).filter(Boolean));
 $('sub').textContent=`${all.length} sessions. Latest version: ${commit(last.builds.head)}, ${day(last)}, on ${pcName(last.machine)}.`}
function chips(box,ids,set,label,tint){box.replaceChildren(box.firstElementChild,...ids.map((id,i)=>{const b=el('button',{type:'button'});if(tint){b.style.setProperty('--c',`var(--c${pcs.indexOf(id)%4})`);b.append(el('i'))}b.append(label(id));b.setAttribute('aria-pressed',set.has(id));b.onclick=()=>{if(set.has(id)&&set.size===1)return;set.has(id)?set.delete(id):set.add(id);b.setAttribute('aria-pressed',set.has(id));if(!pcOn.has(open.machine.id))open=[...all].reverse().find(d=>pcOn.has(d.machine.id));draw()};return b}))}
// What a computer can be chosen by. Only what differs between the computers is offered.
const OS={windows:'Windows',macos:'macOS',linux:'Linux'};
const brand=t=>/nvidia|geforce/i.test(t)?'NVIDIA':/amd|radeon/i.test(t)?'AMD':/intel/i.test(t)?'Intel':/apple|\bM\d/i.test(t)?'Apple':t||'No card';
const TRAITS=[['System',m=>OS[m.os]||m.os],['System version',m=>`${OS[m.os]||m.os} ${m.os_version}`],['Processor',m=>brand(m.cpu)],['Type',m=>m.arch],['Cores',m=>m.cores],['Memory',m=>m.memory_gib+' GiB'],['Graphics',m=>brand(m.gpu)],['Kind',m=>m.virtual?'Virtual':'Real']];
const machine=id=>all.find(d=>d.machine.id===id).machine;
function traits(){const picks=TRAITS.map(([name,of])=>{const v=[...new Set(pcs.map(i=>String(of(machine(i)))))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));if(v.length<2)return null;
  const s=el('select',{},el('option',{value:'',textContent:'All'}),...v.map(x=>el('option',{value:x,textContent:x})));s.onchange=narrow;return{name,of,s}}).filter(Boolean);
 function narrow(){const ids=pcs.filter(i=>picks.every(p=>!p.s.value||String(p.of(machine(i)))===p.s.value));pcOn=new Set(ids);chips($('pcs'),ids,pcOn,i=>pcName(machine(i)),true);if(!ids.length)$('pcs').append(el('span',{className:'soft',textContent:'No computer is like that.'}));if(!pcOn.has(open.machine.id))open=[...all].reverse().find(d=>pcOn.has(d.machine.id))||open;draw()}
 const labels=picks.map(p=>el('label',{},p.name,p.s)),rest=labels.slice(1);$('traits').replaceChildren(...labels.slice(0,1),...(rest.length?[el('details',{},el('summary',{textContent:'More filters'}),el('div',{className:'traits'},...rest))]:[]))}
function start(data){all=[...data].sort((a,b)=>a.started_at<b.started_at?-1:1);tests=[...new Set(all.flatMap(d=>d.tests.map(t=>t.subtype)))];pcs=[...new Set(all.map(d=>d.machine.id))];
 on=new Set(tests.filter(t=>config.show?.includes(t)));if(!on.size)on=new Set(tests.slice(0,2));delete $('grid').dataset.k;pcOn=new Set(pcs);open=B=all.at(-1);A='pair';
 chips($('tests'),tests,on,t=>TESTS[t]||t,false);chips($('pcs'),pcs,pcOn,i=>pcName(machine(i)),true);traits();
 const opts=()=>all.map((d,i)=>el('option',{value:i,textContent:`${day(d)} · ${d.reason}${pcs.length>1?' · '+pcName(d.machine):''}`})).reverse();
 $('b').replaceChildren(...opts());$('b').value=all.length-1;$('a').replaceChildren(el('option',{value:'pair',textContent:'The version it was measured beside'}),...opts());$('a').value='pair';draw()}
$('time').onclick=()=>{view='time';draw()};$('two').onclick=()=>{view='two';B=open;$('b').value=all.indexOf(B);draw()};
$('b').onchange=e=>{B=open=all[e.target.value];draw()};$('a').onchange=e=>{A=e.target.value==='pair'?'pair':+e.target.value;draw()};
let width=innerWidth;addEventListener('resize',()=>{if(innerWidth!==width){width=innerWidth;if(!$('charts').hidden)draw()}});

// Projects and keys stay in this browser. The key is sent to api.github.com and nowhere else: see the policy in index.html.
const STORE='performance-charts', read=()=>{try{return JSON.parse(localStorage.getItem(STORE))||{}}catch{return{}}}, write=v=>localStorage.setItem(STORE,JSON.stringify(v));
async function ask(repo,key,path,raw){
 let r;try{r=await fetch(`https://api.github.com/repos/${repo}/${path}`,{headers:{Authorization:`Bearer ${key}`,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}})}catch{throw Error('GitHub did not answer. Check the connection and try again.')}
 if(r.status===401)throw Error('GitHub does not accept this key. It may have expired: make a new one.');
 if(r.status===404)throw Error('This key cannot see that repository. Check the name, and that the key includes it.');
 if(r.status===403||r.status===429)throw Error('GitHub refused. The key needs to read "Contents", or there were too many requests: try again later.');
 if(!r.ok)throw Error(`GitHub answered with error ${r.status}.`);
 return r.json()}
async function load(repo,key){
 const {tree,truncated}=await ask(repo,key,'git/trees/HEAD?recursive=1');
 if(truncated)throw Error('The repository is too big for GitHub to list in one answer.');
 const files=tree.filter(f=>/^performance\/results\/.+\.json$/.test(f.path)),names=tree.find(f=>f.path==='performance/charts.json');
 if(!files.length)throw Error('There are no measurements in performance/results yet.');
 // A file with the same sha never changes, so it is asked for once.
 const place=`${STORE}:${repo}`,old=(()=>{try{return JSON.parse(localStorage.getItem(place))||{}}catch{return{}}})(),now={},queue=[...files,...(names?[names]:[])];
 await Promise.all(Array.from({length:6},async()=>{for(let f;f=queue.pop();)now[f.sha]=old[f.sha]||await ask(repo,key,'git/blobs/'+f.sha,true)}));
 try{localStorage.setItem(place,JSON.stringify(now))}catch{}
 const all=files.map(f=>now[f.sha]),known=all.filter(d=>d.schema===1);
 if(!known.length)throw Error('This page does not know the format of these measurements.');
 return{sessions:known,skipped:all.length-known.length,config:names?now[names.sha]:{}}}
function screen(text){$('charts').hidden=true;$('sub').textContent=text}
async function show(repo){
 const s=read(),key=s.keys?.[repo];$('project').replaceChildren(...Object.keys(s.keys||{}).map(p=>el('option',{textContent:p})));$('project').value=repo;$('projects').hidden=false;$('connect').hidden=true;$('error').hidden=true;$('title').textContent=repo.split('/')[1];
 screen('Reading the measurements…');
 try{const d=await load(repo,key);if($('project').value!==repo)return;config=d.config;TESTS=config.tests||{};$('title').textContent=document.title=config.title||repo.split('/')[1]+' performance';$('charts').hidden=false;start(d.sessions);if(d.skipped)$('sub').append(` ${d.skipped} more are in a format this page does not know.`);write({...read(),last:repo})}
 catch(e){if($('project').value!==repo)return;screen('');$('error').textContent=e.message;$('error').hidden=false}}
function connect(){screen('Connect a repository to see its measurements.');$('title').textContent='Performance charts';$('connect').hidden=false;$('error').hidden=true;$('projects').hidden=!Object.keys(read().keys||{}).length}
$('connect').onsubmit=e=>{e.preventDefault();const repo=$('repo').value.trim().replace(/^https:\/\/github\.com\//,'').replace(/(\.git)?\/?$/,''),key=$('key').value.trim();
 if(!/^[\w.-]+\/[\w.-]+$/.test(repo)){$('error').textContent='Write the repository as owner/name.';$('error').hidden=false;return}
 const s=read();write({...s,keys:{...s.keys,[repo]:key}});$('key').value='';show(repo)};
$('project').onchange=e=>show(e.target.value);$('add').onclick=connect;$('again').onclick=()=>show($('project').value);
$('forget').onclick=()=>{const s=read(),repo=$('project').value;delete s.keys[repo];delete s.last;write(s);localStorage.removeItem(`${STORE}:${repo}`);const next=Object.keys(s.keys)[0];next?show(next):connect()};
{const s=read(),repo=s.keys?.[s.last]?s.last:Object.keys(s.keys||{})[0];repo?show(repo):connect()}

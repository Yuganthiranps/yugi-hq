/* Yugi HQ client app — runs inside /app after Clerk sign-in. Data: Supabase (window.HQ.supabase). */
{
try{if(sessionStorage.getItem('yugi-launched'))document.getElementById('launch')?.remove()}catch(e){}

const KINDS={task:'Task',meeting:'Meeting',assign:'Assignment',idea:'Idea',contact:'Investor/Contact',txn:'Transaction',person:'Contact',sub:'Subscription',goal:'Goal'};
const AG=k=>k==='task'||k==='meeting'||k==='assign';
const STAGES=['Lead','Talking','Pitched','Committed'];
const TABS=[['home','Today','M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z'],['tasks','Tasks','M9 11l3 3 8-8M4 6h2M4 12h2M4 18h2M10 18h10'],['calendar','Calendar','M4 6h16v14H4zM4 10h16M9 3v4M15 3v4'],['college','College','M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5'],['founder','Founder','M4 20l5-9 4 5 3-4 4 8zM14 4l3 3-3 3'],['people','Contacts','M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-.01M22 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'],['money','Money','M3 7h15a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H3zM3 7l12-4v4M16 13.5h2'],['socials','Socials','M7 12a3 3 0 1 0 0-.01M17 6a3 3 0 1 0 0-.01M17 18a3 3 0 1 0 0-.01M9.6 10.6l4.8-3M9.6 13.4l4.8 3']];
const SOCIALS=[['instagram','Instagram','https://instagram.com/','#e1306c'],['linkedin','LinkedIn','https://www.linkedin.com/in/','#0a66c2'],['x','X','https://x.com/','#111827'],['whatsapp','WhatsApp','https://web.whatsapp.com/','#25d366',1],['gmail','Gmail','https://mail.google.com/','#ea4335',1],['gcal','Calendar','https://calendar.google.com/','#1a73e8',1],['meet','Meet','https://meet.google.com/','#00897b',1],['classroom','Classroom','https://classroom.google.com/','#0f9d58',1],['youtube','YouTube','https://youtube.com/@','#ff0000'],['github','GitHub','https://github.com/','#24292f'],['telegram','Telegram','https://t.me/','#229ed9'],['notion','Notion','https://www.notion.so/','#37352f',1]];
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const TODAY=ymd(new Date());
const daysTo=s=>Math.round((parse(s)-parse(TODAY))/864e5);
const fmtDay=s=>{const n=daysTo(s);if(n===0)return'Today';if(n===1)return'Tomorrow';if(n===-1)return'Yesterday';return parse(s).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'})};
const fmtTime=t=>{if(!t)return'';const [h,m]=t.split(':').map(Number);return((h%12)||12)+':'+pad(m)+(h<12?' am':' pm')};

const H=window.HQ,sb=H.supabase,LK='yugi-hq:'+H.userId;
let items=[],cfg={handles:{},cash:'',burn:'',focus:['','',''],budgets:{}},tab='home',selDay=TODAY,kind='task';
try{const l=JSON.parse(localStorage.getItem(LK)||'null');if(l){items=l.items||[];cfg=Object.assign(cfg,l.cfg||{})}}catch(e){}
const local=()=>{try{localStorage.setItem(LK,JSON.stringify({items,cfg}))}catch(e){}};
const uid=()=>Math.random().toString(36).slice(2,10);

const dbRow=it=>({user_id:H.userId,id:it.id,kind:it.kind,data:it,updated_at:new Date().toISOString()});
let warned=0;const fail=e=>{console.error(e);if(Date.now()-warned>8000){warned=Date.now();toast('Couldn\'t sync. Saved on this device')}};
async function save(it){const i=items.findIndex(x=>x.id===it.id);if(i<0)items.push(it);else items[i]=it;local();render();const {error}=await sb.from('items').upsert(dbRow(it),{onConflict:'user_id,id'});if(error)fail(error)}
async function saveMany(arr){if(!arr.length)return;arr.forEach(it=>{const i=items.findIndex(x=>x.id===it.id);if(i<0)items.push(it);else items[i]=it});local();render();for(let k=0;k<arr.length;k+=500){const {error}=await sb.from('items').upsert(arr.slice(k,k+500).map(dbRow),{onConflict:'user_id,id'});if(error){fail(error);break}}}
async function del(id){items=items.filter(x=>x.id!==id);local();render();const {error}=await sb.from('items').delete().eq('id',id);if(error)fail(error)}
let cfgT;function saveCfg(){local();clearTimeout(cfgT);cfgT=setTimeout(async()=>{const {error}=await sb.from('settings').upsert({user_id:H.userId,data:cfg,updated_at:new Date().toISOString()},{onConflict:'user_id'});if(error)fail(error)},700)}
function toast(t){const e=$('#toast');e.textContent=t;e.style.opacity=1;clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.opacity=0,1800)}

function gcal(it){
  const p=new URLSearchParams({action:'TEMPLATE',text:(it.kind==='assign'?'Due: ':'')+it.title,details:[it.extra,it.note].filter(Boolean).join('\n'),ctz:'Asia/Kolkata'});
  const d=(it.date||TODAY).replace(/-/g,'');
  if(it.time){const [h,m]=it.time.split(':').map(Number);const e=new Date(2000,0,1,h,m+(+it.dur||60));p.set('dates',d+'T'+pad(h)+pad(m)+'00/'+d+'T'+pad(e.getHours())+pad(e.getMinutes())+'00')}
  else{const n=parse(it.date||TODAY);n.setDate(n.getDate()+1);p.set('dates',d+'/'+ymd(n).replace(/-/g,''))}
  return 'https://calendar.google.com/calendar/render?'+p.toString();
}
const safeUrl=u=>/^https:\/\//.test(u||'')?u:'';

function row(it){
  const due=it.date?daysTo(it.date):null,hot=(it.kind==='assign'||it.kind==='task')&&!it.done&&due!==null&&due<=1;
  const meta=[it.date?'<span'+(hot?' style="color:var(--red);font-weight:700"':'')+'>'+esc(fmtDay(it.date))+(it.time?' · '+esc(fmtTime(it.time)):'')+'</span>':'',it.extra?'<span>'+esc(it.extra)+'</span>':'',it.prio==3?'<span class="tag hot">High</span>':'',it.kind!=='task'&&tab==='home'?'<span class="tag">'+esc(KINDS[it.kind])+'</span>':''].join('');
  const link=safeUrl(it.note)?'<a class="gcal" href="'+esc(it.note)+'" target="_blank" rel="noopener">Join</a>':'';
  const cal=(it.kind==='meeting'||it.kind==='assign'||(it.kind==='task'&&it.date))?'<a class="gcal" href="'+esc(gcal(it))+'" target="_blank" rel="noopener">+ Google Cal</a>':'';
  return '<div class="item'+(it.done?' done':'')+'"><button class="chk'+(it.done?' on':'')+'" data-done="'+esc(it.id)+'" aria-label="Mark done">'+(it.done?'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4"><path d="M5 12l5 5L20 7"/></svg>':'')+'</button><div class="grow"><div class="ttl">'+esc(it.title)+'</div><div class="meta">'+meta+'</div>'+(it.note&&!link?'<div class="muted" style="margin-top:4px">'+esc(it.note)+'</div>':'')+'<div class="row" style="margin-top:4px;gap:14px">'+cal+link+'</div></div><button class="x" data-del="'+esc(it.id)+'" aria-label="Delete">×</button></div>';
}
const list=(arr,emptyMsg)=>arr.length?arr.map(row).join(''):'<div class="empty">'+emptyMsg+'</div>';
const byWhen=(a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||(a.time||'99').localeCompare(b.time||'99')||(b.prio||2)-(a.prio||2);
const of=k=>items.filter(x=>x.kind===k);

function ring(p){const r=34,c=2*Math.PI*r;return '<svg class="ring" viewBox="0 0 84 84"><circle cx="42" cy="42" r="'+r+'" fill="none" stroke="#ffffff2a" stroke-width="9"/>'+(p>0?'<circle cx="42" cy="42" r="'+r+'" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round" stroke-dasharray="'+(c*p).toFixed(1)+' '+c.toFixed(1)+'" transform="rotate(-90 42 42)"/>':'')+'<text x="42" y="48" text-anchor="middle" fill="#fff" font-weight="800" font-size="18">'+Math.round(p*100)+'%</text></svg>'}

function googleCard(){const g=H.googleStatus?H.googleStatus():{connected:false};const ok=g.connected&&g.gmail&&g.drive;
  return '<div class="sec"><h2>Gmail & Google Drive</h2></div><div class="card"><div class="row"><div class="logo" style="background:var(--soft)"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="var(--blue)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18v12H3zM3 7l9 6 9-6"/></svg></div><div class="grow"><div class="ttl">'+(ok?'Connected':'Let the assistant read your mail & Drive')+'</div><div class="muted">'+(ok?esc(g.email||'Google account')+' · read-only':g.connected?'Signed in with '+esc(g.email||'Google')+', but mail/Drive permission isn\'t granted yet':'Ask things like “find the internship offer email” or “summarise my pitch deck doc”. Read-only: it can\'t send, delete or edit.')+'</div></div></div><button class="btn'+(ok?' ghost':'')+'" id="gConnect" style="width:100%;margin-top:12px">'+(ok?'Reconnect Google':'Connect Gmail & Drive')+'</button></div>'}
const V={
home(){
  const td=items.filter(x=>x.date===TODAY&&AG(x.kind)).sort(byWhen);
  const done=td.filter(x=>x.done).length,p=td.length?done/td.length:0;
  const soon=items.filter(x=>(x.kind==='assign'||x.kind==='task')&&!x.done&&x.date&&daysTo(x.date)>0&&daysTo(x.date)<=7).sort(byWhen);
  const over=items.filter(x=>(x.kind==='assign'||x.kind==='task')&&!x.done&&x.date&&daysTo(x.date)<0);
  const ag=td.map(x=>'<li><div class="t">'+(x.time?esc(fmtTime(x.time)):'Any')+'</div><div><div style="font-weight:700'+(x.done?';opacity:.55;text-decoration:line-through':'')+'">'+esc(x.title)+'</div><div class="k">'+esc(KINDS[x.kind])+(x.extra?' · '+esc(x.extra):'')+'</div></div></li>').join('');
  return '<section class="hero"><div class="row"><div class="grow"><div class="muted">Today\'s plan</div><div style="font-size:26px;font-weight:800;margin-top:2px">'+(td.length?done+' of '+td.length+' done':'A clear day')+'</div><div class="muted" style="margin-top:4px">'+of('meeting').filter(x=>x.date===TODAY).length+' meetings · '+of('assign').filter(x=>!x.done).length+' assignments open</div></div>'+ring(p)+'</div>'+(td.length?'<ul class="agenda">'+ag+'</ul>':'<p style="margin:14px 0 0;color:#ffe0e3">Nothing scheduled. Tap the sparkle and tell the assistant what\'s on today.</p>')+'</section>'
   +planCard()
   +(over.length?'<div class="sec"><h2 style="color:var(--red)">Overdue</h2></div><div class="card">'+over.sort(byWhen).map(row).join('')+'</div>':'')
   +(()=>{const due=of('person').filter(p=>p.fu&&daysTo(p.fu)<=0);return due.length?'<div class="card row"><div class="grow"><div class="ttl">'+due.length+' founder follow-up'+(due.length>1?'s':'')+' due</div><div class="muted">'+due.slice(0,3).map(p=>esc(p.title)).join(', ')+'</div></div><a class="btn ghost" style="display:grid;place-items:center;text-decoration:none" href="#people">Review</a></div>':''})()
   +'<div class="sec"><h2>Today</h2></div><div class="card">'+list(td,'Add a task, meeting or deadline with the + button.')+'</div>'
   +'<div class="sec"><h2>Next 7 days</h2></div><div class="card">'+list(soon,'Nothing due this week.')+'</div>'
   +(items.length?'':'<div class="card"><div class="ttl">New here?</div><p class="muted" style="margin:4px 0 12px">Load an example day to see how everything fits together. You can delete it any time.</p><button class="btn" id="sample">Load example day</button></div>');
},
tasks(){
  const open=of('task').filter(x=>!x.done).sort(byWhen),done=of('task').filter(x=>x.done);
  return '<div class="sec"><h2>Tasks</h2><span class="muted">'+open.length+' open</span><button class="chip" data-import="plan" style="margin-left:auto">Import CSV</button></div><div class="card">'+list(open,'No open tasks. Nice.')+'</div>'+(done.length?'<div class="sec"><h2>Done</h2><button class="chip" id="clearDone">Clear</button></div><div class="card">'+done.map(row).join('')+'</div>':'');
},
calendar(){
  const base=parse(TODAY),wk=[];for(let i=0;i<7;i++){const d=new Date(base);d.setDate(base.getDate()+i);wk.push(ymd(d))}
  const days=wk.map(s=>{const d=parse(s),has=items.some(x=>x.date===s&&AG(x.kind));return '<button class="day'+(s===selDay?' on':'')+'" data-day="'+s+'"><span>'+d.toLocaleDateString(undefined,{weekday:'short'})+'</span><b>'+d.getDate()+'</b>'+(has?'<i></i>':'<i style="background:none"></i>')+'</button>'}).join('');
  const on=items.filter(x=>x.date===selDay&&AG(x.kind)).sort(byWhen);
  return '<div class="sec"><h2>This week</h2><input type="date" id="pickDay" value="'+selDay+'" style="width:auto;margin-left:auto;min-height:36px;padding:4px 8px"></div><div class="week" style="margin-top:12px">'+days+'</div><div class="sec"><h2>'+esc(fmtDay(selDay))+'</h2></div><div class="card">'+list(on,'Free day. Add a meeting with +.')+'</div><div class="card row"><div class="grow"><div class="ttl">Google Calendar</div><div class="muted">Each item has a “+ Google Cal” link. Tap it and press Save on your iPhone.</div></div><a class="btn ghost" style="display:grid;place-items:center;text-decoration:none" href="https://calendar.google.com/" target="_blank" rel="noopener">Open</a></div>';
},
college(){
  const a=of('assign').sort(byWhen),open=a.filter(x=>!x.done),courses=[...new Set(open.map(x=>x.extra).filter(Boolean))];
  return skillsSection()+'<div class="sec"><h2>Assignments</h2><span class="muted">'+open.length+' to submit</span><button class="chip" data-import="plan" style="margin-left:auto">Import CSV</button></div>'+(courses.length?'<div class="chips" style="margin-top:10px">'+courses.map(c=>'<span class="chip">'+esc(c)+' · '+open.filter(x=>x.extra===c).length+'</span>').join('')+'</div>':'')+'<div class="card">'+list(open,'No assignments pending. Add one with + and pick “Assignment”.')+'</div>'+(a.length>open.length?'<div class="sec"><h2>Submitted</h2></div><div class="card">'+a.filter(x=>x.done).map(row).join('')+'</div>':'')+'<div class="card row"><div class="grow"><div class="ttl">Google Classroom</div><div class="muted">Check for new coursework</div></div><a class="btn ghost" style="display:grid;place-items:center;text-decoration:none" href="https://classroom.google.com/" target="_blank" rel="noopener">Open</a></div>';
},
founder(){
  const cash=parseFloat(cfg.cash)||0,burn=parseFloat(cfg.burn)||0,run=burn>0?cash/burn:null;
  const c=of('contact');
  const ideas=of('idea').sort((a,b)=>(b.ts||0)-(a.ts||0));
  return '<div class="sec"><h2>Top 3 focus</h2><span class="muted">this week</span></div><div class="card form">'+cfg.focus.map((f,i)=>'<input data-focus="'+i+'" value="'+esc(f)+'" placeholder="'+['Ship MVP to 10 users','Close 2 investor calls','Hire first intern'][i]+'">').join('')+'</div>'
  +'<div class="sec"><h2>Runway</h2></div><div class="card"><div class="two"><label class="muted">Cash in bank (₹)<input id="cash" inputmode="decimal" value="'+esc(cfg.cash)+'"></label><label class="muted">Monthly burn (₹)<input id="burn" inputmode="decimal" value="'+esc(cfg.burn)+'"></label></div><div class="row" style="margin-top:14px"><div class="big" id="runOut" style="color:'+(run!==null&&run<6?'var(--red)':'var(--blue)')+'">'+(run===null?'—':run.toFixed(1))+'</div><div class="muted">months of runway'+(avgBurn()>0?'<br><button class="chip" id="useBurn" style="margin-top:6px">Use '+INR(avgBurn())+'/mo from Money</button>':'')+(run!==null?'<br>Cash lasts until '+esc((()=>{const d=new Date();d.setMonth(d.getMonth()+Math.floor(run));return d.toLocaleDateString(undefined,{month:'long',year:'numeric'})})()):'')+'</div></div></div>'
  +'<div class="sec"><h2>Investor & contact pipeline</h2></div><div class="card"><div class="stage">'+STAGES.map((s,i)=>'<div><b>'+c.filter(x=>(x.stage||0)===i).length+'</b>'+s+'</div>').join('')+'</div>'+(c.length?c.map(x=>'<div class="item"><div class="grow"><div class="ttl">'+esc(x.title)+'</div><div class="meta">'+(x.extra?'<span>'+esc(x.extra)+'</span>':'')+(x.note?'<span>'+esc(x.note)+'</span>':'')+'</div></div><select data-stage="'+esc(x.id)+'" style="width:auto;min-height:36px;padding:4px 8px">'+STAGES.map((s,i)=>'<option value="'+i+'"'+((x.stage||0)===i?' selected':'')+'>'+s+'</option>').join('')+'</select><button class="x" data-del="'+esc(x.id)+'" aria-label="Delete">×</button></div>').join(''):'<div class="empty">Add investors, mentors or partners with + → “Investor/Contact”.</div>')+'</div>'
  +'<div class="sec"><h2>Idea inbox</h2></div><div class="card"><form class="row" id="ideaForm"><input id="ideaIn" placeholder="Capture an idea…" autocomplete="off"><button class="btn">Add</button></form>'+(ideas.length?ideas.map(x=>'<div class="item"><div class="grow">'+esc(x.title)+'</div><button class="x" data-del="'+esc(x.id)+'" aria-label="Delete">×</button></div>').join(''):'<div class="empty">Ideas you jot down land here.</div>')+'</div>';
},
socials(){
  return googleCard()+'<div class="sec"><h2>Your apps</h2></div><div class="card"><div class="grid">'+SOCIALS.map(([k,n,u,c,fixed])=>{const h=(cfg.handles[k]||'').replace(/^@/,'');const href=fixed?u:(h?u+encodeURIComponent(h):u.replace(/\/in\/$|\/@$/,'/'));return '<a class="app-ic" href="'+esc(href)+'" target="_blank" rel="noopener"><div style="background:'+c+'">'+esc(n[0])+'</div>'+esc(n)+'</a>'}).join('')+'</div></div>'
  +'<div class="sec"><h2>Your handles</h2></div><div class="card form"><p class="muted" style="margin:0">Add usernames so each tile opens your own profile.</p>'+SOCIALS.filter(s=>!s[4]).map(([k,n])=>'<label class="row"><span style="width:90px;font-weight:700;font-size:14px">'+esc(n)+'</span><input data-handle="'+k+'" value="'+esc(cfg.handles[k]||'')+'" placeholder="username" autocapitalize="off" autocorrect="off"></label>').join('')+'</div>';
}};

/* ---------- Contacts ---------- */
const PTAGS=['Co-founder','Founder friend','Mentor','Investor','Advisor','Customer','Talent/Hire','Other'];
let pq='',ptag='All',editP=null;
const initials=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const liUrl=v=>!v?'':/^https:\/\//.test(v)?v:'https://www.linkedin.com/in/'+encodeURIComponent(v.replace(/^@/,''));
const waNum=p=>String(p||'').replace(/[^\d]/g,'').replace(/^0+/,'');
const since=p=>p.last?-daysTo(p.last):null;
function needsReview(p){return (p.fu&&daysTo(p.fu)<=0)||since(p)===null||since(p)>=30}
function pCard(p){const sn=since(p);
  return '<div class="pc"><div class="av">'+esc(initials(p.title))+'</div><div><div class="row"><div class="grow"><div class="ttl">'+esc(p.title)+'</div><div class="muted">'+esc([p.role,p.extra].filter(Boolean).join(' · '))+'</div></div><span class="tag">'+esc(p.tag||'Other')+'</span></div>'
  +'<div class="meta" style="margin-top:4px">'+(p.phone?'<span>'+esc(p.phone)+'</span>':'')+(p.email?'<span>'+esc(p.email)+'</span>':'')+(p.met?'<span>Met: '+esc(p.met)+'</span>':'')+'<span'+(sn===null||sn>=30?' style="color:var(--red)"':'')+'>'+(sn===null?'Never contacted':sn===0?'Contacted today':'Last contact '+sn+'d ago')+'</span>'+(p.fu?'<span'+(daysTo(p.fu)<=0?' style="color:var(--red);font-weight:700"':'')+'>Follow up '+esc(fmtDay(p.fu))+'</span>':'')+'</div>'
  +(p.note?'<div style="margin-top:6px;font-size:14px;white-space:pre-wrap">'+esc(p.note)+'</div>':'')
  +'<div class="acts">'+(p.phone?'<a href="tel:'+esc(p.phone.replace(/[^\d+]/g,''))+'">Call</a><a href="https://wa.me/'+esc(waNum(p.phone))+'" target="_blank" rel="noopener">WhatsApp</a><button data-copy="'+esc(p.phone)+'">Copy no.</button>':'')+(p.email?'<a href="mailto:'+esc(p.email)+'">Email</a>':'')+(p.li?'<a href="'+esc(liUrl(p.li))+'" target="_blank" rel="noopener">LinkedIn</a>':'')
  +'<button data-touch="'+esc(p.id)+'">✓ Contacted</button>'+(p.fu?'<a href="'+esc(gcal({kind:'person',title:'Follow up: '+p.title,date:p.fu,note:p.note}))+'" target="_blank" rel="noopener">+ Google Cal</a>':'')+'<button data-editp="'+esc(p.id)+'">Edit</button><button data-del="'+esc(p.id)+'" aria-label="Delete contact">Delete</button></div></div></div>'}
function pList(){const q=pq.toLowerCase();const arr=of('person').filter(p=>(ptag==='All'||p.tag===ptag)&&(!q||[p.title,p.extra,p.role,p.note,p.met,p.tag].join(' ').toLowerCase().includes(q))).sort((a,b)=>a.title.localeCompare(b.title));
  return arr.length?arr.map(pCard).join(''):'<div class="empty">'+(of('person').length?'No contacts match.':'Add the founders, mentors and investors you meet. Tap +.')+'</div>'}
V.people=function(){
  const ps=of('person'),rv=ps.filter(needsReview).sort((a,b)=>(a.fu||'9').localeCompare(b.fu||'9')||(since(b)??999)-(since(a)??999)).slice(0,8);
  const counts=PTAGS.map(t=>[t,ps.filter(p=>p.tag===t).length]).filter(x=>x[1]);
  return '<div class="sec"><h2>Founder network</h2><span class="muted">'+ps.length+' people</span><button class="chip on" id="myQr" style="margin-left:auto">My QR</button><button class="chip" data-import="person">Import CSV</button></div>'
  +(rv.length?'<div class="sec" style="margin-top:12px"><h2 style="font-size:16px">Quick review</h2><span class="muted">follow-ups due or quiet for 30+ days</span></div><div class="rev" style="margin-top:8px">'+rv.map(p=>'<div><div class="row"><div class="av" style="width:42px;height:42px;font-size:16px;border-radius:14px">'+esc(initials(p.title))+'</div><div class="grow"><div class="ttl">'+esc(p.title)+'</div><div class="muted">'+esc(p.extra||p.tag||'')+'</div></div></div><div class="muted" style="margin-top:8px;min-height:42px">'+esc((p.note||'No notes yet.').slice(0,90))+'</div><div class="acts">'+(p.phone?'<a href="https://wa.me/'+esc(waNum(p.phone))+'" target="_blank" rel="noopener">WhatsApp</a>':'')+'<button data-touch="'+esc(p.id)+'">✓ Done</button></div></div>').join('')+'</div>':'')
  +'<div class="card"><input id="pSearch" placeholder="Search name, startup, notes…" value="'+esc(pq)+'"><div class="chips" style="margin-top:10px">'+[['All',ps.length]].concat(counts).map(([t,n])=>'<button class="chip'+(t===ptag?' on':'')+'" data-ptag="'+esc(t)+'">'+esc(t)+' '+n+'</button>').join('')+'</div><div id="pList" style="margin-top:6px">'+pList()+'</div></div>';
};
$('#pTag').innerHTML=PTAGS.map(t=>'<option>'+esc(t)+'</option>').join('');
function openPerson(p){editP=p||null;$('#personForm').reset();const f={pName:'title',pCo:'extra',pRole:'role',pTag:'tag',pPhone:'phone',pEmail:'email',pLi:'li',pMet:'met',pFu:'fu',pNote:'note'};if(p)for(const k in f)$('#'+k).value=p[f[k]]||'';$('#pH').textContent=p?'Edit contact':'Founder contact';$('#personSheet').classList.add('open');setTimeout(()=>$('#pName').focus(),50)}
$('#personForm').addEventListener('submit',e=>{e.preventDefault();const v=k=>$('#'+k).value.trim();save({...(editP||{id:uid(),kind:'person',ts:Date.now(),last:''}),title:v('pName'),extra:v('pCo'),role:v('pRole'),tag:v('pTag'),phone:v('pPhone'),email:v('pEmail'),li:v('pLi'),met:v('pMet'),fu:v('pFu'),note:v('pNote')});$('#personSheet').classList.remove('open');toast(editP?'Contact updated':'Contact added')});

/* ---------- Money ---------- */
const INR=n=>(n<0?'−':'')+'₹'+Math.abs(Math.round(n)).toLocaleString('en-IN');
const CATS={out:['Food','Transport','Rent','Shopping','Bills','Education','Health','Entertainment','Software','Marketing','Salaries','Other'],in:['Stipend/Salary','Pocket money','Freelance','Revenue','Investment','Grant','Other']};
let mon=TODAY.slice(0,7),acct='all',txq='',mk='out';
const monAdd=(m,n)=>{const [y,mm]=m.split('-').map(Number);const d=new Date(y,mm-1+n,1);return d.getFullYear()+'-'+pad(d.getMonth()+1)};
const monName=(m,o)=>{const [y,mm]=m.split('-').map(Number);return new Date(y,mm-1,1).toLocaleDateString(undefined,o||{month:'long',year:'numeric'})};
const txAll=()=>of('txn').filter(x=>acct==='all'||x.acct===acct);
const inMon=(arr,m)=>arr.filter(x=>(x.date||'').startsWith(m));
const tot=(arr,t)=>arr.filter(x=>x.type===t).reduce((a,x)=>a+(+x.amt||0),0);
function avgBurn(){const st=of('txn').filter(x=>x.acct==='Startup'&&x.type==='out'),ms=[0,1,2].map(i=>tot(inMon(st,monAdd(TODAY.slice(0,7),-i)),'out')).filter(v=>v>0);return ms.length?ms.reduce((a,b)=>a+b,0)/ms.length:0}
function nextDue(day){const t=parse(TODAY);for(let k=0;k<2;k++){const y=t.getFullYear(),m=t.getMonth()+k,dim=new Date(y,m+1,0).getDate(),d=new Date(y,m,Math.min(day,dim));if(d>=t)return ymd(d)}}
function subCal(s){const it={kind:'sub',title:'Pay '+s.title+' ('+INR(s.amt)+')',date:nextDue(s.day),extra:s.acct};return gcal(it)+'&recur='+encodeURIComponent('RRULE:FREQ=MONTHLY')}
function txRow(x){return '<div class="item"><div class="grow"><div class="ttl">'+esc(x.title)+'</div><div class="meta"><span>'+esc(x.cat)+'</span><span>'+esc(x.method||'')+'</span><span>'+esc(x.acct||'')+'</span><span>'+esc(fmtDay(x.date))+'</span></div></div><div class="amtv'+(x.type==='in'?' in':'')+'">'+(x.type==='in'?'+':'−')+esc(INR(x.amt).replace('−',''))+'</div><button class="x" data-del="'+esc(x.id)+'" aria-label="Delete">×</button></div>'}
function txList(){const q=txq.toLowerCase();const arr=inMon(txAll(),mon).filter(x=>!q||(x.title+' '+x.cat+' '+x.method).toLowerCase().includes(q)).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.ts||0)-(a.ts||0));return arr.length?arr.map(txRow).join(''):'<div class="empty">'+(q?'No matches.':'No transactions this month. Tap + or tell the assistant “spent 250 on food via UPI”.')+'</div>'}
V.money=function(){
  const all=txAll(),m=inMon(all,mon),inc=tot(m,'in'),exp=tot(m,'out'),net=inc-exp,rate=inc>0?Math.round(net/inc*100):null;
  const prev=tot(inMon(all,monAdd(mon,-1)),'out');
  const B=cfg.budgets||{},btot=Object.values(B).reduce((a,v)=>a+(+v||0),0);
  const isCur=mon===TODAY.slice(0,7),[y,mm]=mon.split('-').map(Number),dim=new Date(y,mm,0).getDate(),left=isCur?dim-parse(TODAY).getDate()+1:0;
  const byCat={};m.filter(x=>x.type==='out').forEach(x=>byCat[x.cat]=(byCat[x.cat]||0)+(+x.amt||0));
  const cats=[...new Set([...Object.keys(byCat),...Object.keys(B).filter(k=>+B[k]>0)])].sort((a,b)=>(byCat[b]||0)-(byCat[a]||0));
  const maxC=Math.max(1,...cats.map(c=>byCat[c]||0));
  const over=cats.filter(c=>+B[c]>0&&(byCat[c]||0)>+B[c]);
  const months=[5,4,3,2,1,0].map(i=>monAdd(mon,-i)),tr=months.map(k=>({k,i:tot(inMon(all,k),'in'),o:tot(inMon(all,k),'out')})),maxT=Math.max(1,...tr.map(t=>Math.max(t.i,t.o)));
  const subs=of('sub').filter(x=>acct==='all'||x.acct===acct).map(x=>({...x,next:nextDue(x.day)})).sort((a,b)=>a.next.localeCompare(b.next)),subM=subs.reduce((a,x)=>a+(+x.amt||0),0);
  const goals=of('goal');
  const ins=[];
  if(exp&&cats.length)ins.push(esc(cats[0])+' is your biggest spend: '+Math.round((byCat[cats[0]]||0)/exp*100)+'% of this month.');
  if(prev&&exp)ins.push('Spending is '+(exp>prev?'up ':'down ')+Math.abs(Math.round((exp-prev)/prev*100))+'% vs '+esc(monName(monAdd(mon,-1),{month:'long'}))+'.');
  if(over.length)ins.push('Over budget in '+over.map(esc).join(', ')+'.');
  if(isCur&&btot>0)ins.push('Safe to spend: '+INR(Math.max(0,btot-exp)/Math.max(1,left))+' per day for the next '+left+' days.');
  if(subM)ins.push('Subscriptions cost '+INR(subM)+'/month, which is '+INR(subM*12)+' a year.');
  if(rate!==null)ins.push(rate>=20?'You saved '+rate+'% of income this month. Strong.':'Savings rate is '+rate+'%. Aim for 20%+.');
  const burn=avgBurn();if(burn&&+cfg.cash)ins.push('Startup runway at actual burn: '+(+cfg.cash/burn).toFixed(1)+' months.');
  return '<div class="mhead"><button class="nav" data-mon="-1" aria-label="Previous month">‹</button><h2>'+esc(monName(mon))+'</h2><button class="nav" data-mon="1" aria-label="Next month">›</button></div>'
  +'<div class="chips" style="margin-top:10px;justify-content:center">'+['all','Personal','Startup'].map(a=>'<button class="chip'+(a===acct?' on':'')+'" data-acct="'+a+'">'+(a==='all'?'All accounts':a)+'</button>').join('')+'</div>'
  +'<section class="hero"><div class="muted">Net this month</div><div style="font-size:40px;font-weight:800;letter-spacing:-.02em;line-height:1.1">'+INR(net)+'</div><div class="stats"><div><span>Income</span><b>'+INR(inc)+'</b></div><div><span>Spent</span><b>'+INR(exp)+'</b></div><div><span>Saved</span><b>'+(rate===null?'—':rate+'%')+'</b></div></div>'
  +(btot>0?'<div style="margin-top:14px;font-size:13px;color:#ffd3d7">Budget '+INR(exp)+' of '+INR(btot)+'</div><div class="bar" style="background:#ffffff22"><i class="'+(exp>btot?'over':'')+'" style="width:'+Math.min(100,exp/btot*100)+'%;background:'+(exp>btot?'#ffd27a':'#ffffff')+'"></i></div>':'')+'</section>'
  +(ins.length?'<div class="sec"><h2>Insights</h2></div><div class="card ins">'+ins.map(t=>'<div>'+t+'</div>').join('')+'</div>':'')
  +'<div class="sec"><h2>6-month trend</h2><span class="muted"><span style="color:var(--blue)">■</span> in <span style="color:var(--ink)">■</span> out</span></div><div class="card">'+tr.map(t=>'<div class="tr"><span>'+esc(monName(t.k,{month:'short'}))+'</span><div class="b2"><i style="width:'+(t.i/maxT*100)+'%;background:var(--blue)" title="'+esc(INR(t.i))+'"></i><i style="width:'+(t.o/maxT*100)+'%;background:var(--ink)" title="'+esc(INR(t.o))+'"></i></div></div>').join('')+'</div>'
  +'<div class="sec"><h2>Budgets by category</h2></div><div class="card">'+(cats.length?cats.map(c=>{const sp=byCat[c]||0,b=+B[c]||0,p=b?sp/b*100:sp/maxC*100;return '<div style="padding:8px 0"><div class="row"><span class="ttl grow">'+esc(c)+'</span><span class="amtv" style="font-size:14px">'+INR(sp)+(b?' <span class="muted">/ '+INR(b)+'</span>':'')+'</span></div><div class="bar"><i class="'+(b&&sp>b?'over':'')+'" style="width:'+Math.min(100,p)+'%"></i></div></div>'}).join(''):'<div class="empty">Spending by category shows up here.</div>')
  +'<details style="margin-top:10px"><summary class="gcal" style="cursor:pointer;padding:8px 0">Set monthly budgets</summary><div class="form" style="margin-top:8px">'+CATS.out.map(c=>'<label class="row"><span style="width:110px;font-weight:700;font-size:14px">'+esc(c)+'</span><input data-budget="'+esc(c)+'" inputmode="decimal" placeholder="No limit" value="'+esc(B[c]||'')+'"></label>').join('')+'</div></details></div>'
  +'<div class="sec"><h2>Subscriptions & bills</h2><span class="muted">'+INR(subM)+'/mo</span></div><div class="card">'+(subs.length?subs.map(x=>'<div class="item"><div class="grow"><div class="ttl">'+esc(x.title)+'</div><div class="meta"><span>Next: '+esc(fmtDay(x.next))+'</span><span>'+esc(x.acct||'')+'</span></div><div class="row" style="margin-top:4px;gap:14px"><a class="gcal" href="'+esc(subCal(x))+'" target="_blank" rel="noopener">+ Monthly reminder</a><button class="gcal" style="border:0;background:none;padding:0;cursor:pointer" data-paysub="'+esc(x.id)+'">Log payment</button></div></div><div class="amtv">'+INR(x.amt)+'</div><button class="x" data-del="'+esc(x.id)+'" aria-label="Delete">×</button></div>').join(''):'<div class="empty">Track Netflix, rent, hosting, SaaS tools. Tap + → Subscription.</div>')+'</div>'
  +'<div class="sec"><h2>Savings goals</h2></div><div class="card">'+(goals.length?goals.map(g=>{const p=g.target?Math.min(100,(+g.saved||0)/g.target*100):0,mo=g.date?Math.max(1,Math.ceil(daysTo(g.date)/30)):null,need=mo?Math.max(0,(g.target-(+g.saved||0))/mo):null;return '<div style="padding:10px 0;border-top:1px solid var(--line)"><div class="row"><span class="ttl grow">'+esc(g.title)+'</span><span class="amtv" style="font-size:14px">'+INR(+g.saved||0)+' <span class="muted">/ '+INR(g.target)+'</span></span><button class="x" data-del="'+esc(g.id)+'" aria-label="Delete">×</button></div><div class="bar"><i style="width:'+p+'%"></i></div><div class="meta" style="margin-top:6px"><span>'+Math.round(p)+'% there</span>'+(need!==null&&p<100?'<span>Save '+INR(need)+'/mo to hit it by '+esc(parse(g.date).toLocaleDateString(undefined,{month:'short',year:'numeric'}))+'</span>':'')+'</div><form class="row goalAdd" data-goal="'+esc(g.id)+'" style="margin-top:8px"><input inputmode="decimal" placeholder="Add amount" aria-label="Amount to add"><button class="btn ghost">Add</button></form></div>'}).join(''):'<div class="empty">Laptop, emergency fund, startup reserve. Tap + → Goal.</div>')+'</div>'
  +'<div class="sec"><h2>Transactions</h2><button class="chip" data-import="txn" style="margin-left:auto">Import CSV</button><button class="chip" id="copyCsv">Copy CSV</button></div><div class="card"><input id="txSearch" placeholder="Search transactions" value="'+esc(txq)+'"><div id="txList" style="margin-top:6px">'+txList()+'</div></div>';
};
function setMk(k){mk=k;$('#mChips').innerHTML=[['out','Expense'],['in','Income'],['sub','Subscription'],['goal','Goal']].map(([x,n])=>'<button type="button" class="chip'+(x===k?' on':'')+'" data-mk="'+x+'">'+n+'</button>').join('');
  const cs=k==='in'?CATS.in:CATS.out;$('#mCat').innerHTML=cs.map(c=>'<option>'+esc(c)+'</option>').join('');$('#mCat').style.display=k==='goal'?'none':'';$('#mMethod').style.display=k==='goal'||k==='sub'?'none':'';$('#mAcct').style.display=k==='goal'?'none':'';
  $('#mTitle').placeholder={out:'What for? e.g. Swiggy dinner',in:'From? e.g. Internship stipend',sub:'e.g. Spotify, AWS, Rent',goal:'e.g. New MacBook'}[k];
  $('#mHint').textContent={out:'',in:'',sub:'Date = next billing date. It repeats monthly.',goal:'Amount = target. Date = when you want it by.'}[k];}
$('#mChips').addEventListener('click',e=>{const b=e.target.closest('[data-mk]');if(b)setMk(b.dataset.mk)});
$('#moneyForm').addEventListener('submit',e=>{e.preventDefault();const amt=parseFloat($('#mAmt').value.replace(/[^\d.]/g,''));if(!(amt>0)){toast('Enter an amount');return}
  const base={id:uid(),title:$('#mTitle').value.trim(),ts:Date.now()},d=$('#mDate').value||TODAY;
  if(mk==='goal')save({...base,kind:'goal',target:amt,saved:0,date:$('#mDate').value});
  else if(mk==='sub')save({...base,kind:'sub',amt,cat:$('#mCat').value,acct:$('#mAcct').value,day:parse(d).getDate()});
  else save({...base,kind:'txn',type:mk,amt,cat:$('#mCat').value,acct:$('#mAcct').value,method:$('#mMethod').value,date:d});
  $('#moneySheet').classList.remove('open');toast('Saved')});
function openMoney(){$('#moneyForm').reset();setMk('out');if(acct!=='all')$('#mAcct').value=acct;$('#mDate').value=TODAY;$('#moneySheet').classList.add('open');setTimeout(()=>$('#mAmt').focus(),50)}

/* ---------- Skill roadmaps ---------- */
const LEVELS=['Beginner','Some basics','Intermediate','Advanced'];
function nextStep(sk){return (sk.steps||[]).findIndex(x=>!x.done)}
function skillsSection(){
  const sks=of('skill').sort((a,b)=>(a.ts||0)-(b.ts||0));
  return '<div class="sec"><h2>Skill roadmaps</h2><span class="muted">'+sks.length+' learning</span><button class="chip on" id="newSkill" style="margin-left:auto">+ New skill</button></div>'
  +(sks.length?sks.map(sk=>{const st=sk.steps||[],dn=st.filter(x=>x.done).length,p=st.length?Math.round(dn/st.length*100):0,ni=nextStep(sk),nx=st[ni],wk=sk.start?Math.floor(-daysTo(sk.start)/7)+1:null,behind=nx&&wk&&nx.week&&wk>nx.week;
    return '<div class="card"><div class="row"><div class="grow"><div class="ttl" style="font-size:18px">'+esc(sk.title)+'</div><div class="muted">'+esc([sk.level,sk.hours?sk.hours+' h/week':'',sk.target?'by '+parse(sk.target).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):''].filter(Boolean).join(' · '))+'</div></div><div class="big" style="font-size:28px">'+p+'%</div></div><div class="bar"><i style="width:'+p+'%"></i></div>'
    +(sk.goal?'<div style="margin-top:8px;font-size:14px"><b>Goal:</b> '+esc(sk.goal)+'</div>':'')
    +(nx?'<div class="ins" style="margin-top:10px"><div><div class="muted" style="font-size:12px;font-weight:800">NEXT · WEEK '+esc(nx.week||'?')+(behind?' · <span style="color:var(--red)">behind schedule</span>':'')+'</div>'+esc(nx.title)+(nx.resource?'<div class="muted" style="font-size:13px;margin-top:2px">📚 '+esc(nx.resource)+'</div>':'')+'</div></div><button class="btn" style="width:100%;margin-top:10px" data-skweek="'+esc(sk.id)+'">Schedule next step</button>':'<div class="ins" style="margin-top:10px"><div>All steps done. Time to build something with it! 🎉</div></div>')
    +'<details style="margin-top:10px"><summary class="gcal" style="cursor:pointer;padding:6px 0">All '+st.length+' steps</summary>'+st.map((x,i)=>'<div class="item'+(x.done?' done':'')+'"><button class="chk'+(x.done?' on':'')+'" data-step="'+esc(sk.id)+':'+i+'" aria-label="Toggle step">'+(x.done?'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4"><path d="M5 12l5 5L20 7"/></svg>':'')+'</button><div class="grow"><div class="ttl">'+esc(x.title)+'</div><div class="meta"><span>Week '+esc(x.week||'?')+'</span>'+(x.resource?'<span>'+esc(x.resource)+'</span>':'')+(x.project?'<span>Build: '+esc(x.project)+'</span>':'')+'</div></div></div>').join('')
    +'<form class="row skAdd" data-skill="'+esc(sk.id)+'" style="margin-top:8px"><input placeholder="Add a step" aria-label="New step"><button class="btn ghost">Add</button></form><button class="chip" data-skdel="'+esc(sk.id)+'" style="margin-top:10px">Delete roadmap</button></details></div>'}).join('')
  :'<div class="card"><div class="ttl">Learn anything with a plan</div><p class="muted" style="margin:4px 0 12px">Tell the AI a skill (DSA, React, fundraising, public speaking…) and it builds a week-by-week roadmap with resources and mini-projects. Steps flow into your day plan.</p><button class="btn" id="newSkill2" onclick="document.getElementById(\'newSkill\').click()">Create a roadmap</button></div>');
}
function scheduleStep(id){const sk=items.find(x=>x.id===id);if(!sk)return;const i=nextStep(sk);if(i<0)return;const st=sk.steps[i];
  const d=parse(TODAY);d.setDate(d.getDate()+((6-d.getDay()+7)%7||7));
  if(items.some(x=>x.kind==='task'&&!x.done&&x.title===sk.title+': '+st.title)){toast('Already on your tasks');return}
  save({id:uid(),kind:'task',title:sk.title+': '+st.title,date:ymd(d),time:'',extra:'Skill roadmap',prio:2,note:st.resource||'',done:false,stage:0,ts:Date.now()});toast('Added to tasks for this week')}
document.body.insertAdjacentHTML('beforeend','<div class="sheet" id="skillSheet" role="dialog" aria-modal="true" aria-labelledby="skH"><div class="panel"><div class="grab"></div><h2 id="skH" style="font-size:22px">New skill roadmap</h2><form class="form" id="skillForm" style="margin-top:12px"><input id="skName" placeholder="Skill, e.g. DSA in Java, React, Fundraising" required maxlength="80"><input id="skGoal" placeholder="Goal, e.g. crack product-company interviews" maxlength="160"><div class="two"><select id="skLevel" aria-label="Current level">'+LEVELS.map(l=>'<option>'+l+'</option>').join('')+'</select><select id="skHours" aria-label="Hours per week"><option value="3">3 h/week</option><option value="5" selected>5 h/week</option><option value="8">8 h/week</option><option value="12">12 h/week</option></select></div><label class="muted">Target date<input id="skTarget" type="date"></label><div class="muted" id="skMsg"></div><div class="row"><button type="button" class="btn ghost grow" id="skEmpty">Create empty</button><button class="btn grow" id="skGo">Build with AI</button></div></form></div></div>');
$('#skillSheet').addEventListener('click',e=>{if(e.target.id==='skillSheet')$('#skillSheet').classList.remove('open')});
function openSkill(){$('#skillForm').reset();const d=parse(TODAY);d.setDate(d.getDate()+84);$('#skTarget').value=ymd(d);$('#skMsg').textContent='';$('#skGo').disabled=false;$('#skillSheet').classList.add('open');setTimeout(()=>$('#skName').focus(),50)}
const skBase=()=>({id:uid(),kind:'skill',title:$('#skName').value.trim(),goal:$('#skGoal').value.trim(),level:$('#skLevel').value,hours:+$('#skHours').value,target:$('#skTarget').value,start:TODAY,steps:[],ts:Date.now()});
function saveSkill(sk){save(sk);$('#skillSheet').classList.remove('open');if(tab!=='college')location.hash='college';toast('Roadmap ready')}
const cleanSteps=a=>(Array.isArray(a)?a:[]).slice(0,20).map((x,i)=>({title:String(x.title||'').slice(0,120),week:Math.max(1,Math.min(52,parseInt(x.week)||i+1)),resource:String(x.resource||'').slice(0,140),project:String(x.project||'').slice(0,120),done:false})).filter(x=>x.title);
$('#skEmpty').addEventListener('click',()=>{if(!$('#skName').value.trim()){$('#skName').focus();return}saveSkill(skBase())});
$('#skillForm').addEventListener('submit',async e=>{e.preventDefault();const sk=skBase();if(!sk.title)return;const weeks=sk.target?Math.max(2,Math.round(daysTo(sk.target)/7)):12;
  $('#skGo').disabled=true;$('#skMsg').textContent='Building your roadmap…';
  try{const res=await fetch('/api/assistant',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({system:'You design practical, week-by-week learning roadmaps for a college student and startup founder in India. Fit the time budget. Each step: one concrete milestone, the week number it should be done by, one well-known free resource described by name (course, book, docs or channel; no URLs), and an optional mini-project. 6 to 14 steps, ending with a portfolio-worthy project. Return ONLY JSON: {"steps":[{"title":"","week":1,"resource":"","project":""}]}',messages:[{role:'user',content:JSON.stringify({skill:sk.title,goal:sk.goal||null,currentLevel:sk.level,hoursPerWeek:sk.hours,weeksAvailable:weeks})}],tools:[]})});
    const d=await res.json().catch(()=>({}));if(!res.ok)throw new Error(res.status===503?'no_key':'x');const txt=(d.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('');
    sk.steps=cleanSteps(JSON.parse(txt.slice(txt.indexOf('{'),txt.lastIndexOf('}')+1)).steps);if(!sk.steps.length)throw new Error('x');saveSkill(sk)}
  catch(er){$('#skGo').disabled=false;$('#skMsg').textContent=er.message==='no_key'?'AI isn\'t available right now. Use "Create empty" and add steps yourself.':'Couldn\'t build it right now. Try again or create it empty.'}});

/* ---------- AI day plan ---------- */
const PK='plan:'+LK;let plan=null,planBusy=false,planErr='',planTried='';
try{const pl=JSON.parse(localStorage.getItem(PK)||'null');if(pl&&pl.date===TODAY)plan=pl.plan}catch(e){}
function planCtx(){
  const now=new Date(),soon=x=>x.date&&daysTo(x.date)<=7;
  const open=items.filter(x=>(x.kind==='task'||x.kind==='assign')&&!x.done&&(soon(x)||!x.date)).sort(byWhen).slice(0,25).map(x=>({id:x.id,kind:x.kind==='assign'?'assignment':'task',title:x.title,due:x.date||null,dueInDays:x.date?daysTo(x.date):null,time:x.time||null,priority:x.prio==3?'high':x.prio==1?'low':'normal',course:x.kind==='assign'?x.extra:undefined}));
  const meetings=items.filter(x=>x.kind==='meeting'&&x.date===TODAY&&!x.done).sort(byWhen).map(x=>({id:x.id,title:x.title,time:x.time||null,with:x.extra||null}));
  const follow=of('person').filter(p=>p.fu&&daysTo(p.fu)<=0).slice(0,6).map(p=>({name:p.title,company:p.extra,note:(p.note||'').slice(0,120)}));
  const m=inMon(of('txn'),TODAY.slice(0,7)),B=cfg.budgets||{},btot=Object.values(B).reduce((a,v)=>a+(+v||0),0);
  const subsSoon=of('sub').map(x=>({title:x.title,amount:x.amt,due:nextDue(x.day)})).filter(x=>daysTo(x.due)<=2);
  return {now:pad(now.getHours())+':'+pad(now.getMinutes()),date:TODAY,weekday:now.toLocaleDateString('en-IN',{weekday:'long'}),meetingsToday:meetings,openWork:open,followUpsDue:follow,weeklyFocus:(cfg.focus||[]).filter(Boolean),money:{spentThisMonth:tot(m,'out'),monthlyBudget:btot||null},billsDueSoon:subsSoon,learning:of('skill').map(sk=>{const i=nextStep(sk);return i<0?null:{skill:sk.title,nextStep:sk.steps[i].title,hoursPerWeek:sk.hours}}).filter(Boolean)};
}
async function makePlan(force){
  if(planBusy||(!force&&(plan||planTried===TODAY)))return;
  const c=planCtx();if(!force&&!c.meetingsToday.length&&!c.openWork.length&&!c.followUpsDue.length)return;
  planBusy=true;planTried=TODAY;planErr='';if(tab==='home'&&$('#planCard'))$('#planCard').outerHTML=planCard();
  const sys='You plan the day for Yugi, a college student and startup founder in India. Build a realistic, time-blocked plan for the REST of today starting from "now" (round up to the next half hour), ending by about 23:00. Rules: keep every meeting at its exact time; put high-priority and soonest-due work (assignments due today/tomorrow, overdue tasks) in the earliest deep-work slots; batch small admin, email and follow-ups together; include short breaks and a meal; if "learning" has items, add one focused learning block for the most behind skill\'s next step; at most 9 blocks; never invent meetings or deadlines. Return ONLY JSON, no prose: {"headline":"one encouraging sentence naming the top priority","blocks":[{"start":"HH:MM","end":"HH:MM","title":"short action","why":"short reason","ref":"id from input or empty","type":"meeting|deep|study|admin|followup|break"}],"tips":["max 3 short tips, e.g. a budget or bill nudge"]}';
  try{
    const res=await fetch('/api/assistant',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({system:sys,messages:[{role:'user',content:JSON.stringify(c)}],tools:[]})});
    const d=await res.json().catch(()=>({}));if(!res.ok)throw new Error(res.status===503?'no_key':d.error||'failed');
    const txt=(d.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('');const j=JSON.parse(txt.slice(txt.indexOf('{'),txt.lastIndexOf('}')+1));
    if(!Array.isArray(j.blocks))throw new Error('bad plan');
    plan={headline:String(j.headline||''),tips:(j.tips||[]).slice(0,3).map(String),blocks:j.blocks.slice(0,10).map(b=>({start:/^\d{1,2}:\d{2}$/.test(b.start)?b.start.padStart(5,'0'):'',end:/^\d{1,2}:\d{2}$/.test(b.end)?b.end.padStart(5,'0'):'',title:String(b.title||'').slice(0,90),why:String(b.why||'').slice(0,120),ref:String(b.ref||''),type:String(b.type||'')}))};
    try{localStorage.setItem(PK,JSON.stringify({date:TODAY,plan}))}catch(e){}
  }catch(e){planErr=e.message==='no_key'?'AI isn\'t available right now (check AI Gateway credits in Vercel).':'Couldn\'t make a plan right now.'}
  planBusy=false;if(tab==='home')render();
}
function planCard(){
  if(planBusy)return '<section class="hero plan" id="planCard" style="margin-top:14px"><div class="muted">AI day plan</div><div style="font-size:20px;font-weight:800;margin-top:4px">Planning your day…</div><p class="muted" style="margin:6px 0 0">Fitting your meetings, deadlines and follow-ups together.</p></section>';
  if(!plan)return '<div class="card row" id="planCard"><div class="grow"><div class="ttl">Want me to plan your day?</div><div class="muted">'+(planErr?esc(planErr):'A time-blocked schedule around your meetings, deadlines and follow-ups.')+'</div></div><button class="btn" id="planGo">Plan my day</button></div>';
  const rows=plan.blocks.map((b,i)=>{const ref=items.find(x=>x.id===b.ref),fixed=b.type==='meeting'||b.type==='break'||(ref&&ref.kind==='meeting'),gl=gcal({kind:'task',title:b.title,date:TODAY,time:b.start,dur:b.end&&b.start?Math.max(15,(+b.end.slice(0,2)*60+ +b.end.slice(3))-(+b.start.slice(0,2)*60+ +b.start.slice(3))):30,note:b.why});
    return '<li><div class="t">'+esc(b.start?fmtTime(b.start):'')+'</div><div><div style="font-weight:700">'+esc(b.title)+'</div>'+(b.why?'<div class="why">'+esc(b.why)+'</div>':'')+(fixed?'':'<div class="row" style="gap:12px;margin-top:4px"><button class="chip" style="background:#ffffff26;color:#fff;min-height:30px;padding:4px 10px" data-planadd="'+i+'">+ Add</button><a href="'+esc(gl)+'" target="_blank" rel="noopener" style="color:#fff;font-size:13px;font-weight:800;text-decoration:none">+ Google Cal</a></div>')+'</div></li>'}).join('');
  return '<section class="hero plan" id="planCard" style="margin-top:14px;background:radial-gradient(120% 90% at 100% 0,#2a0b10 0,#1a0a0c 60%)"><div class="row"><div class="grow"><div class="muted">AI day plan</div><div style="font-size:19px;font-weight:800;margin-top:2px">'+esc(plan.headline||'Your plan for today')+'</div></div><button class="chip" id="planGo" style="background:#ffffff26;color:#fff">Re-plan</button></div><ul class="agenda">'+rows+'</ul>'+(plan.tips.length?'<div style="margin-top:10px;display:grid;gap:6px">'+plan.tips.map(t=>'<div style="font-size:14px;color:#ffd6da">• '+esc(t)+'</div>').join('')+'</div>':'')+'<button class="btn" id="planAll" style="width:100%;margin-top:14px;background:#fff;color:var(--blue)">Add plan to my tasks</button></section>';
}
function addPlanBlocks(idx){if(!plan)return;const list=(idx||plan.blocks.map((_,i)=>i)).map(i=>plan.blocks[i]).filter(b=>b&&b.type!=='meeting'&&b.type!=='break'&&!(items.find(x=>x.id===b.ref)||{}).kind?.startsWith('meet')&&!items.some(x=>x.kind==='task'&&x.date===TODAY&&x.title===b.title));
  saveMany(list.map((b,n)=>({id:uid(),kind:'task',title:b.title,date:TODAY,time:b.start,extra:'AI plan',prio:2,note:b.why,done:false,stage:0,ts:Date.now()+n})));toast(list.length?'Added '+list.length+' to today':'Already added')}

/* ---------- My QR contact card ---------- */
document.body.insertAdjacentHTML('beforeend','<div class="sheet" id="qrSheet" role="dialog" aria-modal="true" aria-labelledby="qrH"><div class="panel"><div class="grab"></div><div class="row"><h2 id="qrH" class="grow" style="font-size:22px">My QR contact card</h2><button class="btn ghost" data-close>Done</button></div><p class="muted" style="margin:6px 0 0">People scan this, chat with your Claude agent (or fill a form), and land in your Contacts with a summary and a follow-up in 2 days.</p><div class="qrbox"><img id="qrImg" alt="QR code for your contact page"></div><div class="muted" id="qrLink" style="text-align:center;margin-top:8px;font-size:13px;overflow-wrap:anywhere"></div><div class="row" style="margin-top:10px"><button class="btn grow" id="qrShare">Share</button><button class="btn ghost grow" id="qrCopy">Copy link</button><a class="btn ghost grow" id="qrDl" download="Yugi-QR.png" style="display:grid;place-items:center;text-decoration:none">Save</a></div><form class="form" id="qrForm" style="margin-top:18px"><div class="ttl">What visitors see</div><input id="cName" placeholder="Your name" maxlength="80"><div class="two"><input id="cRole" placeholder="Role, e.g. Founder" maxlength="60"><input id="cCo" placeholder="Startup" maxlength="80"></div><div class="two"><input id="cPhone" type="tel" placeholder="Phone (optional)" maxlength="30"><input id="cEmail" type="email" placeholder="Email (optional)" maxlength="120"></div><input id="cLi" placeholder="LinkedIn (optional)" maxlength="200" autocapitalize="off"><textarea id="cNote" rows="2" placeholder="One line on what you\'re building" maxlength="300"></textarea><div class="ttl" style="margin-top:8px">Claude QR agent</div><label class="row" style="font-weight:700"><input type="checkbox" id="cAgent" style="width:22px;min-height:22px" checked> Let Claude chat with people who scan</label><textarea id="cBrief" rows="3" placeholder="Tell your agent what to say or ask, e.g. We\'re hiring a React intern. Ask investors about their cheque size. Mention our demo day on 20 Dec." maxlength="1200"></textarea><p class="muted" style="margin:0;font-size:13px">Visitors can see what the agent says, so keep private details out of these instructions.</p><button class="btn">Save card</button><button type="button" class="btn ghost" id="qrNew">Turn off this QR & make a new one</button><p class="muted" style="margin:0;font-size:13px">Anyone with the QR can see these card details. Leave phone/email empty to keep them private.</p></form></div></div>');
$('#qrSheet').addEventListener('click',e=>{if(e.target.id==='qrSheet')$('#qrSheet').classList.remove('open');if(e.target.closest('[data-close]'))$('#qrSheet').classList.remove('open')});
let myLink=null;const qrUrl=()=>location.origin+'/c/'+myLink.token;
const rtok=()=>{const a=new Uint8Array(18);crypto.getRandomValues(a);return btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
async function newLink(card){const token=rtok();const {error}=await sb.from('contact_links').insert({token,user_id:H.userId,card});if(error)throw error;myLink={token,card}}
async function drawQR(){const u=qrUrl();$('#qrLink').textContent=u;const img=await H.qr(u);$('#qrImg').src=img;$('#qrDl').href=img;const c=myLink.card||{};
  [['cName','name'],['cRole','role'],['cCo','company'],['cPhone','phone'],['cEmail','email'],['cLi','linkedin'],['cNote','note'],['cBrief','agent_brief']].forEach(([i,k])=>$('#'+i).value=c[k]||'');$('#cAgent').checked=c.agent_on!==false}
async function openQR(){$('#qrSheet').classList.add('open');$('#qrLink').textContent='Loading…';
  try{const {data,error}=await sb.from('contact_links').select('token,card').eq('active',true).order('created_at',{ascending:false}).limit(1);if(error)throw error;
    myLink=data[0]||null;if(!myLink)await newLink({name:H.firstName||'Yugi',role:'Founder'});await drawQR()}catch(e){console.error(e);$('#qrLink').textContent='Couldn\'t load your QR. Check your connection.'}}
const cardFromForm=()=>({name:$('#cName').value.trim(),role:$('#cRole').value.trim(),company:$('#cCo').value.trim(),phone:$('#cPhone').value.trim(),email:$('#cEmail').value.trim(),linkedin:$('#cLi').value.trim(),note:$('#cNote').value.trim(),agent_on:$('#cAgent').checked,agent_brief:$('#cBrief').value.trim()});
$('#qrForm').addEventListener('submit',async e=>{e.preventDefault();if(!myLink)return;const card=cardFromForm();const {error}=await sb.from('contact_links').update({card}).eq('token',myLink.token);if(error){fail(error);return}myLink.card=card;toast('Card saved')});
$('#qrNew').addEventListener('click',async()=>{if(!myLink)return;const old=myLink.token;const {error}=await sb.from('contact_links').update({active:false}).eq('token',old);if(error){fail(error);return}try{await newLink(cardFromForm());await drawQR();toast('New QR ready. The old one no longer works')}catch(er){fail(er)}});
$('#qrCopy').addEventListener('click',()=>{if(myLink)navigator.clipboard.writeText(qrUrl()).then(()=>toast('Link copied'),()=>toast('Copy not allowed'))});
$('#qrShare').addEventListener('click',async()=>{if(!myLink)return;const data={title:'Connect with '+((myLink.card||{}).name||'me'),url:qrUrl()};if(navigator.share){try{await navigator.share(data)}catch(e){}}else navigator.clipboard.writeText(data.url).then(()=>toast('Link copied'),()=>{})});

/* ---------- CSV import ---------- */
function parseCSV(text){text=text.replace(/^﻿/,'');const first=text.split(/\r?\n/)[0]||'',delim=(first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?';':(first.includes('\t')&&!first.includes(',')?'\t':',');
  const rows=[];let row=[],f='',q=false;for(let i=0;i<text.length;i++){const c=text[i];if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===delim){row.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(f);f='';if(row.some(v=>v.trim()))rows.push(row);row=[]}else f+=c}
  row.push(f);if(row.some(v=>v.trim()))rows.push(row);return rows}
const norm=h=>String(h||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const MAP={
  txn:{date:['date','txn date','transaction date','value date','posting date','tran date'],title:['description','narration','title','details','particulars','remarks','merchant','name','note'],amt:['amount','amt','amount inr','transaction amount','value'],type:['type','dr cr','cr dr','debit credit','transaction type'],debit:['debit','withdrawal','withdrawal amt','withdrawals','debit amount','dr','money out','paid out'],credit:['credit','deposit','deposit amt','deposits','credit amount','cr','money in','paid in'],cat:['category'],acct:['account'],method:['method','mode','payment method','payment mode']},
  person:{title:['name','full name','contact','founder','person'],first:['first name','given name'],last:['last name','family name','surname'],extra:['company','startup','organization','organisation','company name'],role:['role','title','designation','position','job title'],tag:['tag','relationship','type','category','label'],phone:['phone','mobile','phone number','whatsapp','phone 1 value','mobile number','contact number'],email:['email','e mail','email address','e mail 1 value'],li:['linkedin','linkedin url','url','profile url'],met:['met at','met','event','source','where met'],fu:['follow up','follow up date','next follow up'],note:['notes','note','comments','about']},
  plan:{kind:['kind','type','item type'],title:['title','task','name','assignment','subject','description','item'],date:['date','due','due date','deadline','when'],time:['time','start time'],extra:['course','with','project','attendee','class'],prio:['priority','prio'],note:['notes','note','link','details']}};
const IK={txn:'Transactions (bank / UPI statement)',person:'Founder contacts',plan:'Tasks, meetings & assignments'};
const HELP={txn:'Date, Description/Narration, Amount (negative = expense) or separate Debit/Withdrawal and Credit/Deposit columns. Optional: Type (debit/credit), Category, Account, Method. Missing categories are guessed from the description (Swiggy → Food, AWS → Software…).',person:'Name (or First/Last name), Company, Role, Tag (Mentor, Investor…), Phone, Email, LinkedIn, Met at, Follow up date, Notes. Google Contacts and LinkedIn Connections exports work as-is.',plan:'Title, Kind (task / meeting / assignment), Date or Due, Time, Course or With, Priority (high/normal/low), Notes. Kind defaults to assignment if a Course column exists, else task.'};
const SAMPLE={txn:'Date,Description,Debit,Credit,Account\n05/12/2026,UPI-SWIGGY-ORDER,340,,Personal\n06/12/2026,NEFT-PILOT CUSTOMER,,15000,Startup\n07/12/2026,AWS INVOICE,4200,,Startup',person:'Name,Company,Role,Tag,Phone,Email,LinkedIn,Met at,Follow up,Notes\nKavya Iyer,FinStack,Founder,Founder friend,+919900000000,kavya@example.com,kavyaiyer,TiE Bangalore,2026-12-15,Offered angel intros',plan:'Kind,Title,Due,Time,Course,Priority\nassignment,DBMS lab record,2026-12-12,,DBMS,high\nmeeting,Mentor check-in,2026-12-14,17:00,Rahul,\ntask,Update pitch deck,2026-12-11,,,normal'};
let iKind='txn',iRows=null,iAcct='Personal';
function guessCat(t){t=t.toLowerCase();const R=[[/swiggy|zomato|restaurant|cafe|food|domino|starbucks|blinkit|zepto|bigbasket/,'Food'],[/uber|ola|rapido|metro|irctc|petrol|fuel|fastag|redbus|indigo|air ?india/,'Transport'],[/rent|landlord|pg |hostel/,'Rent'],[/amazon|flipkart|myntra|ajio|nykaa|meesho/,'Shopping'],[/electric|bescom|airtel|jio|vi |broadband|recharge|bill/,'Bills'],[/fee|college|university|udemy|coursera|book/,'Education'],[/pharm|apollo|hospital|clinic|medic|1mg/,'Health'],[/netflix|spotify|hotstar|prime video|bookmyshow|pvr|youtube/,'Entertainment'],[/aws|google cloud|gcp|azure|github|notion|vercel|figma|slack|openai|anthropic|zoom|godaddy|hosting|domain|saas/,'Software'],[/ads|meta|facebook|instagram|linkedin ads|marketing|google ads/,'Marketing'],[/salary|payroll|stipend paid|intern/,'Salaries']];for(const [re,c] of R)if(re.test(t))return c;return 'Other'}
function guessInCat(t){t=t.toLowerCase();if(/stipend|salary|payroll/.test(t))return'Stipend/Salary';if(/grant/.test(t))return'Grant';if(/invest|angel|seed|safe/.test(t))return'Investment';if(/freelance|upwork|fiverr/.test(t))return'Freelance';if(/customer|invoice|razorpay|stripe|payment from|pilot/.test(t))return'Revenue';return'Other'}
const num=v=>{if(v==null)return NaN;let s=String(v).trim();if(!s)return NaN;const neg=/^\(.*\)$/.test(s)||/^-/.test(s)||/\bdr\b/i.test(s);s=s.replace(/[^\d.]/g,'');const n=parseFloat(s);return isNaN(n)?NaN:(neg?-n:n)};
function pDate(v){v=String(v||'').trim();if(!v)return'';let m;
  if(m=v.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))return m[1]+'-'+pad(+m[2])+'-'+pad(+m[3]);
  if(m=v.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/)){let y=+m[3];if(y<100)y+=2000;let d=+m[1],mo=+m[2];if(mo>12&&d<=12)[d,mo]=[mo,d];return y+'-'+pad(mo)+'-'+pad(d)}
  if(m=v.match(/^(\d{1,2})[ -]([A-Za-z]{3,})[ -,]*(\d{2,4})/)){const mo='janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2].slice(0,3).toLowerCase())/3+1;if(mo>0){let y=+m[3];if(y<100)y+=2000;return y+'-'+pad(mo)+'-'+pad(+m[1])}}
  const d=new Date(v);return isNaN(d)?'':ymd(d)}
function pTime(v){const m=String(v||'').trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);if(!m)return'';let h=+m[1];if(m[3]){h=h%12+(/pm/i.test(m[3])?12:0)}return h<24?pad(h)+':'+pad(+(m[2]||0)):''}
function colIdx(head,kind){const H=head.map(norm),out={};for(const [f,names] of Object.entries(MAP[kind])){let i=H.findIndex(h=>names.includes(h));if(i<0)i=H.findIndex(h=>names.some(n=>n.length>3&&h.includes(n)));if(i>=0&&!Object.values(out).includes(i))out[f]=i}return out}
function convert(rows,kind){
  const head=rows[0],ix=colIdx(head,kind),g=(r,f)=>ix[f]!=null?String(r[ix[f]]??'').trim():'';const out=[],skipped=[];
  rows.slice(1).forEach((r,n)=>{const base={id:uid(),ts:Date.now()+n};
    if(kind==='txn'){let a=num(g(r,'amt')),type='';const dr=num(g(r,'debit')),cr=num(g(r,'credit'));
      if(!isNaN(dr)&&dr!==0){a=Math.abs(dr);type='out'}else if(!isNaN(cr)&&cr!==0){a=Math.abs(cr);type='in'}
      else if(!isNaN(a)){const t=g(r,'type').toLowerCase();type=/^(cr|credit|in|income|deposit)/.test(t)?'in':/^(dr|debit|out|expense|withdraw)/.test(t)?'out':a<0?'out':'in';a=Math.abs(a)}
      const title=g(r,'title')||'Imported transaction',date=pDate(g(r,'date'));
      if(!(a>0)||!date){skipped.push(n+2);return}
      const cats=type==='in'?CATS.in:CATS.out,cc=cats.find(c=>c.toLowerCase()===g(r,'cat').toLowerCase());
      const ac=/start|business|company/i.test(g(r,'acct'))?'Startup':/person|self|own/i.test(g(r,'acct'))?'Personal':iAcct;
      const me=['UPI','Card','Cash','Bank'].find(m=>new RegExp(m,'i').test(g(r,'method')||title))||(/neft|imps|rtgs|transfer/i.test(title)?'Bank':'UPI');
      out.push({...base,kind:'txn',type,amt:Math.round(a*100)/100,title:title.slice(0,120),cat:cc||(type==='in'?guessInCat(title):guessCat(title)),acct:ac,method:me,date})}
    else if(kind==='person'){const name=g(r,'title')||[g(r,'first'),g(r,'last')].filter(Boolean).join(' ');if(!name){skipped.push(n+2);return}
      const tg=PTAGS.find(t=>t.toLowerCase()===g(r,'tag').toLowerCase())||(/invest|angel|vc/i.test(g(r,'tag')+g(r,'role'))?'Investor':/mentor/i.test(g(r,'tag')+g(r,'role'))?'Mentor':/advis/i.test(g(r,'tag')+g(r,'role'))?'Advisor':/founder|ceo/i.test(g(r,'role'))?'Founder friend':'Other');
      out.push({...base,kind:'person',title:name.slice(0,80),extra:g(r,'extra'),role:g(r,'role'),tag:tg,phone:g(r,'phone'),email:g(r,'email'),li:g(r,'li'),met:g(r,'met'),fu:pDate(g(r,'fu')),note:g(r,'note'),last:''})}
    else{const title=g(r,'title');if(!title){skipped.push(n+2);return}const k=g(r,'kind').toLowerCase();
      const kind2=/meet|call/.test(k)?'meeting':/assign|home|lab|project|exam/.test(k)?'assign':/task|todo/.test(k)?'task':(ix.extra!=null&&/course|class/.test(norm(head[ix.extra]))?'assign':'task');
      const p=g(r,'prio').toLowerCase();
      out.push({...base,kind:kind2,title:title.slice(0,140),date:pDate(g(r,'date')),time:pTime(g(r,'time')),extra:g(r,'extra'),prio:/high|urgent|1|p1/.test(p)?3:/low|p3/.test(p)?1:2,note:g(r,'note'),done:false,stage:0})}});
  let dupes=0;const key=x=>x.kind==='txn'?[x.date,x.amt,x.type,x.title.toLowerCase()].join('|'):x.kind==='person'?(x.email||x.phone||x.title).toLowerCase():[x.kind,x.title.toLowerCase(),x.date].join('|');
  const have=new Set(items.filter(x=>x.kind===(kind==='plan'?x.kind:kind)).map(key));const fresh=out.filter(x=>{const k=key(x);if(have.has(k)){dupes++;return false}have.add(k);return true});
  return {list:fresh,skipped,dupes,ix,head}}
function renderImport(){
  $('#iKinds').innerHTML=Object.entries(IK).map(([k,n])=>'<button type="button" class="chip'+(k===iKind?' on':'')+'" data-ikind="'+k+'">'+esc(n)+'</button>').join('');
  $('#iHelp').textContent=HELP[iKind];
  $('#iOpts').innerHTML=iKind==='txn'?'<label class="muted">Default account<select id="iAcct"><option'+(iAcct==='Personal'?' selected':'')+'>Personal</option><option'+(iAcct==='Startup'?' selected':'')+'>Startup</option></select></label>':'';
  if(!iRows){$('#iPrev').innerHTML='';return}
  const c=convert(iRows,iKind),found=Object.keys(c.ix).map(f=>esc(c.head[c.ix[f]])+' → '+f).join(', ');
  const cols=iKind==='txn'?[['date','Date'],['title','Description'],['cat','Category'],['amt','Amount']]:iKind==='person'?[['title','Name'],['extra','Company'],['tag','Tag'],['phone','Phone']]:[['kind','Kind'],['title','Title'],['date','Date'],['extra','Course/with']];
  $('#iPrev').innerHTML='<div class="card" style="margin-top:12px"><div class="ttl">'+c.list.length+' new row'+(c.list.length===1?'':'s')+' ready</div><div class="muted">'+(c.dupes?c.dupes+' duplicate'+(c.dupes>1?'s':'')+' skipped. ':'')+(c.skipped.length?c.skipped.length+' row'+(c.skipped.length>1?'s':'')+' missing required data (lines '+c.skipped.slice(0,6).join(', ')+(c.skipped.length>6?'…':'')+'). ':'')+'Matched: '+(found||'nothing yet')+'</div>'
    +(c.list.length?'<div class="scroll"><table class="ptab"><thead><tr>'+cols.map(x=>'<th>'+x[1]+'</th>').join('')+'</tr></thead><tbody>'+c.list.slice(0,6).map(x=>'<tr>'+cols.map(([f])=>'<td'+(f==='amt'?' style="text-align:right;font-weight:800"':'')+'>'+esc(f==='amt'?(x.type==='in'?'+':'−')+INR(x.amt):f==='kind'?KINDS[x[f]]:f==='date'&&x.date?parse(x.date).toLocaleDateString(undefined,{day:'numeric',month:'short'}):x[f]||'')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+(c.list.length>6?'<div class="muted" style="margin-top:6px">…and '+(c.list.length-6)+' more</div>':'')+'<button class="btn" id="iGo" style="width:100%;margin-top:12px">Import '+c.list.length+' '+(iKind==='txn'?'transactions':iKind==='person'?'contacts':'items')+'</button>':'')+'</div>';}
function openImport(k){iKind=k||'txn';iRows=null;$('#iFile').value='';renderImport();$('#importSheet').classList.add('open')}
function readFile(f){if(!f)return;if(f.size>5e6){toast('File is over 5 MB');return}const rd=new FileReader();rd.onload=()=>{const rows=parseCSV(String(rd.result));if(rows.length<2){toast('No rows found in that file');iRows=null}else iRows=rows;renderImport()};rd.readAsText(f)}
$('#iFile').addEventListener('change',e=>readFile(e.target.files[0]));
const dz=$('#iDrop');['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('over')}));['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('over')}));dz.addEventListener('drop',e=>readFile(e.dataTransfer.files[0]));
$('#importSheet').addEventListener('click',e=>{const k=e.target.closest('[data-ikind]');if(k){iKind=k.dataset.ikind;renderImport();return}
  if(e.target.id==='iGo'){const c=convert(iRows,iKind);saveMany(c.list);$('#importSheet').classList.remove('open');toast('Imported '+c.list.length);iRows=null;return}
  if(e.target.id==='iSample')navigator.clipboard.writeText(SAMPLE[iKind]).then(()=>toast('Sample copied. Paste into a sheet'),()=>toast('Copy not allowed here'))});
$('#importSheet').addEventListener('change',e=>{if(e.target.id==='iAcct'){iAcct=e.target.value;renderImport()}});

function render(){
  $('#view').innerHTML=V[tab]();
  if(tab==='home')setTimeout(()=>makePlan(false),0);
  $('#tabs').innerHTML=TABS.map(([k,n,d])=>'<a href="#'+k+'" class="'+(k===tab?'on':'')+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'+n+'</a>').join('');
}
function route(){const h=location.hash.slice(1);tab=V[h]?h:'home';render();scrollTo(0,0)}
addEventListener('hashchange',route);

{const L=$('#launch');if(L){$('#lDate').textContent=new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'});$('#enter').addEventListener('click',()=>{try{sessionStorage.setItem('yugi-launched','1')}catch(e){}L.classList.add('out');setTimeout(()=>L.remove(),380)})}}
$('#hello').textContent='Hi, '+(H.firstName||'Yugi');
const now=new Date();$('#today').textContent=now.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'});

document.addEventListener('click',e=>{
  const t=e.target.closest('[data-done],[data-del],[data-day],[data-close],#sample,#clearDone,[data-mon],[data-acct],[data-paysub],#copyCsv,#useBurn,#gConnect,#myQr,#newSkill,[data-step],[data-skweek],[data-skdel],#planGo,[data-planadd],#planAll,[data-import],[data-ptag],[data-touch],[data-editp],[data-copy]');if(!t)return;
  if(t.id==='myQr'){openQR();return}
  if(t.id==='newSkill'){openSkill();return}
  if(t.dataset.step){const [sid,i]=t.dataset.step.split(':');const sk=items.find(x=>x.id===sid);if(sk){const steps=sk.steps.map((st,k)=>k===+i?{...st,done:!st.done}:st);save({...sk,steps});if(steps.every(x=>x.done))toast('Roadmap complete! 🐯')}return}
  if(t.dataset.skweek){scheduleStep(t.dataset.skweek);return}
  if(t.dataset.skdel){del(t.dataset.skdel);return}
  if(t.id==='planGo'){makePlan(true);return}
  if(t.dataset.planadd!==undefined){addPlanBlocks([+t.dataset.planadd]);t.textContent='Added';t.disabled=true;return}
  if(t.id==='planAll'){addPlanBlocks(null);return}
  if(t.id==='gConnect'){t.disabled=true;t.textContent='Opening Google…';H.connectGoogle().catch(er=>{console.error(er);t.disabled=false;t.textContent='Connect Gmail & Drive';toast(/shared|scope/i.test(String(er&&(er.errors?.[0]?.code||er.message)))?'Google needs custom credentials in Clerk (see README)':'Couldn\'t open Google. Try again')});return}
  if(t.dataset.import){openImport(t.dataset.import);return}
  if(t.dataset.ptag){ptag=t.dataset.ptag;render();return}
  if(t.dataset.touch){const p=items.find(x=>x.id===t.dataset.touch);if(p){save({...p,last:TODAY,fu:p.fu&&daysTo(p.fu)<=0?'':p.fu});toast('Marked as contacted')}return}
  if(t.dataset.editp){openPerson(items.find(x=>x.id===t.dataset.editp));return}
  if(t.dataset.copy){navigator.clipboard.writeText(t.dataset.copy).then(()=>toast('Number copied'),()=>toast('Copy not allowed here'));return}
  if(t.dataset.mon){mon=monAdd(mon,+t.dataset.mon);render();return}
  if(t.dataset.acct){acct=t.dataset.acct;render();return}
  if(t.dataset.paysub){const x=items.find(i=>i.id===t.dataset.paysub);if(x){save({id:uid(),kind:'txn',type:'out',amt:+x.amt,title:x.title,cat:x.cat||'Bills',acct:x.acct||'Personal',method:'Card',date:TODAY,ts:Date.now()});toast('Payment logged')}return}
  if(t.id==='useBurn'){cfg.burn=String(Math.round(avgBurn()));saveCfg();render();return}
  if(t.id==='copyCsv'){const rows=[['date','type','title','category','account','method','amount']].concat(inMon(txAll(),mon).map(x=>[x.date,x.type==='in'?'income':'expense',x.title,x.cat,x.acct,x.method,x.amt]));const csv=rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');navigator.clipboard.writeText(csv).then(()=>toast('CSV copied. Paste into Sheets or Excel'),()=>toast('Copy not allowed here'));return}
  if(t.dataset.done){const it=items.find(x=>x.id===t.dataset.done);if(it)save({...it,done:!it.done})}
  else if(t.dataset.del)del(t.dataset.del);
  else if(t.dataset.day){selDay=t.dataset.day;render()}
  else if(t.hasAttribute('data-close'))t.closest('.sheet').classList.remove('open');
  else if(t.id==='clearDone')of('task').filter(x=>x.done).forEach(x=>del(x.id));
  else if(t.id==='sample')loadSample();
});
document.addEventListener('change',e=>{const t=e.target;
  if(t.dataset.stage){const it=items.find(x=>x.id===t.dataset.stage);if(it)save({...it,stage:+t.value})}
  if(t.id==='pickDay'&&t.value){selDay=t.value;render()}
  if(t.dataset.budget!==undefined)render();});
document.addEventListener('input',e=>{const t=e.target;
  if(t.dataset.handle){cfg.handles[t.dataset.handle]=t.value.trim();saveCfg()}
  else if(t.dataset.focus){cfg.focus[+t.dataset.focus]=t.value;saveCfg()}
  else if(t.dataset.budget!==undefined){cfg.budgets={...(cfg.budgets||{}),[t.dataset.budget]:t.value.replace(/[^\d.]/g,'')};saveCfg()}
  else if(t.id==='txSearch'){txq=t.value;$('#txList').innerHTML=txList()}
  else if(t.id==='pSearch'){pq=t.value;$('#pList').innerHTML=pList()}
  else if(t.id==='cash'||t.id==='burn'){cfg[t.id]=t.value.replace(/[^\d.]/g,'');saveCfg();const c=parseFloat(cfg.cash)||0,b=parseFloat(cfg.burn)||0,o=$('#runOut');if(o){o.textContent=b>0?(c/b).toFixed(1):'—';o.style.color=b>0&&c/b<6?'var(--red)':'var(--blue)'}}});
document.addEventListener('submit',e=>{if(e.target.classList.contains('skAdd')){e.preventDefault();const sk=items.find(x=>x.id===e.target.dataset.skill),v=e.target.querySelector('input').value.trim();if(sk&&v){const st=sk.steps||[];save({...sk,steps:[...st,{title:v.slice(0,120),week:(st.at(-1)||{}).week||1,resource:'',project:'',done:false}]})}return}
  if(e.target.classList.contains('goalAdd')){e.preventDefault();const g=items.find(x=>x.id===e.target.dataset.goal),v=parseFloat(e.target.querySelector('input').value.replace(/[^\d.]/g,''));if(g&&v>0){save({...g,saved:(+g.saved||0)+v});toast('Added to '+g.title)}return}
  if(e.target.id!=='ideaForm')return;e.preventDefault();const v=$('#ideaIn').value.trim();if(v)save({id:uid(),kind:'idea',title:v,ts:Date.now()})});
document.querySelectorAll('.sheet').forEach(s=>s.addEventListener('click',e=>{if(e.target===s)s.classList.remove('open')}));

function setKind(k){kind=k;$('#kindChips').innerHTML=Object.entries(KINDS).filter(([x])=>AG(x)||x==='contact').map(([x,n])=>'<button type="button" class="chip'+(x===k?' on':'')+'" data-kind="'+x+'">'+n+'</button>').join('');$('#fExtra').placeholder={task:'Project (optional)',meeting:'With whom',assign:'Course, e.g. DBMS',contact:'Firm / role'}[k];$('#fTime').style.display=k==='contact'?'none':'';$('#fDate').style.display=k==='contact'?'none':''}
$('#kindChips').addEventListener('click',e=>{const b=e.target.closest('[data-kind]');if(b)setKind(b.dataset.kind)});
$('#fab').addEventListener('click',()=>{if(tab==='money'){openMoney();return}if(tab==='people'){openPerson();return}setKind({college:'assign',calendar:'meeting',founder:'contact'}[tab]||'task');$('#addForm').reset();$('#fDate').value=tab==='calendar'?selDay:TODAY;$('#addSheet').classList.add('open');setTimeout(()=>$('#fTitle').focus(),50)});
$('#addForm').addEventListener('submit',e=>{e.preventDefault();save({id:uid(),kind,title:$('#fTitle').value.trim(),date:kind==='contact'?'':$('#fDate').value,time:kind==='contact'?'':$('#fTime').value,extra:$('#fExtra').value.trim(),prio:+$('#fPrio').value,note:$('#fNote').value.trim(),done:false,stage:0,ts:Date.now()});$('#addSheet').classList.remove('open');toast(KINDS[kind]+' added')});

function loadSample(){
  const d=n=>{const x=parse(TODAY);x.setDate(x.getDate()+n);return ymd(x)};
  [{kind:'meeting',title:'Co-founder stand-up',date:d(0),time:'09:30',extra:'Arjun',note:'https://meet.google.com/'},{kind:'task',title:'Reply to pilot customer email',date:d(0),time:'11:00',prio:3},{kind:'assign',title:'DBMS lab record – normalization',date:d(1),extra:'DBMS',prio:3},{kind:'meeting',title:'Angel investor intro call',date:d(2),time:'16:00',extra:'Riya, Seed Fund'},{kind:'assign',title:'OS mini-project report',date:d(5),extra:'Operating Systems'},{kind:'task',title:'Update pitch deck traction slide',date:d(3)},{kind:'contact',title:'Riya Mehta',extra:'Angel · ex-founder',stage:1},{kind:'idea',title:'Campus ambassador referral program'},
   {kind:'txn',type:'in',amt:25000,title:'Internship stipend',cat:'Stipend/Salary',acct:'Personal',method:'Bank',date:d(-8)},
   {kind:'txn',type:'out',amt:340,title:'Swiggy dinner',cat:'Food',acct:'Personal',method:'UPI',date:d(-1)},
   {kind:'txn',type:'out',amt:180,title:'Metro + auto',cat:'Transport',acct:'Personal',method:'UPI',date:d(0)},
   {kind:'txn',type:'out',amt:4200,title:'AWS + domain',cat:'Software',acct:'Startup',method:'Card',date:d(-4)},
   {kind:'txn',type:'out',amt:6000,title:'Instagram ads test',cat:'Marketing',acct:'Startup',method:'Card',date:d(-2)},
   {kind:'txn',type:'in',amt:15000,title:'First pilot payment',cat:'Revenue',acct:'Startup',method:'Bank',date:d(-3)},
   {kind:'sub',title:'Spotify',amt:119,cat:'Entertainment',acct:'Personal',day:parse(d(6)).getDate()},
   {kind:'sub',title:'Notion Plus',amt:830,cat:'Software',acct:'Startup',day:parse(d(12)).getDate()},
   {kind:'person',title:'Arjun Rao',extra:'Your co-founder',role:'CTO',tag:'Co-founder',phone:'+91 98450 00000',met:'College hackathon',last:d(0),note:'Owns backend + infra.'},
   {kind:'person',title:'Kavya Iyer',extra:'FinStack',role:'Founder & CEO',tag:'Founder friend',phone:'+91 99000 00000',email:'kavya@example.com',met:'TiE Bangalore',last:d(-40),fu:d(0),note:'Raised pre-seed in 2026. Offered to intro her angels. Send her our deck.'},
   {kind:'person',title:'Rahul Menon',extra:'Campus Incubator',role:'Mentor',tag:'Mentor',email:'rahul@example.com',last:d(-12),fu:d(4),note:'Monthly check-in on GTM.'},
   {kind:'skill',title:'DSA in Java',goal:'Clear product-company placement rounds',level:'Some basics',hours:6,target:d(70),start:d(-14),steps:[['Arrays, strings & two pointers',1,'NeetCode 150: Arrays section',''],['Hashing & sliding window',2,'Striver A2Z sheet',''],['Recursion & backtracking',3,'Abdul Bari recursion lectures','N-Queens visualiser'],['Linked lists & stacks',4,'GeeksforGeeks practice',''],['Binary search on answers',5,'Striver binary search playlist',''],['Trees & BST',6,'NeetCode trees',''],['Graphs: BFS/DFS, topo sort',8,'William Fiset graph theory','Campus route finder'],['Dynamic programming',10,'Aditya Verma DP playlist',''],['Mock interviews',10,'Pramp / peers','']].map((x,i)=>({title:x[0],week:x[1],resource:x[2],project:x[3],done:i<2}))},
   {kind:'goal',title:'New MacBook',target:120000,saved:35000,date:d(180)}].forEach((x,i)=>save({id:uid(),done:false,prio:2,stage:0,note:'',extra:'',time:'',ts:Date.now()+i,...x}));
  toast('Example day loaded');
}

/* ---------- AI assistant ---------- */
let hist=[];
const SUG=['Make me a 10-week DSA roadmap','Find my latest internship emails','Summarise my pitch deck from Drive','Plan my day','Spent 250 on lunch via UPI','How is my spending this month?','What\'s due this week?','Team sync tomorrow 10am with Arjun','DSA assignment due Monday'];
function msg(role,text){const e=document.createElement('div');e.className='msg '+(role==='user'?'me':'ai');e.textContent=text;$('#msgs').appendChild(e);e.scrollIntoView({block:'end'});return e}
$('#aiSuggest').innerHTML=SUG.map(s=>'<button type="button" class="chip">'+esc(s)+'</button>').join('');
$('#aiSuggest').addEventListener('click',e=>{const b=e.target.closest('.chip');if(b){$('#aiIn').value=b.textContent;$('#aiForm').requestSubmit()}});
$('#openAi').addEventListener('click',()=>{$('#aiSheet').classList.add('open');if(!$('#msgs').children.length)msg('ai','Hi '+(H.firstName||'Yugi')+'! I\'m your Claude agent. Tell me what\'s coming up — meetings, assignments, tasks — and I\'ll add them. I can also plan your day or tell you what\'s due.');setTimeout(()=>$('#aiIn').focus(),50)});
async function gapi(body){const r=await fetch('/api/google',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Google request failed');return d}
const GTOOLS=[{name:'gmail_search',description:'Search Yugi\'s Gmail (read-only). Use Gmail search syntax, e.g. "from:amazon newer_than:30d", "subject:internship", "is:unread", "has:attachment invoice". Returns sender, subject, date, snippet, id.',inputSchema:{type:'object',properties:{q:{type:'string'},max:{type:'integer',description:'1-15, default 8'}},required:['q']},execute:i=>gapi({action:'gmail_search',q:i.q,max:i.max||8})},
 {name:'gmail_read',description:'Read the full text of one email by id from gmail_search.',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']},execute:i=>gapi({action:'gmail_read',id:i.id})},
 {name:'drive_search',description:'Search Yugi\'s Google Drive files by name or content (read-only). Empty q lists recent files.',inputSchema:{type:'object',properties:{q:{type:'string'},max:{type:'integer'}},required:['q']},execute:i=>gapi({action:'drive_search',q:i.q,max:i.max||10})},
 {name:'drive_read',description:'Read the text of a Drive file by id (Google Docs, Sheets as CSV, Slides, text files).',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']},execute:i=>gapi({action:'drive_read',id:i.id})}];
const tools0=[{name:'add_contact',description:'Save a founder/mentor/investor contact to Yugi\'s network.',inputSchema:{type:'object',properties:{title:{type:'string',description:'full name'},extra:{type:'string',description:'startup/company'},role:{type:'string'},tag:{type:'string',enum:PTAGS},phone:{type:'string'},email:{type:'string'},li:{type:'string'},met:{type:'string'},fu:{type:'string',description:'follow-up date YYYY-MM-DD'},note:{type:'string'}},required:['title']},execute(i){save({id:uid(),kind:'person',ts:Date.now(),last:'',tag:'Founder friend',...i});return {ok:true}}},
 {name:'add_transaction',description:'Log money: an expense (type out) or income (type in) in rupees.',inputSchema:{type:'object',properties:{type:{type:'string',enum:['in','out']},amt:{type:'number'},title:{type:'string'},cat:{type:'string',enum:[...new Set([...CATS.out,...CATS.in])]},acct:{type:'string',enum:['Personal','Startup']},method:{type:'string',enum:['UPI','Card','Cash','Bank']},date:{type:'string',description:'YYYY-MM-DD, default today'}},required:['type','amt','title']},execute(i){if(!(+i.amt>0))throw new Error('amount must be positive');const it={id:uid(),kind:'txn',cat:'Other',acct:'Personal',method:'UPI',date:TODAY,ts:Date.now(),...i,amt:+i.amt};save(it);return {ok:true}}},
 {name:'add_item',description:'Add a task, meeting, college assignment, idea or investor/contact for Yugi.',inputSchema:{type:'object',properties:{kind:{type:'string',enum:['task','meeting','assign','idea','contact']},title:{type:'string'},date:{type:'string',description:'YYYY-MM-DD, empty if none'},time:{type:'string',description:'HH:MM 24h, empty if none'},extra:{type:'string',description:'course name, attendee, or firm'},prio:{type:'integer',enum:[1,2,3]},note:{type:'string'}},required:['kind','title']},execute(i){const it={id:uid(),done:false,stage:0,prio:2,extra:'',note:'',date:'',time:'',ts:Date.now(),...i};if(!KINDS[it.kind])throw new Error('bad kind');save(it);return {ok:true,id:it.id,google_calendar_link:gcal(it)}}},
 {name:'complete_item',description:'Mark an item done by id.',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']},execute({id}){const it=items.find(x=>x.id===id);if(!it)throw new Error('not found');save({...it,done:true});return {ok:true}}}];
const SKTOOL={name:'add_skill_roadmap',description:'Create a week-by-week learning roadmap for a skill Yugi wants to learn.',inputSchema:{type:'object',properties:{title:{type:'string'},goal:{type:'string'},level:{type:'string',enum:LEVELS},hours:{type:'integer'},target:{type:'string',description:'YYYY-MM-DD'},steps:{type:'array',items:{type:'object',properties:{title:{type:'string'},week:{type:'integer'},resource:{type:'string'},project:{type:'string'}},required:['title','week']}}},required:['title','steps']},execute(i){const sk={id:uid(),kind:'skill',title:String(i.title).slice(0,80),goal:i.goal||'',level:i.level||'Beginner',hours:i.hours||5,target:i.target||'',start:TODAY,steps:cleanSteps(i.steps),ts:Date.now()};save(sk);return {ok:true,steps:sk.steps.length}}};
const tools=[...tools0,...GTOOLS,SKTOOL];
$('#aiForm').addEventListener('submit',async e=>{
  e.preventDefault();const q=$('#aiIn').value.trim();if(!q)return;$('#aiIn').value='';msg('user',q);hist.push({role:'user',content:q});
  const out=msg('ai','Thinking…');
  const ctx='You are Yugi\'s concise personal assistant inside a task app. Yugi is a college student and startup founder in India (IST). Today is '+new Date().toLocaleDateString('en-IN',{weekday:'long',year:'numeric',month:'long',day:'numeric'})+' ('+TODAY+'). Use add_item for every new commitment the user mentions (resolve relative dates like "Friday" into YYYY-MM-DD). Use complete_item when they finish something. Use add_contact when they mention meeting someone. Contacts needing follow-up: '+JSON.stringify(of('person').filter(needsReview).slice(0,15).map(p=>({name:p.title,co:p.extra,tag:p.tag,followUp:p.fu,lastContact:p.last})))+'. Use add_transaction when they mention spending or receiving money (Startup account for company costs/revenue). Money this month: '+JSON.stringify((()=>{const m=inMon(of('txn'),TODAY.slice(0,7)),c={};m.filter(x=>x.type==='out').forEach(x=>c[x.cat]=(c[x.cat]||0)+x.amt);return {income:tot(m,'in'),spent:tot(m,'out'),byCategory:c,budgets:cfg.budgets,subscriptionsMonthly:of('sub').reduce((a,x)=>a+(+x.amt||0),0),goals:of('goal').map(g=>({title:g.title,target:g.target,saved:g.saved,by:g.date})),cash:cfg.cash,avgStartupBurn:Math.round(avgBurn())}})())+'. You can also search and read Yugi\'s Gmail and Google Drive (read-only) with gmail_search, gmail_read, drive_search and drive_read when he asks about emails, documents or files: search first, read the best matches, then answer with the sender/subject/date or file name so he can find it. If a deadline, meeting or payment shows up in an email, offer to add it (or add it if he asked). If a Google tool says Google isn\'t connected, tell him to open Socials → Connect Gmail & Drive. Never invent email or file contents. When he wants to learn a skill, use add_skill_roadmap with 6-14 weekly steps (resources by name, no URLs). Skills he is learning: '+JSON.stringify(of('skill').map(sk=>({skill:sk.title,progress:(sk.steps||[]).filter(x=>x.done).length+'/'+(sk.steps||[]).length,next:(sk.steps||[])[nextStep(sk)]?.title||null})))+'. Reply in 1-6 short plain-text lines, no markdown. Current items JSON: '+JSON.stringify(items.filter(x=>!x.done&&(AG(x.kind)||x.kind==='contact')).map(({id,kind,title,date,time,extra,prio})=>({id,kind,title,date,time,extra,prio}))).slice(0,6000);
  try{
    const prior=hist.slice(-9,-1).map(m=>({role:m.role,content:m.content}));
    while(prior.length&&prior[0].role!=='user')prior.shift();
    const msgs=[...prior,{role:'user',content:q}],T=tools.map(t=>({name:t.name,description:t.description,input_schema:t.inputSchema}));let text='';
    for(let step=0;step<6;step++){
      const res=await fetch('/api/assistant',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({system:ctx,messages:msgs,tools:T})});
      const data=await res.json().catch(()=>({}));if(!res.ok)throw Object.assign(new Error(data.error||'failed'),{code:res.status===429?'rate_limited':res.status===503?'no_key':'error'});
      msgs.push({role:'assistant',content:data.content});
      const t=(data.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('\n').trim();if(t){text=t;out.textContent=t}
      const uses=(data.content||[]).filter(b=>b.type==='tool_use');if(data.stop_reason!=='tool_use'||!uses.length)break;
      const results=[];for(const u of uses){const tool=tools.find(x=>x.name===u.name);try{const r=await tool.execute(u.input||{});results.push({type:'tool_result',tool_use_id:u.id,content:JSON.stringify(r)})}catch(er){results.push({type:'tool_result',tool_use_id:u.id,content:String(er&&er.message||er),is_error:true})}}
      msgs.push({role:'user',content:results});
    }
    out.textContent=text||'Done.';hist.push({role:'assistant',content:out.textContent});
  }catch(err){out.textContent=err&&err.code==='rate_limited'?'I\'m getting a lot of requests — try again in a minute.':err&&err.code==='no_key'?'The AI isn\'t available right now. In Vercel, check AI Gateway (free credits may need a card on file).':'Something went wrong. Please try again.'}
});

route();

async function load(){
  const [a,b]=await Promise.all([sb.from('items').select('data'),sb.from('settings').select('data').maybeSingle()]);
  if(a.error||b.error){fail(a.error||b.error);return}
  if(!a.data.length&&items.length&&!load.done){load.done=1;saveMany(items.slice());return}
  load.done=1;items=a.data.map(r=>r.data);
  try{const k='qrseen:'+LK,seen=+(localStorage.getItem(k)||0),nw=items.filter(x=>x.kind==='person'&&x.via==='qr'&&(+x.ts||0)>seen);if(seen&&nw.length)setTimeout(()=>toast(nw.length+' new contact'+(nw.length>1?'s':'')+' from your QR'),600);localStorage.setItem(k,String(Math.max(seen,Date.now())))}catch(e){}
  if(b.data&&b.data.data){const v=b.data.data;cfg={...cfg,...v,handles:{...(v.handles||{})},budgets:{...(v.budgets||{})},focus:(v.focus||cfg.focus).slice()}}
  local();if(!document.querySelector('.sheet.open')&&!(document.activeElement&&document.activeElement.matches('input,textarea,select')))render();
}
load();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')load()});
}

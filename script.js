const CATS=['Phone & gadgets','Wallet & cards','ID card','Keys','Bags','Books & stationery','Clothing','Other'];
/* ---- Campus map: [x, y, width, height] of each landmark on a 693 x 510 canvas ---- */
const MAP={
'Administrative Block':[17,35,138,59],'Central Lawn':[209,53,110,91],'Central Library':[547,35,128,59],
'B-Block':[17,135,138,59],'Open-air Amphitheatre':[209,180,110,65],'C-Block':[410,135,120,101],'D-Block':[547,135,128,101],
'Sports Complex':[17,254,138,109],'Central Canteen':[209,280,110,65],'Computer Centre':[410,263,120,64],'E-Block':[547,263,128,64],
'University Hostels':[296,373,101,61],'Health Centre':[410,363,120,46],'Bank & ATM':[547,363,128,46],'Gate 1 (Main)':[296,455,101,39],'Gate 2':[410,455,100,39]};
const PLACES=Object.keys(MAP);
const cor=p=>{const m=MAP[p];return m?[m[0]+16,m[1]+16]:null};
const ctr=p=>{const m=MAP[p];return m?[m[0]+m[2]/2,m[1]+m[3]/2]:null};
function lines(n){const out=[];let cur='';n.split(' ').forEach(x=>{if(cur&&(cur+' '+x).length>13){out.push(cur);cur=x}else cur=(cur?cur+' ':'')+x});out.push(cur);return out}
function placeCounts(){const c={};items.forEach(i=>{if(i.status!=='open'||!MAP[i.place])return;(c[i.place]=c[i.place]||{lost:0,found:0})[i.type]++});return c}
function mapSVG(o){o=o||{};
let s='<svg class="map" viewBox="0 0 693 510" role="img" aria-label="Campus map">';
s+='<g class="mp-r"><line x1="347" y1="17" x2="347" y2="436"/><line x1="0" y1="180" x2="693" y2="180"/><line x1="0" y1="254" x2="347" y2="254"/><line x1="347" y1="262" x2="693" y2="262"/><line x1="347" y1="352" x2="693" y2="352"/><line x1="193" y1="53" x2="193" y2="346"/></g>';
PLACES.forEach(p=>{const [x,y,w,h]=MAP[p],ls=lines(p);
s+='<g'+(o.noclick?'':' data-blk="'+esc(p)+'" class="mp-g"')+'><rect class="mp-b'+(o.sel===p?' sel':'')+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="8"/>';
ls.forEach((t,i)=>{s+='<text class="mp-t" x="'+(x+w/2)+'" y="'+(y+h/2-(ls.length-1)*6.5+4+i*13)+'">'+esc(t)+'</text>'});
s+='</g>'});
if(o.counts)for(const p in o.counts){const m=MAP[p];if(!m)continue;let k=0;
[['lost','var(--lost)'],['found','var(--found)']].forEach(([t,col])=>{const n=o.counts[p][t];if(n){const cx=m[0]+m[2]-12-k*22,cy=m[1]+12;s+='<g pointer-events="none"><circle cx="'+cx+'" cy="'+cy+'" r="9" fill="'+col+'"/><text class="mp-n" x="'+cx+'" y="'+(cy+4)+'">'+n+'</text></g>';k++}})}
if(o.line&&o.line[0]!==o.line[1]){const A=cor(o.line[0]),B=cor(o.line[1]);if(A&&B)s+='<line class="mp-l" x1="'+A[0]+'" y1="'+A[1]+'" x2="'+B[0]+'" y2="'+B[1]+'"/>'}
(o.marks||[]).forEach((m,i)=>{const c=cor(m.place);if(c)s+='<circle cx="'+c[0]+'" cy="'+c[1]+'" r="'+(i?8:12)+'" fill="var(--'+m.type+')" stroke="#fff" stroke-width="2.5" pointer-events="none"/>'});
return s+'</svg>'}
function mapSet(n){const e=$('fmap');if(e)e.innerHTML=mapSVG({sel:n})}
function mapClick(n){const s=$('fP');if(s&&$('ov').classList.contains('on')){s.value=n;mapSet(n)}else{f.mp=f.mp===n?'':n;render()}}
document.addEventListener('click',e=>{const g=e.target.closest&&e.target.closest('[data-blk]');if(g)mapClick(g.getAttribute('data-blk'))});
const KEY='backtrack-v1';
let items=[],mine=[],f={type:'all',cat:'all',q:'',place:'',mp:''};
const VIEWS=['home','browse','map','mine'];let view='home';
const day=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.toISOString().slice(0,10)};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
function seed(){return[
{id:1,type:'lost',title:'Black Boat earbuds case',desc:'Black charging case with a scratch on the lid, left earbud inside.',cat:CATS[0],place:'Central Library',date:day(1),contact:'Riya, 98xxxx0101',q:'',status:'open'},
{id:2,type:'found',title:'Black earbuds charging case',desc:'Found on a desk on the second floor, small scratch on top.',cat:CATS[0],place:'Central Library',date:day(0),contact:'Library desk, ask for Mr. Sharma',q:'Which brand is printed on the case?',status:'open'},
{id:3,type:'found',title:'Blue water bottle',desc:'Steel bottle with a sticker of a mountain.',cat:CATS[7],place:'Central Canteen',date:day(2),contact:'Aman, 98xxxx0202',q:'What sticker is on it?',status:'open'},
{id:4,type:'lost',title:'Hostel room key with red tag',desc:'Single key on a red fabric tag, lost on the way to the gate.',cat:CATS[3],place:'University Hostels',date:day(3),contact:'Kabir, 98xxxx0303',q:'',status:'open'},
{id:5,type:'found',title:'Student ID card',desc:'ID card in a clear sleeve, found near the notice board.',cat:CATS[2],place:'Administrative Block',date:day(1),contact:'Admin office, window 2',q:'What is the roll number?',status:'open'},
{id:6,type:'lost',title:'Grey backpack with laptop sleeve',desc:'Grey backpack, front pocket has a keychain of a yellow duck.',cat:CATS[4],place:'Open-air Amphitheatre',date:day(4),contact:'Sneha, 98xxxx0404',q:'',status:'open'},
{id:7,type:'found',title:'Scientific calculator',desc:'Casio calculator left after the exam.',cat:CATS[5],place:'D-Block',date:day(5),contact:'Dept office',q:'Is there a name written inside the cover?',status:'resolved'},
{id:8,type:'found',title:'Dark rucksack',desc:'Rucksack with a small rubber duck charm hanging from the front zip, found on the lawn benches.',cat:CATS[4],place:'Central Lawn',date:day(3),contact:'Guard room, Gate 1',q:'What is hanging from the front pocket?',status:'open'}]}
/* ---- Data layer: Supabase project URL + publishable key (safe for front-end code; never put the secret key here) ---- */
const SUPABASE_URL='https://lkbkhdzxbdrvpcwjjeqw.supabase.co',SUPABASE_KEY='sb_publishable_GFO01kHex4OCA87zeU5AyQ_rgbiQqLY';
let sb=null;
function localGet(){try{const a=localStorage.getItem(KEY);if(a)return JSON.parse(a)}catch(e){}return null}
function save(){try{localStorage.setItem(KEY,JSON.stringify({items,mine}))}catch(e){}}
/* Contact details are NOT part of the public report rows: they live in a private table and are only returned by the reveal_contact() database function to signed-in people. */
const fromRow=r=>({id:Number(r.id),type:r.type,title:r.title,desc:r.description,cat:r.category,place:r.place,date:r.event_date,q:r.verify_question,photo:r.photo_url,sig:r.photo_sig,status:r.status,owner:r.owner_id});
async function fetchItems(){if(!sb)return false;
const {data,error}=await sb.from('reports').select('*').order('created_at',{ascending:false});
if(error)return false;items=data.map(fromRow);return true}
async function load(){
const o=localGet();mine=o?o.mine:[];
if(sb){if(await fetchItems())return;toast('Could not reach Supabase, showing data saved on this device')}
items=o?o.items:seed()}
async function dbInsert(it){save();if(sb){const {error}=await sb.rpc('post_report',{p_id:it.id,p_type:it.type,p_title:it.title,p_description:it.desc,p_category:it.cat,p_place:it.place,p_event_date:it.date,p_verify_question:it.q,p_photo_url:it.photo,p_photo_sig:it.sig,p_reporter_name:it.name,p_contact:it.contact});if(error)toast('Saved on this device only')}}
async function dbUpdate(id,patch){save();if(sb){const {error}=await sb.from('reports').update(patch).eq('id',id);if(error)toast('Could not update on the server')}}
async function dbDelete(id){save();if(sb){const {error}=await sb.from('reports').delete().eq('id',id);if(error)toast('Could not delete on the server')}}
/* Asks the database for a report's contact details. Only signed-in people get an answer; every request is logged in "claims" and limited to 10 per hour. */
async function reveal(id,ans){const it=items.find(i=>i.id===id);if(!it)return;
if(!sb){showItem(id,'revealed',ans);return}
if(!me){toast('Sign in to see contact details');return}
const {data,error}=await sb.rpc('reveal_contact',{p_report_id:id,p_answer:ans});
if(error){toast(/too_many/.test(error.message)?'Too many requests. Try again in an hour.':/not_found/.test(error.message)?'This report is no longer open':'Could not get contact details');return}
const r=Array.isArray(data)?data[0]:data;if(r){it.name=r.r_name;it.contact=r.r_contact}
showItem(id,'revealed',ans)}
function when(d){const n=Math.round((new Date(day(0))-new Date(d))/864e5);return n<=0?'Today':n===1?'Yesterday':n+' days ago'}
/* ---- Match score out of 100: text 40, photo 30, place 20, date 10. Missing signals (e.g. no photo) are left out and the rest rescaled. ---- */
const W={text:40,photo:30,place:20,date:10};
const STOP=new Set('the and with for was has have near from this that its inside left found lost small'.split(' '));
const stem=w=>w.replace(/(ing|es|s)$/,'');
const toks=s=>(String(s).toLowerCase().match(/[a-z0-9]{3,}/g)||[]).filter(w=>!STOP.has(w)).map(stem);
function cosine(a,b){const A={},B={};toks(a).forEach(w=>A[w]=(A[w]||0)+1);toks(b).forEach(w=>B[w]=(B[w]||0)+1);let d=0,na=0,nb=0;for(const k in A){na+=A[k]*A[k];if(B[k])d+=A[k]*B[k]}for(const k in B)nb+=B[k]*B[k];return na&&nb?d/Math.sqrt(na*nb):0}
const nearScore=(a,b)=>{if(a===b)return 1;const A=ctr(a),B=ctr(b);return A&&B?Math.max(0,1-Math.hypot(A[0]-B[0],A[1]-B[1])/380):0};
const aiCache={},aiFail={};let curShow=null;
function parts(a,b,ai){
let text=.8*cosine(a.title+' '+a.desc,b.title+' '+b.desc)+(a.cat===b.cat?.2:0);
let photo=null;if(a.sig&&b.sig){const p=a.sig.reduce((s,v,i)=>s+Math.min(v,b.sig[i]),0);photo=Math.max(0,Math.min(1,(p-.25)/.6))}
if(ai){text=.85*ai.text+(a.cat===b.cat?.15:0);if(ai.photo!=null)photo=ai.photo}
const dd=Math.abs(new Date(a.date)-new Date(b.date))/864e5;
return{text:Math.min(1,text),photo,place:nearScore(a.place,b.place),date:dd>7?0:dd<=1?1:1-(dd-1)/6}}
function score(a,b){const ai=aiCache[a.id+'-'+b.id]||aiCache[b.id+'-'+a.id];const x=parts(a,b,ai);let s=0,w=0;for(const k in W){if(x[k]!=null){s+=W[k]*x[k];w+=W[k]}}return{total:Math.round(s/w*100),x,ai:!!ai,reason:ai&&ai.reason}}
function matchesFor(it){return items.filter(o=>o.type!==it.type&&o.status==='open'&&o.id!==it.id).map(o=>({o,...score(it,o)})).filter(m=>m.total>=40).sort((a,b)=>b.total-a.total).slice(0,4)}
/* ---- AI matching: the browser sends the report + up to 5 candidates to a Supabase Edge Function, which asks the AI (the AI key stays on the server) ---- */
function aiCands(it){return items.filter(o=>o.type!==it.type&&o.status==='open'&&o.id!==it.id).map(o=>({o,t:score(it,o).total})).sort((x,y)=>y.t-x.t).slice(0,5).map(x=>x.o)}
function needAI(it){if(!sb||(aiFail[it.id]&&Date.now()-aiFail[it.id]<60000))return[];return aiCands(it).filter(o=>!aiCache[it.id+'-'+o.id]&&!aiCache[o.id+'-'+it.id])}
async function runAI(it){const need=needAI(it);if(!need.length)return;
const pack=o=>({id:o.id,title:o.title,desc:o.desc,cat:o.cat,place:o.place,date:o.date,photo:o.photo});
try{const {data,error}=await sb.functions.invoke('match-items',{body:{item:pack(it),candidates:need.map(pack)}});
if(error||!data||!data.results){aiFail[it.id]=Date.now();return}
data.results.forEach(r=>{aiCache[it.id+'-'+r.id]={text:Math.max(0,Math.min(1,r.text/100)),photo:r.photo==null?null:Math.max(0,Math.min(1,r.photo/100)),reason:r.reason}})}
catch(e){aiFail[it.id]=Date.now()}}
function matchUI(it,ms,loading){const top=ms[0];
let h='<div class="mapwrap">'+mapSVG({noclick:1,marks:[{place:it.place,type:it.type}].concat(ms.map(m=>({place:m.o.place,type:m.o.type}))),line:top?[it.place,top.o.place]:null})+'<div class="meta">On the map: '+esc(it.place)+(top&&top.o.place!==it.place?' to '+esc(top.o.place):'')+'</div></div>';
if(loading)return h+'<div class="box">Checking matches with AI…</div>';
if(ms.length)h+='<div class="box"><b>Possible matches</b>'+ms.map(m=>'<button class="match" onclick="showItem('+m.o.id+')"><span>'+esc(m.o.title)+'<span class="meta">'+esc(m.o.place)+', '+when(m.o.date)+'</span>'+brk(m.x)+(m.reason?'<span class="meta">AI: '+esc(m.reason)+'</span>':'')+'</span><span class="pct">'+m.total+'%</span></button>').join('')+'<p class="meta" style="margin:10px 0 0">'+(ms.some(m=>m.ai)?'Text and photo are scored by AI. ':sb?'AI could not be reached, so this is basic matching. ':'Basic matching (AI not connected). ')+'Score out of 100: text 40, photo 30, place 20 (distance on the campus map), date 10.</p></div>';
return h}
async function refine(it){if(it.status!=='open'||!needAI(it).length)return;
const bx=$('mbox');if(bx)bx.innerHTML=matchUI(it,matchesFor(it),true);
await runAI(it);
if(curShow!==it.id||!$('mbox'))return;
$('mbox').innerHTML=matchUI(it,matchesFor(it),false)}
const pc=v=>Math.round(v*100)+'%';
const brk=x=>'<span class="meta">Text '+pc(x.text)+' · Photo '+(x.photo==null?'n/a':pc(x.photo))+' · Place '+pc(x.place)+' · Date '+pc(x.date)+'</span>';
/* ---- Photo: resize for storage and build a colour fingerprint (4x4x4 RGB histogram) ---- */
let curPhoto=null;
const pvImg=u=>'<img class="thumb" src="'+u+'" alt="Photo preview">';
function pickPhoto(inp){const file=inp.files&&inp.files[0];if(!file)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{
const s=Math.min(1,360/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
const url=c.toDataURL('image/jpeg',.7);
const t=document.createElement('canvas');t.width=t.height=32;const x=t.getContext('2d');x.drawImage(im,0,0,32,32);const d=x.getImageData(0,0,32,32).data,h=new Array(64).fill(0);
for(let i=0;i<d.length;i+=4)h[(d[i]>>6)*16+(d[i+1]>>6)*4+(d[i+2]>>6)]++;
curPhoto={url,sig:h.map(v=>+(v/1024).toFixed(4))};$('pv').innerHTML=pvImg(url)};im.src=r.result};r.readAsDataURL(file)}
const cardH=(i,n)=>'<button class="card '+i.type+(i.status==='resolved'?' done':'')+'" style="--i:'+Math.min(n||0,10)+'" onclick="showItem('+i.id+')"><div class="badge">'+(i.status==='resolved'?'Reunited':i.type==='lost'?'Lost':'Found')+'</div><h3>'+esc(i.title)+'</h3><div class="meta">'+esc(i.place)+', '+when(i.date)+'</div><div class="meta">'+esc(i.cat)+'</div></button>';
const emptyH=t=>'<div class="empty" style="grid-column:1/-1">'+t+'</div>';
const byNew=(a,b)=>(a.status==='resolved')-(b.status==='resolved')||new Date(b.date)-new Date(a.date)||b.id-a.id;
/* ---- Menu: each menu item opens its own screen (Home, Browse, Campus map, My reports). The address bar follows (#browse etc.), so the browser Back button works. ---- */
function go(v,push){if(!VIEWS.includes(v))v='home';view=v;
VIEWS.forEach(x=>{const e=$('v-'+x);if(e)e.hidden=x!==v});
document.querySelectorAll('[data-nav]').forEach(b=>{if(b.dataset.nav===v)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
closeMenu();if(push!==false&&location.hash.slice(1)!==v)location.hash=v;
window.scrollTo(0,0);if(window.BT3D)BT3D.setView(v);render();
const ve=$('v-'+v);ve.classList.remove('flip');void ve.offsetWidth;ve.classList.add('flip');clearTimeout(flipT);flipT=setTimeout(()=>ve.classList.remove('flip'),1600)}
let flipT=null;
/* ---- 3D: cards and tiles tilt towards the mouse; the hero tag follows the pointer. Off for touch screens and for people who asked their device for less motion. ---- */
const REDUCE=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
let tiltEl=null;
function untilt(){if(!tiltEl)return;tiltEl.classList.remove('tilt');tiltEl.style.removeProperty('--rx');tiltEl.style.removeProperty('--ry');tiltEl=null}
document.addEventListener('pointermove',e=>{if(REDUCE||e.pointerType!=='mouse')return;
const t=e.target.closest&&e.target.closest('.card,.tile');
if(tiltEl&&tiltEl!==t)untilt();
const st=$('stage'),hr=$('hero3d');
if(st&&hr){if(hr.contains(e.target)){const r=st.getBoundingClientRect();st.style.setProperty('--px',Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1)).toFixed(2));st.style.setProperty('--py',Math.max(-1,Math.min(1,(e.clientY-r.top)/r.height*2-1)).toFixed(2))}else{st.style.setProperty('--px',0);st.style.setProperty('--py',0)}}
if(!t)return;tiltEl=t;
const r=t.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
t.classList.add('tilt');t.style.setProperty('--ry',(x*12).toFixed(1)+'deg');t.style.setProperty('--rx',(-y*10).toFixed(1)+'deg')});
document.addEventListener('pointerout',e=>{if(!e.relatedTarget)untilt()});
function toggleMenu(){const o=$('menu').classList.toggle('open');$('menuBtn').setAttribute('aria-expanded',o)}
function closeMenu(){$('menu').classList.remove('open');$('menuBtn').setAttribute('aria-expanded','false')}
window.addEventListener('hashchange',()=>{const v=location.hash.slice(1);if(VIEWS.includes(v)&&v!==view)go(v,false)});
let m3=false;
/* 3D scenes (scene3d.js + three.js). If WebGL is missing, the CSS tag and the flat SVG map are used instead. */
function initThree(){if(!window.BT3D||!BT3D.ok)return;
BT3D.initHero();m3=BT3D.initMap(MAP,mapClick);
if(m3)$('maphint').textContent='Tap a building to see what was reported there. Drag to turn the campus, use + and − to zoom. Red pins = lost, green pins = found.'}
function render(){
const open=items.filter(i=>i.status==='open'),myN=items.filter(i=>own(i)).length;
$('stats').innerHTML='<span><b>'+open.filter(i=>i.type==='lost').length+'</b>items lost</span><span><b>'+open.filter(i=>i.type==='found').length+'</b>items found</span><span><b>'+items.filter(i=>i.status==='resolved').length+'</b>reunited</span>';
$('tBrowse').textContent=open.length+' open '+(open.length===1?'report':'reports')+' to search';
$('tMine').textContent=myN?myN+(myN===1?' report':' reports')+' posted by you':'Reports you post appear here';
$('chips').innerHTML=['all'].concat(CATS).map(c=>'<button class="chip" aria-pressed="'+(f.cat===c)+'" onclick="f.cat=\''+c.replace(/'/g,"\\'")+'\';render()">'+(c==='all'?'All categories':esc(c))+'</button>').join('')+(f.place?'<button class="chip" aria-pressed="true" onclick="f.place=\'\';render()">Place: '+esc(f.place)+' ✕</button>':'');
if(m3)BT3D.updateMap(placeCounts(),f.mp);else $('mapbox').innerHTML=mapSVG({counts:placeCounts(),sel:f.mp});
$('mapSel').value=f.mp||'';
const at=f.mp?items.filter(i=>i.place===f.mp).sort(byNew):[];
$('mapinfo').innerHTML=f.mp?'<div class="box"><b>'+esc(f.mp)+'</b><div class="meta">'+(at.length?at.length+(at.length===1?' report':' reports')+' here':'Nothing reported here yet')+'</div>'+(at.length?'<div class="actions" style="margin-top:10px"><button class="btn" onclick="f.place=f.mp;f.mp=\'\';go(\'browse\')">See these in Browse</button></div>':'')+'</div>':'';
$('mgrid').innerHTML=at.map(cardH).join('');
const q=f.q.trim().toLowerCase();
const list=items.filter(i=>(f.type==='all'||i.type===f.type)&&(f.cat==='all'||i.cat===f.cat)&&(!f.place||i.place===f.place)&&(!q||(i.title+' '+i.desc+' '+i.place+' '+i.cat).toLowerCase().includes(q))).sort(byNew);
$('grid').innerHTML=list.length?list.map(cardH).join(''):emptyH('Nothing matches these filters. Try another category, or report the item so others can find it.');
const my=items.filter(i=>own(i)).sort(byNew);
$('myhint').textContent=sb&&!me?'You are not signed in. Reports you post as a guest are remembered on this device only. Sign in to keep them with your account.':'Reports you posted, with any possible matches inside each one.';
$('mygrid').innerHTML=my.length?my.map(cardH).join(''):emptyH('You haven’t posted any reports yet. Use “Report an item” and it will show up here.')}
let nOpen=false;
function openM(h){nOpen=false;$('sheet').innerHTML=h;$('ov').classList.add('on')}
function closeM(){nOpen=false;$('ov').classList.remove('on')}
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),2400)}
let ft='lost';
function openForm(t){ft=t;curPhoto=null;formUI()}
function formUI(keep){
const v=keep||{};
openM('<h2>Report an item</h2><div class="seg"><button class="'+(ft==='lost'?'on':'')+'" onclick="swap(\'lost\')">I lost it</button><button class="'+(ft==='found'?'on':'')+'" onclick="swap(\'found\')">I found it</button></div>'+
'<div class="row"><div><label for="fT">What is it?</label><input id="fT" placeholder="e.g. Black wallet" value="'+esc(v.t)+'"></div>'+
'<div><label for="fD">Details that help identify it</label><textarea id="fD" placeholder="Colour, brand, marks, what’s inside">'+esc(v.d)+'</textarea></div>'+
'<div class="row two" style="margin:0"><div><label for="fC">Category</label><select id="fC">'+CATS.map(c=>'<option'+(v.c===c?' selected':'')+'>'+esc(c)+'</option>').join('')+'</select></div><div><label for="fP">Place</label><select id="fP" onchange="mapSet(this.value)">'+PLACES.map(c=>'<option'+(v.p===c?' selected':'')+'>'+esc(c)+'</option>').join('')+'</select></div></div>'+
'<div id="fmap" class="fmap">'+mapSVG({sel:v.p||PLACES[0]})+'<div class="meta">Tap a block on the map or use the Place list.</div></div>'+
'<div><label for="fDt">Date</label><input id="fDt" type="date" max="'+day(0)+'" value="'+(v.dt||day(0))+'"></div>'+
(ft==='found'?'<div><label for="fQ">Verification question</label><input id="fQ" placeholder="Something only the owner would know" value="'+esc(v.q)+'"></div>':'')+
'<div><label for="fPh">Photo (optional, improves matching)</label><input id="fPh" type="file" accept="image/*" onchange="pickPhoto(this)"><div id="pv">'+(curPhoto?pvImg(curPhoto.url):'')+'</div></div>'+
'<div class="row two" style="margin:0"><div><label for="fN">Your name</label><input id="fN" value="'+esc(v.n==null?(profile&&profile.full_name)||'':v.n)+'"></div><div><label for="fCo">Phone or pickup spot (private)</label><input id="fCo" value="'+esc(v.co==null?defContact():v.co)+'"></div></div></div>'+
'<p class="meta" style="margin:0">Your name and contact are hidden from the public. Only signed-in people who claim this item can see them.</p>'+
'<div class="err" id="err"></div><div class="actions"><button class="btn primary" onclick="submitForm()">Post report</button><button class="btn" onclick="closeM()">Cancel</button></div>')}
function vals(){const g=id=>$(id)?$(id).value:'';return{t:g('fT'),d:g('fD'),c:g('fC'),p:g('fP'),dt:g('fDt'),q:g('fQ'),co:g('fCo'),n:g('fN')}}
function swap(t){const v=vals();ft=t;formUI(v)}
async function submitForm(){const v=vals();
if(!v.t.trim()){$('err').textContent='Add a short name for the item.';return}
if(!v.co.trim()){$('err').textContent='Add a way for people to reach you.';return}
if(ft==='found'&&!v.q.trim()){$('err').textContent='Add a verification question so only the real owner can claim it.';return}
const it={id:Date.now(),type:ft,title:v.t.trim(),desc:v.d.trim(),cat:v.c,place:v.p,date:v.dt||day(0),contact:v.co.trim(),q:v.q.trim(),status:'open',name:v.n.trim(),photo:curPhoto?curPhoto.url:null,sig:curPhoto?curPhoto.sig:null,owner:me?me.id:null};
items.push(it);mine.push(it.id);await dbInsert(it);render();
const m=matchesFor(it);
if(m.length||sb){showItem(it.id,'posted')}else{closeM();toast('Report posted')}}
function showItem(id,stage,ans){
const it=items.find(i=>i.id===id);if(!it)return;
const isMine=own(it),ms=it.status==='open'?matchesFor(it):[];
let h='<div class="badge" style="color:var(--'+it.type+')">'+(it.status==='resolved'?'Reunited':it.type==='lost'?'Lost':'Found')+'</div><h2>'+esc(it.title)+'</h2><div class="meta">'+esc(it.place)+', '+when(it.date)+' · '+esc(it.cat)+'</div>';
if(stage==='posted')h='<div class="box" style="margin:0 0 14px">Report posted. Matches, if any, appear below.</div>'+h;
if(it.photo)h+='<img class="thumb" src="'+it.photo+'" alt="Photo of '+esc(it.title)+'">';
if(it.desc)h+='<p>'+esc(it.desc)+'</p>';
h+='<div id="mbox">'+matchUI(it,ms,false)+'</div>';
if(it.status==='open'&&!isMine){
if(sb&&!me){h+='<div class="box"><b>Sign in to continue</b><p class="meta" style="margin:6px 0 0">Contact details are shared only with signed-in people, so phone numbers and emails stay private.</p><div class="actions" style="margin-top:10px"><button class="btn primary" onclick="openAuth()">Sign in</button></div></div>'}
else if(stage==='claim'){h+='<div class="box"><label for="aN">'+esc(it.q||'Describe the item')+'</label><input id="aN" placeholder="Your answer"><div class="err" id="err"></div><div class="actions" style="margin-top:6px"><button class="btn primary" onclick="verify('+id+')">Send answer</button></div></div>'}
else if(stage==='revealed'){h+='<div class="box"><b>Contact details</b><p style="margin:6px 0 0">'+esc(it.name?it.name+', ':'')+esc(it.contact)+'</p>'+(it.type==='found'?'<p class="meta" style="margin:8px 0 0">Your answer: “'+esc(ans)+'”. Show it to the finder when you meet.</p>':'')+'</div>'}
else if(it.type==='found'){h+='<div class="actions"><button class="btn primary" onclick="showItem('+id+',\'claim\')">This is mine</button></div>'}
else{h+='<div class="actions"><button class="btn primary" onclick="reveal('+id+',\'I found this\')">I found this</button></div>'}}
if(it.status==='open'&&isMine)h+='<div class="actions"><button class="btn primary" onclick="resolve('+id+')">Mark as reunited</button><button class="btn" onclick="removeIt('+id+')">Delete report</button></div>';
h+='<div class="actions"><button class="btn" onclick="closeM()">Close</button></div>';
openM(h);curShow=id;refine(it)}
function verify(id){const a=$('aN').value.trim();if(!a){$('err').textContent='Type your answer first.';return}reveal(id,a)}
function resolve(id){const i=items.find(x=>x.id===id);i.status='resolved';dbUpdate(id,{status:'resolved'});render();closeM();toast('Marked as reunited')}
function removeIt(id){items=items.filter(x=>x.id!==id);mine=mine.filter(x=>x!==id);dbDelete(id);render();closeM();toast('Report deleted')}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeM();closeMenu()}});
/* ---- Login: Supabase Auth, one-time code sent to email or phone ---- */
let me=null,profile=null,am='email',pend=null,resendAt=0,rsTimer=null,chan=null,notifs=[],rt=null;
const own=i=>i.owner?(!!me&&i.owner===me.id):mine.includes(i.id);
const phoneShow=p=>p?(/^\+/.test(p)?p:'+'+p):'';
const okMail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
function normPhone(v){const d=String(v).replace(/\D/g,'').replace(/^(91|0)(?=\d{10}$)/,'');return /^[6-9]\d{9}$/.test(d)?'+91'+d:null}
function defContact(){if(!me)return '';return phoneShow((profile&&profile.phone)||me.phone)||(profile&&profile.email)||me.email||''}
function authErr(m){const e=$('aErr');if(e)e.textContent=m}
function niceErr(e,verifying){const m=String((e&&e.message)||'');
if((e&&e.status===429)||/rate limit|too many|security purposes/i.test(m))return 'Too many tries. Wait a minute, then ask for a new code.';
if(/provider|not enabled|unsupported|sms/i.test(m)&&!verifying)return 'Phone sign-in is not switched on for this project yet. Use email for now.';
if(verifying&&/expired|invalid/i.test(m))return 'That code is wrong or has expired. Check it or ask for a new one.';
return m||'Something went wrong. Try again.'}
function openAuth(){closeM();$('app').hidden=true;$('auth').hidden=false;authStep('start')}
function skipAuth(){$('auth').hidden=true;$('app').hidden=false}
function setAm(m){am=m;authStep('start')}
function authStep(s){clearInterval(rsTimer);
let h='<div class="logo"><i></i>BackTrack</div>';
const enter_=" onkeydown=\"if(event.key==='Enter')";
if(s==='start'){const em=am==='email';
h+='<h1 class="ah">Sign in to BackTrack</h1><p class="sub">Use your email or phone number. We send a 6-digit code, so there is no password to remember. Once you are in, you get an alert whenever something is reported lost on campus.</p>'+
'<div class="seg"><button class="'+(em?'on':'')+'" onclick="setAm(\'email\')">Email</button><button class="'+(em?'':'on')+'" onclick="setAm(\'phone\')">Phone</button></div>'+
(em?'<label for="aId">Email address</label><input id="aId" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com"'+enter_+'sendCode()">'
:'<label for="aId">Mobile number</label><div class="phonerow"><span class="cc">+91</span><input id="aId" type="tel" autocomplete="tel-national" inputmode="numeric" placeholder="10-digit number"'+enter_+'sendCode()"></div>')+
'<div class="err" id="aErr"></div><button class="btn primary" id="aBtn" onclick="sendCode()">Send code</button><button class="btn link" onclick="skipAuth()">Continue without signing in</button><p class="meta" style="margin:10px 0 0">Signing in is optional. Without it you can still browse, report and claim items, but you will not get alerts about newly lost items.</p>'}
else if(s==='code'){
h+='<h1 class="ah">Enter your code</h1><p class="sub">We sent a 6-digit code to <b>'+esc(pend.show)+'</b>. It can take a minute to arrive.</p>'+
'<label for="aCode">6-digit code</label><input id="aCode" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="······"'+enter_+'verifyCode()">'+
'<div class="err" id="aErr"></div><button class="btn primary" id="aBtn" onclick="verifyCode()">Verify and continue</button>'+
'<div class="actions"><button class="btn link" id="rs" onclick="sendTo(pend,true)"></button><button class="btn link" onclick="authStep(\'start\')">Use a different '+(pend.kind==='email'?'email':'number')+'</button></div>'}
else{const viaMail=!!(me&&me.email);
h+='<h1 class="ah">One last thing</h1><p class="sub">Your name is shown only to signed-in people who claim one of your reports, so they know who to ask for.</p>'+
'<label for="aName">Your name</label><input id="aName" autocomplete="name" placeholder="e.g. Riya Sharma"'+enter_+'saveProfile()">'+
'<label for="aX">'+(viaMail?'Phone number (optional)':'Email address (optional)')+'</label><input id="aX" '+(viaMail?'type="tel" inputmode="numeric" placeholder="10-digit number"':'type="email" placeholder="you@example.com"')+enter_+'saveProfile()">'+
'<div class="err" id="aErr"></div><button class="btn primary" onclick="saveProfile()">Continue</button><button class="btn link" onclick="startApp()">Skip for now</button>'}
$('authcard').innerHTML=h;
if(s==='code'){tickRs();rsTimer=setInterval(tickRs,1000)}
const fi=$('aId')||$('aCode')||$('aName');if(fi)fi.focus()}
function tickRs(){const b=$('rs');if(!b){clearInterval(rsTimer);return}const n=Math.ceil((resendAt-Date.now())/1000);b.disabled=n>0;b.textContent=n>0?'Resend code in '+n+'s':'Resend code'}
async function sendCode(){const raw=($('aId').value||'').trim();let t;
if(am==='email'){if(!okMail(raw)){authErr('Enter a valid email address.');return}t={kind:'email',val:raw.toLowerCase(),show:raw.toLowerCase()}}
else{const p=normPhone(raw);if(!p){authErr('Enter a valid 10-digit mobile number.');return}t={kind:'phone',val:p,show:p}}
pend=t;await sendTo(t)}
async function sendTo(t,again){const b=$('aBtn');if(!again&&b){b.disabled=true;b.textContent='Sending…'}
const {error}=await sb.auth.signInWithOtp(t.kind==='email'?{email:t.val,options:{shouldCreateUser:true}}:{phone:t.val,options:{shouldCreateUser:true}});
if(error){if(again)toast(niceErr(error));else{if(b){b.disabled=false;b.textContent='Send code'}authErr(niceErr(error))}return}
resendAt=Date.now()+30000;
if(again){toast('New code sent');tickRs()}else authStep('code')}
async function verifyCode(){const c=($('aCode').value||'').replace(/\D/g,'');
if(c.length!==6){authErr('Enter the 6-digit code.');return}
const b=$('aBtn');b.disabled=true;b.textContent='Checking…';
const {data,error}=await sb.auth.verifyOtp(pend.kind==='email'?{email:pend.val,token:c,type:'email'}:{phone:pend.val,token:c,type:'sms'});
if(error||!data||!data.user){b.disabled=false;b.textContent='Verify and continue';authErr(niceErr(error,true));return}
await enter(data.user)}
async function enter(user){me=user;
const r=await sb.from('profiles').select('*').eq('id',user.id).maybeSingle();
if(r.error&&/jwt/i.test(r.error.message)){await sb.auth.signOut();return}
let d=r.data;
if(!d){const u=await sb.from('profiles').upsert({id:user.id,email:user.email||null,phone:user.phone?phoneShow(user.phone):null}).select().maybeSingle();d=u.data}
profile=d||{id:user.id};
if(!profile.full_name){$('app').hidden=true;$('auth').hidden=false;authStep('profile');return}
sb.from('profiles').update({last_login:new Date().toISOString()}).eq('id',user.id).then(()=>{});
await startApp()}
async function saveProfile(){const n=($('aName').value||'').trim();if(n.length<2){authErr('Enter your name.');return}
const x=($('aX').value||'').trim(),patch={full_name:n};
if(x){if(me.email){const p=normPhone(x);if(!p){authErr('Enter a valid 10-digit number, or leave it empty.');return}patch.phone=p}
else{if(!okMail(x)){authErr('Enter a valid email, or leave it empty.');return}patch.email=x.toLowerCase()}}
const {error}=await sb.from('profiles').update(patch).eq('id',me.id);
if(error){authErr('Could not save. Try again.');return}
profile={...profile,...patch};await startApp()}
async function startApp(){$('auth').hidden=true;$('app').hidden=false;
$('bellBtn').hidden=$('acctBtn').hidden=!(sb&&me);$('loginBtn').hidden=!(sb&&!me);
await load();const hv=location.hash.slice(1);go(VIEWS.includes(hv)?hv:view,false);
if(sb&&me){await loadNotifs();subscribe()}}
async function logout(){closeM();await sb.auth.signOut()}
function signedOut(){me=null;profile=null;notifs=[];items=[];mine=[];
if(chan){sb.removeChannel(chan);chan=null}
try{localStorage.removeItem(KEY)}catch(e){}
document.title='BackTrack: Campus Lost & Found';closeM();startApp()}
async function boot(){
$('mapSel').innerHTML+=PLACES.map(p=>'<option>'+esc(p)+'</option>').join('');initThree();
if(!(SUPABASE_URL&&SUPABASE_KEY&&window.supabase)){await startApp();return}
sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT')setTimeout(signedOut,0)});
const {data}=await sb.auth.getSession();
if(data&&data.session)await enter(data.session.user);else await startApp()}
/* ---- Alerts: every new LOST report creates a row in "notifications" for every other user (database trigger). Realtime delivers it live. ---- */
async function loadNotifs(){const {data}=await sb.from('notifications').select('*').order('created_at',{ascending:false}).limit(40);notifs=data||[];bell()}
function bell(){const u=notifs.filter(n=>!n.read).length,b=$('bellN');b.hidden=!u;b.textContent=u>9?'9+':u;document.title=(u?'('+u+') ':'')+'BackTrack: Campus Lost & Found'}
function subscribe(){if(chan)return;
chan=sb.channel('bt-'+me.id)
.on('postgres_changes',{event:'INSERT',schema:'public',table:'notifications',filter:'user_id=eq.'+me.id},p=>onNotif(p.new))
.on('postgres_changes',{event:'*',schema:'public',table:'reports'},softRefresh)
.subscribe()}
function softRefresh(){clearTimeout(rt);rt=setTimeout(async()=>{if(await fetchItems())render()},400)}
function onNotif(n){if(notifs.some(x=>x.id===n.id))return;notifs.unshift(n);bell();toast(n.title);
if('Notification' in window&&Notification.permission==='granted'&&document.hidden){try{new Notification(n.title,{body:n.body,tag:'bt-'+n.id})}catch(e){}}
if(nOpen)openNotifs()}
function openNotifs(){
let h='<h2>Alerts</h2><p class="meta">You get an alert whenever someone reports an item lost.</p>';
if('Notification' in window){
if(Notification.permission==='default')h+='<div class="box">Get a pop-up on this device while BackTrack is open in a browser tab.<div class="actions" style="margin-top:10px"><button class="btn primary" onclick="askPerm()">Turn on device alerts</button></div></div>';
else if(Notification.permission==='denied')h+='<p class="meta">Device alerts are blocked. Allow notifications for this site in your browser settings to turn them on.</p>'}
h+=notifs.length?notifs.map(n=>'<button class="nitem'+(n.read?'':' unread')+'" onclick="openNotif('+n.id+')"><b>'+esc(n.title)+'</b><span class="meta">'+esc(n.body)+'</span><span class="meta">'+when(String(n.created_at).slice(0,10))+'</span></button>').join(''):'<div class="empty" style="margin-top:14px">No alerts yet. New lost reports will show up here.</div>';
h+='<div class="actions">'+(notifs.some(n=>!n.read)?'<button class="btn primary" onclick="readAll()">Mark all read</button>':'')+'<button class="btn" onclick="closeM()">Close</button></div>';
openM(h);nOpen=true}
async function askPerm(){try{await Notification.requestPermission()}catch(e){}openNotifs()}
async function openNotif(id){const n=notifs.find(x=>x.id===id);if(!n)return;
if(!n.read){n.read=true;bell();sb.from('notifications').update({read:true}).eq('id',id).then(()=>{})}
const rid=Number(n.report_id);
if(!items.some(i=>i.id===rid))await fetchItems();
if(items.some(i=>i.id===rid))showItem(rid);else{toast('That report is no longer available');openNotifs()}}
async function readAll(){notifs.forEach(n=>n.read=true);bell();await sb.from('notifications').update({read:true}).eq('user_id',me.id).eq('read',false);openNotifs()}
function openAcct(){const p=profile||{};
const lines=[me.email||p.email,phoneShow(me.phone||p.phone)].filter(Boolean).map(x=>esc(x)).join('<br>');
openM('<h2>Account</h2><p class="who">'+esc(p.full_name||'')+'</p><p class="meta">'+lines+'</p><div class="box">Alerts are on for every new lost report. Open the bell to read them or turn on device pop-ups.</div><div class="actions"><button class="btn primary" onclick="logout()">Sign out</button><button class="btn" onclick="closeM()">Close</button></div>')}
boot();

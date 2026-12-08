const CATS=['Phone & gadgets','Wallet & cards','ID card','Keys','Bags','Books & stationery','Clothing','Other'];
const PLACES=['Central Library','Main Canteen','Admin Building','Auditorium','Sports Complex','Hostel area','Bus stand','Department block'];
const KEY='backtrack-v1';
let items=[],mine=[],f={type:'all',cat:'all',q:'',mine:false};
const day=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.toISOString().slice(0,10)};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
function seed(){return[
{id:1,type:'lost',title:'Black Boat earbuds case',desc:'Black charging case with a scratch on the lid, left earbud inside.',cat:CATS[0],place:PLACES[0],date:day(1),contact:'Riya, 98xxxx0101',q:'',status:'open'},
{id:2,type:'found',title:'Black earbuds charging case',desc:'Found on a desk on the second floor, small scratch on top.',cat:CATS[0],place:PLACES[0],date:day(0),contact:'Library desk, ask for Mr. Sharma',q:'Which brand is printed on the case?',status:'open'},
{id:3,type:'found',title:'Blue water bottle',desc:'Steel bottle with a sticker of a mountain.',cat:CATS[7],place:PLACES[1],date:day(2),contact:'Aman, 98xxxx0202',q:'What sticker is on it?',status:'open'},
{id:4,type:'lost',title:'Hostel room key with red tag',desc:'Single key on a red fabric tag, lost on the way to the bus stand.',cat:CATS[3],place:PLACES[6],date:day(3),contact:'Kabir, 98xxxx0303',q:'',status:'open'},
{id:5,type:'found',title:'Student ID card',desc:'ID card in a clear sleeve, found near the notice board.',cat:CATS[2],place:PLACES[2],date:day(1),contact:'Admin office, window 2',q:'What is the roll number?',status:'open'},
{id:6,type:'lost',title:'Grey backpack with laptop sleeve',desc:'Grey backpack, front pocket has a keychain of a yellow duck.',cat:CATS[4],place:PLACES[3],date:day(4),contact:'Sneha, 98xxxx0404',q:'',status:'open'},
{id:7,type:'found',title:'Scientific calculator',desc:'Casio calculator left after the exam.',cat:CATS[5],place:PLACES[7],date:day(5),contact:'Dept office',q:'Is there a name written inside the cover?',status:'resolved'}]}
/* ---- Data layer: paste your Supabase anon public key to switch from this-device storage to the shared database ---- */
const SUPABASE_URL='https://lkbkhdzxbdrvpcwjjeqw.supabase.co',SUPABASE_KEY='sb_publishable_GFO01kHex4OCA87zeU5AyQ_rgbiQqLY';
let sb=null;
function localGet(){try{const a=localStorage.getItem(KEY);if(a)return JSON.parse(a)}catch(e){}return null}
function save(){try{localStorage.setItem(KEY,JSON.stringify({items,mine}))}catch(e){}}
const toRow=i=>({id:i.id,type:i.type,title:i.title,description:i.desc,category:i.cat,place:i.place,event_date:i.date,contact:i.contact,reporter_name:i.name,verify_question:i.q,photo_url:i.photo,photo_sig:i.sig,status:i.status});
const fromRow=r=>({id:Number(r.id),type:r.type,title:r.title,desc:r.description,cat:r.category,place:r.place,date:r.event_date,contact:r.contact,name:r.reporter_name,q:r.verify_question,photo:r.photo_url,sig:r.photo_sig,status:r.status});
async function load(){
const o=localGet();mine=o?o.mine:[];
if(SUPABASE_URL&&SUPABASE_KEY&&window.supabase){sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
const {data,error}=await sb.from('reports').select('*').order('created_at',{ascending:false});
if(!error){items=data.map(fromRow);return}
toast('Could not reach Supabase, showing data saved on this device')}
items=o?o.items:seed()}
async function dbInsert(it){save();if(sb){const {error}=await sb.from('reports').insert(toRow(it));if(error)toast('Saved on this device only')}}
async function dbUpdate(id,patch){save();if(sb)await sb.from('reports').update(patch).eq('id',id)}
async function dbDelete(id){save();if(sb)await sb.from('reports').delete().eq('id',id)}
async function dbClaim(id,answer){if(sb)await sb.from('claims').insert({report_id:id,answer})}
function when(d){const n=Math.round((new Date(day(0))-new Date(d))/864e5);return n<=0?'Today':n===1?'Yesterday':n+' days ago'}
/* ---- Match score out of 100: text 40, photo 30, place 20, date 10. Missing signals (e.g. no photo) are left out and the rest rescaled. ---- */
const W={text:40,photo:30,place:20,date:10};
const STOP=new Set('the and with for was has have near from this that its inside left found lost small'.split(' '));
const stem=w=>w.replace(/(ing|es|s)$/,'');
const toks=s=>(String(s).toLowerCase().match(/[a-z0-9]{3,}/g)||[]).filter(w=>!STOP.has(w)).map(stem);
function cosine(a,b){const A={},B={};toks(a).forEach(w=>A[w]=(A[w]||0)+1);toks(b).forEach(w=>B[w]=(B[w]||0)+1);let d=0,na=0,nb=0;for(const k in A){na+=A[k]*A[k];if(B[k])d+=A[k]*B[k]}for(const k in B)nb+=B[k]*B[k];return na&&nb?d/Math.sqrt(na*nb):0}
const GROUPS=[['Central Library','Admin Building','Department block'],['Main Canteen','Sports Complex','Auditorium'],['Hostel area','Bus stand']];
const nearScore=(a,b)=>a===b?1:GROUPS.some(g=>g.includes(a)&&g.includes(b))?.5:0;
function parts(a,b){
const text=.8*cosine(a.title+' '+a.desc,b.title+' '+b.desc)+(a.cat===b.cat?.2:0);
let photo=null;if(a.sig&&b.sig){const p=a.sig.reduce((s,v,i)=>s+Math.min(v,b.sig[i]),0);photo=Math.max(0,Math.min(1,(p-.25)/.6))}
const dd=Math.abs(new Date(a.date)-new Date(b.date))/864e5;
return{text,photo,place:nearScore(a.place,b.place),date:dd>7?0:dd<=1?1:1-(dd-1)/6}}
function score(a,b){const x=parts(a,b);let s=0,w=0;for(const k in W){if(x[k]!=null){s+=W[k]*x[k];w+=W[k]}}return{total:Math.round(s/w*100),x}}
function matchesFor(it){return items.filter(o=>o.type!==it.type&&o.status==='open'&&o.id!==it.id).map(o=>({o,...score(it,o)})).filter(m=>m.total>=40).sort((a,b)=>b.total-a.total).slice(0,4)}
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
function render(){
const open=items.filter(i=>i.status==='open');
$('stats').innerHTML='<span><b>'+open.filter(i=>i.type==='lost').length+'</b>items lost</span><span><b>'+open.filter(i=>i.type==='found').length+'</b>items found</span><span><b>'+items.filter(i=>i.status==='resolved').length+'</b>reunited</span>';
$('chips').innerHTML=['all'].concat(CATS).map(c=>'<button class="chip" aria-pressed="'+(f.cat===c)+'" onclick="f.cat=\''+c.replace(/'/g,"\\'")+'\';render()">'+(c==='all'?'All categories':esc(c))+'</button>').join('');
$('mineBtn').setAttribute('aria-pressed',f.mine);
const q=f.q.trim().toLowerCase();
const list=items.filter(i=>(f.type==='all'||i.type===f.type)&&(f.cat==='all'||i.cat===f.cat)&&(!f.mine||mine.includes(i.id))&&(!q||(i.title+' '+i.desc+' '+i.place+' '+i.cat).toLowerCase().includes(q))).sort((a,b)=>(a.status==='resolved')-(b.status==='resolved')||new Date(b.date)-new Date(a.date)||b.id-a.id);
$('grid').innerHTML=list.length?list.map(i=>'<button class="card '+i.type+(i.status==='resolved'?' done':'')+'" onclick="showItem('+i.id+')"><div class="badge">'+(i.status==='resolved'?'Reunited':i.type==='lost'?'Lost':'Found')+'</div><h3>'+esc(i.title)+'</h3><div class="meta">'+esc(i.place)+', '+when(i.date)+'</div><div class="meta">'+esc(i.cat)+'</div></button>').join(''):'<div class="empty" style="grid-column:1/-1">'+(f.mine?'You haven’t posted any reports yet. Report an item and it will show up here.':'Nothing matches these filters. Try another category, or report the item so others can find it.')+'</div>'}
function toggleMine(){f.mine=!f.mine;render()}
function openM(h){$('sheet').innerHTML=h;$('ov').classList.add('on')}
function closeM(){$('ov').classList.remove('on')}
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),2400)}
let ft='lost';
function openForm(t){ft=t;curPhoto=null;formUI()}
function formUI(keep){
const v=keep||{};
openM('<h2>Report an item</h2><div class="seg"><button class="'+(ft==='lost'?'on':'')+'" onclick="swap(\'lost\')">I lost it</button><button class="'+(ft==='found'?'on':'')+'" onclick="swap(\'found\')">I found it</button></div>'+
'<div class="row"><div><label for="fT">What is it?</label><input id="fT" placeholder="e.g. Black wallet" value="'+esc(v.t)+'"></div>'+
'<div><label for="fD">Details that help identify it</label><textarea id="fD" placeholder="Colour, brand, marks, what’s inside">'+esc(v.d)+'</textarea></div>'+
'<div class="row two" style="margin:0"><div><label for="fC">Category</label><select id="fC">'+CATS.map(c=>'<option'+(v.c===c?' selected':'')+'>'+esc(c)+'</option>').join('')+'</select></div><div><label for="fP">Place</label><select id="fP">'+PLACES.map(c=>'<option'+(v.p===c?' selected':'')+'>'+esc(c)+'</option>').join('')+'</select></div></div>'+
'<div><label for="fDt">Date</label><input id="fDt" type="date" max="'+day(0)+'" value="'+(v.dt||day(0))+'"></div>'+
(ft==='found'?'<div><label for="fQ">Verification question</label><input id="fQ" placeholder="Something only the owner would know" value="'+esc(v.q)+'"></div>':'')+
'<div><label for="fPh">Photo (optional, improves matching)</label><input id="fPh" type="file" accept="image/*" onchange="pickPhoto(this)"><div id="pv">'+(curPhoto?pvImg(curPhoto.url):'')+'</div></div>'+
'<div class="row two" style="margin:0"><div><label for="fN">Your name</label><input id="fN" value="'+esc(v.n)+'"></div><div><label for="fCo">Phone or pickup spot</label><input id="fCo" value="'+esc(v.co)+'"></div></div></div>'+
'<div class="err" id="err"></div><div class="actions"><button class="btn primary" onclick="submitForm()">Post report</button><button class="btn" onclick="closeM()">Cancel</button></div>')}
function vals(){const g=id=>$(id)?$(id).value:'';return{t:g('fT'),d:g('fD'),c:g('fC'),p:g('fP'),dt:g('fDt'),q:g('fQ'),co:g('fCo'),n:g('fN')}}
function swap(t){const v=vals();ft=t;formUI(v)}
async function submitForm(){const v=vals();
if(!v.t.trim()){$('err').textContent='Add a short name for the item.';return}
if(!v.co.trim()){$('err').textContent='Add a way for people to reach you.';return}
if(ft==='found'&&!v.q.trim()){$('err').textContent='Add a verification question so only the real owner can claim it.';return}
const it={id:Date.now(),type:ft,title:v.t.trim(),desc:v.d.trim(),cat:v.c,place:v.p,date:v.dt||day(0),contact:v.co.trim(),q:v.q.trim(),status:'open',name:v.n.trim(),photo:curPhoto?curPhoto.url:null,sig:curPhoto?curPhoto.sig:null};
items.push(it);mine.push(it.id);await dbInsert(it);render();
const m=matchesFor(it);
if(m.length){showItem(it.id,'posted')}else{closeM();toast('Report posted')}}
function showItem(id,stage,ans){
const it=items.find(i=>i.id===id);if(!it)return;
const isMine=mine.includes(id),ms=it.status==='open'?matchesFor(it):[];
let h='<div class="badge" style="color:var(--'+it.type+')">'+(it.status==='resolved'?'Reunited':it.type==='lost'?'Lost':'Found')+'</div><h2>'+esc(it.title)+'</h2><div class="meta">'+esc(it.place)+', '+when(it.date)+' · '+esc(it.cat)+'</div>';
if(stage==='posted')h='<div class="box" style="margin:0 0 14px">Report posted. We found possible matches below.</div>'+h;
if(it.photo)h+='<img class="thumb" src="'+it.photo+'" alt="Photo of '+esc(it.title)+'">';
if(it.desc)h+='<p>'+esc(it.desc)+'</p>';
if(ms.length)h+='<div class="box"><b>Possible matches</b>'+ms.map(m=>'<button class="match" onclick="showItem('+m.o.id+')"><span>'+esc(m.o.title)+'<span class="meta">'+esc(m.o.place)+', '+when(m.o.date)+'</span>'+brk(m.x)+'</span><span class="pct">'+m.total+'%</span></button>').join('')+'<p class="meta" style="margin:10px 0 0">Score out of 100: text 40, photo 30, place 20, date 10. Signals that are missing, like a photo, are left out.</p></div>';
if(it.status==='open'&&!isMine){
if(stage==='claim'){h+='<div class="box"><label for="aN">'+esc(it.q||'Describe the item')+'</label><input id="aN" placeholder="Your answer"><div class="err" id="err"></div><div class="actions" style="margin-top:6px"><button class="btn primary" onclick="verify('+id+')">Send answer</button></div></div>'}
else if(stage==='revealed'){h+='<div class="box"><b>Contact details</b><p style="margin:6px 0 0">'+esc(it.name?it.name+', ':'')+esc(it.contact)+'</p><p class="meta" style="margin:8px 0 0">Your answer: “'+esc(ans)+'”. Show it to the finder when you meet.</p></div>'}
else if(it.type==='found'){h+='<div class="actions"><button class="btn primary" onclick="showItem('+id+',\'claim\')">This is mine</button></div>'}
else{h+='<div class="actions"><button class="btn primary" onclick="showItem('+id+',\'revealed\',\'\')">I found this</button></div>'}}
if(it.status==='open'&&isMine)h+='<div class="actions"><button class="btn primary" onclick="resolve('+id+')">Mark as reunited</button><button class="btn" onclick="removeIt('+id+')">Delete report</button></div>';
h+='<div class="actions"><button class="btn" onclick="closeM()">Close</button></div>';
openM(h)}
function verify(id){const a=$('aN').value.trim();if(!a){$('err').textContent='Type your answer first.';return}dbClaim(id,a);showItem(id,'revealed',a)}
function resolve(id){const i=items.find(x=>x.id===id);i.status='resolved';dbUpdate(id,{status:'resolved'});render();closeM();toast('Marked as reunited')}
function removeIt(id){items=items.filter(x=>x.id!==id);mine=mine.filter(x=>x!==id);dbDelete(id);render();closeM();toast('Report deleted')}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeM()});
load().then(render);

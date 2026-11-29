const $=s=>document.querySelector(s),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const app=$('#app');
if(!CFG.url||!CFG.key){app.innerHTML='<div class="card"><h1>Not configured</h1><p>Fill in js/config.js with the Supabase URL and key (see docs/admin-guide.md).</p></div>';throw new Error('Supabase not configured')}
const sb=supabase.createClient(CFG.url,CFG.key);
let on=false,tab='artworks',rows=[],edit=null,msg='',bad=false;
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2);
const T={
 artworks:{n:'Artwork',f:[['title','Title','text',1],['credit','Credit (artist / photographer)','text'],['description','Description','textarea']],img:1},
 videos:{n:'Video',f:[['title','Title','text',1],['link_url','Video link (YouTube works best)','url',1]]},
 members:{n:'Member',f:[['name','Name','text',1],['role','Role (e.g. vocals, guitar)','text']],img:2},
 links:{n:'Link',f:[['label','Name (e.g. Instagram)','text',1],['description','Short note','text'],['url','URL (starts with https://)','url']]}
};
const TABS=Object.keys(T).concat('bio','featured'),NAME={bio:'Profile text',featured:'Featured track'};
const say=(t,b)=>{msg=t;bad=!!b;const e=$('#msg');if(e){e.textContent=t;e.className=b?'bad':'ok'}};
const bar=()=>'<div class="top"><b>FROSTNOVA.SYS admin</b><button class="ghost" data-a="out">Sign out</button></div><div class="tabs">'+TABS.map(k=>'<button data-a="tab" data-k="'+k+'"'+(k===tab?' class="on"':'')+'>'+(NAME[k]||T[k].n+'s')+'</button>').join('')+'</div><p id="msg" class="'+(bad?'bad':'ok')+'">'+esc(msg)+'</p>';
const fld=(a,v)=>'<label>'+a[1]+(a[2]==='textarea'?'<textarea name="'+a[0]+'" rows="3">'+esc(v)+'</textarea>':'<input name="'+a[0]+'" type="'+a[2]+'" value="'+esc(v)+'"'+(a[3]?' required':'')+'>')+'</label>';
function login(err){on=false;app.innerHTML='<form id="lf" class="card"><h1>FROSTNOVA.SYS admin</h1><label>Email<input id="em" type="email" required autocomplete="username"></label><label>Password<input id="pw" type="password" required autocomplete="current-password"></label><button class="btn">Sign in</button><p class="bad">'+esc(err||'')+'</p></form>';
 $('#lf').onsubmit=async e=>{e.preventDefault();const r=await sb.auth.signInWithPassword({email:$('#em').value.trim(),password:$('#pw').value});r.error?login(r.error.message):enter()}}
async function enter(){const s=(await sb.auth.getSession()).data.session;if(!s)return login();
 const r=await sb.rpc('is_admin');if(r.error||!r.data){await sb.auth.signOut();return login('This account is not allowed to edit the site.')}
 on=true;draw()}
function shrink(f,max=2200){return new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(f);i.onload=()=>{const s=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*s);c.height=Math.round(i.height*s);const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):no(new Error('Could not process image')),'image/jpeg',.88)};i.onerror=()=>no(new Error('This file is not a valid image'));i.src=u})}
async function upload(f){const blob=await shrink(f),path=uid()+'.jpg';
 const r=await sb.storage.from('artworks').upload(path,blob,{contentType:'image/jpeg',cacheControl:'31536000'});if(r.error)throw r.error;
 return{path:path,url:sb.storage.from('artworks').getPublicUrl(path).data.publicUrl}}
const label=x=>x.title||x.label||x.name;
async function draw(){
 if(tab==='bio')return drawBio();
 if(tab==='featured')return drawFeatured();
 app.innerHTML=bar()+'<p class="note">Loading…</p>';
 const r=await sb.from(tab).select('*').order('sort',{ascending:true}).order('created_at',{ascending:true});
 if(r.error){app.innerHTML=bar();return say(r.error.message,1)}
 rows=r.data;const t=T[tab];
 app.innerHTML=bar()+'<form id="f" class="card"><h2>'+(edit?'Edit ':'Add ')+t.n.toLowerCase()+'</h2>'+t.f.map(a=>fld(a,edit?edit[a[0]]:'')).join('')+(t.img?'<label>Image'+(t.img===2?' (optional)':'')+(edit?' (leave empty to keep the current one)':'')+'<input type="file" name="file" accept="image/*"'+(edit||t.img===2?'':' required')+'></label>':'')+'<button class="btn">'+(edit?'Save changes':'Add')+'</button>'+(edit?'<button type="button" class="ghost" data-a="cancel">Cancel</button>':'')+'</form>'+
 (rows.length?rows.map((x,i)=>'<div class="row"><div class="grow">'+(t.img&&x.image_url?'<img src="'+esc(x.image_url)+'" alt="">':'')+'<span><b>'+esc(label(x))+'</b>'+(x.published?'':' <i class="note">(hidden)</i>')+'</span></div><div class="acts"><button data-a="up" data-i="'+i+'">▲</button><button data-a="down" data-i="'+i+'">▼</button><button data-a="pub" data-i="'+i+'">'+(x.published?'Hide':'Show')+'</button><button data-a="edit" data-i="'+i+'">Edit</button><button data-a="del" data-i="'+i+'">Delete</button></div></div>').join(''):'<p class="note">Nothing here yet.</p>');
 $('#f').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),o={};t.f.forEach(a=>{o[a[0]]=String(fd.get(a[0])||'').trim()||null});
  const b=$('#f .btn');b.disabled=true;say('Saving…');
  try{
   if(t.img){const f=fd.get('file');if(f&&f.size){const u=await upload(f);o.image_url=u.url;const old=edit&&edit.image_path;o.image_path=u.path;if(old)await sb.storage.from('artworks').remove([old])}}
   let x;if(edit)x=await sb.from(tab).update(o).eq('id',edit.id);else{o.sort=rows.length?Math.max.apply(null,rows.map(q=>q.sort||0))+1:0;x=await sb.from(tab).insert(o)}
   if(x.error)throw x.error;edit=null;await draw();say('Saved. Reload the website to see it.')
  }catch(er){b.disabled=false;say(er.message||String(er),1)}}}
async function settings(){const r=await sb.from('site_settings').select('*'),m={};(r.data||[]).forEach(x=>m[x.key]=x.value);return m}
async function drawBio(){
 app.innerHTML=bar()+'<p class="note">Loading…</p>';const m=await settings();
 app.innerHTML=bar()+'<form id="bf" class="card"><h2>Profile text</h2><label>Biography<textarea name="bio" rows="8">'+esc(m.bio)+'</textarea></label><label>Creative philosophy<textarea name="philosophy" rows="6">'+esc(m.philosophy)+'</textarea></label><button class="btn">Save</button></form>';
 $('#bf').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target);const x=await sb.from('site_settings').upsert([{key:'bio',value:fd.get('bio')},{key:'philosophy',value:fd.get('philosophy')}]);say(x.error?x.error.message:'Saved. Reload the website to see it.',!!x.error)}}
async function drawFeatured(){
 app.innerHTML=bar()+'<p class="note">Loading…</p>';const m=await settings();
 app.innerHTML=bar()+'<form id="ff" class="card"><h2>Featured track</h2><p class="note">This is the song played by the PLAY TRANSMISSION button on the home screen. Upload an MP3 (a full track or a 30-60 second preview). Visitors can pause it at any time and it never starts by itself.</p><label>Track title<input name="title" type="text" value="'+esc(m.featured_title||'Photonic Cascade')+'"></label>'+(m.featured_src?'<audio controls preload="none" src="'+esc(m.featured_src)+'" style="width:100%"></audio>':'<p class="note">No audio file yet.</p>')+'<label>MP3 file'+(m.featured_src?' (leave empty to keep the current one)':'')+'<input type="file" name="file" accept="audio/*"></label><button class="btn">Save</button>'+(m.featured_src?'<button type="button" class="ghost" data-a="rmfeat">Remove audio</button>':'')+'</form>';
 $('#ff').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),f=fd.get('file'),b=$('#ff .btn');b.disabled=true;say('Saving…');
  try{const rw=[{key:'featured_title',value:String(fd.get('title')||'').trim()}];
   if(f&&f.size){if(f.size>45*1024*1024)throw new Error('This file is too large (max 45 MB).');
    const ext=((f.name.split('.').pop()||'mp3').toLowerCase().replace(/[^a-z0-9]/g,''))||'mp3',path=uid()+'.'+ext;
    const u=await sb.storage.from('audio').upload(path,f,{contentType:f.type||'audio/mpeg',cacheControl:'31536000'});if(u.error)throw u.error;
    if(m.featured_path)await sb.storage.from('audio').remove([m.featured_path]);
    rw.push({key:'featured_src',value:sb.storage.from('audio').getPublicUrl(path).data.publicUrl},{key:'featured_path',value:path})}
   const x=await sb.from('site_settings').upsert(rw);if(x.error)throw x.error;await drawFeatured();say('Saved. Reload the website to see it.')
  }catch(er){b.disabled=false;say(er.message||String(er),1)}}}
async function move(i,d){const j=i+d;if(j<0||j>=rows.length)return;const l=rows.slice();const t=l[i];l[i]=l[j];l[j]=t;
 const r=await Promise.all(l.map((x,k)=>sb.from(tab).update({sort:k}).eq('id',x.id)));const er=r.find(x=>x.error);er?say(er.message,1):draw()}
app.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||!on&&b.dataset.a!=='out')return;const a=b.dataset.a,i=+b.dataset.i,r=rows[i];
 if(a==='tab'){tab=b.dataset.k;edit=null;msg='';draw()}
 else if(a==='out'){await sb.auth.signOut();login()}
 else if(a==='up')move(i,-1);else if(a==='down')move(i,1);
 else if(a==='edit'){edit=r;draw();scrollTo(0,0)}
 else if(a==='cancel'){edit=null;draw()}
 else if(a==='pub'){const x=await sb.from(tab).update({published:!r.published}).eq('id',r.id);x.error?say(x.error.message,1):draw()}
 else if(a==='rmfeat'&&confirm('Remove the featured audio file?')){const m=await settings();if(m.featured_path)await sb.storage.from('audio').remove([m.featured_path]);const x=await sb.from('site_settings').delete().in('key',['featured_src','featured_path']);x.error?say(x.error.message,1):drawFeatured()}
 else if(a==='del'&&confirm('Delete "'+label(r)+'"? This cannot be undone.')){if(r.image_path)await sb.storage.from('artworks').remove([r.image_path]);const x=await sb.from(tab).delete().eq('id',r.id);x.error?say(x.error.message,1):draw()}});
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&on)login()});
enter();

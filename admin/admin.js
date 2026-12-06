const $=s=>document.querySelector(s),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const app=$('#app');
if(!CFG.url||!CFG.key){app.innerHTML='<div class="card"><h1>Not configured</h1><p>Fill in js/config.js with the Supabase URL and key (see docs/admin-guide.md).</p></div>';throw new Error('Supabase not configured')}
if(typeof supabase==='undefined'){app.innerHTML='<div class="card"><h1>Could not load</h1><p class="bad">The admin library did not load. Check the internet connection and reload this page.</p></div>';throw new Error('supabase-js not loaded')}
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
 $('#lf').onsubmit=async e=>{e.preventDefault();$('#lf .btn').disabled=true;try{const r=await sb.auth.signInWithPassword({email:$('#em').value.trim(),password:$('#pw').value});r.error?login(r.error.message):enter()}catch(er){login(er.message||'Could not reach the server. Try again.')}}}
async function enter(){let s;try{s=(await sb.auth.getSession()).data.session}catch(e){return login('Could not reach the server. Check the connection and try again.')}
 if(!s)return login();
 let r;try{r=await sb.rpc('is_admin')}catch(e){return login('Could not verify this account. Check the connection and sign in again.')}
 if(r.error)return login('Could not verify this account ('+r.error.message+'). Check the connection and try again.');
 if(!r.data){await sb.auth.signOut();return login('This account is not allowed to edit the site.')}
 on=true;draw()}
function shrink(f,max=2200){return new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(f);i.onload=()=>{const s=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*s);c.height=Math.round(i.height*s);const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):no(new Error('Could not process image')),'image/jpeg',.88)};i.onerror=()=>no(new Error('This file is not a valid image'));i.src=u})}
async function upload(f){const blob=await shrink(f),path=uid()+'.jpg';
 const r=await sb.storage.from('artworks').upload(path,blob,{contentType:'image/jpeg',cacheControl:'31536000'});if(r.error)throw r.error;
 return{path:path,url:sb.storage.from('artworks').getPublicUrl(path).data.publicUrl}}
const label=x=>x.title||x.label||x.name;
/* A change that touched no rows (record already gone, or blocked by the database rules) is a failure, not a success. */
const must=(x,what)=>{if(x.error)throw x.error;if(!x.data||!x.data.length)throw new Error((what||'The change')+' was not applied: the record may no longer exist, or this account is not allowed to change it. Nothing was changed.');return x};
/* Removing a stored file is always the LAST step and never blocks the main action. Returns true if removed. */
const rm=async(bucket,path)=>{if(!path)return true;try{const r=await sb.storage.from(bucket).remove([path]);return !r.error}catch(e){return false}};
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
  const bu=t.f.find(a=>a[2]==='url'&&o[a[0]]&&!/^https?:\/\//i.test(o[a[0]]));if(bu)return say(bu[1]+' must start with http:// or https://',1);
  const b=$('#f .btn');b.disabled=true;say('Saving…');
  try{
   let up=null;
   if(t.img){const f=fd.get('file');if(f&&f.size){up=await upload(f);o.image_url=up.url;o.image_path=up.path}}
   try{
    let x;if(edit)x=await sb.from(tab).update(o).eq('id',edit.id).select();else{o.sort=rows.length?Math.max.apply(null,rows.map(q=>q.sort||0))+1:0;x=await sb.from(tab).insert(o).select()}
    must(x,'Saving')
   }catch(er){if(up)await rm('artworks',up.path);throw er}
   const oldGone=up&&edit&&edit.image_path?await rm('artworks',edit.image_path):true;
   edit=null;await draw();say('Saved. Reload the website to see it.'+(oldGone?'':' (The old image file could not be removed from storage; it is no longer used.)'))
  }catch(er){b.disabled=false;say(er.message||String(er),1)}}}
async function settings(){const r=await sb.from('site_settings').select('*');if(r.error)throw r.error;const m={};(r.data||[]).forEach(x=>m[x.key]=x.value);return m}
async function drawBio(){
 app.innerHTML=bar()+'<p class="note">Loading…</p>';let m;try{m=await settings()}catch(er){app.innerHTML=bar();return say('Could not load the saved text, so editing is disabled to avoid overwriting it: '+(er.message||er),1)}
 app.innerHTML=bar()+'<form id="bf" class="card"><h2>Profile text</h2><label>Biography<textarea name="bio" rows="8">'+esc(m.bio)+'</textarea></label><label>Creative philosophy<textarea name="philosophy" rows="6">'+esc(m.philosophy)+'</textarea></label><button class="btn">Save</button></form>';
 $('#bf').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),b=$('#bf .btn');b.disabled=true;say('Saving…');try{const x=await sb.from('site_settings').upsert([{key:'bio',value:fd.get('bio')},{key:'philosophy',value:fd.get('philosophy')}]);if(x.error)throw x.error;say('Saved. Reload the website to see it.')}catch(er){say(er.message||String(er),1)}b.disabled=false}}
async function drawFeatured(){
 app.innerHTML=bar()+'<p class="note">Loading…</p>';let m;try{m=await settings()}catch(er){app.innerHTML=bar();return say('Could not load the saved track, so editing is disabled to avoid overwriting it: '+(er.message||er),1)}
 app.innerHTML=bar()+'<form id="ff" class="card"><h2>Featured track</h2><p class="note">This is the song played by the PLAY TRANSMISSION button on the home screen. Upload an MP3 (a full track or a 30-60 second preview). Visitors can pause it at any time and it never starts by itself.</p><label>Track title<input name="title" type="text" value="'+esc(m.featured_title||'Photonic Cascade')+'"></label>'+(m.featured_src?'<audio controls preload="none" src="'+esc(m.featured_src)+'" style="width:100%"></audio>':'<p class="note">No audio file yet.</p>')+'<label>MP3 file'+(m.featured_src?' (leave empty to keep the current one)':'')+'<input type="file" name="file" accept="audio/*"></label><button class="btn">Save</button>'+(m.featured_src?'<button type="button" class="ghost" data-a="rmfeat">Remove audio</button>':'')+'</form>';
 $('#ff').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),f=fd.get('file'),b=$('#ff .btn');b.disabled=true;say('Saving…');
  try{const rw=[{key:'featured_title',value:String(fd.get('title')||'').trim()}];
   let newPath=null;
   if(f&&f.size){if(f.size>45*1024*1024)throw new Error('This file is too large (max 45 MB).');if(f.type&&!/^audio\//.test(f.type))throw new Error('Please choose an audio file (MP3).');
    const ext=((f.name.split('.').pop()||'mp3').toLowerCase().replace(/[^a-z0-9]/g,''))||'mp3',path=uid()+'.'+ext;
    const u=await sb.storage.from('audio').upload(path,f,{contentType:f.type||'audio/mpeg',cacheControl:'31536000'});if(u.error)throw u.error;
    newPath=path;rw.push({key:'featured_src',value:sb.storage.from('audio').getPublicUrl(path).data.publicUrl},{key:'featured_path',value:path})}
   try{const x=await sb.from('site_settings').upsert(rw);if(x.error)throw x.error}catch(er){if(newPath)await rm('audio',newPath);throw er}
   const oldGone=newPath&&m.featured_path?await rm('audio',m.featured_path):true;
   await drawFeatured();say('Saved. Reload the website to see it.'+(oldGone?'':' (The old audio file could not be removed from storage; it is no longer used.)'))
  }catch(er){b.disabled=false;say(er.message||String(er),1)}}}
async function move(i,d){const j=i+d;if(j<0||j>=rows.length)return;const l=rows.slice();const t=l[i];l[i]=l[j];l[j]=t;
 let bad1=null;try{const r=await Promise.all(l.map((x,k)=>x.sort===k?null:sb.from(tab).update({sort:k}).eq('id',x.id).select()));const er=r.find(x=>x&&(x.error||!x.data||!x.data.length));if(er)bad1=(er.error&&er.error.message)||'Reordering was not fully applied.'}catch(e){bad1=e.message||String(e)}
 if(bad1)say(bad1,1);await draw()}
app.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||!on&&b.dataset.a!=='out')return;const a=b.dataset.a,i=+b.dataset.i,r=rows[i];
 if(a==='tab'){tab=b.dataset.k;edit=null;msg='';draw()}
 else if(a==='out'){await sb.auth.signOut();login()}
 else if(a==='up')move(i,-1);else if(a==='down')move(i,1);
 else if(a==='edit'){edit=r;draw();scrollTo(0,0)}
 else if(a==='cancel'){edit=null;draw()}
 else if(a==='pub'){try{must(await sb.from(tab).update({published:!r.published}).eq('id',r.id).select(),'Changing visibility');draw()}catch(er){say(er.message||String(er),1)}}
 else if(a==='rmfeat'&&confirm('Remove the featured audio file?')){try{const m=await settings();must(await sb.from('site_settings').delete().in('key',['featured_src','featured_path']).select(),'Removing the track');const gone=await rm('audio',m.featured_path);await drawFeatured();if(!gone)say('Removed from the site. (The old audio file could not be deleted from storage; it is no longer used.)',1)}catch(er){say(er.message||String(er),1)}}
 else if(a==='del'&&confirm('Delete "'+label(r)+'"? This cannot be undone.')){try{must(await sb.from(tab).delete().eq('id',r.id).select(),'Deleting');const gone=await rm('artworks',r.image_path);await draw();if(!gone)say('Deleted. (The image file could not be removed from storage; it is no longer used.)',1)}catch(er){say(er.message||String(er),1)}}});
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&on)login()});
enter();

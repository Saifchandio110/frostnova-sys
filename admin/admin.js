const $=s=>document.querySelector(s),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const app=$('#app');
if(!CFG.url||!CFG.key){app.innerHTML='<div class="card"><h1>Not configured</h1><p>Fill in js/config.js with the Supabase URL and key (see docs/admin-guide.md).</p></div>';throw new Error('Supabase not configured')}
if(typeof supabase==='undefined'){app.innerHTML='<div class="card"><h1>Could not load</h1><p class="bad">The admin library did not load. Check the internet connection and reload this page.</p></div>';throw new Error('supabase-js not loaded')}
const sb=supabase.createClient(CFG.url,CFG.key);
let on=false,tab='artworks',rows=[],edit=null,msg='',bad=false,dirty=false,who='',caps={},album=null;
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2);
const MAX_IMG=15*1024*1024,MAX_AUD=45*1024*1024,AUD_OK=/^audio\/(mpeg|mp3|wav|x-wav|wave|ogg|mp4|x-m4a|m4a|aac|flac|x-flac)$/;
const ROLES=['Vocalist','Guitarist','Bassist','Drummer','Keyboardist','Producer','Composer','Songwriter','Mixing engineer','Visual artist'];
/* Each tab: fields [column, label, input type, required, datalist]; img: 1 required / 2 optional; ic: [url column, path column] of the image;
   aud: audio file / external URL; feat: has a Featured flag; kids: opens a child list; hint: help text */
const T={
 artworks:{n:'Artwork',f:[['title','Title','text',1],['credit','Credit (artist / photographer)','text'],['description','Description','textarea']],img:1,feat:1},
 videos:{n:'Video',f:[['title','Title','text',1],['link_url','Video link (YouTube works best)','url',1]],img:2,ic:['thumb_url','thumb_path'],imgLabel:'Custom thumbnail',hint:'YouTube thumbnails are found automatically. Upload a custom thumbnail only if you want a different one.'},
 members:{n:'Member',f:[['name','Name','text',1],['role','Role (e.g. vocalist, guitarist, producer, composer)','text',0,'roles']],img:2},
 links:{n:'Link',f:[['label','Name (e.g. Instagram)','text',1],['description','Short note','text'],['url','URL (starts with https://)','url']]},
 albums:{n:'Album',f:[['title','Album title','text',1],['release_date','Release date (e.g. 25 Dec 2025)','text'],['description','Short description','text'],['tags','Tags (comma separated)','text'],['bandcamp_url','Album page link (Bandcamp etc.)','url'],['embed_url','Bandcamp player embed link (optional)','url']],img:2,ic:['cover_url','cover_path'],imgLabel:'Cover',feat:1,kids:1},
 tracks:{n:'Track',f:[['title','Track title','text',1],['duration','Length (e.g. 03:39)','text'],['external_url','Track page link (optional)','url']],aud:1,feat:1}
};
const TABS=['artworks','videos','members','links','albums','bio','featured','media','activity','backup','account'];
const NAME={bio:'Profile text',featured:'Featured track',albums:'Music & albums',media:'Media library',activity:'Activity log',backup:'Backup',account:'Account settings'};
const okHttp=u=>{try{const x=new URL(u);return x.protocol==='http:'||x.protocol==='https:'}catch(e){return false}};
const ytId=u=>{const m=String(u||'').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/);return m?m[1]:null};
const say=(t,b)=>{msg=t;bad=!!b;const e=$('#msg');if(e){e.textContent=t;e.className=b?'bad':'ok'}};
const bar=()=>'<div class="top"><b>FROSTNOVA.SYS admin</b><span class="acts"><a class="ghost" href="../" target="_blank" rel="noopener">View site</a><a class="ghost" href="../?preview=1" target="_blank" rel="noopener">Preview drafts</a><button class="ghost" data-a="out">Sign out</button></span></div><div class="tabs">'+TABS.map(k=>'<button data-a="tab" data-k="'+k+'"'+(k===tab||(k==='albums'&&tab==='tracks')?' class="on"':'')+'>'+(NAME[k]||T[k].n+'s')+'</button>').join('')+'</div><p id="msg" class="'+(bad?'bad':'ok')+'">'+esc(msg)+'</p>';
const fld=(a,v,fe)=>'<label>'+a[1]+(a[2]==='textarea'?'<textarea name="'+a[0]+'" rows="3">'+esc(v)+'</textarea>':'<input name="'+a[0]+'" type="'+a[2]+'" value="'+esc(v)+'"'+(a[3]?' required':'')+(a[4]?' list="'+a[4]+'"':'')+'>')+'</label>';
const notice=t=>app.innerHTML=bar()+'<div class="card"><h2>One-time database upgrade needed</h2><p class="note">'+t+' Open Supabase, SQL Editor, paste the file <b>docs/supabase-cms-upgrade.sql</b> and press Run. It only adds things and is safe to run again.</p></div>';
const leave=()=>{if(dirty&&!confirm('You have unsaved changes. Leave without saving?'))return false;dirty=false;return true};
function login(err){on=false;app.innerHTML='<form id="lf" class="card"><h1>FROSTNOVA.SYS admin</h1><label>Email<input id="em" type="email" required autocomplete="username"></label><label>Password<input id="pw" type="password" required autocomplete="current-password"></label><button class="btn">Sign in</button><p class="bad">'+esc(err||'')+'</p></form>';
 $('#lf').onsubmit=async e=>{e.preventDefault();$('#lf .btn').disabled=true;try{const r=await sb.auth.signInWithPassword({email:$('#em').value.trim(),password:$('#pw').value});r.error?login(r.error.message):enter()}catch(er){login(er.message||'Could not reach the server. Try again.')}}}
async function probe(){const lk=caps.linked;const q=async(t,c)=>{try{const r=await sb.from(t).select(c).limit(1);return !r.error}catch(e){return false}};
 const [a,tr,f,th,l]=await Promise.all([q('albums','id'),q('tracks','id'),q('artworks','featured'),q('videos','thumb_url'),q('activity_log','id')]);caps={albums:a&&tr,feat:f,thumb:th,log:l,linked:lk}}
async function enter(){let s;try{s=(await sb.auth.getSession()).data.session}catch(e){return login('Could not reach the server. Check the connection and try again.')}
 if(!s)return login();
 let r;try{r=await sb.rpc('is_admin')}catch(e){return login('Could not verify this account. Check the connection and sign in again.')}
 if(r.error)return login('Could not verify this account ('+r.error.message+'). Check the connection and try again.');
 if(!r.data){await sb.auth.signOut();return login('This account is not allowed to edit the site.')}
 who=(s.user&&s.user.email)||'';try{const l=await sb.rpc('link_my_admin');caps.linked=!l.error&&l.data===true}catch(e){caps.linked=false}
 await probe();on=true;draw()}
/* Resizes to max 2200px. Images with any transparency are saved as PNG (alpha kept); opaque images stay JPEG as before. Returns {blob,ext,type}. */
function shrink(f,max=2200){return new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(f);i.onload=()=>{const s=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*s);c.height=Math.round(i.height*s);const x=c.getContext('2d');x.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);
 let alpha=false;try{const d=x.getImageData(0,0,c.width,c.height).data;for(let k=3;k<d.length;k+=4)if(d[k]<255){alpha=true;break}}catch(e){x.globalCompositeOperation='destination-over';x.fillStyle='#000';x.fillRect(0,0,c.width,c.height)}
 if(alpha)c.toBlob(b=>{if(!b)return no(new Error('Could not process image'));if(b.size>12*1024*1024&&max>1000)return shrink(f,Math.round(max*.7)).then(ok,no);ok({blob:b,ext:'png',type:'image/png'})},'image/png');
 else c.toBlob(b=>b?ok({blob:b,ext:'jpg',type:'image/jpeg'}):no(new Error('Could not process image')),'image/jpeg',.88)};i.onerror=()=>no(new Error('This file is not a valid image'));i.src=u})}
async function upload(f){const im=await shrink(f),path=uid()+'.'+im.ext;
 const r=await sb.storage.from('artworks').upload(path,im.blob,{contentType:im.type,cacheControl:'31536000'});if(r.error)throw r.error;
 return{path:path,url:sb.storage.from('artworks').getPublicUrl(path).data.publicUrl}}
async function uploadAudio(f){if(f.size>MAX_AUD)throw new Error('This audio file is too large (max 45 MB).');if(!AUD_OK.test(f.type||''))throw new Error('Please choose an audio file (MP3, WAV, OGG, M4A, AAC or FLAC).');
 const ext=((f.name.split('.').pop()||'mp3').toLowerCase().replace(/[^a-z0-9]/g,''))||'mp3',path=uid()+'.'+ext;
 const u=await sb.storage.from('audio').upload(path,f,{contentType:f.type,cacheControl:'31536000'});if(u.error)throw u.error;
 return{path:path,url:sb.storage.from('audio').getPublicUrl(path).data.publicUrl}}
const label=x=>x.title||x.label||x.name;
/* A change that touched no rows (record already gone, or blocked by the database rules) is a failure, not a success. */
const must=(x,what)=>{if(x.error)throw x.error;if(!x.data||!x.data.length)throw new Error((what||'The change')+' was not applied: the record may no longer exist, or this account is not allowed to change it. Nothing was changed.');return x};
/* Removing a stored file is always the LAST step and never blocks the main action. Returns true if removed. */
const rm=async(bucket,path)=>{if(!path)return true;try{const r=await sb.storage.from(bucket).remove([path]);return !r.error}catch(e){return false}};
const rmAll=async l=>{let ok=true;for(const x of l)if(!await rm(x[0],x[1]))ok=false;return ok};
async function logA(action,target,detail){if(!caps.log)return;try{await sb.from('activity_log').insert({actor:who,action:action,target:target||null,detail:detail||null})}catch(e){}}
async function settings(){const r=await sb.from('site_settings').select('*');if(r.error)throw r.error;const m={};(r.data||[]).forEach(x=>m[x.key]=x.value);return m}
const ic=t=>t.ic||['image_url','image_path'];
const thumbOf=(t,x)=>{const u=x[ic(t)[0]];if(u)return u;if(t===T.videos&&ytId(x.link_url))return 'https://img.youtube.com/vi/'+ytId(x.link_url)+'/mqdefault.jpg';return ''};
async function draw(){
 if(tab==='bio')return drawBio();if(tab==='featured')return drawFeatured();if(tab==='media')return drawMedia();if(tab==='activity')return drawActivity();if(tab==='backup')return drawBackup();if(tab==='account')return drawAccount();
 if((tab==='albums'||tab==='tracks')&&!caps.albums)return notice('Music &amp; albums needs two new tables.');
 const t=T[tab];app.innerHTML=bar()+'<p class="note">Loading…</p>';
 let q=sb.from(tab).select('*');if(tab==='tracks')q=q.eq('album_id',album.id);
 const r=await q.order('sort',{ascending:true}).order('created_at',{ascending:true});
 if(r.error){app.innerHTML=bar();return say(r.error.message,1)}
 rows=r.data;dirty=false;const [ci,cp]=ic(t),imgOk=t.img&&(tab!=='videos'||caps.thumb);
 const feat=t.feat&&(tab!=='artworks'||caps.feat);
 const rv=edit&&edit.published===false?false:true;
 app.innerHTML=bar()+(tab==='tracks'?'<div class="top"><h2>Tracks: '+esc(album.title)+'</h2><button class="ghost" data-a="back">← All albums</button></div>':'')+
 '<form id="f" class="card"><h2>'+(edit?'Edit ':'Add ')+t.n.toLowerCase()+'</h2>'+t.f.map(a=>fld(a,edit?edit[a[0]]:'')).join('')+
 (imgOk?'<label>'+(t.imgLabel||'Image')+(t.img===2?' (optional)':'')+(edit?' (leave empty to keep the current one)':'')+'<input type="file" name="file" accept="image/*"'+(edit||t.img===2?'':' required')+'></label>':'')+
 (t.aud?'<label>Audio file (MP3, WAV, OGG, M4A, max 45 MB)'+(edit&&edit.audio_url?' (leave empty to keep the current one)':'')+'<input type="file" name="afile" accept="audio/*"></label><label>Or an external audio link (https://…)<input name="audio_ext" type="url" value="'+esc(edit&&!edit.audio_path?edit.audio_url:'')+'"></label>'+(edit&&edit.audio_url?'<audio controls preload="none" src="'+esc(edit.audio_url)+'" style="width:100%"></audio>':''):'')+
 (t.hint?'<p class="note">'+t.hint+'</p>':'')+
 '<label class="chk"><input type="checkbox" name="published"'+(rv?' checked':'')+'> Published (untick to save as a draft that visitors cannot see)</label>'+
 '<button class="btn">'+(edit?'Save changes':'Add')+'</button>'+(edit?'<button type="button" class="ghost" data-a="cancel">Cancel</button>':'')+'</form>'+(tab==='members'?'<datalist id="roles">'+ROLES.map(x=>'<option value="'+x+'">').join('')+'</datalist>':'')+
 (rows.length?rows.map((x,i)=>{const th=imgOk||tab==='videos'?thumbOf(t,x):'';return '<div class="row"><div class="grow">'+(th?'<img src="'+esc(th)+'" alt="" onerror="this.remove()">':'')+'<span><b>'+esc(label(x))+'</b>'+(x.featured?' <i class="note">★ featured</i>':'')+(x.published?'':' <i class="note">(draft, hidden)</i>')+(tab==='tracks'?'<br><i class="note">'+esc(x.duration||'')+' '+(x.audio_url?'audio linked':'no audio yet')+'</i>':'')+'</span></div><div class="acts"><button data-a="up" data-i="'+i+'">▲</button><button data-a="down" data-i="'+i+'">▼</button><button data-a="pub" data-i="'+i+'">'+(x.published?'Hide':'Show')+'</button>'+(feat?'<button data-a="feat" data-i="'+i+'">'+(x.featured?'Unfeature':'Feature')+'</button>':'')+(t.kids?'<button data-a="open" data-i="'+i+'">Tracks</button>':'')+'<button data-a="edit" data-i="'+i+'">Edit</button><button data-a="del" data-i="'+i+'">Delete</button></div></div>'}).join(''):'<p class="note">Nothing here yet.</p>');
 $('#f').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),o={};t.f.forEach(a=>{o[a[0]]=String(fd.get(a[0])||'').trim()||null});o.published=fd.get('published')==='on';
  const ext=t.aud?String(fd.get('audio_ext')||'').trim():'';
  const bu=t.f.filter(a=>a[2]==='url').map(a=>[a[1],o[a[0]]]).concat(ext?[['External audio link',ext]]:[]).find(u=>u[1]&&!okHttp(u[1]));if(bu)return say(bu[0]+' must be a full web address starting with http:// or https://',1);
  const imf=imgOk?fd.get('file'):null,auf=t.aud?fd.get('afile'):null;
  if(imf&&imf.size){if(!/^image\//.test(imf.type))return say('Please choose an image file (JPG, PNG or WebP).',1);if(imf.size>MAX_IMG)return say('This image is too large (max 15 MB).',1)}
  if(auf&&auf.size&&!AUD_OK.test(auf.type||''))return say('Please choose an audio file (MP3, WAV, OGG, M4A, AAC or FLAC).',1);
  const b=$('#f .btn');b.disabled=true;say('Saving…');
  const ups=[],old=[];
  try{
   if(imf&&imf.size){const u=await upload(imf);ups.push(['artworks',u.path]);o[ci]=u.url;o[cp]=u.path;if(edit&&edit[cp])old.push(['artworks',edit[cp]])}
   if(auf&&auf.size){const u=await uploadAudio(auf);ups.push(['audio',u.path]);o.audio_url=u.url;o.audio_path=u.path;if(edit&&edit.audio_path)old.push(['audio',edit.audio_path])}
   else if(ext&&(!edit||ext!==edit.audio_url)){o.audio_url=ext;o.audio_path=null;if(edit&&edit.audio_path)old.push(['audio',edit.audio_path])}
   if(tab==='tracks'&&!edit)o.album_id=album.id;
   try{let x;if(edit)x=await sb.from(tab).update(o).eq('id',edit.id).select();else{o.sort=rows.length?Math.max.apply(null,rows.map(q=>q.sort||0))+1:0;x=await sb.from(tab).insert(o).select()}must(x,'Saving')}
   catch(er){await rmAll(ups);throw er}
   const clean=await rmAll(old),nm=o.title||o.name||o.label;
   await logA(edit?'edited':'added',t.n+': '+nm,o.published?null:'saved as draft');
   edit=null;await draw();say('Saved. Reload the website to see it.'+(clean?'':' (An old file could not be removed from storage; it is no longer used.)'))
  }catch(er){b.disabled=false;say(er.message||String(er),1)}}}
async function drawBio(){
 app.innerHTML=bar()+'<p class="note">Loading…</p>';let m;try{m=await settings()}catch(er){app.innerHTML=bar();return say('Could not load the saved text, so editing is disabled to avoid overwriting it: '+(er.message||er),1)}
 dirty=false;app.innerHTML=bar()+'<form id="bf" class="card"><h2>Profile text</h2><label>Biography<textarea name="bio" rows="8">'+esc(m.bio)+'</textarea></label><label>Creative philosophy<textarea name="philosophy" rows="6">'+esc(m.philosophy)+'</textarea></label><button class="btn">Save</button></form>';
 $('#bf').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),b=$('#bf .btn');b.disabled=true;say('Saving…');try{const x=await sb.from('site_settings').upsert([{key:'bio',value:fd.get('bio')},{key:'philosophy',value:fd.get('philosophy')}]);if(x.error)throw x.error;dirty=false;await logA('edited','Profile text');say('Saved. Reload the website to see it.')}catch(er){say(er.message||String(er),1)}b.disabled=false}}
async function drawFeatured(){
 app.innerHTML=bar()+'<p class="note">Loading…</p>';let m,lib=[];try{m=await settings()}catch(er){app.innerHTML=bar();return say('Could not load the saved track, so editing is disabled to avoid overwriting it: '+(er.message||er),1)}
 if(caps.albums){try{const r=await sb.from('tracks').select('id,title,audio_url,album_id').order('sort',{ascending:true});const a=await sb.from('albums').select('id,title');const an={};(a.data||[]).forEach(x=>an[x.id]=x.title);lib=(r.data||[]).filter(x=>x.audio_url).map(x=>({t:x.title,u:x.audio_url,a:an[x.album_id]||''}))}catch(e){}}
 dirty=false;
 app.innerHTML=bar()+'<form id="ff" class="card"><h2>Featured track</h2><p class="note">This is the song played by the PLAY TRANSMISSION button on the home screen. Pick a track from the music library, or upload an MP3 (a full track or a 30-60 second preview). Visitors can pause it at any time and it never starts by itself.</p><label>Track title<input name="title" type="text" value="'+esc(m.featured_title||'Photonic Cascade')+'"></label>'+
 (lib.length?'<label>Pick from the music library<select name="pick"><option value="">Keep the current track</option>'+lib.map((x,i)=>'<option value="'+i+'">'+esc((x.a?x.a+' – ':'')+x.t)+'</option>').join('')+'</select></label>':(caps.albums?'<p class="note">No library tracks with audio yet. Add tracks under Music &amp; albums.</p>':''))+
 '<p class="note" id="pvl">'+(m.featured_src?'Preview of the current track:':'No audio file yet.')+'</p><audio id="pv" controls preload="none" '+(m.featured_src?'src="'+esc(m.featured_src)+'"':'')+' style="width:100%'+(m.featured_src?'':';display:none')+'"></audio><p id="pvm" class="bad"></p>'+
 '<label>Or upload an MP3'+(m.featured_src?' (leave empty to keep the current one)':'')+'<input type="file" name="file" accept="audio/*"></label><button class="btn">Save</button>'+(m.featured_src?'<button type="button" class="ghost" data-a="rmfeat">Remove audio</button>':'')+'</form>';
 const pv=$('#pv');pv.addEventListener('error',()=>{$('#pvm').textContent='This audio file could not be loaded. It may have been deleted or moved.'});pv.addEventListener('loadeddata',()=>{$('#pvm').textContent=''});
 const pk=$('#ff [name=pick]');if(pk)pk.onchange=()=>{const x=lib[+pk.value];if(x){pv.src=x.u;pv.style.display='';$('#pvl').textContent='Preview of the selected track (not published until you press Save):';$('#ff [name=title]').value=x.t}};
 $('#ff').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),f=fd.get('file'),pick=fd.get('pick'),b=$('#ff .btn');b.disabled=true;say('Saving…');
  try{const rw=[{key:'featured_title',value:String(fd.get('title')||'').trim()}];
   let newPath=null;
   if(f&&f.size){const u=await uploadAudio(f);newPath=u.path;rw.push({key:'featured_src',value:u.url},{key:'featured_path',value:u.path})}
   else if(pick!==null&&pick!==''&&lib[+pick]){rw.push({key:'featured_src',value:lib[+pick].u},{key:'featured_path',value:''})}
   try{const x=await sb.from('site_settings').upsert(rw);if(x.error)throw x.error}catch(er){if(newPath)await rm('audio',newPath);throw er}
   const changed=rw.length>1,oldGone=changed&&m.featured_path?await rm('audio',m.featured_path):true;
   dirty=false;await logA('edited','Featured track: '+rw[0].value);await drawFeatured();say('Saved. Reload the website to see it.'+(oldGone?'':' (The old audio file could not be removed from storage; it is no longer used.)'))
  }catch(er){b.disabled=false;say(er.message||String(er),1)}}}
const fsz=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
async function drawMedia(){
 app.innerHTML=bar()+'<p class="note">Loading…</p>';
 try{const used=new Set(),add=async(t,c)=>{try{const r=await sb.from(t).select(c);(r.data||[]).forEach(x=>Object.values(x).forEach(v=>v&&used.add(v)))}catch(e){}};
  await Promise.all([add('artworks','image_url'),add('members','image_url'),add('site_settings','value')].concat(caps.albums?[add('albums','cover_url'),add('tracks','audio_url')]:[]).concat(caps.thumb?[add('videos','thumb_url')]:[]));
  let html='',total=0;
  for(const bk of ['artworks','audio']){const r=await sb.storage.from(bk).list('',{limit:1000,sortBy:{column:'created_at',order:'desc'}});if(r.error)throw r.error;
   const files=(r.data||[]).filter(x=>x.name&&!x.name.startsWith('.'));total+=files.length;
   html+='<div class="card"><h2>'+(bk==='audio'?'Audio files':'Images')+' ('+files.length+')</h2>'+(files.length?files.map(x=>{const u=sb.storage.from(bk).getPublicUrl(x.name).data.publicUrl,inuse=[...used].some(v=>String(v)===u||String(v).endsWith('/'+x.name));
    return '<div class="row"><div class="grow">'+(bk==='artworks'?'<img src="'+esc(u)+'" alt="" onerror="this.remove()">':'')+'<span><b>'+esc(x.name)+'</b> <i class="note">'+(x.metadata&&x.metadata.size?fsz(x.metadata.size):'')+' · '+(inuse?'in use':'not used')+'</i>'+(bk==='audio'?'<br><audio controls preload="none" src="'+esc(u)+'" style="width:100%"></audio>':'')+'</span></div><div class="acts">'+(inuse?'':'<button data-a="mdel" data-b="'+bk+'" data-n="'+esc(x.name)+'">Delete</button>')+'</div></div>'}).join(''):'<p class="note">No files.</p>')+'</div>'}
  app.innerHTML=bar()+'<p class="note">Every file uploaded through this panel. Files marked "in use" are shown on the site and cannot be deleted here. Delete or replace them from their own section.</p>'+html;
 }catch(er){app.innerHTML=bar();say('Could not list files: '+(er.message||er),1)}}
async function drawActivity(){
 if(!caps.log)return notice('The activity log needs one new table.');
 app.innerHTML=bar()+'<p class="note">Loading…</p>';const r=await sb.from('activity_log').select('*').order('created_at',{ascending:false}).limit(100);
 if(r.error){app.innerHTML=bar();return say(r.error.message,1)}
 app.innerHTML=bar()+'<div class="card"><h2>Activity log (last 100)</h2>'+(r.data.length?r.data.map(x=>'<div class="row"><span><b>'+esc(x.action)+'</b> '+esc(x.target||'')+(x.detail?' <i class="note">'+esc(x.detail)+'</i>':'')+'<br><i class="note">'+esc(new Date(x.created_at).toLocaleString())+' · '+esc(x.actor||'')+'</i></span></div>').join(''):'<p class="note">Nothing recorded yet.</p>')+'</div>'}
function drawBackup(){
 app.innerHTML=bar()+'<div class="card"><h2>Backup</h2><p class="note">Downloads all content (artworks, videos, members, links, albums, tracks, profile text, settings'+(caps.log?', activity log':'')+') as one JSON file, including drafts. Image and audio files themselves are not inside the file; they stay in storage and are listed in the Media library. Keep a copy somewhere safe before big changes.</p><button class="btn" data-a="export">Download backup</button></div>'}
const MIN_PW=10,mailOk=x=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x);
/* The user manager runs on Supabase (Edge Function "admin-users"). It holds the admin key; this page never does. */
async function fn(body){const r=await sb.functions.invoke('admin-users',{body});
 if(r.error){let m=r.error.message||'Request failed';try{const j=await r.error.context.json();if(j&&(j.error||j.message))m=j.error||j.message;if(j&&j.code==='NOT_FOUND')m='The user manager is not set up yet (see docs/admin-guide.md, "User manager").'}catch(e){}throw new Error(m)}
 if(r.data&&r.data.error)throw new Error(r.data.error);return r.data}
const fdate=d=>d?new Date(d).toLocaleString():'never';
async function drawAccount(){
 app.innerHTML=bar()+'<p class="note">Loading…</p>';let u;
 try{const r=await sb.auth.getUser();if(r.error||!r.data||!r.data.user)throw r.error||new Error('No active session');u=r.data.user}
 catch(er){app.innerHTML=bar();return say('Could not load your account: '+(er.message||er),1)}
 let users=null,uerr='',info={};try{info=await fn({action:'list'});users=info.users||[]}catch(er){uerr=er.message}
 dirty=false;who=u.email||who;
 const mgr=users!==null;
 app.innerHTML=bar()+'<div class="card"><h2>Your login</h2><p>Signed in as <b>'+esc(u.email)+'</b></p></div>'+
 '<form id="ef" class="card"><h2>Change login email</h2>'+(mgr?'<p class="note">The new email works immediately. No code or confirmation email.</p><label>New email<input name="newemail" type="email" required autocomplete="off"></label><label>Current password<input name="pw" type="password" required autocomplete="current-password"></label><button class="btn">Change email</button>':'<p class="bad">Needs the user manager, which is not set up yet. '+esc(uerr)+'</p>')+'</form>'+
 '<form id="pf" class="card"><h2>Change password</h2><p class="note">At least '+MIN_PW+' characters. You stay signed in here; other devices are signed out.</p><label>Current password<input name="cur" type="password" required autocomplete="current-password"></label><label>New password<input name="np" type="password" required minlength="'+MIN_PW+'" autocomplete="new-password"></label><label>Repeat new password<input name="np2" type="password" required minlength="'+MIN_PW+'" autocomplete="new-password"></label><button class="btn">Change password</button></form>'+
 '<div class="card"><h2>Admin users</h2>'+(mgr?'<p class="note">Everyone listed can sign in to this admin and edit the site. Adding a user creates their login in Supabase right away (Authentication, Users). Give them the password privately. If someone forgets a password, press Set password for them. The owner cannot be removed, and only the owner can change the owner\'s email or password.</p>'+(info.owner_count===0?'<p class="bad">No owner is set yet. Run docs/supabase-security-upgrade.sql in Supabase.</p>':'')+(users.length?users.map((x,i)=>'<div class="row"><span><b>'+esc(x.email)+'</b>'+(x.role==='owner'?' <i class="note">(owner)</i>':'')+(x.you?' <i class="note">(you)</i>':'')+(x.pending?' <i class="note">(has not signed in yet)</i>':'')+(x.missing?' <i class="note">(login missing in Supabase)</i>':'')+(x.created_at?'<br><i class="note">Added '+esc(fdate(x.created_at))+' · last sign-in '+esc(fdate(x.last_sign_in_at))+'</i>':'')+'</span><div class="acts">'+(x.id&&!x.missing&&(x.role!=='owner'||x.you)?'<button data-a="upw" data-i="'+i+'">Set password</button>':'')+(x.you||x.role==='owner'?'':'<button data-a="udel" data-i="'+i+'">Remove</button>')+'</div></div>').join(''):'<p class="note">No admin users listed.</p>'):'<p class="bad">'+esc(uerr)+'</p>')+'</div>'+
 (mgr?'<form id="uf" class="card"><h2>Add admin user</h2><label>Email<input name="email" type="email" required autocomplete="off"></label><label>Password (at least '+MIN_PW+' characters)<input name="password" type="password" required minlength="'+MIN_PW+'" autocomplete="new-password"></label><button class="btn">Add user</button></form>':'');
 window.__users=users||[];
 const reauth=async pw=>{const r=await sb.auth.signInWithPassword({email:u.email,password:pw});if(r.error)throw new Error('The current password is not correct.')};
 const ef=$('#ef');if(ef&&mgr)ef.onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),ne=String(fd.get('newemail')||'').trim(),b=$('#ef .btn');
  if(!mailOk(ne))return say('Please enter a valid email address.',1);if(ne.toLowerCase()===String(u.email).toLowerCase())return say('That is already your login email.',1);
  b.disabled=true;say('Changing email…');
  try{await fn({action:'set_email',email:ne,current_password:String(fd.get('pw')||'')});try{await sb.auth.refreshSession()}catch(x){}
   dirty=false;await logA('changed','Account: email');await drawAccount();say('Login email changed to '+ne.toLowerCase()+'. Use it the next time you sign in.')}
  catch(er){b.disabled=false;say(er.message||String(er),1)}};
 $('#pf').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),cur=String(fd.get('cur')||''),np=String(fd.get('np')||''),b=$('#pf .btn');
  if(np.length<MIN_PW)return say('The new password must be at least '+MIN_PW+' characters.',1);if(np!==String(fd.get('np2')||''))return say('The two new passwords do not match.',1);if(np===cur)return say('The new password must be different from the current one.',1);
  b.disabled=true;say('Checking your password…');
  try{await reauth(cur);say('Saving…');const r=await sb.auth.updateUser({password:np});if(r.error)throw r.error;
   let others=true;try{const o=await sb.auth.signOut({scope:'others'});others=!o.error}catch(x){others=false}
   dirty=false;await logA('changed','Account: password');await drawAccount();say('Password changed.'+(others?' Other devices were signed out.':' (Other devices could not be signed out automatically.)'))}
  catch(er){b.disabled=false;say(er.message||String(er),1)}};
 const uf=$('#uf');if(uf)uf.onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),em=String(fd.get('email')||'').trim(),pw=String(fd.get('password')||''),b=$('#uf .btn');
  if(!mailOk(em))return say('Please enter a valid email address.',1);if(pw.length<MIN_PW)return say('The password must be at least '+MIN_PW+' characters.',1);
  b.disabled=true;say('Adding user…');
  try{await fn({action:'add',email:em,password:pw});dirty=false;await logA('added user',em.toLowerCase());await drawAccount();say('User added. They can sign in now with '+em.toLowerCase()+' and that password.')}
  catch(er){b.disabled=false;say(er.message||String(er),1)}}}
async function exportAll(){say('Preparing backup…');const names=['artworks','videos','members','links','site_settings'].concat(caps.albums?['albums','tracks']:[]).concat(caps.log?['activity_log']:[]),out={app:'FROSTNOVA.SYS',exported_at:new Date().toISOString(),tables:{},errors:{}};
 try{await Promise.all(names.map(async n=>{const r=await sb.from(n).select('*');if(r.error)out.errors[n]=r.error.message;else out.tables[n]=r.data}));
  const blob=new Blob([JSON.stringify(out,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='frostnova-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  await logA('exported','Backup');say(Object.keys(out.errors).length?'Backup downloaded, but some tables could not be read: '+Object.keys(out.errors).join(', '):'Backup downloaded.',!!Object.keys(out.errors).length)}catch(er){say(er.message||String(er),1)}}
async function move(i,d){const j=i+d;if(j<0||j>=rows.length)return;const l=rows.slice();const t=l[i];l[i]=l[j];l[j]=t;
 let bad1=null;try{const r=await Promise.all(l.map((x,k)=>x.sort===k?null:sb.from(tab).update({sort:k}).eq('id',x.id).select()));const er=r.find(x=>x&&(x.error||!x.data||!x.data.length));if(er)bad1=(er.error&&er.error.message)||'Reordering was not fully applied.'}catch(e){bad1=e.message||String(e)}
 if(bad1)say(bad1,1);await draw()}
app.addEventListener('input',e=>{if(e.target.closest('#f,#bf,#ff,#ef,#pf,#uf'))dirty=true});
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
app.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||!on&&b.dataset.a!=='out')return;const a=b.dataset.a,i=+b.dataset.i,r=rows[i],t=T[tab];
 if(a==='tab'){if(!leave())return;tab=b.dataset.k;edit=null;album=null;msg='';draw()}
 else if(a==='out'){if(!leave())return;await sb.auth.signOut();login()}
 else if(a==='up')move(i,-1);else if(a==='down')move(i,1);
 else if(a==='edit'){if(!leave())return;edit=r;draw();scrollTo(0,0)}
 else if(a==='cancel'){if(!leave())return;edit=null;draw()}
 else if(a==='open'){if(!leave())return;album=r;tab='tracks';edit=null;msg='';draw()}
 else if(a==='back'){if(!leave())return;tab='albums';album=null;edit=null;draw()}
 else if(a==='export')exportAll();
 else if(a==='udel'){const x=(window.__users||[])[i];if(!x)return;if(!confirm('Remove '+x.email+'? They will no longer be able to sign in, and their login is deleted from Supabase.'))return;
  try{say('Removing…');await fn(x.id?{action:'remove',user_id:x.id}:{action:'remove',email:x.email});await logA('removed user',x.email);await drawAccount();say('User removed.')}catch(er){say(er.message||String(er),1)}}
 else if(a==='upw'){const x=(window.__users||[])[i];if(!x)return;const pw=prompt('New password for '+x.email+' (at least '+MIN_PW+' characters):');if(pw===null)return;
  if(pw.length<MIN_PW)return say('The password must be at least '+MIN_PW+' characters.',1);
  try{say('Saving…');await fn({action:'set_password',user_id:x.id,password:pw});await logA('set password for user',x.email);say('Password set for '+x.email+'. Tell them the new password privately.')}catch(er){say(er.message||String(er),1)}}
 else if(a==='pub'){try{must(await sb.from(tab).update({published:!r.published}).eq('id',r.id).select(),'Changing visibility');await logA(r.published?'hidden':'published',t.n+': '+label(r));draw()}catch(er){say(er.message||String(er),1)}}
 else if(a==='feat'){try{must(await sb.from(tab).update({featured:!r.featured}).eq('id',r.id).select(),'Changing featured');await logA(r.featured?'unfeatured':'featured',t.n+': '+label(r));draw()}catch(er){say(er.message||String(er),1)}}
 else if(a==='mdel'&&confirm('Delete the file "'+b.dataset.n+'" from storage? This cannot be undone.')){try{const used=await mediaUsed(b.dataset.b,b.dataset.n);if(used)throw new Error('This file is in use and was not deleted.');if(!await rm(b.dataset.b,b.dataset.n))throw new Error('The file could not be deleted.');await logA('deleted file',b.dataset.b+'/'+b.dataset.n);drawMedia().then(()=>say('File deleted.'))}catch(er){say(er.message||String(er),1)}}
 else if(a==='rmfeat'&&confirm('Remove the featured audio file?')){try{const m=await settings();must(await sb.from('site_settings').delete().in('key',['featured_src','featured_path']).select(),'Removing the track');const gone=await rm('audio',m.featured_path);await logA('removed','Featured track');await drawFeatured();if(!gone)say('Removed from the site. (The old audio file could not be deleted from storage; it is no longer used.)',1)}catch(er){say(er.message||String(er),1)}}
 else if(a==='del'&&confirm('Delete "'+label(r)+'"'+(tab==='albums'?' and ALL of its tracks':'')+'? This cannot be undone.')){try{
  const files=[];if(r[ic(t)[1]])files.push(['artworks',r[ic(t)[1]]]);if(r.audio_path)files.push(['audio',r.audio_path]);
  if(tab==='albums'){const tr=await sb.from('tracks').select('audio_path').eq('album_id',r.id);if(tr.error)throw tr.error;tr.data.forEach(x=>x.audio_path&&files.push(['audio',x.audio_path]))}
  let clearFeat=false;if(tab==='tracks'&&r.audio_url){const m=await settings();clearFeat=m.featured_src===r.audio_url}
  must(await sb.from(tab).delete().eq('id',r.id).select(),'Deleting');
  if(clearFeat)await sb.from('site_settings').delete().in('key',['featured_src','featured_path']);
  const gone=await rmAll(files);await logA('deleted',t.n+': '+label(r));await draw();
  if(clearFeat)say('Deleted. This track was also the featured track, so the featured track was cleared.');else if(!gone)say('Deleted. (A file could not be removed from storage; it is no longer used.)',1)}catch(er){say(er.message||String(er),1)}}});
async function mediaUsed(bk,name){const urls=[];const q=async(t,c)=>{try{const r=await sb.from(t).select(c);(r.data||[]).forEach(x=>Object.values(x).forEach(v=>v&&urls.push(String(v))))}catch(e){}};
 await Promise.all([q('artworks','image_url'),q('members','image_url'),q('site_settings','value')].concat(caps.albums?[q('albums','cover_url'),q('tracks','audio_url')]:[]).concat(caps.thumb?[q('videos','thumb_url')]:[]));return urls.some(v=>v.endsWith('/'+name))}
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&on)login()});
enter();

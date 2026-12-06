/* ===== 3D ===== */
function init3D(){const cv=$('#gl'),st=$('#stage');
 const low=matchMedia('(max-width:700px)').matches||(navigator.hardwareConcurrency||4)<=4,rm=matchMedia('(prefers-reduced-motion:reduce)').matches,sp=rm?.2:1;
 let R;try{if(!window.THREE)throw 0;R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){document.body.classList.add('nogl');toast('3D unavailable: running simplified mode');return}
 const pr=()=>QUAL.cap();R.setPixelRatio(pr());window.applyQuality=()=>{R.setPixelRatio(pr());size()};
 const sc=new THREE.Scene();sc.fog=new THREE.FogExp2(0x030a0f,.06);
 const cam=new THREE.PerspectiveCamera(42,1,.1,60),pos=new THREE.Vector3(0,1.3,7),look=new THREE.Vector3(0,1,0),lk=new THREE.Vector3(0,1,0);
 sc.add(new THREE.AmbientLight(0x223a44,1.2));
 const l1=new THREE.DirectionalLight(0x6ff5e0,1.6);l1.position.set(-4,4,4);sc.add(l1);
 const l2=new THREE.PointLight(0xff8a3d,1.6,14);l2.position.set(3,1,-3);sc.add(l2);
 const l3=new THREE.PointLight(0x8f6bff,1.2,10);l3.position.set(0,-1,3);sc.add(l3);
 const edge=new THREE.LineBasicMaterial({color:0x6ff5e0,transparent:true,opacity:.75});
 const mat=(c,e=0)=>new THREE.MeshStandardMaterial({color:c,emissive:e,metalness:.8,roughness:.35,flatShading:true});
 const dark=mat(0x0b2a33),mid=mat(0x14505a),vis=mat(0x1a1033,0x7a55ff),core=mat(0x331a08,0xff8a3d);
 const mech=new THREE.Group();sc.add(mech);const hit=[];
 function part(g,m,x,y,z,rx=0,ry=0,rz=0,h){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);const e=new THREE.LineSegments(new THREE.EdgesGeometry(g),edge);o.add(e);mech.add(o);if(h)hit.push(o);return o}
 const head=part(new THREE.CylinderGeometry(.8,.6,1.1,6),mid,0,1.6,0,0,Math.PI/6,0,1);
 part(new THREE.BoxGeometry(1.05,.22,.2),vis,0,1.62,.62,0,0,0,1);
 const chinM=mat(0x0b2a33,0xff8a3d),chin=part(new THREE.BoxGeometry(.5,.34,.32),chinM,0,1.05,.52,0,0,0,1);
 part(new THREE.ConeGeometry(.12,.8,4),mid,-.72,2.3,0,0,0,.4);part(new THREE.ConeGeometry(.12,.8,4),mid,.72,2.3,0,0,0,-.4);
 part(new THREE.CylinderGeometry(.3,.4,.4,6),dark,0,.85,0);
 part(new THREE.CylinderGeometry(1.3,.9,1,6),dark,0,.2,0,0,Math.PI/6);
 part(new THREE.BoxGeometry(1,.55,.9),mid,-1.55,.55,0,0,0,.25);part(new THREE.BoxGeometry(1,.55,.9),mid,1.55,.55,0,0,0,-.25);
 part(new THREE.BoxGeometry(1.1,.55,.3),mid,0,.4,.8);
 const cr=part(new THREE.OctahedronGeometry(.17),core,0,.4,1);
 [-1,1].forEach(s=>{part(new THREE.CylinderGeometry(.22,.17,1.3,6),dark,s*1.7,-.3,0);part(new THREE.BoxGeometry(.5,.12,.5),vis,s*1.65,.9,.1,0,0,-s*.25);part(new THREE.BoxGeometry(.18,.5,.6),mid,s*.78,1.45,.3,0,s*.3,0);part(new THREE.CylinderGeometry(.02,.02,.9,4),dark,s*.35,2.55,-.1,0,0,-s*.2)});
 for(let i=0;i<3;i++)part(new THREE.BoxGeometry(.7,.05,.1),vis,0,.15-i*.12,.92);
 const gt=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
 const halo=(c,s,x,y,z)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,color:c,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:.7}));m.scale.set(s,s,1);m.position.set(x,y,z);mech.add(m);return m};
 const hv1=halo(0x7a55ff,2,0,1.62,.75),hv2=halo(0xff8a3d,1.2,0,.4,1.1),hv3=halo(0xff8a3d,.7,0,1.05,.75);
 part(new THREE.CylinderGeometry(2.3,2.5,.2,6),dark,0,-.7,0);
 const holo=new THREE.Group();sc.add(holo);
 const orb=new THREE.Group();sc.add(orb);for(let i=0;i<8;i++){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.08+Math.random()*.06),mid),a=i/8*6.283;m.position.set(Math.cos(a)*3.2,.2+Math.random()*1.8,Math.sin(a)*3.2);m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),edge));orb.add(m)}
 part(new THREE.BoxGeometry(.08,.55,.7),mid,0,2.3,-.05,-.3,0,0);
 [-1,1].forEach(s=>{halo(0xff8a3d,.6,s*1.65,.9,.2);halo(0x6ff5e0,.45,s*1.7,-.25,.12);part(new THREE.BoxGeometry(.14,.3,.5),vis,s*.95,1.35,.45,0,s*.4,0)});
 const hm=new THREE.MeshBasicMaterial({color:0x6ff5e0,transparent:true,opacity:.5,blending:THREE.AdditiveBlending});
 const ring=(r,t,s,y,z)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(r,t,4,s),hm);m.position.set(0,y,z);holo.add(m);return m};
 const r1=ring(2.8,.012,120,1,-1),r2=ring(3.1,.03,36,1,-1.2),scan=ring(1.9,.012,90,0,0);scan.rotation.x=Math.PI/2;
 const hl=new THREE.Mesh(new THREE.TorusGeometry(1.35,.02,4,6),hm);hl.position.set(0,1.65,-.8);mech.add(hl);
 chin.userData.theme=true;
 const chinHit=new THREE.Mesh(new THREE.SphereGeometry(.42,8,8),new THREE.MeshBasicMaterial({visible:false}));chinHit.position.set(0,1.05,.55);chinHit.userData.theme=true;mech.add(chinHit);hit.push(chinHit);
 const tex=c=>{const t=new THREE.CanvasTexture(c);t.anisotropy=R.capabilities.getMaxAnisotropy();t.minFilter=THREE.LinearFilter;return t};const TL=[['AUDIO',1],['VISUAL',3],['VIDEO',4]];
 const tags=[[-2.6,1.8,.8],[2.7,.9,.6],[-2.3,.2,1.2]].map((p,i)=>{const g=new THREE.PlaneGeometry(1.1,.5),c=document.createElement('canvas');c.width=512;c.height=232;const x=c.getContext('2d');x.fillStyle='rgba(232,255,251,.95)';x.font='600 68px sans-serif';x.textAlign='center';x.fillText(TL[i][0],256,140);const lm=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false})),m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x6ff5e0,transparent:true,opacity:.1,side:2}));lm.position.z=.01;m.add(lm);m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g),edge));m.position.set(...p);m.userData.p=p;m.userData.go=TL[i][1];sc.add(m);hit.push(m);return m});
 const grid=new THREE.GridHelper(14,28,0x6ff5e0,0x6ff5e0);grid.position.y=-.8;grid.material.vertexColors=false;grid.material.needsUpdate=true;grid.material.transparent=true;grid.material.opacity=.12;sc.add(grid);
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.5,2.3,6,32,1,true),new THREE.MeshBasicMaterial({color:0x6ff5e0,transparent:true,opacity:.05,side:2,blending:THREE.AdditiveBlending,depthWrite:false}));beam.position.y=2.2;sc.add(beam);
 const N=low?220:900,pg=new THREE.BufferGeometry(),pa=new Float32Array(N*3);for(let i=0;i<N*3;i++)pa[i]=(Math.random()-.5)*(i%3==1?8:16);
 pg.setAttribute('position',new THREE.BufferAttribute(pa,3));const pm=new THREE.PointsMaterial({color:0x6ff5e0,size:.035,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false});sc.add(new THREE.Points(pg,pm));
 window.recolor=()=>{const T=THEMES[themeI],c=T.main;edge.color.setHex(c);hm.color.setHex(c);hv1.material.color.setHex(T.vis);hv2.material.color.setHex(T.warm);hv3.material.color.setHex(T.warm);beam.material.color.setHex(c);pm.color.setHex(c);vis.emissive.setHex(T.vis);core.emissive.setHex(T.warm);chinM.emissive.setHex(T.warm);l1.color.setHex(c);l2.color.setHex(T.warm);l3.color.setHex(T.vis);tags.forEach(m=>m.material.color.setHex(c));grid.material.color.setHex(c)};
 /* ---- REFINED DETAIL PASS (added only; no existing line was changed). setFine(false) in the console hides it again. ---- */
 const F=[],hi=(navigator.hardwareConcurrency||4)>4,G=THREE.BoxGeometry,Cy=THREE.CylinderGeometry,Co=THREE.ConeGeometry,PI=Math.PI,gM=[],gW=[];
 const wm=new THREE.MeshBasicMaterial({color:0xff8a3d,wireframe:true,transparent:true,opacity:.7});
 const px=(...a)=>{const o=part(...a);F.push(o);return o};
 const hx=(k,...a)=>{const o=halo(k=='m'?0x6ff5e0:0xff8a3d,...a);(k=='m'?gM:gW).push(o);F.push(o);return o};
 const mm=(g,m,x,y,z,rz=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.z=rz;mech.add(o);F.push(o);return o};
 /* head: brow plate, forehead sensor, mouth grille, cheek guards, ear pods, short antennae */
 px(new G(1.5,.16,.75),mid,0,2,.38,.18,0,0);px(new THREE.OctahedronGeometry(.1),vis,0,2.13,.5);
 if(hi)[0,1,2].forEach(i=>px(new G(.5-i*.06,.04,.06),dark,0,1.26+i*.07,.57));
 [-1,1].forEach(s=>{px(new G(.2,.5,.5),dark,s*.55,1.28,.45,0,s*.45,0);px(new Cy(.2,.2,.3,6),dark,s*.82,1.55,0,0,0,PI/2);hx('m',.7,s*.98,1.55,0);
  if(hi){px(new Cy(.015,.015,.7,4),dark,s*.5,2.5,-.05,0,0,-s*.15);hx('m',.4,s*.56,2.85,-.05)}});
 /* neck collars and cables */
 [[.7,.46],[.84,.42],[.98,.38]].forEach(r=>px(new Cy(r[1],r[1],.07,6),dark,0,r[0],0));
 [-1,1].forEach(s=>{const c=new THREE.CatmullRomCurve3([[.2,1,-.28],[.7,.95,-.05],[1,.7,.3],[1.2,.5,.46]].map(p=>new THREE.Vector3(s*p[0],p[1],p[2])));const t=new THREE.Mesh(new THREE.TubeGeometry(c,14,.03,4),vis);mech.add(t);F.push(t)});
 /* torso: reactor housing and spinning cage, belt, backpack */
 const cr2=new THREE.Mesh(new THREE.OctahedronGeometry(.32),wm);cr2.position.set(0,.4,1);mech.add(cr2);F.push(cr2);
 px(new THREE.TorusGeometry(.33,.05,4,6),dark,0,.4,1.02);
 px(new Cy(1.02,1.02,.18,6),dark,0,-.34,0,0,PI/6,0);px(new G(.5,.2,.22),mid,0,-.34,.88);
 px(new G(1.5,1.3,.6),dark,0,.35,-1.05);
 const th=[];
 [-1,1].forEach(s=>{px(new G(.35,.5,.5),mid,s*.78,.38,.82,0,s*.5,0);
  /* back: thrusters with glow, rear fins; hip light */
  px(new Cy(.2,.28,1.1,6),mid,s*.9,1.2,-1,-.1,0,-s*.12);th.push(hx('w',1.1,s*.95,1.85,-1));
  px(new G(.1,1.3,.8),dark,s*1.5,1.15,-.8,0,0,-s*.35);hx('w',.6,s*.85,-.35,.5);
  /* shoulders: spikes along the back edge, glow strip */
  [0,1,2].forEach(k=>px(new Co(.09,.5,4),mid,s*(1.35+k*.3),1.08-k*.05,-.3,0,0,-s*.2));
  mm(new G(.8,.04,.04),hm,s*1.55,.62,.48,-s*.25);
  /* arms: elbow, forearm armor, pistons, claws */
  px(new Cy(.3,.3,.32,6),dark,s*1.7,-.05,0,0,0,PI/2);px(new G(.46,.72,.46),mid,s*1.7,-.68,.06);
  mm(new Cy(.03,.03,.8,4),hm,s*1.45,-.35,.2);mm(new Cy(.03,.03,.8,4),hm,s*1.95,-.35,.2);
  if(hi)[-1,0,1].forEach(k=>px(new Co(.07,.38,4),dark,s*1.7+k*.15,-1.22,.08,PI,0,0))});
 /* base: inner plate, light band, corner pylons, extra ring */
 px(new Cy(1.85,2.05,.12,6),mid,0,-.55,0);mm(new Cy(2.42,2.42,.05,6,1,true),hm,0,-.72,0);
 if(hi)for(let k=0;k<6;k++){const a=k*PI/3,x=Math.sin(a)*2.3,z=Math.cos(a)*2.3;px(new Cy(.07,.1,.8,4),dark,x,-.25,z);hx('m',.5,x,.2,z)}
 const r3=ring(2.05,.02,24,-.55,0);r3.rotation.x=PI/2;F.push(r3);
 /* own animation loop (follows the active theme without touching recolor/tick) */
 let fxK=-1;const fxL=()=>{requestAnimationFrame(fxL);if(document.hidden)return;const t=performance.now()/1000*sp;
  if(fxK!==themeI){fxK=themeI;const T=THEMES[themeI];gM.forEach(o=>o.material.color.setHex(T.main));gW.forEach(o=>o.material.color.setHex(T.warm));wm.color.setHex(T.warm)}
  cr2.rotation.y=-t*1.5;cr2.rotation.x=t*.7;r3.rotation.z=t*.25;th.forEach((s,i)=>s.material.opacity=.55+Math.sin(t*5+i*2)*.2)};fxL();
 window.setFine=v=>F.forEach(o=>o.visible=v);
 window.setPose=s=>{pos.set(...s.cam);look.set(...s.look);kick=1};
 const ms=new THREE.Vector2(),rc=new THREE.Raycaster();let hv=null,pulse=0,kick=0,fit=1;
 ['pointermove','pointerdown'].forEach(n=>st.addEventListener(n,e=>{const b=st.getBoundingClientRect();ms.set((e.clientX-b.left)/b.width*2-1,-((e.clientY-b.top)/b.height)*2+1)}));
 st.addEventListener('click',e=>{if(e.target!==cv)return;if(hv){pulse=1;if(hv.userData.go)go(hv.userData.go);else if(hv.userData.theme)nextTheme();else coreSay()}});
 function size(){const w=st.clientWidth,h=st.clientHeight;R.setPixelRatio(pr());R.setSize(w,h,false);cam.aspect=w/h;fit=cam.aspect<1?Math.max(1,1.2/cam.aspect):1;sc.fog.density=.06/fit;cam.fov=cam.aspect<1?50:42;cam.updateProjectionMatrix()}
 new ResizeObserver(size).observe(st);size();
 let on=true,raf=0;document.addEventListener('visibilitychange',()=>{on=!document.hidden;if(on){lt=performance.now();if(!raf)tick()}else{cancelAnimationFrame(raf);raf=0}});
 const clock=new THREE.Clock(),tpv=new THREE.Vector3(),cpv=new THREE.Vector3(),lkv=new THREE.Vector3();let lt=performance.now(),slow=0,xr=0;
 function tick(){if(!on){raf=0;return}raf=requestAnimationFrame(tick);const nw=performance.now(),dd=nw-lt;lt=nw;slow=dd>34?slow+1:Math.max(0,slow-1);if(slow>90){slow=0;QUAL.drop()}const t=clock.getElapsedTime()*sp,dt=Math.min(clock.getDelta(),.05);
  mech.position.y=Math.sin(t*1.1)*.07;mech.rotation.y+=((ms.x*.35)-mech.rotation.y)*.05;head.rotation.x=ms.y*-.08;
  const xs=(typeof XM!=='undefined'&&XM.on)?2:1;xr+=xs>1?.012:0;r1.rotation.z=t*.15+xr;r2.rotation.z=-t*.1-xr;scan.position.y=1+Math.sin(t*.8)*1.5;hm.opacity=.45;
  cr.rotation.y=t*2;core.emissiveIntensity=.8+Math.sin(t*3)*.4+pulse*.7;vis.emissiveIntensity=.8+pulse*.7+(hv===head?.3:0)+(xs>1?.35+Math.sin(t*5)*.25:0);pulse*=.94;hl.rotation.z=t*.3;chinM.emissiveIntensity=.5+Math.sin(t*3)*.25+(hv&&hv.userData.theme?.8:0);hv3.material.opacity=.4+Math.sin(t*3)*.2+(hv&&hv.userData.theme?.4:0);hv1.material.opacity=.55+Math.sin(t*2)*.1+pulse*.12;hv2.material.opacity=.5+Math.sin(t*3)*.25;orb.rotation.y=t*.2;
  tags.forEach((m,i)=>{m.position.y=m.userData.p[1]+Math.sin(t+i*2)*.12;m.lookAt(cam.position);m.material.opacity=hv===m?.35:.1});
  const a=pg.attributes.position;for(let i=1;i<N*3;i+=3){a.array[i]+=.004*sp*(1+kick*10);if(a.array[i]>4)a.array[i]=-4}a.needsUpdate=true;
  rc.setFromCamera(ms,cam);const h=rc.intersectObjects(hit,false)[0];hv=h?h.object:null;cv.style.cursor=hv?'pointer':'default';
  const por=cam.aspect<1&&cur>0?-1.7*fit:0,tp=tpv.copy(pos).sub(look).multiplyScalar(fit).add(look);cam.position.lerp(cpv.set(tp.x+ms.x*.5,tp.y+ms.y*.3+por,tp.z),.045);lk.lerp(lkv.set(look.x,look.y+por,look.z),.05);
  if(kick>.01){kick*=.93;cam.fov=(cam.aspect<1?50:42)+kick*7;cam.updateProjectionMatrix();cam.up.set(Math.sin(kick*.12),1,0);scan.scale.setScalar(1+kick*.3);l1.intensity=1.6+kick*2}else cam.up.set(0,1,0);
  cam.lookAt(lk);R.render(sc,cam)}
 tick()}

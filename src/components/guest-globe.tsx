import {useEffect,useRef} from 'react';
import * as THREE from 'three';
import {type GlobeLocation} from '../globe-data';

type View=Record<string,{guests:number;episodes:number;active:boolean}>;
type Props={locations:GlobeLocation[];selectedId:string;/** Turn the globe to a point (used when a whole country is selected). */focusPoint?:{key:string;lat:number;lon:number};view:View;onSelect:(id:string)=>void;onFail:()=>void};

const GOLD=0xd9b56b,IVORY=0xeee9df;
const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v));
const easeOut=(t:number)=>1-Math.pow(1-t,3);
const easeBack=(t:number)=>{const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
const toVec=(lat:number,lon:number,r=1)=>{const p=lat*Math.PI/180,l=lon*Math.PI/180;return new THREE.Vector3(r*Math.cos(p)*Math.sin(l),r*Math.sin(p),r*Math.cos(p)*Math.cos(l))};
const wrap=(a:number)=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};

/** Interactive dotted globe. Drag to rotate, click a marker to focus on it. Labels show country names only. */
export default function GuestGlobe({locations,selectedId,focusPoint,view,onSelect,onFail}:Props){
 const host=useRef<HTMLDivElement>(null);
 const tip=useRef<HTMLDivElement>(null);
 const api=useRef<{focus:(id:string)=>void;focusAt:(lat:number,lon:number)=>void}|null>(null);
 const latest=useRef({onSelect,onFail,locations,view});
 latest.current={onSelect,onFail,locations,view};

 useEffect(()=>{api.current?.focus(selectedId)},[selectedId]);
 useEffect(()=>{if(focusPoint)api.current?.focusAt(focusPoint.lat,focusPoint.lon)},[focusPoint?.key]); // eslint-disable-line react-hooks/exhaustive-deps

 useEffect(()=>{
  const el=host.current;if(!el)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});if(!renderer.getContext())throw new Error('no context')}
  catch{latest.current.onFail();return}
  const dpr=Math.min(window.devicePixelRatio||1,2);
  renderer.setPixelRatio(dpr);renderer.setClearColor(0x000000,0);
  const canvas=renderer.domElement;canvas.className='globe-canvas';canvas.setAttribute('aria-hidden','true');
  el.prepend(canvas);

  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(35,1,0.1,50);
  const globe=new THREE.Group();scene.add(globe);
  // Starts facing the home location.
  const start=latest.current.locations.find(l=>l.role==='home')||latest.current.locations[0];
  globe.rotation.set(clamp(start.lat*Math.PI/180*0.7,-0.55,0.75),-start.lon*Math.PI/180,0);

  const disposables:{dispose:()=>void}[]=[];
  const track=<T extends {dispose:()=>void}>(o:T)=>{disposables.push(o);return o};

  // Dark body with a soft rim light, plus a faint atmosphere.
  const body=track(new THREE.ShaderMaterial({
   vertexShader:'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:'varying vec3 vN;void main(){float f=pow(1.0-max(vN.z,0.0),2.4);float l=max(dot(vN,normalize(vec3(-0.5,0.6,0.7))),0.0);vec3 base=vec3(0.075,0.07,0.06)*(0.55+0.9*l);vec3 col=base+vec3(0.85,0.71,0.42)*f*0.28;gl_FragColor=vec4(col,1.0);}'}));
  globe.add(new THREE.Mesh(track(new THREE.SphereGeometry(1,64,48)),body));
  const halo=track(new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
   vertexShader:'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:'varying vec3 vN;void main(){float i=pow(max(0.66-dot(vN,vec3(0.0,0.0,1.0)),0.0),3.5);gl_FragColor=vec4(vec3(0.85,0.71,0.42)*i*0.45,i*0.45);}'}));
  scene.add(new THREE.Mesh(track(new THREE.SphereGeometry(1.14,48,32)),halo));

  // Latitude and longitude lines.
  const grat:number[]=[];
  const seg=(a:THREE.Vector3,b:THREE.Vector3)=>grat.push(a.x,a.y,a.z,b.x,b.y,b.z);
  for(let lat=-60;lat<=60;lat+=30)for(let lon=-180;lon<180;lon+=3)seg(toVec(lat,lon,1.001),toVec(lat,lon+3,1.001));
  for(let lon=-180;lon<180;lon+=30)for(let lat=-84;lat<84;lat+=3)seg(toVec(lat,lon,1.001),toVec(lat+3,lon,1.001));
  const gg=track(new THREE.BufferGeometry());gg.setAttribute('position',new THREE.Float32BufferAttribute(grat,3));
  globe.add(new THREE.LineSegments(gg,track(new THREE.LineBasicMaterial({color:0x665333,transparent:true,opacity:0.32}))));

  // Markers, arcs and particles.
  const home=latest.current.locations.find(l=>l.role==='home')||latest.current.locations[0];
  type Marker={act:number;loc:GlobeLocation;group:THREE.Group;core:THREE.Mesh;glow:THREE.Mesh;ring:THREE.Mesh;hit:THREE.Mesh;pos:THREE.Vector3;appear:number;hover:number;idx:number};
  type Arc={mat:THREE.MeshBasicMaterial;curve:THREE.QuadraticBezierCurve3;geo:THREE.TubeGeometry;spark:THREE.Group;start:number;progress:number;marker:Marker|null};
  const markers:Marker[]=[];const arcs:Arc[]=[];
  const goldMat=track(new THREE.MeshBasicMaterial({color:GOLD}));
  const ivoryMat=track(new THREE.MeshBasicMaterial({color:0xf3e2b0}));
  const sphereGeo=track(new THREE.SphereGeometry(1,16,12));
  const ringGeo=track(new THREE.RingGeometry(0.9,1,40));
  const hitGeo=track(new THREE.SphereGeometry(1,8,6));
  const hitMat=track(new THREE.MeshBasicMaterial({visible:false}));
  const up=new THREE.Vector3(0,0,1);

  latest.current.locations.forEach((loc,idx)=>{
   const isHome=loc.role==='home';
   const pos=toVec(loc.lat,loc.lon,1.004);
   const group=new THREE.Group();group.position.copy(pos);group.scale.setScalar(0.0001);
   // Guest markers grow a little with the number of guests, but always stay clearly smaller than the home marker.
   const bump=isHome?1:Math.min(1.3,1+0.1*Math.sqrt(Math.max(0,loc.episodes.length-1)));
   const core=new THREE.Mesh(sphereGeo,isHome?ivoryMat:goldMat);core.scale.setScalar((isHome?0.032:0.014)*bump);
   const glowMat=track(new THREE.MeshBasicMaterial({color:GOLD,transparent:true,opacity:0.26,depthWrite:false,blending:THREE.AdditiveBlending}));
   const glow=new THREE.Mesh(sphereGeo,glowMat);glow.scale.setScalar((isHome?0.075:0.032)*bump);
   const ringMat=track(new THREE.MeshBasicMaterial({color:GOLD,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));
   const ring=new THREE.Mesh(ringGeo,ringMat);ring.scale.setScalar(0.03);ring.quaternion.setFromUnitVectors(up,pos.clone().normalize());
   const hit=new THREE.Mesh(hitGeo,hitMat);hit.scale.setScalar(0.06*Math.max(1,bump));hit.userData.id=loc.id;
   group.add(core,glow,hit);globe.add(group);
   // The ring lives on the globe (not scaled by the group) so its size is independent.
   ring.position.copy(pos);globe.add(ring);
   if(isHome){
    // A second, steady ring that only the home location has.
    const halo2=new THREE.Mesh(ringGeo,track(new THREE.MeshBasicMaterial({color:0xf3e2b0,transparent:true,opacity:0.9,side:THREE.DoubleSide,depthWrite:false})));
    halo2.scale.setScalar(0.058);halo2.quaternion.copy(ring.quaternion);halo2.position.copy(toVec(loc.lat,loc.lon,1.006));globe.add(halo2);
   }
   markers.push({act:1,loc,group,core,glow,ring,hit,pos,appear:0,hover:0,idx});
  });
  const homeMarker=markers.find(m=>m.loc===home)!;
  let order=0;const destinations=markers.filter(m=>m.loc.role!=='home').length;const gap=Math.min(0.85,7/Math.max(1,destinations));
  markers.forEach(m=>{
   if(m.loc.role==='home')return;
   const a=homeMarker.pos,b=m.pos,angle=a.angleTo(b);
   const peak=0.04+0.13*(angle/Math.PI);
   const rc=2*(1+peak)-a.length()*Math.cos(angle/2);
   const ctrl=a.clone().add(b).normalize().multiplyScalar(rc);
   const curve=new THREE.QuadraticBezierCurve3(a.clone(),ctrl,b.clone());
   const geo=track(new THREE.TubeGeometry(curve,64,0.0032,6,false));geo.setDrawRange(0,0);
   const tubeMat=track(new THREE.MeshBasicMaterial({color:GOLD,transparent:true,opacity:0.92}));
   const tube=new THREE.Mesh(geo,tubeMat);
   const spark=new THREE.Group();
   const sc=new THREE.Mesh(sphereGeo,ivoryMat);sc.scale.setScalar(0.007);
   const sg=new THREE.Mesh(sphereGeo,track(new THREE.MeshBasicMaterial({color:GOLD,transparent:true,opacity:0.3,depthWrite:false,blending:THREE.AdditiveBlending})));sg.scale.setScalar(0.02);
   spark.add(sc,sg);spark.visible=false;
   globe.add(tube,spark);
   arcs.push({mat:tubeMat,curve,geo,spark,start:1.0+gap*order,progress:0,marker:m});order++;
  });

  // Land dots, sampled from a small land/sea mask.
  let points:THREE.Points|null=null;
  const pointMat=track(new THREE.ShaderMaterial({transparent:true,depthWrite:false,
   uniforms:{uSize:{value:2},uGold:{value:new THREE.Color(GOLD)},uIvory:{value:new THREE.Color(IVORY)}},
   vertexShader:'uniform float uSize;attribute float aTone;varying float vTone;varying float vF;void main(){vec3 n=normalize(normalMatrix*position);vF=n.z;vTone=aTone;gl_PointSize=uSize*(0.7+0.55*max(n.z,0.0));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:'uniform vec3 uGold;uniform vec3 uIvory;varying float vTone;varying float vF;void main(){float d=length(gl_PointCoord-0.5);if(d>0.5)discard;float a=smoothstep(0.5,0.22,d);float e=smoothstep(-0.05,0.55,vF);gl_FragColor=vec4(mix(uGold,uIvory,vTone),a*(0.22+0.78*e));}'}));
  const mask=new Image();
  mask.onload=()=>{
   if(!el.isConnected)return;
   const c=document.createElement('canvas');c.width=mask.width;c.height=mask.height;
   const cx=c.getContext('2d');if(!cx){latest.current.onFail();return}
   cx.drawImage(mask,0,0);const data=cx.getImageData(0,0,c.width,c.height).data;
   const pos:number[]=[],tone:number[]=[];const step=1.25;
   for(let lat=-58;lat<=84;lat+=step){
    const n=Math.max(1,Math.round(360*Math.cos(lat*Math.PI/180)/step));
    for(let k=0;k<n;k++){
     const lon=-180+360*k/n;
     const px=Math.min(c.width-1,Math.floor((lon+180)/360*c.width)),py=Math.min(c.height-1,Math.floor((90-lat)/180*c.height));
     if(data[(py*c.width+px)*4]>127){const v=toVec(lat,lon,1.002);pos.push(v.x,v.y,v.z);tone.push(Math.random()<0.22?1:0)}
    }
   }
   const g=track(new THREE.BufferGeometry());
   g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aTone',new THREE.Float32BufferAttribute(tone,1));
   points=new THREE.Points(g,pointMat);globe.add(points);
  };
  mask.onerror=()=>latest.current.onFail();
  mask.src='/assets/land-mask.png';

  // Sizing.
  const resize=()=>{
   const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);
   renderer.setSize(w,h,false);camera.aspect=w/h;
   const fit=Math.min(1,camera.aspect);
   camera.position.set(0,0,1.3/Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/fit);
   camera.updateProjectionMatrix();
   pointMat.uniforms.uSize.value=Math.max(1.6,2.1*(Math.min(w,h*1.1)/620)*dpr);
  };
  resize();const ro=new ResizeObserver(resize);ro.observe(el);

  // Interaction.
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
  let dragging=false,moved=0,lastX=0,lastY=0,lastInteract=-1e9,hoverId='',tipId='',target:{ry:number;rx:number}|null=null;
  const pick=(e:PointerEvent)=>{
   const r=canvas.getBoundingClientRect();ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
   ray.setFromCamera(ndc,camera);
   const hits=ray.intersectObjects(markers.map(m=>m.hit),false);
   const wp=new THREE.Vector3();
   for(const h of hits){const m=markers.find(x=>x.hit===h.object)!;m.group.getWorldPosition(wp);if(wp.clone().normalize().z>0.12&&m.appear>0.5)return m.loc.id}
   return '';
  };
  const focusAt=(lat:number,lon:number)=>{
   const ry=-lon*Math.PI/180;
   target={ry:globe.rotation.y+wrap(ry-globe.rotation.y),rx:clamp(lat*Math.PI/180*0.7,-0.55,0.75)};
   lastInteract=performance.now()+2500;
  };
  const focus=(id:string)=>{const loc=latest.current.locations.find(l=>l.id===id);if(loc)focusAt(loc.lat,loc.lon)};
  api.current={focus,focusAt};
  const down=(e:PointerEvent)=>{dragging=true;moved=0;lastX=e.clientX;lastY=e.clientY;target=null;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'};
  const move=(e:PointerEvent)=>{
   if(dragging){
    const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
    globe.rotation.y+=dx*0.0065;globe.rotation.x=clamp(globe.rotation.x+dy*0.0045,-0.8,0.8);lastInteract=performance.now();
   }else{hoverId=pick(e);canvas.style.cursor=hoverId?'pointer':'grab'}
  };
  const up2=(e:PointerEvent)=>{
   if(!dragging)return;dragging=false;lastInteract=performance.now();canvas.style.cursor='grab';
   try{canvas.releasePointerCapture(e.pointerId)}catch{/* already released */}
   if(moved<6){const id=pick(e);if(id)latest.current.onSelect(id)}
  };
  const leave=()=>{if(!dragging)hoverId=''};
  canvas.style.cursor='grab';canvas.style.touchAction='pan-y';
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up2);canvas.addEventListener('pointercancel',up2);canvas.addEventListener('pointerleave',leave);

  // Animation loop (only while visible).
  let visible=false,raf=0,last=performance.now(),started=0;
  const wp=new THREE.Vector3(),pr=new THREE.Vector3();
  const frame=(now:number)=>{
   raf=requestAnimationFrame(frame);
   const dt=Math.min(0.05,(now-last)/1000);last=now;
   // Hold on the home location for a few seconds before the automatic spin begins.
   if(!started){started=now-(reduced?60000:0);if(!target)lastInteract=now+5500}
   const t=(now-started)/1000;
   // Rotation: slow automatic spin, paused while dragging or just after.
   if(target&&!dragging){
    const k=1-Math.exp(-dt*4.5);
    globe.rotation.y+=wrap(target.ry-globe.rotation.y)*k;globe.rotation.x+=(target.rx-globe.rotation.x)*k;
    if(Math.abs(wrap(target.ry-globe.rotation.y))<0.002&&Math.abs(target.rx-globe.rotation.x)<0.002)target=null;
   }else if(!dragging&&!reduced&&now-lastInteract>2500){globe.rotation.y+=dt*0.13}
   // Entrance timeline.
   homeMarker.appear=clamp((t-0.2)/0.7);
   arcs.forEach(a=>{
    a.mat.opacity=0.92*(0.2+0.8*(a.marker?a.marker.act:1));
    a.progress=easeOut(clamp((t-a.start)/1.6));
    a.geo.setDrawRange(0,Math.floor(a.progress*64)*36);
    if(a.marker)a.marker.appear=clamp((t-a.start-1.3)/0.5);
    const live=a.progress>=1&&!reduced;a.spark.visible=live;
    if(live){const u=((t*0.28+arcs.indexOf(a)*0.23)%1);a.spark.position.copy(a.curve.getPoint(u))}
   });
   markers.forEach(m=>{
    const vw=latest.current.view[m.loc.id];const want=!vw||vw.active||m.loc.role==='home'?1:0;m.act+=(want-m.act)*Math.min(1,dt*8);
    const h=m.loc.id===hoverId||m.loc.id===(tip.current?.dataset.sel||'');
    m.hover+=((h?1:0)-m.hover)*Math.min(1,dt*10);
    const s=m.appear<1?easeBack(m.appear):1;m.group.scale.setScalar(Math.max(0.0001,s*(1+0.5*m.hover)*(0.7+0.3*m.act)));
    const phase=((t*0.45+m.idx*0.31)%1);
    const rm=m.ring.material as THREE.MeshBasicMaterial;
    const isHome=m.loc.role==='home';
    if(m.appear>=1&&!reduced){m.ring.scale.setScalar(isHome?0.06+0.1*phase:0.025+0.05*phase);rm.opacity=(isHome?0.85:0.5)*(1-phase)}else rm.opacity=0;
    const glowMaterial=m.glow.material as THREE.MeshBasicMaterial;
    glowMaterial.opacity=(0.26+0.35*m.hover)*(0.25+0.75*m.act);
    if(m.loc.role==='home'){
     // A gentle gold pulse so the home location stands out (steady when motion is reduced).
     const beat=reduced?0.5:0.5+0.5*Math.sin(t*2.2);
     m.glow.scale.setScalar(0.072+0.028*beat);glowMaterial.opacity=0.34+0.28*beat;
    }
   });
   // Tooltip follows the hovered or selected marker while it faces the camera.
   const tipEl=tip.current;
   if(tipEl){
    const sel=tipEl.dataset.sel||'';const id=hoverId||sel;
    const m=id?markers.find(x=>x.loc.id===id):undefined;
    if(m&&m.appear>0.6){
     m.group.getWorldPosition(wp);
     if(wp.clone().normalize().z>0.08){
      pr.copy(wp).project(camera);
      const w=el.clientWidth,h=el.clientHeight;
      tipEl.style.transform=`translate(${(pr.x*0.5+0.5)*w}px,${(-pr.y*0.5+0.5)*h}px) translate(-50%,-135%)`;
      const label=m.loc.role==='home'?`${m.loc.nation} · Home`:m.loc.nation;if(tipId!==label){tipId=label;tipEl.textContent=label}
      tipEl.style.opacity='1';
     }else tipEl.style.opacity='0';
    }else tipEl.style.opacity='0';
   }
   renderer.render(scene,camera);
  };
  const setRunning=(on:boolean)=>{if(on&&!raf){last=performance.now();raf=requestAnimationFrame(frame)}else if(!on&&raf){cancelAnimationFrame(raf);raf=0}};
  const io=new IntersectionObserver(es=>{visible=es.some(e=>e.isIntersecting);setRunning(visible&&!document.hidden)},{threshold:0.05});
  io.observe(el);
  const vis=()=>setRunning(visible&&!document.hidden);
  document.addEventListener('visibilitychange',vis);

  return()=>{
   setRunning(false);io.disconnect();ro.disconnect();document.removeEventListener('visibilitychange',vis);
   canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up2);canvas.removeEventListener('pointercancel',up2);canvas.removeEventListener('pointerleave',leave);
   disposables.forEach(d=>d.dispose());renderer.dispose();canvas.remove();api.current=null;
  };
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);

 return <div className="globe-host" ref={host}><div className="globe-tip" ref={tip} data-sel={selectedId} aria-hidden="true"/></div>;
}

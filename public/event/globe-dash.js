// The dotted globe in the hero of /event: dots for land, and a ring with the AB Talks logo and "AI Leaders Roundtable Discussion"
// that turns the other way. Plain 2D canvas.
// Land comes from /assets/land-mask.png (Natural Earth, public domain). It turns clockwise seen from above.

const SECONDS_PER_TURN=30,TILT=18*Math.PI/180,LEAN=-8*Math.PI/180,RADIUS=.41;
/* the ring: distance from the centre and height, both in globe radii, and seconds for one turn */
const RING=1.16,BAND=.18,RING_SECONDS=18,WORDS='AI LEADERS ROUNDTABLE DISCUSSION';
const RAD=Math.PI/180;

/* where guests can come from: latitude, longitude. Keep the names the same as COUNTRIES in src/event-content-rules.js */
export const PLACES={India:[22,79],USA:[39,-98],Dubai:[25.2,55.3],UK:[53,-2],Canada:[56,-106],Germany:[51,10],Singapore:[1.35,103.8],Australia:[-25,134],Israel:[31.5,34.9]};

const vector=(lat,lon)=>[Math.cos(lat*RAD)*Math.sin(lon*RAD),Math.sin(lat*RAD),Math.cos(lat*RAD)*Math.cos(lon*RAD)];

/** Land points on a near-even grid, read once from the mask picture. */
async function landDots(step=2){
  const image=new Image();image.src='/assets/land-mask.png';await image.decode();
  const c=document.createElement('canvas');c.width=720;c.height=360;
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(image,0,0,c.width,c.height);
  const pixels=x.getImageData(0,0,c.width,c.height).data,dots=[];
  for(let lat=-56;lat<=80;lat+=step){
    const across=step/Math.max(.2,Math.cos(lat*RAD));
    for(let lon=-180;lon<180;lon+=across){
      const px=Math.floor((lon+180)*2)%720,py=Math.min(359,Math.floor((90-lat)*2));
      if(pixels[(py*720+px)*4]>127)dots.push(vector(lat,lon));
    }
  }
  return dots;
}

/** The logo without its empty margins. The file is white on transparent. */
async function loadLogo(){
  const image=new Image();image.src='/assets/abtalksonai-logo.png';await image.decode();
  const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(image,0,0);
  const alpha=x.getImageData(0,0,c.width,c.height).data;
  let left=c.width,top=c.height,right=0,bottom=0;
  for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++)if(alpha[(j*c.width+i)*4+3]>40){
    left=Math.min(left,i);right=Math.max(right,i);top=Math.min(top,j);bottom=Math.max(bottom,j);
  }
  return {image,x:left,y:top,w:right-left+1,h:bottom-top+1};
}

/** One full turn of the ring laid flat: logo, space, words, space, twice over. */
function ringStrip(logo,R){
  const height=Math.ceil(BAND*R),length=Math.round(2*Math.PI*RING*R);
  const strip=document.createElement('canvas');strip.width=length;strip.height=height;
  const x=strip.getContext('2d');
  x.font=`800 ${height*.66}px Inter, Arial, sans-serif`;x.textBaseline='middle';x.lineJoin='round';
  const logoH=height*.78,logoW=logo.w*logoH/logo.h,wordsW=x.measureText(WORDS).width,half=length/2;
  /* squeeze if needed, so the two pairs always have clear space between their parts */
  const fit=Math.min(1,half*.86/(logoW+wordsW)),space=(half-(logoW+wordsW)*fit)/2;
  const outline=Math.max(2,height*.09);
  for(const start of [0,half]){
    x.save();x.translate(start+space/2,height/2);x.scale(fit,1);
    x.shadowColor='#16130E';x.shadowBlur=outline*1.6;
    for(let i=0;i<4;i++)x.drawImage(logo.image,logo.x,logo.y,logo.w,logo.h,0,-logoH/2,logoW,logoH);
    x.translate(logoW+space/fit,0);
    x.shadowBlur=0;x.strokeStyle='#16130E';x.lineWidth=outline*1.5;x.strokeText(WORDS,0,0);
    x.fillStyle='#FFC94D';x.fillText(WORDS,0,0);
    x.restore();
  }
  return strip;
}

export async function mountGlobe(box,{playing=true,places=[],onPick=()=>{}}={}){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)throw new Error('Canvas is not available');
  const [dots,logo]=await Promise.all([landDots(),loadLogo(),document.fonts?.load('800 40px Inter').catch(()=>{})]);
  let strip;

  let size=0,spin=-1.4,clock=0,last=0,frame=0,onScreen=true,chosen=null,spots=[];

  /* earth to screen: spin about the axis, tilt towards the viewer, then lean */
  let cs,sn;
  const ct=Math.cos(TILT),st=Math.sin(TILT),cl=Math.cos(LEAN),sl=Math.sin(LEAN);
  const turn=([x,y,z])=>{
    const a=x*cs+z*sn,b=z*cs-x*sn,up=y*ct-b*st,depth=y*st+b*ct;
    return [a*cl-up*sl,a*sl+up*cl,depth];
  };

  /* the near half of the ring, drawn over the globe as thin upright slices round a cylinder; the far half is hidden */
  function ring(mid,R){
    const length=strip.width,slice=2,turned=clock/RING_SECONDS*length;
    ctx.save();ctx.translate(mid,mid);ctx.rotate(LEAN);
    for(let from=0;from<length;from+=slice){
      /* the angle grows with time, so the near side moves left to right: against the globe */
      const a=((from+turned)%length)/length*2*Math.PI,b=a+slice/length*2*Math.PI,depth=Math.cos((a+b)/2);
      if(depth<0)continue;
      const x1=Math.sin(a)*RING*R,x2=Math.sin(b)*RING*R,h=strip.height*(1+.12*depth),y=depth*R*.16;
      ctx.drawImage(strip,from,0,Math.min(slice,length-from),strip.height,x1,y-h/2,x2-x1+.8,h);
    }
    ctx.restore();
  }

  /* a dot and name for each country a guest comes from; the chosen one is larger and pulses */
  function markers(mid,R,px){
    spots=[];
    for(const name of places){
      const v=turn(vector(...PLACES[name]));if(v[2]<.15)continue;
      const x=mid+v[0]*R,y=mid-v[1]*R,on=name===chosen;
      spots.push({name,x,y});
      if(on){
        const wave=playing?(clock*.8)%1:.4;
        ctx.strokeStyle=`rgba(255,201,77,${1-wave})`;ctx.lineWidth=2.5*px;
        ctx.beginPath();ctx.arc(x,y,(9+22*wave)*px,0,7);ctx.stroke();
      }
      ctx.fillStyle=on?'#FFC94D':'#FFF7E3';ctx.strokeStyle='#16130E';ctx.lineWidth=2*px;
      ctx.beginPath();ctx.arc(x,y,(on?8:5.5)*px,0,7);ctx.fill();ctx.stroke();
      ctx.font=`${on?800:600} ${(on?19:13)*px}px Inter, Arial, sans-serif`;ctx.textAlign='center';ctx.textBaseline='bottom';ctx.lineJoin='round';
      ctx.lineWidth=4*px;ctx.strokeText(name,x,y-12*px);ctx.fillText(name,x,y-12*px);
    }
  }

  function draw(){
    if(!size)return;
    cs=Math.cos(spin);sn=Math.sin(spin);
    const w=canvas.width,mid=w/2,R=w*RADIUS,px=w/600;
    const at=v=>[mid+v[0]*R,mid-v[1]*R];
    ctx.clearRect(0,0,w,w);

    const body=ctx.createRadialGradient(mid-R*.35,mid-R*.4,R*.1,mid,mid,R);
    body.addColorStop(0,'#2A2620');body.addColorStop(1,'#100F0D');
    ctx.fillStyle=body;ctx.beginPath();ctx.arc(mid,mid,R,0,7);ctx.fill();
    ctx.strokeStyle='rgba(232,212,169,.45)';ctx.lineWidth=1.2*px;ctx.stroke();

    for(const d of dots){
      const v=turn(d);if(v[2]<0)continue;
      ctx.fillStyle=`rgba(232,212,169,${.25+.65*v[2]})`;
      ctx.beginPath();ctx.arc(...at(v),(.8+.9*v[2])*px,0,7);ctx.fill();
    }

    ring(mid,R);
    markers(mid,R,px);
  }

  function tick(now){
    const dt=Math.min(.1,(now-last)/1000||0);last=now;
    if(chosen){/* ease round to the chosen country and stay there */
      const gap=-PLACES[chosen][1]*RAD-spin;
      spin+=Math.atan2(Math.sin(gap),Math.cos(gap))*Math.min(1,dt*4);
    }else spin-=dt*2*Math.PI/SECONDS_PER_TURN;/* minus: clockwise from above, the near side moves right to left */
    clock+=dt;draw();frame=requestAnimationFrame(tick);
  }
  /* runs only while on screen and in the front tab */
  function run(){
    const go=playing&&onScreen&&!document.hidden;
    if(go&&!frame){last=performance.now();frame=requestAnimationFrame(tick)}
    else if(!go&&frame){cancelAnimationFrame(frame);frame=0}
  }
  function resize(){
    size=box.clientWidth;if(!size)return;
    canvas.width=canvas.height=Math.round(size*Math.min(window.devicePixelRatio||1,2));
    strip=ringStrip(logo,canvas.width*RADIUS);
    draw();
  }

  if(!playing)clock=2;/* a still picture with the words in front */
  box.append(canvas);box.classList.add('live');resize();
  new ResizeObserver(resize).observe(box);
  new IntersectionObserver(([e])=>{onScreen=e.isIntersecting;run()}).observe(box);
  document.addEventListener('visibilitychange',run);
  run();

  /* a click or tap on a dot picks its country */
  const under=e=>{
    const box=canvas.getBoundingClientRect(),k=canvas.width/box.width,x=(e.clientX-box.left)*k,y=(e.clientY-box.top)*k;
    return spots.find(p=>Math.hypot(p.x-x,p.y-y)<22*k)?.name;
  };
  canvas.addEventListener('click',e=>{const name=under(e);if(name)onPick(name)});
  canvas.addEventListener('pointermove',e=>{canvas.style.cursor=under(e)?'pointer':''});
  return {select(name){
    chosen=PLACES[name]?name:null;
    if(!frame){if(chosen)spin=-PLACES[chosen][1]*RAD;draw()}
  }};
}

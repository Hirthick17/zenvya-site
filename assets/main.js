(() => {
'use strict';

const ASSET_BASE = window.ZENVIA_ASSETS || '';

/* ──────────────────────────────────────────
   NAV scroll state
────────────────────────────────────────── */
window.addEventListener('scroll', () => {
  document.getElementById('nav').classList.toggle('s', window.scrollY > 50);
}, {passive:true});

/* ──────────────────────────────────────────
   MOUSE TRACKING
────────────────────────────────────────── */
let hMx=0.5, hMy=0.5, hMxS=0.5, hMyS=0.5, hVel=0;
let lhx=0, lhy=0;
document.addEventListener('mousemove', e => {
  const dvx = e.clientX - lhx, dvy = e.clientY - lhy;
  hVel = Math.min(1, Math.hypot(dvx, dvy) / 22);
  hMx = e.clientX / window.innerWidth;
  hMy = e.clientY / window.innerHeight;
  lhx = e.clientX; lhy = e.clientY;
});

/* ──────────────────────────────────────────
   HERO LETTER REVEAL
────────────────────────────────────────── */
const titleEl = document.getElementById('htitle');
const lets = [];
'ZENVIA'.split('').forEach((ch, i) => {
  const s = document.createElement('span');
  s.className = 'h-let'; s.textContent = ch;
  s.style.animationDelay = (0.55 + i * 0.09) + 's';
  titleEl.appendChild(s); lets.push(s);
});

/* ──────────────────────────────────────────
   STAR FIELD — global, fixed
────────────────────────────────────────── */
const starCv = document.getElementById('star-canvas');
const sctx = starCv.getContext('2d');
let SW, SH;
function resS(){ const dpr=Math.min(2,window.devicePixelRatio||1); SW=starCv.width=innerWidth*dpr; SH=starCv.height=innerHeight*dpr; starCv.style.width=innerWidth+'px'; starCv.style.height=innerHeight+'px'; sctx.scale(dpr,dpr);}
resS(); window.addEventListener('resize', resS);

const STARS = Array.from({length:240}, () => ({
  x:Math.random(), y:Math.random(),
  r:Math.random()*1.3+.2,
  ph:Math.random()*Math.PI*2,
  sp:Math.random()*1.4+.3,
  depth:Math.random()*.7+.15
}));

function drawStars(t){
  sctx.clearRect(0,0,innerWidth,innerHeight);
  const px = (hMxS-0.5)*-30, py=(hMyS-0.5)*-18;
  STARS.forEach(s=>{
    const tw = 0.5+0.5*Math.sin(t*s.sp+s.ph);
    const x = s.x*innerWidth + px*s.depth;
    const y = s.y*innerHeight + py*s.depth;
    sctx.beginPath();
    sctx.arc(x,y,s.r*(0.7+tw*0.7),0,Math.PI*2);
    sctx.fillStyle=`rgba(255,255,255,${0.22+tw*0.6})`;
    sctx.fill();
  });
}

/* ──────────────────────────────────────────
   METEOR SHOWER — global behind text
────────────────────────────────────────── */
const meteorCv = document.getElementById('meteor-canvas');
const mctx = meteorCv.getContext('2d');
function resM(){ const dpr=Math.min(2,window.devicePixelRatio||1); meteorCv.width=innerWidth*dpr; meteorCv.height=innerHeight*dpr; meteorCv.style.width=innerWidth+'px'; meteorCv.style.height=innerHeight+'px'; mctx.scale(dpr,dpr);}
resM(); window.addEventListener('resize', resM);

const METEOR_COLORS = [[255,255,255],[120,255,200],[180,210,255]];
const meteors = [];
function spawnMeteor(){
  const c = METEOR_COLORS[Math.floor(Math.random()*METEOR_COLORS.length)];
  meteors.push({
    x:Math.random()*innerWidth*1.2, y:-20,
    vx:-(0.9+Math.random()*0.9), vy:2.0+Math.random()*1.6,
    len:70+Math.random()*90, c
  });
}
let meteorTimer=1.4;
function drawMeteors(dt){
  mctx.clearRect(0,0,innerWidth,innerHeight);
  meteorTimer-=dt;
  if(meteorTimer<=0){ spawnMeteor(); meteorTimer = 1.6+Math.random()*2.4; }
  for(let i=meteors.length-1;i>=0;i--){
    const m=meteors[i];
    m.x+=m.vx; m.y+=m.vy;
    if(m.y>innerHeight+60||m.x< -160){ meteors.splice(i,1); continue; }
    const ang = Math.atan2(m.vy,m.vx);
    const tx = m.x - Math.cos(ang)*m.len;
    const ty = m.y - Math.sin(ang)*m.len;
    const [r,g,b]=m.c;
    const gr = mctx.createLinearGradient(m.x,m.y,tx,ty);
    gr.addColorStop(0, `rgba(${r},${g},${b},.95)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    mctx.strokeStyle=gr; mctx.lineWidth=2; mctx.lineCap='round';
    mctx.beginPath(); mctx.moveTo(m.x,m.y); mctx.lineTo(tx,ty); mctx.stroke();
    mctx.save();
    mctx.globalCompositeOperation='screen';
    mctx.beginPath(); mctx.arc(m.x,m.y,2.4,0,Math.PI*2);
    mctx.fillStyle=`rgba(${r},${g},${b},.95)`; mctx.fill();
    mctx.restore();
  }
}

/* ──────────────────────────────────────────
   METEOR IMPACTS — click a falling meteor:
   it bursts in a glow flash, sparks fly, and
   the ember settles into a permanent star
────────────────────────────────────────── */
const bursts = [];    // {x,y,c,age,sparks:[{a,s,sz}]}
const embers = [];    // {x,y,c,age,vx,vy} → pushed into STARS when settled
const BURST_LIFE = .85, EMBER_LIFE = 1.5;

function explodeMeteor(i){
  const m = meteors[i];
  meteors.splice(i, 1);
  bursts.push({
    x:m.x, y:m.y, c:m.c, age:0,
    sparks:Array.from({length:18}, () => ({
      a:Math.random()*Math.PI*2,
      s:70+Math.random()*170,
      sz:1+Math.random()*1.8
    }))
  });
  embers.push({x:m.x, y:m.y, c:m.c, age:0, vx:(Math.random()-.5)*26, vy:-(16+Math.random()*26)});
}

document.addEventListener('click', e => {
  if(csActive) return; // background is hidden behind an open case study
  let hit = -1, hd = 1e9;
  meteors.forEach((m, i) => {
    const d = Math.hypot(m.x - e.clientX, m.y - e.clientY);
    if(d < hd){ hd = d; hit = i; }
  });
  if(hit >= 0 && hd < 90) explodeMeteor(hit);
});

function drawImpacts(dt){
  // glow bursts + sparks
  for(let i = bursts.length - 1; i >= 0; i--){
    const b = bursts[i];
    b.age += dt;
    const k = b.age / BURST_LIFE;
    if(k >= 1){ bursts.splice(i, 1); continue; }
    const [r, g, bl] = b.c;
    const fade = Math.pow(1 - k, 1.6);
    const ease = 1 - Math.pow(1 - k, 3);
    mctx.save();
    mctx.globalCompositeOperation = 'screen';
    // light source — a tiny hot core with a long, soft falloff (no hard edge)
    const fr = 30 + ease * 130;
    const fg = mctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, fr);
    fg.addColorStop(0,   `rgba(255,255,255,${.6 * fade})`);
    fg.addColorStop(.08, `rgba(${r},${g},${bl},${.32 * fade})`);
    fg.addColorStop(.3,  `rgba(${r},${g},${bl},${.1 * fade})`);
    fg.addColorStop(.65, `rgba(${r},${g},${bl},${.03 * fade})`);
    fg.addColorStop(1,   `rgba(${r},${g},${bl},0)`);
    mctx.fillStyle = fg;
    mctx.beginPath(); mctx.arc(b.x, b.y, fr, 0, Math.PI * 2); mctx.fill();
    // faint expanding halo — thin, blurred, barely-there
    mctx.shadowColor = `rgba(${r},${g},${bl},${.5 * fade})`;
    mctx.shadowBlur = 18;
    mctx.strokeStyle = `rgba(${r},${g},${bl},${.18 * fade})`;
    mctx.lineWidth = .7;
    mctx.beginPath(); mctx.arc(b.x, b.y, 8 + ease * 120, 0, Math.PI * 2); mctx.stroke();
    mctx.shadowBlur = 0;
    // sparks scattering outward
    b.sparks.forEach(s => {
      const sx = b.x + Math.cos(s.a) * s.s * ease;
      const sy = b.y + Math.sin(s.a) * s.s * ease + 26 * k * k;
      mctx.fillStyle = `rgba(${r},${g},${bl},${.65 * fade})`;
      mctx.beginPath(); mctx.arc(sx, sy, s.sz * (1 - k * .6), 0, Math.PI * 2); mctx.fill();
    });
    mctx.restore();
  }
  // embers drifting up, cooling into background stars
  for(let i = embers.length - 1; i >= 0; i--){
    const em = embers[i];
    em.age += dt;
    em.x += em.vx * dt; em.y += em.vy * dt;
    em.vx *= .97; em.vy *= .97;
    const k = em.age / EMBER_LIFE;
    if(k >= 1){
      STARS.push({
        x:Math.min(.98, Math.max(.02, em.x / innerWidth)),
        y:Math.min(.98, Math.max(.02, em.y / innerHeight)),
        r:1.5 + Math.random() * .9,
        ph:Math.random() * Math.PI * 2,
        sp:.6 + Math.random() * .8,
        depth:Math.random() * .5 + .2
      });
      embers.splice(i, 1);
      continue;
    }
    const [r, g, bl] = em.c;
    const glow = 6 * (1 - k) + 2;
    mctx.save();
    mctx.globalCompositeOperation = 'screen';
    const gg = mctx.createRadialGradient(em.x, em.y, 0, em.x, em.y, glow * 4);
    gg.addColorStop(0,   `rgba(255,255,255,${.6 - k * .3})`);
    gg.addColorStop(.15, `rgba(${r},${g},${bl},${.28 * (1 - k * .5)})`);
    gg.addColorStop(.5,  `rgba(${r},${g},${bl},${.08 * (1 - k * .5)})`);
    gg.addColorStop(1,   `rgba(${r},${g},${bl},0)`);
    mctx.fillStyle = gg;
    mctx.beginPath(); mctx.arc(em.x, em.y, glow * 4, 0, Math.PI * 2); mctx.fill();
    mctx.restore();
  }
}

/* ──────────────────────────────────────────
   3D REALISTIC PINK MOON — Three.js
────────────────────────────────────────── */
const moonCv = document.getElementById('moon-canvas');
const renderer = new THREE.WebGLRenderer({canvas:moonCv, alpha:true, antialias:true});
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
renderer.setSize(innerWidth, innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const moonScene = new THREE.Scene();
const moonCam = new THREE.PerspectiveCamera(45, innerWidth/innerHeight, 0.1, 100);
moonCam.position.set(0,0,8);

// Procedural moon texture — pink rocky surface
function makeMoonTextures(){
  const size = 1024;
  const cv = document.createElement('canvas'); cv.width=size; cv.height=size/2;
  const ctx = cv.getContext('2d');
  // Base pink
  const g = ctx.createLinearGradient(0,0,0,size/2);
  g.addColorStop(0,'#cfe9ff');
  g.addColorStop(.5,'#00A86B');
  g.addColorStop(1,'#003366');
  ctx.fillStyle=g; ctx.fillRect(0,0,size,size/2);
  // Noise / dust
  const img = ctx.getImageData(0,0,size,size/2);
  for(let i=0;i<img.data.length;i+=4){
    const n=(Math.random()-0.5)*40;
    img.data[i]   = Math.max(0,Math.min(255,img.data[i]+n));
    img.data[i+1] = Math.max(0,Math.min(255,img.data[i+1]+n*0.7));
    img.data[i+2] = Math.max(0,Math.min(255,img.data[i+2]+n*0.8));
  }
  ctx.putImageData(img,0,0);
  // Craters
  for(let i=0;i<160;i++){
    const cx=Math.random()*size, cy=Math.random()*size/2;
    const r= 4+Math.pow(Math.random(),2.4)*48;
    const gg = ctx.createRadialGradient(cx-r*.3,cy-r*.3,r*.1,cx,cy,r);
    gg.addColorStop(0,'rgba(8,30,55,.65)');
    gg.addColorStop(.55,'rgba(20,60,100,.35)');
    gg.addColorStop(.85,'rgba(180,220,255,.18)');
    gg.addColorStop(1,'rgba(180,220,255,0)');
    ctx.fillStyle=gg;
    ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.fill();
  }
  // Mountain shadows
  for(let i=0;i<400;i++){
    const cx=Math.random()*size, cy=Math.random()*size/2;
    const r= 2+Math.random()*14;
    ctx.fillStyle=`rgba(6,20,40,${.04+Math.random()*.10})`;
    ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.fill();
  }

  const colorTex = new THREE.CanvasTexture(cv);
  colorTex.colorSpace = THREE.SRGBColorSpace;

  // Bump from luminance
  const bcv = document.createElement('canvas'); bcv.width=size; bcv.height=size/2;
  const bctx = bcv.getContext('2d');
  bctx.drawImage(cv,0,0);
  const bimg = bctx.getImageData(0,0,size,size/2);
  for(let i=0;i<bimg.data.length;i+=4){
    const l = (bimg.data[i]*0.3 + bimg.data[i+1]*0.59 + bimg.data[i+2]*0.11);
    const v = 255 - l;
    bimg.data[i]=v; bimg.data[i+1]=v; bimg.data[i+2]=v;
  }
  bctx.putImageData(bimg,0,0);
  const bumpTex = new THREE.CanvasTexture(bcv);

  return {colorTex, bumpTex};
}
const {colorTex, bumpTex} = makeMoonTextures();

const moonGeo = new THREE.SphereGeometry(1.5, 96, 96);
const moonMat = new THREE.MeshStandardMaterial({
  map: colorTex,
  bumpMap: bumpTex,
  bumpScale: 0.08,
  roughness: 0.85,
  metalness: 0.05,
  emissive: new THREE.Color(0x041a30),
  emissiveIntensity: 0.35,
});
const moonMesh = new THREE.Mesh(moonGeo, moonMat);
moonScene.add(moonMesh);

// Outer atmospheric glow (sprite)
const glowCv = document.createElement('canvas'); glowCv.width=256; glowCv.height=256;
const gctx = glowCv.getContext('2d');
const ggr = gctx.createRadialGradient(128,128,30,128,128,128);
ggr.addColorStop(0,'rgba(95,180,255,.9)');
ggr.addColorStop(.5,'rgba(0,168,107,.35)');
ggr.addColorStop(1,'rgba(0,168,107,0)');
gctx.fillStyle=ggr; gctx.fillRect(0,0,256,256);
const glowTex = new THREE.CanvasTexture(glowCv);
const glowMat = new THREE.SpriteMaterial({map:glowTex, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, opacity:0.85});
const glowSprite = new THREE.Sprite(glowMat);
glowSprite.scale.set(4.6,4.6,1);
moonMesh.add(glowSprite);

// Lights
const ambient = new THREE.AmbientLight(0x0a2a45, 0.6);
moonScene.add(ambient);
const keyLight = new THREE.DirectionalLight(0xdcefff, 1.6);
keyLight.position.set(-3, 2.5, 4);
moonScene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0x6aa8ff, 0.55);
rimLight.position.set(3, -1, -2);
moonScene.add(rimLight);
const fill = new THREE.PointLight(0x00A86B, 0.9, 12);
fill.position.set(2,1,2);
moonScene.add(fill);

function resR(){
  renderer.setSize(innerWidth, innerHeight, false);
  moonCam.aspect = innerWidth/innerHeight;
  moonCam.updateProjectionMatrix();
}
window.addEventListener('resize', resR);

/* Moon scroll/path keyframes — hero center → about-left → fade as scroll continues */
function getMoonTarget(){
  const sy = window.scrollY;
  const vh = innerHeight;
  const hero = 0;                          // top
  const aboutEl = document.getElementById('about');
  const aboutTop = aboutEl.offsetTop;
  const aboutMid = aboutTop + aboutEl.offsetHeight*0.5 - vh*0.5;
  const services = document.getElementById('services').offsetTop;

  // segments
  // 0 → vh (hero scroll-out): center, slightly larger
  // vh → aboutMid: move to left, smaller
  // aboutMid → services: stay, fade slightly
  // > services: hide

  let posX, posY, scale, opacity, rotSpeedTarget;
  if(sy < vh*0.4){
    // hero
    const k = sy / (vh*0.4);
    posX = 0;
    posY = 0 - k*0.4;
    scale = 1.0;
    opacity = 1;
  } else if(sy < aboutMid){
    const k = Math.min(1, (sy - vh*0.4) / Math.max(1,(aboutMid - vh*0.4)));
    const e = 1 - Math.pow(1-k, 3);
    posX = -2.6 * e;
    posY = -0.4 - e*0.3;
    scale = 1.0 - e*0.25;
    opacity = 1;
  } else if(sy < services){
    const k = Math.min(1, (sy - aboutMid) / Math.max(1,(services - aboutMid)));
    posX = -2.6;
    posY = -0.7 - k*1.6;
    scale = 0.75 - k*0.15;
    opacity = 1 - k*0.85;
  } else {
    posX = -2.6; posY = -2.5; scale = 0.55; opacity = 0;
  }
  return {posX, posY, scale, opacity};
}

const moonState = {x:0,y:0,s:1,o:1};

/* ──────────────────────────────────────────
   AMBIENT PARTICLES — light dusting near cursor
────────────────────────────────────────── */
// (kept simple — drawn into meteor canvas? No, use star ctx? Keep separate not needed)

/* ──────────────────────────────────────────
   LETTER ACTIVATION — light up letters near cursor
────────────────────────────────────────── */
let litTimer = null;
function updateLitFromTitle(){
  if(window.scrollY > window.innerHeight * 0.6){
    lets.forEach(l=>{l.classList.remove('lit');l.classList.remove('near')});
    return;
  }
  // Use bounding rect of each letter to know which the cursor is over
  let hitIdx = -1, bestDx = Infinity;
  lets.forEach((l,i)=>{
    const r = l.getBoundingClientRect();
    if(lhy >= r.top - 80 && lhy <= r.bottom + 80){
      const cx = r.left + r.width*0.5;
      const dx = Math.abs(lhx - cx);
      if(dx < bestDx){ bestDx = dx; hitIdx = i; }
    }
  });
  lets.forEach((l,i)=>{
    l.classList.toggle('lit', i===hitIdx);
    l.classList.toggle('near', i!==hitIdx && Math.abs(i-hitIdx)===1 && hitIdx!==-1);
  });
}
document.addEventListener('mousemove', () => {
  updateLitFromTitle();
  clearTimeout(litTimer);
  litTimer = setTimeout(()=>lets.forEach(l=>{l.classList.remove('lit');l.classList.remove('near')}), 700);
});

/* ──────────────────────────────────────────
   WORK RAIL — continuous marquee, duplicated for seamless loop
────────────────────────────────────────── */
const PROJECTS = [
  {name:'London Business School',type:'Education · Global Brand',brief:'Executive brand presence · Digital',year:'2025',color:'#9dc6ff',bg:'linear-gradient(160deg,#040e2e 0%,#091c52 50%,#020a1e 100%)',mark:'LBS',markStyle:'font-size:82px;font-weight:900;color:rgba(157,198,255,.28);letter-spacing:.02em'},
  {name:'Lotte Peperro',type:'F&B · European Café',brief:'Brand launch · Social identity',year:'2025',color:'#f4a02b',bg:'linear-gradient(160deg,#2a1004 0%,#4a2808 50%,#1a0a02 100%)',mark:'LP',markStyle:'font-size:80px;font-weight:300;color:rgba(244,160,43,.30);letter-spacing:.06em;font-family:Cormorant Garamond,serif'},
  {name:'Creative Dignity',type:'Social Impact · Brand',brief:'Mission-led identity · Visibility',year:'2025',color:'#00A86B',bg:'linear-gradient(160deg,#041e10 0%,#0a3820 50%,#020e08 100%)',mark:'CD',markStyle:'font-size:80px;font-weight:800;color:rgba(0,168,107,.28);letter-spacing:-.04em'},
  {name:'AIACA',type:'Artisans · Heritage NGO',brief:'Craft storytelling · Reach',year:'2025',color:'#e8c876',bg:'linear-gradient(160deg,#1e1604 0%,#342a08 50%,#100c02 100%)',mark:'AIACA',markStyle:'font-size:52px;font-weight:400;color:rgba(232,200,118,.28);letter-spacing:.08em;font-family:Cormorant Garamond,serif'},
  {name:'Via Monte Milano',type:'Luxury Fashion · Italian',brief:'Premium positioning · Identity',year:'2025',color:'#dfe6ee',bg:'linear-gradient(160deg,#0a0a14 0%,#161624 50%,#060608 100%)',mark:'VMM',markStyle:'font-size:64px;font-weight:800;color:rgba(223,230,238,.22);letter-spacing:.04em'},
  {name:'Urli House',type:'Home Décor · Artisan',brief:'Lifestyle brand launch · Social',year:'2025',color:'#c9a253',bg:'linear-gradient(160deg,#1a1004 0%,#2e1e08 50%,#0e0802 100%)',mark:'URLI',markStyle:'font-size:70px;font-weight:800;color:rgba(201,162,83,.28);letter-spacing:-.03em'},
  {name:'Curry & Wok',type:'F&B · Asian Fusion',brief:'Social media · Brand engagement',year:'2025',color:'#ff7a5c',bg:'linear-gradient(160deg,#3a1206 0%,#5a1e0c 50%,#220a04 100%)',mark:'C&W',markStyle:'font-size:66px;font-weight:800;color:rgba(255,140,90,.42);letter-spacing:-.03em;font-style:italic'},
  {name:'Xalapa',type:'F&B · Mexican Activation',brief:'40% conversion uplift · 0→1 brand build',year:'2025',color:'#FFC72C',bg:'linear-gradient(160deg,#1E5631 0%,#2E7D4F 55%,#153D25 100%)',mark:'XALAPA',markStyle:"font-size:54px;font-weight:900;color:rgba(255,199,44,.42);letter-spacing:-.02em;font-family:'Archivo',sans-serif",cs:'cs-xalapa',acc:'#FFC72C',ink:'#14301C'},
  {name:'SFN Fight Night',type:'MMA · Combat Sports',brief:'10K+ organic reel views · Sponsor-ready brand',year:'2025',color:'#F5C518',bg:'linear-gradient(160deg,#2A1410 0%,#4A1E14 55%,#140806 100%)',mark:'SFN',markStyle:"font-size:76px;font-weight:900;color:rgba(245,197,24,.38);letter-spacing:-.02em;font-family:'Archivo',sans-serif",cs:'cs-sfn',acc:'#F5C518',ink:'#1A1206'},
  {name:'Vaishali Agarwal',type:'Fashion · Couture & PR',brief:'672K+ views · 50+ couture leads',year:'2025',color:'#d4b366',bg:'linear-gradient(160deg,#1a0f02 0%,#2e1c08 50%,#0e0801 100%)',mark:'VA',markStyle:'font-size:74px;font-weight:300;color:rgba(212,179,102,.32);letter-spacing:.06em;font-family:Cormorant Garamond,serif'},
  {name:'Kaalii',type:'Fashion · Heritage Label',brief:'Brand identity · Storytelling',year:'2025',color:'#e8c876',bg:'linear-gradient(160deg,#201404 0%,#382408 50%,#120c02 100%)',mark:'KAALII',markStyle:'font-size:48px;font-weight:700;color:rgba(232,200,118,.30);letter-spacing:.1em;font-family:Cormorant Garamond,serif'},
  {name:'Fquad',type:'Architecture · Interior',brief:'45% reach lift · 30–40 leads',year:'2025',color:'#9dc6ff',bg:'linear-gradient(160deg,#04102e 0%,#081e52 50%,#02081e 100%)',mark:'F.QUAD',markStyle:'font-size:54px;font-weight:800;color:rgba(140,200,255,.28);letter-spacing:-.04em'},
  {name:'Traditionally In',type:'Fashion · Indian Heritage',brief:'Cultural identity · Growth',year:'2025',color:'#fff',bg:'linear-gradient(160deg,#0d1a5c 0%,#1a2e8a 50%,#080e3a 100%)',mark:'TI',markStyle:'font-size:80px;font-weight:800;color:rgba(255,255,255,.18);letter-spacing:.04em'},
];

function cardHTML(p){
  const art = p.logo
    ? `<div style="width:74%;max-width:240px;aspect-ratio:16/10;border-radius:16px;overflow:hidden;background:${p.logoBg||'#172e8a'};box-shadow:0 16px 44px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.06);display:flex;align-items:center;justify-content:center">
         <img src="${ASSET_BASE}${p.logo}" alt="${p.name}" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:contain;display:block"/>
       </div>`
    : `<span style="font-family:'Inter Tight',sans-serif;user-select:none;${p.markStyle}">${p.mark}</span>`;
  return `<div class="pc${p.cs ? ' has-cs' : ''}"${p.cs ? ` data-cs="${p.cs}" style="--cacc:${p.acc};--cink:${p.ink}"` : ''}>
    <div class="pb" style="background:${p.bg}">
      ${art}
    </div>
    <div class="po"></div>
    <span class="py">${p.year}</span>
    <div class="p-arr"><svg viewBox="0 0 24 24"><line x1="5" y1="19" x2="19" y2="5"/><polyline points="9 5 19 5 19 15"/></svg></div>
    <div class="pbd">
      <span class="pbr-divider" style="background:${p.color}"></span>
      <div class="pt" style="color:${p.color}">${p.type}</div>
      <div class="pn">${p.name}</div>
      <div class="pbr">${p.brief}</div>
    </div>
  </div>`;
}

const rail=document.getElementById('rail');
const stream = PROJECTS.concat(PROJECTS).map(cardHTML).join('');
rail.innerHTML = stream;

/* ──────────────────────────────────────────
   WORK RAIL — gentle auto-flow plus manual
   control: drag, trackpad swipe, or arrows;
   lerped for a smooth, weighted feel;
   infinite wrap
────────────────────────────────────────── */
const railW = document.getElementById('rail-w');
const RAIL_SPEED = 42;      // auto-flow px/s
const RAIL_RESUME = 2.4;    // seconds of stillness before auto-flow resumes
let railX = 0, railTX = 0, railHalf = 0;
let railDrag = false, railCaptured = false, railMoved = 0, railLastX = 0, railVel = 0;
let railHover = false, railIdle = RAIL_RESUME + 1, railTs = null;

function railMeasure(){ railHalf = rail.scrollWidth / 2; }
railMeasure();
window.addEventListener('load', railMeasure);
window.addEventListener('resize', railMeasure);

function railLoop(ts){
  if(railTs === null) railTs = ts;
  const dt = Math.min(.05, (ts - railTs) / 1000); railTs = ts;
  // auto-flow drifts the rail whenever the visitor isn't interacting
  if(!railDrag && !railHover){
    railIdle += dt;
    if(railIdle > RAIL_RESUME) railTX -= RAIL_SPEED * dt;
  }
  railX += (railTX - railX) * 0.09;
  if(Math.abs(railTX - railX) < .05) railX = railTX;
  // seamless wrap — shift both values by half the duplicated stream
  if(railHalf > 0){
    if(railX < -railHalf){ railX += railHalf; railTX += railHalf; }
    if(railX > 0){ railX -= railHalf; railTX -= railHalf; }
  }
  rail.style.transform = `translate3d(${railX}px,0,0)`;
  requestAnimationFrame(railLoop);
}
requestAnimationFrame(railLoop);

railW.addEventListener('pointerenter', () => { railHover = true; });
railW.addEventListener('pointerleave', () => { railHover = false; });

railW.addEventListener('pointerdown', e => {
  railDrag = true; railCaptured = false; railMoved = 0; railVel = 0; railLastX = e.clientX;
});
railW.addEventListener('pointermove', e => {
  if(!railDrag) return;
  const dx = e.clientX - railLastX;
  railLastX = e.clientX;
  railTX += dx; railVel = dx; railMoved += Math.abs(dx);
  // capture only once it's clearly a drag — capturing on pointerdown would
  // retarget the click and stop case-study cards from opening
  if(railMoved > 8 && !railCaptured){
    railCaptured = true;
    railW.classList.add('dragging');
    railW.setPointerCapture(e.pointerId);
  }
});
function railRelease(){
  if(!railDrag) return;
  railDrag = false; railIdle = 0;
  railW.classList.remove('dragging');
  if(railCaptured) railTX += railVel * 14; // momentum glide
}
railW.addEventListener('pointerup', railRelease);
railW.addEventListener('pointercancel', railRelease);

// horizontal trackpad swipe scrolls the rail; vertical wheel keeps scrolling the page
railW.addEventListener('wheel', e => {
  if(Math.abs(e.deltaX) > Math.abs(e.deltaY)){
    e.preventDefault();
    railTX -= e.deltaX;
    railIdle = 0;
  }
}, {passive:false});

// arrows step one card at a time (340px card + 26px gap)
const RAIL_STEP = 366;
const railPrev = document.getElementById('rail-prev');
const railNext = document.getElementById('rail-next');
if(railPrev) railPrev.addEventListener('click', () => { railTX += RAIL_STEP; railIdle = 0; });
if(railNext) railNext.addEventListener('click', () => { railTX -= RAIL_STEP; railIdle = 0; });

// a real drag must not open a case study on release
rail.addEventListener('click', e => {
  if(railMoved > 8){ e.preventDefault(); e.stopPropagation(); }
}, true);

/* ──────────────────────────────────────────
   PROOF STATS — gentle count-up on reveal
────────────────────────────────────────── */
const counters = document.querySelectorAll('.w-count');
if(counters.length){
  const cObs = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if(!en.isIntersecting) return;
      cObs.unobserve(en.target);
      const end = parseInt(en.target.dataset.count, 10) || 0;
      const t0 = performance.now(), dur = 1300;
      (function tick(now){
        const k = Math.min(1, (now - t0) / dur);
        en.target.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
        if(k < 1) requestAnimationFrame(tick);
      })(t0);
    });
  }, {threshold:.6});
  counters.forEach(c => cObs.observe(c));
}

/* ──────────────────────────────────────────
   CASE STUDY MODAL — fixed screen, native
   content scroll, scroll-reward reveals
────────────────────────────────────────── */
let csActive = null, csPanel = null, csIO = null;

function openCS(id){
  const ov = document.getElementById(id);
  if(!ov) return;
  csActive = ov;
  csPanel = ov.querySelector('.cs-panel');
  document.body.style.overflow = 'hidden';
  csPanel.scrollTop = 0;
  // reset reveals so the reward plays every visit
  ov.querySelectorAll('.cs-rev').forEach(el => { el.classList.remove('in'); el.style.transitionDelay = ''; });
  ov.classList.add('open');
  // reveal blocks as they scroll into the panel's viewport — staggered per batch,
  // triggered slightly early so motion is already flowing when they appear
  csIO = new IntersectionObserver(entries => {
    let i = 0;
    entries.forEach(en => {
      if(!en.isIntersecting) return;
      en.target.style.transitionDelay = Math.min(i++ * 80, 400) + 'ms';
      en.target.classList.add('in');
      csIO.unobserve(en.target);
    });
  }, {root: csPanel, threshold: 0, rootMargin: '0px 0px 12% 0px'});
  ov.querySelectorAll('.cs-rev').forEach(el => csIO.observe(el));
  csPanel.focus({preventScroll:true});
}
function closeCS(){
  if(!csActive) return;
  csActive.classList.remove('open');
  if(csIO){ csIO.disconnect(); csIO = null; }
  csActive = null; csPanel = null;
  document.body.style.overflow = '';
}

// open from any rail card that carries a case study
rail.addEventListener('click', e => {
  const card = e.target.closest('.pc[data-cs]');
  if(card) openCS(card.dataset.cs);
});

document.querySelectorAll('.cs-overlay').forEach(ov => {
  ov.querySelector('.cs-close').addEventListener('click', closeCS);
});

// keyboard: Esc closes; the panel handles its own native scrolling
document.addEventListener('keydown', e => {
  if(!csActive) return;
  if(e.key === 'Escape') closeCS();
});

/* ──────────────────────────────────────────
   CLIENTS LOGO TICKER — brands, continuous loop
────────────────────────────────────────── */
// Instead of keying out the background, we detect each logo's own background
// colour (sampled from the source PNG) and paint the card's logo tile that
// exact colour — so the image's rectangular background merges seamlessly into
// the card. No keying artifacts, works for dark-text logos too.
const BRANDS = [
  // ── Row 1 ──
  {name:'Vaishali Agarwal', cat:'Fashion · Couture',   img:'logo/VaishaliAgarwal.png', bg:'#172e8a'},
  {name:'Kaalii',           cat:'Fashion · Heritage',  img:'logo/Kaali.png',           bg:'#172e8a'},
  {name:'Traditionally In', cat:'Fashion · Indian',    img:'logo/TraditionallyIn.png', bg:'#172e8a'},
  {name:'Via Monte Milano', cat:'Fashion · Milano',    img:'logo/ViaMonteMilano.png',  bg:'#172e8a'},
  {name:'Urli House',       cat:'Décor · Lifestyle',   img:'logo/Urli.png',            bg:'#172e8a'},
  {name:'SFN Fight Night',  cat:'MMA · Combat Sport',  img:'logo/Sfn.png',             bg:'#172e8a'},
  // ── Row 2 ──
  {name:'AIACA',            cat:'Artisans · NGO',      img:'logo/aiaca.png',           bg:'#1f2f72'},
  {name:'Xalapa',           cat:'F&B · Mexican',       img:'logo/Xalapa.png',          bg:'#172e8a'},
  {name:"Fresh'n Frozen",   cat:'F&B · Seafood',       img:'logo/FreshandFrozen.png',  bg:'#172e8a'},
  {name:'Spicy South',      cat:'F&B · South Indian',  img:'logo/SpicySouth.png',      bg:'#172e8a'},
  {name:'Curry & Wok',      cat:'F&B · Asian Fusion',  img:'logo/CurryWok.png',        bg:'#172e8a'},
  {name:'F.Quad',           cat:'Architecture',        img:'logo/FQuad.png',           bg:'#172e8a'},
  // ── Row 4 ──
  {name:'Pinaki Jewellers', cat:'Jewellery',           img:'logo/Pinaki.png',          bg:'#172e8a'},
  {name:'Tibarumal & Sons', cat:'Jewellery · Bridal',  img:'logo/Tibarumal.png',       bg:'#172e8a'},
  {name:'Avigna Jewels',    cat:'Jewellery · Luxury',  img:'logo/Avigna.png',          bg:'#172e8a'},
];

const clRail = document.getElementById('cl-rail');
if(clRail){
  const logos = BRANDS.map(b => `
    <div class="cl-logo" title="${b.name}" style="background:${b.bg}">
      <img src="${ASSET_BASE}${b.img}" alt="${b.name} logo" loading="lazy" decoding="async"/>
    </div>`).join('');
  clRail.innerHTML = logos + logos;
}


/* ──────────────────────────────────────────
   SCROLL REVEAL
────────────────────────────────────────── */
const ro=new IntersectionObserver(entries=>{
  entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('vis');ro.unobserve(e.target)}});
},{threshold:.12});
document.querySelectorAll('.rev').forEach(el=>ro.observe(el));

/* ──────────────────────────────────────────
   MAIN ANIMATION LOOP
────────────────────────────────────────── */
let startT=null, lastTs=null;
function loop(ts){
  if(!startT){ startT=ts; lastTs=ts; }
  const t=(ts-startT)*.001;
  const dt=Math.min(.05,(ts-lastTs)*.001); lastTs=ts;

  // Smooth mouse
  hMxS += (hMx - hMxS) * 0.06;
  hMyS += (hMy - hMyS) * 0.06;
  hVel = Math.max(0, hVel - .025);

  // Background layers
  drawStars(t);
  drawMeteors(dt);
  drawImpacts(dt);

  // Moon
  const tgt = getMoonTarget();
  moonState.x += (tgt.posX - moonState.x) * 0.08;
  moonState.y += (tgt.posY - moonState.y) * 0.08;
  moonState.s += (tgt.scale - moonState.s) * 0.08;
  moonState.o += (tgt.opacity - moonState.o) * 0.08;

  moonMesh.position.set(moonState.x, moonState.y, 0);
  moonMesh.scale.setScalar(moonState.s);
  moonMat.opacity = moonState.o;
  moonMat.transparent = true;
  glowMat.opacity = moonState.o * 0.85;

  // Rotation (revolution stays orbital, plus spin)
  moonMesh.rotation.y = t * 0.15;
  moonMesh.rotation.x = Math.sin(t*0.1)*0.15 + (hMyS-0.5)*0.25;
  moonMesh.rotation.z = (hMxS-0.5)*0.15;

  // Light subtle anim
  keyLight.position.x = -3 + Math.sin(t*0.2)*0.4;

  renderer.render(moonScene, moonCam);

  requestAnimationFrame(loop);
}

/* ──────────────────────────────────────────
   PRELOADER
────────────────────────────────────────── */
const introLoader = document.getElementById('intro-loader');
function revealWebsite() {
  introLoader.classList.add('fade-out');
  document.body.classList.remove('loading-active');
  lets.forEach(l => l.classList.remove('lit'));
}
setTimeout(revealWebsite, 4000);

const navLogo = document.getElementById('nav-logo');
if (navLogo) {
  navLogo.addEventListener('click', (e) => {
    e.preventDefault();
    introLoader.classList.remove('fade-out');
    document.body.classList.add('loading-active');
    setTimeout(() => { window.location.reload(); }, 150);
  });
}
const preloaderLogo = document.getElementById('preloader-logo');
if (preloaderLogo) {
  preloaderLogo.addEventListener('click', () => { window.location.reload(); });
}

requestAnimationFrame(loop);

})();

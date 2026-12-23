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
'ZENVYA'.split('').forEach((ch, i) => {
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
  // fully faded before the services chapter rises (its stage is transparent)
  const services = document.getElementById('services').offsetTop - vh*.6;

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

function openCS(id, push = true){
  const ov = document.getElementById(id);
  if(!ov || csActive) return;
  if(push) history.pushState({cs:id}, '', '#' + id);
  csActive = ov;
  if(lenis) lenis.stop();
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
// closing via ✕ / Esc steps history back, so popstate does the actual close
function closeCS(){
  if(!csActive) return;
  if(history.state && history.state.cs){ history.back(); return; }
  hideCS();
}
function hideCS(){
  if(!csActive) return;
  csActive.classList.remove('open');
  if(csIO){ csIO.disconnect(); csIO = null; }
  csActive = null; csPanel = null;
  if(lenis) lenis.start();
  document.body.style.overflow = '';
}

// open from any project card that carries a case study
document.querySelectorAll('.project[data-cs]').forEach(card => card.addEventListener('click', e => {
  e.preventDefault();
  openCS(card.dataset.cs);
}));
// browser Back / Forward drive the case study too
window.addEventListener('popstate', e => {
  const id = e.state && e.state.cs;
  if(id) openCS(id, false); else hideCS();
});
// a shared #cs-… link opens straight into that case study
if(/^#cs-[a-z]+$/.test(location.hash) && document.getElementById(location.hash.slice(1))){
  history.replaceState({cs:location.hash.slice(1)}, '', location.hash);
  setTimeout(() => openCS(location.hash.slice(1), false), 300);
}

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
// Logos are transparent PNGs prepared for the dark page (dark ink lightened), so tiles have no background.
const BRANDS = [
  // ── Row 1 ──
  {name:'London Business School', cat:'Education · Global', img:'logo/Lbs.png'},
  {name:'Vaishali Agarwal', cat:'Fashion · Couture',   img:'logo/VaishaliAgarwal.png'},
  {name:'Via Monte Milano', cat:'Fashion · Milano',    img:'logo/ViaMonteMilano.png'},
  {name:'Urli House',       cat:'Décor · Lifestyle',   img:'logo/Urli.png'},
  {name:'SFN Fight Night',  cat:'MMA · Combat Sport',  img:'logo/Sfn.png'},
  // ── Row 2 ──
  {name:'Xalapa',           cat:'F&B · Mexican',       img:'logo/Xalapa.png'},
  {name:"Fresh'n Frozen",   cat:'F&B · Seafood',       img:'logo/FreshandFrozen.png'},
  {name:'Spicy South',      cat:'F&B · South Indian',  img:'logo/SpicySouth.png'},
  {name:'F.Quad',           cat:'Architecture',        img:'logo/FQuad.png'},
  // ── Row 4 ──
  {name:'Pinaki Jewellers', cat:'Jewellery',           img:'logo/Pinaki.png'},
  {name:'Tibarumal & Sons', cat:'Jewellery · Bridal',  img:'logo/Tibarumal.png'},
  {name:'Avigna Jewels',    cat:'Jewellery · Luxury',  img:'logo/Avigna.png'},
];

const logoTile = b => `
    <div class="cl-logo" title="${b.name}">
      <img src="${ASSET_BASE}${b.img}" alt="${b.name} logo" loading="lazy" decoding="async"/>
    </div>`;
const half = Math.ceil(BRANDS.length / 2);
[['cl-row1', BRANDS.slice(0, half)], ['cl-row2', BRANDS.slice(half)]].forEach(([id, list]) => {
  const row = document.getElementById(id);
  if(!row) return;
  const tiles = list.map(logoTile).join('');
  row.innerHTML = tiles + tiles;   // duplicated for a seamless -50% loop
});


/* ──────────────────────────────────────────
   SCROLL REVEAL
────────────────────────────────────────── */
const ro=new IntersectionObserver(entries=>{
  entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('vis');ro.unobserve(e.target)}});
},{threshold:.12});
document.querySelectorAll('.rev').forEach(el=>ro.observe(el));

/* ──────────────────────────────────────────
   MOTION SYSTEM — Lenis smooth scroll + Motion
   scroll-linked scenes. If either library is
   missing, or the visitor prefers reduced
   motion, the page stays static and fully
   visible.
────────────────────────────────────────── */
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const M = (!reduceMotion && window.Motion) || null;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const easeOut = k => 1 - Math.pow(1 - k, 3);
const seg = (p, a, b) => easeOut(clamp01((p - a) / (b - a)));   // eased 0→1 inside [a,b]

// Lenis: weighted wheel/trackpad scrolling on desktop; touch keeps native scroll.
// Everything else (moon, nav, Motion scenes) reads window.scrollY, which Lenis drives.
let lenis = null;
if(window.Lenis && !reduceMotion){
  lenis = new Lenis({autoRaf:true, lerp:.1});
  lenis.stop();   // the preloader owns the screen until revealWebsite()
  // case-study panels scroll natively inside the overlay
  document.querySelectorAll('.cs-overlay').forEach(o => o.setAttribute('data-lenis-prevent', ''));
}

/* STATS — number ticker: counts up once the stats row is in view */
const statNums = [...document.querySelectorAll('.st-num')];
// lock each figure to its final width once fonts are in, so the "+" never jumps while counting
document.fonts.ready.then(() => statNums.forEach(el => {
  const now = el.textContent;
  el.textContent = el.dataset.count; el.style.minWidth = el.offsetWidth + 'px'; el.textContent = now;
}));
if(M && statNums.length){
  statNums.forEach(el => { el.textContent = '0'; });
  const stopStats = M.inView('.about-stats', () => {
    statNums.forEach((el, i) => M.animate(0, +el.dataset.count, {
      duration:1.8, delay:.15 + i * .14, ease:[.16, 1, .3, 1],
      onUpdate:v => { el.textContent = Math.round(v); }
    }));
    stopStats();
  }, {amount:.5});
}

/* SERVICES — cursor spotlight on every card */
const svcSec = document.getElementById('services');
const svcStage = svcSec && svcSec.querySelector('.svc-stage');
const svcHead = svcSec && svcSec.querySelector('.svc-head');
const svcCards = [...document.querySelectorAll('.svc-g .svc-c')];
svcCards.forEach(c => c.addEventListener('pointermove', e => {
  const r = c.getBoundingClientRect();
  c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
  c.style.setProperty('--my', (e.clientY - r.top) + 'px');
}));

/* SERVICES — full-screen chapter. Desktop: the transparent stage is sticky inside
   a 250vh section; progress runs 0 (section top at viewport bottom) → .4 (stage
   pinned, full-screen) → 1 (unpins). The heading lands as the stage rises, the six
   cards assemble around the pin point (done by ≈.6), then hold for reading.
   Phones/tablets: no pin, each card rises as it scrolls into view. */
if(M && svcStage){
  const pinMQ = window.matchMedia('(min-width:901px) and (min-height:600px)');
  let svcStops = [];
  function svcReset(){
    svcStops.forEach(stop => stop()); svcStops = [];
    [svcStage, svcHead, ...svcCards].forEach(el => { el.style.opacity = el.style.translate = el.style.scale = el.style.clipPath = ''; });
  }
  function svcBind(){
    svcReset();
    if(pinMQ.matches){
      svcHead.querySelectorAll('.rev').forEach(el => el.classList.add('vis'));
      svcStops.push(M.scroll(p => {
        const h = seg(p, .12, .32);
        svcHead.style.opacity = h;
        svcHead.style.translate = `0 ${(1 - h) * 40}px`;
        svcCards.forEach((c, i) => {
          const k = seg(p, .24 + i * .035, .42 + i * .035);
          c.style.opacity = k;
          c.style.translate = `0 ${(1 - k) * 70}px`;
          c.style.scale = .94 + k * .06;
        });
      }, {target:svcSec, offset:['start end', 'end end']}));
    } else {
      svcStops = svcCards.map(c => M.scroll(
        M.animate(c, {opacity:[0, 1], translate:['0 70px', '0 0']}, {ease:'linear'}),
        {target:c, offset:['start 1', 'start .72']}
      ));
    }
  }
  svcBind();
  pinMQ.addEventListener('change', svcBind);
}

/* HEADLINES — word-by-word reveal scrubbed by scroll (text-generate effect).
   Accent spans move as one unit so their gradient text stays intact. */
function splitWords(el){
  const units = [];
  [...el.childNodes].forEach(n => {
    if(n.nodeType === 3){
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(t => {
        if(!t) return;
        if(/^\s+$/.test(t)){ frag.appendChild(document.createTextNode(t)); return; }
        const w = document.createElement('span');
        w.className = 'w-word'; w.textContent = t;
        frag.appendChild(w); units.push(w);
      });
      n.replaceWith(frag);
    } else if(n.nodeType === 1 && n.tagName !== 'BR'){
      n.classList.add('w-word'); units.push(n);
    }
  });
  return units;
}
if(M){
  ['#about .sec-hl', '#work .sec-hl', '#clients .sec-hl', '#contact .sec-hl'].forEach(sel => {
    const el = document.querySelector(sel);
    if(!el) return;
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    el.classList.remove('rev');
    const words = splitWords(el), n = words.length;
    M.scroll(p => {
      words.forEach((w, i) => {
        const a = i / n * .55, k = seg(p, a, a + .45);
        w.style.opacity = .12 + k * .88;
        w.style.translate = `0 ${(1 - k) * .35}em`;
      });
    }, {target:el, offset:['start .95', 'start .5']});
  });

  // hero recedes as the page scrolls away from it
  const heroWrap = document.querySelector('.hero-wrap');
  if(heroWrap) M.scroll(M.animate(heroWrap, {opacity:[1, 0], scale:[1, .92], translate:['0 0', '0 -80px']}, {ease:'linear'}),
    {target:document.getElementById('hero'), offset:['start start', 'end start']});

  // work header drifts slower than the project grid beneath it (parallax)
  const wHdr = document.querySelector('#work .section-head');
  if(wHdr) M.scroll(M.animate(wHdr, {translate:['0 70px', '0 -30px']}, {ease:'linear'}),
    {target:document.getElementById('work'), offset:['start end', 'end start']});

}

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
  if(lenis) lenis.start();
  lets.forEach(l => l.classList.remove('lit'));
}
// the intro plays once per session; repeat visits and Back/Forward skip it
// (an inline <head> script already hid it before first paint)
if(document.documentElement.classList.contains('intro-seen')) revealWebsite();
else {
  try { sessionStorage.setItem('zv-intro', '1'); } catch(e) {}
  setTimeout(revealWebsite, 4000);
}

// logos link home; on the home page they glide back to the top instead of reloading
document.querySelectorAll('a.logo').forEach(a => a.addEventListener('click', e => {
  if(a.pathname !== location.pathname) return;
  e.preventDefault();
  if(lenis) lenis.scrollTo(0); else window.scrollTo({top:0, behavior:'smooth'});
  if(location.hash) history.pushState(null, '', location.pathname);
}));

/* ──────────────────────────────────────────
   SMALL DETAILS — India clock, footer year
────────────────────────────────────────── */
const clock = document.getElementById('ist-clock');
if(clock){
  const fmt = new Intl.DateTimeFormat('en-IN', {timeZone:'Asia/Kolkata', hour:'2-digit', minute:'2-digit', hour12:false});
  const tick = () => { clock.textContent = fmt.format(new Date()) + ' IST'; };
  tick(); setInterval(tick, 30000);
}
const yearEl = document.getElementById('year');
if(yearEl) yearEl.textContent = new Date().getFullYear();

/* ──────────────────────────────────────────
   BRIEF FORM — opens a pre-filled email
   (no backend; swap for a form plugin later)
────────────────────────────────────────── */
const briefForm = document.getElementById('briefForm');
if(briefForm) briefForm.addEventListener('submit', e => {
  e.preventDefault();
  const d = new FormData(briefForm), v = k => d.get(k) || 'Not selected';
  const body = `Service: ${v('service')}\nTimeline: ${v('timeline')}\nIndustry: ${v('industry')}\nBudget: ${v('budget')}\n\nName:\nBrand / company:\nAnything else we should know:`;
  location.href = `mailto:Zenvia.connect@gmail.com?subject=${encodeURIComponent('New project brief — Zenvya')}&body=${encodeURIComponent(body)}`;
});

requestAnimationFrame(loop);

})();

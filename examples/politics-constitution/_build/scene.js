/* 宪法是国家的根本法 · 场景层 v2（模块场景状态机）
   基于 hong-3d-courseware §6/§33/§34/§35/§24
   内容严格依据统编《道德与法治》八年级下册通行表述，不做个人政治评价。
   核心：切模块 = 切模型状态（显隐/高亮/动画/3D标注），不是只换镜头。 */
(function(){
const T = THREE;
let scene, camera, renderer, stage;
let pyramid, book, flowUpper, flowLower, flowGroup, flowDots = [], tiers = [], tierLabels = [];
let featureGroup, effectGroup, procGroup, dust = null;
let cardCB = null, infoCB = null, curTier = 0;
let curModule = 'intro', moduleTimer = null;
let dragTier = null, hoveredTier = null, hoverSaved = 0, backAnim = null;
const H = 0.62;

// 顺序即效力位阶：从高到低。宪法在塔尖 = 效力最高，不能画反。
const LAW_TIERS = [
  {name:'宪法',        color:0xd9a548, note:'国家的根本法，在国家法律体系中具有最高的法律地位、法律权威和法律效力。'},
  {name:'法律',        color:0xb8875a, note:'由全国人民代表大会及其常务委员会制定。'},
  {name:'行政法规',    color:0x8a6b4f, note:'由国务院根据宪法和法律制定。'},
  {name:'地方性法规',  color:0x6b5a48, note:'由省、设区的市人民代表大会及其常务委员会制定；自治条例、单行条例亦属此层级。'},
  {name:'规章',        color:0x4d443a, note:'包括国务院部门规章和地方政府规章。'}
];

function view(theta,phi,radius,target){
  return {theta:theta, phi:phi, radius:radius, target:new T.Vector3(target[0],target[1],target[2])};
}
const VIEWS = {
  // 金字塔底半径 4.95，必须拉远到 radius≥18 才能让五层都落在左右面板之间，
  // 否则最下层被"概念速查"面板压住，抓不到也看不见。
  intro:     view(0.42,1.28,18,[0,1.5,0]),
  content:   view(0.20,1.32,20,[0,2.4,0]),
  effect:    view(0.12,1.32,18,[0,1.6,0]),
  procedure: view(0.04,1.46,14,[0,1.0,0]),
  quiz:      view(0.42,1.28,18,[0,1.5,0])
};
const orbit = Object.assign({}, VIEWS.intro);

function applyOrbit(){
  camera.position.set(
    orbit.target.x + orbit.radius*Math.sin(orbit.phi)*Math.sin(orbit.theta),
    orbit.target.y + orbit.radius*Math.cos(orbit.phi),
    orbit.target.z + orbit.radius*Math.sin(orbit.phi)*Math.cos(orbit.theta)
  );
  camera.lookAt(orbit.target);
}

function makeLabel(text,color,w){
  w=w||360;
  const c=document.createElement('canvas'); c.width=w; c.height=104;
  const tex=new T.CanvasTexture(c); tex.minFilter=T.LinearFilter;
  const s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false}));
  s.scale.set(w/180,0.58,1); s.renderOrder=12;
  s.userData.draw=(t,col)=>{
    const g2=c.getContext('2d');
    g2.clearRect(0,0,w,104);
    g2.fillStyle='rgba(12,18,28,0.82)'; g2.fillRect(0,0,w,80);
    let fs=44;
    g2.font='bold '+fs+'px "Microsoft YaHei",sans-serif';
    // 长句要自动缩字，否则首尾会被画布裁掉（“下位法以上位法为依据…”曾两边各少一个字）
    while(g2.measureText(t).width>w-24 && fs>16){ fs-=2; g2.font='bold '+fs+'px "Microsoft YaHei",sans-serif'; }
    g2.fillStyle=col||'#f2e6c8'; g2.textAlign='center'; g2.textBaseline='middle';
    g2.fillText(t,w/2,40);
    tex.needsUpdate=true;
  };
  s.userData.draw(text,color);
  return s;
}

function makePyramid(){
  const g=new T.Group(), radii=[1.35,2.25,3.15,4.05,4.95];
  LAW_TIERS.forEach((t,i)=>{
    const m=new T.Mesh(
      new T.CylinderGeometry(radii[i]*0.93,radii[i],H,4,1),
      new T.MeshStandardMaterial({color:t.color,roughness:0.82,metalness:0.05,emissive:0x000000})
    );
    m.rotation.y=Math.PI/4;
    m.position.y=(LAW_TIERS.length-i-0.5)*H;
    m.userData.tier=i;
    m.castShadow=true; m.receiveShadow=true;
    g.add(m); tiers.push(m);
    const lab=makeLabel(t.name,'#ffe1a0');
    lab.position.set(radii[i]*0.62,m.position.y,radii[i]*0.62);
    lab.scale.set(1.55,0.45,1);
    g.add(lab); tierLabels.push(lab);
  });
  return g;
}
function makeBook(){
  const g=new T.Group();
  const cover=new T.Mesh(new T.BoxGeometry(1.5,0.16,2.05),
    new T.MeshStandardMaterial({color:0x9e2b24,roughness:0.75,metalness:0.08}));
  cover.castShadow=true;g.add(cover);
  const pages=new T.Mesh(new T.BoxGeometry(1.42,0.13,1.97),
    new T.MeshStandardMaterial({color:0xf2e6c8,roughness:0.95}));
  pages.position.y=0.014;g.add(pages);
  const gold=new T.Mesh(new T.BoxGeometry(1.53,0.02,2.08),
    new T.MeshStandardMaterial({color:0xd9a548,roughness:0.4,metalness:0.6}));
  gold.position.y=-0.088;g.add(gold);
  const lab=makeLabel('宪法','#ffe1a0');
  lab.position.set(0,0.8,0);lab.scale.set(1.4,0.42,1);g.add(lab);
  return g;
}
function makeFlowLine(names,y,color){
  const g=new T.Group(), xs=names.map((_,i)=>-5.4+i*3.6);
  names.forEach((n,i)=>{
    const s=new T.Mesh(new T.SphereGeometry(0.18,18,14),
      new T.MeshStandardMaterial({color:color,roughness:0.5,emissive:0x000000}));
    s.position.set(xs[i],y,0);g.add(s);flowDots.push(s);
    if(i>0){
      const line=new T.Line(new T.BufferGeometry().setFromPoints([
        new T.Vector3(xs[i-1],y,0),new T.Vector3(xs[i],y,0)]),
        new T.LineBasicMaterial({color:0x73849c}));
      g.add(line);
    }
    const lab=makeLabel(n,'#f2e6c8',420);
    lab.position.set(xs[i],y+0.72,0);lab.scale.set(2.3,0.58,1);g.add(lab);
  });
  return g;
}
function highlightTier(i){
  curTier=i;
  tiers.forEach((m,k)=> m.material.emissive.set(k===i?0x5b4310:0x000000));
  book.position.y=(LAW_TIERS.length-0.5)*H+0.45+(i===0?0.25:0);
  if(infoCB) infoCB(i);
}

/* ---------- 直接操作：hover 高亮 + 抓起层级块（位阶不可调换） ---------- */
function setHoverTier(m){
  if(hoveredTier===m) return;
  if(hoveredTier) hoveredTier.material.emissive.setHex(hoverSaved);
  hoveredTier=m;
  if(hoveredTier){
    hoverSaved=hoveredTier.material.emissive.getHex();
    hoveredTier.material.emissive.setHex(0x7a5a18);
  }
  if(stage) stage.style.cursor = hoveredTier ? 'grab' : 'default';
}
function pickTier(x,y){
  if(!pyramid||!pyramid.visible) return null;
  const rc=new T.Raycaster(),m=new T.Vector2();
  m.x=(x/innerWidth)*2-1; m.y=-(y/innerHeight)*2+1;
  rc.setFromCamera(m,camera);
  const hits=rc.intersectObjects(tiers,false);
  if(!hits.length) return null;
  let o=hits[0].object;
  return o&&o.userData.tier!==undefined ? o : null;
}
function planeY(x,y){
  const rc=new T.Raycaster(),m=new T.Vector2();
  m.x=(x/innerWidth)*2-1; m.y=-(y/innerHeight)*2+1;
  rc.setFromCamera(m,camera);
  const p=new T.Vector3();
  return rc.ray.intersectPlane(new T.Plane(new T.Vector3(0,0,1),0),p) ? p.y : null;
}
function animateBack(mesh,toY){
  if(backAnim){ cancelAnimationFrame(backAnim); backAnim=null; }
  const from=mesh.position.y, t0=performance.now(), dur=260;
  function step(now){
    const p=Math.min(1,(now-t0)/dur), e=1-Math.pow(1-p,3);
    mesh.position.y=from+(toY-from)*e;
    if(p<1) backAnim=requestAnimationFrame(step);
    else { mesh.position.y=toY; backAnim=null; }
  }
  backAnim=requestAnimationFrame(step);
}
function makeFlowDust(){
  const N=80,arr=new Float32Array(N*3),spd=new Float32Array(N);
  for(let i=0;i<N;i++){
    const ang=Math.random()*Math.PI*2,r=Math.random()*1.3;
    arr[i*3]=Math.cos(ang)*r;arr[i*3+1]=Math.random()*3.1;arr[i*3+2]=Math.sin(ang)*r;
    spd[i]=0.25+Math.random()*0.45;
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(arr,3));
  const p=new T.Points(g,new T.PointsMaterial({color:0xffd27f,size:0.075,transparent:true,
    opacity:0.75,depthWrite:false,sizeAttenuation:true}));
  p.userData.step=(dt)=>{
    const a=g.attributes.position.array;
    for(let i=0;i<N;i++){ a[i*3+1]-=dt*spd[i]; if(a[i*3+1]<0) a[i*3+1]=3.1; }
    g.attributes.position.needsUpdate=true;
  };
  return p;
}
let last=performance.now();

/* ---------- 模块状态机 ---------- */
function stopAuto(){ if(moduleTimer){clearTimeout(moduleTimer);moduleTimer=null;} }
function resetFlowDots(){ flowDots.forEach(d=>d.material.emissive.set(0x000000)); }
function playProcedure(){
  stopAuto(); resetFlowDots();
  let i=0;
  // 上排=宪法修改(0..3)，下排=普通法律(4..7)，对应节点同时点亮，差异落在第3个节点
  function tick(){
    if(i>=4){ moduleTimer=null; return; }
    flowDots[i].material.emissive.set(i===2?0x8a5a12:0x4a3608);
    if(flowDots[4+i]) flowDots[4+i].material.emissive.set(0x18352c);
    i++;
    moduleTimer=setTimeout(tick,700);
  }
  tick();
}

const STATE = {
  intro: function(){
    pyramid.visible=true; book.visible=true; dust.visible=true; flowGroup.visible=false;
    featureGroup.visible=false; effectGroup.visible=false; procGroup.visible=false;
    book.scale.setScalar(1); tierLabels.forEach(l=>l.visible=true); highlightTier(0);
  },
  content: function(){
    // 宪法典籍特写：放大移到中心，三个特征标注环绕
    pyramid.visible=true; book.visible=true; dust.visible=false; flowGroup.visible=false;
    featureGroup.visible=true; effectGroup.visible=false; procGroup.visible=false;
    book.scale.setScalar(1.45); book.position.set(0,3.1,0);
    tierLabels.forEach(l=>l.visible=false);   // 特写时不叠五层标签，让三个特征标注说话
    tiers.forEach((m,k)=>m.material.emissive.set(k===0?0x5b4310:0x000000));
    if(infoCB) infoCB(0);
  },
  effect: function(){
    // 塔尖高亮 + 金色微粒向下流动 + 效力标注
    pyramid.visible=true; book.visible=true; dust.visible=true; flowGroup.visible=false;
    featureGroup.visible=false; effectGroup.visible=true; procGroup.visible=false;
    book.scale.setScalar(1); tierLabels.forEach(l=>l.visible=true); highlightTier(0);
  },
  procedure: function(){
    // 两排流程线 + 逐节点点亮对比
    pyramid.visible=false; book.visible=false; dust.visible=false; flowGroup.visible=true;
    featureGroup.visible=false; effectGroup.visible=false; procGroup.visible=true;
    playProcedure();
  },
  quiz: function(){
    // 课堂检测是纯答题页，右侧被答题面板占满，3D 只留一层虚影；
    // 层级标签尤其要关掉——Sprite 是 depthTest:false，会“透”过半透明面板压在题目上
    pyramid.visible=false; book.visible=false; dust.visible=false; flowGroup.visible=false;
    featureGroup.visible=false; effectGroup.visible=false; procGroup.visible=false;
    tierLabels.forEach(l=>l.visible=false);
    book.scale.setScalar(1);
  }
};
function applyModuleState(id){
  stopAuto();
  if(dragTier){ dragTier.mesh.position.y=dragTier.origY; dragTier=null; }
  setHoverTier(null);
  curModule=id;
  const v=VIEWS[id]||VIEWS.intro; Object.assign(orbit,v); applyOrbit();
  (STATE[id]||STATE.intro)();
}

function init(){
  stage=document.getElementById('stage');
  scene=new T.Scene();scene.background=new T.Color(0x0b1018);
  scene.fog=new T.FogExp2(0x0b1018,0.008);
  camera=new T.PerspectiveCamera(46,innerWidth/innerHeight,0.1,300);
  renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(innerWidth,innerHeight);
  renderer.outputEncoding=T.sRGBEncoding;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.16;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);

  scene.add(new T.AmbientLight(0xffffff,0.48));
  const key=new T.DirectionalLight(0xffe0b0,1.05);key.position.set(7,12,9);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  key.shadow.camera.left=-10;key.shadow.camera.right=10;
  key.shadow.camera.top=10;key.shadow.camera.bottom=-10;
  scene.add(key);
  const fill=new T.DirectionalLight(0x9fc4ff,0.4);fill.position.set(-8,5,-7);scene.add(fill);

  const floor=new T.Mesh(new T.CircleGeometry(7,48),
    new T.MeshStandardMaterial({color:0x0d1522,roughness:1}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-0.02;floor.receiveShadow=true;scene.add(floor);

  pyramid=makePyramid();scene.add(pyramid);
  book=makeBook();book.position.y=(LAW_TIERS.length-0.5)*H+0.7;scene.add(book);
  dust=makeFlowDust();scene.add(dust);

  flowGroup=new T.Group();
  flowUpper=makeFlowLine(['提议','审议','全体代表三分之二以上多数通过','公布'],1.9,0xd9a548);
  flowLower=makeFlowLine(['提案','审议','全体代表过半数通过','公布'],-0.2,0x7fa894);
  flowGroup.add(flowUpper,flowLower);
  scene.add(flowGroup);

  // 内容根本性：三个特征标注
  featureGroup=new T.Group();
  [['规定根本性问题','#ffd9a0',-0.4,5.4],
   ['党和人民意志的集中体现','#ffe1a0',3.2,4.2],
   ['国家根本法 · 最高地位','#ffb0a0',2.95,2.15]].forEach(([t,c,x,y])=>{
    const l=makeLabel(t,c,560);l.position.set(x,y,0);l.scale.set(2.2,0.46,1);featureGroup.add(l);
  });
  scene.add(featureGroup);

  // 最高法律效力：塔尖高亮 + 向下流动说明
  effectGroup=new T.Group();
  const e1=makeLabel('宪法具有最高法律效力','#ffd9a0',560);
  e1.position.set(0,4.6,0);e1.scale.set(3.2,0.66,1);effectGroup.add(e1);
  const e2=makeLabel('下位法以上位法为依据 · 不得与宪法相抵触','#bcd4ff',760);
  e2.position.set(0.5,-1.6,0);e2.scale.set(4.2,0.66,1);effectGroup.add(e2);
  scene.add(effectGroup);

  // 严格程序：两排对比标注
  procGroup=new T.Group();
  const p1=makeLabel('宪法修改 · 更严格','#ffd9a0',420);
  p1.position.set(-5.6,3.0,0);p1.scale.set(2.6,0.6,1);procGroup.add(p1);
  const p2=makeLabel('普通法律 · 过半数','#bfe0d0',420);
  p2.position.set(-5.6,0.9,0);p2.scale.set(2.6,0.6,1);procGroup.add(p2);
  scene.add(procGroup);

  applyModuleState('intro');
  bindEvents(); loop();
}

function bindEvents(){
  let dragging=false,lx=0,ly=0,downX=0,downY=0;
  stage.addEventListener('pointerdown',e=>{
    // 抓到层级块 → 拿起来，但位阶不能真的换
    const t=pickTier(e.clientX,e.clientY);
    if(t){ dragTier={mesh:t,origY:t.position.y}; stage.style.cursor='grabbing'; return; }
    dragging=true;lx=e.clientX;ly=e.clientY;downX=e.clientX;downY=e.clientY;
  });
  addEventListener('pointerup',e=>{
    if(dragTier){
      const d=dragTier.mesh.position.y-dragTier.origY;
      if(Math.abs(d)<0.22){
        dragTier.mesh.position.y=dragTier.origY;      // 轻碰一下，吸回原位
      } else {
        animateBack(dragTier.mesh,dragTier.origY);    // 拖远了：回弹 + 讲清为什么不能换
        if(cardCB) cardCB('位阶不能调换','法律位阶由效力决定，不是排出来的。宪法效力最高，往下依次是法律、行政法规、地方性法规、规章——下位法不得抵触上位法。所以这块拿得起来，但换不了位置。');
      }
      dragTier=null; hoveredTier=null; stage.style.cursor='default'; return;
    }
    if(!dragging)return;
    dragging=false;
    if(Math.abs(e.clientX-downX)<5&&Math.abs(e.clientY-downY)<5){
      const rc=new T.Raycaster(),m=new T.Vector2();
      m.x=(e.clientX/innerWidth)*2-1;m.y=-(e.clientY/innerHeight)*2+1;
      rc.setFromCamera(m,camera);
      const targets=tiers.filter(o=>o.parent.visible).concat(book.visible?[book]:[]);
      const hits=rc.intersectObjects(targets,true);
      if(hits.length&&cardCB){
        let o=hits[0].object;
        while(o&&o.userData.tier===undefined&&!o.userData.isBook) o=o.parent;
        if(o&&o.userData.tier!==undefined){
          const i=o.userData.tier;
          highlightTier(i);
          cardCB(LAW_TIERS[i].name,LAW_TIERS[i].note);
        } else if(book.visible){
          cardCB('宪法','宪法是国家的根本法，是党和人民意志的集中体现，在国家法律体系中具有最高的法律地位、法律权威和法律效力。');
        }
      }
    }
  });
  addEventListener('pointermove',e=>{
    if(dragTier){
      const y=planeY(e.clientX,e.clientY);
      if(y!==null){
        dragTier.mesh.position.y=Math.max(dragTier.origY-1.5,Math.min(dragTier.origY+1.5,y));
      }
      return;
    }
    if(!dragging){
      setHoverTier(pickTier(e.clientX,e.clientY));
      return;
    }
    orbit.theta-=(e.clientX-lx)*0.004;
    orbit.phi=Math.min(1.50,Math.max(0.35,orbit.phi-(e.clientY-ly)*0.003));
    lx=e.clientX;ly=e.clientY;applyOrbit();
  });
  stage.addEventListener('wheel',e=>{
    orbit.radius=Math.min(26,Math.max(6,orbit.radius+e.deltaY*0.02));applyOrbit();
  },{passive:true});
  addEventListener('resize',()=>{
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight);
  });
}
function loop(){
  requestAnimationFrame(loop);
  const now=performance.now(),dt=Math.min(0.05,(now-last)/1000);last=now;
  if(dust&&pyramid.visible&&dust.visible) dust.userData.step(dt);
  renderer.render(scene,camera);
}

window.G={
  init:init,
  setTier:function(i){ highlightTier(Math.max(0,Math.min(4,i))); },
  getTier:function(){ return curTier; },
  getTierInfo:function(i){ return LAW_TIERS[i]; },
  onInfo:function(fn){ infoCB=fn; },
  onCard:function(fn){ cardCB=fn; },
  setModule:function(id){ applyModuleState(id); },
  reset:function(){ Object.assign(orbit,VIEWS.intro);applyOrbit(); }
};
})();

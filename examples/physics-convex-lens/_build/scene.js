/* 凸透镜成像规律 · 场景层 v2（模块场景状态机）
   基于 hong-3d-courseware §6/§9/§17
   核心：切模块 = 切模型状态；v=uf/(u-f)，m=-v/u；成像性质全部由公式判定，不写死。 */
(function(){
const T = THREE;
let scene, camera, renderer, stage;
let lensGroup, raysGroup, objCandle, imgCandle, dashGroup, focusDots = [];
let labelGroup, infoLabel, uLabel, vLabel;
let infoCB = null, cardCB = null, paramCB = null;
let hovered = null;   // hover 高亮 / 直接拖蜡烛改物距
const F = 2;
let U = 5;
const H = 1.15;
const XEND = 8;
let moduleAnim = null, curModule = 'intro', hideImage = false, ruleTimer = null;

function view(theta,phi,radius,target){
  return {theta:theta, phi:phi, radius:radius, target:new T.Vector3(target[0],target[1],target[2])};
}
const VIEWS = {
  // 光路横向跨度大（物体 −5.5 ~ 像 +8），必须整体右移 + 拉远到 25，
  // 否则 u>2f 时蜡烛被左侧讲解面板压住，学生看不见也抓不到。
  intro:   view(0.14,1.49,25,[-2.2,0.4,0]),
  lab:     view(0.04,1.52,25,[-2.2,0.2,0]),
  rules:   view(0.02,1.50,25,[-2.2,0.3,0]),
  predict: view(0.02,1.50,24,[-2.2,0.2,0]),
  quiz:    view(0.14,1.49,25,[-2.2,0.4,0])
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
  w=w||256;
  const c=document.createElement('canvas'); c.width=w; c.height=96;
  const tex=new T.CanvasTexture(c); tex.minFilter=T.LinearFilter;
  const s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false}));
  s.scale.set(w/170,0.6,1); s.renderOrder=12;
  s.userData.draw=(t,col)=>{
    const g2=c.getContext('2d');
    g2.clearRect(0,0,w,96);
    g2.fillStyle='rgba(12,18,28,0.82)'; g2.fillRect(0,0,w,74);
    let fs=42;
    g2.font='bold '+fs+'px "Microsoft YaHei",sans-serif';
    while(g2.measureText(t).width>w-24 && fs>20){ fs-=2; g2.font='bold '+fs+'px "Microsoft YaHei",sans-serif'; }
    g2.fillStyle=col||'#f2e6c8'; g2.textAlign='center'; g2.textBaseline='middle';
    g2.fillText(t,w/2,38);
    tex.needsUpdate=true;
  };
  s.userData.draw(text,color);
  s.userData.lastT=text; s.userData.lastC=color;
  return s;
}
// 文本没变就不重画：拖拽时每帧 4 张 canvas 重绘 + 纹理上传，是掉帧的主因
function drawLabel(s,t,col){
  if(!s||!s.userData||!s.userData.draw) return;
  if(s.userData.lastT===t && s.userData.lastC===col) return;
  s.userData.lastT=t; s.userData.lastC=col;
  s.userData.draw(t,col);
}

function makeLens(R,t){
  const pts=[],SEG=14;
  for(let i=0;i<=SEG;i++){ const r=R*i/SEG; pts.push(new T.Vector2(r,-t/2*(1-(r/R)*(r/R)))); }
  for(let i=SEG;i>=0;i--){ const r=R*i/SEG; pts.push(new T.Vector2(r, t/2*(1-(r/R)*(r/R)))); }
  const m=new T.Mesh(new T.LatheGeometry(pts,48),
    new T.MeshPhysicalMaterial({color:0xcfe8ff,transparent:true,opacity:0.46,
      roughness:0.06,metalness:0,side:T.DoubleSide,depthWrite:false}));
  m.rotation.z=Math.PI/2;
  return m;
}
function lensRays(u,h,f){
  if(Math.abs(u-f)<1e-4) return null;
  const v=u*f/(u-f), yImg=-h*v/u;
  const xEnd=Math.min(XEND,Math.max(2*f,v*1.1));
  const P=(x,y)=>new T.Vector3(x,y,0);
  return [
    [P(-u,h),P(0,h),P(f,0),P(xEnd,h*(1-xEnd/f))],
    [P(-u,h),P(0,0),P(xEnd,yImg*xEnd/v)],
    [P(-u,h),P(-f,0),P(0,yImg),P(xEnd,yImg)]
  ];
}
function getInfo(){
  const atFocus=Math.abs(U-F)<0.06;
  const v=atFocus?Infinity:U*F/(U-F);
  const m=atFocus?NaN:-v/U;
  let type,size,real,usage;
  if(atFocus){ type='不成像';size='—';real=false;usage='折射光平行射出'; }
  else if(U>2*F){ type='倒立';size='缩小';real=true;usage='照相机原理'; }
  else if(Math.abs(U-2*F)<=0.06){ type='倒立';size='等大';real=true;usage='测焦距的常用方法'; }
  else if(U>F){ type='倒立';size='放大';real=true;usage='投影仪 / 幻灯机原理'; }
  else { type='正立';size='放大';real=false;usage='放大镜原理'; }
  return {U:U,F:F,v:v,vText:atFocus?'∞':v.toFixed(2),m:m,
    mText:atFocus?'—':Math.abs(m).toFixed(2),
    type:type,size:size,real:real,usage:usage,atFocus:atFocus};
}
function addLine(group,pts,color,dashed){
  const g=new T.BufferGeometry().setFromPoints(pts);
  let line;
  if(dashed){
    line=new T.Line(g,new T.LineDashedMaterial({color:color,dashSize:0.18,gapSize:0.12}));
    line.computeLineDistances();
  } else {
    line=new T.Line(g,new T.LineBasicMaterial({color:color,transparent:true,opacity:0.9}));
  }
  group.add(line);
}
function makeCandle(color){
  const g=new T.Group();
  // 蜡烛身直接用火光配色：物体是橙烛、像是红烛，学生一眼能分“谁是谁”。
  // 用 Basic 材质 + sRGB→线性换算，否则 ACES 曝光 + 输出编码会把橙色冲成米白。
  const c=new T.Color(color).convertSRGBToLinear();
  const body=new T.Mesh(new T.CylinderGeometry(0.13,0.13,0.86,16),
    new T.MeshBasicMaterial({color:c}));
  body.position.y=0.43;g.add(body);
  const flame=new T.Mesh(new T.ConeGeometry(0.085,0.28,12),
    new T.MeshBasicMaterial({color:c}));
  flame.position.y=1.02;g.add(flame);
  const light=new T.PointLight(color,0.5,2.6,2);
  light.position.y=1.05;g.add(light);
  return g;
}
function clearGroup(g){
  while(g.children.length){ const o=g.children.pop(); if(o.geometry)o.geometry.dispose(); }
}

function rebuild(){
  const info=getInfo();
  clearGroup(raysGroup); clearGroup(dashGroup);
  objCandle.position.set(-U,0,0);
  const rays=lensRays(U,H,F);
  if(rays){
    rays.forEach(r=>addLine(raysGroup,r,0xffd27f,false));
    if(!info.real){
      const v=info.v,yImg=-H*v/U;
      addLine(dashGroup,[new T.Vector3(0,H,0),new T.Vector3(v,H,0)],0x9fc4ff,true);
      addLine(dashGroup,[new T.Vector3(0,0,0),new T.Vector3(v,yImg,0)],0x9fc4ff,true);
    }
  } else {
    addLine(raysGroup,[new T.Vector3(-U,H,0),new T.Vector3(0,H,0),new T.Vector3(XEND,H,0)],0xffd27f,false);
    addLine(raysGroup,[new T.Vector3(-U,H,0),new T.Vector3(0,0,0),new T.Vector3(XEND,-H,0)],0xffd27f,false);
  }
  const canShow=!info.atFocus && Math.abs(info.m)<=4 && Math.abs(info.v)<=XEND;
  imgCandle.visible=canShow && !hideImage;
  if(imgCandle.visible){
    imgCandle.position.set(info.v,0,0);
    imgCandle.rotation.z=info.real?Math.PI:0;
    const s=Math.max(0.25,Math.min(4,Math.abs(info.m)));
    imgCandle.scale.setScalar(s);
    imgCandle.traverse(o=>{
      if(o.material&&o.material.color&&o.isMesh) o.material.color.set(info.real?0xe8705c:0x9fc4ff);
    });
  }
  drawLabel(uLabel,'物距 u = '+U.toFixed(1),'#ffd27f');
  uLabel.position.set(Math.min(-U+0.85,-0.9),1.7,0);   // 往光轴内侧收，避免被左侧讲解面板压掉“物”字
  if(info.atFocus){ vLabel.visible=false; }
  else {
    vLabel.visible=true;
    // 像距大时像会跑出画面（f<u<2f 时 v 增长很快），标注贴到边缘并注明“在画面外”，
    // 否则学生只看到空白，以为没成像
    const off = Math.abs(info.v)>6.4;
    const vx = Math.max(-6.2,Math.min(5.6,info.v));
    drawLabel(vLabel,'像距 v = '+info.vText+(off?'（在画面外）':''),'#ffb0a0');
    vLabel.position.set(vx,-1.25,0);
  }
  drawLabel(infoLabel,info.type+info.size+(info.real?'实像':'虚像')+' · '+info.usage,
    info.real?'#ffd9a0':'#bcd4ff');
  infoLabel.position.set(0,2.5,0);
  if(hovered && !hovered.visible){ hovered=null; if(stage) stage.style.cursor='default'; }
  if(infoCB) infoCB(info);
}

function syncSliders(){ if(paramCB) paramCB(U); }
// force=true：物距没变也要重建（状态机切换 hideImage / 光路显隐时用）
function setU(u,force){
  u=Math.max(0.6,Math.min(7,u));
  if(!force && Math.abs(u-U)<0.004) return;
  U=u; syncSliders(); rebuild();
}

/* ---------- 直接操作：hover 发光 + 拖蜡烛改物距 ---------- */
function setEmissive(g,hex){
  if(!g) return;
  g.traverse(o=>{ if(o.isMesh && o.material && o.material.emissive) o.material.emissive.setHex(hex); });
}
function setHover(g){
  if(hovered===g) return;
  if(hovered) setEmissive(hovered,0x000000);
  hovered=g;
  if(hovered) setEmissive(hovered,0x6a4412);
  stage.style.cursor = hovered ? 'grab' : 'default';
}
function pickAt(x,y){
  const rc=new T.Raycaster(),m=new T.Vector2();
  m.x=(x/innerWidth)*2-1; m.y=-(y/innerHeight)*2+1;
  rc.setFromCamera(m,camera);
  const targets=[objCandle,lensGroup].concat(imgCandle.visible?[imgCandle]:[]);
  const hits=rc.intersectObjects(targets,true);
  if(!hits.length) return null;
  let o=hits[0].object;
  while(o && !o.userData.info && !o.userData.proxyFor) o=o.parent;
  if(!o || !o.userData) return null;
  return o.userData.proxyFor || o;
}
/* 拖拽核心：不用「射线 × z=0 平面」求交点。
   相机 phi≈1.49 时视线几乎与 z=0 平面平行，交点对像素位移极度敏感——
   一动就跳到 clamp 边界、慢一点又完全不动，手感就是「拖不动」。
   改成：按下瞬间量出「光轴在屏幕上的单位方向 + 每世界单位占几像素」，
   拖动全程只算像素位移在光轴上的投影，增量式反算物距，绝不跳变。 */
let drag=null, queuedU=null, rafQ=false;

function screenAxis(){
  camera.updateMatrixWorld();
  const a=new T.Vector3(0,0,0).project(camera), b=new T.Vector3(1,0,0).project(camera);
  const sx=(b.x-a.x)*0.5*innerWidth, sy=-(b.y-a.y)*0.5*innerHeight;
  const len=Math.hypot(sx,sy);
  if(!isFinite(len)||len<1e-3) return {ax:1,ay:0,len:1};
  return {ax:sx/len, ay:sy/len, len:len};
}
// 蜡烛在屏幕上的落点：细长物体直接点很难命中，给一个宽容的抓取半径
function candleScreen(){
  camera.updateMatrixWorld();
  const p=new T.Vector3(-U,0.55,0).project(camera);
  return {x:(p.x*0.5+0.5)*innerWidth, y:(-p.y*0.5+0.5)*innerHeight};
}
function nearCandle(x,y,r){
  const c=candleScreen();
  return Math.hypot(c.x-x,c.y-y)<(r||70);
}
// 指针事件一秒钟能来 120 次，重建合并到每帧一次
function queueU(u){
  queuedU=u;
  if(rafQ) return;
  rafQ=true;
  requestAnimationFrame(()=>{
    rafQ=false;
    const v=queuedU; queuedU=null;
    if(v!=null) setU(v);
  });
}
function beginDrag(e){
  const ax=screenAxis();
  drag={u0:U, x0:e.clientX, y0:e.clientY, ax:ax.ax, ay:ax.ay, len:ax.len};
  stopAuto();
}
function moveDrag(e){
  if(!drag) return;
  const dx=e.clientX-drag.x0, dy=e.clientY-drag.y0;
  const along=(dx*drag.ax+dy*drag.ay)/drag.len;   // 沿光轴走了几个世界单位
  queueU(drag.u0-along);                          // 往 +x 方向走 = 物距变小
}

/* ---------- 模块场景状态机 ---------- */
const RULE_STEPS=[
  {u:5.5,txt:'u > 2f · 倒立缩小实像 · 照相机'},
  {u:4,  txt:'u = 2f · 倒立等大实像 · 测焦距'},
  {u:3,  txt:'f < u < 2f · 倒立放大实像 · 投影仪'},
  {u:2,  txt:'u = f · 不成像 · 折射光平行射出'},
  {u:1.2,txt:'u < f · 正立放大虚像 · 放大镜'}
];
function stopAuto(){ if(ruleTimer){clearTimeout(ruleTimer);ruleTimer=null;} if(moduleAnim){cancelAnimationFrame(moduleAnim);moduleAnim=null;} }
function playRules(){
  stopAuto();
  let i=0;
  function tick(){
    const step=RULE_STEPS[i];
    hideImage=false; setU(step.u,true);   // force：物距可能恰好没变，但 hideImage 变了也要重画
    drawLabel(infoLabel,step.txt, i===4?'#bcd4ff':'#ffd9a0');
    i++;
    if(i<RULE_STEPS.length) ruleTimer=setTimeout(tick,2100);
    else ruleTimer=null;
  }
  tick();
}
function revealImage(){
  if(curModule!=='predict') return;
  hideImage=false;
  raysGroup.visible=true; dashGroup.visible=true; vLabel.visible=true;
  rebuild();
}

const STATE = {
  intro: function(){
    hideImage=false; stopAuto(); setU(5.5,true);
    infoLabel.visible=true; uLabel.visible=true; vLabel.visible=true;
    raysGroup.visible=true; dashGroup.visible=true;
    drawLabel(infoLabel,'焦点 F · 焦距 f = 2 · 光心 O','#ffd9a0');
  },
  lab: function(){
    hideImage=false; stopAuto();
    infoLabel.visible=true; uLabel.visible=true; vLabel.visible=true;
    raysGroup.visible=true; dashGroup.visible=true;
    rebuild();
  },
  rules: function(){
    hideImage=false;
    infoLabel.visible=true; uLabel.visible=true; vLabel.visible=true;
    raysGroup.visible=true; dashGroup.visible=true;
    playRules();
  },
  predict: function(){
    stopAuto();
    hideImage=true;                 // 先置隐藏，再 rebuild，像才不会出现
    setU(3,true);                   // force：物距已是 3 时也要重建，否则像还挂在画面上
    raysGroup.visible=false; dashGroup.visible=false;
    infoLabel.visible=true; uLabel.visible=true; vLabel.visible=false;
    drawLabel(infoLabel,'先预测：这里会成什么像？','#ffdc92');  // 最后覆盖提示，不再 rebuild
  },
  quiz: function(){
    hideImage=false; stopAuto(); setU(5);
    infoLabel.visible=true; uLabel.visible=true; vLabel.visible=true;
    raysGroup.visible=true; dashGroup.visible=true;
    rebuild();
  }
};
function applyModuleState(id){
  stopAuto();
  curModule=id;
  const v=VIEWS[id]||VIEWS.intro; Object.assign(orbit,v); applyOrbit();
  (STATE[id]||STATE.intro)();
}

function init(){
  stage=document.getElementById('stage');
  scene=new T.Scene(); scene.background=new T.Color(0x0b1018);
  camera=new T.PerspectiveCamera(46,innerWidth/innerHeight,0.1,300);
  renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(innerWidth,innerHeight);
  renderer.outputEncoding=T.sRGBEncoding;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.15;
  stage.appendChild(renderer.domElement);
  scene.add(new T.AmbientLight(0xffffff,0.52));
  const k=new T.DirectionalLight(0xffe6c0,0.95);k.position.set(6,10,9);scene.add(k);
  const f2=new T.DirectionalLight(0x9fc4ff,0.45);f2.position.set(-8,5,-7);scene.add(f2);

  addLine(scene,[new T.Vector3(-7,0,0),new T.Vector3(8.6,0,0)],0x73849c,false);
  for(let x=-7;x<=8;x++) addLine(scene,[new T.Vector3(x,-0.08,0),new T.Vector3(x,0.08,0)],0x44546c,false);
  [[-2*F,'2F'],[-F,'F'],[F,'F'],[2*F,'2F']].forEach(([x,txt])=>{
    const d=new T.Mesh(new T.SphereGeometry(0.07,14,10),new T.MeshBasicMaterial({color:0x7fa894}));
    d.position.set(x,0,0);scene.add(d);focusDots.push(d);
    const l=makeLabel(txt,'#7fa894');l.position.set(x,-0.55,0);scene.add(l);
  });
  const ol=makeLabel('光心 O','#d9a548',200);ol.position.set(0,-0.95,0);scene.add(ol);

  lensGroup=makeLens(1.5,0.42);
  lensGroup.userData.info='凸透镜：中间厚、边缘薄，对光线有会聚作用。光心 O 处光线传播方向不变。';
  scene.add(lensGroup);
  raysGroup=new T.Group();scene.add(raysGroup);
  dashGroup=new T.Group();scene.add(dashGroup);
  objCandle=makeCandle(0xffb347);
  objCandle.userData.info='物体（蜡烛）：放在透镜左侧，物距 u 决定成像性质。';
  // 拾取代理：蜡烛细长，套一个不可见大球，鼠标好抓（半径 0.95 ≈ 半个蜡烛高）
  const cp=new T.Mesh(new T.SphereGeometry(0.95,16,12),
    new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,depthTest:false}));
  cp.position.y=0.55; cp.userData.proxyFor=objCandle; objCandle.add(cp);
  scene.add(objCandle);
  imgCandle=makeCandle(0xe8705c);
  imgCandle.userData.info='像：红色为实像（能呈现在光屏上），蓝紫色为虚像。位置与大小由薄透镜公式算出。';
  scene.add(imgCandle);

  labelGroup=new T.Group();scene.add(labelGroup);
  infoLabel=makeLabel('','#ffd9a0',520); labelGroup.add(infoLabel);
  uLabel=makeLabel('','#ffd27f',240); labelGroup.add(uLabel);
  vLabel=makeLabel('','#ffb0a0',240); labelGroup.add(vLabel);

  rebuild();
  applyModuleState('intro');
  bindEvents(); loop();
}

function bindEvents(){
  let dragging=false,lx=0,ly=0,downX=0,downY=0,pid=null;
  // 统一收尾：解捕获 + 结束蜡烛拖拽。pointercancel 必须接，否则触屏手势一判成
  // 原生平移（pointercancel）drag 就卡在按下状态，学生以为“拖不动”。
  function endDrag(e){
    if(pid!=null){ try{ stage.releasePointerCapture(pid); }catch(_){} pid=null; }
    if(drag){ drag=null; stage.style.cursor=hovered?'grab':'default'; return true; }
    return false;
  }
  stage.addEventListener('pointerdown',e=>{
    if(e.button>0) return;
    pid=e.pointerId;
    try{ stage.setPointerCapture(pid); }catch(_){}
    const hit=pickAt(e.clientX,e.clientY);
    const grab=(hit===objCandle && objCandle.visible) || nearCandle(e.clientX,e.clientY,70);
    // 抓住蜡烛 → 沿光轴拖，物距实时变；其他位置才转视角
    if(grab){
      e.preventDefault();
      beginDrag(e); stage.style.cursor='grabbing'; setHover(objCandle);
      return;
    }
    dragging=true;lx=e.clientX;ly=e.clientY;downX=e.clientX;downY=e.clientY;
  });
  stage.addEventListener('pointerup',e=>{
    if(endDrag(e)) return;
    if(!dragging) return;
    dragging=false;
    if(Math.abs(e.clientX-downX)<5 && Math.abs(e.clientY-downY)<5) pick(e.clientX,e.clientY);
  });
  stage.addEventListener('pointercancel',e=>{
    endDrag(e); dragging=false;
  });
  stage.addEventListener('pointermove',e=>{
    if(drag){ moveDrag(e); return; }
    if(dragging){
      orbit.theta-=(e.clientX-lx)*0.004;
      orbit.phi=Math.min(1.55,Math.max(0.5,orbit.phi-(e.clientY-ly)*0.003));
      lx=e.clientX;ly=e.clientY;applyOrbit();
      return;
    }
    // 不拖动时做悬浮检测：可抓对象发光 + 光标变手型
    setHover(pickAt(e.clientX,e.clientY));
  });
  stage.addEventListener('wheel',e=>{
    orbit.radius=Math.min(28,Math.max(7,orbit.radius+e.deltaY*0.02));applyOrbit();
  },{passive:true});
  addEventListener('resize',()=>{
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight);
  });
}
function pick(x,y){
  const o=pickAt(x,y);
  if(o&&o.userData&&o.userData.info&&cardCB) cardCB('要点解读',o.userData.info);
}
function loop(){ requestAnimationFrame(loop); renderer.render(scene,camera); }

window.G={
  init:init,
  setU:setU,
  getInfo:getInfo,
  onInfo:function(fn){infoCB=fn;},
  onParam:function(fn){paramCB=fn;},
  onCard:function(fn){cardCB=fn;},
  setModule:function(id){applyModuleState(id);},
  stopRules:stopAuto,
  revealImage:revealImage,
  reset:function(){Object.assign(orbit,VIEWS.intro);applyOrbit();}
};
})();

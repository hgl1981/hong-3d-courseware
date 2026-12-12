/* 二次函数图像与性质 · 场景层 v2（模块场景状态机）
   基于 hong-3d-courseware §6/§9/§25/§26
   核心：切模块 = 切模型状态（显隐/高亮/参数预设/动画/3D标注），不是只换镜头。
   读数全部由公式真算，不写死。 */
(function(){
const T = THREE;
let scene, camera, renderer, stage;
let surfaceMesh, curveLine, ghostLine, vertexDot, axisLine, vertexTrack, cDot, deltaLabel=null;
let rootDots = [], pickables = [], proxies = [], labels = [];
let hovered = null, dragMode = null;   // hover 高亮 / 直接拖拽模型（vertex|root）
let a = 1, b = 0, c = 0;
const US = 64, VS = 20, XMIN = -3, XMAX = 3, ZMIN = -2.4, ZMAX = 2.4;

let infoCB = null, cardCB = null, paramCB = null;
let moduleAnim = null, curModule = 'intro';

function view(theta,phi,radius,target){
  return {theta:theta, phi:phi, radius:radius, target:new T.Vector3(target[0],target[1],target[2])};
}
const VIEWS = {
  intro: view(0.30,1.36,18,[0,1.4,0]),
  param: view(0.16,1.38,17,[0,1.6,0]),
  vertex:view(0.05,1.45,11,[0,1.6,0]),
  roots: view(0.14,1.38,14,[0,0.8,0]),
  quiz:  view(0.30,1.36,18,[0,1.4,0])
};
const orbit = Object.assign({}, VIEWS.intro);

function f(x){ return a*x*x + b*x + c; }
function applyOrbit(){
  camera.position.set(
    orbit.target.x + orbit.radius*Math.sin(orbit.phi)*Math.sin(orbit.theta),
    orbit.target.y + orbit.radius*Math.cos(orbit.phi),
    orbit.target.z + orbit.radius*Math.sin(orbit.phi)*Math.cos(orbit.theta)
  );
  camera.lookAt(orbit.target);
}

/* ---------- 3D 文字标注 ---------- */
function makeLabel(text,color){
  const cv=document.createElement('canvas'); cv.width=340; cv.height=88;
  const tex=new T.CanvasTexture(cv); tex.minFilter=T.LinearFilter;
  const s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false}));
  s.scale.set(2.5,0.65,1); s.renderOrder=12;
  s.userData.draw=(t,col)=>{
    const g=cv.getContext('2d');
    g.clearRect(0,0,340,88);
    g.fillStyle='rgba(10,16,26,0.82)'; g.fillRect(0,0,340,72);
    let fs=38;
    g.font='bold '+fs+'px "Microsoft YaHei",sans-serif';
    while(g.measureText(t).width>320 && fs>20){ fs-=2; g.font='bold '+fs+'px "Microsoft YaHei",sans-serif'; }
    g.fillStyle=col||'#ffe1a0'; g.textAlign='center'; g.textBaseline='middle';
    g.fillText(t,170,36);
    tex.needsUpdate=true;
  };
  s.userData.draw(text,color);
  return s;
}
function updateLabel(s,t,col){ if(s&&s.userData&&s.userData.draw) s.userData.draw(t,col); }
function clearLabels(){
  labels.forEach(l=>{ scene.remove(l); if(l.material.map)l.material.map.dispose(); l.material.dispose(); });
  labels=[]; deltaLabel=null;
}
function addLabel(text,pos,color){
  const l=makeLabel(text,color); l.position.copy(pos); scene.add(l); labels.push(l); return l;
}

/* ---------- 几何构建 ---------- */
function makeSurface(){
  const pos=[],col=[],idx=[];
  for(let i=0;i<=US;i++){
    const x=XMIN+(XMAX-XMIN)*i/US;
    for(let j=0;j<=VS;j++){
      const z=ZMIN+(ZMAX-ZMIN)*j/VS;
      pos.push(x,f(x),z); col.push(1,1,1);
    }
  }
  for(let i=0;i<US;i++) for(let j=0;j<VS;j++){
    const p=i*(VS+1)+j, q=p+(VS+1);
    idx.push(p,q,p+1, q,q+1,p+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setIndex(idx); g.computeVertexNormals();
  return new T.Mesh(g,new T.MeshStandardMaterial({
    vertexColors:true, roughness:0.55, metalness:0.08,
    side:T.DoubleSide, transparent:true, opacity:0.58, depthWrite:false
  }));
}
function updateSurface(){
  const p=surfaceMesh.geometry.attributes.position;
  const col=surfaceMesh.geometry.attributes.color;
  let k=0;
  const low=new T.Color(0x2f6fb3), high=new T.Color(0xe8b25e);
  for(let i=0;i<=US;i++){
    const x=XMIN+(XMAX-XMIN)*i/US, y=f(x);
    const t=Math.min(1,Math.max(0,(y+5)/12));
    const cc=low.clone().lerp(high,t);
    for(let j=0;j<=VS;j++){ p.setY(k,y); col.setXYZ(k,cc.r,cc.g,cc.b); k++; }
  }
  p.needsUpdate=true; col.needsUpdate=true;
  surfaceMesh.geometry.computeVertexNormals();
}
function curvePoints(fn){
  const pts=[];
  for(let i=0;i<=80;i++){ const x=XMIN+(XMAX-XMIN)*i/80; pts.push(new T.Vector3(x,fn(x),0)); }
  return pts;
}
function makeTube(points,color,radius,opacity){
  return new T.Mesh(
    new T.TubeGeometry(new T.CatmullRomCurve3(points),120,radius,8,false),
    new T.MeshBasicMaterial({color:color,transparent:opacity<1,opacity:opacity})
  );
}
function rebuildCurve(){
  if(curveLine){scene.remove(curveLine);curveLine.geometry.dispose();}
  curveLine=makeTube(curvePoints(x=>f(x)),0xffd27f,0.045,1);
  curveLine.userData.info='金色曲线：函数在 xy 平面上的截线。点击曲线任意处可读该点坐标。';
  scene.add(curveLine);
}
function rebuildGhost(){
  if(ghostLine){scene.remove(ghostLine);ghostLine.geometry.dispose();}
  ghostLine=makeTube(curvePoints(x=>x*x),0x5fd0d8,0.03,0.6);   // 基准 y=x²
  scene.add(ghostLine);
}
function rebuildVertexTrack(){
  if(vertexTrack){scene.remove(vertexTrack);vertexTrack.geometry.dispose();}
  // 顶点轨迹：固定当前 a,c、让 b 变化，顶点 (−b/2a, c−b²/4a) 满足 y = c − a·x²
  vertexTrack=makeTube(curvePoints(x=>c-a*x*x),0xb98fe0,0.024,0.75);
  scene.add(vertexTrack);
}
function rebuildAxis(){
  if(axisLine){scene.remove(axisLine);axisLine.geometry.dispose();}
  const xv=-b/(2*a);
  const pts=[new T.Vector3(xv,-5,0),new T.Vector3(xv,11,0)];
  axisLine=new T.Line(new T.BufferGeometry().setFromPoints(pts),
    new T.LineDashedMaterial({color:0x7fa894,dashSize:0.22,gapSize:0.16}));
  axisLine.computeLineDistances();
  scene.add(axisLine);
}
function rebuildMarkers(){
  const xv=-b/(2*a), yv=(4*a*c-b*b)/(4*a);
  vertexDot.position.set(xv,yv,0);
  vertexDot.userData.info='顶点 ('+xv.toFixed(2)+', '+yv.toFixed(2)+')，由 x=−b/2a、y=(4ac−b²)/4a 算出。';
  cDot.position.set(0,c,0);
  cDot.userData.info='与 y 轴交点 (0, '+c.toFixed(2)+')，因为 f(0)=c。';
  rootDots.forEach(d=>{scene.remove(d);d.geometry.dispose();});
  rootDots=[];
  const D=b*b-4*a*c;
  let xs=[];
  if(D>1e-9){ const s=Math.sqrt(D); xs=[(-b-s)/(2*a),(-b+s)/(2*a)]; }
  else if(Math.abs(D)<=1e-9){ xs=[-b/(2*a)]; }
  xs.forEach(x=>{
    const d=new T.Mesh(new T.SphereGeometry(0.14,18,14),new T.MeshBasicMaterial({color:0xe8705c}));
    d.position.set(x,0,0);
    d.userData.info='与 x 轴交点 ('+x.toFixed(2)+', 0)，由 x=(−b±√Δ)/2a 算出。';
    scene.add(d); rootDots.push(d);
  });
}
function rebuildPickables(){
  pickables=[curveLine,vertexDot,cDot].concat(rootDots).filter(Boolean);
}

/* ---------- 直接操作：拾取代理 + hover 高亮 + 拖拽反算 ---------- */
// 小球本身半径只有 0.13~0.16，鼠标稍偏就点不到。套一个全透明大球做拾取代理，
// 命中面积放大数倍，视觉上不变。
function addProxy(mesh,r){
  const p=new T.Mesh(new T.SphereGeometry(r,14,10),
    new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,depthTest:false}));
  p.userData.proxyFor=mesh;
  mesh.add(p);
  return p;
}
function rebuildProxies(){
  proxies=[];
  [vertexDot,cDot].forEach(m=>{
    if(m && !m.children.length) addProxy(m,0.44);
    if(m && m.children.length) proxies.push(m.children[0]);
  });
  rootDots.forEach(d=>{ addProxy(d,0.36); proxies.push(d.children[0]); });
}
function pickAt(x,y){
  const rc=new T.Raycaster(),m=new T.Vector2();
  m.x=(x/innerWidth)*2-1; m.y=-(y/innerHeight)*2+1;
  rc.setFromCamera(m,camera);
  const hits=rc.intersectObjects(proxies.filter(o=>o.parent&&o.parent.visible),false);
  if(hits.length) return hits[0];
  const h2=rc.intersectObjects(pickables.filter(o=>o.visible),false);
  return h2.length?h2[0]:null;
}
function setHover(o){
  if(hovered===o) return;
  if(hovered && hovered!==curveLine) hovered.scale.setScalar(1);
  hovered=o;
  if(hovered && hovered!==curveLine) hovered.scale.setScalar(1.38);
  stage.style.cursor = hovered ? 'grab' : 'default';
}
// 屏幕坐标 → 曲线所在平面 z=0 的世界坐标
function planePoint(x,y){
  const rc=new T.Raycaster(),m=new T.Vector2();
  m.x=(x/innerWidth)*2-1; m.y=-(y/innerHeight)*2+1;
  rc.setFromCamera(m,camera);
  const p=new T.Vector3();
  return rc.ray.intersectPlane(new T.Plane(new T.Vector3(0,0,1),0),p) ? p : null;
}
// 拖顶点 → 反算参数。顶点 (X,Y) 满足 X=−b/2a、Y=c−aX²，
// 保持开口 a 不变（= 平移抛物线），解出 b=−2aX、c=Y+aX²。
function dragVertex(x,y){
  const p=planePoint(x,y); if(!p) return;
  const X=Math.max(-2.6,Math.min(2.6,p.x));
  const Y=Math.max(-4.6,Math.min(9.2,p.y));
  b=Math.max(-6,Math.min(6,-2*a*X));
  c=Math.max(-6,Math.min(9,Y+a*X*X));
  if(moduleAnim){cancelAnimationFrame(moduleAnim);moduleAnim=null;}
  syncSliders(); refresh();
}
// 拖 x 轴上的交点 → 保持 a、b，改 c 让 f(X)=0，该根随手指走
function dragRoot(x,y){
  const p=planePoint(x,y); if(!p) return;
  const X=Math.max(-2.9,Math.min(2.9,p.x));
  c=Math.max(-6,Math.min(9,-a*X*X-b*X));
  if(moduleAnim){cancelAnimationFrame(moduleAnim);moduleAnim=null;}
  syncSliders(); refresh();
}

function refresh(){
  updateSurface(); rebuildCurve(); rebuildGhost(); rebuildVertexTrack();
  rebuildAxis(); rebuildMarkers(); rebuildPickables(); rebuildProxies();
  if(curModule==='roots' && deltaLabel){
    const D=b*b-4*a*c;
    updateLabel(deltaLabel,'Δ = '+D.toFixed(2)+(D>1e-9?' > 0':(Math.abs(D)<=1e-9?' = 0':' < 0')),
      D>1e-9?'#e8705c':(Math.abs(D)<=1e-9?'#ffd27f':'#9fc4ff'));
  }
  // 参数一变，3D 标注的数值和站位都要跟着走，否则会出现“图变了字没变”
  syncModuleLabels();
  if(hovered && !hovered.parent){ hovered=null; if(stage) stage.style.cursor='default'; }
  if(infoCB) infoCB(getInfo());
}

// 标注同步：数值随参数走 + 站位夹进安全区（左侧讲解栏、右上参数台都不许压字）
function syncModuleLabels(){
  if(curModule==='vertex' && labels.length>=3){
    const xv=-b/(2*a), yv=(4*a*c-b*b)/(4*a);
    const lx=Math.max(-0.9,Math.min(2.0,xv));
    const ly=Math.max(-3.2,Math.min(6.1,yv+1.0));
    labels[0].position.set(lx,5.0,0);
    updateLabel(labels[0],'对称轴 x = '+xv.toFixed(2),'#7fa894');
    labels[1].position.set(lx,ly,0);
    updateLabel(labels[1],'顶点 ('+xv.toFixed(2)+', '+yv.toFixed(2)+')','#ffd27f');
  }
  if(curModule==='param' && labels.length>=2){
    labels[1].position.set(1.1,Math.max(-3.4,Math.min(8.4,c+0.7)),0);
    updateLabel(labels[1],'纵截距 c = '+c.toFixed(2),'#ffd27f');
  }
}

function getInfo(){
  const xv=-b/(2*a), yv=(4*a*c-b*b)/(4*a), D=b*b-4*a*c;
  let roots=[];
  if(D>1e-9){ const s=Math.sqrt(D); roots=[(-b-s)/(2*a),(-b+s)/(2*a)]; }
  else if(Math.abs(D)<=1e-9){ roots=[-b/(2*a)]; }
  return {
    a:a,b:b,c:c,xv:xv,yv:yv,D:D,roots:roots,
    open:a>0?'向上':'向下', extreme:a>0?'最小值':'最大值',
    xvText:xv.toFixed(2), yvText:yv.toFixed(2), DText:D.toFixed(2),
    rootText:roots.length===0?'无交点':roots.map(v=>v.toFixed(2)).join(' 、 ')
  };
}

/* ---------- 模块场景状态机（核心） ---------- */
function syncSliders(){ if(paramCB) paramCB(a,b,c); }
function setParams(pa,pb,pc){ a=pa; b=pb; c=pc; syncSliders(); refresh(); }

function demoDelta(){
  // a=1,b=0，c 从 −1.4 扫到 +1.6：Δ=−4c 由正变负，交点两个合并成一个再消失。
  if(moduleAnim) cancelAnimationFrame(moduleAnim);
  const t0=performance.now(), dur=3400;
  function step(now){
    const p=Math.min(1,(now-t0)/dur);
    a=1; b=0; c=-1.4+3.0*p;
    syncSliders(); refresh();
    if(p<1){ moduleAnim=requestAnimationFrame(step); }
    else { moduleAnim=null; c=-0.6; syncSliders(); refresh(); }
  }
  moduleAnim=requestAnimationFrame(step);
}

const STATE = {
  intro: function(){
    surfaceMesh.material.opacity=0.58;
    ghostLine.visible=false; axisLine.visible=false; vertexDot.visible=false;
    vertexTrack.visible=false; cDot.visible=false;
    rootDots.forEach(d=>d.visible=false);
    clearLabels();
    addLabel('y = ax² + bx + c', new T.Vector3(0,5.4,0), '#ffe1a0');
  },
  param: function(){
    surfaceMesh.material.opacity=0.24;
    ghostLine.visible=true;
    axisLine.visible=false; vertexDot.visible=false; vertexTrack.visible=false;
    cDot.visible=true;
    rootDots.forEach(d=>d.visible=false);
    clearLabels();
    addLabel('基准 y = x²', new T.Vector3(-0.95,2.6,0), '#5fd0d8');
    addLabel('纵截距 c = '+c.toFixed(2), new T.Vector3(1.1,c+0.7,0), '#ffd27f');
    labels.forEach(l=>l.scale.set(1.9,0.5,1));
    syncModuleLabels();
  },
  vertex: function(){
    surfaceMesh.material.opacity=0.12;
    ghostLine.visible=false; axisLine.visible=true; vertexDot.visible=true;
    vertexTrack.visible=true; cDot.visible=false;
    rootDots.forEach(d=>d.visible=false);
    clearLabels();
    const xv=-b/(2*a), yv=(4*a*c-b*b)/(4*a);
    addLabel('对称轴 x = '+xv.toFixed(2), new T.Vector3(xv,5.0,0), '#7fa894');
    addLabel('顶点 ('+xv.toFixed(2)+', '+yv.toFixed(2)+')', new T.Vector3(xv,yv+1.0,0), '#ffd27f');
    addLabel('顶点轨迹 y = c − ax²', new T.Vector3(1.95,1.6,0), '#b98fe0');
    labels.forEach(l=>l.scale.set(1.7,0.44,1));   // 顶点视角拉得近，标注要收窄才不压到面板
    syncModuleLabels();
  },
  roots: function(){
    surfaceMesh.material.opacity=0.16;
    ghostLine.visible=false; axisLine.visible=false; vertexDot.visible=false;
    vertexTrack.visible=false; cDot.visible=false;
    clearLabels();
    const D=b*b-4*a*c;
    deltaLabel=addLabel('Δ = '+D.toFixed(2), new T.Vector3(0,1.1,0), '#e8705c');
    addLabel('x 轴', new T.Vector3(2.6,-0.45,0), '#7fa894');
    demoDelta();
  },
  quiz: function(){
    surfaceMesh.material.opacity=0.42;
    ghostLine.visible=false; axisLine.visible=false; vertexDot.visible=false;
    vertexTrack.visible=false; cDot.visible=false;
    rootDots.forEach(d=>d.visible=false);
    clearLabels();
  }
};

function applyModuleState(id){
  if(moduleAnim){ cancelAnimationFrame(moduleAnim); moduleAnim=null; }
  curModule=id;
  const v=VIEWS[id]||VIEWS.intro; Object.assign(orbit,v); applyOrbit();
  (STATE[id]||STATE.intro)();
}

/* ---------- 初始化 / 事件 ---------- */
function init(){
  stage = document.getElementById('stage');
  scene = new T.Scene(); scene.background = new T.Color(0x0b1018);
  scene.fog = new T.FogExp2(0x0b1018, 0.006);
  camera = new T.PerspectiveCamera(46, innerWidth/innerHeight, 0.1, 300);
  renderer = new T.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  stage.appendChild(renderer.domElement);

  scene.add(new T.AmbientLight(0xffffff,0.55));
  const key=new T.DirectionalLight(0xffe6c0,1.0); key.position.set(8,14,10); scene.add(key);
  const fill=new T.DirectionalLight(0x9fc4ff,0.5); fill.position.set(-10,6,-8); scene.add(fill);

  const grid=new T.GridHelper(18,18,0x5a7396,0x2a3a52); grid.position.y=-0.02; scene.add(grid);
  scene.add(new T.AxesHelper(3.4));
  const back=new T.Mesh(new T.PlaneGeometry(12,12),
    new T.MeshBasicMaterial({color:0x121c2e,transparent:true,opacity:0.5,side:T.DoubleSide}));
  back.position.set(0,3,-3.2); scene.add(back);

  surfaceMesh=makeSurface(); scene.add(surfaceMesh);
  vertexDot=new T.Mesh(new T.SphereGeometry(0.16,20,16),new T.MeshBasicMaterial({color:0xffd27f}));
  scene.add(vertexDot);
  cDot=new T.Mesh(new T.SphereGeometry(0.13,18,14),new T.MeshBasicMaterial({color:0x9fc4ff}));
  scene.add(cDot);

  refresh();
  applyModuleState('intro');
  bindEvents(); loop();
}

function bindEvents(){
  let dragging=false,lx=0,ly=0,downX=0,downY=0;
  stage.addEventListener('pointerdown',e=>{
    const hit=pickAt(e.clientX,e.clientY);
    const real=hit?(hit.object.userData.proxyFor||hit.object):null;
    // 按在顶点球或交点上 → 直接抓物体改参数；否则才转视角
    if(real===vertexDot){ dragMode='vertex'; stage.style.cursor='grabbing'; return; }
    if(real && rootDots.indexOf(real)>=0){ dragMode='root'; stage.style.cursor='grabbing'; return; }
    dragging=true;lx=e.clientX;ly=e.clientY;downX=e.clientX;downY=e.clientY;
  });
  addEventListener('pointerup',e=>{
    if(dragMode){ dragMode=null; hovered=null; stage.style.cursor='default'; return; }
    if(!dragging) return;
    dragging=false;
    if(Math.abs(e.clientX-downX)<5&&Math.abs(e.clientY-downY)<5) pick(e.clientX,e.clientY);
  });
  addEventListener('pointermove',e=>{
    if(dragMode){
      dragMode==='vertex'?dragVertex(e.clientX,e.clientY):dragRoot(e.clientX,e.clientY);
      return;
    }
    if(dragging){
      orbit.theta-=(e.clientX-lx)*0.005;
      orbit.phi=Math.min(1.52,Math.max(0.35,orbit.phi-(e.clientY-ly)*0.004));
      lx=e.clientX;ly=e.clientY;applyOrbit();
      return;
    }
    // 不拖动时才做悬浮检测：可抓的物体放大 + 光标变手型
    const hit=pickAt(e.clientX,e.clientY);
    setHover(hit?(hit.object.userData.proxyFor||hit.object):null);
  });
  stage.addEventListener('wheel',e=>{
    orbit.radius=Math.min(34,Math.max(7,orbit.radius+e.deltaY*0.02));applyOrbit();
  },{passive:true});
  addEventListener('resize',()=>{
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight);
  });
}
function pick(x,y){
  const hit=pickAt(x,y);
  if(!hit||!cardCB) return;
  const o=hit.object.userData.proxyFor||hit.object;
  if(o===curveLine){
    const px=hit.point?hit.point.x:0;
    cardCB('曲线上的点','当 x = '+px.toFixed(2)+' 时，y = f(x) = '+f(px).toFixed(2)+'。');
  } else {
    cardCB('要点解读',o.userData.info||'');
  }
}
function loop(){ requestAnimationFrame(loop); renderer.render(scene,camera); }

window.G = {
  init:init,
  setModule:function(id){ applyModuleState(id); },
  setParam:function(pa,pb,pc){
    if(moduleAnim){cancelAnimationFrame(moduleAnim);moduleAnim=null;}
    a=pa;b=pb;c=pc;refresh();
  },
  getInfo:getInfo,
  onInfo:function(fn){ infoCB=fn; },
  onParam:function(fn){ paramCB=fn; },
  onCard:function(fn){ cardCB=fn; },
  reset:function(){ Object.assign(orbit,VIEWS.intro);applyOrbit(); }
};
})();

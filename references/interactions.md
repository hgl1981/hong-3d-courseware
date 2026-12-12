# 交互规格

3D 课件的"互动"不等于"能转着看"。这里的每一节都对应一个教学动作。

---

## 1. 相机轨道（自实现，不依赖 OrbitControls）

`OrbitControls` 不在 r150 核心库内，自己写更省、更可控。

```js
const orbit = {theta:0.22, phi:1.34, radius:30, target:new THREE.Vector3(0,10,-12)};
function applyOrbit(){
  camera.position.set(
    orbit.target.x + orbit.radius*Math.sin(orbit.phi)*Math.sin(orbit.theta),
    orbit.target.y + orbit.radius*Math.cos(orbit.phi),
    orbit.target.z + orbit.radius*Math.sin(orbit.phi)*Math.cos(orbit.theta)
  );
  camera.lookAt(orbit.target);
}
let dragging=false, lx=0, ly=0;
stage.addEventListener('pointerdown', e=>{ dragging=true; lx=e.clientX; ly=e.clientY; });
addEventListener('pointerup', ()=> dragging=false);
addEventListener('pointermove', e=>{
  if(!dragging) return;
  orbit.theta -= (e.clientX-lx)*0.005;
  orbit.phi = Math.min(1.52, Math.max(0.35, orbit.phi-(e.clientY-ly)*0.004));
  lx=e.clientX; ly=e.clientY; applyOrbit();
});
stage.addEventListener('wheel', e=>{
  orbit.radius = Math.min(58, Math.max(14, orbit.radius + e.deltaY*0.02));
  applyOrbit();
}, {passive:true});
```

**视角预设**：每个教学模块切一组 `theta/phi/radius/target`，让镜头自动转到该看的地方（见第 6 节）。

---

## 2. 射线拾取（点热点 → 出知识点）

```js
const raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2();
let onPick = null;

renderer.domElement.addEventListener('click', e=>{
  if (e.clientX < 360 && innerWidth > 960) return;   // 铁律 5：排除左侧栏遮挡区
  mouse.x = (e.clientX/innerWidth)*2 - 1;
  mouse.y = -(e.clientY/innerHeight)*2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(hitTargets.filter(o=>o.parent.visible), false);
  if (hits.length && onPick) onPick(hits[0].object.userData.idx);
});
```

**要点**：
- `hitTargets` 只放可点对象（别把整个地形塞进去，性能差且误触）。
- 每个可点对象带 `userData.idx`，回调按 idx 查教学内容。
- 点击前判 UI 遮挡，否则点侧栏也触发场景。

---

## 3. 时间轴驱动（日出 / 反应过程 / 演化）

一个滑块 `t∈[0,1]` 驱动全部随时间变化的量：太阳位置、光照强度、天空色、材质、几何状态。

```js
function setPhase(t){
  t = Math.min(1, Math.max(0, t));
  sunGroup.position.set(-16+t*10, 1.5+t*13, -42+t*4);
  skyMat.uniforms.uBot.value.set(0x3d5276).lerp(new THREE.Color(0xd4633a), Math.pow(t,1.5));
  sun.intensity = 0.55 + t*0.8;
  renderer.toneMappingExposure = 1.05 + t*0.25;
  return PHASES.filter(p=>t>=p.t).pop();   // 返回当前阶段文案
}
```

**教学要点**：每个阶段配一句原文/结论，滑块到该段就显示，做到"看到的画面 = 讲的文字"。

---

## 4. 拖拽吸附（数学几何）

屏幕坐标 → 世界平面 → 物体跟随 → 靠近吸附点则 `snap`。

```js
const plane = new THREE.Plane(new THREE.Vector3(0,0,1), 0);
const pt = new THREE.Vector3();
function dragTo(e){
  mouse.x=(e.clientX/innerWidth)*2-1; mouse.y=-(e.clientY/innerHeight)*2+1;
  raycaster.setFromCamera(mouse,camera);
  if(raycaster.ray.intersectPlane(plane, pt)){
    obj.position.lerp(pt, 0.3);
    for(const s of snapPoints){                 // 距离 < 阈值就吸附
      if(obj.position.distanceTo(s.pos) < 0.15) obj.position.copy(s.pos);
    }
  }
}
```

---

## 5. 放大镜 / 探微镜（看字词、看细节）

两种实现，按需选：

| 方式 | 实现 | 适用 |
|---|---|---|
| **DOM 探微镜**（轻） | 文本切成 `<span class="w">`，`mousemove` 判 `closest('.w')`，浮层显示释义 | 文言字词、概念注释 |
| **WebGL 取景**（重） | `WebGLRenderTarget` 局部采样到镜片 mesh | 真·放大画面细节 |

```js
// DOM 探微镜
lensBox.addEventListener('mousemove', e=>{
  const w = e.target.closest('.w');
  if(!w){ tip.style.display='none'; return; }
  tip.innerHTML = `<b>${w.dataset.w}</b>${WORDS[w.dataset.w]}`;
  tip.style.display='block';
  tip.style.left = Math.min(innerWidth-290, e.clientX+18)+'px';
  tip.style.top  = Math.min(innerHeight-130, e.clientY+18)+'px';
});
```

---

## 6. 模块场景状态机（**最重要的一节**）

> 铁律 10：切模块 = 切"场景语义状态"，**不是只换镜头**。
> 用户点"顶点与对称轴""交点与判别式"，期待的是**模型本身变了**，不是相机转了个角度。
> 只改 `orbit` 的模块 = 假交互，教师一眼看穿，等于没做。

### 每个模块必须定义五类状态变化（至少命中 2 类）

| 类别 | 手段 | 举例 |
|---|---|---|
| **显隐** | `obj.visible = bool` | 顶点模块隐藏柱面、突出曲线；程序模块显示流程线隐藏金字塔 |
| **高亮** | `material.emissive` / 换色 / `opacity` | 当前知识点对应的几何体点亮，其余压暗 |
| **参数预设** | 调滑块到该知识点的典型值 | 成像规律模块把物距跳到 u=3 |
| **动画** | 时间轴 / `requestAnimationFrame` 驱动 | Δ 由正到零到负时交点合并消失；程序节点逐个点亮 |
| **3D 标注** | Sprite / CanvasTexture 文字贴在模型上 | 顶点坐标、对称轴方程、判别式值直接标在场景里 |

### 标准代码骨架

```js
// 每个模块一个状态函数；镜头预设单独放 VIEWS
const VIEWS = {
  intro:  {theta:0.30, phi:1.36, radius:18, target:new THREE.Vector3(0,1.4,0)},
  vertex: {theta:0.05, phi:1.45, radius:11, target:new THREE.Vector3(0,1.6,0)}
};
const STATE = {
  intro: ()=>{
    surface.visible = true; curve.visible = true;
    axisLine.visible = false; vertexDot.visible = false;
    ghost.visible = false; clearLabels();
  },
  vertex: ()=>{
    surface.material.opacity = 0.18;          // 显隐 + 高亮：压暗曲面
    axisLine.visible = true;                  // 显隐：亮出对称轴
    vertexDot.visible = true;
    vertexDot.material.color.set(0xffd27f);   // 高亮
    addLabel('x = −b/2a', vertexDot.position); // 3D 标注
    setParams(1, 1.5, -2);                    // 参数预设到看得清顶点的值
  },
  roots: ()=>{
    axisLine.visible = false; vertexDot.visible = false;
    rootDots.forEach(d=>d.visible=true);
    startDeltaAnimation();                    // 动画：Δ 正→0→负，交点合并消失
    addLabel('Δ = b²−4ac', new THREE.Vector3(0,0.5,0));
  }
};
let moduleAnim = null;                        // 模块级动画句柄，切换时必须清理
function applyModuleState(id){
  if (moduleAnim){ cancelAnimationFrame(moduleAnim); moduleAnim = null; }
  clearLabels();
  const v = VIEWS[id]; if(v){ Object.assign(orbit, v); applyOrbit(); }
  (STATE[id] || STATE.intro)();               // 真正让模型变化的部分
}
function setModule(id){ /* UI 层：切 tab、换文本、切面板 + 调 applyModuleState(id) */ }
```

### 验收标准（逐模块截图对比）

切到每个模块后截图，与上一模块对比，**必须至少有一项肉眼可辨的几何/颜色/标注变化**：
只换了文案或只转了镜头 → 判 FAIL，回到本节重做。

**反例（本次实战翻车）**：数学/物理/政治三份课件的旧 `setModule` 只写
`Object.assign(orbit, VIEWS[id]); applyOrbit();`——点四个 tab 模型纹丝不动，被用户当场指出。

---

## 7. 教学内容数据结构（第 2 步工作流用）

```js
const MODULES = {
  route: {
    title:'登山路线',
    html:`<h3>由南麓登</h3><p>…<span class="hl" data-g="deng">四十五里…</span></p>`,
    view:{theta:0.22, phi:1.34, radius:30}
  }
};
const GLOSS = { deng:'以确数写山路之长，极言登山之艰。' };   // 高亮词释义
const QUIZ = [{q:'…', opts:['A…','B…'], a:0, e:'解析…'}];   // 检测题
```

**内容组织原则**：3D 场景是载体，原文/知识点/检测才是主体。每个模块至少配 1 个"可动手"的交互，否则退回成 2D 课件更划算。

---

## 8. 剖面切开（生物 / 地理 / 化学装置内部）

两种路子，优先第一种（稳）：

| 方式 | 做法 | 适用 |
|---|---|---|
| **几何切口**（推荐） | `SphereGeometry(r,48,32,0,Math.PI*1.5,0,Math.PI)` 直接切掉 1/4 | 细胞、器官、地球内部 |
| **裁剪平面** | `renderer.localClippingEnabled=true` + `material.clippingPlanes=[plane]` | 需要"滑动剖切"的装置、地质剖面 |

```js
// 裁剪平面 + 滑块（切面沿 X 轴推进）
const clip = new THREE.Plane(new THREE.Vector3(-1,0,0), 2.2);   // constant 从 +2.2 推到 -2.2
mat.clippingPlanes = [clip];
slider.oninput = ()=>{
  clip.constant = 2.2 - (slider.value/100)*4.4;
  cutFace.position.x = clip.constant;      // 切面补片，跟着平面走
};
```

**关键技巧**：裁剪后模型内部是"空心"的，看到的是背面。必须**在切面位置放一块纯色面片**
（`PlaneGeometry`，颜色取内部主色）补上，否则学生看到的是穿帮的空壳。
`material.side = THREE.DoubleSide` 也要开。

---

## 9. 参数滑块（物理 / 数学 / 化学）

一个滑块 = 一个物理量，改动即**重算 + 重绘 + 更新读数**。

```js
// 滑块 → 模型参数 → 读数，三段联动
const ctl = document.getElementById('paramRange');   // <input type=range>
ctl.addEventListener('input', ()=>{
  const v = +ctl.value / 10;                 // 按需换算单位
  recompute(v);                              // 只改几何/材质，不重建场景
  readout.textContent = v.toFixed(2) + ' ' + UNIT;   // 读数必须带单位
});
```

**三条硬要求**：
1. **读数由公式算**，不是滑块位置直接显示（滑块位置是控件值，物理量要换算）。
2. **不重建几何**：改 `position/scale/rotation/attribute` 即可，`new Geometry` 每帧会卡。
3. **极值要兜底**：`k=0` 除零、`u=f` 成像于无穷远——给提示文字，别让画面炸。

---

## 10. 过程状态机（化学五步 / 物理步骤 / 历史阶段）

把"过程"写成状态数组，时间轴和"下一步"按钮共用同一套状态——**保证画面与文案永远同步**。

```js
const STEPS = [
  {t:0.0, title:'装置就位',  desc:'…', apply(){ /* 液面、颜色、气泡开关 */ }},
  {t:0.2, title:'滴加试剂',  desc:'…', apply(){}},
  {t:0.5, title:'开始反应',  desc:'…', apply(){}},
  {t:0.75,title:'现象明显',  desc:'…', apply(){}},
  {t:1.0, title:'反应结束',  desc:'…', apply(){}}
];
let cur = -1;
function gotoStep(i){
  if (i === cur || i < 0 || i >= STEPS.length) return;
  cur = i; STEPS[i].apply();
  titleEl.textContent = STEPS[i].title;
  descEl.textContent  = STEPS[i].desc;
  dots.forEach((d,k)=> d.classList.toggle('on', k <= i));
}
```

**要点**：每步的画面差异必须**肉眼可辨**（颜色、液面、气泡量、沉淀厚度至少变一项），
只是换一行文字不叫"演示"。

---

## 11. 预测 - 验算（物理 / 数学，最能提分的一种互动）

先让学生判断，再播画面验证，最后出读数——把"看动画"变成"做判断"。

```js
// 1) 抛出预测题（不给答案）
// 2) 学生点选 → 记录 → 再点"验证"
// 3) 播放 + 读数，与预测对照，给反馈
let guess = null;
opts.forEach(o=> o.onclick = ()=>{ guess = o.dataset.v; mark(o); });
verifyBtn.onclick = ()=>{
  play();                                  // 播放过程
  const real = computeReal();              // 真算出来的结果
  feedback.textContent = (guess === String(real))
    ? `✔ 判断正确，实测 ${real}`
    : `✘ 再想想：实测 ${real}，你选的是 ${guess}`;
};
```

> 这类互动最适合：摩擦力方向、成像性质（实/虚、正/倒）、函数增减、反应现象预测。
> **判分逻辑必须真算**，不能预设"标准答案"字符串。

---

## 12. 层级下钻（生物 / 地理区域 / 历史分层）

```js
// 面包屑 + 返回，始终让学生知道"我在第几层"
function pushLevel(name){ historyStack.push(curLevel); gotoLevel(name); renderCrumb(); }
function back(){ const p = historyStack.pop(); if (p) gotoLevel(p); renderCrumb(); }
```

**必须给返回入口**（面包屑可点 / 返回按钮）。学生进了细胞内部出不来，课堂就卡住了。
每层切换时相机 `radius` 要**明显变化**（如 26→14→8），否则看不出"进去了"。

---

## 13. 3D 直接操作：hover / 抓取 / 反算（**"看板"和"教具"的分水岭**）

> 这一节是全套规范里最容易被漏掉的一节。只做轨道旋转 + 点击出卡片，
> 3D 模型仍然只是"会转的挂图"——参数只能从网页滑块改，模型本身抓不住。
> 学生反馈原话：「有 3D 模型，但缺少交互，不能随着参数变化。」

合格标准：**鼠标扫过就知道哪里能抓，抓住就能拖，拖的时候数字跟着变。**

### 13.1 三件事，缺一不可

| 要素 | 漏了会怎样 | 实现 |
|---|---|---|
| **hover 反馈** | 学生根本找不到可操作点 | 放大/发光 + `cursor:grab` |
| **拾取代理** | 小球半径 0.1，偏 5px 就点不到 | 套不可见大球，命中面 ×3~4 |
| **拖拽反算** | 只能拖滑块，模型抓不动 | 屏幕点 → 平面 → 反解参数 |

### 13.2 骨架（照抄）

```js
let hovered = null, dragMode = null;          // dragMode: 'vertex' | 'root' | 'object'

// ① 拾取代理：小物体套一个全透明大球
function addProxy(mesh, r){
  const p = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10),
    new THREE.MeshBasicMaterial({ transparent:true, opacity:0, depthWrite:false, depthTest:false }));
  p.userData.proxyFor = mesh;      // 命中代理 → 反查真实对象
  mesh.add(p);
  return p;
}

function pickAt(x, y){
  const rc = new THREE.Raycaster(), m = new THREE.Vector2();
  m.x = (x/innerWidth)*2-1; m.y = -(y/innerHeight)*2+1;
  rc.setFromCamera(m, camera);
  const hit = rc.intersectObjects(proxies, false)[0]
           || rc.intersectObjects(pickables, false)[0];
  if (!hit) return null;
  return hit.object.userData.proxyFor || hit.object;   // 统一还原真实对象
}

// ② hover：pointermove 在不拖动时必须走这一支（最常见漏写）
addEventListener('pointermove', e => {
  if (dragMode) { dragTo(e); return; }               // 拖物体
  if (orbiting) { orbitMove(e); return; }            // 转视角
  setHover(pickAt(e.clientX, e.clientY));            // ← 悬浮检测
});

function setHover(o){
  if (hovered === o) return;
  if (hovered) restoreLook(hovered);
  hovered = o;
  if (hovered) emphasize(hovered);
  stage.style.cursor = hovered ? 'grab' : 'default';
}
// 单个 Mesh → hovered.scale.setScalar(1.38)
// Group（蜡烛/装置/层块）→ 改 material.emissive，**千万别缩放整个 Group**，会变形

// ③ 起手判定：pointerdown 先拾取，命中可拖物体才进 drag，否则转视角
stage.addEventListener('pointerdown', e => {
  const o = pickAt(e.clientX, e.clientY);
  if (o && isDraggable(o)) { dragMode = modeOf(o); stage.style.cursor='grabbing'; return; }
  orbiting = true; /* 记录起点 */ 
});
```

### 13.3 拖拽的两种范式（选一种，别混）

**A 改位置型**（几何拼图、层级块、器材摆放）——物体跟着走，落位判定在松手时做。

```js
function dragTo(e){
  const p = screenToPlane(e.clientX, e.clientY);   // 射线 ∩ z=0 平面
  if (p) target.position.copy(p);
}
addEventListener('pointerup', () => {
  if (Math.abs(target.position.y - homeY) < 0.22) target.position.y = homeY;  // 吸回
  else { animateBack(target, homeY); explainWhyNot(); }                       // 回弹 + 讲解
});
```

> **回弹型**天生适合"不能改但要看清楚"的知识：法律位阶、历史时序、公式结构。
> 拖得动但改不了，松手时把"为什么不能换"讲出来——比禁止拖拽的印象深。

**B 反算参数型**（数学/物理/化学，拖模型 = 改数据）——这才是"模型随知识变"。
**必须用「像素增量 → 世界单值」的增量式映射，不要用射线 ∩ 场景平面求交**（原因见 13.7）。

```js
// 按下时量一次「光轴在屏幕上的单位方向 + 每世界单位占几像素」，全程只算投影
function screenAxis(){
  camera.updateMatrixWorld();
  const a=new T.Vector3(0,0,0).project(camera), b=new T.Vector3(1,0,0).project(camera);
  const sx=(b.x-a.x)*0.5*innerWidth, sy=-(b.y-a.y)*0.5*innerHeight;  // NDC→像素
  const len=Math.hypot(sx,sy);
  return {ax:sx/len, ay:sy/len, len:len};       // len = 每世界单位多少像素
}
let drag=null;
function beginDrag(e){
  const ax=screenAxis();
  drag={u0:U, x0:e.clientX, y0:e.clientY, ax:ax.ax, ay:ax.ay, len:ax.len};
  stopAuto();                                   // 停轮播，别和手指抢参数
}
function moveDrag(e){
  if(!drag) return;
  const dx=e.clientX-drag.x0, dy=e.clientY-drag.y0;
  const along=(dx*drag.ax+dy*drag.ay)/drag.len; // 沿光轴走了几个世界单位
  queueU(drag.u0-along);                        // 增量式：永不跳变，慢拖也跟手
}

// 拖动帧率保护：指针一秒钟来 100+ 次，重建合并到每帧一次
let queuedU=null, rafQ=false;
function queueU(u){
  queuedU=u;
  if(rafQ) return;
  rafQ=true;
  requestAnimationFrame(()=>{ rafQ=false; const v=queuedU; queuedU=null; if(v!=null) setU(v); });
}
// 参数用 epsilon 去重，但状态机里显隐一变必须 force
function setU(u,force){
  u=clamp(u,0.6,7);
  if(!force && Math.abs(u-U)<0.004) return;
  U=u; syncSliders(); rebuild();
}
```

**同理可拖顶点 / 拖交点**：把上面的 `along` 换成世界坐标位移（`dx/len` 就是 x 方向位移量），
再代入反解公式（`c = −a·x² − b·x` 之类）即可，不要再走 `screenToPlane`。

### 13.7 手感：为什么"射线 ∩ 平面"会变成"拖不动"

> 这条是**真实事故**：凸透镜课件第一版用 `ray.intersectPlane(plane z=0)` 求交，
> 用户原话"物距的拖动交互不灵敏，拖不动"。

根因：相机 `phi≈1.49 rad`（几乎平视），**视线几乎与 z=0 平面平行**（掠射角只有 4~5°）。
此时 `1 px` 的鼠标位移映射到世界 x 上是**几十个单位**，物体瞬间打到 clamp 边界；
而竖直方向 1 px 的轻微抖动会让结果来回横跳。表现就是"要么不动，要么一下跳到底"。

配套的四个必须项（缺一个都还是拖不动）：

| 项 | 写法 | 不写的后果 |
|---|---|---|
| 指针捕获 | `stage.setPointerCapture(e.pointerId)` + `pointerup` 里 `releasePointerCapture` | 指针滑出画布/窗口后 `pointerup` 丢失，拖拽状态卡在 `true` |
| 接 `pointercancel` | `stage.addEventListener('pointercancel', endDrag)` | 触屏手势被判成原生平移 → 中断后再也拖不动 |
| `touch-action:none` | CSS `#stage{touch-action:none}` | 一体机/平板上手指一拖，浏览器当成滚动手势，`pointermove` 直接断 |
| 宽容拾取 | 不可见代理球半径 ≈ 物体半长，再加屏幕容差 `nearTarget(x,y,70)` | 细长物体（蜡烛、刻度杆）根本点不中，学生以为不能拖 |

**掉帧也会伪装成"拖不动"**：每个 `pointermove` 都 `rebuild()` + 4 张 canvas 标注重绘上纹理
+ `readOut.innerHTML` 整块重建，鼠标一快就掉到 20fps 以下，手感像粘住。三招：
`drawLabel()` 缓存上次文本、读数只改 `textContent`、重建走 `requestAnimationFrame` 合并。

### 13.4 三条必须做的收尾

1. **拖拽前 `stopAuto()`** —— 停掉自动轮播/演示动画，否则动画和手指抢参数。
2. **拖拽后 `syncSliders()` + `refresh()`** —— 滑块位置、右侧读数、3D 标注必须同帧更新，否则学生看到"数字和画面对不上"。
3. **重建对象后清 hover 引用** —— `refresh()` 里若重建了被 hover 的球，`hovered` 会指向已销毁对象：

```js
if (hovered && !hovered.parent) { hovered = null; stage.style.cursor = 'default'; }
```

### 13.5 UI 安全区（**踩过坑，务必算**）

3D 主体必须落在**左右两侧面板之间**的可见区，否则物体被 DOM 面板遮住，拖都拖不到。

- 先算 `像素/世界单位 ≈ 视口高 / (2 · radius · tan(fov/2))`
- 再算主体最远点相对 `orbit.target` 的偏移，确认落在 `[面板右缘, 面板左缘]` 内
- 光路/长条场景（透镜成像、地形剖面）横向跨度大，**`target` 要偏向跨度中点，`radius` 要够大**
- 反例：`u=5.5` 的凸透镜课件按 `target=(0,…)`、`radius=13` 取景，物体落在 x≈165，
  而左面板宽到 355 —— 物体全程被遮住，我做了整套拖拽却第一次验证没发现。
  **验收时必须看"被拖的物体自己有没有露出来"**，不是只看"画面有没有东西"。

### 13.6 验收（缺一不可，都要截图）

| 检查 | 合格表现 |
|---|---|
| hover 前 / hover 后两张图 | 目标物体明显变大或发光，光标变手型 |
| 拖拽后读数 | 右侧数值**变了**，且与公式算出来的值一致 |
| 拖拽后滑块 | 滑块位置跟着动（不是只有模型动） |
| 松手回弹（若有） | 物体回到原位 + 弹出解释文案 |
| UI 安全区 | 被拖的物体全程露在面板之外 |
| 3D 标注 | 拖完标注的**数字和位置都变了**，且没一个字被面板/画布裁掉 |

> 光截图"画面有东西"不算验证。**必须看到数字变化，且能被公式复核。**

---

## 14. 参数联动标注（拖完字要跟着走）

拖拽只改几何体、不改标注，是这一轮被用户抓到的第二个问题：
抛物线已经平移，"对称轴 x = 0.00"还挂在原地。做法固定成三步：

```js
// ① 一个函数管"该模块此刻的标注该写什么、站在哪"
function syncModuleLabels(){
  if(curModule==='vertex' && labels.length>=3){
    const xv=-b/(2*a), yv=(4*a*c-b*b)/(4*a);
    const lx=Math.max(-0.9,Math.min(2.0,xv));        // ② 站位夹进安全区
    labels[0].position.set(lx,5.0,0); updateLabel(labels[0],'对称轴 x = '+xv.toFixed(2));
    labels[1].position.set(lx,Math.max(-3.2,Math.min(6.1,yv+1.0)),0);
    updateLabel(labels[1],'顶点 ('+xv.toFixed(2)+', '+yv.toFixed(2)+')');
  }
}
// ③ 两处都调：参数一变（refresh）和进模块那一刻（STATE 末尾）
```

三条硬要求：

1. **数值**：凡由参数算出来的字，都要在 `refresh()` 里重画，不能只在进模块时写一次。
2. **站位**：标注中心要夹到安全区里（`lx/ly` 用 `Math.max/min` 卡边界），否则拖到一侧就钻进面板。
3. **字号**：`makeLabel()` 创建时**立刻**调用一次 `userData.draw(text,color)`，让自适应缩字生效；
   否则长句首尾会被画布裁掉（"下位法以上位法为依据…"曾两边各少一个字）。

> 自检口诀：**拖动时盯三样东西——模型、数字、标注框的边。** 三样都动，才算真联动。

---

## 15. 课堂检测 → 全屏闯关（单人 / 双人）

> 右侧栏里塞五道选择题是"作业纸"，不是互动。**点一下进全屏、能单人能双人、有比分有战报**，
> 才配得上"课堂检测"这个位置。整套实现约 250 行，全是 DOM，不依赖 3D。

### 15.1 结构（一层浮层，三个状态互斥）

```html
<div id="gameLayer">          <!-- position:fixed;inset:0;z-index:70;默认 display:none -->
  <div class="gWrap">         <!-- width:min(1040px,94vw); max-height:min(92vh,880px) -->
    <div class="gBar">标题 / 关卡进度点 / 血量·得分 / 计时条 / 退出</div>
    <div class="gLobby on">模式选择（单人 / 双人）</div>
    <div class="gPlay">选手条 + 题号 + 题干 + 选项 + 解析 + 下一关</div>
    <div class="gOver">战报（星级 或 P1 vs P2）</div>
  </div>
</div>
```

- **高度用 `max-height` + 内容定高，不要 `height:100%`**：短题会撑出一大片空场，
  观感像"没做完的页面"。卡片随内容长，`#gameLayer` 用 `align-items:center` 居中。
- **真全屏**：`document.documentElement.requestFullscreen()` 包 try/catch，
  失败（预览面板/策略限制）也无所谓——浮层本身已经铺满视口。`Esc` 与「退出」都要
  `exitFullscreen()`。
- 进全屏的**手势必须是用户点击**（点 tab / 点按钮），页面加载时自动调会被浏览器拒绝。

### 15.2 两种模式（同一套题，不同规则）

| | 单人闯关 | 双人 PK |
|---|---|---|
| 题量 | 题库取 6 题（由易到难） | 取 8 题，轮流作答各 4 题 |
| 惩罚 | 3 颗心，答错/超时扣 1，心尽即止 | 不扣心，只记正确数与累计用时 |
| 结算 | 星级 S/A/B/C 或 ✖（失败） | 正确数定胜负，平局看谁用时短 |
| 关键感受 | "我能不能全对" | "我俩谁快谁准" |

```js
const SEQ = { solo:[0,1,3,6,2,9], duo:[0,5,1,6,2,7,3,8] };  // 题库下标，别把难题全堆前面
```

### 15.3 计时（竞技性的来源，也是三个 bug 的来源）

```js
const T_LIMIT = 20;
function startTimer(){
  clearInterval(game.tick);
  game.timeLeft = T_LIMIT; game.started = Date.now();
  game.tick = setInterval(()=>{
    game.timeLeft = Math.max(0, T_LIMIT-(Date.now()-game.started)/1000);  // 用时间戳，别用 --
    paintTimer();
    if(game.timeLeft<=0.02){ clearInterval(game.tick); game.tick=null;
      if(!game.locked) answer(-1); }        // 超时按答错走同一条判定链
  },100);
}
```

- **用 `Date.now()` 差值，不要每 tick `--`**：标签页切后台时 `setInterval` 会被节流，
  递减法会算错时间。
- **`answer()` 开头必须 `if(game.locked) return;`**：超时和点击可能同帧到达。
- 得分带时间加成（`+100 + round(timeLeft*5)`），学生才会抢着答。

### 15.4 键盘兜底（一体机 / 翻页笔）

`1–4` 选答案、`Enter`/`→` 下一关、`Esc` 退出。只在这些条件下生效：

```js
addEventListener('keydown', e=>{
  if(!game.open) return;                                  // 没开游戏不吃键
  if(!gEl('gPlay').classList.contains('on')) return;      // 模式选择页/战报页不吃 1-4
  ...
});
```

### 15.5 五个必须验的点

| 检查 | 合格表现 |
|---|---|
| 单人答错 | 扣 1 心、进度点变红、正确选项亮绿、解析出现 |
| 单人超时 | 文案"时间到"、同样扣心、同样亮出正确答案 |
| 心尽 | 立刻变「查看战报」，**不是**继续往下出题 |
| 双人换人 | 选手条高亮切换、题号变"第 n 轮"、累计用时只记当前答题者 |
| 战报 | 星级/胜者、正确数、得分或双方用时、三个按钮（再来一次/换模式/退出）都能用 |

> **文案别用 emoji**（`⏱` `✔`）——楷体字体栈没有这些字形，会渲染成豆腐块。
> 用文字 + 左边框颜色表达对错，同样的信息，零风险。

# 元件库 · 全学科可复制代码

全部基于 **Three.js r150**（`assets/three.r150.min.js`），浏览器直接可用，无需构建。
每个片段独立可插拔，按场景模板挑需要的，**别整段照抄**。

> ⚠️ 版本差异（实测本包内库）：r150 **没有** `outputColorSpace` / `SRGBColorSpace`（r152 才有）。
> 写了不报错、但完全不生效，画面会偏灰。本篇统一用 `outputEncoding = THREE.sRGBEncoding`。

---

## 0. 渲染器底座（r150 正确写法）

```js
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;        // r150 用这个，不是 outputColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;                 // 剖面/切面元件需要
document.getElementById('stage').appendChild(renderer.domElement);
```

---

# 第一部分 · 通用元件（各学科共用）

## 1. 地形 / 山体（地理、语文山水）

**Grid 逐顶点高程置换**——比贴图假山真实、比导入模型轻。

```js
function heightAt(x, z){
  const ridge = Math.max(0, (20 - z) / 36);        // 0(南麓)→1(北巅)
  let h = Math.pow(ridge, 1.7) * 16;
  h += 12 * Math.exp(-((x+2)*(x+2) + (z+16)*(z+16)) / 70);   // 主峰
  h += 7  * Math.exp(-((x-9)*(x-9) + (z+20)*(z+20)) / 40);   // 次峰
  h += fbm(x*0.075+9, z*0.075-3) * 3.6 * ridge;              // 山体起伏
  return Math.max(0, h);
}

const geo = new THREE.PlaneGeometry(64, 52, 96, 96);
geo.rotateX(-Math.PI/2);
const pos = geo.attributes.position, cols = [];
for (let i=0;i<pos.count;i++){
  const x=pos.getX(i), z=pos.getZ(i), h=heightAt(x,z);
  pos.setY(i,h);
  const snow = Math.min(1, Math.max(0, (h-5)/4));            // 雪线
  const c = new THREE.Color(0x4a5464).lerp(new THREE.Color(0xf2f5fb), snow);
  cols.push(c.r,c.g,c.b);
}
geo.setAttribute('color', new THREE.Float32BufferAttribute(cols,3));
geo.computeVertexNormals();
const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
  vertexColors:true, roughness:0.94, metalness:0.02
}));
terrain.receiveShadow = terrain.castShadow = true;
```

> 想改成分层设色（地理用）→ 见第 17 节，把 `vertexColors` 的颜色换成色带。

---

## 2. 建筑 · 台基 / 柱 / 攒尖顶（亭、祠、关隘）

```js
const pav = new THREE.Group();
const stone = new THREE.MeshStandardMaterial({color:0x6d6a63, roughness:0.9});
const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.5,0.5,16), stone);
base.position.y = 0.25; pav.add(base);

const wood = new THREE.MeshStandardMaterial({color:0x7a2b22, roughness:0.7});
for (let k=0;k<4;k++){
  const a = k*Math.PI/2 + Math.PI/4;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.11,2.6,8), wood);
  col.position.set(Math.cos(a)*1.45, 1.8, Math.sin(a)*1.45);
  pav.add(col);
}
const roof = new THREE.Mesh(new THREE.ConeGeometry(2.5,1.5,4),
  new THREE.MeshStandardMaterial({color:0x2a2f3a, roughness:0.65}));
roof.position.y = 3.8; roof.rotation.y = Math.PI/4; pav.add(roof);
pav.traverse(o=>{ if(o.isMesh) o.castShadow = true; });
```

---

## 3. 松树 / 通用针叶树

```js
function addPine(x, z, s=1){
  const y = heightAt(x,z);
  const g = new THREE.Group(); g.position.set(x,y,z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06*s,0.12*s,1.3*s,6),
    new THREE.MeshStandardMaterial({color:0x3b2c22, roughness:1}));
  trunk.position.y = 0.65*s; g.add(trunk);
  const mat = new THREE.MeshStandardMaterial({color:0x243a34, roughness:0.95});
  for (let k=0;k<3;k++){
    const cr = new THREE.Mesh(new THREE.CylinderGeometry((1.1-k*0.18)*s,(1.25-k*0.18)*s,0.22*s,9), mat);
    cr.position.y = (1.2+k*0.42)*s; g.add(cr);
  }
  g.traverse(o=>{ if(o.isMesh) o.castShadow = true; });
  return g;
}
```

---

## 4. 粒子系统（雪 / 雨 / 尘 / 气泡 / 火花）

```js
const N = 420, posA = new Float32Array(N*3), sizes = new Float32Array(N);
for (let i=0;i<N;i++){
  posA[i*3]   = (Math.random()-0.5)*60;
  posA[i*3+1] = Math.random()*22 + 1;
  posA[i*3+2] = (Math.random()-0.5)*50;
  sizes[i] = 0.06 + Math.random()*0.09;
}
const pg = new THREE.BufferGeometry();
pg.setAttribute('position', new THREE.BufferAttribute(posA,3));
const snow = new THREE.Points(pg, new THREE.PointsMaterial({
  color:0xffffff, size:0.14, transparent:true, opacity:0.8,
  depthWrite:false, sizeAttenuation:true
}));
// animate: y -= dt*(1.4+sizes[i]*12)；落到底部则回顶
```

| 用途 | 改法 |
|---|---|
| 雨 | `size=0.06`、下落速度 ×3、颜色 `0xbfd4e8`、拉长用 `Points` 换 `LineSegments` |
| 尘 | `size=0.03`、极慢**上升**、`opacity 0.35` |
| 气泡 | 见第 12 节（化学专用，带上浮+回底） |
| 火花 | `color 0xffc46a`、寿命短、加 `AdditiveBlending` |

---

## 5. 天空穹顶（渐变着色器，随昼夜变色）

```js
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite:false, fog:false,
  uniforms:{ uTop:{value:new THREE.Color(0x14203c)}, uBot:{value:new THREE.Color(0x3d5276)} },
  vertexShader:`varying vec3 vP; void main(){ vP=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`varying vec3 vP; uniform vec3 uTop,uBot;
    void main(){ float h=clamp(vP.y/180.*0.5+0.5,0.,1.);
      gl_FragColor=vec4(mix(uBot,uTop,pow(h,0.7)),1.); }`
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(180,32,16), skyMat);
```

---

## 6. 三套光照方案

| 方案 | 适用 | 配置 |
|---|---|---|
| **A 烛光暖调** | 文史、案头 | `PointLight(0xff9e4f, 0.9, 0, 2)` + 半球光 0.3 + 冷色补光 |
| **B 日光自然** | 地理、生物 | `DirectionalLight(0xffe0b0, 1.15)` + `HemisphereLight(0xb9cbe8,0x2a241c,0.8)` |
| **C 中性实验光** | 理化、数学 | `DirectionalLight(0xffffff,1.0)` ×2 对侧 + `AmbientLight(0xffffff,0.5)` |

```js
// 方案 B
const hemi = new THREE.HemisphereLight(0xb9cbe8, 0x2a241c, 0.8);
const sun  = new THREE.DirectionalLight(0xffe0b0, 1.15);
sun.position.set(-18,16,10); sun.castShadow = true;
sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left=-30; sun.shadow.camera.right=30;
sun.shadow.camera.top=30;   sun.shadow.camera.bottom=-30;
scene.add(hemi, sun);

// 方案 C（实验台，无方向性阴影干扰观察）
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const k1 = new THREE.DirectionalLight(0xffffff, 1.0); k1.position.set(8,12,10);
const k2 = new THREE.DirectionalLight(0xffffff, 0.7); k2.position.set(-10,8,-8);
scene.add(k1, k2);
```

---

## 7. 文字标签（Sprite，替代 HTML 标注，随视角始终朝向镜头）

```js
function makeLabel(text, color='#ffffff'){
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(18,24,36,0.72)'; g.fillRect(0,0,512,96);
  g.font = 'bold 52px "Microsoft YaHei", sans-serif';
  g.fillStyle = color; g.textAlign='center'; g.textBaseline='middle';
  g.fillText(text, 256, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:tex, transparent:true, depthWrite:false}));
  sp.scale.set(3.2, 0.8, 1);
  return sp;
}
```

---

# 第二部分 · 化学装置元件

> 化学课件的核心不是"装置好看"，而是**过程看得见**：液面升降、颜色变化、气泡、沉淀、火焰。

## 8. 试管 / 烧杯（透明玻璃 + 可升降液面）

```js
const glassMat = new THREE.MeshPhysicalMaterial({
  color:0xdff1ff, transparent:true, opacity:0.28,
  roughness:0.08, metalness:0, side:THREE.DoubleSide, depthWrite:false
});

// 烧杯：开口圆柱 + 杯底
function makeBeaker(r=1.0, h=2.2){
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32, 1, true), glassMat);
  wall.position.y = h/2; g.add(wall);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(r, 32), glassMat);
  bottom.rotation.x = -Math.PI/2; bottom.position.y = 0.01; g.add(bottom);
  // 液体：独立 mesh，用 scale.y / position.y 控制液面
  const liqMat = new THREE.MeshPhysicalMaterial({
    color:0x9ad7ff, transparent:true, opacity:0.72, roughness:0.15, side:THREE.DoubleSide
  });
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(r*0.96, r*0.96, 1, 32, 1, true), liqMat);
  liq.userData.baseH = 1; liq.position.y = 0.5; g.add(liq);
  g.userData.liq = liq;
  return g;
}

// 液面高度：0(空) ~ 1(满杯)
function setLevel(beaker, k){
  const liq = beaker.userData.liq;
  liq.scale.y = Math.max(0.001, k);
  liq.position.y = k / 2;
}
```

```js
// 试管：圆柱壁 + 半球底（比 Lathe 更省事，形状也准）
function makeTube(r=0.32, h=2.6){
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24, 1, true), glassMat);
  wall.position.y = h/2; g.add(wall);
  const bot = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI*2, Math.PI/2, Math.PI/2), glassMat);
  g.add(bot);
  return g;
}
```

---

## 9. 液体变色（指示剂 / pH / 反应进程）

```js
// 由 t∈[0,1] 在两端颜色间过渡；用于"滴加→变色"
function setLiquidColor(mesh, fromHex, toHex, t){
  mesh.material.color.set(fromHex).lerp(new THREE.Color(toHex), Math.min(1,Math.max(0,t)));
}
```

```js
// pH 指示剂近似色带（酚酞/石蕊教学用，非精确比色）
// pH:   0    2     4     6     7     8     10    12    14
const PH_COLORS = [0xd32f2f,0xe64a19,0xf57c00,0xfbc02d,0x8bc34a,0x26a69a,0x1565c0,0x512da8,0x6a1b9a];
function phColor(ph){
  const x = Math.min(14, Math.max(0, ph)) / 2;       // 0..7 段
  const i = Math.min(PH_COLORS.length-2, Math.floor(x));
  return new THREE.Color(PH_COLORS[i]).lerp(new THREE.Color(PH_COLORS[i+1]), x - i);
}
```

> **红线**：教材里的指示剂变色范围要按教材写（酚酞 8.2–10.0 变红、石蕊 5.0–8.0 红→蓝），
> `PH_COLORS` 只是视觉近似，**界面上必须标注"颜色为示意"**，不能当比色卡结论。

---

## 10. 沉淀（固体颗粒下沉堆积）

```js
function makeSediment(r=0.9, color=0xf5f5f5){
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r*0.96, r*0.96, 0.02, 24),
    new THREE.MeshStandardMaterial({color, roughness:0.9})
  );
  m.position.y = 0.02; m.scale.y = 1;
  return m;   // 随反应进度把 scale.y 从 0.01 涨到目标高度
}
```

---

## 11. 酒精灯火焰（摆动 + 叠加发光）

```js
function makeFlame(x=0, y=0, z=0){
  const g = new THREE.Group(); g.position.set(x,y,z);
  const mat = new THREE.MeshBasicMaterial({
    color:0xffb347, transparent:true, opacity:0.85,
    blending:THREE.AdditiveBlending, depthWrite:false
  });
  const f = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 12), mat);
  f.position.y = 0.31; g.add(f);
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 10),
    new THREE.MeshBasicMaterial({color:0xffffff, transparent:true, opacity:0.9,
      blending:THREE.AdditiveBlending, depthWrite:false}));
  core.position.y = 0.17; g.add(core);
  const light = new THREE.PointLight(0xff9e4f, 1.1, 6, 2);
  light.position.y = 0.45; g.add(light);
  g.userData.flick = (t)=>{                       // animate 里调用
    const s = 1 + Math.sin(t*13)*0.07 + Math.sin(t*29)*0.04;
    f.scale.set(1, s, 1); light.intensity = 1.0 + Math.sin(t*17)*0.18;
  };
  return g;
}
```

---

## 12. 气泡（上浮 + 到底重置）

```js
function makeBubbles(count=90, rTop=0.9, yTop=1.6, color=0xffffff){
  const a = new Float32Array(count*3), spd = new Float32Array(count);
  for (let i=0;i<count;i++){
    const ang = Math.random()*Math.PI*2, rad = Math.random()*rTop*0.9;
    a[i*3] = Math.cos(ang)*rad; a[i*3+1] = Math.random()*yTop; a[i*3+2] = Math.sin(ang)*rad;
    spd[i] = 0.4 + Math.random()*0.9;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(a,3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({
    color, size:0.07, transparent:true, opacity:0.85,
    depthWrite:false, sizeAttenuation:true
  }));
  p.userData.step = (dt)=>{                        // animate 里调用
    const arr = g.attributes.position.array;
    for (let i=0;i<count;i++){
      arr[i*3+1] += dt*spd[i];
      if (arr[i*3+1] > yTop) arr[i*3+1] = 0.02;
    }
    g.attributes.position.needsUpdate = true;
  };
  return p;
}
```

---

## 13. 简易铁架台 / 导管（连接件，补齐装置整体感）

```js
function makeStand(h=3){
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({color:0x555b66, roughness:0.55, metalness:0.6});
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.6,0.12,1.0), metal);
  base.position.y = 0.06; g.add(base);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,h,12), metal);
  rod.position.set(-0.55, h/2, 0); g.add(rod);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.9,10), metal);
  arm.rotation.z = Math.PI/2; arm.position.set(-0.1, h*0.72, 0); g.add(arm);
  g.traverse(o=>{ if(o.isMesh) o.castShadow = true; });
  return g;
}

// 导管：两点间的弯管（CatmullRom 更自然）
function makePipe(points, r=0.06, color=0xcfd8e3){
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, 40, r, 10, false);
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color, roughness:0.4, metalness:0.3}));
}
```

---

# 第三部分 · 物理实验元件

> 物理课件的数值必须**能算**。下面每个元件都给出对应的物理公式，界面上的读数从公式来，不要写死。

## 14. 斜面与滑块（含摩擦）

```js
// 斜面倾角 theta，长度 L；滑块位置由牛顿第二定律解出
function makeIncline(theta=Math.PI/9, L=6, mu=0.2){
  const g = new THREE.Group();
  const tri = new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, 2.4),
    new THREE.MeshStandardMaterial({color:0x8a8f99, roughness:0.85}));
  tri.rotation.z = theta;                                  // +x 端抬高，左端为底
  tri.position.set(L/2*Math.cos(theta), L/2*Math.sin(theta), 0);
  g.add(tri);

  const block = new THREE.Mesh(new THREE.BoxGeometry(0.5,0.4,0.5),
    new THREE.MeshStandardMaterial({color:0xb3382e, roughness:0.6}));
  g.add(block);
  g.userData = {block, theta, mu, L};
  return g;
}

// 从顶端由静止下滑，t 秒下滑的距离：s = ½·g(sinθ − μcosθ)·t²（sinθ>μcosθ 才动）
function slideS(t, theta, mu, L, g0=9.8){
  const a = g0*(Math.sin(theta) - mu*Math.cos(theta));
  return a <= 0 ? 0 : Math.min(L, 0.5*a*t*t);
}
// 沿斜面放置：d = 距斜面**底端**的距离（播放时 d = L − slideS(...)）
function placeBlock(inc, d){
  const th = inc.userData.theta, b = inc.userData.block;
  b.position.set(d*Math.cos(th), d*Math.sin(th) + 0.26, 0);
  b.rotation.z = th;
}
```

---

## 15. 单摆（周期真实：T = 2π√(L/g)）

```js
function makePendulum(L=3, r=0.28, theta0=0.35){
  const g = new THREE.Group();                       // 支点在原点
  const pivot = new THREE.Mesh(new THREE.SphereGeometry(0.08,12,8),
    new THREE.MeshStandardMaterial({color:0x555b66}));
  g.add(pivot);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,L,8),
    new THREE.MeshStandardMaterial({color:0xcfd8e3}));
  arm.position.y = -L/2; g.add(arm);
  const bob = new THREE.Mesh(new THREE.SphereGeometry(r,24,16),
    new THREE.MeshStandardMaterial({color:0x2f6fb3, roughness:0.35, metalness:0.2}));
  bob.position.y = -L; bob.castShadow = true; g.add(bob);
  g.userData.swing = (t)=>{
    const w = Math.sqrt(9.8 / L);
    g.rotation.z = theta0 * Math.cos(w * t);         // 小角度近似
    arm.position.set(0, -L/2, 0); bob.position.set(0, -L, 0);
  };
  return g;
}
// 周期读数：T = 2π√(L/g)，界面显示这个值，别写死
```

> 说明：`θ₀ ≤ 10°` 才符合简谐近似。大角度摆动要用椭圆积分，**不要**声称"周期不变"。

---

## 16. 弹簧振子（周期 T = 2π√(m/k)）

```js
function makeSpring(k=12, m=0.5, A=0.6, len=2.4){
  const g = new THREE.Group();
  const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,len,10,1,true),
    new THREE.MeshStandardMaterial({color:0x9aa4b2, wireframe:true}));
  spring.position.y = -len/2; g.add(spring);
  const mass = new THREE.Mesh(new THREE.BoxGeometry(0.5,0.4,0.5),
    new THREE.MeshStandardMaterial({color:0x3f7d4f, roughness:0.6}));
  mass.position.y = -len; g.add(mass);
  g.userData.osc = (t)=>{
    const w = Math.sqrt(k/m);
    const y = -A * Math.cos(w*t);
    mass.position.y = -len + y;
    spring.scale.y = 1 + y/len;
    spring.position.y = -(len*(1 + y/len))/2;
  };
  return g;
}
```

---

## 17. 凸透镜与光路（薄透镜成像，公式真实）

```js
// 双凸透镜：Lathe 车削轮廓（r=R 处最薄、中心最厚）
function makeLens(R=0.9, t=0.26){
  const pts = [];
  const SEG = 14;
  for (let i=0;i<=SEG;i++){ const r = R*i/SEG; pts.push(new THREE.Vector2(r, -t/2*(1-(r/R)*(r/R)))); }
  for (let i=SEG;i>=0;i--){ const r = R*i/SEG; pts.push(new THREE.Vector2(r,  t/2*(1-(r/R)*(r/R)))); }
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 40),
    new THREE.MeshPhysicalMaterial({color:0xcfe8ff, transparent:true, opacity:0.42,
      roughness:0.05, metalness:0, side:THREE.DoubleSide}));
  m.rotation.z = Math.PI/2;     // Lathe 绕 Y 成轴 → 转 90° 使光轴为 x 轴，与下方光线一致
  return m;
}

// 三条特殊光线：平行光→过焦点；过光心→不偏折；过焦点→出射平行
// u=物距, h=物高, f=焦距；光轴取 x 轴，透镜在原点，物体在 x=-u
function lensRays(u, h, f){
  if (Math.abs(u - f) < 1e-4) return null;      // u=f 成像于无穷远，UI 要给提示
  const v = u*f/(u-f);                          // 像距：1/v = 1/f − 1/u
  const yImg = -h*v/u;                          // 像高（倒立为负）
  const xEnd = Math.max(2*f, v*1.2);            // 至少画到 2f，够长才看得清
  const P = (x,y)=> new THREE.Vector3(x, y, 0);
  return [
    [P(-u,h), P(0,h), P(f,0), P(xEnd, h*(1 - xEnd/f))],   // ① 平行光 → 过后焦点
    [P(-u,h), P(0,0), P(xEnd, yImg*xEnd/v)],              // ② 过光心 → 不偏折
    [P(-u,h), P(-f,0), P(0,yImg), P(xEnd, yImg)]          // ③ 过前焦点 → 出射平行
  ];
}
// 像距/放大率：v = u*f/(u-f)；m = -v/u＝像高/物高
function imageInfo(u, f){
  if (Math.abs(u - f) < 1e-4) return {v: Infinity, m: NaN, real: null};
  const v = u*f/(u-f);
  return {v, m:-v/u, real: v > 0};
}
// v<0 表示虚像：三条实线仍在透镜右侧发散，需另画**虚线反向延长**到 x=v 处交于虚像点
```

> 界面必须写出：`u>2f 倒立缩小实像`、`u=2f 等大`、`f<u<2f 倒立放大实像`、`u<f 正立放大虚像`。
> 这套结论与公式完全自洽，出现矛盾就是代码错了。

---

## 18. 电路与电流粒子

```js
// 闭合回路：圆角矩形路径，电流用小点沿路径流动
function makeCircuit(w=3, h=1.8){
  const g = new THREE.Group();
  const r = 0.35;
  const pts = [
    new THREE.Vector3(-w/2+r, h/2,0), new THREE.Vector3(w/2-r, h/2,0),
    new THREE.Vector3(w/2, h/2-r,0), new THREE.Vector3(w/2, -h/2+r,0),
    new THREE.Vector3(w/2-r, -h/2,0), new THREE.Vector3(-w/2+r, -h/2,0),
    new THREE.Vector3(-w/2, -h/2+r,0), new THREE.Vector3(-w/2, h/2-r,0)
  ];
  const path = new THREE.CatmullRomCurve3(pts, true);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 120, 0.035, 8, true),
    new THREE.MeshStandardMaterial({color:0x6d6a63, roughness:0.6})));

  const N = 40, a = new Float32Array(N*3);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(a,3));
  const dots = new THREE.Points(pg, new THREE.PointsMaterial({
    color:0xffc46a, size:0.14, transparent:true, opacity:0.95, depthWrite:false
  }));
  g.add(dots);
  g.userData.flow = (t, speed=0.12)=>{
    const arr = pg.attributes.position.array;
    for (let i=0;i<N;i++){
      const u = (i/N + t*speed) % 1, p = path.getPointAt(u);
      arr[i*3]=p.x; arr[i*3+1]=p.y; arr[i*3+2]=p.z;
    }
    pg.attributes.position.needsUpdate = true;
  };
  g.userData.path = path;
  return g;
}
```

---

## 19. 力矢量箭头（受力分析）

```js
// ArrowHelper 是核心库自带，方向/长度直接对应物理量（长度按比例尺换算）
function addForce(parent, origin, dir, mag, color, scale=0.6){
  const d = dir.clone().normalize();
  const arrow = new THREE.ArrowHelper(d, origin, mag*scale, color, 0.28, 0.16);
  parent.add(arrow);
  return arrow;
}
// 用法：重力 mg 向下、支持力 N 垂直面、摩擦力 f 沿面反向
// 长度必须按同一比例尺换算，否则学生会看出"力的大小不对"
```

---

## 20. 正弦波 / 波形叠加（声、光、交流电、简谐）

```js
function makeWave({A=0.5, k=1.3, w=2.0, len=8, seg=160, y=0, color=0x2f6fb3}={}){
  const posA = new Float32Array((seg+1)*3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posA,3));
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({color, linewidth:2}));
  line.userData.wave = (t)=>{
    for (let i=0;i<=seg;i++){
      const x = -len/2 + len*i/seg;
      posA[i*3] = x;
      posA[i*3+1] = y + A*Math.sin(k*x - w*t);
      posA[i*3+2] = 0;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return line;
}
// 叠加波：两条线各算各的再相加（y1+y2），画第三条合成波对比相位
```

---

# 第四部分 · 生物结构元件

> 生物课件最忌"结构画错"。比例可以简化，**名称、位置关系、功能描述不能错**。

## 21. 细胞剖面（切口球，免裁剪平面）

```js
// 切掉 1/4 球体，露出内部 —— 比 clippingPlanes 更稳（不依赖渲染器开关）
const cellMat = new THREE.MeshPhysicalMaterial({
  color:0xbfe6c9, transparent:true, opacity:0.42,
  roughness:0.25, metalness:0, side:THREE.DoubleSide, depthWrite:false
});
const cell = new THREE.Mesh(
  new THREE.SphereGeometry(2.2, 48, 32, 0, Math.PI*1.5, 0, Math.PI),   // phiLength=1.5π 缺口
  cellMat
);
```

```js
// 真·剖面（可滑动切开）——需 renderer.localClippingEnabled = true
const clipPlane = new THREE.Plane(new THREE.Vector3(1,0,0), 0);
cellMat.clippingPlanes = [clipPlane];
cellMat.side = THREE.DoubleSide;
// 拖动滑块改 clipPlane.constant ∈ [-2.2, 2.2] 即切面推进
```

---

## 22. 细胞器（核 / 线粒体 / 叶绿体 / 液泡 / 高尔基体）

```js
function organelle(type){
  const g = new THREE.Group();
  if (type === 'nucleus'){
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 24),
      new THREE.MeshStandardMaterial({color:0x7b5ea7, roughness:0.5})));
    const nucleolus = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16),
      new THREE.MeshStandardMaterial({color:0x4a2f6e, roughness:0.6}));
    nucleolus.position.set(0.16, 0.12, 0.1); g.add(nucleolus);      // 核仁
  }
  if (type === 'mitochondrion'){
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.7, 8, 20),
      new THREE.MeshStandardMaterial({color:0xc26a4a, roughness:0.55}));
    body.rotation.z = Math.PI/2; g.add(body);
    for (let i=0;i<4;i++){                                          // 嵴（示意）
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 20, Math.PI*1.3),
        new THREE.MeshStandardMaterial({color:0x8f4227, roughness:0.6}));
      c.position.x = -0.3 + i*0.2; c.rotation.y = Math.PI/2; g.add(c);
    }
  }
  if (type === 'chloroplast'){
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 18),
      new THREE.MeshStandardMaterial({color:0x3f8a45, roughness:0.5}));
    body.scale.set(1.5, 0.75, 1); g.add(body);
    for (let i=0;i<3;i++){                                          // 基粒（类囊体堆）
      const granum = new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,0.14,16),
        new THREE.MeshStandardMaterial({color:0x1f5c26, roughness:0.6}));
      granum.position.set(-0.16 + i*0.16, 0.02, 0); g.add(granum);
    }
  }
  if (type === 'vacuole'){
    const v = new THREE.Mesh(new THREE.SphereGeometry(0.7, 28, 20),
      new THREE.MeshPhysicalMaterial({color:0x9ad7ff, transparent:true, opacity:0.5,
        roughness:0.1, side:THREE.DoubleSide}));
    v.scale.set(1, 0.85, 1); g.add(v);
  }
  if (type === 'golgi'){
    for (let i=0;i<4;i++){
      const s = new THREE.Mesh(new THREE.TorusGeometry(0.26 - i*0.03, 0.045, 8, 24, Math.PI*1.2),
        new THREE.MeshStandardMaterial({color:0xd7a04a, roughness:0.55}));
      s.position.y = -0.1 + i*0.09; s.rotation.x = Math.PI/2; g.add(s);
    }
  }
  g.traverse(o=>{ if(o.isMesh) o.castShadow = true; });
  return g;
}
```

> 植物细胞特有：细胞壁、叶绿体、大液泡；动物细胞特有：中心体、溶酶体。
> **别把叶绿体放进动物细胞**，这是最常见的科学性错误。

---

## 23. DNA 双螺旋

```js
function makeDNA(turns=4, rise=1.0, radius=0.62){
  const g = new THREE.Group();
  const H = turns*3.4*rise;                       // 每圈 3.4 nm（按 10 bp/圈）
  const mk = (phase)=> {
    const pts = [];
    for (let i=0;i<=96;i++){
      const t = i/96, a = t*Math.PI*2*turns + phase;
      pts.push(new THREE.Vector3(Math.cos(a)*radius, t*H - H/2, Math.sin(a)*radius));
    }
    return new THREE.CatmullRomCurve3(pts);
  };
  const c1 = mk(0), c2 = mk(Math.PI);
  const mat = new THREE.MeshStandardMaterial({color:0x2f6fb3, roughness:0.45});
  g.add(new THREE.Mesh(new THREE.TubeGeometry(c1, 160, 0.07, 10, false), mat));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(c2, 160, 0.07, 10, false),
    new THREE.MeshStandardMaterial({color:0x3f8a45, roughness:0.45})));
  // 碱基对（横档）
  const rungMat = new THREE.MeshStandardMaterial({color:0xd7a04a, roughness:0.6});
  for (let i=0;i<=turns*10;i++){
    const t = i/(turns*10), p = c1.getPointAt(t), q = c2.getPointAt(t);
    const len = p.distanceTo(q);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,len,8), rungMat);
    bar.position.copy(p).add(q).multiplyScalar(0.5);
    bar.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), q.clone().sub(p).normalize());
    g.add(bar);
  }
  return g;
}
```

---

## 24. 层级下钻（整体 → 系统 → 器官 → 细胞）

```js
// 生物专用：三层模型预置，按层级显隐 + 相机推近
const LEVELS = {
  body:  {visible:['body'],  view:{theta:0.3, phi:1.3, radius:26, target:new THREE.Vector3(0,4,0)}},
  organ: {visible:['organ'], view:{theta:0.2, phi:1.35, radius:14, target:new THREE.Vector3(0,3,0)}},
  cell:  {visible:['cell'],  view:{theta:0.1, phi:1.4, radius:8,  target:new THREE.Vector3(0,2,0)}}
};
function gotoLevel(name){
  const L = LEVELS[name];
  Object.entries(groups).forEach(([k,grp])=> grp.visible = L.visible.includes(k));
  Object.assign(orbit, L.view); applyOrbit();
}
// 一定要给"返回上一层"按钮，否则学生进去出不来
```

---

# 第五部分 · 数学演示元件

## 25. 坐标系与网格

```js
const grid = new THREE.GridHelper(20, 20, 0x88a2c0, 0x30415c);
grid.position.y = -0.001;
scene.add(grid);
const axes = new THREE.AxesHelper(5);       // 红X 绿Y 蓝Z
scene.add(axes);
// 需要带刻度数字时，用第 7 节 makeLabel() 在关键刻度放 Sprite
```

---

## 26. 参数曲面（**手写**，r150 核心库没有 ParametricGeometry）

```js
function paramSurface(f, uMin, uMax, uSeg, vMin, vMax, vSeg, colorFn){
  const posA = [], idx = [], colA = [];
  for (let i=0;i<=uSeg;i++){
    const u = uMin + (uMax-uMin)*i/uSeg;
    for (let j=0;j<=vSeg;j++){
      const v = vMin + (vMax-vMin)*j/vSeg;
      const p = f(u, v);
      posA.push(p.x, p.y, p.z);
      if (colorFn){ const c = colorFn(u, v, p); colA.push(c.r, c.g, c.b); }
    }
  }
  for (let i=0;i<uSeg;i++){
    for (let j=0;j<vSeg;j++){
      const a = i*(vSeg+1)+j, b = a + (vSeg+1);
      idx.push(a, b, a+1, b, b+1, a+1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posA,3));
  if (colA.length) geo.setAttribute('color', new THREE.Float32BufferAttribute(colA,3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    vertexColors: !!colA.length, roughness:0.7, metalness:0.05,
    side:THREE.DoubleSide, wireframe:false
  }));
}

// 例：z = sin(x)·cos(y) 的曲面
const surf = paramSurface(
  (u,v)=> new THREE.Vector3(u, Math.sin(u)*Math.cos(v)*1.2, v),
  -3, 3, 60,  -3, 3, 60,
  (u,v,p)=> new THREE.Color().setHSL(0.58 + p.y*0.06, 0.6, 0.55)
);
```

> 曲面用 `DoubleSide` + `vertexColors` 后，法线要 `computeVertexNormals()`，否则明暗发死。

---

## 27. 旋转体（圆台/球冠/花瓶/容器，Lathe 通用）

```js
// 轮廓点自下而上，x=半径，y=高度；绕 Y 轴旋转成形
function lathe(profile, seg=48, color=0x8fa6c4){
  const pts = profile.map(([r,y])=> new THREE.Vector2(r, y));
  return new THREE.Mesh(new THREE.LatheGeometry(pts, seg),
    new THREE.MeshStandardMaterial({color, roughness:0.6, side:THREE.DoubleSide}));
}
// 圆锥：[[0,0],[1,0],[0,2]] 的侧面轮廓需补底边；圆台：[[r1,0],[r2,h]]
```

---

## 28. 正多面体 / 立体几何

```js
const solids = {
  tetra:  new THREE.TetrahedronGeometry(1.4),
  cube:   new THREE.BoxGeometry(1.8,1.8,1.8),
  octa:   new THREE.OctahedronGeometry(1.4),
  dodeca: new THREE.DodecahedronGeometry(1.3),
  icosa:  new THREE.IcosahedronGeometry(1.3)
};
const m = new THREE.Mesh(solids.icosa,
  new THREE.MeshStandardMaterial({color:0xc9a227, roughness:0.4, metalness:0.35, flatShading:true}));
// 棱线：new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({color:0x1b2432}))
```

---

## 29. 向量与夹角（向量运算可视化）

```js
const O = new THREE.Vector3(0,0,0);
addForce(scene, O, new THREE.Vector3(3,1,0), 1, 0x2f6fb3, 1);   // 向量 a
addForce(scene, O, new THREE.Vector3(1,3,0), 1, 0xc9a227, 1);   // 向量 b

// 夹角弧：在 a、b 张成的平面内取弧
function angleArc(a, b, r=0.9){
  const n = new THREE.Vector3().crossVectors(a,b).normalize();
  const a0 = a.clone().normalize(), pts = [];
  for (let i=0;i<=24;i++){
    const v = a0.clone().applyAxisAngle(n, (a.angleTo(b))*i/24).multiplyScalar(r);
    pts.push(v);
  }
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({color:0xff8a65}));
}
// 点积验证：a·b = |a||b|cosθ —— 界面读数请真算，别写死角度值
```

---

# 第六部分 · 数据层（地理 / 历史）

## 30. 分层设色（海拔色带，地理标配）

```js
// 中国地理教学常用分层设色（绿→黄→棕→白），阈值单位为"相对高度"
const BANDS = [
  {h:-1e9, c:0x1f7a5a},   // 平原/低地 深绿
  {h:0.18, c:0x76b852},   // 丘陵 浅绿
  {h:0.38, c:0xd9c86a},   // 高原 黄
  {h:0.60, c:0xb98a52},   // 山地 棕
  {h:0.80, c:0xf2f5fb}    // 雪线以上 白
];
function bandColor(t){                       // t = h / maxH ∈ [0,1]
  let c = new THREE.Color(BANDS[0].c);
  for (const b of BANDS){ if (t >= b.h) c = new THREE.Color(b.c); }
  return c;
}
// 把第 1 节地形颜色换成 bandColor(h/maxH) 即得分层设色
```

## 31. 航线 / 路线弧（大圆示意）

```js
function makeRouteArc(a, b, lift=3, color=0xff8a65){
  const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(lift > 0 ? a.length()*1.18 : 1);
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.035, 8, false),
    new THREE.MeshBasicMaterial({color}));
}
// 地表路线（登山、考察线）用第 1 节的 heightAt 抬升，别贴地穿模
```

## 32. 平面地图贴图（**地图数据必须合规**）

```js
function mapPlane(drawFn, w=10, h=8){
  const c = document.createElement('canvas'); c.width = 1024; c.height = 820;
  drawFn(c.getContext('2d'), c.width, c.height);      // 由调用方绘制行政边界/地形
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({map:tex, transparent:true}));
}
```

> 🔴 **中国地图红线（法律问题，不是风格问题）**：凡涉及中国国界、行政区划、南海诸岛、藏南、台湾，
> **必须使用自然资源部标准地图服务（bzdt.ch.mnr.gov.cn）的标准底图或带审图号的合规数据**，
> **严禁手绘/凭记忆近似轮廓**。无合规数据时：只用经纬网 + 文字标注"示意"，或改用示意图（剖面、等高线模型），
> 不做国界表达。涉及地图需求时优先调用合规校验能力，不确定就停下来问用户。

---

# 附录 · 5 层值噪声 fbm

```js
const P = new Uint8Array(512);
(function(){ let s=1337; const a=[...Array(256).keys()];
  for(let i=255;i>0;i--){ s=(s*16807)%2147483647; const j=s%(i+1); [a[i],a[j]]=[a[j],a[i]]; }
  for(let i=0;i<512;i++) P[i]=a[i&255];
})();
const fade=t=>t*t*t*(t*(t*6-15)+10);
const lerpN=(a,b,t)=>a+(b-a)*t;
const grad=(h,x,y)=>((h&1)?x:-x)+((h&2)?y:-y);
function noise2(x,y){
  const X=Math.floor(x)&255, Y=Math.floor(y)&255;
  x-=Math.floor(x); y-=Math.floor(y);
  const u=fade(x), v=fade(y), A=P[X]+Y, B=P[X+1]+Y;
  return lerpN(lerpN(grad(P[A],x,y),grad(P[B],x-1,y),u),
               lerpN(grad(P[A+1],x,y-1),grad(P[B+1],x-1,y-1),u), v);
}
function fbm(x,y){ let v=0,a=0.5,f=1; for(let i=0;i<5;i++){ v+=a*noise2(x*f,y*f); a*=0.5; f*=2; } return v; }
```

---

# 第七部分 · 政治与法治元件（思想政治 / 道德与法治）

> 🔴 政治课件内容红线见 `accuracy.md` 第 7 节：**只呈现教材与法律原文，不做个人政治评价**。
> 视觉上"塔尖 = 效力最高"，**千万别把法律位阶画反**。

## 33. 法律体系金字塔（效力层级）

```js
// 顺序必须是"效力从高到低"：宪法 → 法律 → 行政法规 → 地方性法规 → 规章
const LAW_TIERS = [
  {name:'宪法',       r:1.3, color:0xd9a548, note:'国家根本法，具有最高法律效力'},
  {name:'法律',       r:2.2, color:0xb8875a, note:'全国人民代表大会及其常务委员会制定'},
  {name:'行政法规',   r:3.1, color:0x8a6b4f, note:'国务院根据宪法和法律制定'},
  {name:'地方性法规', r:4.0, color:0x6b5a48, note:'省、设区的市人大及其常委会制定'},
  {name:'规章',       r:4.9, color:0x4d443a, note:'国务院部门规章与地方政府规章'}
];
function makeLawPyramid(){
  const g = new THREE.Group(), H = 0.62;
  LAW_TIERS.forEach((t, i)=>{
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(t.r*0.92, t.r, H, 4, 1),   // 四棱台，逐层放大
      new THREE.MeshStandardMaterial({color:t.color, roughness:0.78, metalness:0.06})
    );
    m.rotation.y = Math.PI/4;
    m.position.y = (LAW_TIERS.length - i - 0.5) * H;        // i=0 宪法最高，i=4 规章最低
    m.userData.tier = i; m.castShadow = true;
    g.add(m);
  });
  return g;
}
// 点击某一层 → 弹 LAW_TIERS[idx].name + note（射线拾取，userData.tier）
```

---

## 34. 宪法典籍（案头主体，可放塔顶）

```js
function makeConstitution(){
  const g = new THREE.Group();
  const cover = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 2.2),
    new THREE.MeshStandardMaterial({color:0x9e2b24, roughness:0.75, metalness:0.08}));
  cover.castShadow = true; g.add(cover);
  const pages = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.13, 2.1),
    new THREE.MeshStandardMaterial({color:0xf2e6c8, roughness:0.95}));
  pages.position.y = 0.015; g.add(pages);
  const gold = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.02, 2.22),
    new THREE.MeshStandardMaterial({color:0xd9a548, roughness:0.4, metalness:0.7}));
  gold.position.y = -0.089; g.add(gold);
  const label = makeLabel('宪法', '#ffe1a0');
  label.position.set(0, 0.62, 0); label.scale.set(1.5, 0.38, 1); g.add(label);
  return g;
}
```

---

## 35. 程序 / 流程弧（立法程序、议案流转、程序对比）

```js
// names 按流程顺序传入；节点 + 弧线 + Activate(i) 逐步点亮
function makeProcessPath(names, R=3.6){
  const g = new THREE.Group(), nodes = [];
  const pts = names.map((n, i)=>{
    const a = -Math.PI/2 + i*Math.PI*2/names.length;
    return new THREE.Vector3(Math.cos(a)*R, 0.2, Math.sin(a)*R);
  });
  names.forEach((n, i)=>{
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16),
      new THREE.MeshStandardMaterial({color:0x6b5a48, roughness:0.5}));
    s.position.copy(pts[i]); s.userData.name = n; g.add(s); nodes.push(s);
    const lab = makeLabel(n, '#f2e6c8');
    lab.position.copy(pts[i]).add(new THREE.Vector3(0, 0.78, 0));
    lab.scale.set(1.7, 0.42, 1); g.add(lab);
    const q = pts[(i+1) % pts.length];
    const mid = pts[i].clone().add(q).multiplyScalar(0.5); mid.y += 0.9;
    const curve = new THREE.QuadraticBezierCurve3(pts[i], mid, q);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.025, 6, false),
      new THREE.MeshBasicMaterial({color:0xd9a548, transparent:true, opacity:0.55})));
  });
  g.userData.nodes = nodes;
  g.userData.activate = (i)=> nodes.forEach((n, k)=>{
    n.material.color.set(k <= i ? 0xd9a548 : 0x6b5a48);
    n.material.emissive.set(k === i ? 0x664a12 : 0x000000);
  });
  return g;
}
// 配 STEPS 状态机（interactions.md §10）使用：gotoStep(i) 里同时调用 activate(i)
```

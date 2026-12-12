<p align="center">
  <img src="docs/images/hero.svg" alt="hong-3d-courseware — 一页 HTML，把知识点立起来" width="100%">
</p>

<h1 align="center">hong-3d-courseware</h1>

<p align="center">
  把任意学科的一个知识点，做成一页<strong>双击就能用、断网能跑、模型能拖</strong>的 3D 互动课件。<br>
  <sub>An Agent Skill for building offline single-file 3D interactive courseware, for any school subject.</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.5.0-d9a548" alt="version">
  <img src="https://img.shields.io/badge/Agent%20Skills-compatible-7fa894" alt="Agent Skills">
  <img src="https://img.shields.io/badge/Three.js-r150%20内嵌-5fd0d8" alt="Three.js r150">
  <img src="https://img.shields.io/badge/依赖-零第三方包-b3382e" alt="zero deps">
  <img src="https://img.shields.io/badge/license-MIT-b3382e" alt="MIT">
</p>

---

## 这是什么

一份**写给 AI 看**的制作规范，而不是一个能直接跑的软件。

把它装进 Agent（WorkBuddy / Claude Code / Codex / 豆包工作 / 任意支持 `SKILL.md` 的平台），
你说「把《凸透镜成像规律》做成 3D 课件」，Agent 就会按包里的规范走完整流程：
选场景模板 → 拼元件 → 核学科准确性 → 生成单文件 → 结构校验 → **浏览器逐模块、逐拖拽实测** → 交付。

产出永远是一个 `.html`：**650 KB 左右，Three.js 整库内嵌，`file://` 双击打开，断网可跑，不用装任何东西。**

包里不是"提示词模板"，是**十五条会让课件当场报废的铁律 + 36 节可复制代码的元件库 + 30 条真实踩坑记录**。
每一条都对应一次真实的翻车，不是凭空想出来的最佳实践。

---

## 它解决什么问题

做了几十个课件之后，真正让人放弃使用 3D 的是这三件事：

| 症状 | 教师原话 | 本包的对应解法 |
|---|---|---|
| **会转的挂图** | "点了四个标签，模型纹丝不动，就是镜头转了个角度" | 铁律 10：**切模块 = 切场景状态**，每个模块必须让模型本身发生 ≥2 类肉眼可辨的变化（显隐/高亮/参数预设/动画/3D 标注）。切换只换机位 = FAIL |
| **没有交互** | "3D 就不能互动了吗？" | 铁律 11 + 14：可操作物体必须 hover 高亮 + 拾取代理 + **直接拖拽反算参数**，拖完右侧读数、滑块、3D 标注三者同帧变 |
| **拖不动** | "物距的拖动交互不灵敏，拖不动" | 铁律 14：禁用「射线 ∩ 场景平面」求交（平视时是病态解，1px 映射几十个世界单位），改**像素增量 → 世界量**映射，配 `setPointerCapture` + `pointercancel` + `touch-action:none` |
| **讲错知识** | ——（这条最丢人） | 铁律 8 + `references/accuracy.md`：八学科红线逐项核对，画面上的数字必须由公式**真算**，不确定就标「待核/示意」，绝不编 |

第四条其实比前三条严重得多：画面粗糙只是不好看，**知识讲错是教学事故**。所以本包把"学科准确性"设为独立一步，不可跳过。

---

## 三条设计取舍

这三条决定了它和"用现成 3D 库搭个炫酷页面"的根本区别：

1. **离线优先，不是云优先。** 学校机房、内网、投影电脑，往往没有外网、装不了软件、甚至禁 U 盘。
   所以 Three.js 整库内嵌、贴图全部用 Canvas 程序化生成、零 CDN、零 `.glb` 外链。
   `file://` 双击必须能开——这是验收第一条。
2. **程序化建模，不导模型。** 山体是顶点置换 + 双高斯主峰，透镜是 Lathe 车削，火焰是着色器粒子。
   好处：包体可控（一个文件）、不怕路径丢、参数能实时改（拖一下就能重建几何）。
3. **内容优先于炫技。** 3D 是载体，知识点是主体。一个只有漂亮场景、点不出知识点的课件，
   不如一份好用的 2D 课件——这一条写在包里，用来劝退过度炫技的冲动。

---

## 能力清单

### 八学科 × 五套场景模板

| 学科 | 场景模板 | 交互重点 |
|---|---|---|
| 语文 · 历史 | 案头古卷 / 山水实景 | 原文高亮、站点定位、时间轴 |
| 地理 | 山水实景 | 地形置换、航线、昼夜光照 |
| 数学 | 几何演示 | 拖拽反算参数、交点吸附 |
| 物理 · 化学 | 实验台 | 器材拖拽、过程时间轴、读数联动 |
| 生物 | 细胞世界 | 剖面切开、层级下钻 |
| 政治 | 制度层级 | 层级下钻、制度/程序流程对比 |

### 交互能力（`references/interactions.md`，15 节）

相机轨道（自实现，无 OrbitControls 依赖）· Raycaster 拾取 + UI 安全区排除 · 热点弹窗 ·
时间轴演化 · **参数滑块 ↔ 模型双向联动** · 模块场景状态机 · 预测—验证（先答题再看结果）·
探微镜 · 剖面切开 · 层级下钻 · **3D 直接操作（hover / 抓取 / 拖拽反算）** ·
**参数联动标注（`syncModuleLabels()`）** · **全屏闯关（单人 / 双人）**

### 元件库（`references/components.md`，36 节，全是可复制代码）

地形置换 · 天空 · 三套光照 · 粒子 · 烧杯/试管 · 液体变色 · 沉淀 · 火焰 · 气泡 · 铁架台 ·
斜面 · 单摆 · 弹簧 · **凸透镜光路** · 电路 · 力矢量 · 波形 · 细胞剖面 · 细胞器 · DNA ·
坐标系 · 参数曲面 · 旋转体 · 正多面体 · 向量夹角 · 分层设色 · 航线弧 · 地图平面（**须合规底图**）·
法律金字塔 · 宪法典籍 · 流程弧 · 层级下钻算法……

---

## 三份可直接双击的示例

`examples/` 下是三个学科的完整成品 + 源码，用来验证规范不是纸上谈兵：

| 示例 | 体积 | 实测过的交互 | 文件 |
|---|---|---|---|
| **物理 · 凸透镜成像规律** | 666 KB | 拖蜡烛改物距（u 5.5→2.6，像距/放大率/成像性质同步重算）；全屏闯关单人/双人 | [打开](examples/physics-convex-lens/凸透镜成像规律3D互动课件.html) |
| **数学 · 二次函数图像与性质** | 644 KB | 拖顶点反算 b、c；拖 x 轴交点反算 c（Δ 随之变号）；对称轴/顶点标注跟着走 | [打开](examples/math-quadratic/二次函数图像与性质3D互动课件.html) |
| **政治 · 宪法是国家的根本法** | 643 KB | 拖「规章」层块向上 → 松手回弹 + 弹出「下位法不得抵触上位法」 | [打开](examples/politics-constitution/宪法是国家的根本法3D互动课件.html) |

> 打开方式：下载后用浏览器打开即可，**不需要服务器**。（本地起 `python -m http.server` 也行，非必需。）

### 真实截图

无头浏览器实拍首屏，不是设计稿（左：讲解栏 · 右：可拖参数台 · 中间：3D 场景）：

<p align="center">
  <img src="docs/images/math-quadratic.png" width="49%" alt="数学 · 二次函数：曲面 + 参数台 + 3D 标注">
  <img src="docs/images/physics-lens.png" width="49%" alt="物理 · 凸透镜：光轴 + 蜡烛 + 读数联动">
</p>

<p align="center">
  <img src="docs/images/politics-constitution.png" width="70%" alt="政治 · 宪法：法律位阶金字塔 + 层级下钻">
</p>

注意三张图共同的三件事：**左边是教学内容、右边是参数与读数、中间是 3D 场景**——不是"3D 占满屏、知识点藏在弹窗里"。
参数台里的每个数字都由公式实时算出，拖动模型时它们会跟着变。

---

## 快速开始

### 1. 装进你的 Agent

```bash
git clone https://github.com/YOUR_GITHUB_NAME/hong-3d-courseware.git
```

然后把整个目录放进平台对应的 skills 目录：

| 平台 | 放置位置 | 备注 |
|---|---|---|
| **WorkBuddy** | `~/.workbuddy/skills/hong-3d-courseware/` | 重启会话或刷新技能列表后生效 |
| **Claude Code** | `~/.claude/skills/hong-3d-courseware/` | 目录名建议与 `SKILL.md` 的 `name` 一致 |
| **Codex / 其他 CLI** | 按其 skills 约定目录 | 只要平台认 `SKILL.md` + frontmatter 即可 |
| **豆包工作 / 网页版 Agent** | 没有本地 skills 目录时，直接上传 `SKILL.md` + `references/` 全文 | 详见 `references/platform-portability.md` |
| **任意平台兜底** | 把 `SKILL.md` 全文粘进对话，说「按这份规范做」 | 会损失自动触发，但流程仍然可用 |

平台字段差异、触发匹配要点、降级写法见 [`references/platform-portability.md`](references/platform-portability.md)。

### 2. 让它做第一个课件

对 Agent 说一句就够，**不用说"用 HTML"**——触发条件已写在 frontmatter 里：

```
把《凸透镜成像规律》做成 3D 课件，要能拖蜡烛改物距
```

Agent 会先确认三件事：学科 + 篇目、教材版本（涉及原文/数据时）、交付落点。然后开跑。

### 3. 手动构建 / 校验（不想依赖 Agent 时）

```bash
# 把 _build/ 源码拼成单文件（模板 + CSS + 内嵌 Three.js + 场景 + UI）
python scripts/build.py --src examples/physics-convex-lens/_build \
                        --out /tmp/lens.html

# 结构校验：占位符残留 / script 配对 / 关键 DOM / 体积 / 外部依赖扫描
python scripts/check.py /tmp/lens.html
```

两个脚本都只依赖 **Python 3 标准库**，没有任何 pip 安装项。`check.py` 退出码：`0` 通过 / `1` 致命 / `2` 有警告。

---

## 工作流（七步，第 3、5、6 步不可跳过）

```mermaid
flowchart LR
    A["0 确认输入<br/>学科·篇目·版本·落点"] --> B["1 选模板 + 拼元件<br/>components.md"]
    B --> C["2 组织教学内容<br/>模块/原文/知识点/检测"]
    C --> D["3 过学科准确性关<br/>accuracy.md · 不许编"]
    D --> E["4 生成单文件<br/>build.py"]
    E --> F["5 结构校验<br/>check.py"]
    F --> G["6 浏览器实测<br/>逐模块 + 逐拖拽截图"]
    G --> H{"3D 模型<br/>跟着模块变了吗"}
    H -- "没变 / 只是镜头转" --> I["改 applyModuleState<br/>回到 4"]
    I --> E
    H -- "变了" --> J["7 交付<br/>写明示意项与局限"]
```

第 6 步是这个包里最有价值的部分，也是最容易被偷懒的部分。它要求：

- **逐模块截图**：切到每个模块截一张，和上一模块对比——模型必须有肉眼可辨的变化。只有机位动了 = FAIL。
- **逐拖拽实测**：每个可拖动物体真的拖一次，核对四件事：① 物体自己有没有露在面板外（UI 安全区算错时，物体整段被遮，压根拖不到）② 右侧读数变了，且能用公式复核 ③ 滑块跟着动 ④ **小幅拖动也要测**（挪 30px，读数按比例变一点点）。
- **只截"画面有东西"不算验证。**

> 这几条不是形式主义。之前有四份课件，全都通过了结构校验、截图看起来也正常，但拖拽和模块联动是坏的——因为**没人真的拖过一次**。

---

## 十五条铁律（节选）

完整版在 [`SKILL.md`](SKILL.md)，每条都带"违反后的症状"。

| # | 铁律 | 违反后的症状 |
|---|---|---|
| 1 | Three.js **必须内嵌**，禁止 CDN / `src=http` | 断网或内网 → 整页空白，`THREE is not defined` |
| 2 | 贴图一律程序化生成或 base64，禁止外链图片 | `file://` 跨域被拦 → 模型全黑 |
| 8 | **学科内容不得编造**，读数必须由公式真算 | 讲错知识点，投屏即教学事故 |
| 9 | **中国地图必须合规**：只用标准地图或带审图号数据，**严禁手绘国界** | 违法，且改都改不掉 |
| 10 | **切模块 = 切场景状态**，不能只换镜头 | 点四个标签模型纹丝不动 = 假交互 |
| 11 | 可拖物体要有 hover 反馈 + 拾取代理 + 拖拽反算 | "3D 就不能互动了吗" |
| 12 | 3D 标注要挂在参数更新链上、站位夹进安全区 | 图变了字没变（"对称轴 x = 0.00"） |
| 14 | 拖拽用**像素增量映射**，禁用射线 ∩ 平面求交 | "拖不动"，触屏一拖就断 |
| 15 | `innerHTML` 里的 `<` 必须转义 | `u>2f 时 f<v<2f` 的后半句整段消失 |

另外 30 条带「症状 / 根因 / 修法 / 教训」的踩坑记录在 [`references/pitfalls.md`](references/pitfalls.md)，
包括 `r150` 的 `outputColorSpace` 陷阱、sRGB + ACES 把橙色冲成米白、近景特写把标注放大成糊屏、
Sprite `depthTest:false` 吞字、`measureText` 没走自适应导致长句首尾各缺一个字……

---

## 目录结构

```
hong-3d-courseware/
├── SKILL.md                        # 主指令：4 条成败标准 + 15 条铁律 + 7 步工作流
├── references/
│   ├── spec.md                     # 制作规格书总纲（为什么这么做、交付必须满足什么）
│   ├── components.md               # 元件库 36 节，全可复制代码
│   ├── interactions.md             # 交互规格 15 节（含 3D 直接操作、参数联动标注、全屏闯关）
│   ├── subjects.md                 # 八学科 × 五模板 × 元件速查 + 每学科误区
│   ├── accuracy.md                 # 学科准确性核查清单（交付前必过）
│   ├── pitfalls.md                 # 30 条踩坑记录（症状/根因/修法/教训）
│   └── platform-portability.md     # 跨平台适配与字段差异
├── assets/
│   ├── template.html               # 骨架（含 4 个拼装占位符）
│   ├── style.css                   # 基准样式（已中性化 + 面板安全区修正）
│   └── three.r150.min.js           # Three.js r150，613 KB，原样内嵌
├── scripts/
│   ├── build.py                    # 确定性拼装 → 单文件
│   └── check.py                    # 结构校验（6 类检查）
├── evals/evals.json                # 25 条正负样本（触发 / 边界 / 不触发）
├── examples/                       # 三个学科的成品 + _build 源码
└── docs/
    ├── quickstart.md               # 更细的安装与上手（含一体机、翻页笔、排错表）
    ├── github-publish.md           # 想把这个仓库推上 GitHub 时看这份
    └── images/                     # 横幅（SVG）+ 三张实拍截图（PNG）
```

**约定**：源码放 `_build/`，成品单独命名，两者永远不同名——避免拿源码当成品双击（源码里全是占位符，打开是白屏）。

---

## 二次开发

| 想做什么 | 改哪里 | 注意 |
|---|---|---|
| 换视觉风格（配色 / 字体 / 面板） | `assets/style.css` 的 CSS 变量 | 改完要在**近景和远景**两种 `radius` 下各截一张图验证标注尺寸 |
| 加一个新的实验器材 / 结构 | `references/components.md` 追加一节，写**可独立运行**的片段 | 函数要有 `makeXxx(...)` 签名、不读全局状态、自带材质 |
| 加一个学科 | `references/subjects.md` 加模板映射 + `accuracy.md` 加该学科红线 | **准确性清单不能省**，这一条是给教师用的底线 |
| 换 Three.js 版本 | `assets/` 换库 + 全局搜 `outputEncoding` | r152+ 要改 `outputColorSpace`，颜色会漂移，所有示例需回归 |
| 接入自家构建流程 | `scripts/build.py` 已参数化（`--src / --out / --three`） | 也可直接 `import build`，`main()` 之外没有副作用 |

改完跑一遍 CI 等价的三条命令：

```bash
python -m py_compile scripts/build.py scripts/check.py
python scripts/build.py --src examples/physics-convex-lens/_build --out /tmp/t.html
python scripts/check.py /tmp/t.html
```

---

## 常见问题

<details>
<summary><b>打开是白屏 / 一片黑</b></summary>

九成是拿错了文件：`_build/` 里的是**源码**（含 `/*__THREE__*/` 等占位符），必须经 `build.py` 拼装后才是成品。
先跑 `python scripts/check.py <文件>`，报「占位符残留」就是这个问题。
</details>

<details>
<summary><b>文件 650 KB，会不会太大、投影电脑带不动？</b></summary>

600 KB 是 Three.js 库本身，这是「离线可用」的代价，换成 CDN 引库就回到"断网白屏"的老问题。
渲染开销主要由几何面数与粒子数决定，包里给了预算（成品 ≤ 1200 KB，单个粒子系统 ≤ 800 点），
实测机型上 60 fps。老旧一体机可关阴影、降 `pixelRatio` 到 1。
</details>

<details>
<summary><b>能改成在线版 / 部署到服务器吗？</b></summary>

能，但不推荐当默认方案。单文件的价值在于"发给老师就能用"——微信传、U 盘拷、群里发，都不丢东西。
要联网分发时建议保持单文件不动，直接扔到任意静态托管即可（它本来就是个自包含 HTML）。
</details>

<details>
<summary><b>为什么锁 Three.js r150，不升最新？</b></summary>

r152 起 color management 重写（`outputColorSpace`），r150 只认 `outputEncoding = sRGBEncoding`。
升版会让所有既有成品的配色整体漂移，需要全量回归。收益不值这个成本，故锁版并写进 `pitfalls.md`。
</details>

<details>
<summary><b>能生成中国地图吗？</b></summary>

**不能用代码手绘国界轮廓**（铁律 9，这是法律问题，不是审美问题）。
必须使用自然资源部标准地图服务或带审图号的数据，`references/components.md` 的「地图平面」元件只提供合规底图的接入位。
</details>

<details>
<summary><b>它会不会自己瞎编课文原文 / 化学式？</b></summary>

包里把这条写成铁律 8 + 独立第 3 步，并要求交付时**主动列出哪几处未核实**。
但它仍是提示词约束，不是编译器——教师上课前该核的还得核。这件事上我不打算给"绝对可靠"的承诺。
</details>

---

## 已知局限（如实说明）

- **程序化地形偏写意**，不适合需要真实地貌精度的地理课件；需要精确地形请换合规 DEM 数据。
- **人物 / 生物形态**用几何体拼，不做骨骼动画。够表达结构关系，不够"栩栩如生"。
- **移动端**可用但为横屏大屏设计，触控拖拽已适配（`touch-action` + 指针捕获），小屏文字偏挤。
- **音频**未内置，需要配乐/音效要自己加（`file://` 下自动播放会被浏览器策略拦）。
- 学科准确性靠**清单 + 自查**保障，没有自动判错机制。

---

## 路线图

- [ ] 元件库补第 37–44 节：蒸馏装置、电势线、概率树、地层剖面
- [ ] `check.py` 增加「UI 安全区越界」静态检查（把面板矩形与物体投影框做碰撞）
- [ ] 提供一个最小模板生成器：`new_courseware.py --subject 物理 --topic 单摆` 直出可运行的 `_build/`
- [ ] 交互层抽成 `engine.js`，让示例之间共享拖拽/拾取/标注代码（现在每个示例各写一份）
- [ ] 英文版参考文档

---

## 参与贡献

最受欢迎的贡献是**踩坑记录**：你用这个包做出课件、翻车了、修好了——把「症状 / 根因 / 修法」写进
[`references/pitfalls.md`](references/pitfalls.md)，比任何抽象建议都值钱。详见 [`CONTRIBUTING.md`](CONTRIBUTING.md)。

改动记录见 [`CHANGELOG.md`](CHANGELOG.md)。要把这个仓库发布到 GitHub，见 [`docs/github-publish.md`](docs/github-publish.md)。

---

## 许可

[MIT](LICENSE) © 2026 hong。示例课件同样 MIT，可自由用于课堂、公开课、校本教研与商业课件制作。

内嵌的 Three.js r150 为 MIT 许可，版权归 three.js authors，声明见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。

---

<p align="center">
  <sub>如果说这个包只教一件事，那就是：<b>先想清楚学生要动什么、动完要看哪个数字变，再去建模型。</b></sub>
</p>

/* 二次函数图像与性质 · UI 与教学内容层 */
(function(){
const MODULES = [
  {id:'intro', name:'图像建构'},
  {id:'param', name:'参数探秘'},
  {id:'vertex', name:'顶点与对称轴'},
  {id:'roots', name:'交点与判别式'},
  {id:'quiz', name:'课堂检测'}
];

const HTML = {
intro:`<h3>一、从式到形：抛物线立起来了</h3>
<p>二次函数的一般式是 <span class="hl" data-g="fn">y = ax² + bx + c</span>（a ≠ 0）。把它放进三维坐标系，会看到什么？</p>
<p class="noind">金色曲线是它在 xy 平面上的截线；半透明曲面是这条抛物线沿深度方向延展出的<span class="hl" data-g="cyl">抛物柱面</span>。</p>
<p class="quote">同一个式子，换个角度看，形状还是那条抛物线。</p>
<p class="note">◈ 切到其他模块，模型本身会变：曲面淡出、对称轴/顶点/交点依次登场。点击曲线可读该点坐标。</p>
<p class="note">◈ 鼠标扫过球体时它会放大发光——那是<b>可以直接拖</b>的，不是只能看。</p>`,

param:`<h3>二、三个参数，各管什么</h3>
<p>看画面：<span class="hl">青色是基准 y=x²</span>，金色是当前函数——两条曲线叠在一起比。</p>
<p>拖动右侧滑块，逐个观察：</p>
<p class="noind">▸ <span class="hl" data-g="a">a</span> —— 定开口方向与宽窄</p>
<p class="noind">▸ <span class="hl" data-g="b">b</span> —— 与 a 共同决定对称轴</p>
<p class="noind">▸ <span class="hl" data-g="c">c</span> —— 图像与 y 轴交点（蓝色球）的纵坐标</p>
<p class="note">a = 0 时式子退化为一次函数，课件自动把 a 置为 0.1。拖动时曲面、曲线、读数同步重算。</p>`,

vertex:`<h3>三、顶点与对称轴</h3>
<p>看画面：曲面已<span class="hl">淡化</span>，<span class="hl">绿色虚线</span>是对称轴，<span class="hl">金色球</span>是顶点，
<span class="hl">紫色曲线</span>是顶点轨迹——拖动 b，顶点就沿它滑动。</p>
<p>对称轴：<span class="hl" data-g="vx">x = −b / (2a)</span>；顶点纵坐标由 <span class="hl" data-g="top">y =(4ac − b²)/4a</span> 定。</p>
<p class="noind">a &gt; 0 时顶点是<span class="hl" data-g="min">最低点</span>；a &lt; 0 时是最高点。</p>
<p class="note">拖动 b 观察顶点沿紫色轨迹移动；画面标注随参数实时更新，读数由公式算出。</p>
<p class="note">◈ <b>直接抓住金色顶点球拖</b>——横向拖改对称轴，纵向拖改最值，b 和 c 由 b=−2aX、c=Y+aX² 反算，右侧滑块同步跟着动。</p>`,

roots:`<h3>四、与 x 轴的交点 · 判别式</h3>
<p>令 y = 0 得 ax² + bx + c = 0，根由<span class="hl" data-g="delta">判别式 Δ = b² − 4ac</span>决定。</p>
<p class="noind">▸ Δ &gt; 0：两个交点　▸ Δ = 0：一个（相切）　▸ Δ &lt; 0：无交点</p>
<p class="noind">▸ 红色球是与 x 轴的交点，画面上方实时显示 Δ 的值与符号。</p>
<p class="note">◈ 进入本模块会自动演示：固定 a=1、b=0，让 c 由负变正——你会看到<span class="hl">两个交点合并成一个，然后消失</span>，Δ 同步由正变负。演示后可直接拖滑块继续试。</p>
<p class="note">◈ <b>直接拖红色交点球沿 x 轴滑动</b>，根跟着手指走，另一个根与 Δ 同步重算。</p>`,

quiz:`<h3>五、课堂检测</h3>
<p class="noind">五道题，选完即时判分。答案与解析在右侧。</p>
<p class="note">做题时可以在脑子里先想对称轴和 Δ，再看画面验证。</p>`
};

const WORDS = {
  fn:'一般式 y=ax²+bx+c（a≠0）。a 决定开口，b 与 a 共同决定对称轴，c 是纵截距。',
  cyl:'抛物柱面：一条抛物线沿与它共面的某条直线平移所形成的曲面，截线仍是抛物线。',
  a:'a>0 开口向上，a<0 开口向下；|a| 越大开口越窄。a 不能为 0。',
  b:'b 与 a 共同决定对称轴 x=−b/(2a)。只改 b 时，顶点沿水平方向移动。',
  c:'c 是图像与 y 轴交点的纵坐标，因为 f(0)=c。',
  vx:'对称轴 x=−b/(2a)。顶点一定落在这条直线上。',
  top:'顶点坐标 (−b/2a, (4ac−b²)/4a)。这个点由两个公式算出，不是估计值。',
  min:'开口向上时顶点是最小值点；开口向下时是最大值点。',
  delta:'判别式 Δ=b²−4ac。Δ>0 两个实根，Δ=0 一个实根，Δ<0 没有实根。'
};

const QUIZ = [
  {q:'抛物线 y = 2x² − 4x + 1 的对称轴是：',
   opts:['A. x = 1','B. x = −1','C. x = 2','D. x = −2'], a:0,
   e:'对称轴 x=−b/2a=−(−4)/(2×2)=1。故选 A。'},
  {q:'抛物线 y = −x² + 2x + 3 的开口方向与顶点坐标分别是：',
   opts:['A. 向上，(1, 4)','B. 向下，(1, 4)','C. 向下，(−1, 4)','D. 向上，(1, −4)'], a:1,
   e:'a=−1<0，开口向下；x=−2/(2×−1)=1，y=−1+2+3=4，顶点(1,4)。故选 B。'},
  {q:'若二次函数对应方程的判别式 Δ < 0，则图像与 x 轴：',
   opts:['A. 有两个交点','B. 有一个交点','C. 没有交点','D. 有一个或两个交点'], a:2,
   e:'Δ<0 时方程无实数根，图像与 x 轴没有交点。故选 C。'},
  {q:'抛物线 y = x² − 2x − 3 与 x 轴交点的横坐标是：',
   opts:['A. −1 和 3','B. 1 和 −3','C. 3 和 1','D. −3 和 −1'], a:0,
   e:'令 y=0：x²−2x−3=(x−3)(x+1)=0，得 x=3 或 x=−1。故选 A。'},
  {q:'当 a > 0 时，顶点对应的函数值是抛物线的：',
   opts:['A. 最大值','B. 最小值','C. 既不是最大值也不是最小值','D. 无法确定'], a:1,
   e:'a>0 开口向上，图像从顶点向两侧上升，顶点是最低点，对应最小值。故选 B。'}
];

let cur = 0, chosen = {}, score = 0;

function $(id){ return document.getElementById(id); }

function buildTabs(){
  $('tabs').innerHTML = MODULES.map((m,i)=>
    `<div class="tab${i===0?' active':''}" data-i="${i}">${m.name}</div>`).join('');
  document.querySelectorAll('.tab').forEach(t=>{
    t.onclick = ()=> setModule(+t.dataset.i);
  });
}

function buildParamPanel(){
  const p = $('sunPanel');
  p.innerHTML = `<h4>参 数 · 控 制 台</h4>
    <div class="pctl"><label>a 开口</label><input type="range" id="rgA" min="-10" max="10" value="10" step="1"><span id="vA">1.0</span></div>
    <div class="pctl"><label>b 对称轴</label><input type="range" id="rgB" min="-60" max="60" value="0" step="1"><span id="vB">0.0</span></div>
    <div class="pctl"><label>c 纵截距</label><input type="range" id="rgC" min="-60" max="90" value="0" step="1"><span id="vC">0.0</span></div>
    <div id="readOut"></div>`;
  ['A','B','C'].forEach(k=>{
    $('rg'+k).addEventListener('input', applyParams);
  });
  applyParams();
}

function applyParams(){
  let a = +$('rgA').value/10, b = +$('rgB').value/10, c = +$('rgC').value/10;
  if (Math.abs(a) < 1e-9){ a = 0.1; $('rgA').value = 1; }
  $('vA').textContent = a.toFixed(1);
  $('vB').textContent = b.toFixed(1);
  $('vC').textContent = c.toFixed(1);
  G.setParam(a,b,c);
  const i = G.getInfo();
  $('readOut').innerHTML = `
    <div class="ro"><span>开口方向</span><b>${i.open}</b></div>
    <div class="ro"><span>对称轴</span><b>x = ${i.xvText}</b></div>
    <div class="ro"><span>顶点坐标</span><b>(${i.xvText}, ${i.yvText})</b></div>
    <div class="ro"><span>最值类型</span><b>${i.extreme} ${i.yvText}</b></div>
    <div class="ro"><span>判别式 Δ</span><b>${i.DText}</b></div>
    <div class="ro"><span>x 轴交点</span><b>${i.rootText}</b></div>`;
}

function buildLens(){
  $('lensWrap').querySelector('.tip').textContent = '◈ 概念速查 · 悬停词条看释义';
  $('lensText').innerHTML =
    `悬停看释义：<span class="w" data-w="a">a</span> · `+
    `<span class="w" data-w="b">b</span> · `+
    `<span class="w" data-w="c">c</span> · `+
    `<span class="w" data-w="delta">Δ 判别式</span> · `+
    `<span class="w" data-w="vx">对称轴</span> · `+
    `<span class="w" data-w="top">顶点</span>`;
  $('lensText').addEventListener('mousemove', e=>{
    const w = e.target.closest('.w');
    if (!w){ $('lensTip').style.display='none'; return; }
    $('lensTip').innerHTML = `<b>${w.textContent}</b>${WORDS[w.dataset.w]||''}`;
    $('lensTip').style.display = 'block';
    $('lensTip').style.left = Math.min(innerWidth-290, e.clientX+18)+'px';
    $('lensTip').style.top  = Math.min(innerHeight-130, e.clientY+18)+'px';
  });
  $('lensText').addEventListener('mouseleave', ()=> $('lensTip').style.display='none');
}

function buildQuiz(){
  const wrap = $('quizWrap');
  wrap.innerHTML = `<h4>课 堂 检 测</h4>` +
    QUIZ.map((q,i)=>`<div class="quiz" data-i="${i}">
      <div class="q"><b>${i+1}.</b> ${q.q}</div>
      <div class="opts">${q.opts.map((o,k)=>`<div class="opt" data-k="${k}">${o}</div>`).join('')}</div>
      <div class="exp"></div></div>`).join('') +
    `<div id="quizScore"></div>`;
  wrap.querySelectorAll('.quiz').forEach(z=>{
    const i = +z.dataset.i;
    z.querySelectorAll('.opt').forEach(o=>{
      o.onclick = ()=>{
        if (chosen[i] !== undefined) return;
        chosen[i] = +o.dataset.k;
        z.querySelectorAll('.opt').forEach(x=>x.classList.remove('sel'));
        o.classList.add('sel');
        const right = chosen[i] === QUIZ[i].a;
        z.querySelectorAll('.opt')[QUIZ[i].a].classList.add(right?'right':'wrong');
        if(!right) o.classList.add('wrong');
        z.querySelector('.exp').textContent = QUIZ[i].e;
        z.querySelector('.exp').classList.add('on');
        score = Object.keys(chosen).filter(k=>chosen[k]===QUIZ[k].a).length;
        $('quizScore').textContent = `已答 ${Object.keys(chosen).length}/${QUIZ.length} 题 · 正确 ${score} 题`;
      };
    });
  });
}

function setModule(i){
  cur = (i + MODULES.length) % MODULES.length;
  document.querySelectorAll('.tab').forEach((t,k)=> t.classList.toggle('active', k===cur));
  $('textBody').innerHTML = HTML[MODULES[cur].id];
  $('stationCard').classList.remove('on');   // 换模块时收起上一模块的说明卡
  G.setModule(MODULES[cur].id);
  const isQuiz = MODULES[cur].id === 'quiz';
  $('sunPanel').classList.toggle('on', !isQuiz);
  $('lensWrap').classList.toggle('on', !isQuiz);
  $('quizWrap').classList.toggle('on', isQuiz);
}

// Δ 动画等场景侧改参数时，反向同步滑块与读数（避免读数与画面脱节）
function syncFromScene(pa,pb,pc){
  if (!$('rgA')) return;
  $('rgA').value=Math.round(pa*10); $('rgB').value=Math.round(pb*10); $('rgC').value=Math.round(pc*10);
  $('vA').textContent=pa.toFixed(1); $('vB').textContent=pb.toFixed(1); $('vC').textContent=pc.toFixed(1);
  const i=G.getInfo();
  if($('readOut')) $('readOut').innerHTML = `
    <div class="ro"><span>开口方向</span><b>${i.open}</b></div>
    <div class="ro"><span>对称轴</span><b>x = ${i.xvText}</b></div>
    <div class="ro"><span>顶点坐标</span><b>(${i.xvText}, ${i.yvText})</b></div>
    <div class="ro"><span>最值类型</span><b>${i.extreme} ${i.yvText}</b></div>
    <div class="ro"><span>判别式 Δ</span><b>${i.DText}</b></div>
    <div class="ro"><span>x 轴交点</span><b>${i.rootText}</b></div>`;
}

function init(){
  $('brand').querySelector('h1').innerHTML = '二次函数图像与性质 <em>·</em> 3D 互动';
  $('brand').querySelector('small').textContent = '数学 · 二次函数   |   参数改变，图像跟着变';
  G.onInfo(function(){ /* 读数在 applyParams / syncFromScene 里直接取 */ });
  G.onParam(syncFromScene);
  G.onCard(function(title, desc){
    $('cardTitle').textContent = title;
    $('cardDesc').innerHTML = `<p>${desc}</p>`;
    $('stationCard').classList.add('on');
  });
  $('stationCard').querySelector('.x').onclick = ()=> $('stationCard').classList.remove('on');
  G.init();
  buildTabs(); buildParamPanel(); buildLens(); buildQuiz(); setModule(0);
  $('btnPrev').onclick = ()=> setModule(cur-1);
  $('btnNext').onclick = ()=> setModule(cur+1);
  $('btnReset').onclick = ()=> G.reset();
  setTimeout(()=> $('loading').classList.add('done'), 480);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();

/* 凸透镜成像规律 · UI 与教学内容层 */
(function(){
const MODULES = [
  {id:'intro', name:'认识装置'},
  {id:'lab', name:'物距实验'},
  {id:'rules', name:'成像规律表'},
  {id:'predict', name:'预测与验证'},
  {id:'quiz', name:'闯关挑战'}
];

const HTML = {
intro:`<h3>一、认识装置：一条轴，三个点</h3>
<p>主光轴上，<span class="hl" data-g="focus">焦点 F</span> 到<span class="hl" data-g="optical">光心 O</span>的距离叫<span class="hl" data-g="fl">焦距 f</span>。本课件设 f = 2（格）。</p>
<p class="noind">图中黄色是光线，橙色是物体（蜡烛），从左向右传播：</p>
<p class="quote">① 平行主轴 → 过另一侧焦点<br>② 过光心 → 方向不变<br>③ 过焦点 → 出射平行主轴</p>
<p class="note">◈ 点击透镜可看它的作用；拖动旋转视角，滚轮缩放。</p>
<p class="note">◈ 鼠标移到<b>蜡烛</b>上它会发光——那是可以<b>直接抓着沿光轴拖</b>的，物距、像的位置和大小会跟着手指走。</p>`,

lab:`<h3>二、动手实验：改变物距</h3>
<p>拖动右侧滑块改变物距 u，画面里的光线、像的位置和大小会一起变。</p>
<p class="noind">橙色蜡烛是物体，红色是<span class="hl" data-g="real">实像</span>，蓝紫色虚线像是<span class="hl" data-g="virtual">虚像</span>。</p>
<p class="quote">u &gt; 2f → 倒立缩小实像（照相机）<br>f &lt; u &lt; 2f → 倒立放大实像（投影仪）<br>u &lt; f → 正立放大虚像（放大镜）</p>
<p class="note">注意 u = f 时折射光平行射出，不成像——滑块经过 f 附近时读数会跳变，这是真实的物理现象。</p>`,

rules:`<h3>三、五种情况，一张表记牢</h3>
<p class="noind"><span class="hl">进入本模块自动轮播</span>五种成像情况，画面里的物体、光线、像与标注同步变化：</p>
<div class="rules">
  <div class="rule" data-u="5.5"><b>u &gt; 2f</b><span>倒立 · 缩小 · 实像</span><i>照相机</i></div>
  <div class="rule" data-u="4"><b>u = 2f</b><span>倒立 · 等大 · 实像</span><i>测焦距</i></div>
  <div class="rule" data-u="3"><b>f &lt; u &lt; 2f</b><span>倒立 · 放大 · 实像</span><i>投影仪</i></div>
  <div class="rule" data-u="2"><b>u = f</b><span>不成像（平行光）</span><i>探照灯</i></div>
  <div class="rule" data-u="1.2"><b>u &lt; f</b><span>正立 · 放大 · 虚像</span><i>放大镜</i></div>
</div>
<p class="note">记忆口诀：<b>一焦分虚实，二焦分大小；实像异侧倒，虚像同侧正。</b></p>`,

predict:`<h3>四、先预测，再看答案</h3>
<p>物体已放在 u = 3 处（f = 2，所以 f &lt; u &lt; 2f）。<span class="hl">此时光路和像都被藏起来了</span>，先自己判断：</p>
<div class="predopts">
  <div class="pred" data-v="0">A. 倒立缩小实像</div>
  <div class="pred" data-v="1">B. 倒立放大实像</div>
  <div class="pred" data-v="2">C. 正立放大虚像</div>
  <div class="pred" data-v="3">D. 不成像</div>
</div>
<p class="noind"><button class="btn pri" id="btnVerify" style="margin-top:12px">验证我的判断</button></p>
<p class="note" id="predFeedback">选择后再点验证。读数由薄透镜公式算出，不是预设答案。</p>`,

quiz:`<h3>五、闯关挑战</h3>
<p class="noind">点顶部「闯关挑战」或右侧按钮，<span class="hl">直接进入全屏闯关</span>，即时判分。</p>
<p class="quote">单人闯关：3 颗心闯 6 关，答错扣心<br>双人 PK：同一台设备轮流作答 8 轮，各 4 题</p>
<p class="note">每题限时 20 秒，答得快有额外加时得分。键盘 1–4 选答案、Enter 进下一关，一体机也能玩。</p>`
};

const WORDS = {
  focus:'焦点 F：平行于主光轴的光线经凸透镜折射后会聚的点。两侧各有一个焦点。',
  optical:'光心 O：透镜的中心点。通过光心的光线传播方向不变。',
  fl:'焦距 f：焦点到光心的距离。本课件 f=2 个场景单位；2f 处是二倍焦距点。',
  real:'实像：实际光线会聚形成，能呈现在光屏上。凸透镜成实像时物体与像在透镜两侧，且倒立。',
  virtual:'虚像：实际光线的反向延长线相交形成，不能用光屏承接。u<f 时凸透镜成正立放大的虚像，与物同侧。',
  m:'放大率 m = −v/u。|m|>1 放大，|m|<1 缩小；负号表示倒立。'
};

/* 闯关题库：题序按难度排，单人取 6 题、双人取 8 题（见 SEQ） */
const BANK = [
  {q:'当物距 u > 2f 时，凸透镜成的是：',
   opts:['倒立缩小实像','倒立放大实像','正立放大虚像','不成像'], a:0,
   e:'u>2f 时像距 f<v<2f，成倒立、缩小的实像，应用是照相机。'},
  {q:'投影仪（幻灯机）利用的成像情况是：',
   opts:['u > 2f','u = 2f','f < u < 2f','u < f'], a:2,
   e:'f<u<2f 时成倒立放大的实像，正是投影仪的原理。'},
  {q:'物体放在凸透镜的焦点上（u = f）时：',
   opts:['成放大实像','成缩小实像','不成像','成放大虚像'], a:2,
   e:'u=f 时折射光平行射出，既不会聚也不能反向延长相交，因此不成像。'},
  {q:'用放大镜看物体时，物体应放在：',
   opts:['u > 2f 处','u = 2f 处','f < u < 2f 处','u < f 处'], a:3,
   e:'u<f 时成正立、放大的虚像，与物在同侧，这就是放大镜。'},
  {q:'【拓展】已知焦距 f = 2 cm，物距 u = 6 cm，像距 v 约为：',
   opts:['1 cm','2 cm','3 cm','4 cm'], a:2,
   e:'由 1/f = 1/u + 1/v：1/2 = 1/6 + 1/v，得 1/v = 1/3，v = 3 cm。'},
  {q:'凸透镜成实像时，把物体向透镜靠近（仍在 2f 之外），像会：',
   opts:['靠近透镜、变大','远离透镜、变大','靠近透镜、变小','远离透镜、变小'], a:1,
   e:'u>2f 时 v 在 f~2f 之间；u 减小则 v 增大（像远离透镜），|m|=v/u 也增大（像变大）。'},
  {q:'用光屏承接不到像，说明这个像是：',
   opts:['实像','虚像','等大像','放大像'], a:1,
   e:'虚像由折射光的反向延长线相交而成，不是实际光线会聚，所以光屏接不到。'},
  {q:'凸透镜焦距 f = 10 cm，物体放在离透镜 15 cm 处，成的像是：',
   opts:['倒立缩小实像','倒立放大实像','正立放大虚像','不成像'], a:1,
   e:'f<u=15cm<2f=20cm，成倒立放大的实像（投影仪）。'},
  {q:'“一焦分虚实”指的是：',
   opts:['u>f 成实像，u<f 成虚像','u>2f 成实像，u<2f 成虚像','u=f 时像最大','焦距越大像越实'], a:0,
   e:'焦点是虚实分界：u>f 成实像，u<f 成虚像，u=f 不成像。'},
  {q:'【拓展】物体从很远处逐渐移向凸透镜的焦点，像的大小变化是：',
   opts:['一直变小','先变小后变大','一直变大','先变大后变小'], a:2,
   e:'|m| = f/(u−f)，u 从 ∞ 减小到 f 的过程中单调增大，像一直变大，到 u=f 时不成像。'}
];

let cur = 0, guess = null;

function $(id){ return document.getElementById(id); }

function buildTabs(){
  $('tabs').innerHTML = MODULES.map((m,i)=>
    `<div class="tab${i===0?' active':''}" data-i="${i}">${m.name}</div>`).join('');
  document.querySelectorAll('.tab').forEach(t=> t.onclick=()=> setModule(+t.dataset.i));
}

function buildParamPanel(){
  $('sunPanel').innerHTML = `<h4>物 距 · 控 制 台</h4>
    <div class="pctl"><label>物距 u</label><input type="range" id="rgU" min="6" max="70" value="50" step="1"><span id="vU">5.0</span></div>
    <div id="readOut">
      <div class="ro"><span>焦距 f</span><b id="roF">2.0</b></div>
      <div class="ro"><span>像距 v</span><b id="roV">—</b></div>
      <div class="ro"><span>放大率 |m|</span><b id="roM">—</b></div>
      <div class="ro"><span>像的性质</span><b id="roT">—</b></div>
      <div class="ro"><span>虚实</span><b id="roR">—</b></div>
      <div class="ro"><span>对应应用</span><b id="roU">—</b></div>
    </div>`;
  $('rgU').addEventListener('input', applyU);
  applyU(5.0);
}

// 读数只改 textContent，不重写 innerHTML：拖拽时每帧重建 30 个节点会直接掉帧
function paintRead(){
  const i = G.getInfo();
  const s = (id,v)=>{ const n=$(id); if(n && n.textContent!==v) n.textContent=v; };
  s('roV', i.vText); s('roM', i.mText); s('roT', i.type+i.size+'像');
  s('roR', i.real?'实像':'虚像'); s('roU', i.usage);
}

function applyU(u){
  if (u === undefined) u = +$('rgU').value/10;
  else $('rgU').value = Math.round(u*10);
  $('vU').textContent = u.toFixed(1);
  G.setU(u, true);      // 手动指定物距，必须重建（force）
  paintRead();
}

function buildLens(){
  $('lensWrap').querySelector('.tip').textContent = '◈ 概念速查 · 悬停词条看释义';
  $('lensText').innerHTML =
    `悬停看释义：<span class="w" data-w="focus">焦点</span> · `+
    `<span class="w" data-w="optical">光心</span> · `+
    `<span class="w" data-w="fl">焦距</span> · `+
    `<span class="w" data-w="real">实像</span> · `+
    `<span class="w" data-w="virtual">虚像</span> · `+
    `<span class="w" data-w="m">放大率</span>`;
  $('lensText').addEventListener('mousemove', e=>{
    const w = e.target.closest('.w');
    if(!w){ $('lensTip').style.display='none'; return; }
    $('lensTip').innerHTML = `<b>${w.textContent}</b>${WORDS[w.dataset.w]||''}`;
    $('lensTip').style.display='block';
    $('lensTip').style.left = Math.min(innerWidth-290,e.clientX+18)+'px';
    $('lensTip').style.top  = Math.min(innerHeight-130,e.clientY+18)+'px';
  });
  $('lensText').addEventListener('mouseleave', ()=> $('lensTip').style.display='none');
}

/* ================= 闯关挑战：全屏 · 单人 / 双人 =================
   单人：3 颗心闯 6 关，答错扣心，心尽即失败
   双人：同一台设备轮流作答 8 轮（各 4 题），正确数定胜负，用时作加赛判据 */
const SEQ = { solo:[0,1,3,6,2,9], duo:[0,5,1,6,2,7,3,8] };
const T_LIMIT = 20;

const game = {
  open:false, mode:null, seq:[], idx:0, locked:false, cur:null,
  hearts:3, score:0, res:[], players:[], turn:0,
  timeLeft:T_LIMIT, tick:null, started:0
};

function gEl(id){ return document.getElementById(id); }

// 题干里的 f<v<2f、u<f 会被 innerHTML 当成标签开头，整段吞掉——必须转义
function esc(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function paintTimer(){
  const w = Math.max(0, Math.min(100, game.timeLeft/T_LIMIT*100));
  const b = gEl('gTimerBar');
  b.style.width = w+'%';
  b.style.background = w>50 ? '#7fa894' : w>22 ? '#e8b24a' : '#b3382e';
}
function startTimer(){
  clearInterval(game.tick);
  game.timeLeft = T_LIMIT; game.started = Date.now();
  paintTimer();
  game.tick = setInterval(()=>{
    game.timeLeft = Math.max(0, T_LIMIT-(Date.now()-game.started)/1000);
    paintTimer();
    if(game.timeLeft <= 0.02){
      clearInterval(game.tick); game.tick = null;
      if(!game.locked) answer(-1);     // 超时按答错处理
    }
  }, 100);
}
function renderProg(){
  gEl('gProg').innerHTML = game.seq.map((_,i)=>{
    let c = 'gDot';
    if(game.res[i]===true) c += ' ok';
    else if(game.res[i]===false) c += ' no';
    if(i===game.idx) c += ' now';
    return `<i class="${c}"></i>`;
  }).join('');
}
function paintStat(){
  if(game.mode==='solo'){
    const h = '♥'.repeat(game.hearts) + '♡'.repeat(Math.max(0,3-game.hearts));
    gEl('gStat').innerHTML = `<span class="gHeart">${h}</span><b>${game.score}</b><em>分</em>`;
  } else {
    gEl('gStat').innerHTML = `<em>第 ${Math.min(game.idx+1,game.seq.length)} 轮 / 共 ${game.seq.length} 轮</em>`;
  }
}
function renderPlayers(){
  if(game.mode!=='duo'){ gEl('gPlayers').innerHTML=''; return; }
  gEl('gPlayers').innerHTML = game.players.map((p,i)=>
    `<div class="gp p${i+1}${i===game.turn?' act':''}">
       <span>${i===0?'蓝方 · P1':'红方 · P2'}</span>
       <b>${p.right}</b><em>题正确</em>
       <u>${p.time.toFixed(1)}s</u>
     </div>`).join('');
}

function askQuestion(){
  if(game.idx >= game.seq.length){ finishGame(false); return; }
  const q = BANK[game.seq[game.idx]];
  game.cur = q; game.locked = false;
  game.turn = game.mode==='duo' ? (game.idx % 2) : 0;
  const who = game.mode==='duo' ? (game.turn===0?'蓝方 P1 作答':'红方 P2 作答') : '';
  const unit = game.mode==='duo' ? '轮' : '关';
  gEl('gQnum').innerHTML = `第 <b>${game.idx+1}</b> ${unit} / ${game.seq.length}` + (who?`<em>${who}</em>`:'');
  gEl('gStem').textContent = q.q;
  gEl('gOpts').innerHTML = q.opts.map((o,k)=>
    `<div class="gOpt" data-k="${k}"><i>${'ABCD'[k]}</i><span>${esc(o)}</span></div>`).join('');
  gEl('gOpts').querySelectorAll('.gOpt').forEach(o=> o.onclick = ()=> answer(+o.dataset.k));
  const f = gEl('gFeed'); f.className='gFeed'; f.innerHTML='';
  const btn = gEl('gNext'); btn.classList.remove('on'); btn.onclick = null;
  renderProg(); renderPlayers(); paintStat(); startTimer();
}

function answer(k){
  if(game.locked || !game.cur) return;
  game.locked = true;
  if(game.tick){ clearInterval(game.tick); game.tick = null; }
  const q = game.cur, used = T_LIMIT-game.timeLeft, ok = (k===q.a);
  game.res[game.idx] = ok;
  if(game.mode==='duo'){
    game.players[game.turn].time += used;
    if(ok) game.players[game.turn].right++;
  }
  gEl('gOpts').querySelectorAll('.gOpt').forEach((o,i)=>{
    o.classList.add('dead');
    if(i===q.a) o.classList.add('right');
    if(i===k && !ok) o.classList.add('wrong');
  });
  const f = gEl('gFeed');
  if(ok){
    const bonus = Math.round(game.timeLeft*5);
    game.score += 100+bonus;
    f.className = 'gFeed on ok';
    f.innerHTML = `<b>答对</b><u>+${100+bonus} 分</u><p>${esc(q.e)}</p>`;
  } else {
    if(game.mode==='solo') game.hearts = Math.max(0, game.hearts-1);
    f.className = 'gFeed on no';
    f.innerHTML = `<b>${k<0?'时间到':'答错'}</b><u>正确答案 ${'ABCD'[q.a]}</u><p>${esc(q.e)}</p>`;
  }
  renderProg(); renderPlayers(); paintStat();
  const last = game.idx+1 >= game.seq.length;
  const out  = (game.mode==='solo' && game.hearts<=0);
  const btn = gEl('gNext');
  btn.textContent = (last||out) ? '查看战报 ›' : '下一关 ›';
  btn.classList.add('on');
  btn.onclick = ()=>{
    if(last||out) finishGame(out);
    else { game.idx++; askQuestion(); }
  };
}

function finishGame(failed){
  if(game.tick){ clearInterval(game.tick); game.tick = null; }
  gEl('gPlay').classList.remove('on');
  const done = game.res.filter(v=>v===true).length;
  let html = '';
  if(game.mode==='solo'){
    const n = game.seq.length, rate = done/n;
    const star = failed ? '✖' : rate===1 ? 'S' : rate>=0.83 ? 'A' : rate>=0.66 ? 'B' : 'C';
    const word = failed ? '心力耗尽，再来一次'
               : rate===1 ? '全对！一焦二焦都记牢了'
               : rate>=0.66 ? '稳了，抠一抠错题'
               : '再回画面拖一拖蜡烛';
    html = `<div class="gRstar${failed?' fail':''}">${star}</div>
      <h2>${word}</h2>
      <div class="gRrow"><span>答对</span><b>${done} / ${n}</b></div>
      <div class="gRrow"><span>总得分</span><b>${game.score}</b></div>
      <div class="gRrow"><span>剩余心力</span><b>${'♥'.repeat(game.hearts) || '—'}</b></div>`;
  } else {
    const a = game.players[0], b = game.players[1];
    const win = a.right>b.right ? 1 : b.right>a.right ? 2 : (a.time<=b.time ? 1 : 2);
    html = `<h2>${win===1?'蓝方 P1 获胜':'红方 P2 获胜'}</h2>
      <div class="gDuel">
        <div class="gp p1${win===1?' win':''}"><span>蓝方 · P1</span><b>${a.right}</b><em>题正确</em><u>${a.time.toFixed(1)}s</u></div>
        <div class="gVs">VS</div>
        <div class="gp p2${win===2?' win':''}"><span>红方 · P2</span><b>${b.right}</b><em>题正确</em><u>${b.time.toFixed(1)}s</u></div>
      </div>
      <div class="gRtip">${a.right===b.right?'正确数相同，用时更短者胜。':'正确题数定胜负，用时作参考。'}</div>`;
  }
  const box = gEl('gOver');
  box.innerHTML = `<div class="gRcard">${html}
    <div class="gRbtns">
      <button class="gBtn pri" id="gAgain">再来一次</button>
      <button class="gBtn" id="gSwitch">换模式</button>
      <button class="gBtn ghost" id="gOut">退出</button>
    </div>
    <p class="gRnote">想更懂？退出后点「物距实验」，抓住蜡烛拖一拖，亲眼看着像变大变小。</p>
  </div>`;
  box.classList.add('on');
  gEl('gAgain').onclick  = ()=> startGame(game.mode);
  gEl('gSwitch').onclick = ()=> showLobby();
  gEl('gOut').onclick    = ()=> closeGame();
}

function startGame(mode){
  game.mode = mode;
  game.seq = (SEQ[mode]||SEQ.solo).slice();
  game.idx = 0; game.score = 0; game.hearts = 3;
  game.locked = false; game.res = []; game.turn = 0;
  game.players = [{right:0,time:0},{right:0,time:0}];
  gEl('gLobby').classList.remove('on');
  gEl('gOver').classList.remove('on');
  gEl('gPlay').classList.add('on');
  askQuestion();
}

function showLobby(){
  if(game.tick){ clearInterval(game.tick); game.tick = null; }
  game.mode = null; game.locked = true;
  gEl('gLobby').classList.add('on');
  gEl('gPlay').classList.remove('on');
  gEl('gOver').classList.remove('on');
  gEl('gProg').innerHTML = '';
  gEl('gStat').textContent = '';
  gEl('gTimerBar').style.width = '0%';
}

function openGame(mode){
  game.open = true;
  gEl('gameLayer').classList.add('on');
  // 真全屏：可能被浏览器策略拒绝（预览面板里常见），失败也不要紧——浮层本身已铺满
  try{
    const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    if(p && p.catch) p.catch(()=>{});
  }catch(_){}
  if(mode) startGame(mode); else showLobby();
}
function closeGame(){
  game.open = false; game.locked = true;
  if(game.tick){ clearInterval(game.tick); game.tick = null; }
  gEl('gameLayer').classList.remove('on');
  try{ if(document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); }catch(_){}
}

// 一体机没有鼠标也要能玩：1–4 选项、Enter/→ 下一关、Esc 退出
function bindGameKeys(){
  addEventListener('keydown', e=>{
    if(!game.open) return;
    if(e.key==='Escape'){ closeGame(); e.preventDefault(); return; }
    if(!gEl('gPlay').classList.contains('on')) return;
    const map = {'1':0,'2':1,'3':2,'4':3};
    if(map[e.key]!==undefined){
      if(!game.locked){ answer(map[e.key]); e.preventDefault(); }
      return;
    }
    if(e.key==='Enter' || e.key==='ArrowRight'){
      const b = gEl('gNext');
      if(b.classList.contains('on')){ b.click(); e.preventDefault(); }
    }
  });
}

// 右侧面板里的入口卡（全屏被拒时也能从这儿进）
function buildQuiz(){
  $('quizWrap').innerHTML = `<h4>闯 关 挑 战</h4>
    <p class="gEntryP">10 道题库，全屏答题、即时判分。点下面按钮直接进入，也可点顶部「闯关挑战」。</p>
    <div class="gEntryBtns">
      <button class="btn pri" id="btnSolo">单人闯关 · 6 关</button>
      <button class="btn" id="btnDuo">双人 PK · 8 轮</button>
    </div>
    <p class="gEntryN">单人 3 颗心，答错扣心，心尽即止；双人同一台设备轮流作答，各 4 题，正确数定胜负。</p>`;
  $('btnSolo').onclick = ()=> openGame('solo');
  $('btnDuo').onclick  = ()=> openGame('duo');
  $('gClose').onclick  = ()=> closeGame();
  document.querySelectorAll('.gm').forEach(m=> m.onclick = ()=> startGame(m.dataset.mode));
}

function bindRules(){
  document.querySelectorAll('.rule').forEach(r=>{
    r.onclick = ()=>{
      if (G.stopRules) G.stopRules();   // 点某一行后停在手动选择，不被轮播覆盖
      applyU(+r.dataset.u);
    };
  });
}

// 场景侧（自动轮播/模块预设/拖蜡烛）改物距时，反向同步滑块与读数
function syncFromScene(u){
  if (!$('rgU')) return;
  const v0 = Math.round(u*10);
  if (+$('rgU').value !== v0) $('rgU').value = v0;
  const t = u.toFixed(1);
  if ($('vU').textContent !== t) $('vU').textContent = t;
  paintRead();
}

function bindPredict(){
  document.querySelectorAll('.pred').forEach(p=>{
    p.onclick = ()=>{
      guess = +p.dataset.v;
      document.querySelectorAll('.pred').forEach(x=>x.classList.remove('sel'));
      p.classList.add('sel');
      $('predFeedback').textContent = '已选定，点「验证我的判断」看画面与读数。';
    };
  });
  $('btnVerify').onclick = ()=>{
    if (guess===null){ $('predFeedback').textContent='请先选一个答案。'; return; }
    G.revealImage();          // 揭晓：场景里光路与像一同出现
    const i = G.getInfo();
    const ok = (guess===1);   // f<u<2f → 倒立放大实像
    $('predFeedback').innerHTML = ok
      ? `✔ 判断正确。实测 v=${i.vText}，|m|=${i.mText}，${i.type}${i.size}像（${i.usage}）。`
      : `✘ 再看画面：实测 v=${i.vText}，|m|=${i.mText}，是${i.type}${i.size}像（${i.usage}）。`;
  };
}

function setModule(i){
  cur = (i+MODULES.length)%MODULES.length;
  document.querySelectorAll('.tab').forEach((t,k)=>t.classList.toggle('active',k===cur));
  const id = MODULES[cur].id;
  $('textBody').innerHTML = HTML[id];
  $('stationCard').classList.remove('on');   // 换模块时收起上一模块的说明卡
  G.setModule(id);
  const isQuiz = id==='quiz';
  $('sunPanel').classList.toggle('on', id!=='quiz');
  $('lensWrap').classList.toggle('on', id!=='quiz');
  $('quizWrap').classList.toggle('on', isQuiz);
  if(id==='rules') bindRules();
  if(id==='predict') bindPredict();
  // 点「闯关挑战」= 直接进全屏（先进模式选择页）
  if(isQuiz) openGame();
}

function init(){
  $('brand').querySelector('h1').innerHTML = '凸透镜成像规律 <em>·</em> 3D 互动';
  $('brand').querySelector('small').textContent = '物理 · 光学   |   一焦分虚实，二焦分大小';
  G.onParam(syncFromScene);
  G.onCard(function(title,desc){
    $('cardTitle').textContent=title;
    $('cardDesc').innerHTML=`<p>${desc}</p>`;
    $('stationCard').classList.add('on');
  });
  $('stationCard').querySelector('.x').onclick=()=> $('stationCard').classList.remove('on');
  G.init();
  buildTabs(); buildParamPanel(); buildLens(); buildQuiz(); bindGameKeys(); setModule(0);
  $('btnPrev').onclick=()=> setModule(cur-1);
  $('btnNext').onclick=()=> setModule(cur+1);
  $('btnReset').onclick=()=> G.reset();
  setTimeout(()=> $('loading').classList.add('done'), 480);
}

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();

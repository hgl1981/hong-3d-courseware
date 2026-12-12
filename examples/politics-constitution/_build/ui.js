/* 宪法是国家的根本法 · UI 与教学内容层
   内容依据统编《道德与法治》八年级下册通行表述，不做个人政治评价。 */
(function(){
const MODULES = [
  {id:'intro', name:'体系定位'},
  {id:'content', name:'内容根本性'},
  {id:'effect', name:'最高法律效力'},
  {id:'procedure', name:'严格的程序'},
  {id:'quiz', name:'课堂检测'}
];

const HTML = {
intro:`<h3>一、宪法在法律体系中的位置</h3>
<p>在我国的法律体系中，<span class="hl" data-g="fund">宪法是国家的根本法</span>，在国家法律体系中具有最高的法律地位、法律权威和法律效力。</p>
<p class="noind">图中金字塔从上到下依次是：宪法 → 法律 → 行政法规 → 地方性法规 → 规章。<b>位置越高，效力越高。</b></p>
<p class="quote">点击任意一层，看它的制定机关与效力说明。</p>
<p class="note">本课件依据统编《道德与法治》八年级下册通行表述整理。</p>
<p class="note">◈ 鼠标移到某一层它会发亮——你可以<b>把它抓起来拖一下</b>试试：松手时会弹回去。位阶由效力决定，不是排出来的，所以拖不动。</p>`,

content:`<h3>二、从内容看：规定根本性问题</h3>
<p class="noind">◈ 看画面：宪法典籍<span class="hl">放大到中央</span>，三条黄色标注环绕——对应下面三个要点。</p>
<p>宪法所规定的内容，是国家生活中<span class="hl" data-g="root">带有全局性、根本性的问题</span>。</p>
<p class="noind">例如：国家的性质、根本制度、根本政治制度、基本经济制度、国家机构的组织及其活动原则、公民的基本权利和义务等。</p>
<p class="noind">其他法律所规定的内容，通常只是国家生活中的一般性问题，是对宪法规定的具体落实。</p>
<p class="quote">宪法是党和人民意志的集中体现，是国家的根本法。</p>
<p class="note">点塔尖的宪法典籍，可查看宪法作为根本法的完整表述。</p>`,

effect:`<h3>三、从效力看：最高法律效力</h3>
<p class="noind">◈ 看画面：<span class="hl">塔尖宪法点亮</span>，金色微粒自塔尖向下流动，标注"下位法以上位法为依据"。</p>
<p>宪法具有最高的法律效力。<span class="hl" data-g="base">宪法是其他法律的立法基础和立法依据</span>，其他法律是根据宪法制定的。</p>
<p class="quote">其他法律不得与宪法的原则和精神相违背；否则，就会因违宪而无效。</p>
<p class="noind">金色微粒自塔尖向下流动，是对"下位法以上位法为依据"的<span class="hl" data-g="sim">教学示意</span>。</p>
<p class="note"><span class="hl" data-g="unity">宪法是国家法制统一的基础。</span>全面依法治国，保障宪法实施，必须完善以宪法为核心的中国特色社会主义法律体系。</p>`,

procedure:`<h3>四、从程序看：制定和修改更严格</h3>
<p class="noind">◈ 看画面：金字塔换成<span class="hl">两条流程线</span>，节点逐个点亮——注意第 3 个节点（通过比例）两行的差别。</p>
<p>宪法的制定和修改程序<span class="hl" data-g="strict">比其他法律更加严格</span>。</p>
<p class="noind">宪法的修改，由全国人民代表大会常务委员会或者五分之一以上的全国人民代表大会代表提议，并由全国人民代表大会以全体代表的三分之二以上的多数通过。</p>
<p class="noind">普通法律由全国人民代表大会以全体代表的过半数通过。</p>
<p class="note">严格的制定和修改程序，使宪法的内容具有更广泛的民意基础，也保障宪法的长期稳定性。</p>`,

quiz:`<h3>五、课堂检测</h3>
<p class="noind">五道题，选完即时判分。答案与解析在右侧。</p>
<p class="note">做题时抓住三个角度：内容、效力、程序。</p>`
};

const WORDS = {
  fund:'宪法是国家的根本法，是党和人民意志的集中体现，在国家法律体系中具有最高的法律地位、法律权威和法律效力。',
  root:'宪法规定国家生活中带有全局性、根本性的问题；其他法律规定的是国家生活中的一般性问题。',
  base:'宪法是其他法律的立法基础和立法依据，其他法律是根据宪法制定的，不得与宪法的原则和精神相违背。',
  strict:'宪法的修改，由全国人大常委会或者五分之一以上的全国人大代表提议，并由全国人大以全体代表的三分之二以上的多数通过；普通法律由全体代表过半数通过。',
  sim:'画面中的光点流动仅为教学示意，帮助理解效力层级关系，不代表法律关系的精确结构。',
  unity:'宪法是国家法制统一的基础。全面依法治国，保障宪法实施，必须完善以宪法为核心的中国特色社会主义法律体系。',
  norm:'宪法是一切组织和个人的根本活动准则。一切国家机关和武装力量、各政党和各社会团体、各企业事业组织都必须遵守宪法和法律。'
};

const QUIZ = [
  {q:'宪法在国家法律体系中的地位是：',
   opts:['A. 与普通法律地位相同','B. 是国家的根本法，具有最高法律效力','C. 是普通法律的总和','D. 由普通法律制定'], a:1,
   e:'宪法是国家的根本法，在国家法律体系中具有最高的法律地位、法律权威和法律效力。故选 B。'},
  {q:'宪法具有最高法律效力，主要表现在：',
   opts:['A. 宪法包含所有普通法律','B. 宪法是其他法律的立法基础和立法依据，其他法律不得同宪法相抵触','C. 宪法可以随意修改','D. 普通法律由宪法汇总而成'], a:1,
   e:'宪法是其他法律的立法基础和立法依据，其他法律根据宪法制定，不得与宪法的原则和精神相违背。故选 B。'},
  {q:'从内容上看，宪法规定的是：',
   opts:['A. 国家生活中带有全局性、根本性的问题','B. 某一方面的具体问题','C. 公民的全部日常行为','D. 所有法律的细节'], a:0,
   e:'宪法规定国家生活中带有全局性、根本性的问题；其他法律规定的是一般性问题。故选 A。'},
  {q:'宪法的修改，由全国人大常委会或五分之一以上全国人大代表提议，并由全国人大以全体代表的：',
   opts:['A. 过半数通过','B. 三分之二以上的多数通过','C. 四分之三以上通过','D. 全体一致通过'], a:1,
   e:'宪法修改程序比其他法律更严格，须由全国人大以全体代表的三分之二以上多数通过。故选 B。'},
  {q:'下列说法正确的是：',
   opts:['A. 宪法是一切组织和个人的根本活动准则','B. 宪法只约束普通公民','C. 普通法律可以同宪法相抵触','D. 宪法的修改程序与普通法律相同'], a:0,
   e:'宪法是一切组织和个人的根本活动准则；一切国家机关、社会团体和企业事业组织都必须遵守宪法和法律。故选 A。'}
];

let cur = 0, chosen = {}, score = 0;

function $(id){ return document.getElementById(id); }

function buildTabs(){
  $('tabs').innerHTML = MODULES.map((m,i)=>
    `<div class="tab${i===0?' active':''}" data-i="${i}">${m.name}</div>`).join('');
  document.querySelectorAll('.tab').forEach(t=> t.onclick=()=> setModule(+t.dataset.i));
}

function buildTierPanel(){
  $('sunPanel').innerHTML = `<h4>法 律 体 系 · 位 阶</h4>
    <div class="pctl"><label>效力位阶</label><input type="range" id="rgTier" min="0" max="4" value="0" step="1"><span id="vTier">宪法</span></div>
    <div id="readOut"></div>`;
  $('rgTier').addEventListener('input', applyTier);
  applyTier();
}

function applyTier(i){
  if (i === undefined) i = +$('rgTier').value;
  else $('rgTier').value = i;
  G.setTier(i);
  const t = G.getTierInfo(i);
  $('vTier').textContent = t.name;
  $('readOut').innerHTML = `
    <div class="ro"><span>位阶</span><b>第 ${i+1} 层</b></div>
    <div class="ro"><span>法律效力</span><b>${i===0?'最高':'低于上位法'}</b></div>
    <div class="ro" style="display:block;line-height:1.8;margin-top:8px"><span style="display:block;color:#ffdc92;margin-bottom:3px">${t.name}</span>${t.note}</div>`;
}

function buildLens(){
  $('lensWrap').querySelector('.tip').textContent = '◈ 概念速查 · 悬停词条看释义';
  $('lensText').innerHTML =
    `悬停看释义：<span class="w" data-w="fund">根本法</span> · `+
    `<span class="w" data-w="root">根本性问题</span> · `+
    `<span class="w" data-w="base">立法基础</span> · `+
    `<span class="w" data-w="strict">严格程序</span> · `+
    `<span class="w" data-w="norm">根本活动准则</span> · `+
    `<span class="w" data-w="unity">法制统一</span>`;
  $('lensText').addEventListener('mousemove', e=>{
    const w=e.target.closest('.w');
    if(!w){ $('lensTip').style.display='none'; return; }
    $('lensTip').innerHTML=`<b>${w.textContent}</b>${WORDS[w.dataset.w]||''}`;
    $('lensTip').style.display='block';
    $('lensTip').style.left=Math.min(innerWidth-290,e.clientX+18)+'px';
    $('lensTip').style.top=Math.min(innerHeight-130,e.clientY+18)+'px';
  });
  $('lensText').addEventListener('mouseleave', ()=> $('lensTip').style.display='none');
}

function buildQuiz(){
  $('quizWrap').innerHTML = `<h4>课 堂 检 测</h4>` +
    QUIZ.map((q,i)=>`<div class="quiz" data-i="${i}">
      <div class="q"><b>${i+1}.</b> ${q.q}</div>
      <div class="opts">${q.opts.map((o,k)=>`<div class="opt" data-k="${k}">${o}</div>`).join('')}</div>
      <div class="exp"></div></div>`).join('') + `<div id="quizScore"></div>`;
  $('quizWrap').querySelectorAll('.quiz').forEach(z=>{
    const i=+z.dataset.i;
    z.querySelectorAll('.opt').forEach(o=>{
      o.onclick=()=>{
        if(chosen[i]!==undefined) return;
        chosen[i]=+o.dataset.k;
        z.querySelectorAll('.opt').forEach(x=>x.classList.remove('sel'));
        o.classList.add('sel');
        const right=chosen[i]===QUIZ[i].a;
        z.querySelectorAll('.opt')[QUIZ[i].a].classList.add(right?'right':'wrong');
        if(!right) o.classList.add('wrong');
        z.querySelector('.exp').textContent=QUIZ[i].e;
        z.querySelector('.exp').classList.add('on');
        score=Object.keys(chosen).filter(k=>chosen[k]===QUIZ[k].a).length;
        $('quizScore').textContent=`已答 ${Object.keys(chosen).length}/${QUIZ.length} 题 · 正确 ${score} 题`;
      };
    });
  });
}

function setModule(i){
  cur=(i+MODULES.length)%MODULES.length;
  document.querySelectorAll('.tab').forEach((t,k)=>t.classList.toggle('active',k===cur));
  const id=MODULES[cur].id;
  $('textBody').innerHTML=HTML[id];
  $('stationCard').classList.remove('on');   // 换模块时收起上一模块的说明卡，别压在模型上
  G.setModule(id);
  const plain = id!=='quiz' && id!=='procedure';
  $('sunPanel').classList.toggle('on', plain);
  $('lensWrap').classList.toggle('on', plain);
  $('quizWrap').classList.toggle('on', id==='quiz');
}

function init(){
  $('brand').querySelector('h1').innerHTML = '宪法是国家的根本法 <em>·</em> 3D 互动';
  $('brand').querySelector('small').textContent = '道德与法治 · 八年级下册   |   内容 · 效力 · 程序';
  G.onCard(function(title,desc){
    $('cardTitle').textContent=title;
    $('cardDesc').innerHTML=`<p>${desc}</p>`;
    $('stationCard').classList.add('on');
  });
  $('stationCard').querySelector('.x').onclick=()=> $('stationCard').classList.remove('on');
  G.init();
  buildTabs(); buildTierPanel(); buildLens(); buildQuiz(); setModule(0);
  $('btnPrev').onclick=()=> setModule(cur-1);
  $('btnNext').onclick=()=> setModule(cur+1);
  $('btnReset').onclick=()=> G.reset();
  setTimeout(()=> $('loading').classList.add('done'), 480);
}

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();

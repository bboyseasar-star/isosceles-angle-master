'use strict';

/* ===== 採点（DOM にさわらない。node の回帰テストからも呼ぶ） ===== */
// 度記号のゆれ。'{}^{\circ}' を '^{\circ}' より前に置く（逆だと「70{}」が残って読めない）
// MathLive で「70」「^」「°」と打つと 70^{\degree} になるので、その形も入れる（{}^… を先に）
const DEG_UNITS = ['{}^{\\circ}', '{}^{\\degree}', '{}^\\circ', '{}^\\degree', '^{\\circ}', '^{\\degree}', '^\\circ', '^\\degree', '\\degree', '°', '度'];
// タイプA〜D は「∠ABC=x」で x が求める角そのものなので x=70 も○（M2）。
// タイプE の x は方程式の文字で、角の大きさとはちがうので x= 付きは読まない（×）。
function gradeAnswer(q, raws){
  let raw = Array.isArray(raws) ? raws[0] : raws;
  raw = raw == null ? '' : String(raw);
  if(GraderCore.isBlank(raw) || GraderCore.hasEmptySlot(raw)) return { status:'empty', reason:GraderCore.hasEmptySlot(raw) ? 'emptySlot' : 'empty', note:'' };
  const opts = { units: DEG_UNITS };
  // 「∠x=70°」の ∠ を外す（x= を○にしているのと同じ考え）。タイプE は x= 自体を読まないので外さない
  if(q.type !== 'E'){ opts.lhs = 'x'; raw = raw.replace(/^\s*(?:\\angle|∠)\s*(?=[xXｘＸ]\s*[=＝])/, ''); }
  const r = GraderCore.gradeNumber(raw, String(q.answer), opts);
  r.note = appNote(q, raw, r);
  return r;
}
// 値が n と等しいか（つまずきの文を出すため。表し方は問わない）
function valueIs(raw, n){
  const st = GraderCore.gradeNumber(raw, String(n), { units: DEG_UNITS, lhs: 'x' }).status;
  return st === 'correct' || st === 'notReduced' || st === 'negDenominator';
}
function appNote(q, raw, r){
  if(r.status === 'correct' || r.status === 'notReduced') return ''; // 未約分は「不正解」だけ（一言なし）
  if(/[一二三四五六七八九十百〇]/.test(raw)) return '漢数字ではなく、数字で入力しよう';
  if(r.reason === 'expression') return '計算を最後までして、1つの数で答えよう';
  if(q.type === 'E' && /^\s*[xXｘＸ]\s*[=＝]/.test(raw)) return 'x の値ではなく、角の大きさを数だけで答えよう';
  if(r.reason === 'hasLetter' || r.reason === 'unknownLetter' || r.reason === 'otherLetter') return '角の大きさを数だけで答えよう';
  if(r.status === 'unreadable' && /=|\\angle|∠/.test(raw)) return '角の大きさを数だけで答えよう';
  return '';
}
function feedbackNote(r){ return (r && (r.note || GraderCore.message(r))) || ''; }

// 仮想キーボードの ⏎ でも採点する。MathLive 0.98.4 の仮想キーボードの ⏎ は keydown を出さず、
// 欄に beforeinput（inputType 'insertLineBreak'）を送る（タッチ端末の模擬で確かめた）。
// キーボードの Enter（部品の onEnter）と同じ押下で二重に呼ばないよう、直前 300ms 以内なら呼ばない。
function onVirtualEnter(mf,fn){
  if(!mf)return;let last=0;
  mf.addEventListener('keydown',e=>{if(e.key==='Enter')last=Date.now();},{capture:true});
  mf.addEventListener('beforeinput',e=>{
    if(e.inputType!=='insertLineBreak')return;
    try{e.preventDefault();}catch(_){}
    const now=Date.now();if(now-last<300)return;last=now;fn();
  });
}
// 締め切ったら仮想キーボードを閉じる（「次へ」が隠れないように）
function closeKeyboard(mf){try{if(window.mathVirtualKeyboard)window.mathVirtualKeyboard.hide();}catch(_){}try{if(mf)mf.blur();}catch(_){}}

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const KEY = 'oniripi-nitohen-kaku-v1';
const storage = (() => {
  const mem = new Map();
  return {
    get(k,d=null){try{return localStorage.getItem(k)??d}catch{return mem.get(k)??d}},
    set(k,v){try{localStorage.setItem(k,v)}catch{mem.set(k,v)}},
    del(k){try{localStorage.removeItem(k)}catch{mem.delete(k)}}
  };
})();
let level=1, index=0, score=0, questions=[], current=null, hintsShown=0, answered=false, reviews=[];

function screen(id){$$('.screen').forEach(x=>x.classList.remove('active'));$(id).classList.add('active')}
function typeset(){if(window.MathJax?.typesetPromise)MathJax.typesetPromise()}
function safeHistory(){try{return JSON.parse(storage.get(`${KEY}-history`,'[]'))}catch{return[]}}
function renderStart(){
  $('#high-score').textContent=Number(storage.get(`${KEY}-high-${level}`,0))||'--';
  const history=safeHistory();
  $('#history-list').innerHTML=history.length?history.slice(0,20).map(x=>`Lv.${x.level}　${x.score}点　${x.passed?'合格':'復習'}　${x.date}`).join('<br>'):'まだ記録がないよ！';
}
function start(list=null){index=0;score=0;reviews=[];questions=list||NitohenQuestions.make(level);screen('#quiz-screen');show()}
function show(){
  current=questions[index];hintsShown=0;answered=false;
  $('#level-tag').textContent=`Lv.${level}`;$('#counter').textContent=`Q ${index+1} / ${questions.length}`;
  $('#progress-fill').style.width=`${index/questions.length*100}%`;$('#score').textContent=`${score}点`;
  $('#question-kind').textContent=current.title;$('#question-text').innerHTML=current.text;$('#diagram').innerHTML=diagram(current.diagram,false);
  $('#answer-angle-label').innerHTML=`\\( \\angle ${current.target} = \\)`;
  try{$('#answer').readOnly=false;$('#answer').removeAttribute('read-only')}catch(_){}$('#answer').value='';$('#feedback').className='feedback hidden';$('#response-row').classList.remove('has-feedback');
  $('#hint-list').innerHTML='';$('#hint-warning').classList.add('hidden');$('#hint-btn').disabled=false;
  $('#submit-btn').classList.remove('hidden');$('#next-btn').classList.add('hidden');typeset();setTimeout(()=>{try{$('#answer').focus()}catch(_){}},80);
}
// 頂角の大きさどおりに見えるよう、底辺の半分と高さを tan で決める（底辺が広すぎるときは高さを低くする）
function pointForA(apex){
  const t=Math.tan(apex*Math.PI/360);let h=250,halfBase=h*t;
  if(halfBase>150){halfBase=150;h=150/t}
  if(halfBase<36)halfBase=36;
  return {left:220-halfBase,right:220+halfBase,top:285-h};
}
function angleMark(vertex, ray1, ray2, label, color, radius=30, textRadius=48){
  let start=Math.atan2(ray1[1]-vertex[1],ray1[0]-vertex[0]);
  let end=Math.atan2(ray2[1]-vertex[1],ray2[0]-vertex[0]);
  let diff=end-start;
  while(diff>Math.PI)diff-=Math.PI*2;
  while(diff<-Math.PI)diff+=Math.PI*2;
  const finish=start+diff, sweep=diff>0?1:0, mid=start+diff/2;
  const p1=[vertex[0]+radius*Math.cos(start),vertex[1]+radius*Math.sin(start)];
  const p2=[vertex[0]+radius*Math.cos(finish),vertex[1]+radius*Math.sin(finish)];
  const tx=vertex[0]+textRadius*Math.cos(mid),ty=vertex[1]+textRadius*Math.sin(mid)+6;
  return `<path d="M ${p1[0]} ${p1[1]} A ${radius} ${radius} 0 0 ${sweep} ${p2[0]} ${p2[1]}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/><text x="${tx}" y="${ty}" text-anchor="middle" class="angle-value" fill="${color}">${label}</text>`;
}
function diagram(d,reveal){
  const apex=d.apex??(d.base!=null?180-d.base*2:d.mode==='right'?45:60);
  let {left,right,top}=pointForA(apex), A=[220,top],B=[left,285],C=[right,285];
  if(d.mode==='right'){
    A=[95,70];
    C=[320,70];
    B=[320,295];
  }
  const line=(p,q)=>`<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="#334155" stroke-width="5" stroke-linecap="round"/>`;
  const tick=(p,q,n=1)=>{
    const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len,ux=dx/len,uy=dy/len;
    return Array.from({length:n},(_,i)=>{const o=(i-(n-1)/2)*9;return `<line x1="${mx+ux*o-nx*8}" y1="${my+uy*o-ny*8}" x2="${mx+ux*o+nx*8}" y2="${my+uy*o+ny*8}" stroke="#2563eb" stroke-width="4"/>`}).join('');
  };
  let extra='',marks='',angleMarks='';
  if(d.equal==='all')marks=tick(A,B,1)+tick(A,C,1)+tick(B,C,1);
  else if(d.equal==='legs')marks=tick(A,C,1)+tick(B,C,1);
  else marks=tick(A,B,1)+tick(A,C,1);
  const D=[(B[0]+C[0])/2,285];
  const ba=Math.hypot(A[0]-B[0],A[1]-B[1])||1,apexE=[A[0]+(A[0]-B[0])/ba*90,A[1]+(A[1]-B[1])/ba*90],baseE=[Math.max(8,B[0]-100),B[1]];
  if(d.mode==='bisected')extra+=line(A,D)+`<text x="${D[0]}" y="310" class="label">D</text>`;
  if(d.mode==='apexExterior')extra+=line(A,apexE)+`<text x="${apexE[0]+8}" y="${apexE[1]+18}" class="label">E</text>`;
  if(d.mode==='baseExterior')extra+=line(B,baseE)+`<text x="${baseE[0]}" y="${baseE[1]+28}" class="label">E</text>`;
  if(d.mode==='right')extra+=`<path d="M298 70 L298 92 L320 92" fill="none" stroke="#ef4444" stroke-width="4"/>`;
  const labels=d.mode==='right'
    ? `<text x="${A[0]-16}" y="${A[1]-10}" class="label">A</text><text x="${B[0]+14}" y="${B[1]+8}" class="label">B</text><text x="${C[0]+14}" y="${C[1]-10}" class="label">C</text>`
    : `<text x="${A[0]}" y="${A[1]-10}" class="label">A</text><text x="${B[0]-15}" y="${B[1]+25}" class="label">B</text><text x="${C[0]+15}" y="${C[1]+25}" class="label">C</text>`;
  if(d.mode==='apex')angleMarks+=angleMark(A,B,C,`${d.apex}°`,'#ef4444');
  if(d.mode==='base')angleMarks+=angleMark(B,A,C,`${d.base}°`,'#ef4444');
  if(d.mode==='bisected')angleMarks+=angleMark(A,B,C,`${d.apex}°`,'#ef4444',38,59);
  if(d.mode==='apexExterior')angleMarks+=angleMark(A,apexE,C,`${d.exterior}°`,'#ef4444',34,57);
  if(d.mode==='baseExterior')angleMarks+=angleMark(B,A,baseE,`${d.exterior}°`,'#ef4444',34,57);
  if(d.angleLabels?.A)angleMarks+=angleMark(A,B,C,d.angleLabels.A,'#ef4444',30,52);
  if(d.angleLabels?.B)angleMarks+=angleMark(B,A,C,d.angleLabels.B,'#ef4444',30,54);
  if(d.angleLabels?.C)angleMarks+=angleMark(C,A,B,d.angleLabels.C,'#ef4444',30,54);
  if(d.xAt==='A')angleMarks+=angleMark(A,B,C,'𝑥','#f97316',25,44);
  if(d.xAt==='B')angleMarks+=angleMark(B,A,C,'𝑥','#f97316',25,44);
  if(d.xAt==='halfA')angleMarks+=angleMark(A,B,D,'𝑥','#f97316',24,43);
  if(reveal){
    if(d.mode==='right'){
      angleMarks=angleMark(A,B,C,'45°','#16a34a',28,47)
        +angleMark(B,A,C,'45°','#16a34a',28,47);
    }else{
      const b=(180-apex)/2;
      angleMarks=angleMark(A,B,C,`${apex}°`,'#16a34a',28,47)
        +angleMark(B,A,C,`${b}°`,'#16a34a',28,47)
        +angleMark(C,A,B,`${b}°`,'#16a34a',28,47);
    }
    if(d.mode==='apexExterior')angleMarks+=angleMark(A,apexE,C,`${d.exterior}°`,'#ef4444',40,64);
    if(d.mode==='baseExterior')angleMarks+=angleMark(B,A,baseE,`${d.exterior}°`,'#ef4444',40,64);
  }
  return `<svg viewBox="-42 -48 524 420" preserveAspectRatio="xMidYMid meet" role="img"><style>.label{font:900 20px Outfit;fill:#24324a}.angle-value{font:900 18px Outfit}.angle-value[fill="#f97316"]{font-family:"STIX Two Math","Cambria Math","Times New Roman",serif;font-weight:400;font-size:25px}</style>${line(A,B)}${line(A,C)}${line(B,C)}${marks}${extra}${angleMarks}${labels}</svg>`;
}
function esc(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function answerTex(n){return `\\( ${n}^{\\circ} \\)`}
// 生の入力をそのまま数式で見せる（読み直した値にしない）
// 「1/2」のようにスラッシュで書いた分数も、縦の分数で見せる
function slashToFrac(t){return String(t).replace(/(\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)/g,'\\frac{$1}{$2}')}
// MathJax が知らない \degree を ^{\circ} に直す（^{\degree} も同じ）
function texFix(t){return String(t)
  .replace(/\\(?:text|mathrm|operatorname)\{([^{}]*)\}/g,(m,x)=>/^[　-ヿ一-鿿°]+$/.test(x)?x:m) // \text{度} などは中身だけにしてから下でそろえる
  .replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/　/g,' ') // 全角は半角にそろえる（「5 5」と間延びしない）
  .replace(/\{\}\^\{\\degree\}|\^\{\\degree\}|\^\\degree(?![A-Za-z])|\\degree(?![A-Za-z])|°|度/g,'^{\\circ}')
  .replace(/[぀-ヿ一-鿿]+/g,'\\text{$&}');} // 「角形」などの日本語は文字として出す
function rawTex(raw){return `\\( ${esc(slashToFrac(texFix(raw)))} \\)`}
function getRaw(){const mf=$('#answer');return String((mf&&(mf.getValue?mf.getValue('latex'):mf.value))||'')}
// 値がちがうときのつまずきの文（問題の型ごと）
function mistakeText(q,raw){
  const twice=valueIs(raw,q.answer*2);
  if(q.type==='E')return q.x!=null&&valueIs(raw,q.x)?'\\( x \\) の値を求めたら、角の式に代入しよう。':'';
  if(twice&&q.target==='BAD')return'二等分線は角を半分にするよ。最後に \\( 2 \\) で割ろう！';
  if(twice&&q.target==='ABC')return'底角は2つあるよ。最後に \\( 2 \\) で割ろう！'; // 底角2つ分を答えた（割り忘れ）
  return'三角形の内角の和は \\( 180^{\\circ} \\) だよ。';
}
// 採点・ギブアップの直後は「次へ」を少しのあいだ押せないようにする（決定の連打で読まずに進まないため）
const NEXT_GUARD_MS=400;let nextGuardUntil=0;
function markOf(r){return r.ok?'⭕ 正解':r.status==='negDenominator'?'△ 0点':'🔁 復習'}
// r: gradeAnswer の結果（ギブアップのときは null）、raw: 生の入力
function finish(r,raw,giveup=false){
  answered=true;
  const ok=!giveup&&GraderCore.isCorrect(r), tri=!giveup&&r&&r.status==='negDenominator';
  const valueOk=!giveup&&r&&(r.status==='notReduced'||tri);
  if(ok)score+=Math.round(100/questions.length);
  const fb=$('#feedback');fb.className=`feedback ${ok?'ok':giveup?'giveup':tri?'tri':'ng'}`;
  const mistake=!giveup&&r&&r.status==='wrong'?mistakeText(current,raw):'';
  const note=giveup?'':feedbackNote(r);
  nextGuardUntil=Date.now()+NEXT_GUARD_MS;
  try{const mf=$('#answer');mf.readOnly=true;mf.setAttribute('read-only','')}catch(_){} // 採点後は書き換えられないようにする
  closeKeyboard($('#answer'));
  const shown=raw&&!GraderCore.isBlank(raw)?rawTex(raw):'（なし）';
  fb.innerHTML=ok?`⭕ 正解！<br>正しい答え：${answerTex(current.answer)}`:
    `${giveup?'答えを確認しました。':tri?'△ おしい！（0点）':'❌ ざんねん…不正解'}${note?`<br><b>${esc(note).replace('x の値','\\(x\\) の値')}</b>`:''}<br>あなたの解答：${shown}<br>正しい答え：${answerTex(current.answer)}${giveup||valueOk||note||!mistake?'':`<br>${mistake}`}<br>計算：${current.process}`;
  reviews.push({source:current,ok,status:giveup?'giveup':r.status,raw});$('#score').textContent=`${score}点`;$('#response-row').classList.add('has-feedback');
  $('#diagram').innerHTML=diagram(current.diagram,true);$('#submit-btn').classList.add('hidden');$('#next-btn').classList.remove('hidden');$('#hint-btn').disabled=true;$('#hint-warning').classList.add('hidden');
  if(ok&&window.confetti)confetti({particleCount:55,spread:55,origin:{y:.68}});typeset();
}
function check(){
  if(answered)return;
  const raw=getRaw(),r=gradeAnswer(current,[raw]);
  // 空欄・空の枠は採点せず、書き直してもらう（問題は締め切らない）
  if(r.status==='empty'){$('#feedback').className='feedback ng';$('#feedback').textContent=r.reason==='emptySlot'?'空いている枠があるよ。書き直してね。':'答えを入力してね。';return}
  finish(r,raw);
}
function hint(){
  if(answered)return;
  const last=current.hints.length-1;
  if(hintsShown===last){
    if(!confirm('次のヒントは答えです。見ると、この問題は不正解で確定します。表示しますか？'))return;
    const item=document.createElement('div');item.className='hint-item answer';item.innerHTML=`ヒント${hintsShown+1}：${current.hints[hintsShown]}`;$('#hint-list').append(item);finish(null,getRaw(),true);typeset();return;
  }
  const item=document.createElement('div');item.className='hint-item';item.innerHTML=`ヒント${hintsShown+1}：${current.hints[hintsShown]}`;$('#hint-list').append(item);hintsShown++;
  $('#hint-warning').classList.toggle('hidden',hintsShown!==last);typeset();
}
function next(){if(Date.now()<nextGuardUntil)return;index++;index>=questions.length?result():show()}
function result(){
  screen('#result-screen');const passed=score>=80;$('#result-score').textContent=`${score}点`;
  $('#result-message').textContent=passed?['底角の見つけ方、ばっちり！','図形を見る目が育ってる！','角度マスター認定！'][Math.floor(Math.random()*3)]:'まちがいだけ復習して仕上げよう';
  $('#review-list').innerHTML=reviews.map((r,i)=>`<div class="review-item"><b>Q${i+1} ${markOf(r)}</b><br>${r.source.text}<br>あなた：${r.raw&&!GraderCore.isBlank(r.raw)?rawTex(r.raw):'なし'} ／ 正しい答え：${answerTex(r.source.answer)}<br>計算：${r.source.process}</div>`).join('');
  const wrong=reviews.filter(r=>!r.ok).map(r=>r.source);$('#wrong-btn').classList.toggle('hidden',!wrong.length);$('#wrong-btn').onclick=()=>start(wrong);
  const hk=`${KEY}-high-${level}`;storage.set(hk,String(Math.max(score,Number(storage.get(hk,0)))));
  const hist=safeHistory();hist.unshift({level,score,passed,date:new Date().toLocaleString('ja-JP')});storage.set(`${KEY}-history`,JSON.stringify(hist.slice(0,20)));
  if(passed&&window.confetti)confetti({particleCount:130,spread:75,origin:{y:.62}});typeset();
}
// 欄は1つを使い回すので、起動時に1回だけ設定する（問題ごとに呼ぶと Enter が重なって二重採点になる）
let fieldReady=false;
function setupField(){if(fieldReady)return;fieldReady=true;const mf=$('#answer');GraderCore.setupMathField(mf,{onEnter:()=>{if(!answered)check()}});
  // タッチ端末では欄をタップすると仮想キーボードが出るようにする（物理キーボードの端末では出ない）
  try{mf.setAttribute('math-virtual-keyboard-policy','auto');mf.mathVirtualKeyboardPolicy='auto'}catch(e){}
  onVirtualEnter(mf,()=>{if(!answered)check()})}
$$('.level').forEach(b=>b.onclick=()=>{$$('.level').forEach(x=>x.classList.remove('active'));b.classList.add('active');level=Number(b.dataset.level);renderStart()});
$('#start-btn').onclick=()=>start();$('#submit-btn').onclick=check;$('#hint-btn').onclick=hint;$('#next-btn').onclick=next;
// 締め切ったあとは、ページのどこで Enter を押しても「次へ」と同じ処理をする（採点後はフォーカスが欄から外れるため）。
// 採点した Enter と同じ押下では進まない（「次へ」のガード中・既に処理済みの Enter は受けない）。確認画面やボタン上の Enter は各自の動きに任せる
document.addEventListener('keydown',function(e){
  if(e.key!=='Enter'||e.isComposing||e.keyCode===229||e.repeat||e.defaultPrevented)return;
  const t=e.target,tag=t&&t.tagName;
  if(tag==='BUTTON'||tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||(tag==='MATH-FIELD'&&!t.readOnly&&!t.disabled))return;
  if(document.querySelector('dialog[open], #modal-overlay:not(.hidden)'))return;
  const nb=document.getElementById('next-btn');
  if(!nb||nb.classList.contains('hidden')||nb.offsetParent===null||Date.now()<nextGuardUntil)return;
  e.preventDefault();nb.click();
});
$('#retry-btn').onclick=()=>start();$('#home-btn').onclick=()=>{screen('#start-screen');renderStart()};$('#quit-btn').onclick=()=>{screen('#start-screen');renderStart()};
$('#reset-btn').onclick=()=>{if(confirm('学習履歴と最高スコアをリセットしますか？')){storage.del(`${KEY}-history`);[1,2,3].forEach(n=>storage.del(`${KEY}-high-${n}`));renderStart()}};
window.addEventListener('load',()=>{setupField();renderStart();typeset()});

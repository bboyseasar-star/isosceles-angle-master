'use strict';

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
  $('#answer').value='';$('#feedback').className='feedback hidden';$('#response-row').classList.remove('has-feedback');
  $('#hint-list').innerHTML='';$('#hint-warning').classList.add('hidden');$('#hint-btn').disabled=false;
  $('#submit-btn').classList.remove('hidden');$('#next-btn').classList.add('hidden');typeset();$('#answer').focus();
}
function pointForA(apex){
  const rad=apex*Math.PI/180, halfBase=Math.min(150,Math.max(36,205*Math.tan(rad/2)));
  return {left:220-halfBase,right:220+halfBase};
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
  let {left,right}=pointForA(apex), A=[220,35],B=[left,285],C=[right,285];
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
  const apexE=[330,-10],baseE=[Math.max(8,B[0]-100),B[1]];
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
function numericValue(){
  const raw=String($('#answer').value||'').replace(/\s/g,'').replace(/[０-９]/g,s=>String.fromCharCode(s.charCodeAt(0)-0xFEE0));
  return /^\d+$/.test(raw)?Number(raw):null;
}
function answerTex(n){return `\\( ${n}^{\\circ} \\)`}
function finish(ok,giveup=false){
  answered=true;if(ok)score+=Math.round(100/questions.length);
  const got=numericValue(),fb=$('#feedback');fb.className=`feedback ${ok?'ok':giveup?'giveup':'ng'}`;
  const mistake=!giveup&&got===180-current.answer&&current.type==='A'?'底角は2つあるよ。最後に \\( 2 \\) で割ろう！':'三角形の内角の和は \\( 180^{\\circ} \\) だよ。';
  fb.innerHTML=ok?`⭕ 正解！<br>正しい答え：${answerTex(current.answer)}`:
    `${giveup?'答えを確認しました。':'おしい！'}<br>あなたの解答：${got==null?'（なし）':answerTex(got)}<br>正しい答え：${answerTex(current.answer)}${giveup?'':`<br>${mistake}`}<br>計算：${current.process}`;
  reviews.push({source:current,ok,got});$('#score').textContent=`${score}点`;$('#response-row').classList.add('has-feedback');
  $('#diagram').innerHTML=diagram(current.diagram,true);$('#submit-btn').classList.add('hidden');$('#next-btn').classList.remove('hidden');$('#hint-btn').disabled=true;
  if(ok&&window.confetti)confetti({particleCount:55,spread:55,origin:{y:.68}});typeset();
}
function check(){if(answered)return;const got=numericValue();if(got==null){$('#feedback').className='feedback ng';$('#feedback').textContent='数字を入力してね。';return}finish(got===current.answer)}
function hint(){
  if(answered)return;
  const last=current.hints.length-1;
  if(hintsShown===last){
    if(!confirm('次のヒントは答えです。見ると、この問題は不正解で確定します。表示しますか？'))return;
    const item=document.createElement('div');item.className='hint-item answer';item.innerHTML=`ヒント${hintsShown+1}：${current.hints[hintsShown]}`;$('#hint-list').append(item);finish(false,true);typeset();return;
  }
  const item=document.createElement('div');item.className='hint-item';item.innerHTML=`ヒント${hintsShown+1}：${current.hints[hintsShown]}`;$('#hint-list').append(item);hintsShown++;
  $('#hint-warning').classList.toggle('hidden',hintsShown!==last);typeset();
}
function next(){index++;index>=questions.length?result():show()}
function result(){
  screen('#result-screen');const passed=score>=80;$('#result-score').textContent=`${score}点`;
  $('#result-message').textContent=passed?['底角の見つけ方、ばっちり！','図形を見る目が育ってる！','角度マスター認定！'][Math.floor(Math.random()*3)]:'まちがいだけ復習して仕上げよう';
  $('#review-list').innerHTML=reviews.map((r,i)=>`<div class="review-item"><b>Q${i+1} ${r.ok?'⭕ 正解':'🔁 復習'}</b><br>正しい答え：${answerTex(r.source.answer)}<br>計算：${r.source.process}</div>`).join('');
  const wrong=reviews.filter(r=>!r.ok).map(r=>r.source);$('#wrong-btn').classList.toggle('hidden',!wrong.length);$('#wrong-btn').onclick=()=>start(wrong);
  const hk=`${KEY}-high-${level}`;storage.set(hk,String(Math.max(score,Number(storage.get(hk,0)))));
  const hist=safeHistory();hist.unshift({level,score,passed,date:new Date().toLocaleString('ja-JP')});storage.set(`${KEY}-history`,JSON.stringify(hist.slice(0,20)));
  if(passed&&window.confetti)confetti({particleCount:130,spread:75,origin:{y:.62}});typeset();
}
function forceHalf(){
  const mf=$('#answer');mf.setAttribute('inputmode','latin');mf.addEventListener('compositionend',e=>{if(!e.data)return;const s=e.data.replace(/[０-９]/g,x=>String.fromCharCode(x.charCodeAt(0)-0xFEE0));mf.value='';mf.insert(s)});
}
$$('.level').forEach(b=>b.onclick=()=>{$$('.level').forEach(x=>x.classList.remove('active'));b.classList.add('active');level=Number(b.dataset.level);renderStart()});
$('#start-btn').onclick=()=>start();$('#submit-btn').onclick=check;$('#hint-btn').onclick=hint;$('#next-btn').onclick=next;
$('#retry-btn').onclick=()=>start();$('#home-btn').onclick=()=>{screen('#start-screen');renderStart()};$('#quit-btn').onclick=()=>{screen('#start-screen');renderStart()};
$('#reset-btn').onclick=()=>{if(confirm('学習履歴と最高スコアをリセットしますか？')){storage.del(`${KEY}-history`);[1,2,3].forEach(n=>storage.del(`${KEY}-high-${n}`));renderStart()}};
window.addEventListener('load',()=>{forceHalf();renderStart();typeset()});

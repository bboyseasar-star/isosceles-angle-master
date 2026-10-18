'use strict';

const NitohenQuestions = (() => {
  const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const choice = a => a[rnd(0, a.length - 1)];
  const shuffle = a => {
    const copy = [...a];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = rnd(0, i);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  const id = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  const degree = n => `\\( ${n}^{\\circ} \\)`;

  function typeA(level = 1) {
    const apex = level === 1 ? choice([20,40,50,60,80,100,120,140]) : rnd(10, 80) * 2;
    const base = (180 - apex) / 2;
    return {
      id:id(), type:'A', title:'頂角から底角を求めよう', answer:base,
      text:`\\( \\triangle ABC \\) は、\\( AB=AC \\) の二等辺三角形です。\\( \\angle BAC=${apex}^{\\circ} \\) のとき、\\( \\angle ABC=x \\) の大きさを求めなさい。`,
      target:'ABC', diagram:{ mode:'apex', apex, xAt:'B', equal:'sides' },
      hints:[
        `\\( AB=AC \\) なので、底角 \\( \\angle ABC \\) と \\( \\angle ACB \\) は等しいよ。`,
        `三角形の内角の和から、底角2つ分は \\( 180^{\\circ}-${apex}^{\\circ}=${180-apex}^{\\circ} \\)。`,
        `\\( ${180-apex}^{\\circ}\\div2=${base}^{\\circ} \\)。答えは \\( x=${base}^{\\circ} \\)。`
      ],
      process:`\\( (180^{\\circ}-${apex}^{\\circ})\\div2=${base}^{\\circ} \\)`
    };
  }
  function typeB(level = 1) {
    const base = level === 1 ? choice([20,30,40,50,60,70,80]) : rnd(12, 80);
    const apex = 180 - base * 2;
    return {
      id:id(), type:'B', title:'底角から頂角を求めよう', answer:apex,
      text:`\\( \\triangle ABC \\) は、\\( AB=AC \\) の二等辺三角形です。\\( \\angle ABC=${base}^{\\circ} \\) のとき、\\( \\angle BAC=x \\) の大きさを求めなさい。`,
      target:'BAC', diagram:{ mode:'base', base, xAt:'A', equal:'sides' },
      hints:[
        `\\( AB=AC \\) だから、もう1つの底角も \\( \\angle ACB=${base}^{\\circ} \\)。`,
        `三角形の内角の和より、\\( x+${base}^{\\circ}+${base}^{\\circ}=180^{\\circ} \\)。`,
        `\\( x=180^{\\circ}-${base*2}^{\\circ}=${apex}^{\\circ} \\)。`
      ],
      process:`\\( 180^{\\circ}-${base}^{\\circ}\\times2=${apex}^{\\circ} \\)`
    };
  }
  function typeC() {
    const variant = choice(['apex-exterior','base-exterior']);
    if (variant === 'apex-exterior') {
      const exterior = rnd(50, 85) * 2;
      const apex = 180 - exterior, base = exterior / 2;
      return {
        id:id(), type:'C', title:'外角と底角をつなげよう', answer:base,
        text:`\\( \\triangle ABC \\) は、\\( AB=AC \\) の二等辺三角形です。辺 \\( BA \\) を \\( A \\) の先へ延長した点を \\( E \\) とします。\\( \\angle EAC=${exterior}^{\\circ} \\) のとき、\\( \\angle ABC=x \\) を求めなさい。`,
        target:'ABC', diagram:{ mode:'apexExterior', apex, exterior, xAt:'B', equal:'sides' },
        hints:[
          `外角 \\( \\angle EAC \\) と内角 \\( \\angle BAC \\) の和は \\( 180^{\\circ} \\)。`,
          `\\( \\angle BAC=180^{\\circ}-${exterior}^{\\circ}=${apex}^{\\circ} \\)。底角2つ分は \\( ${exterior}^{\\circ} \\)。`,
          `\\( x=${exterior}^{\\circ}\\div2=${base}^{\\circ} \\)。`
        ], process:`\\( (180^{\\circ}-(180^{\\circ}-${exterior}^{\\circ}))\\div2=${base}^{\\circ} \\)`
      };
    }
    const base = rnd(15, 75), exterior = 180 - base, apex = 180 - base * 2;
    return {
      id:id(), type:'C', title:'底角の外角から考えよう', answer:apex,
      text:`\\( \\triangle ABC \\) は、\\( AB=AC \\) の二等辺三角形です。辺 \\( CB \\) を \\( B \\) の先へ延長した点を \\( E \\) とします。\\( \\angle ABE=${exterior}^{\\circ} \\) のとき、\\( \\angle BAC=x \\) を求めなさい。`,
      target:'BAC', diagram:{ mode:'baseExterior', base, exterior, xAt:'A', equal:'sides' },
      hints:[
        `内角 \\( \\angle ABC \\) と外角 \\( \\angle ABE \\) の和は \\( 180^{\\circ} \\)。`,
        `\\( \\angle ABC=180^{\\circ}-${exterior}^{\\circ}=${base}^{\\circ} \\)。底角だから \\( \\angle ACB \\) も \\( ${base}^{\\circ} \\)。`,
        `\\( x=180^{\\circ}-${base}^{\\circ}\\times2=${apex}^{\\circ} \\)。`
      ], process:`\\( 180^{\\circ}-(180^{\\circ}-${exterior}^{\\circ})\\times2=${apex}^{\\circ} \\)`
    };
  }
  function typeD() {
    const variant = choice(['right','equilateral','bisected']);
    if (variant === 'equilateral') return {
      id:id(), type:'D', title:'正三角形の角', answer:60,
      text:'\\( \\triangle ABC \\) は正三角形です。\\( \\angle BAC=x \\) の大きさを求めなさい。',
      target:'BAC', diagram:{ mode:'equilateral', xAt:'A', equal:'all' },
      hints:['正三角形は3つの辺がすべて等しいよ。','3つの角もすべて等しく、合計は \\( 180^{\\circ} \\)。','\\( 180^{\\circ}\\div3=60^{\\circ} \\)。答えは \\( x=60^{\\circ} \\)。'],
      process:'\\( 180^{\\circ}\\div3=60^{\\circ} \\)'
    };
    if (variant === 'bisected') {
      const apex = choice([40,60,80,100,120]), half = apex / 2;
      return {
        id:id(), type:'D', title:'頂角の二等分線', answer:half,
        text:`\\( \\triangle ABC \\) は、\\( AB=AC \\) の二等辺三角形です。\\( \\angle BAC=${apex}^{\\circ} \\) で、\\( AD \\) は \\( \\angle BAC \\) の二等分線です。\\( \\angle BAD=x \\) を求めなさい。`,
        target:'BAD', diagram:{ mode:'bisected', apex, xAt:'halfA', equal:'sides' },
        hints:['二等分線は、1つの角を同じ大きさの2つの角に分ける線。',`\\( \\angle BAD=\\angle DAC \\) で、2つの和は \\( ${apex}^{\\circ} \\)。`,`\\( x=${apex}^{\\circ}\\div2=${half}^{\\circ} \\)。`],
        process:`\\( ${apex}^{\\circ}\\div2=${half}^{\\circ} \\)`
      };
    }
    return {
      id:id(), type:'D', title:'直角二等辺三角形', answer:45,
      text:'\\( \\triangle ABC \\) は、\\( AC=BC \\)、\\( \\angle ACB=90^{\\circ} \\) の直角二等辺三角形です。\\( \\angle BAC=x \\) を求めなさい。',
      target:'BAC', diagram:{ mode:'right', xAt:'A', equal:'legs' },
      hints:['\\( AC=BC \\) なので、向かい合う角 \\( \\angle BAC \\) と \\( \\angle ABC \\) は等しい。','2つの鋭角の和は \\( 180^{\\circ}-90^{\\circ}=90^{\\circ} \\)。','\\( x=90^{\\circ}\\div2=45^{\\circ} \\)。'],
      process:'\\( (180^{\\circ}-90^{\\circ})\\div2=45^{\\circ} \\)'
    };
  }
  function typeE() {
    const variant = choice(['equal-base','angle-sum']);
    if (variant === 'equal-base') {
      const x = rnd(15, 30);
      const base = 2 * x + 10;
      const apex = 180 - base * 2;
      const rightConstant = 10 - x;
      const rightExpr = rightConstant < 0 ? `3x-${Math.abs(rightConstant)}` : `3x+${rightConstant}`;
      return {
        id:id(), type:'E', title:'底角の文字式から求めよう', answer:base, x,
        text:`\\( \\triangle ABC \\) は、\\( AB=AC \\) の二等辺三角形です。\\( \\angle ABC=(2x+10)^{\\circ} \\)、\\( \\angle ACB=(${rightExpr})^{\\circ} \\) のとき、\\( \\angle ABC \\) の大きさを求めなさい。`,
        target:'ABC',
        diagram:{ mode:'algebraBase', apex, equal:'sides', angleLabels:{ B:'2𝑥+10', C:rightExpr.replace('x','𝑥') } },
        hints:[
          `\\( AB=AC \\) なので、底角 \\( \\angle ABC \\) と \\( \\angle ACB \\) は等しい。まず文字式どうしを等しくします。`,
          `底角の文字式を等しくして、方程式 \\( 2x+10=${rightExpr} \\) を作ります。`,
          `両辺から \\( 2x \\) を引き、文字の項を片側に集めてみよう。`,
          `方程式を解くと、\\( x=${x} \\) です。まだ求める角度ではないので、最後に代入します。`,
          `\\( x=${x} \\) を \\( 2x+10 \\) に代入すると、\\( 2\\times${x}+10=${base} \\)。答えは \\( \\angle ABC=${base}^{\\circ} \\)。`
        ],
        process:`\\( 2x+10=${rightExpr} \\) から \\( x=${x} \\)。したがって \\( \\angle ABC=2\\times${x}+10=${base}^{\\circ} \\)。`
      };
    }
    const templates = [
      { x:35, a:'2x+20', b:'x+10', apex:90, base:45 },
      { x:30, a:'x+20', b:'2x+5', apex:50, base:65 },
      { x:30, a:'3x', b:'x+15', apex:90, base:45 }
    ];
    const t = choice(templates);
    const askApex = choice([true, false]);
    return {
      id:id(), type:'E', title:'内角の和で方程式を作ろう', answer:askApex ? t.apex : t.base, x:t.x,
      text:`\\( \\triangle ABC \\) は、\\( AB=AC \\) の二等辺三角形です。\\( \\angle BAC=(${t.a})^{\\circ} \\)、\\( \\angle ABC=(${t.b})^{\\circ} \\) のとき、\\( \\angle ${askApex ? 'BAC' : 'ABC'} \\) の大きさを求めなさい。`,
      target:askApex ? 'BAC' : 'ABC',
      diagram:{ mode:'algebraSum', apex:t.apex, equal:'sides', angleLabels:{ A:t.a.replace(/x/g,'𝑥'), B:t.b.replace(/x/g,'𝑥'), C:t.b.replace(/x/g,'𝑥') } },
      hints:[
        `\\( AB=AC \\) なので、\\( \\angle ABC=\\angle ACB=(${t.b})^{\\circ} \\) です。`,
        `三角形の内角の和から、\\( (${t.a})+2(${t.b})=180 \\) という方程式を作ります。`,
        `かっこを外して、\\( x \\) の項と数の項をそれぞれまとめよう。`,
        `方程式を解くと、\\( x=${t.x} \\) です。次に、問題で求める角の式へ代入します。`,
        `代入すると、\\( \\angle BAC=${t.apex}^{\\circ} \\)、\\( \\angle ABC=${t.base}^{\\circ} \\)。答えは \\( \\angle ${askApex ? 'BAC' : 'ABC'}=${askApex ? t.apex : t.base}^{\\circ} \\) です。`
      ],
      process:`\\( (${t.a})+2(${t.b})=180 \\) を解いて \\( x=${t.x} \\)。よって答えは \\( ${askApex ? t.apex : t.base}^{\\circ} \\)。`
    };
  }
  // 同じ回に同じ問題（同じ問題文）が2回出ないように、重なったら作り直す
  function unique(makers) {
    const seen = new Set();
    return makers.map(mk => {
      let q, tries = 0;
      do { q = mk(); } while (seen.has(q.text) && ++tries < 30);
      seen.add(q.text);
      return q;
    });
  }
  function make(level) {
    if (level === 3) {
      return shuffle(unique([typeE, typeE, typeD, typeC, () => choice([typeA(2), typeB(2)])]));
    }
    const makers = level === 1 ? [() => typeA(1), () => typeB(1)] : [() => typeA(2), () => typeB(2), typeC];
    return unique(Array.from({ length: 5 }, () => () => choice(makers)()));
  }
  return { make, degree };
})();

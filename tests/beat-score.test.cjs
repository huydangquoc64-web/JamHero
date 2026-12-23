const test = require('node:test');
const assert = require('node:assert/strict');
const {applyJudgementToStats, beatTier} = require('../assets/game.js');
const fresh = () => ({maxPerfect:0,maxCombo:0,perfect:0,combo:0,score:0,counts:[0,0,0,0,0]});

test('Beat Up rewards mixed hits at the exact thresholds, without a Perfect streak bonus', () => {
  const s = fresh();
  const hit = j => applyJudgementToStats(s,j,{beatUp:true}).deltaPts;
  for(let k=1;k<100;k++) assert.equal(hit('PERFECT'),500);
  assert.equal(hit('COOL'),325);
  assert.equal(s.combo,100);
  assert.equal(s.perfect,0);
  for(let k=101;k<400;k++) assert.equal(hit('GREAT'),520);
  assert.equal(hit('GREAT'),640);
  assert.equal(s.combo,400);
  assert.equal(hit('PERFECT'),800);
  assert.equal(hit('BAD'),100);
  assert.equal(beatTier(s.combo).color,null);
  assert.equal(hit('GREAT'),400);
  assert.equal(hit('MISS'),0);
  assert.equal(s.combo,0);
});
test('Beat Up Accuracy 1M normalizes full combo across the tier boundaries',()=>{
  for(const totalBars of [1,99,100,399,400,1500]){
    const s=fresh();
    for(let i=0;i<totalBars;i++)
      applyJudgementToStats(s,'PERFECT',{beatUp:true,totalBars,scoringMode:'accuracy'});
    assert.equal(s.score,1000000);
  }
});

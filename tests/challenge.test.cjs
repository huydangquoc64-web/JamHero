const test=require('node:test');
const assert=require('node:assert/strict');
const {challengeProgress:goal}=require('../assets/game.js');
const stats={counts:[3,7,0,0,0],maxCombo:10,maxPerfect:2};
test('Personal goals use actual chart length and separate combo from Perfect streak',()=>{
  assert.equal(goal('combo',stats,50).passed,true);
  assert.equal(goal('combo',stats,51).passed,false);
  assert.equal(goal('perfect',stats,10).passed,true);
  assert.equal(goal('perfect',stats,11).passed,false);
  assert.equal(goal('streak',stats,10).passed,false);
  assert.equal(goal('streak',{...stats,maxPerfect:3},10).passed,true);
  assert.equal(goal('',stats,10),null);
});
test('No Miss requires a complete, nonempty round with no misses',()=>{
  assert.equal(goal('clean',stats,10,true).passed,true);
  assert.equal(goal('clean',stats,10,false).passed,false);
  assert.equal(goal('clean',stats,11,true).passed,false);
  assert.equal(goal('clean',{...stats,counts:[3,6,0,0,1]},10,true).passed,false);
  assert.equal(goal('clean',stats,0,true).passed,false);
});

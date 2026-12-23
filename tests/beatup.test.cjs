const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../assets/beatup.js');
const make=(song,difficulty,extra={})=>create({song,keyMode:6,difficulty,seed:88,...extra}).notes;
for(const bpm of [80,120,160]){
  test('Six-key automatic layers keep real onsets at '+bpm+' BPM',()=>{
    const autoCues=Array.from({length:64},(_,i)=>[1000+i*15000/bpm,i%4===0?3:i%2===0?2:1]);
    const song={isMp3:true,bpm,autoCues,duration:20};
    let last=[];
    for(const level of ['Easy','Normal','Hard','Expert']){
      const notes=make(song,level);
      assert.deepEqual(notes,make(song,level));
      assert.ok(last.length<notes.length);
      assert.ok(last.every(t=>notes.some(n=>n.time===t)));
      assert.ok(notes.every(n=>autoCues.some(([ms])=>ms/1000===n.time)));
      assert.ok(notes.every(n=>n.lane>=0&&n.lane<6));
      last=notes.map(n=>n.time);
    }
    assert.equal(last.length,64);
    const notes=make(song,'Expert');
    for(let i=1;i<notes.length;i++)assert.notEqual(notes[i].lane<3,notes[i-1].lane<3);
  });
}
test('Do not replace short clips with synthetic beats',()=>{
  const song={isMp3:true,duration:20,bpm:120,autoCues:[[700,3],[1200,3]]};
  assert.deepEqual(make(song,'Normal').map(n=>n.time),[.7,1.2]);
});
test('Sustained MIDI lane remains available until release',()=>{
  const Piano=Array.from({length:18},(_,i)=>({t:1+i*.125,d:i?.1:1.5,v:1}));
  const notes=make({tracks:{Piano},bpm:120,duration:6},'Expert');
  assert.equal(notes[0].hold,1.5);
  assert.ok(notes.slice(1).every(n=>n.time>=2.62||n.lane!==notes[0].lane));
});

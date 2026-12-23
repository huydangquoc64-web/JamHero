const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
function load(localStorage) {
  const context = vm.createContext({document:{documentElement:{}}, localStorage});
  for (const file of ['i18n','game']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets',file+'.js'),'utf8'),context);
  }
  return context;
}
test('Language is local, persists across reloads, and does not alter Space timing',()=>{
  const data = new Map();
  const storage = {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const {JamHeroI18n:i18n,JamHero:{Game},document}=load(storage);
  const schedule=()=>Game.auditionSchedule({bpm:120,duration:80}).bars.map(b=>b.spaceTargetTime);
  const vi=schedule();
  assert.equal(document.documentElement.lang,'vi');
  assert.equal(i18n.text('Sảnh nhảy'),'Sảnh nhảy');
  i18n.toggle();
  assert.equal(i18n.text('Sảnh nhảy'),'Dance lobby');
  assert.equal(Game.challenges.clean,'Finish without a Miss');
  assert.equal(load(storage).JamHeroI18n.lang,'en');
  assert.deepEqual(schedule(),vi);
  i18n.toggle();
  assert.equal(load(storage).JamHeroI18n.lang,'vi');
});
test('Unavailable storage and missing translations are safe',()=>{
  const {JamHeroI18n:i18n}=load();
  i18n.toggle();
  assert.equal(i18n.text('Thư viện'),'Library');
  assert.equal(i18n.text('Phải Lòng Cô Đơn'),'Phải Lòng Cô Đơn');
});

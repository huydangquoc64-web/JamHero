const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const source = readFileSync(require.resolve('../assets/free4talk.js'), 'utf8');

function app(id,role,list){
  const sent=[];
  const parent={postMessage:m=>sent.push(m)};
  let receive;
  const window={parent,location:{href:'http://localhost:3456/'},addEventListener:(type,fn)=>{receive=fn}};
  vm.runInNewContext(source,{window,console,setTimeout,clearTimeout});
  const bridge=window.JamHero.createFree4TalkBridge();
  const send=(cmd,data,from)=>receive({source:parent,origin:'http://localhost:6969',data:{cmd,data,from}});
  let readyCount=0;
  bridge.on('ready',()=>readyCount++);
  bridge.on('participantList',()=>bridge.broadcastTcp({type:'HELLO'}));
  bridge.sendReady();
  send('ME',{id,role});
  send('PARTICIPANT_LIST',list);
  send('DISPLAY_MODE','NORMAL');
  assert.deepEqual(sent.map(m=>m.cmd),['READY']);
  send('READY');send('READY');
  assert.equal(readyCount,1);
  return {bridge,send,sent};
}

test('owner stays host on a guest-only update and guest sees the same host',()=>{
  const owner={id:'z',role:'OWNER'},guest={id:'a',role:'GUEST'};
  const a=app('z','OWNER',[owner]);
  a.send('PARTICIPANT_LIST',[guest]);
  const b=app('a','GUEST',[guest,{id:'z',role:' owner '}]);
  assert.equal(a.bridge.isEffectiveHost(),true);
  assert.equal(b.bridge.isEffectiveHost(),false);
  assert.equal(a.sent.at(-1).to,'a');
  assert.equal(b.sent.at(-1).to,'z');
  b.send('PARTICIPANT_LIST',[guest,{id:'z'}]);
  assert.equal(b.bridge.getEffectiveHostId(),'z');
  b.send('PARTICIPANT_LIST',[guest]);
  assert.equal(b.bridge.isEffectiveHost(),true);
});
test('duplicate rows, numeric zero and a subsequent owner assignment',()=>{
  const {bridge,send}=app(0,'OWNER',[{id:1,role:'guest'},{id:1},null]);
  assert.equal(bridge.getState().participantList.length,2);
  assert.equal(bridge.getEffectiveHostId(),'0');
  send('PARTICIPANT_LIST',[{id:1,role:'OWNER'},{id:0,role:'GUEST'}]);
  assert.equal(bridge.getEffectiveHostId(),'1');
});

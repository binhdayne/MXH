const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
test('diary story reveals one sourced step at a time and can be replayed',()=>{
 const elements=new Map();
 const create=()=>({children:[],dataset:{},append(item){this.children.push(item)},replaceChildren(){this.children=[]}});
 const get=id=>{if(!elements.has(id))elements.set(id,create());return elements.get(id)};
 const context={document:{getElementById:get,createElement:create}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/dist/history-library.js','utf8'),context);
 const data=require('./dist/graph.json'),opened=[];
 context.AtlasHistory.startDiary(data,id=>opened.push(id));
 const steps=['WROTE','HID_AT','LOCATED_IN'];
 for(let i=0;i<steps.length;i++){
  const nodes=get('diary-chain').children.filter(n=>n.className==='story-node');
  assert.equal(nodes.length,i+2);
  assert.equal(get('diary-back').disabled,i===0);
  assert.equal(data.edges.find(e=>e.id===get('diary-proof').dataset.reviewEdge).relation,steps[i]);
  if(i===2){assert.equal(nodes.at(-1).textContent,'Amsterdam');nodes.at(-1).onclick();assert.deepEqual(opened,['history:topic:amsterdam'])}
  get('diary-next').onclick();
 }
 assert.equal(get('diary-progress').textContent,'Bước 1 / 3');
 get('diary-next').onclick();get('diary-back').onclick();
 assert.equal(get('diary-progress').textContent,'Bước 1 / 3');
});

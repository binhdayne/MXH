const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

test('profile selects a three-hop route, preserves citation direction and restores the neighborhood',()=>{
 const graph=require('./dist/graph.json');
 const nodes=new Map(graph.nodes.map(n=>[n.id,n])),adj=new Map(graph.nodes.map(n=>[n.id,[]]));
 for(const e of graph.edges){adj.get(e.source).push(e);adj.get(e.target).push(e)}
 const selected=graph.nodes.find(n=>n.name==='Nhật ký Anne Frank');
 const target=graph.nodes.find(n=>n.name==='Amsterdam');
 const elements=new Map();
 const element=()=>({value:'',children:[],replaceChildren(...items){this.children=items},append(...items){this.children.push(...items)}});
 const $=id=>{if(!elements.has(id))elements.set(id,element());return elements.get(id)};
 $('hops').value='3';$('neighborlimit').value='90';$('sign').value='all';
 const displays=[],inspected=[];
 const context={data:graph,nodes,adj,selected,$,Option:function(label,value){this.label=label;this.value=value},
  egoView:{setData(...args){displays.push(args)}},document:{createElement:element},
  rel:{WROTE:'viết',HID_AT:'ẩn náu tại',LOCATED_IN:'nằm tại'},inspector:{open(id){inspected.push(id)}}};
 const app=fs.readFileSync(__dirname+'/dist/app.js','utf8');
 vm.runInNewContext(app.slice(app.indexOf('function allowed('),app.indexOf('function setQuestionPanelOpen('))+';draw()',context);
 const picker=$('path-target');
 assert.ok(picker.children.some(o=>o.value===target.id));
 picker.value=target.id;picker.onchange();
 assert.deepEqual(Array.from(displays.at(-1)[1],e=>e.relation),['WROTE','HID_AT','LOCATED_IN']);
 for(const line of $('path-steps').children)line.children[1].onclick();
 assert.deepEqual(inspected,Array.from(displays.at(-1)[1],e=>e.id));
 picker.value='';picker.onchange();
 assert.ok(displays.at(-1)[0].length>4);
});

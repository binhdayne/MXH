// Controller tests with DOM adapters. Real-browser layout is verified separately.
const {test}=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const localization=require('./dist/vi-labels.js');
const model=require('./dist/explore-model.js'),graph=require('./dist/graph-model.js'),data=require('./dist/graph.json');
const html=fs.readFileSync(__dirname+'/dist/index.html','utf8');
function setup(){
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]),elements=new Map(ids.map(id=>[id,{id,value:'',textContent:'',innerHTML:'',checked:false,disabled:false,hidden:false,setAttribute(k,v){this[k]=v},replaceChildren(){this.innerHTML=''}}]));
 const get=id=>{assert.ok(elements.has(id),'Missing HTML element '+id);return elements.get(id)};
 get('time-mode').value='year';get('time-speed').value='3000';
 const events={},timers=new Map();let next=1;
 const context=vm.createContext({ExploreModel:model,AtlasVietnamese:localization,document:{getElementById:get,hidden:false,addEventListener:(type,fn)=>events[type]=fn},setInterval:(fn,ms)=>{const id=next++;timers.set(id,{fn,ms});return id},clearInterval:id=>timers.delete(id)});
 vm.runInContext(fs.readFileSync(__dirname+'/dist/time-machine.js','utf8'),context);
 const overview={nodes:new Map(data.nodes.map(n=>[n.id,n])),options:{relations:{}},apply(){this.calls=(this.calls||0)+1;const year=get('overview-year').value;this.result=machine.render(data,year)}};
 const machine=new context.TimeMachine(overview);return {get,context,overview,machine,timers,events};
}
test('playback starts at 1939, advances to 1945 and stops without looping',()=>{
 const {get,machine,timers,overview}=setup();machine.play();assert.equal(get('overview-year').value,'1939');assert.equal(timers.size,1);
 const tick=[...timers.values()][0].fn;for(let i=0;i<6;i++)tick();
 assert.equal(get('overview-year').value,'1945');assert.equal(timers.size,0);assert.equal(get('time-play')['aria-pressed'],'false');assert.equal(overview.calls,7);
});
test('loop, slider, all-years and hidden-tab controls keep state synchronized',()=>{
 const {get,machine,timers,overview,context,events}=setup();get('time-loop').checked=true;machine.play();
 const tick=[...timers.values()][0].fn;for(let i=0;i<7;i++)tick();assert.equal(get('overview-year').value,'1939');assert.equal(timers.size,1);
 get('time-slider').value='1941';get('time-slider').oninput();assert.equal(get('overview-year').value,'1941');assert.equal(timers.size,0);
 get('time-mode').value='history';get('time-mode').onchange();assert.equal(overview.result.current.length,data.edges.filter(e=>model.atYear(e,1941,'history')).length);
 get('time-all').onclick();assert.equal(get('overview-year').value,'');assert.equal(get('time-year').textContent,'Toàn giai đoạn');
 machine.play();context.document.hidden=true;events.visibilitychange();assert.equal(timers.size,0);
});
test('overview year frame respects kind and relation filters',()=>{
 const {get,machine}=setup();
 const base=graph.filterGraph(data,{relation:'LED_GOVERNMENT'});const f=machine.render(base,'1941');
 assert.equal(f.current.length,1);assert.equal(f.current[0].relation,'LED_GOVERNMENT');assert.match(get('time-summary').textContent,/1940 → 1941/);
});
test('page assets and inspector fields are wired in the served HTML',()=>{
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'duplicate element IDs');
 for(const id of ['edge-inspector','edge-variant','edge-variants','edge-provenance','edge-excerpt','edge-quote','review-export','review-queue','review-filter'])assert.ok(ids.includes(id),id);
 assert.ok(!ids.includes('edge-id'),'inspector omits internal record IDs');
 assert.ok(!ids.includes('review-form'),'inspector no longer has a review form');
 const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1].split('?')[0]);
 for(const file of scripts)assert.ok(fs.existsSync(__dirname+'/dist/'+file),file);
 assert.ok(scripts.indexOf('explore-model.js')<scripts.indexOf('evidence.js'));
 assert.ok(scripts.indexOf('time-machine.js')<scripts.indexOf('network.js'));
 assert.ok(scripts.indexOf('evidence.js')<scripts.indexOf('app.js'));
});

test('inspector opens evidence and preserves a previously saved local review',()=>{
 const {context,get}=setup(),values=new Map();
 context.localStorage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};
 const dialog=get('edge-inspector');dialog.querySelector=()=>({});dialog.showModal=()=>{dialog.open=true};
 const edge=data.edges.find(e=>e.relation==='LED_GOVERNMENT');
 new model.ReviewStore(context.localStorage).save(edge,{
  status:'approved',reviewer:'QA',note:'Đã đối chiếu.',suggestion:'',
  checks:Object.fromEntries(model.criteria.map(key=>[key,true]))
 });
 vm.runInContext(fs.readFileSync(__dirname+'/dist/evidence.js','utf8'),context);
 const inspector=new context.EdgeInspector(data,{LED_GOVERNMENT:'lãnh đạo chính phủ'});
 inspector.open(edge.id);
 assert.equal(dialog.open,true);
 assert.match(get('edge-identity').textContent,/Adolf Hitler → Nazi Germany/);
 assert.equal(get('edge-quote').textContent,edge.evidence.trim());
 assert.equal(get('edge-excerpt').hidden,false);
 const election=data.edges.find(item=>item.method==='table'&&item.evidence==='Nannie Penn (Communist) 0.2%');
 inspector.open(election.id);
 assert.equal(get('edge-excerpt-title').textContent,'Kết quả bầu cử');
 assert.equal(get('edge-quote').textContent,'Nannie Penn (Đảng Cộng sản) · 0,2% số phiếu');
 assert.equal(election.evidence,'Nannie Penn (Communist) 0.2%');
 assert.equal(localization.evidenceExcerpt({method:'table',evidence:'Labour | Richard Adams | 19,782'}).text,
  'Richard Adams (Đảng Lao động) · 19.782 phiếu');
 const noExcerpt=data.edges.find(item=>!item.evidence?.trim());
 inspector.open(noExcerpt.id);
 assert.equal(get('edge-excerpt').hidden,true);
 assert.equal(get('edge-quote').textContent,'');
 assert.equal(inspector.store.get(edge).reviewer,'QA');
 assert.match(get('review-summary').textContent,/Đã đối chiếu 1/);
 assert.ok(edge.human_review_pending,'original graph must retain pending status');
});

const {test}=require('node:test'),assert=require('node:assert/strict');
const {atYear,frame,ReviewStore}=require('./dist/explore-model.js');
const data=require('./dist/graph.json');
const event={id:'event',source:'a',target:'b',relation:'SIGNED',year:1940};
const tenure={id:'tenure',source:'a',target:'b',relation:'LED_GOVERNMENT',start_year:1933,end_year:1942,year:1939};
const checks={source:true,entities:true,relation:true,time:true};
const input={status:'approved',reviewer:'Sinh viên kiểm thử',note:'Đã đọc nguồn và đối chiếu.',checks};
function memory(){const values=new Map();return {getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)}}
test('time machine separates events from tenure and historical accumulation',()=>{
 assert.equal(atYear(event,1940),true);assert.equal(atYear(event,1941),false);
 assert.equal(atYear(event,1941,'history'),true);
 assert.equal(atYear(tenure,1941),true);assert.equal(atYear(tenure,1943),false);
 assert.equal(atYear(tenure,1943,'history'),true);
 assert.equal(atYear({year:null},1941,'history'),false);
});
test('frame differences are between adjacent years, including skipped slider years',()=>{
 const edges=[event,tenure,{id:'unknown',year:null}];
 const f=frame(edges,1941);assert.deepEqual(f.current,[tenure]);assert.deepEqual(f.removed,[event]);assert.deepEqual(f.added,[]);assert.equal(f.unknown,1);
 assert.equal(frame(edges,1939).baseline,true);
 assert.deepEqual(frame(edges,1941,'history').removed,[]);
 assert.equal(frame(edges,1943).removed[0].id,'tenure');
});
test('real historical relation records remain distinct across years',()=>{
 const names=new Map(data.nodes.map(n=>[n.id,n.name]));
 const pair=data.edges.filter(e=>names.get(e.source)==='Nazi Germany'&&names.get(e.target)==='Soviet Union');
 assert.ok(frame(pair,1939).current.some(e=>e.relation==='NON_AGGRESSION_PACT'));
 assert.ok(!frame(pair,1941).current.some(e=>e.relation==='NON_AGGRESSION_PACT'));
 assert.ok(frame(pair,1941).current.some(e=>e.relation==='INVADED'));
 assert.equal(frame(pair,1941,'history').current.length,2);
});
test('reviews require identity, note, and complete checks before acceptance',()=>{
 const store=new ReviewStore(memory());
 assert.throws(()=>store.save(event,{...input,reviewer:''}));
 assert.throws(()=>store.save(event,{...input,note:''}));
 assert.throws(()=>store.save(event,{...input,checks:{}}));
 assert.throws(()=>store.save(event,{...input,status:'invented'}));
 assert.equal(store.history.length,0);
});
test('review persists on reload, retains history and detects changed evidence or time',()=>{
 const storage=memory(),store=new ReviewStore(storage),before=JSON.stringify(event);
 store.save(event,input);const loaded=new ReviewStore(storage);assert.equal(loaded.get(event).status,'approved');assert.equal(loaded.get(event).stale,false);
 assert.equal(loaded.get({...event,evidence:'new evidence'}).stale,true);
 assert.equal(loaded.get({...event,year:1941}).stale,true);
 loaded.save(event,{...input,status:'needs_revision',checks:{},suggestion:'Bổ sung bằng chứng.'});
 assert.equal(loaded.history.length,2);assert.equal(loaded.get(event).status,'needs_revision');
 assert.equal(JSON.stringify(event),before);assert.equal(loaded.export(data).history.length,2);
});
test('storage failures and corrupted content do not silently overwrite reviews',()=>{
 const storage={getItem:()=>null,setItem:()=>{throw Error('quota')}};
 const store=new ReviewStore(storage);assert.throws(()=>store.save(event,input),/quota/);assert.equal(store.get(event),null);assert.equal(store.history.length,0);
 const corrupt=new ReviewStore({getItem:()=>'{bad',setItem:()=>{throw Error('must not overwrite')}});
 assert.ok(corrupt.blocked);assert.throws(()=>corrupt.save(event,input),/Không đọc được/);
});

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {makeIndex}=require('./dist/name-search.js');
const GraphQA=require('./dist/qa.js');
const data=require('./dist/graph.json'),qa=new GraphQA(data),find=makeIndex(data.nodes,qa.names);
test('name suggestions support accents, partial names, aliases and single edits',()=>{
 for(const [query,expected] of [['tojo','Hideki Tōjō'],['lien xo','Soviet Union'],['church','Winston Churchill'],['stlain','Joseph Stalin'],['roosvelt','Franklin D. Roosevelt']]){
  assert.ok(find(query).some(n=>n.name===expected),query);
 }
 assert.deepEqual(find('zzzzunknown'),[]);
});
test('similar and duplicate names retain their distinct graph IDs',()=>{
 const hits=find('Democratic').filter(n=>n.name==='Democratic');
 assert.ok(hits.length>1);
 assert.equal(new Set(hits.map(n=>n.id)).size,hits.length);
 const chosen=hits[1];
 assert.equal(qa.mentions('Democratic',new Map([['democratic',chosen.id]])).ids[0],chosen.id);
 assert.ok(qa.mentions('Democratic').ambiguous.length>1);
});
test('filtered suggestions exclude nodes outside the requested scope',()=>{
 const hits=find('Democratic',{allow:n=>n.country==='US',limit:5});
 assert.ok(hits.length);assert.ok(hits.every(n=>n.country==='US'));
});

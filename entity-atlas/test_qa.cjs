const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const GraphQA=require('./dist/qa.js');
const data=JSON.parse(fs.readFileSync(__dirname+'/dist/graph.json','utf8'));
const qa=new GraphQA(data),id=name=>data.nodes.find(n=>n.name===name).id;
const hitler=id('Adolf Hitler'),stalin=id('Joseph Stalin');
const ask=q=>qa.answer(q,hitler,stalin);
test('Vietnamese two-hop answer uses both stated entities and original directions',()=>{
 const a=ask('Hitler và Stalin có mối liên hệ gì?');assert.equal(a.kind,'path');assert.equal(a.context.length,2);
 assert.equal(a.context[0].source,'Adolf Hitler');assert.equal(a.context[1].source,'Joseph Stalin');assert.match(a.text,/1941/);assert.match(a.text,/1943/);
 assert.ok(a.context.every(e=>e.url?.startsWith('https://en.wikipedia.org/')));
});
test('empty question requests names instead of using an implicit target',()=>{
 const a=ask('');assert.equal(a.kind,'clarify');assert.match(a.text,/Nhập tên hai thực thể/);assert.equal(a.context.length,0);
});
test('declaration question returns outgoing declaration, not invasion or all neighbors',()=>{
 const a=ask('Hitler tuyên chiến với ai năm 1941?');assert.equal(a.kind,'relations');assert.equal(a.context.length,1);
 assert.equal(a.context[0].target,'United States');assert.equal(a.context[0].relation,'DECLARED_WAR_ON');
});
test('unaccented questions work',()=>assert.equal(ask('Hitler tuyen chien voi ai nam 1941?').context.length,1));
test('different question yields a different grounded answer',()=>{
 const a=ask('PageRank của Hitler là bao nhiêu?');assert.equal(a.kind,'ranking');assert.match(a.text,/Adolf Hitler/);assert.equal(a.context.length,0);
 assert.notEqual(a.text,ask('Hitler thuộc cộng đồng nào?').text);
});
test('community membership is read from snapshot',()=>{const a=ask('Hitler thuộc cộng đồng nào?');assert.equal(a.kind,'community');assert.match(a.text,new RegExp('cộng đồng '+(qa.nodes.get(hitler).community+1)))});
test('global ranking and statistics answer without calling an API',()=>{
 assert.equal(ask('Ai có PageRank cao nhất?').kind,'ranking');assert.match(ask('Mạng có bao nhiêu nút và cạnh?').text,new RegExp(String(data.stats.edges)));
});
test('timeline includes events and tenures active in the requested year',()=>{const a=ask('Dòng thời gian của Hitler năm 1941');assert.equal(a.kind,'timeline');assert.ok(a.context.every(e=>e.year===1941||e.start_year<=1941&&1941<=e.end_year));assert.ok(a.context.some(e=>e.relation==='LED_GOVERNMENT'))});
test('year-limited path does not mix 1941 and 1943',()=>assert.equal(ask('Hitler và Stalin có liên hệ gì năm 1941?').kind,'not_found'));
test('missing positive evidence cannot establish personal alliance',()=>{const a=ask('Hitler và Stalin có phải đồng minh không?');assert.equal(a.kind,'not_found');assert.match(a.text,/không khẳng định/)});
test('same endpoints and disconnected endpoints are handled',()=>{
 assert.equal(qa.answer('Quan hệ với Hitler',hitler).kind,'same_entity');
 const isolated=data.nodes.find(n=>n.degree===0);assert.equal(qa.answer('Hitler và '+isolated.name+' có mối liên hệ gì?',hitler).kind,'not_found');
});
test('unknown endpoint cannot silently become Stalin',()=>assert.equal(ask('Hitler và Harry Potter có mối liên hệ gì?').kind,'clarify'));
test('unknown subject cannot silently become current profile',()=>assert.equal(ask('Napoleon có quan hệ với ai?').kind,'clarify'));
test('unsupported facts and out-of-period questions abstain',()=>{
 assert.equal(ask('Hitler sinh ngày nào?').kind,'unsupported');assert.equal(ask('Thời tiết hôm nay?').kind,'unsupported');
 assert.equal(ask('Hitler có quan hệ gì năm 1920?').kind,'unsupported');
});
test('ambiguous party names request disambiguation',()=>assert.equal(ask('Communist có quan hệ gì?').kind,'clarify'));
test('incoming declarations do not reverse an outgoing edge',()=>assert.equal(ask('Ai tuyên chiến với Hitler năm 1941?').kind,'not_found'));
test('a new entity named in the question overrides the current profile',()=>{const a=ask('PageRank của Churchill là bao nhiêu?');assert.match(a.text,/Winston Churchill/)});
test('malicious text is treated as an unsupported question',()=>assert.equal(ask('<img src=x onerror=alert(1)>').kind,'unsupported'));
test('Vietnamese country alias is resolved without confusing English my',()=>{
 const a=ask('Hitler và Mỹ có mối liên hệ gì?');assert.equal(a.kind,'path');assert.equal(a.context[0].target,'United States');
 assert.equal(qa.mentions('my question').ids.length,0);
});
test('person ranking does not return parties as people',()=>{const a=ask('Nhân vật nào có PageRank cao nhất?');assert.match(a.title,/chính khách/);assert.doesNotMatch(a.text,/Democratic|Republican/)});

test('reported Hiter Germany question resolves both names independently of selected profile',()=>{
 const q='Quan hệ của Hiter là Germany';
 assert.deepEqual(qa.mentions(q).ids,[hitler,id('Nazi Germany')]);
 const a=qa.answer(q,stalin,id('United States'));
 assert.equal(a.kind,'path');assert.equal(a.start,hitler);assert.equal(a.target,id('Nazi Germany'));
 assert.equal(a.direct,true);assert.match(a.title,/trực tiếp/);
 assert.equal(a.context.length,1);assert.equal(a.context[0].relation,'LED_GOVERNMENT');assert.match(a.text,/lãnh đạo chính phủ/);assert.match(a.text,/1933–1945/);
 assert.ok(a.context[0].url);assert.equal(a.context[0].start_date,'1933-01-30');assert.equal(a.context[0].end_date,'1945-04-30');
});

test('short Stalin Soviet phrasing returns original direct relation and year',()=>{
 for(const q of ['Stalin với Soviet','Quan hệ của Stalin với Soviet Union','Stalin và Liên Xô','Stalin USSR']){
  const a=ask(q);assert.equal(a.kind,'path',q);assert.equal(a.direct,true,q);
  assert.equal(a.start,stalin);assert.equal(a.target,id('Soviet Union'));
  assert.equal(a.context.length,1);assert.equal(a.context[0].relation,'REPRESENTED');
  assert.equal(a.context[0].source,'Joseph Stalin');assert.equal(a.context[0].target,'Soviet Union');assert.equal(a.context[0].year,1943);
 }
});

test('Germany Soviet pair preserves both the pact and invasion rather than one arbitrary edge',()=>{
 const a=ask('Germany với Soviet');assert.equal(a.direct,true);
 assert.deepEqual(new Set(a.context.map(e=>e.relation)),new Set(['INVADED','NON_AGGRESSION_PACT']));
 assert.deepEqual(new Set(a.context.map(e=>e.year)),new Set([1939,1941]));
 const b=ask('Germany với Soviet năm 1941');assert.equal(b.context.length,1);assert.equal(b.context[0].relation,'INVADED');
});

test('unknown second endpoint in short with-phrasing never falls back to current profile',()=>{
 assert.equal(ask('Stalin với Harry Potter').kind,'clarify');
 assert.equal(ask('Quan hệ của Harry Potter với Germany').kind,'clarify');
});

test('short Soviet alias does not swallow the longer event name',()=>{
 assert.deepEqual(qa.mentions('Soviet–Japanese Neutrality Pact').ids,[id('Soviet–Japanese Neutrality Pact')]);
 assert.equal(qa.mentions('Germanyish Sovietish Hiteration').ids.length,0);
});

test('contextual relation request can still use current profile as the subject',()=>{
 const a=ask('Quan hệ với Stalin');assert.equal(a.kind,'path');assert.equal(a.start,hitler);assert.equal(a.target,stalin);
});

test('leadership questions and year filters retrieve the sourced leadership edge',()=>{
 const a=ask('Hitler lãnh đạo nước nào?');assert.equal(a.kind,'relations');assert.equal(a.context.length,1);assert.equal(a.context[0].relation,'LED_GOVERNMENT');
 for(const year of [1939,1941,1945]){const b=ask('Hitler với nước Đức có mối quan hệ gì năm '+year);assert.equal(b.direct,true);assert.equal(b.context[0].relation,'LED_GOVERNMENT')}
 const incoming=ask('Ai lãnh đạo Germany năm 1941?');assert.equal(incoming.context[0].source,'Adolf Hitler');assert.equal(incoming.context[0].target,'Nazi Germany');
});

test('localized graph renders translated names and accepts both source and Vietnamese names',()=>{
 const {localizeGraph}=require('./dist/vi-labels.js');
 const {makeIndex}=require('./dist/name-search.js');
 const {countryOf}=require('./dist/historical-map.js');
 const localized=localizeGraph(data),engine=new GraphQA(localized);
 const find=makeIndex(localized.nodes,engine.names);
 const result=engine.answer('Hitler tuyên chiến với ai năm 1941?',hitler);
 assert.equal(result.context[0].source,'Adolf Hitler');
 assert.equal(result.context[0].target,'Hoa Kỳ');
 assert.equal(find('Cairo Conference')[0].id,id('Cairo Conference'));
 assert.equal(find('Hội nghị Cairo')[0].id,id('Cairo Conference'));
 assert.equal(find('Republican')[0].name,'Đảng Cộng hòa');
 assert.deepEqual(engine.mentions('Soviet Union').ids,engine.mentions('Liên Xô').ids);
 assert.equal(countryOf(find('Liên Xô')[0]),'SU');
 assert.equal(data.nodes.find(n=>n.id===id('United States')).name,'United States');
});

test('answer graph contains exactly the cited edges and their endpoints',()=>{
 for(const question of ['Hitler và Stalin có mối liên hệ gì?', 'Hitler với nước Đức có mối quan hệ gì?', 'Hitler tuyên chiến với ai năm 1941?']){
  const answer=ask(question);
  const graph=qa.evidenceGraph(answer);
  assert.ok(graph.edges.length,question);
  assert.deepEqual(graph.edges.map(edge=>edge.id),answer.context.map(citation=>citation.edge_id));
  assert.deepEqual(new Set(graph.nodes.map(node=>node.id)),new Set(graph.edges.flatMap(edge=>[edge.source,edge.target])));
 }
 const graph=qa.evidenceGraph(ask('PageRank của Hitler là bao nhiêu?'));
 assert.deepEqual(graph,{nodes:[],edges:[],focus:null});
});

test('profile prompts return a short sourced introduction and remember a referenced subject',()=>{
 const {localizeGraph}=require('./dist/vi-labels.js');
 const engine=new GraphQA(localizeGraph(data));
 const profile=engine.answer('Adof Hitler là ai?',stalin);
 assert.equal(profile.kind,'profile');
 assert.equal(profile.profileId,hitler);
 assert.equal(profile.focusId,hitler);
 assert.equal(profile.context.length,3);
 assert.match(profile.text,/Đức Quốc xã giai đoạn 1933–1945 \[1\]/);
 assert.match(profile.text,/Hoa Kỳ năm 1941 \[3\]/);
 assert.equal(engine.evidenceGraph(profile).focus,hitler);
 const follow=engine.answer('Ông ấy có liên hệ gì với Stalin?',stalin,undefined,profile.focusId);
 assert.equal(follow.kind,'path');
 assert.equal(follow.start,hitler);
 assert.equal(follow.target,stalin);
 assert.equal(follow.focusId,hitler);
 assert.equal(engine.answer('Ông ấy có liên hệ gì với Stalin?',stalin).kind,'clarify');
 assert.equal(engine.answer('Giới thiệu Harry Potter',hitler,undefined,hitler).kind,'clarify');
 assert.equal(engine.answer('Liên Xô là gì?',hitler).profileId,id('Soviet Union'));
});

test('long party names take precedence over standalone Vietnamese country aliases',()=>{
 const localized=require('./dist/vi-labels.js').localizeGraph(data);
 const engine=new GraphQA(localized);
 const query='Liên Xô có liên quan gì đến Đảng Lao động Mỹ';
 assert.deepEqual(engine.mentions(query),{ids:[id('Soviet Union'),id('American Labor')],ambiguous:[]});
 assert.ok(['path','not_found'].includes(engine.answer(query,hitler).kind));
 assert.deepEqual(engine.mentions('Mỹ có quan hệ gì với Đức?').ids,[id('United States'),id('Nazi Germany')]);
 assert.deepEqual(engine.mentions('Hitler đã tuyên chiến với Mỹ năm 1941?').ids,[hitler,id('United States')]);
 assert.ok(engine.mentions('Đảng Lao động là ai?').ambiguous.length>1);
});

test('natural people-list questions share sourced paths and preserve specific relation filters',()=>{
 for(const question of ['Adolf Hitler có liên quan đến những ai', 'Hitler có liên hệ với ai?',
  'Những ai liên quan đến Hitler?', 'Hitler kết nối với những chính khách nào?']){
  const a=ask(question);
  assert.equal(a.kind,'relations',question);
  assert.equal(a.title,'Chính khách liên hệ gián tiếp',question);
  assert.match(a.text,/Joseph Stalin/);
  assert.ok(a.context.length>1&&a.context.length<=10);
  assert.ok(a.context.every(edge=>edge.url));
  assert.equal(qa.evidenceGraph(a).focus,hitler);
 }
 const direct=ask('Liên Xô có liên quan đến những ai?');
 assert.equal(direct.title,'Chính khách liên hệ trực tiếp');
 assert.ok(direct.context.every(edge=>edge.source==='Soviet Union'||edge.target==='Soviet Union'));
 const filtered=ask('Hitler có quan hệ với những ai năm 1941?');
 assert.equal(filtered.kind,'not_found');
 const specific=ask('Hitler tuyên chiến với ai năm 1941?');
 assert.deepEqual(specific.context.map(edge=>edge.relation),['DECLARED_WAR_ON']);
});

test('historical events expose sourced locations and participants',()=>{
 const location=ask('Trân Châu Cảng ở đâu?');
 assert.equal(location.kind,'relations');
 assert.equal(location.context[0].relation,'OCCURRED_AT');
 assert.match(location.text,/Hawaii/);
 const participants=ask('Ai tham gia Cuộc tấn công Trân Châu Cảng?');
 assert.equal(participants.kind,'relations');
 assert.deepEqual(new Set(participants.context.map(edge=>edge.source)),new Set(['United States','Empire of Japan']));
});

test('Vietnamese roster questions return all recorded Republican-NPL nominations',()=>{
 const engine=new GraphQA(require('./dist/vi-labels.js').localizeGraph(data));
 for(const wording of ['có những ai','gồm những ai','có ai']){
  const reply=engine.answer('Cộng hòa–Liên đoàn Phi đảng phái '+wording,hitler);
  assert.equal(reply.kind,'relations');
  assert.deepEqual(new Set(reply.context.map(e=>e.target)),new Set(['William Lemke','Usher L. Burdick']));
  assert.equal(reply.context.length,4);
  assert.ok(reply.context.every(e=>e.relation==='NOMINATES_CANDIDATE'&&e.url));
 }
});

test('Vietnamese profiles skip English leads and family questions do not open the subject profile',()=>{
 const engine=new GraphQA(require('./dist/vi-labels.js').localizeGraph(data));
 const profile=engine.answer('Adolf Hitler là ai?',hitler);
 assert.equal(profile.kind,'profile');
 assert.doesNotMatch(profile.text,/Austrian-born|was an/);
 assert.ok(profile.context.length);
 const family=engine.answer('bố của Adolf Hitler là ai',hitler);
 assert.equal(family.kind,'unsupported');
 assert.equal(family.context.length,0);
});

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const d3=require('./dist/vendor/d3.v7.9.0.min.js');
const {filterEvents,countryOf,countries,groupMapMarkers,placeEventMarkers}=require('./dist/historical-map.js');
const events=require('./dist/historical-events.json');
const graph=require('./dist/graph.json');
const addedEvents=[...require('./dist/battles.json'),...require('./dist/historical-expansion.json')];

test('every mapped event matches an existing event node and a sourced date range',()=>{
 const nodes=graph.nodes.filter(n=>n.kind==='WartimeEvent');
 const mapped=[...events.map(e=>e.node),...addedEvents.map(e=>e.title)];
 assert.ok(mapped.every(name=>nodes.some(n=>n.name===name)));
 for(const event of events){
  const node=nodes.find(n=>n.name===event.node);
  assert.equal(Number(event.start.slice(0,4)),node.year);
  assert.ok(event.start<=event.end);
  assert.match(event.source,/^https:\/\/en.wikipedia.org\/wiki\//);
  assert.ok(Math.abs(event.lat)<=90&&Math.abs(event.lon)<=180);
  for(const code of [event.host,...event.participants])assert.ok(countries[code],code);
  assert.ok(graph.edges.some(e=>e.source===node.id||e.target===node.id));
 }
});

test('the history expansion links every new event to a sourced location and participants',()=>{
 const byName=new Map(graph.nodes.map(n=>[n.name,n]));
 for(const event of addedEvents){
  const node=byName.get(event.title),place=byName.get(event.place);
  assert.equal(node.kind,'WartimeEvent');
  assert.equal(place.kind,'WartimePlace');
  const edges=graph.edges.filter(e=>e.method==='historical_catalog'&&(e.source===node.id||e.target===node.id));
  assert.ok(edges.some(e=>e.relation==='OCCURRED_AT'&&e.target===place.id));
  assert.ok(edges.some(e=>e.relation==='PARTICIPATED_IN'&&e.target===node.id));
  assert.ok(edges.every(e=>e.sign===null&&new URL(e.wiki_url).hostname==='en.wikipedia.org'&&e.human_review_pending));
  assert.ok(edges.some(e=>e.relation==='OCCURRED_AT'&&e.wiki_url===event.source));
 }
});

test('location and participants are independent filters and year modes differ',()=>{
 const titles=(...args)=>filterEvents(events,...args).map(e=>e.node);
 assert.deepEqual(titles('1943','IR','host'),['Tehran Conference']);
 assert.deepEqual(titles('1943','IR','participant'),[]);
 assert.ok(titles('1943','UK','participant').includes('Tehran Conference'));
 assert.ok(!titles('1943','UK','host').includes('Tehran Conference'));
 assert.deepEqual(titles('1942','','either'),[]);
 assert.equal(titles('1942','','either',true).length,3);
 assert.equal(titles('1945','DE','host')[0],'Potsdam Conference');
});

test('event-era groups resolve otherwise unclassified graph nodes',()=>{
 const node=name=>graph.nodes.find(n=>n.name===name);
 assert.equal(countryOf(node('Joseph Stalin')),'SU');
 assert.equal(countryOf(node('Wang Jingwei')),'WJ');
 assert.equal(countryOf(node('Chiang Kai-shek')),'CN');
 assert.equal(countryOf(node('Soviet Union')),'SU');
});

test('coastline geometry projects without covering open ocean',()=>{
 const land=JSON.parse(fs.readFileSync(__dirname+'/dist/world-land.geojson','utf8'));
 assert.equal(land.type,'FeatureCollection');
 assert.ok(land.features.length>100);
 assert.equal(d3.geoContains(land,[-140,0]),false);
 assert.equal(d3.geoContains(land,[30,25]),true);
 assert.ok(d3.geoPath(d3.geoNaturalEarth1())(land));
});

test('battles can be mapped independently and a battle spanning two years appears in both',()=>{
 const battles=require('./dist/battles.json').map(battle=>({...battle,category:'battle'}));
 assert.equal(new Set(battles.map(b=>b.slug)).size,4);
 const combined=[...events,...battles];
 assert.equal(filterEvents(combined,'','','either',false,'battle').length,4);
 assert.equal(filterEvents(combined,'','','either',false,'diplomacy').length,8);
 assert.ok(filterEvents(combined,'1942','SU','host',false,'battle').some(e=>e.slug==='stalingrad'));
 assert.ok(filterEvents(combined,'1943','SU','host',false,'battle').some(e=>e.slug==='stalingrad'));
 assert.ok(filterEvents(combined,'1942','JP','participant',false,'battle').some(e=>e.slug==='midway'));
 assert.equal(filterEvents(combined,'1942','JP','host',false,'battle').length,0);
 for(const battle of battles){
  assert.deepEqual(new Set(battle.sides.flatMap(side=>side.codes)),new Set(battle.participants));
  for(const code of [battle.host,...battle.participants])assert.ok(countries[code],code);
 }
});


test('map clusters preserve true point coordinates and expose every event in both map sizes',()=>{
 const markers=[...events,...require('./dist/battles.json')];
 const projection=d3.geoNaturalEarth1().fitExtent([[12,12],[888,428]],{type:'Sphere'});
 for(const width of [360,900,1400]){
  const spacing=33*900/width;
  const groups=groupMapMarkers(markers,projection,spacing);
  assert.equal(groups.flatMap(group=>group.members).length,markers.length);
  assert.ok(groups.some(group=>group.members.length>1));
  for(const [index,group] of groups.entries()){
   assert.ok(group.members.some(point=>point.x===group.x&&point.y===group.y));
   for(const point of group.members)assert.deepEqual([point.x,point.y],projection([point.lon,point.lat]),point.title);
   for(const other of groups.slice(index+1))assert.ok(Math.hypot(group.x-other.x,group.y-other.y)>=spacing);
  }
 }
});


test('event labels stay numbered, distinct and close to their source positions',()=>{
 const markers=[...events,...addedEvents].sort((a,b)=>a.start.localeCompare(b.start));
 const projection=d3.geoNaturalEarth1().fitExtent([[12,12],[888,428]],{type:'Sphere'});
 for(const width of [300,360,630,900,1400]){
  const unit=900/width;
  const placed=placeEventMarkers(markers,projection,width);
  assert.equal(placed.length,markers.length);
  for(const [index,marker] of placed.entries()){
   assert.equal(marker.title,markers[index].title);
   assert.deepEqual([marker.x,marker.y],projection([marker.lon,marker.lat]));
   assert.ok(Math.hypot(marker.labelX-marker.x,marker.labelY-marker.y)<=84*unit+1e-8);
   for(const other of placed.slice(index+1)){
    assert.ok(Math.hypot(marker.labelX-other.labelX,marker.labelY-other.labelY)>=29*unit);
   }
  }
 }
});

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const d3=require('./dist/vendor/d3.v7.9.0.min.js');
const {filterEvents,countryOf,countries}=require('./dist/historical-map.js');
const events=require('./dist/historical-events.json');
const graph=require('./dist/graph.json');

test('every mapped event matches an existing event node and a sourced date range',()=>{
 const nodes=graph.nodes.filter(n=>n.kind==='WartimeEvent');
 assert.deepEqual(events.map(e=>e.node).sort(),nodes.map(n=>n.name).sort());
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

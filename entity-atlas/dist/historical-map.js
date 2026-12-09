(function(root){
'use strict';
const $=id=>document.getElementById(id);
const countries={
 US:['Mỹ',38.9,-77], UK:['Anh',51.5,-0.13], FR:['Pháp',48.86,2.35],
 DE:['Đức',52.52,13.4], IT:['Ý',41.9,12.5], SU:['Liên Xô',55.76,37.62],
 CN:['Trung Hoa Dân Quốc (Chính phủ Quốc dân)',29.56,106.55],
 JP:['Đế quốc Nhật Bản',35.68,139.65], AU:['Úc',-35.28,149.13],
 EG:['Ai Cập',30.04,31.24], IR:['Iran',35.69,51.39],
 MM:['Miến Điện',16.84,96.17], TH:['Thái Lan',13.76,100.5],
 PH:['Cộng hòa Philippines thời chiến',14.6,120.98], MC:['Mãn Châu Quốc',43.82,125.32],
 WJ:['Chính quyền Uông Tinh Vệ',32.06,118.8], AI:['Chính phủ Ấn Độ Tự do (quan sát viên tại hội nghị Tokyo)']
};
const affiliations={
 'Soviet Union':'SU','Kingdom of Italy':'IT','Chiang Kai-shek':'CN','Joseph Stalin':'SU',
 'Clement Attlee':'UK','Harry S. Truman':'US','Hideki Tōjō':'JP','Ba Maw':'MM',
 'Zhang Jinghui':'MC','Wang Jingwei':'WJ','Wan Waithayakon':'TH','Jose P. Laurel':'PH',
 'Subhas Chandra Bose':'AI','Joachim von Ribbentrop':'DE','Galeazzo Ciano':'IT',
 'Saburō Kurusu':'JP','Vyacheslav Molotov':'SU','Yōsuke Matsuoka':'JP',
 'Yoshitsugu Tatekawa':'JP','Adolf Hitler':'DE'
};
const label=code=>countries[code]?.[0]||code;
const countryOf=node=>node.country||affiliations[node.name]||'';
function filterEvents(events,year,country,scope='either',history=false){
 return events.filter(e=>{
  if(year&&(Number(e.start.slice(0,4))>Number(year)||(!history&&Number(e.end.slice(0,4))<Number(year))))return false;
  if(!country)return true;
  return (scope!=='participant'&&e.host===country)||(scope!=='host'&&e.participants.includes(country));
 });
}
function el(tag,text,cls){
 const element=document.createElement(tag);
 if(text!=null)element.textContent=text;
 if(cls)element.className=cls;
 return element;
}
function button(text,action,cls){
 const b=el('button',text,cls);b.type='button';b.onclick=action;return b;
}
function wikiLink(url){
 const parsed=new URL(url);
 if(parsed.protocol!=='https:'||!['en.wikipedia.org','vi.wikipedia.org'].includes(parsed.hostname))return el('span','URL nguồn ngoài phạm vi Wikipedia');
 const a=el('a','Đọc nguồn Wikipedia');a.href=parsed.href;a.target='_blank';a.rel='noreferrer';return a;
}
const formatDate=value=>value.split('-').reverse().join('/');
const formatPeriod=e=>formatDate(e.start)+(e.end!==e.start?' – '+formatDate(e.end):'');
class HistoricalMap{
 constructor(data,options){
  this.nodes=new Map(data.nodes.map(n=>[n.id,n]));
  this.options=options;
  const eventIds=new Set(data.nodes.filter(n=>n.kind==='WartimeEvent').map(n=>n.id));
  this.eventEdges=new Map([...eventIds].map(id=>[id,[]]));
  for(const edge of data.edges){
   this.eventEdges.get(edge.source)?.push(edge);
   if(edge.target!==edge.source)this.eventEdges.get(edge.target)?.push(edge);
  }
  this.page=0;
 }
 async open(){
  try{
   if(!this.ready)this.ready=this.load().catch(error=>{this.ready=null;throw error});
   await this.ready;
   this.render();
  }catch(error){$('map-status').textContent='Không tải được bản đồ. '+error.message}
 }
 async load(){
  const paths=['historical-events.json','world-land.geojson'];
  const [events,land]=await Promise.all(paths.map(async path=>{
   const response=await fetch(path,{cache:'no-store'});
   if(!response.ok)throw Error('Thiếu tệp '+path);
   return response.json();
  }));
  const eventsByName=new Map([...this.eventEdges.keys()].map(id=>[this.nodes.get(id).name,id]));
  this.events=events.map(event=>{
   const id=eventsByName.get(event.node);
   if(!id)throw Error('Thiếu node sự kiện '+event.node);
   return {...event,id};
  }).sort((a,b)=>a.start.localeCompare(b.start));
  this.land=land;
  const select=$('map-country');
  if(select.options.length===1){
   for(const code of Object.keys(countries).sort((a,b)=>label(a).localeCompare(label(b),'vi')))select.add(new Option(label(code),code));
  }
  for(const id of ['map-country','map-scope','map-layer','map-year','map-year-mode','map-region','map-kind']){
   $(id).onchange=()=>{this.page=0;if(id==='map-year'||id==='map-year-mode')this.options.setYear($('map-year').value,$('map-year-mode').value);this.render()};
  }
  $('map-node-query').oninput=()=>{this.page=0;this.renderNodes()};
  $('map-node-prev').onclick=()=>{this.page--;this.renderNodes()};
  $('map-node-next').onclick=()=>{this.page++;this.renderNodes()};
 }
 render(){
  if(!this.events)return;
  const year=$('map-year').value,country=$('map-country').value;
  const history=$('map-year-mode').value==='history';
  const events=filterEvents(this.events,year,country,$('map-scope').value,history);
  if(!events.some(e=>e.id===this.selected))this.selected=events[0]?.id;
  $('map-status').textContent=events.length+' / '+this.events.length+' sự kiện'+(year?(history?' đến năm ':' trong năm ')+year:' trong giai đoạn 1939–1945');
  this.renderMap(events,country);
  this.renderEvents(events);
  this.renderNodes();
 }
 renderMap(events,country){
  const projection=$('map-region').value==='europe'
   ?d3.geoEquirectangular().center([27,48]).scale(382).translate([450,220]).clipExtent([[0,0],[900,440]])
   :d3.geoNaturalEarth1().fitExtent([[12,12],[888,428]],{type:'Sphere'});
  const canvas=$('historical-map-canvas'),context=canvas.getContext('2d');
  context.clearRect(0,0,900,440);
  const path=d3.geoPath(projection,context);
  context.beginPath();path(d3.geoGraticule10());context.strokeStyle='#c4d6d5';context.lineWidth=0.7;context.stroke();
  context.beginPath();path(this.land);context.fillStyle='#e4e9d9';context.fill();
  context.strokeStyle='#a9b39e';context.stroke();
  const host=$('historical-markers');
  const focused=document.activeElement?.dataset.mapMarker;
  host.replaceChildren();
  const markers=[];
  const layer=$('map-layer').value;
  if(layer==='countries'){
   const counts=this.countryCounts();
   for(const [code,[name,lat,lon]] of Object.entries(countries)){
    if(lat==null||!counts.has(code))continue;
    markers.push({name,lat,lon,active:country===code,cls:'country-marker',text:String(counts.get(code)),action:()=>{
     $('map-country').value=country===code?'':code;this.page=0;this.render();
    }});
   }
  }else{
   for(const event of events)markers.push({name:event.title,lat:event.lat,lon:event.lon,active:this.selected===event.id,cls:'event-marker',text:String(events.indexOf(event)+1),action:()=>{this.selected=event.id;this.render()}});
  }
  // Keep nearby events selectable while drawing a guide to their map location.
  const placed=[];
  for(const marker of markers){
   const [x,y]=projection([marker.lon,marker.lat]);
   if(x<10||x>890||y<10||y>430)continue;
   let offset=0;
   const spacing=layer==='countries'?54:35;
   while(placed.some(([px,py])=>Math.hypot(px-x-offset,py-y)<spacing))offset+=spacing;
   if(x+offset>890)offset=0;
   placed.push([x+offset,y]);
   if(offset){
    context.beginPath();context.moveTo(x,y);context.lineTo(x+offset,y);
    context.strokeStyle='#536b69';context.stroke();
   }
   const b=button(marker.text,marker.action,'map-marker '+marker.cls);
   b.dataset.mapMarker=marker.name;
   b.title=marker.name;b.setAttribute('aria-label',marker.name);b.setAttribute('aria-pressed',String(marker.active));
   b.style.left=(x+offset)/9+'%';b.style.top=y/4.4+'%';host.append(b);
   if(focused===marker.name)b.focus({preventScroll:true});
  }
 }
 countryCounts(){
  if(!this.nodeCounts){
   this.nodeCounts=new Map();
   for(const node of this.nodes.values()){
    const code=countryOf(node);
    if(code)this.nodeCounts.set(code,(this.nodeCounts.get(code)||0)+1);
   }
  }
  return this.nodeCounts;
 }
 renderEvents(events){
  const list=$('map-event-list'),detail=$('map-event-detail');
  const focused=document.activeElement?.dataset.mapEvent;
  list.replaceChildren();detail.replaceChildren();
  if(!events.length){list.append(el('p','Không có sự kiện phù hợp với bộ lọc.'));return}
  for(const [i,event] of events.entries()){
   const b=button(null,()=>{this.selected=event.id;this.render()},'map-event-option');
   b.dataset.mapEvent=event.id;
   b.setAttribute('aria-pressed',String(this.selected===event.id));
   b.append(el('small',(i+1)+' · '+formatPeriod(event)),el('strong',event.title));list.append(b);
   if(focused===event.id)b.focus({preventScroll:true});
  }
  const event=events.find(e=>e.id===this.selected);
  detail.append(el('h2',event.title),el('p',formatPeriod(event)+' · '+event.place,'map-detail-meta'),el('p',event.summary));
  detail.append(el('p','Các bên tham gia · '+event.participants.map(label).join(', '),'map-detail-meta'));
  detail.append(el('p','Tọa độ '+event.coordinatePrecision,'map-detail-meta'),wikiLink(event.source));
  detail.append(el('h3','Vai trò ghi trong đồ thị'));
  const edges=this.eventEdges.get(event.id);
  for(const edge of edges){
   const other=this.nodes.get(edge.source===event.id?edge.target:edge.source);
   if(!other)continue;
   const role=other.name==='Subhas Chandra Bose'&&event.node==='Greater East Asia Conference'?'quan sát viên (Wikipedia)':this.options.relations[edge.relation]||edge.relation;
   const row=el('div',null,'map-role');
   row.append(button(other.name,()=>this.options.openProfile(other.id),'map-text-button'),el('span',role),button('Bằng chứng',()=>this.options.inspectEdge(edge.id),'map-text-button'));
   detail.append(row);
  }
  detail.append(button('Mở hồ sơ và đồ thị sự kiện',()=>this.options.openProfile(event.id),'secondary'));
 }
 renderNodes(){
  const target=$('map-nodes'),country=$('map-country').value,kind=$('map-kind').value;
  target.replaceChildren();
  if(!country){
   target.append(el('p','Chọn một quốc gia hoặc nhóm lịch sử để xem danh sách node.'));
   $('map-node-page').textContent='';$('map-node-prev').disabled=$('map-node-next').disabled=true;return;
  }
  const query=$('map-node-query').value.trim().toLocaleLowerCase();
  const matches=[...this.nodes.values()].filter(n=>countryOf(n)===country&&(!kind||n.kind===kind)&&n.name.toLocaleLowerCase().includes(query));
  matches.sort((a,b)=>b.pagerank-a.pagerank||a.name.localeCompare(b.name));
  const size=12,pages=Math.max(1,Math.ceil(matches.length/size));
  this.page=Math.max(0,Math.min(this.page,pages-1));
  for(const node of matches.slice(this.page*size,(this.page+1)*size)){
   const b=button(null,()=>this.options.openProfile(node.id),'map-entity-option');
   b.append(el('strong',node.name),el('small',this.options.kinds[node.kind]||node.kind));target.append(b);
  }
  if(!matches.length)target.append(el('p','Không có node phù hợp trong dữ liệu hiện tại.'));
  $('map-node-page').textContent=matches.length+' node · Trang '+(this.page+1)+' / '+pages;
  $('map-node-prev').disabled=this.page===0;$('map-node-next').disabled=this.page===pages-1;
 }
}
if(typeof module!=='undefined'&&module.exports)module.exports={filterEvents,countryOf,countries};
else root.HistoricalMap=HistoricalMap;
})(globalThis);

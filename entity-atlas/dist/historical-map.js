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
Object.assign(countries,{
 CA:['Canada'],RO:['Romania'],HU:['Hungary'],HR:['Croatia'],
 CS:['Tiệp Khắc'],PL:['Chính phủ Ba Lan lưu vong'],NL:['Hà Lan'],
 NO:['Na Uy'],NZ:['New Zealand'],GR:['Hy Lạp'],ZA:['Nam Phi'],SR:['Nam Rhodesia'],
 PL39:['Ba Lan',52.23,21.01],VN:['Việt Nam',21.03,105.85],DRV:['Việt Nam Dân chủ Cộng hòa'],
 DZ:['Algeria',36.75,3.05],SB:['Quần đảo Solomon',-9.13,159.93]
});
const governmentNames={
 US:'United States',UK:'United Kingdom',DE:'Nazi Germany',SU:'Soviet Union',
 JP:'Empire of Japan',IT:'Kingdom of Italy',CN:'Republic of China (Nationalist government)'
};
const label=code=>countries[code]?.[0]||code;
const countryOf=node=>node.country||affiliations[node.originalName||node.name]||'';
function filterEvents(events,year,country,scope='either',history=false,kind=''){
 return events.filter(e=>{
  if(kind&&(e.category||'diplomacy')!==kind)return false;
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
function projectMapMarkers(markers,projection){
 return markers.map(marker=>{
  const [x,y]=projection([marker.lon,marker.lat]);
  return {...marker,x,y};
 }).filter(({x,y})=>x>=10&&x<=890&&y>=10&&y<=430);
}
function groupMapMarkers(markers,projection,spacing){
 const groups=[];
 for(const marker of projectMapMarkers(markers,projection)){
  const {x,y}=marker,members=[marker];
  for(let i=groups.length-1;i>=0;i--){
   if(groups[i].some(point=>Math.hypot(point.x-x,point.y-y)<spacing)){
    members.push(...groups.splice(i,1)[0]);
   }
  }
  groups.push(members);
 }
 return groups.map(members=>{
  const centerX=members.reduce((sum,point)=>sum+point.x,0)/members.length;
  const centerY=members.reduce((sum,point)=>sum+point.y,0)/members.length;
  const nearest=members.reduce((a,b)=>Math.hypot(a.x-centerX,a.y-centerY)<=Math.hypot(b.x-centerX,b.y-centerY)?a:b);
  return {x:nearest.x,y:nearest.y,members};
 });
}
function placeEventMarkers(markers,projection,width){
 const unit=900/width;
 const spacing=29*unit;
 const inset=spacing/2+unit;
 const shifts=[[0,0]];
 for(let radius=6;radius<=84;radius+=6){
  for(let step=0;step<16;step++){
   const angle=step*Math.PI/8-Math.PI/2;
   shifts.push([Math.cos(angle)*radius*unit,Math.sin(angle)*radius*unit]);
  }
 }
 const placed=[];
 for(const marker of projectMapMarkers(markers,projection)){
  const candidates=shifts.map(([dx,dy])=>[
   Math.max(inset,Math.min(900-inset,marker.x+dx)),
   Math.max(inset,Math.min(440-inset,marker.y+dy))
  ]);
  const nearest=([x,y])=>placed.reduce((min,point)=>Math.min(min,Math.hypot(point.labelX-x,point.labelY-y)),Infinity);
  const [labelX,labelY]=candidates.find(candidate=>nearest(candidate)>=spacing)||
   candidates.reduce((best,candidate)=>nearest(candidate)>nearest(best)?candidate:best);
  placed.push({...marker,labelX,labelY});
 }
 return placed;
}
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
  const paths=['historical-events.json','world-land.geojson','battles.json','historical-expansion.json'];
  const [events,land,battles,expansion]=await Promise.all(paths.map(async path=>{
   const response=await fetch(path,{cache:'no-store'});
   if(!response.ok)throw Error('Thiếu tệp '+path);
   return response.json();
  }));
  const eventsByName=new Map([...this.eventEdges.keys()].map(id=>[(this.nodes.get(id).originalName||this.nodes.get(id).name),id]));
  const mapEvents=[...events,...battles.map(battle=>({...battle,category:'battle',coordinatePrecision:'tham chiếu theo khu vực trận đánh'})),...expansion];
  this.events=mapEvents.map(event=>{
   const id=eventsByName.get(event.node||event.title);
   if(!id)throw Error('Thiếu node sự kiện '+event.title);
   return {...event,id};
  }).sort((a,b)=>a.start.localeCompare(b.start));
  this.land=land;
  const select=$('map-country');
  if(select.options.length===1){
   for(const code of Object.keys(countries).sort((a,b)=>label(a).localeCompare(label(b),'vi')))select.add(new Option(label(code),code));
  }
  for(const id of ['map-country','map-scope','map-layer','map-year','map-year-mode','map-region','map-kind','map-event-kind']){
   $(id).onchange=()=>{this.page=0;if(id==='map-year'||id==='map-year-mode')this.options.setYear($('map-year').value,$('map-year-mode').value);this.render()};
  }
  $('map-node-query').oninput=()=>{this.searchNodeId=null;this.page=0;this.renderNodes()};
  $('map-node-prev').onclick=()=>{this.page--;this.renderNodes()};
  $('map-node-next').onclick=()=>{this.page++;this.renderNodes()};
  this.mapResize=new ResizeObserver(([entry])=>{
   const width=Math.round(entry.contentRect.width);
   if(!width||width===this.mapWidth||!this.mapFrame)return;
   this.renderMap(this.mapFrame.events,this.mapFrame.country);
  });
  this.mapResize.observe($('historical-markers'));
 }
 render(){
  if(!this.events)return;
  const year=$('map-year').value,country=$('map-country').value;
  const history=$('map-year-mode').value==='history';
  const events=filterEvents(this.events,year,country,$('map-scope').value,history,$('map-event-kind').value);
  if(!events.some(e=>e.id===this.selected))this.selected=events[0]?.id;
  const category=$('map-event-kind').value;
  const total=category?this.events.filter(e=>(e.category||'diplomacy')===category).length:this.events.length;
  $('map-status').textContent=events.length+' / '+total+' sự kiện'+(year?(history?' đến năm ':' trong năm ')+year:' trong giai đoạn 1939–1945');
  this.renderMap(events,country);
  this.renderEvents(events);
  this.renderNodes();
 }
 renderMap(events,country){
  this.mapFrame={events,country};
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
  this.mapWidth=host.clientWidth||900;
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
   events.forEach((event,index)=>markers.push({name:event.title,lat:event.lat,lon:event.lon,active:this.selected===event.id,cls:event.category==='battle'?'battle-marker':'event-marker',text:String(index+1),action:()=>{this.selected=event.id;this.render();if(event.category==='battle')$('map-event-detail').scrollIntoView({block:'nearest'})}}));
   $('map-cluster-key').hidden=true;
   $('map-position-key').hidden=false;
   for(const marker of placeEventMarkers(markers,projection,this.mapWidth)){
    const {x,y,labelX,labelY}=marker;
    if(Math.hypot(labelX-x,labelY-y)>1){
     const unit=900/this.mapWidth;
     context.beginPath();context.moveTo(x,y);context.lineTo(labelX,labelY);
     context.strokeStyle='#516d72';context.lineWidth=unit;context.stroke();
     context.beginPath();context.arc(x,y,2.6*unit,0,2*Math.PI);
     context.fillStyle='#174f61';context.fill();
    }
    const b=button(marker.text,marker.action,'map-marker map-event-number '+marker.cls);
    b.dataset.mapMarker=marker.name;
    b.title=marker.name;b.setAttribute('aria-label',marker.name);b.setAttribute('aria-pressed',String(marker.active));
    b.style.left=labelX/9+'%';b.style.top=labelY/4.4+'%';host.append(b);
    if(focused===marker.name)b.focus({preventScroll:true});
   }
   return;
  }
  $('map-cluster-key').hidden=false;
  $('map-position-key').hidden=true;
  const spacing=54*900/this.mapWidth;
  for(const group of groupMapMarkers(markers,projection,spacing)){
   const marker=group.members[0];
   const clustered=group.members.length>1;
   let b;
   if(clustered){
    const exactDot=3*900/this.mapWidth;
    context.fillStyle='#075e77';
    for(const point of group.members){
     context.beginPath();context.arc(point.x,point.y,exactDot,0,2*Math.PI);context.fill();
    }
    const caption=group.members.length+' nhóm quốc gia gần nhau';
    b=button(String(group.members.length),()=>this.toggleCluster(host,b,group.members,caption),'map-marker map-cluster-marker');
    b.dataset.mapMarker=group.members.map(point=>point.name).sort().join('|');
    b.title=caption;b.setAttribute('aria-label',caption);b.setAttribute('aria-expanded','false');
    if(group.members.some(point=>point.active))b.classList.add('map-cluster-active');
   }else{
    b=button(marker.text,marker.action,'map-marker '+marker.cls);
    b.dataset.mapMarker=marker.name;
    b.title=marker.name;b.setAttribute('aria-label',marker.name);b.setAttribute('aria-pressed',String(marker.active));
   }
   b.style.left=group.x/9+'%';b.style.top=group.y/4.4+'%';host.append(b);
   if(focused===b.dataset.mapMarker)b.focus({preventScroll:true});
  }
 }
 toggleCluster(host,trigger,members,caption){
  const wasOpen=trigger.getAttribute('aria-expanded')==='true';
  host.querySelector('.map-cluster-menu')?.remove();
  host.querySelector('.map-cluster-marker[aria-expanded="true"]')?.setAttribute('aria-expanded','false');
  if(wasOpen)return;
  const menu=el('section',null,'map-cluster-menu');
  menu.setAttribute('aria-label',caption);
  const close=()=>{menu.remove();trigger.setAttribute('aria-expanded','false');trigger.focus({preventScroll:true})};
  menu.append(el('h3',caption),button('Đóng',close,'map-cluster-close'));
  for(const member of members){
   menu.append(button(member.name,()=>{close();member.action()},'map-cluster-option'));
  }
  menu.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();close()}};
  trigger.setAttribute('aria-expanded','true');
  host.append(menu);
  menu.querySelector('.map-cluster-option').focus({preventScroll:true});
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
  if(event.reference){
   const link=el('a','Đọc tài liệu đối chiếu');
   link.href=event.reference;link.target='_blank';link.rel='noreferrer';
   detail.append(el('br'),link);
  }
  if(event.sides)this.renderBattle(detail,event);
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
 renderBattle(detail,event){
  detail.append(el('h3','Sơ đồ trận đánh'));
  const diagram=el('div',null,'battle-diagram');
  const center=el('div',event.title,'battle-center');
  const byName=new Map([...this.nodes.values()].map(node=>[node.originalName||node.name,node]));
  const chip=(name,graphName)=>{
   const node=byName.get(graphName);
   return node?button(name,()=>this.options.openProfile(node.id),'battle-chip battle-chip-link'):el('span',name,'battle-chip');
  };
  const sides=event.sides.map(side=>{
   const column=el('section',null,'battle-side');
   column.append(el('h4',side.name),el('small','Tham chiến'));
   const countries=el('div',null,'battle-chips');
   for(const code of side.codes)countries.append(chip(label(code),governmentNames[code]));
   column.append(countries,el('small','Chỉ huy và lãnh đạo tiêu biểu'));
   const people=el('div',null,'battle-chips');
   for(const name of side.people)people.append(chip(name,name));
   column.append(people);
   return column;
  });
  diagram.append(center,...sides);detail.append(diagram);
  detail.append(el('p','Sơ đồ dựa trên nguồn sự kiện. Tên có gạch chân mở hồ sơ đã có trong Atlas.','map-detail-meta'));
 }
 matchesNodeFilters(node){
  const country=$('map-country').value,kind=$('map-kind').value;
  return node.kind!=='WartimeEvent'&&(!country||countryOf(node)===country)&&(!kind||node.kind===kind);
 }
 selectSearchResult(node){
  $('map-node-query').value=node.name;this.searchNodeId=node.id;this.page=0;this.renderNodes();
 }
 renderNodes(){
  const target=$('map-nodes'),country=$('map-country').value,query=NameSearch.normalize($('map-node-query').value);
  target.replaceChildren();
  if(!country&&!query){
   target.append(el('p','Chọn một quốc gia hoặc nhóm lịch sử để xem danh sách node.'));
   $('map-node-page').textContent='';$('map-node-prev').disabled=$('map-node-next').disabled=true;return;
  }
  const matches=[...this.nodes.values()].filter(node=>this.matchesNodeFilters(node)&&
   (this.searchNodeId?node.id===this.searchNodeId:[node.name,node.originalName].some(name=>NameSearch.normalize(name).includes(query))));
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
if(typeof module!=='undefined'&&module.exports)module.exports={filterEvents,countryOf,countries,groupMapMarkers,placeEventMarkers};
else root.HistoricalMap=HistoricalMap;
})(globalThis);

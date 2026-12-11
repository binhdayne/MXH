(function(root){
'use strict';
const $=id=>document.getElementById(id),safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kindName={WartimePolitician:'Chính khách / ứng viên',WartimeParty:'Đảng phái',WartimeGovernment:'Chính phủ',WartimeEvent:'Sự kiện',WartimePlace:'Địa điểm',WartimePerson:'Nhân vật lịch sử',WartimeVessel:'Tàu chiến',WartimeDocument:'Văn kiện / tư liệu',WartimeOrganization:'Tổ chức',WartimeTechnology:'Công nghệ',WartimeCrisis:'Khủng hoảng nhân đạo',WartimePolicy:'Chính sách',WartimeProject:'Dự án'};
class NetworkOverview{
 constructor(data,options={}){this.data=data;this.options=options;this.nodes=new Map(data.nodes.map(n=>[n.id,n]));this.ready=this.load()}
 async load(){
  const r=await fetch('layout.json?v=lead1',{cache:'no-store'});if(!r.ok)throw Error('Không đọc được bố cục toàn mạng. Vui lòng tải lại trang.');const layout=await r.json();
  this.positions=new Map(layout.nodes.map(n=>[n.id,n]));if(this.data.nodes.some(n=>!this.positions.has(n.id)))throw Error('Bố cục chưa khớp bản dữ liệu hiện tại.');this.groups=layout.groups;
  $('overview-community').innerHTML='<option value="">Tất cả cộng đồng</option>'+Object.entries(this.data.stats.community_sizes).map(([id,size])=>'<option value="'+id+'">Cộng đồng '+(+id+1)+' · '+size+' nút</option>').join('');
  $('overview-relation').innerHTML='<option value="">Tất cả quan hệ</option>'+[...new Set(this.data.edges.map(e=>e.relation))].sort().map(t=>'<option value="'+t+'">'+safe(this.options.relations[t]||t)+'</option>').join('');
  this.view=new GraphView($('overview-graph'),{overview:true,relations:this.options.relations,kinds:kindName,onSelect:id=>this.showNode(id),onOpen:id=>this.options.openProfile(id),onEdge:e=>this.showEdge(e)});
  for(const id of ['overview-kind','overview-community','overview-relation','overview-sign','overview-year'])$(id).onchange=()=>{if(id==='overview-year')this.pause();this.apply()};
  $('overview-color').onchange=()=>{this.view.colorMode=$('overview-color').value;this.view.schedule()};
  this.time=new TimeMachine(this);
  $('overview-details-toggle').onclick=()=>this.setDetailsOpen($('overview-selection').hidden);
  $('overview-reset').onclick=()=>this.reset();$('overview-search').disabled=false;
  this.apply();return this;
 }
 setDetailsOpen(open){
  const panel=$('overview-selection'),button=$('overview-details-toggle');
  if(panel.hidden===!open)return;
  const {width,height}=this.view;
  panel.hidden=!open;
  button.setAttribute('aria-expanded',String(open));
  button.title=open?'Ẩn khung chi tiết':'Mở khung chi tiết';
  this.view.resize();
  this.view.camera.x+=(this.view.width-width)/2;
  this.view.camera.y+=(this.view.height-height)/2;
 }
 pause(){this.time?.pause()}
 async open(){try{await this.ready;this.view.resize();this.apply();this.view.fit()}catch(e){$('overview-count').textContent=e.message}}
 filters(){return {kind:$('overview-kind').value,community:$('overview-community').value,relation:$('overview-relation').value,sign:$('overview-sign').value,year:$('overview-year').value}}
 apply(){
 const filters=this.filters(),base=GraphModel.filterGraph(this.data,{...filters,year:''});
 const frame=this.time.render(base,filters.year),incident=frame?new Set(frame.current.flatMap(e=>[e.source,e.target])):null,filtered=frame?{nodes:base.nodes.filter(n=>incident.has(n.id)),edges:frame.current}:base;
 this.filtered=filtered;
 this.view.setData(filtered.nodes,filtered.edges,{positions:this.positions,groups:this.groups.filter(g=>filtered.nodes.some(n=>n.community===g.id)),preserveCamera:!!filters.year});
  $('overview-count').textContent=filtered.nodes.length.toLocaleString('vi-VN')+' / '+this.data.nodes.length.toLocaleString('vi-VN')+' nút · '+filtered.edges.length.toLocaleString('vi-VN')+' / '+this.data.edges.length.toLocaleString('vi-VN')+' quan hệ';
  $('overview-selection').innerHTML='<h2>Khám phá thực thể</h2><p>Bấm một nút để xem thông tin tại đây. Bấm đúp hoặc chọn “Mở hồ sơ” để phân tích chi tiết.</p><p>Rê chuột để đọc tên đầy đủ. Khi phóng to, các nhãn được hiển thị thêm ở những vị trí đủ chỗ.</p>';
 }
 reset(){this.pause();for(const id of ['overview-kind','overview-community','overview-relation','overview-sign','overview-year'])$(id).value='';$('overview-search').value='';this.apply()}
 showNode(id){
  const n=this.nodes.get(id),edges=this.filtered.edges.filter(e=>e.source===id||e.target===id),neighbors=new Set(edges.map(e=>e.source===id?e.target:e.source));
  $('overview-selection').innerHTML='<span class="eyebrow">THỰC THỂ ĐANG CHỌN</span><h2>'+safe(n.name)+'</h2><p>'+safe(kindName[n.kind])+' · '+safe(AtlasVietnamese.country(n.country)||'Thế chiến II')+'</p><dl class="node-facts"><dt>Bậc toàn mạng</dt><dd>'+n.degree+'</dd><dt>PageRank</dt><dd>'+n.pagerank.toFixed(6)+'</dd><dt>Cộng đồng</dt><dd>'+(n.community+1)+'</dd><dt>k-core</dt><dd>'+n.core+'</dd><dt>Cạnh trong bộ lọc</dt><dd>'+edges.length+'</dd></dl><button type="button" id="overview-open" class="primary">Mở hồ sơ</button><h3>Láng giềng trong bộ lọc</h3>'+[...neighbors].slice(0,15).map(other=>'<button class="neighbor-chip" data-neighbor="'+safe(other)+'">'+safe(this.nodes.get(other).name)+'</button>').join('')+(neighbors.size>15?'<p>Hiển thị 15 / '+neighbors.size+' láng giềng.</p>':'');
  $('overview-open').onclick=()=>this.options.openProfile(id);
  $('overview-selection').querySelectorAll('[data-neighbor]').forEach(b=>b.onclick=()=>{this.view.focus(b.dataset.neighbor);this.showNode(b.dataset.neighbor)});
  this.setDetailsOpen(true);
 }
 showEdge(e){
  this.pause();this.options.inspectEdge?.(e.id);
  let link='';try{const u=new URL(e.wiki_url);if(['en.wikipedia.org','vi.wikipedia.org'].includes(u.hostname))link='<a href="'+safe(u.href)+'" target="_blank" rel="noreferrer">Đọc nguồn Wikipedia</a>'}catch{}
  const excerpt=AtlasVietnamese.evidenceExcerpt(e);
  $('overview-selection').innerHTML='<span class="eyebrow">QUAN HỆ ĐANG CHỌN</span><h2>'+safe(this.options.relations[e.relation]||e.relation)+'</h2><p><b>'+safe(e.source.name)+'</b> '+(e.symmetric?'↔':'→')+' <b>'+safe(e.target.name)+'</b></p><p>Năm '+safe(e.start_year!=null?e.start_year+'–'+e.end_year:e.year||'chưa rõ')+' · Dấu '+(e.sign===1?'+1':e.sign===-1?'−1':'bối cảnh')+'</p>'+link+(excerpt.text?'<p class="evidence-excerpt">'+safe(excerpt.text)+'</p>':'')+'<p>Chiều ở đây là chiều cạnh gốc; vị trí trên hình chỉ dùng cho trình bày.</p>';
  this.setDetailsOpen(true);
 }
}
root.NetworkOverview=NetworkOverview;
})(globalThis);

(function(root){
'use strict';
const $=id=>document.getElementById(id),safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
class EdgeInspector{
 constructor(data,relations){
  this.data=data;this.relations=relations;this.nodes=new Map(data.nodes.map(n=>[n.id,n]));this.edges=new Map(data.edges.map(e=>[e.id,e]));this.page=0;
  let storage=null;try{storage=localStorage}catch{}
  this.store=new ExploreModel.ReviewStore(storage);this.dialog=$('edge-inspector');
  this.dialog.querySelector('[data-close]').onclick=()=>this.dialog.close();
  $('review-export').onclick=()=>this.export();$('review-filter').onchange=()=>{this.page=0;this.renderQueue()};
  $('review-search').oninput=()=>{this.searchNodeId=null;this.page=0;this.renderQueue()};
  $('review-prev').onclick=()=>{this.page--;this.renderQueue()};$('review-next').onclick=()=>{this.page++;this.renderQueue()};
  $('edge-variant').onchange=()=>this.show($('edge-variant').value);
  document.addEventListener('click',e=>{const b=e.target.closest('[data-review-edge]');if(b){this.beforeOpen?.();this.open(b.dataset.reviewEdge)}});
  this.renderQueue();
 }
 period(e){return e.start_year!=null&&e.end_year!=null?e.start_year+'–'+e.end_year:e.year||'Chưa rõ năm'}
 names(e){return this.nodes.get(e.source).name+(e.symmetric?' ↔ ':' → ')+this.nodes.get(e.target).name}
 open(id){const edge=this.edges.get(typeof id==='object'?id.id:id);if(!edge)return;
  this.beforeOpen?.();this.show(edge.id);if(!this.dialog.open)this.dialog.showModal();
 }
 show(id){
  this.edge=this.edges.get(id);const e=this.edge;
  const variants=this.data.edges.filter(x=>x.source===e.source&&x.target===e.target||x.source===e.target&&x.target===e.source);
  $('edge-variants').hidden=variants.length<2;
  $('edge-variant').innerHTML=variants.map(x=>'<option value="'+safe(x.id)+'">'+safe(this.relations[x.relation]||x.relation)+' · '+safe(this.period(x))+' · '+safe(this.nodes.get(x.source).name)+'</option>').join('');$('edge-variant').value=id;
  $('edge-inspector-title').textContent=this.relations[e.relation]||e.relation;
  $('edge-identity').textContent=this.names(e);
  let source='';
  try{
   const url=new URL(e.wiki_url);
   if(url.protocol==='https:'&&['en.wikipedia.org','vi.wikipedia.org'].includes(url.hostname)){
    source='<a href="'+safe(url.href)+'" target="_blank" rel="noreferrer">Xem nguồn Wikipedia ↗</a>';
   }
  }catch{}
  if(e.method==='historical_catalog'&&e.reference_url){
   try{
    const url=new URL(e.reference_url);
    if(url.protocol==='https:')source+=(source?' · ':'')+'<a href="'+safe(url.href)+'" target="_blank" rel="noreferrer">Đọc nguồn đối chiếu ↗</a>';
   }catch{}
  }
  const sign=e.sign===1?'Dương (+1)':e.sign===-1?'Âm (−1)':'Bối cảnh';
  $('edge-provenance').innerHTML='<dl class="evidence-facts"><dt>Thời gian</dt><dd>'+safe(this.period(e))+
   '</dd><dt>Dấu quan hệ</dt><dd>'+sign+'</dd></dl>'+source;
  const excerpt=AtlasVietnamese.evidenceExcerpt(e);
  $('edge-excerpt-title').textContent=excerpt.localized?'Kết quả bầu cử':e.method==='historical_catalog'?'Tóm lược theo nguồn':'Trích dẫn nguyên văn';
  $('edge-quote').textContent=excerpt.text;
  $('edge-excerpt').hidden=!excerpt.text;
 }
 selectSearchResult(node){
  $('review-search').value=node.name;this.searchNodeId=node.id;this.page=0;this.renderQueue();
 }
 renderQueue(){
  const counts={approved:0,needs_revision:0,rejected:0,stale:0,pending:0};
  const rows=this.data.edges.map(edge=>{const review=this.store.get(edge),status=review?.stale?'stale':review?.status||'pending';counts[status]++;return {edge,review,status}});
  $('review-summary').textContent='Đã đối chiếu '+counts.approved+' · Cần sửa '+counts.needs_revision+' · Không chấp nhận '+counts.rejected+' · Cần duyệt lại '+counts.stale+' · Chưa duyệt '+counts.pending;
  const normalize=root.NameSearch?.normalize||((value)=>value.trim().toLowerCase());
  const term=normalize($('review-search').value),filter=$('review-filter').value;
  const filtered=rows.filter(r=>{
   if(filter&&r.status!==filter)return false;
   if(this.searchNodeId)return r.edge.source===this.searchNodeId||r.edge.target===this.searchNodeId;
   return !term||normalize(this.names(r.edge)+' '+r.edge.relation+' '+(this.relations[r.edge.relation]||'')).includes(term);
  });
  const pages=Math.max(1,Math.ceil(filtered.length/20));this.page=Math.max(0,Math.min(this.page,pages-1));
  $('review-queue').innerHTML=filtered.slice(this.page*20,this.page*20+20).map(({edge,review,status})=>'<button type="button" class="review-row" data-review-edge="'+safe(edge.id)+'"><strong>'+safe(this.names(edge))+'</strong><span>'+safe(this.relations[edge.relation]||edge.relation)+' · '+safe(this.period(edge))+'</span><small>'+safe(status==='stale'?'Nội dung đổi · cần duyệt lại':ExploreModel.statuses[status]||'Chưa duyệt')+(review?' · '+safe(review.reviewer):'')+'</small></button>').join('')||'<p>Không có cạnh phù hợp.</p>';
  $('review-page').textContent='Trang '+(this.page+1)+' / '+pages+' · '+filtered.length+' cạnh';$('review-prev').disabled=this.page===0;$('review-next').disabled=this.page===pages-1;
 }
 export(){const blob=new Blob([JSON.stringify(this.store.export(this.data),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='atlas-edge-reviews.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
}
root.EdgeInspector=EdgeInspector;
})(globalThis);

(function(root){
'use strict';
const $=id=>document.getElementById(id),safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
class EdgeInspector{
 constructor(data,relations){
  this.data=data;this.relations=relations;this.nodes=new Map(data.nodes.map(n=>[n.id,n]));this.edges=new Map(data.edges.map(e=>[e.id,e]));this.page=0;
  let storage=null;try{storage=localStorage}catch{}
  this.store=new ExploreModel.ReviewStore(storage);this.dialog=$('edge-inspector');
  this.dialog.querySelector('[data-close]').onclick=()=>this.dialog.close();
  $('review-form').onsubmit=e=>{e.preventDefault();this.save()};
  $('review-export').onclick=()=>this.export();$('review-filter').onchange=()=>{this.page=0;this.renderQueue()};
  $('review-search').oninput=()=>{this.page=0;this.renderQueue()};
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
  $('edge-variant').innerHTML=variants.map(x=>'<option value="'+safe(x.id)+'">'+safe(this.relations[x.relation]||x.relation)+' · '+safe(this.period(x))+' · '+safe(this.nodes.get(x.source).name)+'</option>').join('');$('edge-variant').value=id;
  $('edge-inspector-title').textContent=this.relations[e.relation]||e.relation;
  $('edge-identity').textContent=this.names(e);
  let source='Chưa có URL nguồn hợp lệ.';try{const u=new URL(e.wiki_url);if(u.protocol==='https:'&&['en.wikipedia.org','vi.wikipedia.org'].includes(u.hostname))source='<a href="'+safe(u.href)+'" target="_blank" rel="noreferrer">Mở trang Wikipedia ↗</a>'}catch{}
  $('edge-provenance').innerHTML='<dl class="evidence-facts"><dt>Loại cạnh</dt><dd>'+safe(e.relation)+'</dd><dt>Thời gian</dt><dd>'+safe(this.period(e))+'</dd><dt>Dấu</dt><dd>'+safe(e.sign??'Bối cảnh')+'</dd><dt>Trích xuất</dt><dd>'+safe(e.method||'Chưa rõ')+'</dd><dt>Phần / vị trí</dt><dd>'+safe([e.section,e.locator].filter(Boolean).join(' · ')||'Chưa lưu')+'</dd><dt>Phiên bản</dt><dd>'+safe(e.wiki_revision||'Xem URL nguồn')+'</dd><dt>Kiểm chứng nguồn gốc</dt><dd>'+safe(e.human_review_pending?'Chờ sinh viên kiểm chứng độc lập':e.review_status||'Chưa ghi trạng thái kiểm chứng độc lập')+'</dd></dl>'+source;
  $('edge-quote').textContent=e.evidence||'Chưa lưu đoạn trích cho cạnh này. Hãy mở nguồn, đối chiếu và ghi rõ phần thiếu khi duyệt.';
  $('edge-id').textContent=e.id;
  const saved=this.store.get(e);$('review-form').reset();
  if(saved){$('reviewer-name').value=saved.reviewer;$('review-note').value=saved.note;$('review-suggestion').value=saved.suggestion;$('review-decision').value=saved.stale?'':saved.status;for(const k of ExploreModel.criteria)$('check-'+k).checked=!saved.stale&&saved.checks[k]}
  $('review-message').textContent=this.store.error||(!this.store.storage?'Trình duyệt không cho lưu lâu dài. Hãy xuất JSON trước khi đóng trang.':saved?.stale?'Nội dung cạnh đã thay đổi. Bản duyệt cũ được giữ trong lịch sử; cần đối chiếu lại.':saved?'Đã lưu lúc '+new Date(saved.reviewed_at).toLocaleString('vi-VN'):'Chưa có bản duyệt trên trình duyệt này.');
 }
 save(){try{
  this.store.save(this.edge,{status:$('review-decision').value,reviewer:$('reviewer-name').value,note:$('review-note').value,suggestion:$('review-suggestion').value,checks:Object.fromEntries(ExploreModel.criteria.map(k=>[k,$('check-'+k).checked]))});
  $('review-message').textContent=this.store.storage?'Đã lưu bản duyệt trên trình duyệt này.':'Đã lưu tạm trong phiên. Hãy xuất JSON trước khi đóng trang.';this.renderQueue();
 }catch(e){$('review-message').textContent='Chưa lưu: '+e.message}}
 renderQueue(){
  const counts={approved:0,needs_revision:0,rejected:0,stale:0,pending:0};
  const rows=this.data.edges.map(edge=>{const review=this.store.get(edge),status=review?.stale?'stale':review?.status||'pending';counts[status]++;return {edge,review,status}});
  $('review-summary').textContent='Đã đối chiếu '+counts.approved+' · Cần sửa '+counts.needs_revision+' · Không chấp nhận '+counts.rejected+' · Cần duyệt lại '+counts.stale+' · Chưa duyệt '+counts.pending;
  const term=$('review-search').value.trim().toLowerCase(),filter=$('review-filter').value;
  const filtered=rows.filter(r=>(!filter||r.status===filter)&&(!term||(this.names(r.edge)+' '+r.edge.relation+' '+(this.relations[r.edge.relation]||'')).toLowerCase().includes(term)));
  const pages=Math.max(1,Math.ceil(filtered.length/20));this.page=Math.max(0,Math.min(this.page,pages-1));
  $('review-queue').innerHTML=filtered.slice(this.page*20,this.page*20+20).map(({edge,review,status})=>'<button type="button" class="review-row" data-review-edge="'+safe(edge.id)+'"><strong>'+safe(this.names(edge))+'</strong><span>'+safe(this.relations[edge.relation]||edge.relation)+' · '+safe(this.period(edge))+'</span><small>'+safe(status==='stale'?'Nội dung đổi · cần duyệt lại':ExploreModel.statuses[status]||'Chưa duyệt')+(review?' · '+safe(review.reviewer):'')+'</small></button>').join('')||'<p>Không có cạnh phù hợp.</p>';
  $('review-page').textContent='Trang '+(this.page+1)+' / '+pages+' · '+filtered.length+' cạnh';$('review-prev').disabled=this.page===0;$('review-next').disabled=this.page===pages-1;
 }
 export(){const blob=new Blob([JSON.stringify(this.store.export(this.data),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='atlas-edge-reviews.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
}
root.EdgeInspector=EdgeInspector;
})(globalThis);

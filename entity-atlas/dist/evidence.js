(function(root){
'use strict';
const $=id=>document.getElementById(id),safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
class EdgeInspector{
 constructor(data,relations){
  this.data=data;this.relations=relations;this.nodes=new Map(data.nodes.map(n=>[n.id,n]));this.edges=new Map(data.edges.map(e=>[e.id,e]));
  this.dialog=$('edge-inspector');
  this.dialog.querySelector('[data-close]').onclick=()=>this.dialog.close();
  $('edge-variant').onchange=()=>this.show($('edge-variant').value);
  document.addEventListener('click',e=>{const b=e.target.closest('[data-review-edge]');if(b)this.open(b.dataset.reviewEdge)});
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
}
root.EdgeInspector=EdgeInspector;
})(globalThis);

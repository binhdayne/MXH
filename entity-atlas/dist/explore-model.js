(function(root){
'use strict';
function atYear(e,year,mode='year'){
 const y=Number(year);
 if(e.start_year!=null&&e.end_year!=null)return mode==='history'?Number(e.start_year)<=y:Number(e.start_year)<=y&&y<=Number(e.end_year);
 if(e.year==null||!Number.isFinite(Number(e.year)))return false;
 return mode==='history'?Number(e.year)<=y:Number(e.year)===y;
}
function frame(edges,year,mode='year'){
 const current=edges.filter(e=>atYear(e,year,mode)),previous=Number(year)>1939?edges.filter(e=>atYear(e,Number(year)-1,mode)):[];
 const now=new Set(current.map(e=>e.id)),before=new Set(previous.map(e=>e.id));
 return {current,added:current.filter(e=>!before.has(e.id)),removed:previous.filter(e=>!now.has(e.id)),unknown:edges.filter(e=>e.year==null&&!(e.start_year!=null&&e.end_year!=null)).length,baseline:Number(year)===1939};
}
const statuses={approved:'Đã đối chiếu',needs_revision:'Cần sửa',rejected:'Không chấp nhận'};
const criteria=['source','entities','relation','time'];
function snapshot(e){return {id:e.id,source:typeof e.source==='object'?e.source.id:e.source,target:typeof e.target==='object'?e.target.id:e.target,relation:e.relation,symmetric:!!e.symmetric,sign:e.sign??null,year:e.year??null,start_year:e.start_year??null,end_year:e.end_year??null,start_date:e.start_date??null,end_date:e.end_date??null,year_semantics:e.year_semantics||'',event:e.event||'',wiki_url:e.wiki_url||'',wiki_revision:e.wiki_revision??null,evidence:e.evidence||'',method:e.method||'',section:e.section||'',locator:e.locator||''}}
class ReviewStore{
 constructor(storage,key='atlas.edge-reviews.v1'){
  this.storage=storage;this.key=key;this.history=[];this.error='';
  if(storage)try{const raw=storage.getItem(key);if(raw){const d=JSON.parse(raw);if(d.version!==1||!Array.isArray(d.history)||d.history.some(r=>!r||typeof r.edge_id!=='string'||!statuses[r.status]||typeof r.reviewer!=='string'||typeof r.note!=='string'||!r.edge_snapshot||!r.checks))throw Error('Phiên bản dữ liệu không hợp lệ');this.history=d.history}}
  catch(e){this.error='Không đọc được bản duyệt đã lưu: '+e.message;this.blocked=true}
  this.latest=new Map(this.history.map(r=>[r.edge_id,r]));
 }
 get(edge){const last=this.latest.get(edge.id);if(!last)return null;return {...last,stale:JSON.stringify(last.edge_snapshot)!==JSON.stringify(snapshot(edge))}}
 save(edge,input){
  if(this.blocked)throw Error(this.error+'; cần sao lưu dữ liệu trình duyệt trước khi ghi tiếp.');
  if(!statuses[input.status])throw Error('Chọn kết luận duyệt.');
  const reviewer=String(input.reviewer||'').trim(),note=String(input.note||'').trim();
  if(!reviewer||!note)throw Error('Cần tên người duyệt và ghi chú đối chiếu.');
  if(reviewer.length>120||note.length>4000||String(input.suggestion||'').length>4000)throw Error('Nội dung vượt giới hạn cho phép.');
  if(input.status==='approved'&&!criteria.every(k=>input.checks?.[k]))throw Error('Cần xác nhận đủ bốn mục kiểm tra trước khi đánh dấu đã đối chiếu.');
  const record={edge_id:edge.id,edge_snapshot:snapshot(edge),status:input.status,reviewer,note,suggestion:String(input.suggestion||'').trim(),checks:Object.fromEntries(criteria.map(k=>[k,!!input.checks?.[k]])),reviewed_at:new Date().toISOString()};
  const history=[...this.history,record];
  if(this.storage)this.storage.setItem(this.key,JSON.stringify({version:1,history}));
  this.history=history;this.latest.set(edge.id,record);return record;
 }
 export(data){return {version:1,exported_at:new Date().toISOString(),scope:'Local review annotations; graph and Neo4j are unchanged.',dataset:{nodes:data.nodes.length,edges:data.edges.length},history:this.history}}
}
const api={atYear,frame,snapshot,ReviewStore,statuses,criteria};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ExploreModel=api;
})(typeof globalThis!=='undefined'?globalThis:this);

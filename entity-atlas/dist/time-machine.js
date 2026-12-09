(function(root){
'use strict';
const $=id=>document.getElementById(id),safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
class TimeMachine{
 constructor(overview){
  this.overview=overview;
  $('time-play').disabled=false;$('time-slider').disabled=false;
  $('time-play').onclick=()=>this.timer?this.pause():this.play();
  $('time-slider').oninput=()=>{this.pause();$('overview-year').value=$('time-slider').value;overview.apply()};
  $('time-mode').onchange=()=>overview.apply();$('time-speed').onchange=()=>{if(this.timer){this.pause();this.play()}};
  $('time-all').onclick=()=>{this.pause();$('overview-year').value='';overview.apply()};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause()});
 }
 pause(){clearInterval(this.timer);this.timer=null;$('time-play').textContent='▶ Phát 1939–1945';$('time-play').setAttribute('aria-pressed','false')}
 play(){
  if(!$('overview-year').value||Number($('overview-year').value)>=1945){$('overview-year').value='1939';this.overview.apply()}
  $('time-play').textContent='Ⅱ Tạm dừng';$('time-play').setAttribute('aria-pressed','true');
  this.timer=setInterval(()=>{
   const year=Number($('overview-year').value);
   if(year>=1945){if($('time-loop').checked)$('overview-year').value='1939';else{this.pause();return}}
   else $('overview-year').value=String(year+1);
   this.overview.apply();if(Number($('overview-year').value)===1945&&!$('time-loop').checked)this.pause();
  },Number($('time-speed').value));
 }
 render(base,year){
  $('time-year').textContent=year||'Toàn giai đoạn';if(year)$('time-slider').value=year;
  $('time-mode-note').textContent=$('time-mode').value==='history'?'Lịch sử đến năm: giữ sự kiện đã xảy ra và nhiệm kỳ đã bắt đầu, kể cả nhiệm kỳ đã kết thúc. Đây là lịch sử tích lũy.':'Trong năm: sự kiện chỉ hiện đúng năm được ghi; nhiệm kỳ hiện trong khoảng bắt đầu–kết thúc. Cạnh biến mất không có nghĩa là quan hệ lịch sử đã chấm dứt.';
  if(!year){$('time-summary').textContent='Chọn năm hoặc bấm Phát để khám phá diễn biến. Tọa độ và chỉ số PageRank/cộng đồng dùng bản toàn mạng, không tính lại theo năm.';$('time-changes').replaceChildren();return null}
  const f=ExploreModel.frame(base.edges,year,$('time-mode').value);
  const label=f.baseline?'Khung đầu 1939':String(Number(year)-1)+' → '+year;
  $('time-summary').textContent=label+' · '+f.current.length+' cạnh trong khung · '+f.added.length+' cạnh mới trên khung · '+f.removed.length+' cạnh không còn trong khung · '+f.unknown+' cạnh thiếu thời gian được bỏ qua. Chỉ số node và cộng đồng vẫn thuộc toàn mạng.';
  const group=(title,edges)=>'<div><h3>'+safe(title)+' ('+edges.length+')</h3>'+edges.slice(0,6).map(e=>'<button type="button" class="time-change" data-review-edge="'+safe(e.id)+'">'+safe(this.overview.nodes.get(e.source).name)+' → '+safe(this.overview.nodes.get(e.target).name)+'<small>'+safe(this.overview.options.relations[e.relation]||e.relation)+' · '+safe(e.start_year!=null?e.start_year+'–'+e.end_year:e.year)+'</small></button>').join('')+(edges.length>6?'<small>Hiển thị 6 bản ghi đầu; dùng bộ lọc hoặc hàng chờ duyệt để xem thêm.</small>':'')+'</div>';
  $('time-changes').innerHTML=group(f.baseline?'Có trong khung đầu':'Xuất hiện trên khung',f.added)+group('Không còn trên khung',f.removed);
  return f;
 }
}
root.TimeMachine=TimeMachine;
})(globalThis);

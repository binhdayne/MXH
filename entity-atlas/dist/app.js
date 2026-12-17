const $=id=>document.getElementById(id);
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('vi-VN',{maximumFractionDigits:3});
const kind={WartimePolitician:'Chính khách / ứng viên',WartimeParty:'Đảng phái',WartimeGovernment:'Chính phủ',WartimeEvent:'Sự kiện',WartimePlace:'Địa điểm',WartimePerson:'Nhân vật lịch sử',WartimeVessel:'Tàu chiến',WartimeDocument:'Văn kiện / tư liệu',WartimeOrganization:'Tổ chức',WartimeTechnology:'Công nghệ',WartimeCrisis:'Khủng hoảng nhân đạo',WartimePolicy:'Chính sách',WartimeProject:'Dự án'};
const rel={ATTENDED:'tham dự',SIGNED:'ký kết',LED_GOVERNMENT:'lãnh đạo chính phủ',LED_PARTY:'lãnh đạo đảng',ORDERED_INVASION_OF:'ra lệnh xâm lược',REPRESENTED:'đại diện',MILITARY_PACT:'hiệp ước quân sự',NON_AGGRESSION_PACT:'bất tương xâm',INVADED:'xâm lược',DECLARED_WAR_ON:'tuyên chiến',JOINT_DECLARATION:'tuyên bố chung',NOMINATES_CANDIDATE:'đề cử',ELECTORAL_RIVAL:'tranh cử cùng ghế',LEAVES_PARTY:'rời đảng',JOINS_PARTY_AFTER_SWITCH:'gia nhập đảng',DEMANDS_SURRENDER:'yêu cầu đầu hàng',DIRECTED_AID_TO:'viện trợ',CALLED_FOR_RESISTANCE_AGAINST:'kêu gọi kháng cự',EXPRESSED_SUPPORT_FOR:'bày tỏ ủng hộ',OCCURRED_AT:'diễn ra tại',PARTICIPATED_IN:'tham gia',PROCLAIMED_AT:'công bố tại',WROTE:'viết',HID_AT:'ẩn náu tại',LOCATED_IN:'nằm tại',PRESERVED:'lưu giữ',COMMANDED_AT:'tham gia chỉ huy tại',COMMANDED:'chỉ huy',WORKED_AT:'làm việc tại',BASED_AT:'đặt cơ sở tại',STUDIED:'nghiên cứu',ADMINISTERED:'quản lý',USED:'sử dụng',DIRECTED:'điều hành',PART_OF:'thuộc',SIGNED_DURING:'được ký trong',ESTABLISHED:'thành lập',LED_ORGANIZATION:'lãnh đạo tổ chức'};
let data,nodes,adj,selected,modelBusy=false,qaEngine,egoView,overview,inspector,historicalMap,qaView;
let qaGraphResult,qaGraphRendered,conversationTopic;
const namePickers=[],questionChoices=new Map();
function edgePeriod(e){return e.start_year!=null&&e.end_year!=null?e.start_year+'–'+e.end_year:e.year||'Chưa rõ năm'}
function sourceLink(e){try{const u=new URL(e.wiki_url);if(u.hostname==='en.wikipedia.org'||u.hostname==='vi.wikipedia.org')return '<a href="'+safe(u.href)+'" target="_blank" rel="noreferrer">Wikipedia · '+safe(AtlasVietnamese.method(e.method))+'</a>'}catch{}return ''}
function metric(label,value,note=''){return '<div class="metric"><label>'+safe(label)+'</label><strong>'+safe(value)+'</strong><span>'+safe(note)+'</span></div>'}
function openProfile(id){
 go('explore','profile');
 select(id);
 window.scrollTo({top:0,behavior:'instant'});
 $('profile-title').focus({preventScroll:true});
}
function openHistoricalMap(){
 if(!historicalMap)historicalMap=new HistoricalMap(data,{
  relations:rel,openProfile,inspectEdge:id=>inspector.open(id),
  setYear:(year,mode)=>{
   $('overview-year').value=year;
   $('time-mode').value=mode;
  }
 });
 $('map-year').value=$('overview-year').value;
 $('map-year-mode').value=$('time-mode').value;
 historicalMap.open();
}
function go(page,mode='overview'){
 namePickers.forEach(picker=>picker.close());
 if(page!=='explore'||mode!=='overview')overview?.pause();
 document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!==page);
 if(page==='explore'){
  $('profile').hidden=mode!=='profile';
  $('overview').hidden=mode!=='overview';
 }
 if(page==='qa')qaView?.resize();
 document.querySelectorAll('.atlas-nav [data-page]').forEach(button=>{
  const active=button.dataset.page===page;
  button.classList.toggle('active',active);
  if(active)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 });
 if(page==='explore'&&mode==='overview'&&data){
  if(!overview)overview=new NetworkOverview(data,{relations:rel,inspectEdge:id=>inspector.open(id),openProfile});
  overview.open();
 }
 if(page==='historical-map'&&data)openHistoricalMap();
}
document.querySelectorAll('[data-page]').forEach(button=>button.onclick=()=>{
 go(button.dataset.page);
 if(button.closest('.atlas-nav'))window.scrollTo({top:0,behavior:'instant'});
});
$('profile-back').onclick=()=>{
 go('explore');
 window.scrollTo({top:0,behavior:'instant'});
 $('overview-title').focus({preventScroll:true});
};

const filterMenus=[...document.querySelectorAll('.filter-tool')];
document.addEventListener('click',event=>{
 for(const menu of filterMenus)if(menu.open&&!menu.contains(event.target))menu.open=false;
});
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape')return;
 for(const menu of filterMenus){
  if(!menu.open)continue;
  const returnFocus=menu.contains(document.activeElement);
  menu.open=false;
  if(returnFocus)menu.querySelector('summary').focus();
 }
});
function select(id){
 selected=nodes.get(id);if(!selected)return;
 namePickers[0]?.close();$('search').value='';
 const n=selected, incident=adj.get(id)||[], degree=n.degree;
 $('entity').innerHTML='<div class="entitybar"><div class="monogram" aria-hidden="true">'+safe(n.name.split(' ').map(x=>x[0]).slice(0,2).join(''))+'</div><div><h2>'+safe(n.name)+'</h2><small>'+safe(kind[n.kind])+' · '+safe(AtlasVietnamese.country(n.country)||'Thế chiến II')+'</small></div><span class="entity-community">Cộng đồng '+(n.community+1)+'</span></div>';
 const ranked=[...data.nodes].sort((a,b)=>b.pagerank-a.pagerank);
 $('metrics').innerHTML=metric('Láng giềng trực tiếp',degree,'Đồ thị đơn vô hướng')+metric('Quan hệ có dấu + / −',incident.filter(e=>e.sign===1).length+' / '+incident.filter(e=>e.sign===-1).length,'Theo các bản ghi cạnh')+metric('Hạng PageRank',ranked.findIndex(x=>x.id===id)+1,'Trong '+fmt(data.nodes.length)+' thực thể')+metric('Chỉ số k-core',n.core,'Mức kết nối trong lõi mạng');
 const community=data.nodes.filter(x=>x.community===n.community).sort((a,b)=>b.pagerank-a.pagerank);
 $('insights').innerHTML=(n.summary?'<p>'+safe(n.summary)+'</p><small><a href="'+safe(n.summary_url)+'" target="_blank" rel="noreferrer">Wikipedia · nguồn nội dung</a></small>':'')+'<p>'+safe(n.name)+' có '+degree+' láng giềng trực tiếp và '+incident.length+' bản ghi quan hệ. Thuộc cộng đồng '+(n.community+1)+' với '+community.length+' thực thể.</p><p>Hạt nhân cộng đồng theo PageRank: <button data-entity="'+community[0].id+'">'+safe(community[0].name)+'</button>.</p><small>PageRank mô tả vị trí trong mạng dữ liệu. Dấu, chiều và thời gian cần đọc trên từng cạnh.</small>';
 $('evidence').innerHTML=incident.slice().sort((a,b)=>(a.year||0)-(b.year||0)).slice(0,80).map(e=>{
  const excerpt=AtlasVietnamese.evidenceExcerpt(e);
  return '<div class="evidence"><button data-entity="'+(e.source===id?e.target:e.source)+'">'+safe(nodes.get(e.source===id?e.target:e.source).name)+'</button><small>'+safe(rel[e.relation]||e.relation)+' · '+safe(edgePeriod(e))+' · '+(e.source===id?'Đi ra':'Đi vào')+' · '+(e.sign===1?'+1':e.sign===-1?'−1':'Bối cảnh')+'</small>'+sourceLink(e)+(e.human_review_pending?'<small>Chờ sinh viên kiểm chứng độc lập</small>':'')+'<button type="button" class="review-link" data-review-edge="'+safe(e.id)+'">Xem bằng chứng</button>'+(excerpt.text?'<details><summary>'+(excerpt.localized?'Xem kết quả bầu cử':e.method==='historical_catalog'?'Đọc tóm lược theo nguồn':'Đọc đoạn trích nguyên văn')+'</summary><p class="evidence-excerpt">'+safe(excerpt.text)+'</p><small>'+safe(e.section||'')+' '+safe(e.locator||'')+'</small></details>':'')+'</div>';
 }).join('')||'<p>Chưa có quan hệ.</p>';
 const years=[...new Set(incident.flatMap(e=>e.start_year!=null&&e.end_year!=null?Array.from({length:Math.max(0,Math.min(1945,e.end_year)-Math.max(1939,e.start_year)+1)},(_,i)=>Math.max(1939,e.start_year)+i):e.year?[e.year]:[]))].sort();
 $('timeline').innerHTML=years.map(y=>'<div class="timeline"><strong>'+y+'</strong>'+incident.filter(e=>GraphModel.matchesYear(e,y)).slice(0,15).map(e=>'<div>'+safe(nodes.get(e.source).name)+' · '+safe(rel[e.relation])+' · '+safe(nodes.get(e.target).name)+(e.start_year!=null?' ('+safe(edgePeriod(e))+')':'')+'</div>').join('')+'</div>').join('');
 draw();bindEntities();
}
function bindEntities(){document.querySelectorAll('[data-entity]').forEach(b=>b.onclick=()=>openProfile(b.dataset.entity))}
function allowed(e){const v=$('sign').value;return v==='all'||(v==='0'?e.sign==null:e.sign===Number(v))}
function neighborhood(){
 const parent=new Map(),dist=new Map([[selected.id,0]]),q=[selected.id],max=Number($('hops').value);let truncated=false;
 for(let i=0;i<q.length;i++){let id=q[i];if(dist.get(id)>=max)continue;for(const e of adj.get(id)||[]){if(!allowed(e))continue;let v=e.source===id?e.target:e.source;if(!dist.has(v)){if(dist.size>=Number($('neighborlimit').value)){truncated=true;continue}parent.set(v,{from:id,edge:e});dist.set(v,dist.get(id)+1);q.push(v)}}}
 return {parent,dist,edges:data.edges.filter(e=>dist.has(e.source)&&dist.has(e.target)&&allowed(e)),truncated};
}
function draw(){
 const {parent,dist,edges,truncated}=neighborhood(),items=[...dist.keys()].map(id=>nodes.get(id));
 $('networkcount').textContent=items.length+' nút · '+edges.length+' quan hệ'+(truncated?' · Đang giới hạn '+$('neighborlimit').value+' nút; xem toàn cảnh để khám phá đầy đủ':'');
 if(!egoView)egoView=new GraphView($('graph'),{relations:rel,kinds:kind,onSelect:id=>select(id),onOpen:id=>select(id),onEdge:e=>inspector.open(e.id)});
 egoView.setData(items,edges,{focus:selected.id});$('ego-detail').textContent='Bấm nút để mở hồ sơ; rê chuột lên cạnh để xem loại quan hệ, bấm để mở kính lúp bằng chứng. Nhãn tự ẩn khi thiếu chỗ.';
 const destinations=items.filter(n=>dist.get(n.id)>=2).sort((a,b)=>a.name.localeCompare(b.name,'vi'));
 const panel=$('profile-path'),picker=$('path-target'),output=$('path-steps');
 panel.hidden=!destinations.length;
 picker.replaceChildren(new Option('Chọn đích…',''),...destinations.map(n=>new Option(n.name+' · '+dist.get(n.id)+' bước',n.id)));
 output.replaceChildren();
 picker.onchange=()=>{
  if(!picker.value){draw();return}
  const steps=[],ids=[picker.value];
  let current=picker.value;
  while(parent.has(current)){
   const {from,edge}=parent.get(current);steps.unshift(edge);ids.unshift(from);current=from;
  }
  egoView.setData(ids.map(id=>nodes.get(id)),steps,{focus:selected.id});
  $('networkcount').textContent=ids.length+' nút · '+steps.length+' bước';
  output.replaceChildren(...steps.map(e=>{
   const line=document.createElement('li'),button=document.createElement('button');
   button.type='button';button.className='review-link';button.textContent='Bằng chứng';
   button.onclick=()=>inspector.open(e.id);
   line.append(nodes.get(e.source).name+' → '+rel[e.relation]+' → '+nodes.get(e.target).name+' ',button);
   return line;
  }));
 };

}
function setQuestionPanelOpen(open){
 const panel=$('qa-panel'),button=$('qa-panel-toggle');
 panel.hidden=!open;
 button.setAttribute('aria-expanded',String(open));
 button.title=open?'Ẩn đồ thị kết quả':'Mở đồ thị kết quả';
 button.setAttribute('aria-label',button.title);
 if(open&&qaGraphResult)renderQuestionGraph(qaGraphResult);
}
$('qa-panel-toggle').onclick=()=>setQuestionPanelOpen($('qa-panel').hidden);

function renderQuestionGraph(graph){
 if(qaGraphRendered===graph){qaView?.resize();return}
 qaGraphRendered=graph;
 const host=$('qa-graph'),hasEdges=graph.edges.length>0,detail=$('qa-graph-node');
 host.hidden=!hasEdges;
 $('qa-graph-legend').hidden=!hasEdges;
 detail.hidden=true;
 detail.replaceChildren();
 $('qa-graph-status').textContent=hasEdges
  ?fmt(graph.nodes.length)+' thực thể · '+fmt(graph.edges.length)+' quan hệ trích từ câu trả lời'
  :'Câu trả lời này không có cạnh để vẽ.';
 if(!hasEdges)return;
 if(!qaView)qaView=new GraphView(host,{
  kinds:kind,relations:rel,onOpen:openProfile,onEdge:edge=>inspector.open(edge.id),
  onSelect:id=>{
   const node=nodes.get(id),button=document.createElement('button');
   button.type='button';
   button.className='btn btn-sm btn-outline-secondary secondary';
   button.textContent='Mở hồ sơ';
   button.onclick=()=>openProfile(id);
   detail.replaceChildren(node.name,button);
   detail.hidden=false;
  }
 });
 qaView.setData(graph.nodes,graph.edges,{focus:graph.focus});
}

function replySources(context){
 if(!context.length)return '';
 return '<details class="qa-sources"><summary>Nguồn và bằng chứng ('+context.length+')</summary>'+
  context.map(edge=>'<div class="step">['+edge.citation+'] '+safe(edge.source)+' · '+
   safe(rel[edge.relation]||edge.relation)+' · '+safe(edge.target)+' · '+safe(edgePeriod(edge))+
   '<br>'+sourceLink({wiki_url:edge.url,method:'Bằng chứng'})+
   ' <button type="button" class="review-link" data-review-edge="'+safe(edge.edge_id)+'">Xem bằng chứng</button></div>').join('')+'</details>';
}

function answerQuestion(topic=conversationTopic){
 const input=$('question'),prompt=input.value.trim();
 if(!qaEngine||!selected||!prompt)return;
 const previousChoices=new Map(questionChoices);
 const result=qaEngine.answer(prompt,selected.id,previousChoices,topic);
 if(result.kind==='path')conversationTopic=result.focusId;
 else if(result.focusId&&['profile','relations','timeline','community','ranking'].includes(result.kind))conversationTopic=result.focusId;
 const graph=qaEngine.evidenceGraph(result);
 const turn=document.createElement('article');
 turn.className='qa-turn';
 turn.innerHTML='<p class="qa-prompt">'+safe(prompt)+'</p><section class="qa-reply"><h3>'+
  safe(result.title)+'</h3><p class="qa-text">'+safe(result.text)+'</p>'+
  replySources(result.context)+'<div class="qa-reply-actions"></div></section>';
 const actions=turn.querySelector('.qa-reply-actions');
 const action=(label,onclick)=>{
  const button=document.createElement('button');
  button.type='button';
  button.className='btn btn-sm btn-outline-secondary secondary';
  button.textContent=label;
  button.onclick=onclick;
  actions.append(button);
  return button;
 };
 const missing=['unsupported','not_found'].includes(result.kind)||
  (result.kind==='clarify'&&!result.choices?.length&&!/nhắc tới ai|nhập câu hỏi/i.test(result.title));
 if(missing&&localRuntime){
  const heading=turn.querySelector('h3'),message=turn.querySelector('.qa-text');
  message.setAttribute('role','status');
  async function requestHistory(){
   actions.replaceChildren();
   heading.textContent='Đang kiểm tra chủ đề…';
   message.textContent='Đồ thị chưa có câu trả lời. Atlas đang hỏi mô hình AI.';
   try{
    const response=await fetch('/api/history-answer',{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({question:prompt})});
    const answer=await response.json();
    if(!response.ok)throw Error(answer.error||'Không gọi được AI.');
    heading.textContent=answer.source_url?'Trả lời từ nguồn lịch sử':answer.scope==='wwii'?'Diễn giải bằng AI · '+answer.model:
     answer.scope==='other'?'Ngoài chủ đề Thế chiến II':'Cần làm rõ câu hỏi';
    message.textContent=answer.response;
    if(answer.source_url){
     const link=document.createElement('a');
     link.href=answer.source_url;link.target='_blank';link.rel='noreferrer';link.textContent='Xem nguồn Wikipedia';
     actions.append(link);
    }else if(answer.scope==='wwii'){
     const note=document.createElement('small');note.textContent='Diễn giải từ kiến thức của mô hình. Đồ thị chưa có bằng chứng cho câu trả lời này.';
     actions.append(note);
    }
   }catch(error){
    heading.textContent='Chưa nhận được diễn giải AI';
    message.textContent=error.message;
    action('Thử lại',requestHistory);
   }
  }
  requestHistory();
 }
 if(graph.edges.length)action('Xem đồ thị',()=>{
  qaGraphResult=graph;
  setQuestionPanelOpen(true);
  $('qa-panel').focus({preventScroll:true});
  $('qa-panel').scrollIntoView({block:'nearest',behavior:'smooth'});
 });
 if(result.profileId)action('Mở hồ sơ',()=>openProfile(result.profileId));
 for(const node of result.choices||[]){
  const country=AtlasVietnamese.country(node.country);
  action(node.name+(country?' · '+country:''),()=>{
   input.value=prompt;
   questionChoices.clear();
   for(const [key,id] of previousChoices)questionChoices.set(key,id);
   for(const [key,ids] of qaEngine.names)if(ids.includes(node.id))questionChoices.set(key,node.id);
   answerQuestion(topic);
  });
 }
 const modelRequest=result.kind==='path'?{start:result.start,target:result.target,edge_ids:result.context.map(edge=>edge.edge_id),question:prompt}:
  result.profileId&&result.context.length?{profile_id:result.profileId,edge_ids:result.context.map(edge=>edge.edge_id),question:prompt}:null;
 if(modelRequest&&localRuntime){
  const out=document.createElement('p');
  out.className='qa-model-output';
  out.setAttribute('role','status');
  const explain=action('Diễn giải bằng AI',async()=>{
   explain.disabled=true;
   await localModel('/api/answer',modelRequest,out);
   explain.disabled=false;
  });
  turn.querySelector('.qa-reply').append(out);
 }
 $('qa-intro').hidden=true;
 const thread=$('qa-thread');
 thread.append(turn);
 qaGraphResult=graph;
 if(graph.edges.length)setQuestionPanelOpen(true);
 else if(!$('qa-panel').hidden)renderQuestionGraph(graph);
 thread.scrollTop=thread.scrollHeight;
 input.value='';
 questionChoices.clear();
 namePickers.forEach(picker=>picker.close());
 input.focus({preventScroll:true});
}

$('qa-form').onsubmit=event=>{event.preventDefault();answerQuestion()};
$('question').onkeydown=event=>{
 if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();answerQuestion()}
};
async function localModel(route,body,out){
 if(modelBusy){out.textContent='Một yêu cầu mô hình đang chạy. Vui lòng chờ.';return}
 if(!localRuntime){out.textContent='Chức năng này dùng máy chủ Atlas cục bộ.';return}
 modelBusy=true;
 out.textContent='Đang chờ mô hình diễn giải…';
 try{
  const response=await fetch(route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const payload=await response.json().catch(()=>null);
  if(!response.ok)throw Error(payload?.error||'Máy chủ trả mã '+response.status+'.');
  if(!payload)throw Error('Máy chủ không trả về kết quả JSON.');
  out.textContent=payload.response||JSON.stringify(payload,null,2);
  if(route==='/api/answer'&&payload.response_origin==='model'&&payload.model)out.textContent+='\nMô hình: '+payload.model;
  if(payload.citation_ids_valid===false)out.textContent+='\nCần kiểm tra lại các nguồn trong phần diễn giải.';
 }catch(error){
  out.textContent=error.message||'Không gọi được mô hình.';
 }finally{
  modelBusy=false;
 }
}
function setupNameSuggestions(){
 const find=NameSearch.makeIndex(data.nodes,qaEngine.names);
 const labelCounts=new Map();
 for(const node of data.nodes){const name=NameSearch.normalize(node.name);labelCounts.set(name,(labelCounts.get(name)||0)+1)}
 const describe=node=>[kind[node.kind],AtlasVietnamese.country(node.country),node.year,'Cộng đồng '+(node.community+1),labelCounts.get(NameSearch.normalize(node.name))>1?'ID '+node.id.split(':').at(-1):''].filter(Boolean).join(' · ');
 const attach=(field,results,select,customFind)=>{
  const input=$(field);
  namePickers.push(NameSearch.attach(input,$(results),{describe,select,find:customFind||(()=>find(input.value))}));
 };
 attach('search','results',node=>openProfile(node.id));
 attach('overview-search','overview-results',node=>openProfile(node.id));
 const question=$('question');
 let fragment;
 const ignore=new Set(['la','co','voi','va','cua','nam','nao','gi','ai','giua','the','bao','nhieu']);
 attach('question','question-results',node=>{
  const value=question.value;
  const tail=value.slice(fragment.caret).match(/^[\p{L}\p{M}'’-]*/u)[0];
  const insertion=node.name+(value[fragment.caret+tail.length]&&!/^\s/.test(value.slice(fragment.caret+tail.length))?'':' ');
  question.setRangeText(insertion,fragment.start,fragment.caret+tail.length,'end');
  questionChoices.set(NameSearch.normalize(node.name),node.id);
 },()=>{
  const caret=question.selectionStart;
  if(caret!==question.selectionEnd)return [];
  const before=question.value.slice(0,caret),suffix=before.match(/[\p{L}\p{M}.'’-]+(?: +[\p{L}\p{M}.'’-]+){0,4}$/u);
  if(!suffix)return [];
  const words=[...suffix[0].matchAll(/[^ ]+/g)];
  for(const word of words){
   const start=suffix.index+word.index,term=question.value.slice(start,caret);
   if(ignore.has(NameSearch.normalize(term)))continue;
   const matches=find(term,{approximate:word===words.at(-1)});
   if(matches.length){fragment={start,caret};return matches}
  }
  return [];
 });
 question.addEventListener('input',()=>{
  const value=' '+NameSearch.normalize(question.value)+' ';
  for(const name of questionChoices.keys())if(!value.includes(' '+name+' '))questionChoices.delete(name);
 });
}

$('hops').onchange=draw;$('sign').onchange=draw;$('neighborlimit').onchange=draw;
async function init(){
 try{
 const r=await fetch('graph.json',{cache:'no-store'});if(!r.ok)throw Error('Không đọc được graph.json');data=AtlasVietnamese.localizeGraph(await r.json());AtlasHistory.start(data.nodes,openProfile);qaEngine=new GraphQA(data);inspector=new EdgeInspector(data,rel);inspector.beforeOpen=()=>overview?.pause();setupNameSuggestions();$('ask').disabled=false;nodes=new Map(data.nodes.map(n=>[n.id,n]));adj=new Map(data.nodes.map(n=>[n.id,[]]));data.edges.forEach(e=>{adj.get(e.source).push(e);adj.get(e.target).push(e)});
 $('loadstatus').textContent='Đã tải dữ liệu đồ thị.';
 $('search').labels[0].textContent='Tìm trong '+fmt(data.nodes.length)+' thực thể';
 selected=data.nodes.find(n=>n.name==='Adolf Hitler')||data.nodes[0];
 if(!$('explore').hidden&&!$('overview').hidden)go('explore');
 if(!$('historical-map').hidden)openHistoricalMap();
 }catch(e){
  const status=$('loadstatus');
  status.className='alert alert-danger atlas-load-error';
  status.textContent='Lỗi tải dữ liệu. '+e.message;
 }
}
const localRuntime=['127.0.0.1','localhost'].includes(location.hostname);
init();
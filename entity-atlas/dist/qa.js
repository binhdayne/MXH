(function(root){
'use strict';
const normalize=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
const relations={LED_GOVERNMENT:'lãnh đạo chính phủ',LED_PARTY:'lãnh đạo đảng',ATTENDED:'tham dự',SIGNED:'ký kết',REPRESENTED:'đại diện',ORDERED_INVASION_OF:'ra lệnh xâm lược',DECLARED_WAR_ON:'tuyên chiến với',INVADED:'xâm lược',MILITARY_PACT:'có hiệp ước quân sự với',NON_AGGRESSION_PACT:'có hiệp ước bất tương xâm với',JOINT_DECLARATION:'ra tuyên bố chung với',NOMINATES_CANDIDATE:'đề cử',ELECTORAL_RIVAL:'tranh cử cùng ghế với',LEAVES_PARTY:'rời đảng',JOINS_PARTY_AFTER_SWITCH:'gia nhập đảng sau chuyển',DEMANDS_SURRENDER:'yêu cầu đầu hàng',DIRECTED_AID_TO:'viện trợ cho',CALLED_FOR_RESISTANCE_AGAINST:'kêu gọi kháng cự',EXPRESSED_SUPPORT_FOR:'bày tỏ ủng hộ',OCCURRED_AT:'diễn ra tại',PARTICIPATED_IN:'tham gia',PROCLAIMED_AT:'công bố tại',WROTE:'viết',HID_AT:'ẩn náu tại',LOCATED_IN:'nằm tại',PRESERVED:'lưu giữ',COMMANDED_AT:'tham gia chỉ huy tại',COMMANDED:'chỉ huy',WORKED_AT:'làm việc tại',BASED_AT:'đặt cơ sở tại',STUDIED:'nghiên cứu',ADMINISTERED:'quản lý',USED:'sử dụng',DIRECTED:'điều hành',PART_OF:'thuộc',SIGNED_DURING:'được ký trong',ESTABLISHED:'thành lập',LED_ORGANIZATION:'lãnh đạo tổ chức'};
const profileKinds={WartimePolitician:'một chính khách hoặc ứng viên',WartimeGovernment:'một chính phủ',WartimeParty:'một đảng phái',WartimeEvent:'một sự kiện',WartimePlace:'một địa điểm',WartimePerson:'một nhân vật lịch sử',WartimeVessel:'một tàu chiến',WartimeDocument:'một văn kiện / tư liệu',WartimeOrganization:'một tổ chức',WartimeTechnology:'một công nghệ',WartimeCrisis:'một khủng hoảng nhân đạo',WartimePolicy:'một chính sách',WartimeProject:'một dự án'};
const profilePriority=new Map(['LED_GOVERNMENT','LED_PARTY','ATTENDED','SIGNED','REPRESENTED','DECLARED_WAR_ON'].map((relation,index)=>[relation,index]));
const conversationalReference=/\b(?:ong ay|ba ay|co ay|anh ay|nguoi do|nguoi nay|nhan vat (?:nay|do)|thuc the (?:nay|do))\b/;
class GraphQA{
 constructor(data){
  this.data=data;this.edges=new Map(data.edges.map(edge=>[edge.id,edge]));this.nodes=new Map(data.nodes.map(n=>[n.id,n]));this.adj=new Map(data.nodes.map(n=>[n.id,[]]));this.names=new Map();
  for(const node of data.nodes){
   for(const key of new Set([normalize(node.name),normalize(node.originalName)].filter(Boolean))){
    if(!this.names.has(key))this.names.set(key,[]);
    this.names.get(key).push(node.id);
   }
  }
  for(const e of data.edges){this.adj.get(e.source)?.push(e);if(e.target!==e.source)this.adj.get(e.target)?.push(e)}
  const aliases={hitler:'Adolf Hitler',stalin:'Joseph Stalin',churchill:'Winston Churchill',roosevelt:'Franklin D. Roosevelt',truman:'Harry S. Truman',attlee:'Clement Attlee',tojo:'Hideki Tōjō','lien xo':'Soviet Union','hoa ky':'United States','nuoc my':'United States','duc quoc xa':'Nazi Germany','nuoc duc':'Nazi Germany','nhat ban':'Empire of Japan','vuong quoc anh':'United Kingdom','nuoc anh':'United Kingdom','tuong gioi thach':'Chiang Kai-shek'};
  for(const [alias,name] of Object.entries(aliases)){const ids=this.names.get(normalize(name));if(ids)this.names.set(alias,ids)}
  // Explicit variants in this WWII corpus; avoid fuzzy matching arbitrary names.
  for(const [alias,name] of Object.entries({adof:'Adolf Hitler',hiter:'Adolf Hitler',hitller:'Adolf Hitler',germany:'Nazi Germany',soviet:'Soviet Union',ussr:'Soviet Union','tran chau cang':'Cuộc tấn công Trân Châu Cảng','pearl harbor':'Cuộc tấn công Trân Châu Cảng',barbarossa:'Khởi đầu Chiến dịch Barbarossa','tuyen ngon doc lap':'Tuyên ngôn Độc lập Việt Nam','nazi germany':'Nazi Germany'})){
   const ids=this.names.get(normalize(name));if(ids)this.names.set(alias,ids);
  }
  this.terms=[...this.names.keys()].filter(s=>s.length>=4).sort((a,b)=>b.length-a.length||a.localeCompare(b));
 }
 mentions(question,choices){
  const original=String(question).normalize('NFC'),q=' '+normalize(original)+' ';
  const occupied=[],matches=new Map(),ambiguous=[];
  const recognize=(term,at,candidates)=>{
   const end=at+term.length+1;
   if(!candidates?.length||occupied.some(([a,b])=>at<b&&end>a))return;
   const choice=choices?.get?.(term);
   const ids=candidates.includes(choice)?[choice]:candidates;
   if(ids.length>1)ambiguous.push(...ids);
   else matches.set(ids[0],Math.min(matches.get(ids[0])??Infinity,at));
   occupied.push([at,end]);
  };
  for(const term of this.terms){
   const candidates=this.names.get(term);
   for(let at=q.indexOf(' '+term+' ');at>=0;at=q.indexOf(' '+term+' ',at+1)){
    recognize(term,at,candidates);
   }
  }
  // A short country name only applies outside a longer entity name.
  for(const match of original.matchAll(/(?<![\p{L}\p{N}])(?:mỹ|đức)(?![\p{L}\p{N}])/giu)){
   const term=normalize(match[0]),prefix=normalize(original.slice(0,match.index));
   const name=term==='my'?'united states':'nazi germany';
   recognize(term,prefix.length+(prefix?1:0),this.names.get(name));
  }
  return {ids:[...matches].sort((a,b)=>a[1]-b[1]).map(x=>x[0]),ambiguous:[...new Set(ambiguous)]};
 }
 context(edges){return edges.map((e,i)=>({citation:i+1,edge_id:e.id,source:this.nodes.get(e.source).name,target:this.nodes.get(e.target).name,relation:e.relation,year:e.year,start_year:e.start_year,end_year:e.end_year,start_date:e.start_date,end_date:e.end_date,sign:e.sign??null,url:e.wiki_url,evidence:e.evidence||null,event:e.event||null}))}
 evidenceGraph(answer){
  const edges=[...new Set((answer.context||[]).map(citation=>citation.edge_id))]
   .map(id=>this.edges.get(id)).filter(Boolean);
  const ids=new Set(edges.flatMap(edge=>[edge.source,edge.target]));
  const focus=answer.start||answer.profileId||answer.focusId;
  return {nodes:[...ids].map(id=>this.nodes.get(id)),edges,focus:ids.has(focus)?focus:null};
 }
 fact(e){const period=e.start_year!=null&&e.end_year!=null&&e.start_year!==e.end_year?' giai đoạn '+e.start_year+'–'+e.end_year:e.year?' năm '+e.year:'';return `${e.source} ${relations[e.relation]||e.relation} ${e.target}${period} [${e.citation}].`}
 profile(node,filter){
  const edges=(this.adj.get(node.id)||[]).filter(filter).sort((a,b)=>
   (profilePriority.get(a.relation)??20)-(profilePriority.get(b.relation)??20)||
   Number(b.source===node.id)-Number(a.source===node.id)||
   Number(Boolean(b.wiki_url))-Number(Boolean(a.wiki_url))||
   (a.start_year||a.year||0)-(b.start_year||b.year||0));
  const used=new Set(),highlights=[];
  for(const edge of edges){
   if(used.has(edge.relation))continue;
   used.add(edge.relation);highlights.push(edge);
   if(highlights.length===3)break;
  }
  const context=this.context(highlights);
  const vietnameseSummary=node.summary_url?.startsWith('https://vi.wikipedia.org/')?node.summary:null;
  const intro=vietnameseSummary||`${node.name} là ${profileKinds[node.kind]||'một thực thể'} được ghi nhận trong Atlas.`;
  const summary=context.length?context.map(edge=>this.fact(edge)).join(' '):'Atlas chưa có quan hệ phù hợp để giới thiệu thêm.';
  return {text:intro+' '+summary,context,profileId:node.id};
 }
 relatedPeople(node,edges,filter){
  const limit=5;
  const other=(edge,id)=>edge.source===id?edge.target:edge.source;
  const direct=new Map(),indirect=new Map();
  for(const edge of edges){
   const id=other(edge,node.id);
   if(id!==node.id&&this.nodes.get(id)?.kind==='WartimePolitician'&&!direct.has(id)){
    direct.set(id,{path:[edge]});
   }
  }
  if(!direct.size){
   for(const first of edges){
    const via=other(first,node.id);
    if(via===node.id)continue;
    for(const second of this.adj.get(via)||[]){
     if(!filter(second))continue;
     const id=other(second,via);
     if(id!==node.id&&id!==via&&this.nodes.get(id)?.kind==='WartimePolitician'&&!indirect.has(id)){
      indirect.set(id,{via,path:[first,second]});
     }
    }
   }
  }
  const found=direct.size?direct:indirect;
  if(!found.size)return {
   kind:'not_found',title:'Chưa tìm được chính khách có liên hệ',
   text:'Atlas chưa ghi nhận chính khách nối với '+node.name+' qua tối đa hai bước theo điều kiện đã hỏi.',
   context:[]
  };
  const people=[...found].sort(([a],[b])=>this.nodes.get(b).pagerank-this.nodes.get(a).pagerank||
   this.nodes.get(a).name.localeCompare(this.nodes.get(b).name,'vi')).slice(0,limit);
  const evidence=new Map(people.flatMap(([,record])=>record.path.map(edge=>[edge.id,edge])));
  const context=this.context([...evidence.values()]),citations=new Map(context.map(edge=>[edge.edge_id,edge]));
  const lines=people.map(([id,record])=>{
   if(!record.via)return this.fact(citations.get(record.path[0].id));
   const references=record.path.map(edge=>'['+citations.get(edge.id).citation+']').join(' ');
   return this.nodes.get(id).name+' qua '+this.nodes.get(record.via).name+' '+references+'.';
  });
  const lead=direct.size?'Chính khách có cạnh trực tiếp với '+node.name+':':
   'Atlas chưa ghi nhận cạnh trực tiếp từ '+node.name+' đến chính khách khác. Dưới đây là các liên hệ gián tiếp qua một thực thể trung gian:';
  const note=found.size>limit?'\nHiển thị '+people.length+'/'+found.size+' người theo PageRank trong Atlas.':'';
  return {kind:'relations',title:direct.size?'Chính khách liên hệ trực tiếp':'Chính khách liên hệ gián tiếp',
   text:[lead,...lines].join('\n')+note,context};
 }
 path(start,target,filter=()=>true){
  const queue=[start],seen=new Map([[start,{depth:0}]]);
  for(let i=0;i<queue.length;i++){const id=queue[i],p=seen.get(id);if(id===target)break;if(p.depth===4)continue;for(const e of this.adj.get(id)||[]){if(!filter(e))continue;const other=e.source===id?e.target:e.source;if(!seen.has(other)){seen.set(other,{depth:p.depth+1,node:id,edge:e});queue.push(other)}}}
  if(!seen.has(target))return null;const result=[];for(let id=target;id!==start;){const p=seen.get(id);result.unshift(p.edge);id=p.node}return result;
 }
 answer(question,selectedId,choices,topicId){
  if(!this.nodes.has(selectedId))return {kind:'error',title:'Dữ liệu chưa sẵn sàng',text:'Hãy đợi tải dữ liệu rồi thử lại.',context:[]};
  const q=normalize(question),m=this.mentions(question,choices),selected=this.nodes.get(selectedId);
  let focusId=null;
  const result=(kind,title,text,extra={})=>({kind,title,text,context:[],focusId,...extra});
  if(!q)return result('clarify','Hãy nhập câu hỏi','Nhập tên hai thực thể trong câu hỏi, ví dụ: “Hitler và Stalin có mối liên hệ gì?”. Hoặc hỏi về quan hệ, PageRank, cộng đồng của một thực thể.');
  if(m.ambiguous.length)return result('clarify','Tên thực thể bị trùng','Tên trong câu hỏi khớp nhiều node. Chọn đúng thực thể theo quốc gia để hỏi lại.',{choices:m.ambiguous.map(id=>this.nodes.get(id))});
  const refersBack=conversationalReference.test(q);
  if(refersBack){
   if(!this.nodes.has(topicId))return result('clarify','Bạn đang nhắc tới ai?','Hãy nhập tên thực thể để Atlas biết bạn đang hỏi về ai hoặc về điều gì.');
   if(!m.ids.includes(topicId))m.ids.unshift(topicId);
  }
  if(m.ids.length>2)return result('clarify','Hãy hỏi tối đa hai thực thể','Có nhiều hơn hai thực thể trong câu hỏi. Hãy tách câu hỏi để truy xuất bằng chứng rõ ràng.');
  if(/\b(?:bo|ba|cha|me|cha me|bo me|than phu|than mau|vo|chong|anh trai|chi gai|em trai|em gai|con) (?:cua|ruot cua)\b/.test(q))return result('unsupported','Chưa có dữ liệu về người thân','Đồ thị chưa lưu quan hệ gia đình để trả lời câu hỏi này.');
  if(/tai sao|vi sao|nguyen nhan|why|sinh ngay|ngay sinh|born|vo cua|chong cua|bao nhieu tuoi|qua doi|died/.test(q))return result('unsupported','Chưa đủ dữ liệu để trả lời','Snapshot chưa lưu dữ liệu cần thiết cho câu hỏi này. Có thể hỏi về quan hệ, năm, PageRank, cộng đồng hoặc dòng thời gian.');
  const fallback=this.nodes.has(topicId)?topicId:selectedId;
  const id=m.ids[0]||fallback,n=this.nodes.get(id),yearMatch=q.match(/\b(?:18|19|20)\d{2}\b/),year=yearMatch?Number(yearMatch[0]):null;
  focusId=m.ids.length===1?id:refersBack?topicId:null;
  if(year&&(year<1939||year>1945))return result('unsupported','Năm nằm ngoài phạm vi','Bản dữ liệu này tập trung vào giai đoạn 1939–1945.');
  if(/the gioi nho|khoang cach|small world|bao nhieu nut|bao nhieu canh|quy mo|thong ke toan/.test(q)){
   const s=this.data.stats;return result('statistics','Thống kê mạng',`Snapshot có ${s.nodes} nút, ${s.edges} cạnh và ${s.components} thành phần liên thông. Khoảng cách trung bình của thành phần lớn nhất là ${s.average_shortest_path_lcc.toFixed(3)}. Toàn mạng rời nhau; chưa đủ bằng chứng mạnh để kết luận thế giới nhỏ.`);
  }
  if(/pagerank|xep hang|anh huong nhat|quan trong nhat/.test(q)){
   const ranked=this.data.nodes.slice().sort((a,b)=>b.pagerank-a.pagerank);
   if(!m.ids.length&&/cao nhat|dau|top|nhat/.test(q)){const people=/chinh khach|nhan vat|politician|person|^ai\b/.test(q),list=people?ranked.filter(x=>x.kind==='WartimePolitician'):ranked;return result('ranking',people?'PageRank của chính khách / ứng viên':'Xếp hạng PageRank',list.slice(0,10).map((x,i)=>`${i+1}. ${x.name}: ${x.pagerank.toFixed(6)}`).join('\n')+'\nĐiểm số phản ánh vị trí trong corpus, không phải mức ảnh hưởng lịch sử.');}
   return result('ranking','PageRank của '+n.name,`${n.name} có PageRank ${n.pagerank.toFixed(6)}, hạng ${ranked.findIndex(x=>x.id===id)+1}/${ranked.length}. Chỉ số tính trên đồ thị đơn vô hướng của bản dữ liệu hiện tại.`);
  }
  if(/cong dong|community|hat nhan|k core|loi cau truc/.test(q)){
   if(!m.ids.length&&/toan mang|mang co|bao nhieu cong dong/.test(q))return result('community','Cộng đồng toàn mạng',`Louvain tìm được ${this.data.stats.communities} cộng đồng, modularity ${this.data.stats.modularity.toFixed(3)}.`);
   const group=this.data.nodes.filter(x=>x.community===n.community).sort((a,b)=>b.pagerank-a.pagerank);
   return result('community','Cộng đồng của '+n.name,`${n.name} thuộc cộng đồng ${n.community+1}, gồm ${group.length} thực thể. Hạt nhân theo PageRank là ${group[0].name}. Chỉ số k-core của ${n.name} là ${n.core}.`);
  }
  if(/\b(?:o dau|noi nao|where)\b/.test(q)){
   if(m.ids.length===1){
    const context=this.context((this.adj.get(id)||[]).filter(edge=>edge.source===id&&['OCCURRED_AT','LOCATED_IN','HID_AT','WORKED_AT','BASED_AT'].includes(edge.relation)&&(!year||!edge.start_year||edge.start_year<=year&&year<=edge.end_year)));
    if(context.length)return result('relations','Địa điểm của '+n.name,context.map(edge=>this.fact(edge)).join('\n'),{context});
   }
   return result('unsupported','Chưa có địa điểm trong đồ thị','Hãy thử nhập tên đầy đủ của một sự kiện có địa điểm được lưu trong Atlas.');
  }
  if(m.ids.length===1&&/^(?:ai (?:da )?viet|tac gia cua) |do ai viet/.test(q)){
   const authors=this.context((this.adj.get(id)||[]).filter(edge=>edge.target===id&&edge.relation==='WROTE'&&(!year||edge.start_year<=year&&year<=edge.end_year)));
   return authors.length?result('relations','Tác giả của '+n.name,authors.map(edge=>this.fact(edge)).join('\n'),{context:authors}):result('not_found','Chưa có thông tin tác giả','Atlas chưa ghi nhận tác giả phù hợp.');
  }
  const positive=/dong minh|ung ho|ho tro|lien minh|canh duong|allies|support/.test(q),negative=/doi lap|doi thu|ke thu|canh am|oppos|rival/.test(q);
  const wantsPeople=/^ai\b|\b(?:voi ai|nhung ai|gom ai|co ai|nhan vat nao|chinh khach nao|nguoi nao)\b/.test(q);
  const wantsList=wantsPeople||/quan he nao|su kien nao|bao nhieu quan he/.test(q);
  const pairConnector=/\b(voi|va|and|vs|versus|between)\b/.test(q);
  const contextualPair=/^(?:moi )?(?:quan he|lien he) voi\b/.test(q);
  if(m.ids.length===1&&!wantsList&&pairConnector&&!contextualPair)return result('clarify','Chưa xác định đủ hai thực thể','Một tên trong câu hỏi chưa khớp với node. Hãy nhập tên đầy đủ của cả hai thực thể trong câu hỏi; không dùng thực thể mặc định thay cho tên chưa nhận diện.');
  const subject=q.match(/^(.{3,45}?)\s+(?:co |thuoc |tuyen chien |tham du |la ai)/);
  if(!m.ids.length&&subject&&!['node nay','thuc the nay','nhan vat nay','ong ay','mang','toan mang'].includes(subject[1]))return result('clarify','Chưa nhận diện được thực thể','Không tìm thấy tên này trong bản dữ liệu hiện tại. Hãy tìm và chọn một thực thể trước khi hỏi.');
  const filter=e=>(!year||(e.start_year!=null&&e.end_year!=null?e.start_year<=year&&year<=e.end_year:Number(e.year)===year))&&(!positive||e.sign===1)&&(!negative||e.sign===-1);
  const pair=m.ids.length===2||(!wantsList&&/giua|between|lien he.*voi|quan he.*voi/.test(q));
  if(pair){
   let start=m.ids.length===2?m.ids[0]:fallback,target=m.ids.length===2?m.ids[1]:m.ids.length===1?m.ids[0]:null;
   if(!this.nodes.has(target))return result('clarify','Chưa xác định đủ hai thực thể','Hãy nhập tên của cả hai thực thể trong câu hỏi để tìm đường đi.');
   if(start===target)return result('same_entity','Hai đầu mút trùng nhau','Hãy chọn hai thực thể khác nhau.');
   const path=this.path(start,target,filter),a=this.nodes.get(start).name,b=this.nodes.get(target).name;
   if(!path)return result('not_found','Chưa tìm được bằng chứng',`Không có đường đi phù hợp trong tối đa 4 bước giữa ${a} và ${b}${year?' ở năm '+year:''}. Điều này không khẳng định hai thực thể chưa từng có quan hệ trong lịch sử.`);
   // All direct records matter: the same pair can have different relations by year.
   const direct=(this.adj.get(start)||[]).filter(e=>filter(e)&&((e.source===start&&e.target===target)||(e.source===target&&e.target===start)));
   const context=this.context((direct.length?direct:path).slice(0,20));
   const prefix=direct.length?`Quan hệ trực tiếp giữa ${a} và ${b}:\n`:`Bản dữ liệu hiện tại chưa ghi nhận cạnh trực tiếp giữa ${a} và ${b}${year?' ở năm '+year:''}. Chỉ tìm thấy đường liên hệ gián tiếp ${path.length} bước:\n`;
   const pathFocus=refersBack?topicId:m.ids.length===1?start:null;
   return result('path',direct.length?'Quan hệ trực tiếp':`Mối liên hệ gián tiếp ${path.length} bước`,prefix+context.map(e=>this.fact(e)).join('\n')+(direct.length>20?`\nHiển thị 20/${direct.length} bản ghi trực tiếp.`:'')+(direct.length?'\nChiều quan hệ và thời gian được giữ theo nguồn dẫn.':'\nĐường đi giữ chiều cạnh gốc. Chuỗi liên hệ không tự chứng minh liên minh, vai trò lãnh đạo hoặc quan hệ nhân quả giữa hai đầu mút.'),{context,path,start,target,focusId:pathFocus,direct:!!direct.length});
  }
  const timeline=/dong thoi gian|dien bien|timeline|theo nam/.test(q);
  const profile=/\b(?:la ai|ho so|chan dung|thong tin ve|gioi thieu|tieu su|profile)\b/.test(q)||
   (q.endsWith(' la gi')&&this.names.get(q.slice(0,-6))?.includes(id));
  if(profile){
   if(!m.ids.length)return result('clarify','Bạn muốn tìm hiểu về ai?','Nhập tên thực thể, ví dụ “Adolf Hitler là ai?”.');
   focusId=id;
   const summary=this.profile(n,filter);
   return result('profile',n.name,summary.text,{profileId:summary.profileId,context:summary.context});
  }
  const generalRelation=/\b(?:quan he|lien he|lien quan|ket noi|gan voi)\b/.test(q);
  const asksRoster=m.ids.length===1&&/\b(?:co (?:nhung )?ai|gom (?:nhung )?ai|bao gom (?:nhung )?ai|co nhung nguoi nao)\b/.test(q);
  const links=timeline||positive||negative||year||asksRoster||generalRelation||/tuyen chien|xam luoc|tham du|tham gia|tham chien|ky ket|chuyen dang|roi dang|gia nhap|lanh dao|chi huy|chancellor|declare|invasion/.test(q);
  if(!links)return result('unsupported','Các dạng câu hỏi đang hỗ trợ','Có thể hỏi: “Hitler tuyên chiến với ai năm 1941?”, “Hitler và Stalin có mối liên hệ gì?”, “PageRank của Hitler là bao nhiêu?” hoặc “Hitler thuộc cộng đồng nào?”.');
  let edges=(this.adj.get(id)||[]).filter(filter),relationFilter=null;
  if(/tuyen chien|declare war/.test(q))relationFilter=['DECLARED_WAR_ON'];
  else if(/chi huy/.test(q))relationFilter=['COMMANDED_AT','COMMANDED'];
  else if(/xam luoc|invasion/.test(q))relationFilter=['INVADED','ORDERED_INVASION_OF'];
  else if(/tham du|tham gia|tham chien/.test(q))relationFilter=['ATTENDED','PARTICIPATED_IN'];
  else if(/ky ket/.test(q))relationFilter=['SIGNED'];
  else if(/lanh dao|chancellor/.test(q))relationFilter=[/lanh dao dang/.test(q)?'LED_PARTY':'LED_GOVERNMENT'];
  else if(/chuyen dang|roi dang|gia nhap/.test(q))relationFilter=['LEAVES_PARTY','JOINS_PARTY_AFTER_SWITCH'];
  if(asksRoster&&!timeline&&!relationFilter){
   const people=edges.filter(e=>{
    const other=this.nodes.get(e.source===id?e.target:e.source);
    return other&&['WartimePerson','WartimePolitician'].includes(other.kind);
   });
   const context=this.context(people.slice(0,40));
   const note=people.length>40?'\nHiển thị 40/'+people.length+' bản ghi.':'';
   return result('relations','Những người có liên hệ với '+n.name,
    context.length?context.map(e=>this.fact(e)).join('\n')+note:'Atlas chưa ghi nhận người nào có cạnh trực tiếp phù hợp với '+n.name+'.',{context});
  }
  if(generalRelation&&wantsPeople&&!timeline&&!relationFilter){
   if(!m.ids.length&&!this.nodes.has(topicId))return result('clarify','Bạn muốn tìm liên hệ của ai?','Nhập tên thực thể, ví dụ “Adolf Hitler có liên quan đến những ai?”.');
   const related=this.relatedPeople(n,edges,filter);
   return result(related.kind,related.title,related.text,{focusId:id,context:related.context});
  }
  if(relationFilter){edges=edges.filter(e=>relationFilter.includes(e.relation));const incoming=/^ai\b/.test(q)||n.kind==='WartimeEvent'||(relationFilter.includes('LED_GOVERNMENT')&&n.kind==='WartimeGovernment');edges=edges.filter(e=>incoming?e.target===id:e.source===id)}
  edges.sort((a,b)=>(a.year||0)-(b.year||0)||String(a.id).localeCompare(String(b.id)));
  if(!edges.length)return result('not_found','Chưa có cạnh phù hợp',`Bản dữ liệu hiện tại chưa ghi nhận cạnh phù hợp cho ${n.name}${year?' ở năm '+year:''}. Không suy ra rằng quan hệ này không tồn tại trong lịch sử.`);
  const context=this.context(edges.slice(0,20));
  return result(timeline?'timeline':'relations',timeline?'Dòng thời gian của '+n.name:'Quan hệ của '+n.name,context.map(e=>this.fact(e)).join('\n')+(edges.length>20?`\nHiển thị 20/${edges.length} cạnh phù hợp. Có thể thêm năm hoặc loại quan hệ để lọc.`:'')+(positive?'\nCạnh dương thể hiện hỗ trợ/liên kết đã lưu; không tự xác nhận mọi quan hệ đồng minh cá nhân.':''),{context});
 }
}
if(typeof module!=='undefined'&&module.exports)module.exports=GraphQA;else root.GraphQA=GraphQA;
})(typeof globalThis!=='undefined'?globalThis:this);

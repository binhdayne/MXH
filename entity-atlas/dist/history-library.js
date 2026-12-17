(function(root){
'use strict';

const topics=[
  {
    "title": "Khởi nguồn và diễn biến",
    "description": "Theo dõi diễn biến từ cuộc tấn công Ba Lan đến khi Nhật Bản đầu hàng.",
    "article": "World War II",
    "query": "Đức tấn công Ba Lan",
    "entry": "Đức tấn công Ba Lan"
  },
  {
    "title": "Châu Âu và Bắc Phi",
    "description": "Khám phá chiến dịch, địa điểm và các bên tham gia.",
    "article": "North African campaign",
    "query": "Trận El Alamein lần thứ hai",
    "entry": "Trận El Alamein lần thứ hai"
  },
  {
    "title": "Châu Á và Thái Bình Dương",
    "description": "Lần theo những tàu sân bay và chỉ huy tham gia trận Midway.",
    "article": "Battle of Midway",
    "query": "Trận Midway",
    "entry": "USS Enterprise (CV-6)"
  },
  {
    "title": "Việt Nam và Đông Dương",
    "description": "Khám phá nạn đói, Việt Minh và Tuyên ngôn Độc lập.",
    "article": "Vietnamese famine of 1944–1945",
    "query": "Nạn đói Việt Nam",
    "entry": "Nạn đói Việt Nam 1944–1945"
  },
  {
    "title": "Lãnh đạo và ngoại giao",
    "description": "Xem đại biểu, hội nghị và văn kiện thời chiến.",
    "article": "Yalta Conference",
    "query": "Hội nghị Yalta",
    "entry": "Yalta Conference"
  },
  {
    "title": "Dân thường và hậu phương",
    "description": "Tìm hiểu việc mua thực phẩm bằng tem phiếu ở Anh.",
    "article": "Rationing in the United Kingdom",
    "query": "Phân phối theo khẩu phần ở Anh",
    "entry": "Sổ tem phiếu ở Anh"
  },
  {
    "title": "Holocaust và ký ức",
    "description": "Từ cuốn nhật ký đến Anne Frank và nơi gia đình bà ẩn náu.",
    "article": "Anne Frank",
    "query": "Nhật ký Anne Frank",
    "entry": "Nhật ký Anne Frank"
  },
  {
    "title": "Khoa học và công nghệ",
    "description": "Khám phá Bletchley Park, Enigma và các nhà khoa học của Dự án Manhattan.",
    "article": "Bletchley Park",
    "query": "Bletchley Park",
    "entry": "Bletchley Park"
  },
  {
    "title": "Kết thúc chiến tranh và hậu quả",
    "description": "Tìm hiểu văn kiện thành lập Liên Hợp Quốc.",
    "article": "United Nations Charter",
    "query": "Hiến chương Liên Hợp Quốc",
    "entry": "Hiến chương Liên Hợp Quốc"
  }
];
const $=id=>document.getElementById(id);
function element(tag,content){
 const node=document.createElement(tag);
 node.textContent=content;
 return node;
}
const examples={
 'Châu Âu và Bắc Phi':['Trận Kursk','Trận Berlin','Trận Monte Cassino'],
 'Châu Á và Thái Bình Dương':['Trận Okinawa','Trận Midway','Trận Singapore'],
 'Việt Nam và Đông Dương':['Việt Minh','Tuyên ngôn Độc lập Việt Nam'],
 'Holocaust và ký ức':['Anne Frank','Giải phóng Auschwitz'],
 'Khoa học và công nghệ':['Máy mật mã Enigma','Dự án Manhattan'],
 'Dân thường và hậu phương':['Chế độ phân phối theo khẩu phần ở Anh'],
 'Kết thúc chiến tranh và hậu quả':['Lễ ký văn kiện Nhật Bản đầu hàng']
};
function start(nodes,openProfile){
 const find=NameSearch.makeIndex(nodes);
 const normalize=NameSearch.normalize;
 const host=$('history-topics');
 function profileButton(node){
  const button=element('button',node.name);
  button.type='button';button.className='btn btn-sm btn-outline-secondary';
  button.onclick=()=>openProfile(node.id);
  return button;
 }
 for(const topic of topics){
  const card=element('article','');card.className='card history-topic';
  card.append(element('h2',topic.title),element('p',topic.description));
  for(const entry of [topic.entry,...(examples[topic.title]||[])]){
   const node=nodes.find(n=>n.name===entry||n.originalName===entry);
   if(node)card.append(profileButton(node));
  }
  host.append(card);
 }
 $('history-search').onsubmit=event=>{
  event.preventDefault();
  const query=$('history-query').value.trim();
  if(!query)return;
  const matches=new Map(find(query,{limit:30}).map(n=>[n.id,n]));
  const topic=topics.find(t=>normalize(t.title).includes(normalize(query)));
  if(topic){
   const entry=nodes.find(n=>n.name===topic.entry||n.originalName===topic.entry);
   if(entry)matches.set(entry.id,entry);
  }
  for(const n of nodes){
   if(matches.size>=30)break;
   if(n.summary&&normalize(n.summary).includes(normalize(query)))matches.set(n.id,n);
  }
  const results=$('history-results');
  results.replaceChildren();
  $('history-search-output').hidden=false;
  $('history-status').textContent=matches.size?'Kết quả trong đồ thị · '+matches.size:'Chưa tìm thấy thực thể phù hợp trong dữ liệu đã thu thập.';
  for(const node of matches.values()){
   const row=element('article','');
   row.append(profileButton(node));
   if(node.summary)row.append(element('p',node.summary));
   results.append(row);
  }
 };
}
root.AtlasHistory={start};
})(globalThis);

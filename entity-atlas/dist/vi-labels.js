(function(root){
'use strict';

const governments={
 'United Kingdom':'Vương quốc Anh',
 'United States':'Hoa Kỳ',
 'Soviet Union':'Liên Xô',
 'Republic of China (Nationalist government)':'Trung Hoa Dân Quốc (Chính phủ Quốc dân)',
 'Nazi Germany':'Đức Quốc xã',
 'Kingdom of Italy':'Vương quốc Ý',
 'Empire of Japan':'Đế quốc Nhật Bản'
};
const events={
 'Cairo Conference':'Hội nghị Cairo',
 'Tehran Conference':'Hội nghị Tehran',
 'Yalta Conference':'Hội nghị Yalta',
 'Potsdam Conference':'Hội nghị Potsdam',
 'Greater East Asia Conference':'Hội nghị Đại Đông Á',
 'Tripartite Pact':'Hiệp ước Ba bên',
 'Molotov–Ribbentrop Pact':'Hiệp ước Molotov–Ribbentrop',
 'Soviet–Japanese Neutrality Pact':'Hiệp ước trung lập Xô–Nhật'
};
const parties={
 Democratic:'Đảng Dân chủ', Republican:'Đảng Cộng hòa', Communist:'Đảng Cộng sản',
 Independent:'Ứng viên độc lập',
 Prohibition:'Đảng Cấm rượu', Progressive:'Đảng Cấp tiến', Socialist:'Đảng Xã hội',
 Peace:'Đảng Hòa bình', 'Socialist Labor':'Đảng Lao động Xã hội chủ nghĩa',
 Union:'Đảng Liên hiệp', 'Liberal Dem.':'Dân chủ Tự do', 'Farmer–Labor':'Đảng Nông dân–Lao động',
 'Ind. Progressive':'Cấp tiến độc lập', 'Liberal Ind.':'Tự do độc lập', Pension:'Phe Ủng hộ lương hưu',
 Fusion:'Liên danh hợp nhất', 'Roos. New Deal':'Chính sách Kinh tế Mới của Roosevelt',
 'American Labor':'Đảng Lao động Mỹ', Workers:'Đảng Công nhân',
 'Republican-NPL':'Cộng hòa–Liên đoàn Phi đảng phái', Townsend:'Phe Townsend',
 'No Wage Tax':'Phe Phản đối thuế tiền lương', 'State Rights':'Phe Quyền các bang',
 'American Way':'Đường lối Mỹ', 'Prog. Labor':'Lao động cấp tiến',
 'National Recovery':'Phục hồi quốc gia', 'Win the War':'Chiến thắng chiến tranh',
 Liberal:'Đảng Tự do', 'Citizens Progressive':'Công dân cấp tiến',
 'Social Reconstruction':'Tái thiết xã hội', 'Justice and The Poor':'Công lý và người nghèo',
 Commonwealth:'Đảng Thịnh vượng chung', DFL:'Đảng Dân chủ–Nông dân–Lao động', Fellowship:'Hội Ái hữu',
 'Ind. Republican':'Cộng hòa độc lập', 'Amer. Independence':'Độc lập Mỹ',
 'Victory Without Hate':'Chiến thắng không thù hận', Constitutional:'Đảng Hiến pháp',
 'Good Government':'Chính quyền tốt', 'Ind. Democratic':'Dân chủ độc lập',
 Labour:'Đảng Lao động', Conservative:'Đảng Bảo thủ', 'Labour Co-op':'Lao động–Hợp tác xã',
 'National Liberal':'Đảng Tự do Quốc gia', National:'Đảng Quốc gia',
 'Common Wealth':'Đảng Thịnh vượng chung', 'Socialist (GB)':'Đảng Xã hội Chủ nghĩa Anh',
 'Ind. Conservative':'Bảo thủ độc lập', Unionist:'Phe Liên hiệp',
 SNP:'Đảng Quốc gia Scotland', 'Ind. Unionist':'Liên hiệp độc lập',
 'Plaid Cymru':'Đảng Wales (Plaid Cymru)', UUP:'Đảng Liên hiệp Ulster',
 'Commonwealth Labour':'Đảng Lao động Thịnh vượng chung', 'NI Labour':'Đảng Lao động Bắc Ireland',
 Labor:'Đảng Lao động', 'United Australia':'Đảng Úc Thống nhất',
 'Protestant People':'Đảng Nhân dân Tin Lành', Country:'Đảng Nông thôn',
 'One Parliament':'Một nghị viện', 'State Labor':'Lao động cấp bang',
 'Protestant Labour':'Lao động Tin Lành', 'Liberal Democratic':'Đảng Dân chủ Tự do',
 'Ind. United Australia':'Úc Thống nhất độc lập', "Australian Women's Party":'Đảng Phụ nữ Úc',
 'National Unity':'Đoàn kết quốc gia', 'Lang Labor':'Phe Lao động của Lang',
 'National Government':'Chính phủ quốc gia', 'Soldiers Labor':'Lao động cựu binh',
 'Christian Independent':'Kitô giáo độc lập', 'Services and Citizens':'Quân nhân và công dân',
 'Middle Class':'Tầng lớp trung lưu', 'Women for Canberra':'Phụ nữ vì Canberra',
 'Christian Candidate Movement':'Phong trào Ứng viên Kitô giáo',
 'Anti-Conscription Labour':'Lao động phản đối nghĩa vụ quân sự',
 'Constructive Democrat':'Dân chủ Kiến thiết', 'Ind. Nationalist':'Dân tộc chủ nghĩa độc lập',
 'Defence Movement':'Phong trào Quốc phòng', 'Aust. Democratic Labor':'Đảng Lao động Dân chủ Úc'
};
const countryNames={UK:'Vương quốc Anh',US:'Hoa Kỳ',CN:'Trung Hoa Dân Quốc',DE:'Đức',JP:'Nhật Bản',AU:'Úc',FR:'Pháp',PL39:'Ba Lan',VN:'Việt Nam',DRV:'Việt Nam Dân chủ Cộng hòa',EG:'Ai Cập',DZ:'Algérie',SB:'Quần đảo Solomon'};
const methods={
 nlp:'Xử lý ngôn ngữ tự nhiên', manual:'Tổng hợp thủ công',
 source_checked_infobox:'Hộp thông tin đã đối chiếu nguồn',
 reviewed_text:'Văn bản đã rà soát',historical_catalog:'Danh mục sự kiện có nguồn', table:'Bảng dữ liệu Wikipedia'
};

function lookup(labels,key){
 return Object.hasOwn(labels,key)?labels[key]:key;
}
function localizeGraph(graph){
 return {...graph,nodes:graph.nodes.map(node=>{
  const labels={WartimeGovernment:governments,WartimeEvent:events,WartimeParty:parties}[node.kind];
  const name=labels?lookup(labels,node.name):node.name;
  return name===node.name?node:{...node,name,originalName:node.name};
 })};
}

function evidenceExcerpt(edge){
 const original=(edge.evidence||'').trim();
 const fallback={text:original,localized:false};
 if(edge.method!=='table'||!original)return fallback;
 const cells=original.split(' | ');
 const shares=cells.map(cell=>cell.match(/^(.+?)\s+\((.+)\)\s+(\d+(?:\.\d+)?)%$/u));
 if(shares.every(Boolean)){
  return {localized:true,text:shares.map(([,name,party,share])=>
   `${name} (${lookup(parties,party)}) · ${share.replace('.',',')}% số phiếu`).join('\n')};
 }
 if(cells.length%3!==0)return fallback;
 const rows=[];
 for(let index=0;index<cells.length;index+=3){
  const [party,name,votes]=cells.slice(index,index+3);
  if(!party||!name||!/^(?:\d{1,3}(?:,\d{3})+|\d+)$/.test(votes))return fallback;
  rows.push(`${name} (${lookup(parties,party)}) · ${votes.replaceAll(',','.')} phiếu`);
 }
 return {localized:true,text:rows.join('\n')};
}

const api={localizeGraph,evidenceExcerpt,country:code=>lookup(countryNames,code),method:code=>lookup(methods,code)};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.AtlasVietnamese=api;
})(globalThis);

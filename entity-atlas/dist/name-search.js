(function(root){
'use strict';
const normalize=value=>String(value??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').replace(/[^\p{L}\p{N}]+/gu,' ').trim();

function oneEdit(a,b){
 if(Math.abs(a.length-b.length)>1)return false;
 let i=0;
 while(i<a.length&&a[i]===b[i])i++;
 if(a.length===b.length)return a.slice(i+1)===b.slice(i+1)||
  (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
 if(a.length<b.length)return a.slice(i)===b.slice(i+1);
 return a.slice(i+1)===b.slice(i);
}

function makeIndex(nodes,names){
 const aliases=new Map();
 for(const [term,ids] of names||[]){
  for(const id of ids){
   if(!aliases.has(id))aliases.set(id,[]);
   aliases.get(id).push(term);
  }
 }
 const entries=nodes.map(node=>{
  const name=normalize(node.name),terms=[...new Set([name,normalize(node.originalName),...(aliases.get(node.id)||[])].filter(Boolean))];
  return {node,terms,words:[...new Set(terms.flatMap(term=>term.split(' ')))]};
 });
 return (value,{allow=()=>true,limit=8,approximate=true}={})=>{
  const q=normalize(value);
  if(q.length<2)return [];
  const scored=[];
  for(const {node,terms,words} of entries){
   if(!allow(node))continue;
   let score;
   if(terms.includes(q))score=0;
   else if(words.includes(q))score=1;
   else if(terms.some(t=>t.startsWith(q)))score=2;
   else if(words.some(w=>w.startsWith(q)))score=3;
   else if(terms.some(t=>t.includes(q)))score=4;
   else if(approximate&&q.length>=4&&(terms.some(t=>oneEdit(q,t))||words.some(w=>oneEdit(q,w))))score=5;
   if(score!=null)scored.push({node,score});
  }
  return scored.sort((a,b)=>a.score-b.score||a.node.name.localeCompare(b.node.name)||a.node.id.localeCompare(b.node.id)).slice(0,limit).map(x=>x.node);
 };
}

function attach(input,results,{find,select,describe}){
 const list=document.createElement('div');
 list.id=input.id+'-suggestions';list.setAttribute('role','listbox');
 results.classList.add('name-suggestions');results.hidden=true;results.replaceChildren(list);
 input.setAttribute('autocomplete','off');
 if(input.tagName!=='TEXTAREA'){
  input.setAttribute('role','combobox');input.setAttribute('aria-expanded','false');
 }
 input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls',list.id);
 let matches=[],active=-1,composing=false;
 const close=()=>{
  results.hidden=true;list.replaceChildren();matches=[];active=-1;
  if(input.tagName!=='TEXTAREA')input.setAttribute('aria-expanded','false');
  input.removeAttribute('aria-activedescendant');
 };
 const choose=index=>{
  const node=matches[index];
  if(!node)return;
  close();
  select(node);
 };
 const refresh=()=>{
  close();
  if(composing)return;
  matches=find().slice(0,8);
  if(!matches.length)return;
  results.hidden=false;
  if(input.tagName!=='TEXTAREA')input.setAttribute('aria-expanded','true');
  matches.forEach((node,index)=>{
   const option=document.createElement('div');
   option.id=list.id+'-'+index;option.setAttribute('role','option');option.setAttribute('aria-selected','false');
   const name=document.createElement('strong'),meta=document.createElement('small');
   name.textContent=node.name;meta.textContent=describe(node);
   option.append(name,meta);
   option.addEventListener('pointerdown',event=>event.preventDefault());
   option.addEventListener('click',()=>choose(index));
   list.append(option);
  });
 };
 input.addEventListener('input',refresh);
 input.addEventListener('focus',refresh);
 input.addEventListener('blur',close);
 input.addEventListener('compositionstart',()=>{composing=true;close()});
 input.addEventListener('compositionend',()=>{composing=false;refresh()});
 input.addEventListener('keydown',event=>{
  if(event.isComposing||composing||event.shiftKey)return;
  if(event.key==='Escape'){close();return}
  if(!matches.length)return;
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
   event.preventDefault();
   active=active<0?(event.key==='ArrowDown'?0:matches.length-1):(active+(event.key==='ArrowDown'?1:-1)+matches.length)%matches.length;
   for(const [index,option] of [...list.children].entries())option.setAttribute('aria-selected',String(index===active));
   input.setAttribute('aria-activedescendant',list.children[active].id);
   list.children[active].scrollIntoView({block:'nearest'});
  }else if(event.key==='Enter'&&(active>=0||input.tagName!=='TEXTAREA')){
   event.preventDefault();event.stopImmediatePropagation();choose(Math.max(0,active));
  }
 },true);
 return {close};
}

const api={normalize,makeIndex,attach};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.NameSearch=api;
})(globalThis);

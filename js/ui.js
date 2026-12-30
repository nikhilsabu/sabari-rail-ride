// The control strip and the straight route line. Hidden selects hold the values; these buttons drive them.
const $=i=>document.getElementById(i),el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON={light:{
  night:'<path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z"/>',
  morning:'<path d="M3 18.5h18M6.5 15a5.5 5.5 0 0 1 11 0M12 6V3M4.6 9.2 6 10.4M19.4 9.2 18 10.4M9.8 5.2 12 3l2.2 2.2"/>',
  noon:'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>',
  monsoon:'<path d="M7 18.5a4.3 4.3 0 0 1-.3-8.6 5.6 5.6 0 0 1 10.8 1.3 3.7 3.7 0 0 1-.4 7.3z"/>',
  dusk:'<path d="M3 18.5h18M6.5 15a5.5 5.5 0 0 1 11 0M4.6 9.2 6 10.4M19.4 9.2 18 10.4M12 3v5M9.8 5.8 12 8l2.2-2.2"/>'},
 surface:{
  2:'<path d="M7 13.5a4 4 0 0 1-.2-8 5.3 5.3 0 0 1 10.2 1.2 3.4 3.4 0 0 1-.2 6.8z"/><path d="m8.2 16.4-1.4 4M12.4 16.4l-1.4 4M16.6 16.4l-1.4 4"/>',
  1:'<path d="M12 3.2c3 3.7 4.6 6.2 4.6 8.4a4.6 4.6 0 0 1-9.2 0c0-2.2 1.6-4.7 4.6-8.4z"/><path d="M4 20.4c1.6-1 3.2-1 4.8 0s3.2 1 4.8 0 3.2-1 4.8 0"/>',
  0:'<path d="M12 3.6c3.6 4.4 5.6 7.4 5.6 10.2a5.6 5.6 0 0 1-11.2 0C6.4 11 8.400 8 12 3.6zM4 4.500l16 15.500"/>'}};
const GROUP={cam:[['Automatic','auto'],['Outside','rear','front','quarter','side','wheels','static','aerial','platform','doors','vendor'],['Inside','cab','ac','inside','window','walk']],journey:[['Journey','cine','real'],['At stations','stops:short','stops:normal','stops:long','stops:none']],quality:[['Quality','auto','light','balanced','high','ultra']]};
const text=(s,v)=>[...s.options].find(o=>o.value===v)?.textContent||'';
const set=(s,v)=>{s.value=v;s.dispatchEvent(new Event('change'));sync()};
const syncs=[];export const sync=()=>syncs.forEach(f=>f());
const keys=(box,sel)=>box.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();e.stopPropagation();const b=[...box.querySelectorAll(sel)],i=b.indexOf(document.activeElement);b[(i+d+b.length)%b.length].focus()});

function segment(id,cap,cls){const s=$(id),d=el('div',cls),h=el('div','cap',`<span>${cap}</span><b></b>`),g=el('div','seg');g.setAttribute('role','radiogroup');g.setAttribute('aria-label',cap);
 for(const o of s.options){const b=el('button','',svg(ICON[id][o.value]));b.type='button';b.title=o.textContent;b.setAttribute('role','radio');b.setAttribute('aria-label',o.textContent);b.dataset.v=o.value;b.onclick=()=>set(s,o.value);g.append(b)}
 keys(g,'button');syncs.push(()=>{if(d._v===s.value)return;d._v=s.value;h.lastChild.textContent=text(s,s.value);for(const b of g.children){const on=b.dataset.v===s.value;b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1}});d.append(h,g);return d}
function menu(id,cap,cls,sm){const s=$(id),d=el('div',cls),b=el('button','pick'+(sm?' sm':'')),m=el('div','menu'+(sm?' right':''));b.type='button';b.setAttribute('aria-haspopup','true');m.setAttribute('role','radiogroup');m.setAttribute('aria-label',cap);
 const open=v=>{m.classList.toggle('open',v);b.setAttribute('aria-expanded',v);if(v)m.querySelector('[aria-checked=true]')?.focus()};open(false);
 for(const [t,...vs]of GROUP[id]){const c=el('div');if(!sm||GROUP[id].length>1)c.append(el('h3','',t));if(GROUP[id].length>1){c.setAttribute('role','radiogroup');c.setAttribute('aria-label',t)}for(const w of vs){const own=w.includes(':'),z=own?$(w.split(':')[0]):s,v=own?w.split(':')[1]:w,q=el('button','',text(z,v));q.type='button';q.setAttribute('role','radio');q.dataset.v=w;q._s=z;q._v=v;q.onclick=()=>{open(false);b.focus();set(z,v)};c.append(q)}m.append(c)}
 if(id==='quality'){const q=el('p','rate');q.id='rate';m.append(q)}
 keys(m,'button');b.onclick=()=>open(!m.classList.contains('open'));addEventListener('pointerdown',e=>{if(!d.contains(e.target))open(false)});d.addEventListener('keydown',e=>{if(e.key==='Escape'){open(false);b.focus()}});
 syncs.push(()=>{const t=text(s,s.value),sig=[...m.querySelectorAll('button')].map(q=>q._s.value).join();if(d._v===sig)return;d._v=sig;b.textContent=t;b.setAttribute('aria-label',cap+': '+t);for(const q of m.querySelectorAll('button'))q.setAttribute('aria-checked',q._v===q._s.value)});
 d.append(el('div','cap',`<span>${cap}</span>`),b,m);return d}

export function buildPanel(){$('panel').append(menu('cam','Camera','pcam'),segment('light','Light','plight'),segment('surface','Weather','pwea'),menu('journey','Journey','pjour',true),menu('quality','Quality','pqual',true));sync();
 // the picture is the point: everything fades after a few quiet seconds and returns with any movement
 let t;const wake=()=>{document.body.classList.remove('still');clearTimeout(t);t=setTimeout(()=>{if(document.querySelector('.menu.open')||!$('jd').hidden||$('hud').matches(':hover')||document.activeElement?.matches?.('#hud :focus-visible'))return wake();document.body.classList.add('still')},7000)};
 for(const n of['pointermove','pointerdown','keydown','focusin','wheel'])addEventListener(n,wake,{passive:true});wake()}

// 14 stations on one straight line, spaced as they are along the track
export function buildLine(stations,start,end,go){const L=$('line'),f=s=>(s-start)/(end-start)*100,gone=el('div','gone'),tr=el('div','train');L.append(el('div','rail'),gone);
 const B=stations.map((s,i)=>{const b=el('button',i&&i<stations.length-1?'':'end',`<i></i><span>${s.name}</span>`);b.type='button';b.style.left=f(s.s)+'%';b.setAttribute('aria-label','Go to '+s.name);b.onclick=()=>{b.blur();go(i)};L.append(b);return b});L.append(tr);let last=-1;
 return(s,next)=>{const p=Math.max(0,Math.min(100,f(s)));gone.style.width=p+'%';tr.style.left=p+'%';if(next!==last){last=next;B.forEach((b,i)=>{b.classList.toggle('next',i===next);b.classList.toggle('past',stations[i].s<s)});
  const n=B[next].offsetLeft,w=L.clientWidth;B[0].classList.toggle('end',next===0||n>150);B[13].classList.toggle('end',next===13||w-n>150)}}}

import{J as c,cR as p,cS as m,b2 as u,z as b,cv as f,a0 as $,b1 as h,cu as v,b3 as w,b4 as L,cT as y,b5 as x}from"./index-VQOCqJze.js";import{l as E,i as P,a as j}from"./language-BPZDkeUq.js";import"./course-DPzgwVgJ.js";import"./book-s_LVYi7B.js";import"./paper-DRstfjmk.js";import"./story-CzLVOywc.js";import"./instruments-DVUFdK4z.js";import"./items-CBCh7cOT.js";function d(n,r){const{lang:i}=c(),g=p(i),t=E[m(i)],l=u().slice();document.documentElement.lang=g;const a=b(`<section class="lt-wrap">
    <header><h2>${t.title}</h2>${f()}</header>
    <div class="lt-triptych">${[0,1,2].map(e=>P(e,1,!0)).join("")}</div>
    <strong>${i==="en-GB"?"England · Years 3–6":i==="en-US"?"Massachusetts · Grades 4–8":t.region}</strong>
    <p>${t.invitation}</p>
    ${l.map((e,s)=>`<button data-reader="${s}" class="lt-gold">${$(h(e))} · ${t.resume}</button>`).join("")}
    <button id="reader-new" class="${l.length?"lt-mint":"lt-gold"}">${l.length?t.add:t.start}</button>
    <button id="reader-leave" class="lt-night">${t.leave}</button>
    </section>`,"lt-screen","moon");a.lang=g,v(a,()=>d(n,r)),a.onkeydown=e=>{e.stopPropagation(),e.key==="Escape"&&!e.repeat&&r()},a.onclick=async e=>{const s=e.target.closest("[data-reader], #reader-new, #reader-leave");if(!s||!a.isConnected)return;if(s.id==="reader-leave")return r();const o=l[s.dataset.reader];if(o){if(await w(c().nextLanguage||o.lang),!a.isConnected)return;if(!u().includes(o))return d(n,r)}n.profile=o?L(o.id):y(),x(c().lang),j(n,()=>d(n,r))}}export{d as library};

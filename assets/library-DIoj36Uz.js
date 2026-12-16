import{E as c,cS as p,cT as m,b1 as u,x as b,cw as f,b2 as $,b0 as h,cy as w,b3 as v,b4 as y,cU as L,b5 as x}from"./index-DpWutAj-.js";import{l as E,i as P,a as j}from"./language-mFNobK3O.js";import"./course-BlSt6Bx1.js";import"./book-Ra7zj5ZV.js";import"./paper-aFjbpmdG.js";import"./story-BltABh9e.js";import"./instruments-DVUFdK4z.js";import"./items-CBCh7cOT.js";function d(n,r){const{lang:i}=c(),g=p(i),t=E[m(i)],l=u().slice();document.documentElement.lang=g;const a=b(`<section class="lt-wrap">
    <header><h2>${t.title}</h2>${f()}</header>
    <div class="lt-triptych">${[0,1,2].map(e=>P(e,1,!0)).join("")}</div>
    <strong>${i==="en-GB"?"England · Years 3–6":i==="en-US"?"Massachusetts · Grades 4–8":t.region}</strong>
    <p>${t.invitation}</p>
    ${l.map((e,s)=>`<button data-reader="${s}" class="lt-gold">${$(h(e))} · ${t.resume}</button>`).join("")}
    <button id="reader-new" class="${l.length?"lt-mint":"lt-gold"}">${l.length?t.add:t.start}</button>
    <button id="reader-leave" class="lt-night">${t.leave}</button>
    </section>`,"lt-screen","moon");a.lang=g,w(a,()=>d(n,r)),a.onkeydown=e=>{e.stopPropagation(),e.key==="Escape"&&!e.repeat&&r()},a.onclick=async e=>{const s=e.target.closest("[data-reader], #reader-new, #reader-leave");if(!s||!a.isConnected)return;if(s.id==="reader-leave")return r();const o=l[s.dataset.reader];if(o){if(await v(c().nextLanguage||o.lang),!a.isConnected)return;if(!u().includes(o))return d(n,r)}n.profile=o?y(o.id):L(),x(c().lang),j(n,()=>d(n,r))}}export{d as library};

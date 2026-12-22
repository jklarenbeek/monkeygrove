import{L as d,c$ as p,d0 as m,b7 as u,I as $,cF as b,a1 as f,E as h,cH as L,b8 as v,b9 as w,d1 as y,ba as E}from"./index-K8qKhi-Z.js";import{l as x,i as P,a as j}from"./language-CA1KFOMB.js";import"./course-C-xC_RpM.js";import"./book-B973i65s.js";import"./paper-BJE7tV1_.js";import"./openings-DsYI58B1.js";import"./story-BggWAEHR.js";import"./instruments-DVUFdK4z.js";import"./items-CBCh7cOT.js";function c(r,n){const{lang:i}=d(),g=p(i),t=x[m(i)],l=u().slice();document.documentElement.lang=g;const a=$(`<section class="lt-wrap">
    <header><h2>${t.title}</h2>${b()}</header>
    <div class="lt-triptych">${[0,1,2].map(e=>P(e,1,!0)).join("")}</div>
    <strong>${i==="en-GB"?"England · Years 3–6":i==="en-US"?"Massachusetts · Grades 4–8":t.region}</strong>
    <p>${t.invitation}</p>
    ${l.map((e,s)=>`<button data-reader="${s}" class="lt-gold">${f(h(e))} · ${t.resume}</button>`).join("")}
    <button id="reader-new" class="${l.length?"lt-mint":"lt-gold"}">${l.length?t.add:t.start}</button>
    <button id="reader-leave" class="lt-night">${t.leave}</button>
    </section>`,"lt-screen","moon");a.lang=g,L(a,()=>c(r,n)),a.onkeydown=e=>{e.stopPropagation(),e.key==="Escape"&&!e.repeat&&n()},a.onclick=async e=>{const s=e.target.closest("[data-reader], #reader-new, #reader-leave");if(!s||!a.isConnected)return;if(s.id==="reader-leave")return n();const o=l[s.dataset.reader];if(o){if(await v(d().nextLanguage||o.lang),!a.isConnected)return;if(!u().includes(o))return c(r,n)}r.profile=o?w(o.id):y(),E(d().lang),j(r,()=>c(r,n))}}export{c as library};

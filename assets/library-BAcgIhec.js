import{K as c,cZ as p,c_ as m,b4 as u,E as b,cD as $,b5 as f,b3 as h,cF as v,b6 as w,b7 as L,c$ as y,b8 as E}from"./index-BDS4TRvZ.js";import{l as x,i as P,a as j}from"./language-BGXXZwTP.js";import"./course-CCW2RsF2.js";import"./book-THBWttkv.js";import"./paper-yicpBe8e.js";import"./story-YdELp8iy.js";import"./instruments-DVUFdK4z.js";import"./items-CBCh7cOT.js";function d(n,r){const{lang:i}=c(),g=p(i),t=x[m(i)],l=u().slice();document.documentElement.lang=g;const a=b(`<section class="lt-wrap">
    <header><h2>${t.title}</h2>${$()}</header>
    <div class="lt-triptych">${[0,1,2].map(e=>P(e,1,!0)).join("")}</div>
    <strong>${i==="en-GB"?"England · Years 3–6":i==="en-US"?"Massachusetts · Grades 4–8":t.region}</strong>
    <p>${t.invitation}</p>
    ${l.map((e,s)=>`<button data-reader="${s}" class="lt-gold">${f(h(e))} · ${t.resume}</button>`).join("")}
    <button id="reader-new" class="${l.length?"lt-mint":"lt-gold"}">${l.length?t.add:t.start}</button>
    <button id="reader-leave" class="lt-night">${t.leave}</button>
    </section>`,"lt-screen","moon");a.lang=g,v(a,()=>d(n,r)),a.onkeydown=e=>{e.stopPropagation(),e.key==="Escape"&&!e.repeat&&r()},a.onclick=async e=>{const s=e.target.closest("[data-reader], #reader-new, #reader-leave");if(!s||!a.isConnected)return;if(s.id==="reader-leave")return r();const o=l[s.dataset.reader];if(o){if(await w(c().nextLanguage||o.lang),!a.isConnected)return;if(!u().includes(o))return d(n,r)}n.profile=o?L(o.id):y(),E(c().lang),j(n,()=>d(n,r))}}export{d as library};

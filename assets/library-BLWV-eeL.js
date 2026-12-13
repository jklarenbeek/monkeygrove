import{K as c,b$ as p,c0 as m,ap as u,E as $,c1 as f,a1 as b,aq as h,c2 as v,ar as w,as as L,c3 as y,at as x}from"./index-D4jHC4dR.js";import{l as E,i as P,a as j}from"./language-ChyZghpE.js";import"./story-DZn-pQ78.js";import"./instruments-DVUFdK4z.js";import"./paper-zr3P4CKM.js";import"./items-CBCh7cOT.js";function d(r,n){const{lang:l}=c(),g=p(l),a=E[m(l)],i=u().slice();document.documentElement.lang=g;const t=$(`<section class="lt-wrap">
    <header><h2>${a.title}</h2>${f()}</header>
    <div class="lt-triptych">${[0,1,2].map(e=>P(e,1,!0)).join("")}</div>
    <strong>${l==="en-US"?"Massachusetts · Grades 4–8":a.region}</strong>
    <p>${a.invitation}</p>
    ${i.map((e,s)=>`<button data-reader="${s}" class="lt-gold">${b(h(e))} · ${a.resume}</button>`).join("")}
    <button id="reader-new" class="${i.length?"lt-mint":"lt-gold"}">${i.length?a.add:a.start}</button>
    <button id="reader-leave" class="lt-night">${a.leave}</button>
    </section>`,"lt-screen","moon");t.lang=g,v(t,()=>d(r,n)),t.onkeydown=e=>{e.stopPropagation(),e.key==="Escape"&&!e.repeat&&n()},t.onclick=async e=>{const s=e.target.closest("[data-reader], #reader-new, #reader-leave");if(!s||!t.isConnected)return;if(s.id==="reader-leave")return n();const o=i[s.dataset.reader];if(o){if(await w(c().nextLanguage||o.lang),!t.isConnected)return;if(!u().includes(o))return d(r,n)}r.profile=o?L(o.id):y(),x(c().lang),j(r,()=>d(r,n))}}export{d as library};

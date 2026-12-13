import{K as d,bP as p,bQ as m,a7 as u,E as b,bR as f,a8 as $,a9 as h,bS as v,ac as w,ad as L,bT as y,ae as P}from"./index-RzKCSRZi.js";import{l as x,i as E,a as j}from"./language-D7rH5VHg.js";import"./story-QhAMgBvg.js";import"./instruments-DVUFdK4z.js";import"./paper-C_pyjt9l.js";import"./items-CBCh7cOT.js";function c(n,r){const{lang:l}=d(),g=p(l),a=x[m(l)],i=u().slice();document.documentElement.lang=g;const t=b(`<section class="lt-wrap">
    <header><h2>${a.title}</h2>${f()}</header>
    <div class="lt-triptych">${[0,1,2].map(e=>E(e,1,!0)).join("")}</div>
    <strong>${l==="en-US"?"Massachusetts · Grades 4–8":a.region}</strong>
    <p>${a.invitation}</p>
    ${i.map((e,s)=>`<button data-reader="${s}" class="lt-gold">${$(h(e))} · ${a.resume}</button>`).join("")}
    <button id="reader-new" class="${i.length?"lt-mint":"lt-gold"}">${i.length?a.add:a.start}</button>
    <button id="reader-leave" class="lt-night">${a.leave}</button>
    </section>`,"lt-screen","moon");t.lang=g,v(t,()=>c(n,r)),t.onkeydown=e=>{e.stopPropagation(),e.key==="Escape"&&!e.repeat&&r()},t.onclick=async e=>{const s=e.target.closest("[data-reader], #reader-new, #reader-leave");if(!s||!t.isConnected)return;if(s.id==="reader-leave")return r();const o=i[s.dataset.reader];if(o){if(await w(d().nextLanguage||o.lang),!t.isConnected)return;if(!u().includes(o))return c(n,r)}n.profile=o?L(o.id):y(),P(d().lang),j(n,()=>c(n,r))}}export{c as library};

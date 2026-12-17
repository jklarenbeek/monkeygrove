import{L as d,c_ as p,c$ as m,b6 as u,I as $,cE as b,a1 as f,E as h,cG as L,b7 as v,b8 as w,d0 as y,b9 as E}from"./index-JiUbUvTR.js";import{l as x,i as P,a as G}from"./language-DeA0n8UD.js";import"./course-Xxj6nufS.js";import"./book-ChgB374q.js";import"./paper-BA1fylm1.js";import"./openings-CmoRl8xu.js";import"./story-DA-auFsD.js";import"./instruments-DVUFdK4z.js";import"./items-CBCh7cOT.js";function c(r,n){const{lang:i}=d(),g=p(i),t=x[m(i)],l=u().slice();document.documentElement.lang=g;const a=$(`<section class="lt-wrap">
    <header><h2>${t.title}</h2>${b()}</header>
    <div class="lt-triptych">${[0,1,2].map(e=>P(e,1,!0)).join("")}</div>
    <strong>${i==="en-GB"?"England · Years 3–6":i==="en-US"?"Massachusetts · Grades 4–8":t.region}</strong>
    <p>${t.invitation}</p>
    ${l.map((e,s)=>`<button data-reader="${s}" class="lt-gold">${f(h(e))} · ${t.resume}</button>`).join("")}
    <button id="reader-new" class="${l.length?"lt-mint":"lt-gold"}">${l.length?t.add:t.start}</button>
    <button id="reader-leave" class="lt-night">${t.leave}</button>
    </section>`,"lt-screen","moon");a.lang=g,L(a,()=>c(r,n)),a.onkeydown=e=>{e.stopPropagation(),e.key==="Escape"&&!e.repeat&&n()},a.onclick=async e=>{const s=e.target.closest("[data-reader], #reader-new, #reader-leave");if(!s||!a.isConnected)return;if(s.id==="reader-leave")return n();const o=l[s.dataset.reader];if(o){if(await v(d().nextLanguage||o.lang),!a.isConnected)return;if(!u().includes(o))return c(r,n)}r.profile=o?w(o.id):y(),E(d().lang),G(r,()=>c(r,n))}}export{c as library};

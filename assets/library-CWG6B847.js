import{K as c,cw as p,cx as m,b4 as u,E as b,cy as f,a1 as $,b3 as h,cz as w,b5 as v,b6 as y,cA as L,b7 as x}from"./index-HJc8uj2q.js";import{l as E,i as P,a as j}from"./language-CoOKdmJN.js";import"./course-w0TqkWfw.js";import"./book-CUZ-iCjD.js";import"./paper-DNpr2KHS.js";import"./story-NP-jL8OU.js";import"./instruments-DVUFdK4z.js";import"./items-CBCh7cOT.js";function d(n,r){const{lang:i}=c(),g=p(i),t=E[m(i)],l=u().slice();document.documentElement.lang=g;const a=b(`<section class="lt-wrap">
    <header><h2>${t.title}</h2>${f()}</header>
    <div class="lt-triptych">${[0,1,2].map(e=>P(e,1,!0)).join("")}</div>
    <strong>${i==="en-GB"?"England · Years 3–6":i==="en-US"?"Massachusetts · Grades 4–8":t.region}</strong>
    <p>${t.invitation}</p>
    ${l.map((e,s)=>`<button data-reader="${s}" class="lt-gold">${$(h(e))} · ${t.resume}</button>`).join("")}
    <button id="reader-new" class="${l.length?"lt-mint":"lt-gold"}">${l.length?t.add:t.start}</button>
    <button id="reader-leave" class="lt-night">${t.leave}</button>
    </section>`,"lt-screen","moon");a.lang=g,w(a,()=>d(n,r)),a.onkeydown=e=>{e.stopPropagation(),e.key==="Escape"&&!e.repeat&&r()},a.onclick=async e=>{const s=e.target.closest("[data-reader], #reader-new, #reader-leave");if(!s||!a.isConnected)return;if(s.id==="reader-leave")return r();const o=l[s.dataset.reader];if(o){if(await v(c().nextLanguage||o.lang),!a.isConnected)return;if(!u().includes(o))return d(n,r)}n.profile=o?y(o.id):L(),x(c().lang),j(n,()=>d(n,r))}}export{d as library};

import{a3 as d,y as p,a4 as g,J as o,a7 as h,bG as m,p as f,a8 as b}from"./index-D6gLkuEY.js";import{i as y,l as E}from"./language-DYKVQ9pb.js";import"./story-BNxuB_Z-.js";import"./instruments-DVUFdK4z.js";import"./paper-BKDGUu7i.js";import"./items-CBCh7cOT.js";function c(s,a){const n=d().slice();document.documentElement.lang="de-DE";const r=p(`<section class="lt-wrap">
    <header><h2>Die Bücherinsel</h2></header>
    <div class="lt-triptych">${[0,1,2].map(e=>y(e,1,!0)).join("")}</div>
    <strong>Deutsch · Bayern · Klasse 3 bis 7</strong>
    <p>Drei Bücher, drei Gäste und eine Tür, die in deine Tasche passt. Wer liest heute?</p>
    ${n.map((e,t)=>`<button data-reader="${t}" class="lt-gold">${g(e.name)} · Weiterlesen</button>`).join("")}
    <button id="de-new" class="${n.length?"lt-mint":"lt-gold"}">${n.length?"+ Neues Profil":"Abenteuer beginnen"}</button>
    <button id="de-leave" class="lt-night">Zum Inselspiel · Englisch / Niederländisch</button>
    </section>`,"lt-screen","moon");r.lang="de-DE";const l=()=>{o().germanLibrary=!1,f(),b(o().lang),a()};r.onkeydown=e=>{e.stopPropagation(),e.key==="Escape"&&!e.repeat&&l()},r.onclick=e=>{const t=e.target.closest("button");if(!t||!r.isConnected)return;if(t.id==="de-leave")return l();const i=n[t.dataset.reader];if(i&&!d().includes(i))return c(s,a);o().germanLibrary=!0,s.profile=i?h(i.id):m(u=>"Lesefuchs "+u),E(s,()=>c(s,a),!1,!0)}}export{c as library};

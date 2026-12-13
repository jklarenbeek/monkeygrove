import{s as e}from"./paper-8V5oJ1_F.js";import{bG as u,bH as g,bI as o}from"./index-Bh5ngc99.js";import{S as m}from"./items-CBCh7cOT.js";function y(s){const{courses:n}=u(s);return g.filter(a=>n[a.id]?.log.length).map(a=>f(a,n[a.id])).join("")}function f(s,{skills:n,books:a,log:l}){const i=s===o?e("Nederlands","Dutch"):e("Engels · Nieuw-Zeeland","New Zealand English"),c=s===o?e("Laatste oefengroep","Last practice group"):e("Laatste oefenjaar","Last practice year"),p=a.filter(t=>t.last).length,d=Object.entries(n).filter(([,t])=>t.n).map(([t,r])=>`<p><b>${e(...m[t])}</b> · ${r.solo} ${e("zelfstandig","independent")} · ${r.n-r.solo} ${e("met hulp","assisted")}</p>`);return`<section class="card family-summary" data-course="${s.id}">
    <h3>${i} · ${p}/3 ${e("verhalen","stories")}</h3>
    <p>${c} ${l.at(-1).grade}</p>
    <details><summary class="btn soft">${e("Taal per vaardigheid","Language by skill")}</summary>
    ${d.join("")}
    <p>${e("Elk afgerond raadsel telt één keer. Een hint of herkansing telt als hulp. Deze oefengegevens geven geen schooladvies.","Each completed puzzle counts once. Hints and retries count as help. These are practice results only.")}</p>
    </details></section>`}export{y as languageReport};

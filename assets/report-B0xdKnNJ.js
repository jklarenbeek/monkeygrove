import{s as e}from"./paper-DaGjHzt4.js";import{bG as g,bH as h,bI as l,bJ as o}from"./index-O3e-6L8n.js";import{S as m}from"./items-CBCh7cOT.js";function y(a){const{courses:n}=g(a);return h.filter(s=>n[s.id]?.log.length).map(s=>f(s,n[s.id])).join("")}function f(a,{skills:n,books:s,log:i}){const c=a===l?e("Nederlands","Dutch"):a===o?e("Amerikaans Engels · Massachusetts","US English · Massachusetts"):e("Engels · Nieuw-Zeeland","New Zealand English"),p=a===l?e("Laatste oefengroep","Last practice group"):a===o?e("Laatste oefenklas","Last practice grade"):e("Laatste oefenjaar","Last practice year"),d=s.filter(t=>t.last).length,u=Object.entries(n).filter(([,t])=>t.n).map(([t,r])=>`<p><b>${e(...m[t])}</b> · ${r.solo} ${e("zelfstandig","independent")} · ${r.n-r.solo} ${e("met hulp","assisted")}</p>`);return`<section class="card family-summary" data-course="${a.id}">
    <h3>${c} · ${d}/3 ${e("verhalen","stories")}</h3>
    <p>${p} ${i.at(-1).grade}</p>
    <details><summary class="btn soft">${e("Taal per vaardigheid","Language by skill")}</summary>
    ${u.join("")}
    <p>${e("Elk afgerond raadsel telt één keer. Een hint of herkansing telt als hulp. Deze oefengegevens geven geen schooladvies.","Each completed puzzle counts once. Hints and retries count as help. These are practice results only.")}</p>
    </details></section>`}export{y as languageReport};

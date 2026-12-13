import{s as e}from"./paper--8hb2vWE.js";import{bF as p}from"./index-DN2tUMn5.js";import{S as c}from"./items-B8daG7m3.js";function m(n){const{skills:o,books:r,log:a}=p(n);if(!a.length)return"";const l=r.filter(s=>s.last).length,i=Object.entries(o).filter(([,s])=>s.n).map(([s,t])=>`<p><b>${e(...c[s])}</b> · ${t.solo} ${e("zelfstandig","independent")} · ${t.n-t.solo} ${e("met hulp","assisted")}</p>`);return`<section class="card family-summary">
    <h3>${e("Nederlands","Dutch")} · ${l}/3 ${e("verhalen","stories")}</h3>
    <p>${e("Laatste oefengroep","Last practice group")} ${a.at(-1).grade}</p>
    <details><summary class="btn soft">${e("Taal per vaardigheid","Language by skill")}</summary>
    ${i.join("")}
    <p>${e("Elk afgerond raadsel telt één keer. Een hint of herkansing telt als hulp. Deze oefengegevens geven geen schooladvies.","Each completed puzzle counts once. Hints and retries count as help. These are practice results only.")}</p>
    </details></section>`}export{m as languageReport};

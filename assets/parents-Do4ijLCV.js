const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/voyage-D30Fp1kw.js","assets/index-ougw6YH1.js","assets/index-CyFXxnhV.css","assets/course-C66kbOrY.js","assets/book-BeKKxxCn.js","assets/paper-BeqNLTVo.js","assets/written-prompt-Bmf6avGU.js","assets/voyage-B1jVmyPT.css","assets/report-F5h-BEAj.js","assets/items-CBCh7cOT.js"])))=>i.map(i=>d[i]);
import{bo as P,cC as M,bj as O,N as H,K as D,f as t,E as w,b$ as S,a1 as e,R as f,cD as z,b3 as k,_ as E,bp as A,l as F,cE as G,J as R,U as T,cF as B,cr as V,cG as W,cH as J}from"./index-ougw6YH1.js";import{y as Z,s as g,t as C}from"./school-BxXoltD3.js";import{m as j,b as U}from"./business-labels-CgEzJ4aM.js";function Q(s){const a=P(s.expeditions),n=Object.values(a.rows),r=(...d)=>H(D().lang,...d),i=s.curriculum?.packId&&s.curriculum.packId!=="NL_PO"?[r("Basis","Core"),r("Extra","Stretch")]:["1F","1S"],{stars:c,solo:l}=s.groveLand||{},o=Number.isSafeInteger(c)&&c>0&&Number.isSafeInteger(l)&&l>=0&&l<=c?`<section class="card"><h3>${r("Brugklas","Secondary school")}</h3>
      <p>${r("Zelfstandig / afgerond","Independent / finished")} · ${l} / ${c}</p>
      <p>${r("Na een tip of verbetering telt de opgave als geholpen.","A hint or correction counts as help.")}</p></section>`:"";if(!n.length)return o;const p=r(["vraag begrijpen","aanpak","uitrekenen","uitleg"],["understanding","planning","calculation","explaining"]),$=Object.entries(M).map(([d,v])=>{const u=[!1,!0].map(h=>{const m=n.filter(b=>b.hard===h&&b.domain===d),x=b=>m.reduce((N,K)=>N+K[b],0);return`<td>${m.length?x("solo")+" / "+x("done"):"—"}</td>`});return`<tr><th scope="row">${r(...v)}</th>${u.join("")}</tr>`}).join(""),y=n.map(d=>{const v=p.flatMap((u,h)=>d.support[h]?[u+" × "+d.support[h]]:[]);return`<p>${r(...O[d.role])} · ${Z(s.curriculum,d.grade)} · ${i[d.hard?1:0]} · ${d.solo} / ${d.done}
      ${v.length?"<br>"+r("Hulp bij ","Help with ")+v.join(", "):""}</p>`});return`<section class="card ex-report"><h3>${r("Expedities","Expeditions")}</h3>
    <p>${r("Zelfstandig / afgerond. Een tip of verbetering telt als hulp. Voorlezen mag altijd. Dit is oefening, geen toetsuitslag.","Independent / finished. A hint or correction counts as help. Listening is always allowed. These are practice results, not a test score.")}</p>
    <table style="width:100%;text-align:left"><thead><tr><th>${r("Domein","Domain")}</th><th>${i[0]}</th><th>${i[1]}</th></tr></thead>
    <tbody>${$}</tbody></table>
    <details><summary>${r("Hulp per avontuur","Help by adventure")}</summary>${y.join("")}</details></section>${o}`}function X(){const s=J();return s.length?`<div class="card">
    <h3>✨ ${t("parents.wonders")}</h3>
    ${s.map(a=>`
      <div style="margin-bottom:10px">
        <div style="font-weight:800">${t(a.titleKey)}</div>
        <div style="font-size:14px;line-height:1.5;color:var(--ink-soft)">${t(a.bodyKey)}</div>
      </div>`).join("")}
  </div>`:""}function Y(s){return s.titleKey===s.countryKey?t(s.titleKey):`${s.countryKey?t(s.countryKey):s.countryCode||s.id} - ${t(s.titleKey)}`}const L=()=>`<button class="btn soft" id="vz-family">📊 ${t("voyage.family")}</button>`;function q(s,a,n){s.querySelector("#vz-family").onclick=async()=>{const r=()=>s.isConnected;return(await F(E(()=>import("./voyage-D30Fp1kw.js").then(c=>c.v),__vite__mapDeps([0,1,2,3,4,5,6,7])),r))?.voyage(a,n,r,!0)}}function pt({profiles:s=[],onChoose:a,onBack:n}){const r=w(`
    ${S()}
    <h2>${e(t("parents.choose_child"))}</h2>
    ${L()}
    ${s.length?`
      <div class="card parent-picker-card">
        <div class="tile-grid parent-profile-grid">
          ${s.map(i=>{const c=i.avatar?.creature||i.avatar?.pet||i.pets?.[0]||"bunny",l=z[c]||"🐵",o=i.curriculum?.packId?f(i.curriculum.packId):null,p=o?_(o,i.curriculum):null,$=o&&p?g(o,p):"";return`
              <button class="tile parent-profile-tile" data-parent-profile="${e(i.id)}">
                <span class="t-icon">${l}</span>
                <span class="t-name">${e(k(i))}</span>
                ${$?`<span class="t-price">${e($)}</span>`:""}
              </button>`}).join("")}
        </div>
      </div>`:`<div class="card parent-picker-card"><p>${e(t("parents.no_profiles"))}</p></div>`}
  `);r.querySelector("#scr-back").addEventListener("click",n),q(r,null,n),r.querySelectorAll("[data-parent-profile]").forEach(i=>{i.addEventListener("click",()=>a?.(i.dataset.parentProfile))})}function _(s,a){return A(a)}function tt(s,a){if(!s?.curriculum||!a)return"";const n=f(s.curriculum.packId),r=_(n,s.curriculum),i=s.curriculum.checkup,c=R(s.curriculum),l=n.stages.find(o=>o.id===r)?.skills;return`
    <div class="card">
      <h3>${e(t("parents.curriculum"))}</h3>
      <div class="curriculum-meta">
        ${n.locale?"":`<div class="chip">${e(t("parents.country"))}: ${e(n.countryKey?t(n.countryKey):n.countryCode||n.id)}</div>`}
        <div class="chip">${e(t("parents.curriculum_pack"))}: ${e(t(n.titleKey))}</div>
        ${s.curriculum.birthDate?`<div class="chip">${e(t("parents.birthday"))}: ${e(s.curriculum.birthDate)}</div>`:""}
        <div class="chip">${e(t("parents.stage"))}: ${e(g(n,r))}</div>
        ${s.curriculum.groep?`<div class="chip">${e(t("parents.groep"))}: ${e(g(n,"grade_"+s.curriculum.groep))}</div>`:""}
        ${c?`<div class="chip">${e(t("parents.level"))}: ≈ ${e(n.locale?g(n,"grade_"+c.grade)+(c.top?"+":""):c.label)}</div>`:""}
        ${i?.completed&&i.on?`<div class="chip">${e(t("parents.last_check"))}: ${e(i.on)}</div>`:""}
      </div>
      ${l?`<p class="parent-note"><strong>${t("math.topics")}</strong> · ${l.map(o=>e(C(n,r,o))).join(" · ")}</p>`:""}
      ${i?.misconceptions?.length?`
      <div class="parent-note">${e(t("parents.misconceptions"))}</div>
      <div class="curriculum-objectives">
        ${i.misconceptions.map(o=>`<span class="curriculum-pill partial">${e(t(`misconception.${o}`))}</span>`).join("")}
      </div>`:""}
    </div>`}function et(s,a,n=null,r=null){if(!s?.curriculum||!a)return"";const i=f(s.curriculum.packId),c=B(i.id,a,{business:n,stage:r}),l=Object.values(c.domains).filter(o=>o.total>0);return l.length?`
    <div class="card">
      <h3>${e(t("parents.coverage"))}</h3>
      <div class="parent-note">${e(t("parents.coverage_intro"))}</div>
      ${l.map(o=>`
        <div class="curriculum-domain">
          <div class="skill-row">
            <div class="s-name">${e(t(o.labelKey))}</div>
            <div class="s-bar"><div class="s-fill" style="width:${Math.round(o.covered/Math.max(1,o.total)*100)}%"></div></div>
            <div class="curriculum-count">${o.covered}/${o.total}</div>
          </div>
          <div class="curriculum-objectives">
            ${o.objectives.map(p=>`<span class="curriculum-pill ${p.coverage}">${e(t(p.titleKey))} · ${e(t(`parents.${p.coverage}`))}</span>`).join("")}
          </div>
        </div>
      `).join("")}
    </div>`:""}function st(s){if(!s?.curriculum)return"";const a=f(s.curriculum.packId),n=T(),r=_(a,s.curriculum),i=s.curriculum.strictness||"soft",c=!!s.memory?.enabled;return`
    <div class="card">
      <h3>${e(t("parents.settings_title"))}</h3>
      <div class="parent-note">${e(t("parents.settings_intro"))} ${e(t("math.hint"))}</div>
      <div class="curriculum-controls">
        <label>
          <span>${e(t("parents.curriculum_pack"))}</span>
          <select data-pack>
            ${n.map(l=>`<option value="${e(l.id)}" ${l.id===a.id?"selected":""}>${e(Y(l))}</option>`).join("")}
          </select>
        </label>
        <label>
          <span>${e(t("parents.birthday"))}</span>
          <input type="date" data-birth-date value="${e(s.curriculum.birthDate||"")}">
        </label>
        <label>
          <span>${e(t("parents.stage"))}</span>
          <select data-stage>
            ${r?"":'<option value="" selected disabled>—</option>'}
            ${a.stages.map(l=>`<option value="${e(l.id)}" ${l.id===r?"selected":""}>${e(g(a,l.id))}</option>`).join("")}
          </select>
        </label>
        <label>
          <span>${e(t("parents.strictness"))}</span>
          <select data-strictness>
            <option value="soft" ${i==="soft"?"selected":""}>${e(t("parents.strictness_soft"))}</option>
            <option value="strict" ${i==="strict"?"selected":""}>${e(t("parents.strictness_strict"))}</option>
          </select>
        </label>
        <label>
          <span>${e(t("parents.memory"))}</span>
          <select data-memory>
            <option value="on" ${c?"selected":""}>${e(t("parents.memory_on"))}</option>
            <option value="off" ${c?"":"selected"}>${e(t("parents.memory_off"))}</option>
          </select>
        </label>
      </div>
      <div class="parent-note">${e(t("parents.memory_hint"))}</div>
      <div class="menu-row" style="justify-content:flex-start">
        ${s.flags?.checkupRequested?`<div class="chip">✓ ${e(t("parents.check_requested"))}</div>`:`<button class="btn soft" data-request-checkup>${e(t("parents.request_check"))}</button>`}
      </div>
    </div>`}function at(s,a){if(!s)return"";const n=Object.entries(s.modes||{}),i=Object.entries(s.shops||{}).map(([c,l])=>`
    <div class="skill-row">
      <div class="s-name">${e(t("business.zone."+c))}</div>
      <div style="font-size:12px;color:var(--ink-soft);min-width:150px;text-align:right">
        ${e(t("business.orders_served",{n:l.ordersServed||0}))} · ${e(j(l.profitCents))}
      </div>
    </div>`).join("");return`
    <div class="card">
      <h3>${e(t("parents.business"))}</h3>
      <div class="curriculum-meta">
        <div class="chip">${e(t("business.orders_served",{n:s.ordersServed||0}))}</div>
        <div class="chip">${e(t("business.profit"))}: ${e(j(s.profitCents))}</div>
      </div>
      ${i}
      <div class="curriculum-objectives">
        ${n.map(([c,l])=>{const o=l?.coverage||"partial",p=U(c,a)||t("parents.business");return`<span class="curriculum-pill ${e(o)}">${e(p)} · ${e(t(`parents.${o}`))}</span>`}).join("")}
      </div>
    </div>`}function nt(s){if(!s)return"";const a=Object.entries(s.modes||{});return a.some(([,n])=>(n.attempts||0)>0)?`
    <div class="card">
      <h3>${e(t("parents.stage_practice"))}</h3>
      <div class="curriculum-objectives">
        ${a.map(([n,r])=>{const i=r?.coverage||"playable",c=t(V[n]?.titleKey||"stage.songs");return`<span class="curriculum-pill ${e(i)}">${e(c)} · ${e(t(`parents.${i}`))}</span>`}).join("")}
      </div>
    </div>`:""}function rt(s){const a=W(s);if(!a.anchorsAdopted&&!a.walksBuilt)return"";const n=i=>i==null?"—":`${Math.round(i*100)}%`,r=(i,c,l)=>`
    <div class="skill-row">
      <div class="s-name">${e(t(i))}</div>
      <div class="s-bar"><div class="s-fill" style="width:${Math.round((c||0)*100)}%"></div></div>
      <div style="font-size:12px;color:var(--ink-soft);min-width:110px;text-align:right">${n(c)} · ${e(t("parents.attempts",{n:l}))}</div>
    </div>`;return`
    <div class="card">
      <h3>🧠 ${e(t("parents.memory"))}</h3>
      <div class="curriculum-meta">
        <div class="chip">${e(t("parents.memory_anchors",{n:a.anchorsAdopted}))}</div>
        <div class="chip">${e(t("parents.memory_walks",{n:a.walksBuilt}))}</div>
        ${a.bestWalkStreak?`<div class="chip">${e(t("parents.memory_streak",{n:a.bestWalkStreak}))}</div>`:""}
      </div>
      <div class="tagline" style="color:var(--ink-soft);text-shadow:none;margin-bottom:6px">${e(t("parents.memory_recall"))}</div>
      ${r("parents.memory_anchored",a.anchoredRate,a.anchoredN)}
      ${r("parents.memory_unanchored",a.unanchoredRate,a.unanchoredN)}
      ${a.memFirstN||a.modelFirstN?`
        <div class="tagline" style="color:var(--ink-soft);text-shadow:none;margin:10px 0 6px">${e(t("parents.memory_ab"))}</div>
        ${r("parents.memory_memfirst",a.memFirstRate,a.memFirstN)}
        ${r("parents.memory_modelfirst",a.modelFirstRate,a.modelFirstN)}`:""}
      ${a.probeCount?`
        <div class="tagline" style="color:var(--ink-soft);text-shadow:none;margin:10px 0 6px">${e(t("parents.memory_probe"))}</div>
        <div class="curriculum-meta">
          ${a.probePre!=null?`<div class="chip">${e(t("parents.memory_probe_pre",{n:Math.round(a.probePre*100)}))}</div>`:""}
          ${a.probePost!=null?`<div class="chip">${e(t("parents.memory_probe_post",{n:Math.round(a.probePost*100)}))}</div>`:""}
        </div>`:""}
    </div>`}function it({used:s}){const a=["read","plan","count"].filter((i,c)=>s&1<<c).map(i=>t("parentGuide."+i)).join(", "),n=a?t("parentGuide.tried",{steps:a}):t("parentGuide.alone"),r=s&-s;return`<p>✉️ ${e(n)}</p><p>🏠 ${e(t("parentGuide.ask"+r))}</p>`}function I(s){return Object.values(s?.language?.courses||{}).some(a=>a.log.length)}function ct(s){const a=s.grove?.sharing,n=a?.completed?t(a.scene==="picnic"?"start.rolls":"start.coconuts",{n:Math.floor(Number(a.total)/Number(a.groups)),k:Number(a.groups),how:t(a.aided?"start.helped":"start.alone"),spare:Number(a.total)%Number(a.groups)?t("start.spare"):""}):t(s.math?.log?.length||I(s)?"start.played":"start.empty");return`<section class="card family-summary">
    <h3>${e(k(s))}</h3><p>${e(n)}</p>
    ${s.post?.mimi?it(s.post.mimi):`<p>🧺 ${t("start.next")}</p><p>🏠 ${t(a?.total===8?"start.other":"start.home")}</p>`}
  </section>`}function ot(s){const a=G.filter(r=>s?.[r]);if(!a.length)return"";const n=r=>{const{solo:i,done:c,level:l}=s[r],o=["sharing","lanterns"].includes(r)?"":" · "+t("trail.level"+l);return`<p>${e(t("trail."+r))} <b>${i}/${c}</b>${e(o)}</p>`};return`<section class="card" data-trail><h3>${e(t("trail.title"))}</h3>
    <p>${e(t("trail.about"))}</p>${a.map(n).join("")}</section>`}function mt({report:s,details:a=!1,profile:n,onReopen:r,businessReport:i=null,stageReport:c=null,onClose:l,onCurriculumChange:o,onRequestCheckup:p=null,onMemoryToggle:$=null,onClearGuide:y=null}){const d=w(`
    ${S()}
    <h2>${t("parents.title")}</h2>
    ${L()}
    ${n?ct(n):""}
    ${I(n)?"<div data-language-report></div>":""}
    <details class="family-details" ${a?"open":""}>
    <summary class="btn soft">${t("start.details")}</summary>
    <div class="card"><p style="margin:0;font-size:15px;line-height:1.5">${t("parents.body")}</p></div>
    ${n?.post?.mimi&&y?`<section class="card">
      <h3>${e(t("parentGuide.title"))}</h3>
      <p>${e(t("parentGuide.explain"))}</p>
      <button class="btn soft" data-clear-guide>${e(t("parentGuide.clear"))}</button>
      <p role="status" data-guide-status></p>
    </section>`:""}
    ${ot(n?.trail)}
    ${n&&s?`
    ${tt(n,s)}
    ${o?st(n):""}
    ${Q(n)}
    ${et(n,s,i,c)}
    ${at(i,n.curriculum?.packId)}
    ${nt(c)}
    ${rt(n)}
    <div class="card">
      <h3>${t("parents.skills")} — ${e(k(n))}</h3>
      ${Object.entries(s.worlds).map(([u,h])=>h.skills.filter(m=>m.n>0).map(m=>`
        <div class="skill-row">
          <div class="s-name">${t(m.nameKey)}</div>
          <div class="s-bar"><div class="s-fill" style="width:${Math.round(m.acc10*100)}%"></div></div>
          <div style="font-size:12px;color:var(--ink-soft);min-width:90px;text-align:right">
            ${Math.round(m.acc10*100)}% · ${t("parents.attempts",{n:m.n})}${m.mastered?" · 🌟":""}
          </div>
        </div>`).join("")).join("")||'<p style="font-size:14px;color:var(--ink-soft)">—</p>'}
    </div>`:""}
    ${X()}
    </details>
  `);d.querySelector("#scr-back").addEventListener("click",l),q(d,n,r||l);const v=d.querySelector("[data-language-report]");v&&E(async()=>{const{languageReport:u}=await import("./report-F5h-BEAj.js");return{languageReport:u}},__vite__mapDeps([8,5,1,2,9])).then(({languageReport:u})=>{v.isConnected&&(v.innerHTML=u(n.language))}),d.querySelector("[data-pack]")?.addEventListener("change",u=>{o?.({packId:u.target.value})}),d.querySelector("[data-birth-date]")?.addEventListener("change",u=>{o?.({birthDate:u.target.value})}),d.querySelector("[data-stage]")?.addEventListener("change",u=>{o?.({confirmedStage:u.target.value})}),d.querySelector("[data-strictness]")?.addEventListener("change",u=>{o?.({strictness:u.target.value})}),d.querySelector("[data-request-checkup]")?.addEventListener("click",()=>{p?.()}),d.querySelector("[data-clear-guide]")?.addEventListener("click",()=>{y()||(d.querySelector("[data-guide-status]").textContent=t("parentGuide.failed"))}),d.querySelector("[data-memory]")?.addEventListener("change",u=>{$?.(u.target.value==="on")})}export{Y as curriculumPackLabel,pt as showParentProfileSelect,mt as showParents};

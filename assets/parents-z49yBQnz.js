const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/report-Da9v9DWL.js","assets/paper-zr3P4CKM.js","assets/index-D4jHC4dR.js","assets/index-CONwPDv2.css","assets/items-CBCh7cOT.js"])))=>i.map(i=>d[i]);
import{aN as N,c4 as I,aI as K,N as M,K as P,h as t,E as w,bo as S,a1 as e,R as b,c5 as O,aq as k,_ as H,aO as D,c6 as z,J as A,U as F,c7 as G,bU as B,c8 as R,c9 as T}from"./index-D4jHC4dR.js";import{y as W,s as g,t as J}from"./school-BaTOfwRV.js";import{m as j,b as U}from"./business-labels-Bne-00TQ.js";function V(s){const a=N(s.expeditions),n=Object.values(a.rows),r=(...u)=>M(P().lang,...u),i=s.curriculum?.packId&&s.curriculum.packId!=="NL_PO"?[r("Basis","Core"),r("Extra","Stretch")]:["1F","1S"],{stars:o,solo:c}=s.groveLand||{},l=Number.isSafeInteger(o)&&o>0&&Number.isSafeInteger(c)&&c>=0&&c<=o?`<section class="card"><h3>${r("Brugklas","Secondary school")}</h3>
      <p>${r("Zelfstandig / afgerond","Independent / finished")} · ${c} / ${o}</p>
      <p>${r("Na een tip of verbetering telt de opgave als geholpen.","A hint or correction counts as help.")}</p></section>`:"";if(!n.length)return l;const p=r(["vraag begrijpen","aanpak","uitrekenen","uitleg"],["understanding","planning","calculation","explaining"]),$=Object.entries(I).map(([u,d])=>{const h=[!1,!0].map(v=>{const _=n.filter(y=>y.hard===v&&y.domain===u),x=y=>_.reduce((L,q)=>L+q[y],0);return`<td>${_.length?x("solo")+" / "+x("done"):"—"}</td>`});return`<tr><th scope="row">${r(...d)}</th>${h.join("")}</tr>`}).join(""),m=n.map(u=>{const d=p.flatMap((h,v)=>u.support[v]?[h+" × "+u.support[v]]:[]);return`<p>${r(...K[u.role])} · ${W(s.curriculum,u.grade)} · ${i[u.hard?1:0]} · ${u.solo} / ${u.done}
      ${d.length?"<br>"+r("Hulp bij ","Help with ")+d.join(", "):""}</p>`});return`<section class="card ex-report"><h3>${r("Expedities","Expeditions")}</h3>
    <p>${r("Zelfstandig / afgerond. Een tip of verbetering telt als hulp. Voorlezen mag altijd. Dit is oefening, geen toetsuitslag.","Independent / finished. A hint or correction counts as help. Listening is always allowed. These are practice results, not a test score.")}</p>
    <table style="width:100%;text-align:left"><thead><tr><th>${r("Domein","Domain")}</th><th>${i[0]}</th><th>${i[1]}</th></tr></thead>
    <tbody>${$}</tbody></table>
    <details><summary>${r("Hulp per avontuur","Help by adventure")}</summary>${m.join("")}</details></section>${l}`}function Z(){const s=T();return s.length?`<div class="card">
    <h3>✨ ${t("parents.wonders")}</h3>
    ${s.map(a=>`
      <div style="margin-bottom:10px">
        <div style="font-weight:800">${t(a.titleKey)}</div>
        <div style="font-size:14px;line-height:1.5;color:var(--ink-soft)">${t(a.bodyKey)}</div>
      </div>`).join("")}
  </div>`:""}function C(s){return s.titleKey===s.countryKey?t(s.titleKey):`${s.countryKey?t(s.countryKey):s.countryCode||s.id} - ${t(s.titleKey)}`}function lt({profiles:s=[],onChoose:a,onBack:n}){const r=w(`
    ${S()}
    <h2>${e(t("parents.choose_child"))}</h2>
    ${s.length?`
      <div class="card parent-picker-card">
        <div class="tile-grid parent-profile-grid">
          ${s.map(i=>{const o=i.avatar?.creature||i.avatar?.pet||i.pets?.[0]||"bunny",c=O[o]||"🐵",l=i.curriculum?.packId?b(i.curriculum.packId):null,p=l?f(l,i.curriculum):null,$=l&&p?g(l,p):"";return`
              <button class="tile parent-profile-tile" data-parent-profile="${e(i.id)}">
                <span class="t-icon">${c}</span>
                <span class="t-name">${e(k(i))}</span>
                ${$?`<span class="t-price">${e($)}</span>`:""}
              </button>`}).join("")}
        </div>
      </div>`:`<div class="card parent-picker-card"><p>${e(t("parents.no_profiles"))}</p></div>`}
  `);r.querySelector("#scr-back").addEventListener("click",n),r.querySelectorAll("[data-parent-profile]").forEach(i=>{i.addEventListener("click",()=>a?.(i.dataset.parentProfile))})}function f(s,a){return D(a)}function Q(s,a){if(!s?.curriculum||!a)return"";const n=b(s.curriculum.packId),r=f(n,s.curriculum),i=s.curriculum.checkup,o=A(s.curriculum),c=n.stages.find(l=>l.id===r)?.skills;return`
    <div class="card">
      <h3>${e(t("parents.curriculum"))}</h3>
      <div class="curriculum-meta">
        ${n.locale?"":`<div class="chip">${e(t("parents.country"))}: ${e(n.countryKey?t(n.countryKey):n.countryCode||n.id)}</div>`}
        <div class="chip">${e(t("parents.curriculum_pack"))}: ${e(t(n.titleKey))}</div>
        ${s.curriculum.birthDate?`<div class="chip">${e(t("parents.birthday"))}: ${e(s.curriculum.birthDate)}</div>`:""}
        <div class="chip">${e(t("parents.stage"))}: ${e(g(n,r))}</div>
        ${s.curriculum.groep?`<div class="chip">${e(t("parents.groep"))}: ${e(g(n,"grade_"+s.curriculum.groep))}</div>`:""}
        ${o?`<div class="chip">${e(t("parents.level"))}: ≈ ${e(n.locale?g(n,"grade_"+o.grade)+(o.top?"+":""):o.label)}</div>`:""}
        ${i?.completed&&i.on?`<div class="chip">${e(t("parents.last_check"))}: ${e(i.on)}</div>`:""}
      </div>
      ${c?`<p class="parent-note"><strong>${t("math.topics")}</strong> · ${c.map(l=>e(J(n,r,l))).join(" · ")}</p>`:""}
      ${i?.misconceptions?.length?`
      <div class="parent-note">${e(t("parents.misconceptions"))}</div>
      <div class="curriculum-objectives">
        ${i.misconceptions.map(l=>`<span class="curriculum-pill partial">${e(t(`misconception.${l}`))}</span>`).join("")}
      </div>`:""}
    </div>`}function X(s,a,n=null,r=null){if(!s?.curriculum||!a)return"";const i=b(s.curriculum.packId),o=G(i.id,a,{business:n,stage:r}),c=Object.values(o.domains).filter(l=>l.total>0);return c.length?`
    <div class="card">
      <h3>${e(t("parents.coverage"))}</h3>
      <div class="parent-note">${e(t("parents.coverage_intro"))}</div>
      ${c.map(l=>`
        <div class="curriculum-domain">
          <div class="skill-row">
            <div class="s-name">${e(t(l.labelKey))}</div>
            <div class="s-bar"><div class="s-fill" style="width:${Math.round(l.covered/Math.max(1,l.total)*100)}%"></div></div>
            <div class="curriculum-count">${l.covered}/${l.total}</div>
          </div>
          <div class="curriculum-objectives">
            ${l.objectives.map(p=>`<span class="curriculum-pill ${p.coverage}">${e(t(p.titleKey))} · ${e(t(`parents.${p.coverage}`))}</span>`).join("")}
          </div>
        </div>
      `).join("")}
    </div>`:""}function Y(s){if(!s?.curriculum)return"";const a=b(s.curriculum.packId),n=F(),r=f(a,s.curriculum),i=s.curriculum.strictness||"soft",o=!!s.memory?.enabled;return`
    <div class="card">
      <h3>${e(t("parents.settings_title"))}</h3>
      <div class="parent-note">${e(t("parents.settings_intro"))} ${e(t("math.hint"))}</div>
      <div class="curriculum-controls">
        <label>
          <span>${e(t("parents.curriculum_pack"))}</span>
          <select data-pack>
            ${n.map(c=>`<option value="${e(c.id)}" ${c.id===a.id?"selected":""}>${e(C(c))}</option>`).join("")}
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
            ${a.stages.map(c=>`<option value="${e(c.id)}" ${c.id===r?"selected":""}>${e(g(a,c.id))}</option>`).join("")}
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
            <option value="on" ${o?"selected":""}>${e(t("parents.memory_on"))}</option>
            <option value="off" ${o?"":"selected"}>${e(t("parents.memory_off"))}</option>
          </select>
        </label>
      </div>
      <div class="parent-note">${e(t("parents.memory_hint"))}</div>
      <div class="menu-row" style="justify-content:flex-start">
        ${s.flags?.checkupRequested?`<div class="chip">✓ ${e(t("parents.check_requested"))}</div>`:`<button class="btn soft" data-request-checkup>${e(t("parents.request_check"))}</button>`}
      </div>
    </div>`}function tt(s,a){if(!s)return"";const n=Object.entries(s.modes||{}),i=Object.entries(s.shops||{}).map(([o,c])=>`
    <div class="skill-row">
      <div class="s-name">${e(t("business.zone."+o))}</div>
      <div style="font-size:12px;color:var(--ink-soft);min-width:150px;text-align:right">
        ${e(t("business.orders_served",{n:c.ordersServed||0}))} · ${e(j(c.profitCents))}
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
        ${n.map(([o,c])=>{const l=c?.coverage||"partial",p=U(o,a)||t("parents.business");return`<span class="curriculum-pill ${e(l)}">${e(p)} · ${e(t(`parents.${l}`))}</span>`}).join("")}
      </div>
    </div>`}function et(s){if(!s)return"";const a=Object.entries(s.modes||{});return a.some(([,n])=>(n.attempts||0)>0)?`
    <div class="card">
      <h3>${e(t("parents.stage_practice"))}</h3>
      <div class="curriculum-objectives">
        ${a.map(([n,r])=>{const i=r?.coverage||"playable",o=t(B[n]?.titleKey||"stage.songs");return`<span class="curriculum-pill ${e(i)}">${e(o)} · ${e(t(`parents.${i}`))}</span>`}).join("")}
      </div>
    </div>`:""}function st(s){const a=R(s);if(!a.anchorsAdopted&&!a.walksBuilt)return"";const n=i=>i==null?"—":`${Math.round(i*100)}%`,r=(i,o,c)=>`
    <div class="skill-row">
      <div class="s-name">${e(t(i))}</div>
      <div class="s-bar"><div class="s-fill" style="width:${Math.round((o||0)*100)}%"></div></div>
      <div style="font-size:12px;color:var(--ink-soft);min-width:110px;text-align:right">${n(o)} · ${e(t("parents.attempts",{n:c}))}</div>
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
    </div>`}function at({used:s}){const a=["read","plan","count"].filter((i,o)=>s&1<<o).map(i=>t("parentGuide."+i)).join(", "),n=a?t("parentGuide.tried",{steps:a}):t("parentGuide.alone"),r=s&-s;return`<p>✉️ ${e(n)}</p><p>🏠 ${e(t("parentGuide.ask"+r))}</p>`}function E(s){return Object.values(s?.language?.courses||{}).some(a=>a.log.length)}function nt(s){const a=s.grove?.sharing,n=a?.completed?t(a.scene==="picnic"?"start.rolls":"start.coconuts",{n:Math.floor(Number(a.total)/Number(a.groups)),k:Number(a.groups),how:t(a.aided?"start.helped":"start.alone"),spare:Number(a.total)%Number(a.groups)?t("start.spare"):""}):t(s.math?.log?.length||E(s)?"start.played":"start.empty");return`<section class="card family-summary">
    <h3>${e(k(s))}</h3><p>${e(n)}</p>
    ${s.post?.mimi?at(s.post.mimi):`<p>🧺 ${t("start.next")}</p><p>🏠 ${t(a?.total===8?"start.other":"start.home")}</p>`}
  </section>`}function rt(s){const a=z.filter(r=>s?.[r]);if(!a.length)return"";const n=r=>{const{solo:i,done:o,level:c}=s[r],l=["sharing","lanterns"].includes(r)?"":" · "+t("trail.level"+c);return`<p>${e(t("trail."+r))} <b>${i}/${o}</b>${e(l)}</p>`};return`<section class="card" data-trail><h3>${e(t("trail.title"))}</h3>
    <p>${e(t("trail.about"))}</p>${a.map(n).join("")}</section>`}function dt({report:s,details:a=!1,profile:n,businessReport:r=null,stageReport:i=null,onClose:o,onCurriculumChange:c,onRequestCheckup:l=null,onMemoryToggle:p=null,onClearGuide:$=null}){const m=w(`
    ${S()}
    <h2>${t("parents.title")}</h2>
    ${n?nt(n):""}
    ${E(n)?"<div data-language-report></div>":""}
    <details class="family-details" ${a?"open":""}>
    <summary class="btn soft">${t("start.details")}</summary>
    <div class="card"><p style="margin:0;font-size:15px;line-height:1.5">${t("parents.body")}</p></div>
    ${n?.post?.mimi&&$?`<section class="card">
      <h3>${e(t("parentGuide.title"))}</h3>
      <p>${e(t("parentGuide.explain"))}</p>
      <button class="btn soft" data-clear-guide>${e(t("parentGuide.clear"))}</button>
      <p role="status" data-guide-status></p>
    </section>`:""}
    ${rt(n?.trail)}
    ${n&&s?`
    ${Q(n,s)}
    ${c?Y(n):""}
    ${V(n)}
    ${X(n,s,r,i)}
    ${tt(r,n.curriculum?.packId)}
    ${et(i)}
    ${st(n)}
    <div class="card">
      <h3>${t("parents.skills")} — ${e(k(n))}</h3>
      ${Object.entries(s.worlds).map(([d,h])=>h.skills.filter(v=>v.n>0).map(v=>`
        <div class="skill-row">
          <div class="s-name">${t(v.nameKey)}</div>
          <div class="s-bar"><div class="s-fill" style="width:${Math.round(v.acc10*100)}%"></div></div>
          <div style="font-size:12px;color:var(--ink-soft);min-width:90px;text-align:right">
            ${Math.round(v.acc10*100)}% · ${t("parents.attempts",{n:v.n})}${v.mastered?" · 🌟":""}
          </div>
        </div>`).join("")).join("")||'<p style="font-size:14px;color:var(--ink-soft)">—</p>'}
    </div>`:""}
    ${Z()}
    </details>
  `);m.querySelector("#scr-back").addEventListener("click",o);const u=m.querySelector("[data-language-report]");u&&H(async()=>{const{languageReport:d}=await import("./report-Da9v9DWL.js");return{languageReport:d}},__vite__mapDeps([0,1,2,3,4])).then(({languageReport:d})=>{u.isConnected&&(u.innerHTML=d(n.language))}),m.querySelector("[data-pack]")?.addEventListener("change",d=>{c?.({packId:d.target.value})}),m.querySelector("[data-birth-date]")?.addEventListener("change",d=>{c?.({birthDate:d.target.value})}),m.querySelector("[data-stage]")?.addEventListener("change",d=>{c?.({confirmedStage:d.target.value})}),m.querySelector("[data-strictness]")?.addEventListener("change",d=>{c?.({strictness:d.target.value})}),m.querySelector("[data-request-checkup]")?.addEventListener("click",()=>{l?.()}),m.querySelector("[data-clear-guide]")?.addEventListener("click",()=>{$()||(m.querySelector("[data-guide-status]").textContent=t("parentGuide.failed"))}),m.querySelector("[data-memory]")?.addEventListener("change",d=>{p?.(d.target.value==="on")})}export{C as curriculumPackLabel,lt as showParentProfileSelect,dt as showParents};

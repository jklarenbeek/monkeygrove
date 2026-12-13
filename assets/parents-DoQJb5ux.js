const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/report-B3dsaQyb.js","assets/paper-DGWgYZWl.js","assets/index-xOA73Hh6.js","assets/index-CBULObWB.css","assets/items-CBCh7cOT.js"])))=>i.map(i=>d[i]);
import{az as q,bU as K,au as N,N as M,K as P,h as t,E as x,bb as j,a8 as e,bV as b,bW as I,a9 as y,_ as H,aA as O,bX as z,J as A,bY as D,bZ as F,bI as G,b_ as B,b$ as R}from"./index-xOA73Hh6.js";import{m as _,b as T}from"./business-labels-Cu_3-GmU.js";function W(s){const a=q(s.expeditions),n=Object.values(a.rows),i=(...l)=>M(P().lang,...l),{stars:r,solo:c}=s.groveLand||{},o=Number.isSafeInteger(r)&&r>0&&Number.isSafeInteger(c)&&c>=0&&c<=r?`<section class="card"><h3>${i("Brugklas","Secondary school")}</h3>
      <p>${i("Zelfstandig / afgerond","Independent / finished")} · ${c} / ${r}</p>
      <p>${i("Na een tip of verbetering telt de opgave als geholpen.","A hint or correction counts as help.")}</p></section>`:"";if(!n.length)return o;const d=i(["vraag begrijpen","aanpak","uitrekenen","uitleg"],["understanding","planning","calculation","explaining"]),p=Object.entries(K).map(([l,m])=>{const u=[!1,!0].map(h=>{const v=n.filter(g=>g.hard===h&&g.domain===l),k=g=>v.reduce((E,L)=>E+L[g],0);return`<td>${v.length?k("solo")+" / "+k("done"):"—"}</td>`});return`<tr><th scope="row">${i(...m)}</th>${u.join("")}</tr>`}).join(""),$=n.map(l=>{const m=d.flatMap((u,h)=>l.support[h]?[u+" × "+l.support[h]]:[]);return`<p>${i(...N[l.role])} · ${i("groep","group")} ${l.grade} · ${l.hard?"1S":"1F"} · ${l.solo} / ${l.done}
      ${m.length?"<br>"+i("Hulp bij ","Help with ")+m.join(", "):""}</p>`});return`<section class="card ex-report"><h3>${i("Expedities","Expeditions")}</h3>
    <p>${i("Zelfstandig / afgerond. Een tip of verbetering telt als hulp. Voorlezen mag altijd. Dit is oefening, geen toetsuitslag.","Independent / finished. A hint or correction counts as help. Listening is always allowed. These are practice results, not a test score.")}</p>
    <table style="width:100%;text-align:left"><thead><tr><th>${i("Domein","Domain")}</th><th>1F</th><th>1S</th></tr></thead>
    <tbody>${p}</tbody></table>
    <details><summary>${i("Hulp per avontuur","Help by adventure")}</summary>${$.join("")}</details></section>${o}`}function V(){const s=R();return s.length?`<div class="card">
    <h3>✨ ${t("parents.wonders")}</h3>
    ${s.map(a=>`
      <div style="margin-bottom:10px">
        <div style="font-weight:800">${t(a.titleKey)}</div>
        <div style="font-size:14px;line-height:1.5;color:var(--ink-soft)">${t(a.bodyKey)}</div>
      </div>`).join("")}
  </div>`:""}function Z(s){return`${s.countryKey?t(s.countryKey):s.countryCode||s.id} - ${t(s.titleKey)}`}function rt({profiles:s=[],onChoose:a,onBack:n}){const i=x(`
    ${j()}
    <h2>${e(t("parents.choose_child"))}</h2>
    ${s.length?`
      <div class="card parent-picker-card">
        <div class="tile-grid parent-profile-grid">
          ${s.map(r=>{const c=r.avatar?.creature||r.avatar?.pet||r.pets?.[0]||"bunny",o=I[c]||"🐵",d=r.curriculum?.packId?b(r.curriculum.packId):null,p=d?f(d,r.curriculum):null,$=d&&p?w(d,p):"";return`
              <button class="tile parent-profile-tile" data-parent-profile="${e(r.id)}">
                <span class="t-icon">${o}</span>
                <span class="t-name">${e(y(r))}</span>
                ${$?`<span class="t-price">${e($)}</span>`:""}
              </button>`}).join("")}
        </div>
      </div>`:`<div class="card parent-picker-card"><p>${e(t("parents.no_profiles"))}</p></div>`}
  `);i.querySelector("#scr-back").addEventListener("click",n),i.querySelectorAll("[data-parent-profile]").forEach(r=>{r.addEventListener("click",()=>a?.(r.dataset.parentProfile))})}function w(s,a){const n=s.stages.find(i=>i.id===a);return n?t(n.labelKey):t(s.fallbackStagePrefixKey||"curriculum.stage",{n:"?"})}function f(s,a){return O(a)}function J(s,a){if(!s?.curriculum||!a)return"";const n=b(s.curriculum.packId),i=f(n,s.curriculum),r=s.curriculum.checkup,c=A(s.curriculum);return`
    <div class="card">
      <h3>${e(t("parents.curriculum"))}</h3>
      <div class="curriculum-meta">
        <div class="chip">${e(t("parents.country"))}: ${e(n.countryKey?t(n.countryKey):n.countryCode||n.id)}</div>
        <div class="chip">${e(t("parents.curriculum_pack"))}: ${e(t(n.titleKey))}</div>
        ${s.curriculum.birthDate?`<div class="chip">${e(t("parents.birthday"))}: ${e(s.curriculum.birthDate)}</div>`:""}
        <div class="chip">${e(t("parents.stage"))}: ${e(w(n,i))}</div>
        ${s.curriculum.groep?`<div class="chip">${e(t("parents.groep"))}: ${e(t("checkup.groep_n",{n:s.curriculum.groep}))}</div>`:""}
        ${c?`<div class="chip">${e(t("parents.level"))}: ≈ ${e(c.label)}</div>`:""}
        ${r?.completed&&r.on?`<div class="chip">${e(t("parents.last_check"))}: ${e(r.on)}</div>`:""}
      </div>
      ${r?.misconceptions?.length?`
      <div class="parent-note">${e(t("parents.misconceptions"))}</div>
      <div class="curriculum-objectives">
        ${r.misconceptions.map(o=>`<span class="curriculum-pill partial">${e(t(`misconception.${o}`))}</span>`).join("")}
      </div>`:""}
    </div>`}function U(s,a,n=null,i=null){if(!s?.curriculum||!a)return"";const r=b(s.curriculum.packId),c=D(r.id,a,{business:n,stage:i}),o=Object.values(c.domains).filter(d=>d.total>0);return o.length?`
    <div class="card">
      <h3>${e(t("parents.coverage"))}</h3>
      <div class="parent-note">${e(t("parents.coverage_intro"))}</div>
      ${o.map(d=>`
        <div class="curriculum-domain">
          <div class="skill-row">
            <div class="s-name">${e(t(d.labelKey))}</div>
            <div class="s-bar"><div class="s-fill" style="width:${Math.round(d.covered/Math.max(1,d.total)*100)}%"></div></div>
            <div class="curriculum-count">${d.covered}/${d.total}</div>
          </div>
          <div class="curriculum-objectives">
            ${d.objectives.map(p=>`<span class="curriculum-pill ${p.coverage}">${e(t(p.titleKey))} · ${e(t(`parents.${p.coverage}`))}</span>`).join("")}
          </div>
        </div>
      `).join("")}
    </div>`:""}function X(s){if(!s?.curriculum)return"";const a=b(s.curriculum.packId),n=F(),i=f(a,s.curriculum),r=s.curriculum.strictness||"soft",c=!!s.memory?.enabled;return`
    <div class="card">
      <h3>${e(t("parents.settings_title"))}</h3>
      <div class="parent-note">${e(t("parents.settings_intro"))}</div>
      <div class="curriculum-controls">
        <label>
          <span>${e(t("parents.curriculum_pack"))}</span>
          <select data-pack>
            ${n.map(o=>`<option value="${e(o.id)}" ${o.id===a.id?"selected":""}>${e(Z(o))}</option>`).join("")}
          </select>
        </label>
        <label>
          <span>${e(t("parents.birthday"))}</span>
          <input type="date" data-birth-date value="${e(s.curriculum.birthDate||"")}">
        </label>
        <label>
          <span>${e(t("parents.stage"))}</span>
          <select data-stage>
            ${i?"":'<option value="" selected disabled>—</option>'}
            ${a.stages.map(o=>`<option value="${e(o.id)}" ${o.id===i?"selected":""}>${e(t(o.labelKey))}</option>`).join("")}
          </select>
        </label>
        <label>
          <span>${e(t("parents.strictness"))}</span>
          <select data-strictness>
            <option value="soft" ${r==="soft"?"selected":""}>${e(t("parents.strictness_soft"))}</option>
            <option value="strict" ${r==="strict"?"selected":""}>${e(t("parents.strictness_strict"))}</option>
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
    </div>`}function Y(s){if(!s)return"";const a=Object.entries(s.modes||{}),i=Object.entries(s.shops||{}).map(([r,c])=>`
    <div class="skill-row">
      <div class="s-name">${e(t("business.zone."+r))}</div>
      <div style="font-size:12px;color:var(--ink-soft);min-width:150px;text-align:right">
        ${e(t("business.orders_served",{n:c.ordersServed||0}))} · ${e(_(c.profitCents))}
      </div>
    </div>`).join("");return`
    <div class="card">
      <h3>${e(t("parents.business"))}</h3>
      <div class="curriculum-meta">
        <div class="chip">${e(t("business.orders_served",{n:s.ordersServed||0}))}</div>
        <div class="chip">${e(t("business.profit"))}: ${e(_(s.profitCents))}</div>
      </div>
      ${i}
      <div class="curriculum-objectives">
        ${a.map(([r,c])=>{const o=c?.coverage||"partial",d=T(r)||t("parents.business");return`<span class="curriculum-pill ${e(o)}">${e(d)} · ${e(t(`parents.${o}`))}</span>`}).join("")}
      </div>
    </div>`}function Q(s){if(!s)return"";const a=Object.entries(s.modes||{});return a.some(([,n])=>(n.attempts||0)>0)?`
    <div class="card">
      <h3>${e(t("parents.stage_practice"))}</h3>
      <div class="curriculum-objectives">
        ${a.map(([n,i])=>{const r=i?.coverage||"playable",c=t(G[n]?.titleKey||"stage.songs");return`<span class="curriculum-pill ${e(r)}">${e(c)} · ${e(t(`parents.${r}`))}</span>`}).join("")}
      </div>
    </div>`:""}function C(s){const a=B(s);if(!a.anchorsAdopted&&!a.walksBuilt)return"";const n=r=>r==null?"—":`${Math.round(r*100)}%`,i=(r,c,o)=>`
    <div class="skill-row">
      <div class="s-name">${e(t(r))}</div>
      <div class="s-bar"><div class="s-fill" style="width:${Math.round((c||0)*100)}%"></div></div>
      <div style="font-size:12px;color:var(--ink-soft);min-width:110px;text-align:right">${n(c)} · ${e(t("parents.attempts",{n:o}))}</div>
    </div>`;return`
    <div class="card">
      <h3>🧠 ${e(t("parents.memory"))}</h3>
      <div class="curriculum-meta">
        <div class="chip">${e(t("parents.memory_anchors",{n:a.anchorsAdopted}))}</div>
        <div class="chip">${e(t("parents.memory_walks",{n:a.walksBuilt}))}</div>
        ${a.bestWalkStreak?`<div class="chip">${e(t("parents.memory_streak",{n:a.bestWalkStreak}))}</div>`:""}
      </div>
      <div class="tagline" style="color:var(--ink-soft);text-shadow:none;margin-bottom:6px">${e(t("parents.memory_recall"))}</div>
      ${i("parents.memory_anchored",a.anchoredRate,a.anchoredN)}
      ${i("parents.memory_unanchored",a.unanchoredRate,a.unanchoredN)}
      ${a.memFirstN||a.modelFirstN?`
        <div class="tagline" style="color:var(--ink-soft);text-shadow:none;margin:10px 0 6px">${e(t("parents.memory_ab"))}</div>
        ${i("parents.memory_memfirst",a.memFirstRate,a.memFirstN)}
        ${i("parents.memory_modelfirst",a.modelFirstRate,a.modelFirstN)}`:""}
      ${a.probeCount?`
        <div class="tagline" style="color:var(--ink-soft);text-shadow:none;margin:10px 0 6px">${e(t("parents.memory_probe"))}</div>
        <div class="curriculum-meta">
          ${a.probePre!=null?`<div class="chip">${e(t("parents.memory_probe_pre",{n:Math.round(a.probePre*100)}))}</div>`:""}
          ${a.probePost!=null?`<div class="chip">${e(t("parents.memory_probe_post",{n:Math.round(a.probePost*100)}))}</div>`:""}
        </div>`:""}
    </div>`}function tt({used:s}){const a=["read","plan","count"].filter((r,c)=>s&1<<c).map(r=>t("parentGuide."+r)).join(", "),n=a?t("parentGuide.tried",{steps:a}):t("parentGuide.alone"),i=s&-s;return`<p>✉️ ${e(n)}</p><p>🏠 ${e(t("parentGuide.ask"+i))}</p>`}function S(s){return Object.values(s?.language?.courses||{}).some(a=>a.log.length)}function et(s){const a=s.grove?.sharing,n=a?.completed?t(a.scene==="picnic"?"start.rolls":"start.coconuts",{n:Math.floor(Number(a.total)/Number(a.groups)),k:Number(a.groups),how:t(a.aided?"start.helped":"start.alone"),spare:Number(a.total)%Number(a.groups)?t("start.spare"):""}):t(s.math?.log?.length||S(s)?"start.played":"start.empty");return`<section class="card family-summary">
    <h3>${e(y(s))}</h3><p>${e(n)}</p>
    ${s.post?.mimi?tt(s.post.mimi):`<p>🧺 ${t("start.next")}</p><p>🏠 ${t(a?.total===8?"start.other":"start.home")}</p>`}
  </section>`}function st(s){const a=z.filter(i=>s?.[i]);if(!a.length)return"";const n=i=>{const{solo:r,done:c,level:o}=s[i],d=["sharing","lanterns"].includes(i)?"":" · "+t("trail.level"+o);return`<p>${e(t("trail."+i))} <b>${r}/${c}</b>${e(d)}</p>`};return`<section class="card" data-trail><h3>${e(t("trail.title"))}</h3>
    <p>${e(t("trail.about"))}</p>${a.map(n).join("")}</section>`}function it({report:s,details:a=!1,profile:n,businessReport:i=null,stageReport:r=null,onClose:c,onCurriculumChange:o,onRequestCheckup:d=null,onMemoryToggle:p=null,onClearGuide:$=null}){const l=x(`
    ${j()}
    <h2>${t("parents.title")}</h2>
    ${n?et(n):""}
    ${S(n)?"<div data-language-report></div>":""}
    <details class="family-details" ${a?"open":""}>
    <summary class="btn soft">${t("start.details")}</summary>
    <div class="card"><p style="margin:0;font-size:15px;line-height:1.5">${t("parents.body")}</p></div>
    ${n?.post?.mimi&&$?`<section class="card">
      <h3>${e(t("parentGuide.title"))}</h3>
      <p>${e(t("parentGuide.explain"))}</p>
      <button class="btn soft" data-clear-guide>${e(t("parentGuide.clear"))}</button>
      <p role="status" data-guide-status></p>
    </section>`:""}
    ${st(n?.trail)}
    ${n&&s?`
    ${J(n,s)}
    ${W(n)}
    ${U(n,s,i,r)}
    ${o?X(n):""}
    ${Y(i)}
    ${Q(r)}
    ${C(n)}
    <div class="card">
      <h3>${t("parents.skills")} — ${e(y(n))}</h3>
      ${Object.entries(s.worlds).map(([u,h])=>h.skills.filter(v=>v.n>0).map(v=>`
        <div class="skill-row">
          <div class="s-name">${t(v.nameKey)}</div>
          <div class="s-bar"><div class="s-fill" style="width:${Math.round(v.acc10*100)}%"></div></div>
          <div style="font-size:12px;color:var(--ink-soft);min-width:90px;text-align:right">
            ${Math.round(v.acc10*100)}% · ${t("parents.attempts",{n:v.n})}${v.mastered?" · 🌟":""}
          </div>
        </div>`).join("")).join("")||'<p style="font-size:14px;color:var(--ink-soft)">—</p>'}
    </div>`:""}
    ${V()}
    </details>
  `);l.querySelector("#scr-back").addEventListener("click",c);const m=l.querySelector("[data-language-report]");m&&H(async()=>{const{languageReport:u}=await import("./report-B3dsaQyb.js");return{languageReport:u}},__vite__mapDeps([0,1,2,3,4])).then(({languageReport:u})=>{m.isConnected&&(m.innerHTML=u(n.language))}),l.querySelector("[data-pack]")?.addEventListener("change",u=>{o?.({packId:u.target.value})}),l.querySelector("[data-birth-date]")?.addEventListener("change",u=>{o?.({birthDate:u.target.value})}),l.querySelector("[data-stage]")?.addEventListener("change",u=>{o?.({confirmedStage:u.target.value})}),l.querySelector("[data-strictness]")?.addEventListener("change",u=>{o?.({strictness:u.target.value})}),l.querySelector("[data-request-checkup]")?.addEventListener("click",()=>{d?.()}),l.querySelector("[data-clear-guide]")?.addEventListener("click",()=>{$()||(l.querySelector("[data-guide-status]").textContent=t("parentGuide.failed"))}),l.querySelector("[data-memory]")?.addEventListener("change",u=>{p?.(u.target.value==="on")})}export{Z as curriculumPackLabel,rt as showParentProfileSelect,it as showParents};

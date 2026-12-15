import{o as k,h as S,b as y}from"./ui-BXJhHdci.js";import{i as f,e as t,cN as L,z as u,cO as x,cP as h,b$ as T,g as q,r as z,cJ as g}from"./index-VQOCqJze.js";import{v as _}from"./voxelsvg-DG7VER0J.js";function R({rewards:e,wonder:r=null,onWonderOpen:n,onNext:i,onHome:l}){let s=!1,o=!1;const a=(p,c)=>p?c:c+" hidden",d=k(()=>[["div",{style:"flex:1"}],S(t("result.title")),["button",{type:"button",id:"result-chest","aria-label":t("result.tap_chest"),disabled:s,on:{click:"chest"}},s?"🎉":"🎁"],["div",{class:a(!s,"tagline"),id:"chest-hint"},t("result.tap_chest")],["div",{class:a(s,"reward-row"),id:"reward-row"},s&&e.map(p=>["div",{class:"reward-item"},p])],r&&[y("result-wonder",a(s&&!o,"soft"),"wonder",`✨ ${t("result.wonder")}`,{style:"margin-top:12px"}),["div",{class:a(o,"card"),id:"wonder-card",style:"max-width:400px;margin:10px auto;text-align:center"},E(r)]],["div",{class:a(s,"menu-row"),id:"result-btns",style:"margin-top:18px"},y("res-next","green","next",`${t("result.next")} →`),y("res-home","soft","home",`🏝️ ${t("result.home")}`)],["div",{style:"flex:2"}]],{chest(){s=!0,f.sfx("chest"),d().querySelector("#res-next").focus({preventScroll:!0})},wonder(){o=!0,f.sfx("correct"),n?.(r.id)},next:i,home:l})}const E=({titleKey:e,bodyKey:r})=>[["div",{style:"font-weight:800"},t(e)],["div",{style:"font-size:14px;line-height:1.5;color:var(--ink-soft);margin-top:6px"},t(r)]],H=`<style>
  @keyframes story-friend-walk {
    0% { transform: translateX(-64px) scale(.88); opacity: 0; }
    62% { transform: translateX(5px) scale(1.05); opacity: 1; }
    100% { transform: translateX(0) scale(1); opacity: 1; }
  }
  #story-face { min-height: 84px; margin-top: 10px; }
  .story-friend { display: flex; justify-content: center; align-items: flex-end; height: 84px; }
  .story-friend svg { height: 80px; width: auto; filter: drop-shadow(0 4px 3px rgba(0,0,0,.18)); }
  .story-friend-walk { animation: story-friend-walk .7s cubic-bezier(.22,1,.36,1) both; }
</style>`;function m(e){if(e.kind==="earned"&&e.friend){const r=q(e.friend),n=r?.full?_(r.full):"";if(n)return`<div class="story-friend ${z()?"":"story-friend-walk"}">${n}</div>`}return`<span style="font-size:56px">${M(e)}</span>`}function w(e){const r=h(e);let n="";for(let i=0;i<6;i++){const l=i<r.linesDrawn;n+=`<span style="display:inline-block;width:18px;height:18px;border-radius:50%;margin:0 3px;background:${l?"#7ccf7c":"rgba(255,255,255,.18)"}"></span>`}return`
    <div style="margin-top:14px;opacity:.9">
      <div style="font-size:13px;letter-spacing:.04em;text-transform:uppercase;opacity:.7">${t("story.balance.label")}</div>
      <div style="margin:6px 0">${n}</div>
      <div style="font-weight:700">${t("story.balance.value",{n:r.linesDrawn})}</div>
    </div>`}function v(e){if(e.kind==="remembered_batch")return t("story.line.remembered_batch");const r=t("world."+e.world);if(e.kind==="remembered")return t("story.line.remembered",{world:r});const n=e.friend?" "+t("story.line.friend_home"):"";return t("story.line.earned",{world:r})+n}function M(e){return e.kind==="earned"&&e.friend&&g[e.friend]?g[e.friend]:e.face||"✨"}function b(e){return e.kind==="remembered_batch"?e.lineIndices||[]:e.lineIndex!=null?[e.lineIndex]:[]}function C(e,r,n){const i=Array.isArray(e)?e.filter(Boolean):[];if(!i.length){n?.();return}const l=r?.story||{lines:[!1,!1,!1,!1,!1,!1]};let s=0;const o=u(`
    ${H}
    <div style="flex:1"></div>
    <div class="card" style="text-align:center;max-width:420px;margin:0 auto">
      <div id="story-hex">${x(l,b(i[0]))}</div>
      <div id="story-face">${m(i[0])}</div>
      <div id="story-text" style="font-size:19px;font-weight:700;line-height:1.45;min-height:58px">${v(i[0])}</div>
      <div id="story-balance">${w(l)}</div>
    </div>
    <button class="btn green" id="story-next">${t("ui.ok")} →</button>
    <div style="flex:2"></div>
  `),a=h(l),d=a.complete?`☯️ ${t("ui.ok")}`:t("ui.ok")+" →",p=()=>{const c=i[s];o.querySelector("#story-hex").innerHTML=x(l,b(c)),o.querySelector("#story-face").innerHTML=m(c),o.querySelector("#story-text").innerHTML=v(c);const $=s===i.length-1;o.querySelector("#story-next").innerHTML=$?d:t("ui.ok")+" →"};o.querySelector("#story-next").addEventListener("click",()=>{if(f.sfx("correct"),s++,s>=i.length){a.complete&&(o.querySelector("#story-text").innerHTML=t("story.complete")),n?.();return}p()})}function F(e,r,n){const i=L[e];if(!i){n?.();return}const l=r?.story||{lines:[!1,!1,!1,!1,!1,!1]},s=i.pages,o=i.faces||[];let a=0;const d=u(`
    <div style="flex:1"></div>
    <div class="card" style="text-align:center;max-width:420px;margin:0 auto">
      <div id="story-hex">${x(l,i.lineIndex!=null?[i.lineIndex]:[],{shadow:!!i.shadow})}</div>
      <div id="story-face" style="font-size:56px;margin-top:10px">${o[0]||"✨"}</div>
      <div id="story-text" style="font-size:19px;font-weight:700;line-height:1.45;min-height:58px">${t(s[0])}</div>
    </div>
    <button class="btn green" id="story-next">${t("ui.ok")} →</button>
    <div style="flex:2"></div>
  `);d.querySelector("#story-next").addEventListener("click",()=>{if(f.sfx("click"),a++,a>=s.length){n?.();return}d.querySelector("#story-face").textContent=o[a]||"✨",d.querySelector("#story-text").innerHTML=t(s[a])})}function N({story:e,onClose:r}){const n=h(e),i=Math.round(n.balance*100),l=n.complete||n.balance===.5;u(`
    ${T()}
    <h2>☯️ ${t("altar.title")}</h2>
    <div class="tagline" style="margin-bottom:10px">${t("altar.sub")}</div>
    <div class="card" style="text-align:center">
      ${x(e)}
      <div style="margin-top:16px">
        <div style="font-size:13px;letter-spacing:.04em;text-transform:uppercase;opacity:.7">${t("altar.balance")}</div>
        <div style="position:relative;height:18px;border-radius:9px;background:rgba(255,255,255,.12);margin:8px 0">
          <div style="position:absolute;left:calc(50% - 14px);top:-3px;width:28px;height:24px;border-radius:8px;background:rgba(124,207,124,.25)"></div>
          <div style="position:absolute;left:50%;top:-5px;bottom:-5px;width:2px;background:rgba(124,207,124,.8)"></div>
          <div style="position:absolute;left:calc(${i}% - 7px);top:-4px;width:14px;height:26px;border-radius:7px;background:#f4c95d;transition:left .5s ease"></div>
        </div>
        <div style="font-weight:800;min-height:22px">${l?t("altar.in_balance"):""}</div>
      </div>
      ${w(e)}
      <div style="margin-top:14px;font-size:14px;line-height:1.4;color:var(--ink-soft)">
        ${n.complete?t("altar.complete"):t("altar.goal")}
      </div>
      <div style="margin-top:10px;font-size:13px;line-height:1.4;opacity:.75">${t("altar.tip")}</div>
    </div>
  `).querySelector("#scr-back").addEventListener("click",r)}export{R as a,N as b,C as c,F as s,E as w};

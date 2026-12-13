import{a7 as v,h as i,a8 as c,a9 as x,aa as S,k as u,ab as $,ac as q,K as L,ad as E,ae as C,af as _,ag as z,ah as P,ai as f,aj as m,ak as T}from"./index-RzKCSRZi.js";const M=d=>document.getElementById(d),g=()=>M("screens"),k=3;function p(d){return g().innerHTML=`<div class="screen opaque">${d}</div>`,g().firstElementChild}function j(d,s,t=k){const r=[];for(let o=0;o<t;o++){const l=z(),e=new $(d*31+o*7+1),n=[];for(let a=0;a<P.problemsPerChamber;a++){const w=a>0?{world:s,rng:e,kind:n[0].kind}:{world:s,rng:e};let h=f(m(l,w),l,{world:s,rng:e});a>0&&h.kind!==n[0].kind&&(h=f(m(l,{world:s,rng:e,kind:"fetch",skill:h.skillId}),l,{world:s,rng:e})),n.push(h),T(l,h,{correct:!0,usedHint:!1,ms:4e3})}r.push(n)}return r}class b{constructor(s,t,r,o,{soloChallenge:l=!1,code:e=null}={}){this.game=s,this.world=r,this.seed=o,this.code=e,this.solo=l,this.players=t.map(n=>({id:n,get name(){return x(v().find(a=>a.id===n))||"?"},score:0})),this.roundsProblems=j(o,r),this.round=0,this.turn=0,this.queue=[],this.rng=new $(o^24301)}start(){this._interstitial()}_interstitial(){const s=this.players[this.turn];p(`
      <div style="flex:1"></div>
      <h2>⚔️ ${i("duel.title")}</h2>
      <div class="card" style="text-align:center">
        <div style="font-size:42px">${this.turn===0?"🐵":"🙈"}</div>
        <div style="font-size:22px;font-weight:900;margin:8px 0">${i("duel.turn",{name:c(s.name)})}</div>
        <div style="color:var(--ink-soft);font-weight:700">${i("duel.round",{n:this.round+1,total:this.roundsProblems.length})}</div>
        <div style="margin-top:8px">${this.players.map(r=>`<span style="margin:0 8px;font-weight:900">${c(r.name)}: 🍌 ${r.score}</span>`).join("")}</div>
      </div>
      <button class="btn green" id="duel-go">${i("title.start")}</button>
      <div style="flex:2"></div>
    `).querySelector("#duel-go").addEventListener("click",()=>{u.sfx("click"),this._playTurn()})}async _playTurn(){const s=this.players[this.turn];this.queue=this.roundsProblems[this.round].slice();const t=this.game,r=v().find(o=>o.id===s.id);r&&(await q(L().nextLanguage||r.lang),t.profile=E(s.id),C(t.profile.lang),_(),t.duel=this,t.currentWorld=this.world,t.combo=0,t.chamberIndex=this.round,t.refreshHudCounts(),t.runChamber())}nextProblem(){return this.queue.shift()}hasMore(){return this.queue.length>0}scoreCorrect(s){const t=this.players[this.turn];t.score+=10+Math.min(10,(s-1)*2)}scoreWrong(){}chamberDone(){const s=this.game;if(s.duel=null,!this.solo&&this.turn<this.players.length-1){this.turn++;const t=this.players[this.turn];p(`
        <div style="flex:1"></div>
        <div class="card" style="text-align:center">
          <div style="font-size:42px">🔄</div>
          <div style="font-size:22px;font-weight:900">${i("duel.pass",{name:c(t.name)})}</div>
        </div>
        <button class="btn green" id="duel-go">${i("ui.ok")}</button>
        <div style="flex:2"></div>
      `).querySelector("#duel-go").addEventListener("click",()=>this._interstitial());return}if(this.turn=0,this.round++,this.round<this.roundsProblems.length){this._interstitial();return}this._finish()}_finish(){const s=this.game;let t;if(this.solo){const o=this.players[0];t=`
        <div style="flex:1"></div>
        <h2>🏁 ${i("duel.title")}</h2>
        <div class="card" style="text-align:center">
          <div style="font-size:48px">🍌</div>
          <div style="font-size:26px;font-weight:900">${c(o.name)}: ${o.score}</div>
          ${this.code?`<div style="margin-top:10px;font-weight:700;color:var(--ink-soft)">${i("duel.code")}: <b>${this.code}</b></div>`:""}
        </div>
        <button class="btn green" id="duel-done">🏝️ ${i("result.home")}</button>
        <div style="flex:2"></div>`}else{const[o,l]=this.players,e=o.score===l.score?null:o.score>l.score?o:l;u.sfx("chest"),t=`
        <div style="flex:1"></div>
        <h2>🏆 ${i("duel.title")}</h2>
        <div class="card" style="text-align:center">
          <div style="font-size:48px">${e?"🏆":"🤝"}</div>
          <div style="font-size:22px;font-weight:900;margin:8px 0">
            ${e?i("duel.winner",{name:c(e.name),score:e.score}):i("duel.tie")}
          </div>
          <div>${this.players.map(n=>`<span style="margin:0 8px;font-weight:800">${c(n.name)}: 🍌 ${n.score}</span>`).join("")}</div>
        </div>
        <button class="btn green" id="duel-done">${i("ui.ok")}</button>
        <div style="flex:2"></div>`}p(t).querySelector("#duel-done").addEventListener("click",()=>s.showTitle())}}function y(d,s){return`${{tide:"T",garden:"G",stump:"S",vines:"V"}[d]||"G"}${k}-${s.toString(36).toUpperCase()}`}function D(d){const s=String(d).trim().toUpperCase().match(/^([TGSV])(\d)-([0-9A-Z]+)$/);if(!s)return null;const t={T:"tide",G:"garden",S:"stump",V:"vines"}[s[1]],r=parseInt(s[3],36);return!t||!Number.isFinite(r)?null:{world:t,seed:r}}function I(d){const s=v();let t=[],r="garden";const o=()=>{const l=p(`
      <button class="round-btn screen-close" id="duel-back">✖️</button>
      <h2>⚔️ ${i("duel.title")}</h2>
      <div class="tagline">${i("duel.sub")}</div>
      <div class="card">
        <h3>${i("duel.pick2")}</h3>
        <div class="tile-grid">
          ${s.map(e=>`
            <div class="tile pressable ${t.includes(e.id)?"equipped":""}" data-pid="${e.id}">
              <div class="t-icon">🐵</div><div class="t-name">${c(x(e))}</div>
            </div>`).join("")}
        </div>
      </div>
      <div class="card">
        <div class="menu-row">
          ${Object.entries(S).map(([e,n])=>`<button class="btn soft" data-world="${e}" ${e===r?'style="outline:4px solid var(--sun)"':""}>${n} ${i("world."+e)}</button>`).join("")}
        </div>
      </div>
      <div class="menu-row">
        <button class="btn green" id="duel-start" ${t.length===2?"":"disabled"}>⚔️ ${i("title.start")}</button>
      </div>
      <div class="card">
        <h3>🔗 ${i("duel.code")}</h3>
        <div style="font-size:14px;color:var(--ink-soft);font-weight:700;margin-bottom:8px">${i("duel.code_desc")}</div>
        <div class="menu-row">
          <button class="btn soft" id="code-make">✨ ${i("duel.code")}</button>
          <input id="code-in" placeholder="${i("duel.enter_code")}" maxlength="12"
            style="font-family:inherit;font-size:17px;font-weight:800;padding:10px 14px;border-radius:14px;border:3px solid var(--cream-2);pointer-events:auto;user-select:text;width:170px;text-transform:uppercase">
          <button class="btn soft" id="code-play">▶️ ${i("duel.play_code")}</button>
        </div>
        <div id="code-out" style="margin-top:10px;font-size:24px;font-weight:900;text-align:center"></div>
      </div>
    `);l.querySelector("#duel-back").addEventListener("click",()=>d.showTitle());for(const e of l.querySelectorAll("[data-pid]"))e.addEventListener("click",()=>{const n=e.dataset.pid;t=t.includes(n)?t.filter(a=>a!==n):[...t,n].slice(-2),u.sfx("click"),o()});for(const e of l.querySelectorAll("[data-world]"))e.addEventListener("click",()=>{r=e.dataset.world,u.sfx("click"),o()});l.querySelector("#duel-start").addEventListener("click",()=>{const e=Math.random()*1073741824>>>0;new b(d,t,r,e).start()}),l.querySelector("#code-make").addEventListener("click",()=>{const e=Math.random()*1073741824>>>0,n=y(r,e);l.querySelector("#code-out").textContent=n,l.querySelector("#code-in").value=n,u.sfx("sparkle")}),l.querySelector("#code-play").addEventListener("click",()=>{const e=D(l.querySelector("#code-in").value);if(!e){u.sfx("boop");return}const n=t[0]||d.profile?.id||s[0]?.id;n&&new b(d,[n],e.world,e.seed,{soloChallenge:!0,code:y(e.world,e.seed)}).start()})};o()}export{b as Duel,j as generateDuelProblems,y as makeCode,D as parseCode,I as showDuelSetup};

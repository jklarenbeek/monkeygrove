import{E as b,b5 as v,aa as $,f as i,a1 as c,b6 as _,L as S,b7 as z,b8 as q,b9 as C,ba as L,aU as P,ax as m,a9 as g,aO as T,j as u,I as D,af as E}from"./index-Csb40Udv.js";import{o as I,h as M,b as p}from"./ui-D-8Cq5yU.js";const w=3,f=d=>D(d,"opaque");function N(d,s,e=w){const n=[];for(let l=0;l<e;l++){const a=L(),r=new $(d*31+l*7+1),t=[];for(let o=0;o<P.problemsPerChamber;o++){const k=o>0?{world:s,rng:r,kind:t[0].kind}:{world:s,rng:r};let h=m(g(a,k),a,{world:s,rng:r});o>0&&h.kind!==t[0].kind&&(h=m(g(a,{world:s,rng:r,kind:"fetch",skill:h.skillId}),a,{world:s,rng:r})),t.push(h),T(a,h,{correct:!0,usedHint:!1,ms:4e3})}n.push(t)}return n}class x{constructor(s,e,n,l,{soloChallenge:a=!1,code:r=null}={}){this.game=s,this.world=n,this.seed=l,this.code=r,this.solo=a,this.players=e.map(t=>({id:t,get name(){return b(v().find(o=>o.id===t))||"?"},score:0})),this.roundsProblems=N(l,n),this.round=0,this.turn=0,this.queue=[],this.rng=new $(l^24301)}start(){this._interstitial()}_interstitial(){const s=this.players[this.turn];f(`
      <div style="flex:1"></div>
      <h2>⚔️ ${i("duel.title")}</h2>
      <div class="card" style="text-align:center">
        <div style="font-size:42px">${this.turn===0?"🐵":"🙈"}</div>
        <div style="font-size:22px;font-weight:900;margin:8px 0">${i("duel.turn",{name:c(s.name)})}</div>
        <div style="color:var(--ink-soft);font-weight:700">${i("duel.round",{n:this.round+1,total:this.roundsProblems.length})}</div>
        <div style="margin-top:8px">${this.players.map(n=>`<span style="margin:0 8px;font-weight:900">${c(n.name)}: 🍌 ${n.score}</span>`).join("")}</div>
      </div>
      <button class="btn green" id="duel-go">${i("title.start")}</button>
      <div style="flex:2"></div>
    `).querySelector("#duel-go").addEventListener("click",()=>{u.sfx("click"),this._playTurn()})}async _playTurn(){const s=this.players[this.turn];this.queue=this.roundsProblems[this.round].slice();const e=this.game,n=v().find(l=>l.id===s.id);n&&(await _(S().nextLanguage||n.lang),e.profile=z(s.id),q(e.profile.lang),C(),e.duel=this,e.currentWorld=this.world,e.combo=0,e.chamberIndex=this.round,e.refreshHudCounts(),e.runChamber())}nextProblem(){return this.queue.shift()}hasMore(){return this.queue.length>0}scoreCorrect(s){const e=this.players[this.turn];e.score+=10+Math.min(10,(s-1)*2)}scoreWrong(){}chamberDone(){const s=this.game;if(s.duel=null,!this.solo&&this.turn<this.players.length-1){this.turn++;const e=this.players[this.turn];f(`
        <div style="flex:1"></div>
        <div class="card" style="text-align:center">
          <div style="font-size:42px">🔄</div>
          <div style="font-size:22px;font-weight:900">${i("duel.pass",{name:c(e.name)})}</div>
        </div>
        <button class="btn green" id="duel-go">${i("ui.ok")}</button>
        <div style="flex:2"></div>
      `).querySelector("#duel-go").addEventListener("click",()=>this._interstitial());return}if(this.turn=0,this.round++,this.round<this.roundsProblems.length){this._interstitial();return}this._finish()}_finish(){const s=this.game;let e;if(this.solo){const l=this.players[0];e=`
        <div style="flex:1"></div>
        <h2>🏁 ${i("duel.title")}</h2>
        <div class="card" style="text-align:center">
          <div style="font-size:48px">🍌</div>
          <div style="font-size:26px;font-weight:900">${c(l.name)}: ${l.score}</div>
          ${this.code?`<div style="margin-top:10px;font-weight:700;color:var(--ink-soft)">${i("duel.code")}: <b>${this.code}</b></div>`:""}
        </div>
        <button class="btn green" id="duel-done">🏝️ ${i("result.home")}</button>
        <div style="flex:2"></div>`}else{const[l,a]=this.players,r=l.score===a.score?null:l.score>a.score?l:a;u.sfx("chest"),e=`
        <div style="flex:1"></div>
        <h2>🏆 ${i("duel.title")}</h2>
        <div class="card" style="text-align:center">
          <div style="font-size:48px">${r?"🏆":"🤝"}</div>
          <div style="font-size:22px;font-weight:900;margin:8px 0">
            ${r?i("duel.winner",{name:c(r.name),score:r.score}):i("duel.tie")}
          </div>
          <div>${this.players.map(t=>`<span style="margin:0 8px;font-weight:800">${c(t.name)}: 🍌 ${t.score}</span>`).join("")}</div>
        </div>
        <button class="btn green" id="duel-done">${i("ui.ok")}</button>
        <div style="flex:2"></div>`}f(e).querySelector("#duel-done").addEventListener("click",()=>s.showTitle())}}function y(d,s){return`${{tide:"T",garden:"G",stump:"S",vines:"V"}[d]||"G"}${w}-${s.toString(36).toUpperCase()}`}function O(d){const s=String(d).trim().toUpperCase().match(/^([TGSV])(\d)-([0-9A-Z]+)$/);if(!s)return null;const e={T:"tide",G:"garden",S:"stump",V:"vines"}[s[1]],n=parseInt(s[3],36);return!e||!Number.isFinite(n)?null:{world:e,seed:n}}function R(d){const s=v();let e=[],n="garden",l="",a="";const r=()=>Math.random()*2**30>>>0;I(()=>[["button",{class:"round-btn screen-close",id:"duel-back",on:{click:"close"}},"✖️"],M(`⚔️ ${i("duel.title")}`),["div",{class:"tagline"},i("duel.sub")],["div",{class:"card"},["h3",{},i("duel.pick2")],["div",{class:"tile-grid"},s.map(t=>["div",{class:"tile pressable "+(e.includes(t.id)?"equipped":""),"data-pid":t.id,on:{click:{action:"pick",with:t.id}}},["div",{class:"t-icon"},"🐵"],["div",{class:"t-name"},b(t)]])]],["div",{class:"card"},["div",{class:"menu-row"},Object.entries(E).map(([t,o])=>p(void 0,"soft",{action:"world",with:t},`${o} ${i("world."+t)}`,{"data-world":t,style:t===n?"outline:4px solid var(--sun)":null}))]],["div",{class:"menu-row"},p("duel-start","green","start",`⚔️ ${i("title.start")}`,{disabled:e.length!==2})],["div",{class:"card"},["h3",{},`🔗 ${i("duel.code")}`],["div",{style:"font-size:14px;color:var(--ink-soft);font-weight:700;margin-bottom:8px"},i("duel.code_desc")],["div",{class:"menu-row"},p("code-make","soft","make",`✨ ${i("duel.code")}`),["input",{id:"code-in",placeholder:i("duel.enter_code"),maxlength:12,value:l,on:{input:"type"},style:"font-family:inherit;font-size:17px;font-weight:800;padding:10px 14px;border-radius:14px;border:3px solid var(--cream-2);pointer-events:auto;user-select:text;width:170px;text-transform:uppercase"}],p("code-play","soft","play",`▶️ ${i("duel.play_code")}`)],["div",{id:"code-out",style:"margin-top:10px;font-size:24px;font-weight:900;text-align:center"},a]]],{close:()=>d.showTitle(),pick(t){e=e.includes(t)?e.filter(o=>o!==t):[...e,t].slice(-2),u.sfx("click")},world(t){n=t,u.sfx("click")},start:()=>new x(d,e,n,r()).start(),make(){l=a=y(n,r()),u.sfx("sparkle")},type:(t,o)=>{l=o.currentTarget.value},play(){const t=O(l);if(!t)return u.sfx("boop");const o=e[0]||d.profile?.id||s[0]?.id;o&&new x(d,[o],t.world,t.seed,{soloChallenge:!0,code:y(t.world,t.seed)}).start()}},{className:"opaque"})}export{x as Duel,N as generateDuelProblems,y as makeCode,O as parseCode,R as showDuelSetup};

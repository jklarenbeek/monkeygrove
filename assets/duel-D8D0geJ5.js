import{b3 as y,b4 as v,a8 as $,f as i,b5 as c,b6 as S,K as _,b7 as z,b8 as q,b9 as C,ba as P,aS as L,av as m,a7 as g,aM as T,j as u,E as D,ad as E}from"./index-BDS4TRvZ.js";import{o as M,h as N,b as p}from"./ui-wp0SKYZh.js";const w=3,f=a=>D(a,"opaque");function j(a,s,e=w){const n=[];for(let l=0;l<e;l++){const d=P(),r=new $(a*31+l*7+1),t=[];for(let o=0;o<L.problemsPerChamber;o++){const k=o>0?{world:s,rng:r,kind:t[0].kind}:{world:s,rng:r};let h=m(g(d,k),d,{world:s,rng:r});o>0&&h.kind!==t[0].kind&&(h=m(g(d,{world:s,rng:r,kind:"fetch",skill:h.skillId}),d,{world:s,rng:r})),t.push(h),T(d,h,{correct:!0,usedHint:!1,ms:4e3})}n.push(t)}return n}class x{constructor(s,e,n,l,{soloChallenge:d=!1,code:r=null}={}){this.game=s,this.world=n,this.seed=l,this.code=r,this.solo=d,this.players=e.map(t=>({id:t,get name(){return y(v().find(o=>o.id===t))||"?"},score:0})),this.roundsProblems=j(l,n),this.round=0,this.turn=0,this.queue=[],this.rng=new $(l^24301)}start(){this._interstitial()}_interstitial(){const s=this.players[this.turn];f(`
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
    `).querySelector("#duel-go").addEventListener("click",()=>{u.sfx("click"),this._playTurn()})}async _playTurn(){const s=this.players[this.turn];this.queue=this.roundsProblems[this.round].slice();const e=this.game,n=v().find(l=>l.id===s.id);n&&(await S(_().nextLanguage||n.lang),e.profile=z(s.id),q(e.profile.lang),C(),e.duel=this,e.currentWorld=this.world,e.combo=0,e.chamberIndex=this.round,e.refreshHudCounts(),e.runChamber())}nextProblem(){return this.queue.shift()}hasMore(){return this.queue.length>0}scoreCorrect(s){const e=this.players[this.turn];e.score+=10+Math.min(10,(s-1)*2)}scoreWrong(){}chamberDone(){const s=this.game;if(s.duel=null,!this.solo&&this.turn<this.players.length-1){this.turn++;const e=this.players[this.turn];f(`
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
        <div style="flex:2"></div>`}else{const[l,d]=this.players,r=l.score===d.score?null:l.score>d.score?l:d;u.sfx("chest"),e=`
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
        <div style="flex:2"></div>`}f(e).querySelector("#duel-done").addEventListener("click",()=>s.showTitle())}}function b(a,s){return`${{tide:"T",garden:"G",stump:"S",vines:"V"}[a]||"G"}${w}-${s.toString(36).toUpperCase()}`}function G(a){const s=String(a).trim().toUpperCase().match(/^([TGSV])(\d)-([0-9A-Z]+)$/);if(!s)return null;const e={T:"tide",G:"garden",S:"stump",V:"vines"}[s[1]],n=parseInt(s[3],36);return!e||!Number.isFinite(n)?null:{world:e,seed:n}}function R(a){const s=v();let e=[],n="garden",l="",d="";const r=()=>Math.random()*2**30>>>0;M(()=>[["button",{class:"round-btn screen-close",id:"duel-back",on:{click:"close"}},"✖️"],N(`⚔️ ${i("duel.title")}`),["div",{class:"tagline"},i("duel.sub")],["div",{class:"card"},["h3",{},i("duel.pick2")],["div",{class:"tile-grid"},s.map(t=>["div",{class:"tile pressable "+(e.includes(t.id)?"equipped":""),"data-pid":t.id,on:{click:{action:"pick",with:t.id}}},["div",{class:"t-icon"},"🐵"],["div",{class:"t-name"},y(t)]])]],["div",{class:"card"},["div",{class:"menu-row"},Object.entries(E).map(([t,o])=>p(void 0,"soft",{action:"world",with:t},`${o} ${i("world."+t)}`,{"data-world":t,style:t===n?"outline:4px solid var(--sun)":null}))]],["div",{class:"menu-row"},p("duel-start","green","start",`⚔️ ${i("title.start")}`,{disabled:e.length!==2})],["div",{class:"card"},["h3",{},`🔗 ${i("duel.code")}`],["div",{style:"font-size:14px;color:var(--ink-soft);font-weight:700;margin-bottom:8px"},i("duel.code_desc")],["div",{class:"menu-row"},p("code-make","soft","make",`✨ ${i("duel.code")}`),["input",{id:"code-in",placeholder:i("duel.enter_code"),maxlength:12,value:l,on:{input:"type"},style:"font-family:inherit;font-size:17px;font-weight:800;padding:10px 14px;border-radius:14px;border:3px solid var(--cream-2);pointer-events:auto;user-select:text;width:170px;text-transform:uppercase"}],p("code-play","soft","play",`▶️ ${i("duel.play_code")}`)],["div",{id:"code-out",style:"margin-top:10px;font-size:24px;font-weight:900;text-align:center"},d]]],{close:()=>a.showTitle(),pick(t){e=e.includes(t)?e.filter(o=>o!==t):[...e,t].slice(-2),u.sfx("click")},world(t){n=t,u.sfx("click")},start:()=>new x(a,e,n,r()).start(),make(){l=d=b(n,r()),u.sfx("sparkle")},type:(t,o)=>{l=o.currentTarget.value},play(){const t=G(l);if(!t)return u.sfx("boop");const o=e[0]||a.profile?.id||s[0]?.id;o&&new x(a,[o],t.world,t.seed,{soloChallenge:!0,code:b(t.world,t.seed)}).start()}},{className:"opaque"})}export{x as Duel,j as generateDuelProblems,b as makeCode,G as parseCode,R as showDuelSetup};

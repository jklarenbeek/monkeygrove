import{E as $,b7 as m,aa as w,a1 as u,f as i,b8 as _,L as S,b9 as z,ba as q,bb as C,bc as L,aU as P,ax as g,a9 as x,aO as D,j as h,I as T,af as E}from"./index-D298CbFY.js";import{o as N,h as I,b as f}from"./ui-Cx7gNPlm.js";const k=3,v=d=>T(d,"opaque");function M(d,t,e=k){const r=[];for(let n=0;n<e;n++){const a=L(),l=new w(d*31+n*7+1),s=[];for(let o=0;o<P.problemsPerChamber;o++){const p=o>0?{world:t,rng:l,kind:s[0].kind}:{world:t,rng:l};let c=g(x(a,p),a,{world:t,rng:l});o>0&&c.kind!==s[0].kind&&(c=g(x(a,{world:t,rng:l,kind:"fetch",skill:c.skillId}),a,{world:t,rng:l})),s.push(c),D(a,c,{correct:!0,usedHint:!1,ms:4e3})}r.push(s)}return r}class b{constructor(t,e,r,n,{soloChallenge:a=!1,code:l=null,partner:s=null,onDone:o=null}={}){this.game=t,this.world=r,this.seed=n,this.code=l,this.solo=a,this.partner=s,this.onDone=o,this.players=e.map(p=>({id:p,get name(){return $(m().find(c=>c.id===p))||"?"},score:0})),this.roundsProblems=M(n,r),this.round=0,this.turn=0,this.queue=[],this.rng=new w(n^24301)}start(){this._interstitial()}_scores(){return[...this.players,...this.partner?[this.partner]:[]].map(t=>`<span style="display:inline-block;margin:0 8px;font-weight:900">${u(t.name)}: 🍌 ${t.score==null?"⏳":Number(t.score)}</span>`).join("")}_interstitial(){const t=this.players[this.turn];v(`
      <div style="flex:1"></div>
      <h2>⚔️ ${i("duel.title")}</h2>
      <div class="card" style="text-align:center">
        <div style="font-size:42px">${this.turn===0?"🐵":"🙈"}</div>
        <div style="font-size:22px;font-weight:900;margin:8px 0">${i("duel.turn",{name:u(t.name)})}</div>
        <div style="color:var(--ink-soft);font-weight:700">${i("duel.round",{n:this.round+1,total:this.roundsProblems.length})}</div>
        <div style="margin-top:8px">${this._scores()}</div>
      </div>
      <button class="btn green" id="duel-go">${i("title.start")}</button>
      <div style="flex:2"></div>
    `).querySelector("#duel-go").addEventListener("click",()=>{h.sfx("click"),this._playTurn()})}async _playTurn(){const t=this.players[this.turn];this.queue=this.roundsProblems[this.round].slice();const e=this.game,r=m().find(n=>n.id===t.id);r&&(await _(S().nextLanguage||r.lang),e.profile=z(t.id),q(e.profile.lang),C(),e.duel=this,e.currentWorld=this.world,e.combo=0,e.chamberIndex=this.round,e.refreshHudCounts(),e.runChamber())}nextProblem(){return this.queue.shift()}hasMore(){return this.queue.length>0}scoreCorrect(t){const e=this.players[this.turn];e.score+=10+Math.min(10,(t-1)*2)}scoreWrong(){}chamberDone(){const t=this.game;if(t.duel=null,!this.solo&&this.turn<this.players.length-1){this.turn++;const e=this.players[this.turn];v(`
        <div style="flex:1"></div>
        <div class="card" style="text-align:center">
          <div style="font-size:42px">🔄</div>
          <div style="font-size:22px;font-weight:900">${i("duel.pass",{name:u(e.name)})}</div>
        </div>
        <button class="btn green" id="duel-go">${i("ui.ok")}</button>
        <div style="flex:2"></div>
      `).querySelector("#duel-go").addEventListener("click",()=>this._interstitial());return}if(this.turn=0,this.round++,this.round<this.roundsProblems.length){this._interstitial();return}this._finish()}_finish(){const t=this.game;let e;if(this.solo){const n=this.players[0];e=`
        <div style="flex:1"></div>
        <h2>🏁 ${i("duel.title")}</h2>
        <div class="card" style="text-align:center">
          <div style="font-size:48px">🍌</div>
          <div style="font-size:26px;font-weight:900">${this.partner?this._scores():`${u(n.name)}: ${n.score}`}</div>
          ${this.code?`<div style="margin-top:10px;font-weight:700;color:var(--ink-soft)">${i("duel.code")}: <b>${this.code}</b></div>`:""}
        </div>
        <button class="btn green" id="duel-done">🏝️ ${i("result.home")}</button>
        <div style="flex:2"></div>`}else{const[n,a]=this.players,l=n.score===a.score?null:n.score>a.score?n:a;h.sfx("chest"),e=`
        <div style="flex:1"></div>
        <h2>🏆 ${i("duel.title")}</h2>
        <div class="card" style="text-align:center">
          <div style="font-size:48px">${l?"🏆":"🤝"}</div>
          <div style="font-size:22px;font-weight:900;margin:8px 0">
            ${l?i("duel.winner",{name:u(l.name),score:l.score}):i("duel.tie")}
          </div>
          <div>${this.players.map(s=>`<span style="margin:0 8px;font-weight:800">${u(s.name)}: 🍌 ${s.score}</span>`).join("")}</div>
        </div>
        <button class="btn green" id="duel-done">${i("ui.ok")}</button>
        <div style="flex:2"></div>`}v(e).querySelector("#duel-done").addEventListener("click",()=>this.partner?t.startHub():t.showTitle()),this.onDone?.({world:this.world,seed:this.seed,score:this.players[0].score})}}function y(d,t){return`${{tide:"T",garden:"G",stump:"S",vines:"V"}[d]||"G"}${k}-${t.toString(36).toUpperCase()}`}function O(d){const t=String(d).trim().toUpperCase().match(/^([TGSV])(\d)-([0-9A-Z]+)$/);if(!t)return null;const e={T:"tide",G:"garden",S:"stump",V:"vines"}[t[1]],r=parseInt(t[3],36);return!e||!Number.isFinite(r)?null:{world:e,seed:r}}function H(d){const t=m();let e=[],r="garden",n="",a="";const l=()=>Math.random()*2**30>>>0;N(()=>[["button",{class:"round-btn screen-close",id:"duel-back",on:{click:"close"}},"✖️"],I(`⚔️ ${i("duel.title")}`),["div",{class:"tagline"},i("duel.sub")],["div",{class:"card"},["h3",{},i("duel.pick2")],["div",{class:"tile-grid"},t.map(s=>["div",{class:"tile pressable "+(e.includes(s.id)?"equipped":""),"data-pid":s.id,on:{click:{action:"pick",with:s.id}}},["div",{class:"t-icon"},"🐵"],["div",{class:"t-name"},$(s)]])]],["div",{class:"card"},["div",{class:"menu-row"},Object.entries(E).map(([s,o])=>f(void 0,"soft",{action:"world",with:s},`${o} ${i("world."+s)}`,{"data-world":s,style:s===r?"outline:4px solid var(--sun)":null}))]],["div",{class:"menu-row"},f("duel-start","green","start",`⚔️ ${i("title.start")}`,{disabled:e.length!==2})],["div",{class:"card"},["h3",{},`🔗 ${i("duel.code")}`],["div",{style:"font-size:14px;color:var(--ink-soft);font-weight:700;margin-bottom:8px"},i("duel.code_desc")],["div",{class:"menu-row"},f("code-make","soft","make",`✨ ${i("duel.code")}`),["input",{id:"code-in",placeholder:i("duel.enter_code"),maxlength:12,value:n,on:{input:"type"},style:"font-family:inherit;font-size:17px;font-weight:800;padding:10px 14px;border-radius:14px;border:3px solid var(--cream-2);pointer-events:auto;user-select:text;width:170px;text-transform:uppercase"}],f("code-play","soft","play",`▶️ ${i("duel.play_code")}`)],["div",{id:"code-out",style:"margin-top:10px;font-size:24px;font-weight:900;text-align:center"},a]]],{close:()=>d.showTitle(),pick(s){e=e.includes(s)?e.filter(o=>o!==s):[...e,s].slice(-2),h.sfx("click")},world(s){r=s,h.sfx("click")},start:()=>new b(d,e,r,l()).start(),make(){n=a=y(r,l()),h.sfx("sparkle")},type:(s,o)=>{n=o.currentTarget.value},play(){const s=O(n);if(!s)return h.sfx("boop");const o=e[0]||d.profile?.id||t[0]?.id;o&&new b(d,[o],s.world,s.seed,{soloChallenge:!0,code:y(s.world,s.seed)}).start()}},{className:"opaque"})}export{b as Duel,M as generateDuelProblems,y as makeCode,O as parseCode,H as showDuelSetup};

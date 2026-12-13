const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/dutch-TYmZ_yQL.js","assets/unpack-ChxAXyP8.js","assets/english-CX0cjwfe.js","assets/chorus-CW1BCK1F.js","assets/index-Bh5ngc99.js","assets/index-CzQNziFG.css","assets/paper-8V5oJ1_F.js","assets/music-C5sifQJz.js","assets/instruments-DVUFdK4z.js","assets/chorus-B7RZ09--.css"])))=>i.map(i=>d[i]);
import{bM as xt,bN as tt,bO as et,bP as yt,bQ as Mt,bH as Lt,bI as ft,bR as Qt,bS as It,bT as _t,bU as Ct,bG as ut,bV as dt,a6 as pt,bW as jt,_ as z,a4 as I,I as lt,J as at,i as it,y as Rt,at as Et,bX as Ht,bY as St,k as Z,j as Tt,p as Nt}from"./index-Bh5ngc99.js";import{s as K,n as Zt,d as At}from"./music-C5sifQJz.js";import{s as U}from"./paper-8V5oJ1_F.js";import{S as X}from"./items-CBCh7cOT.js";import"./instruments-DVUFdK4z.js";function Vt(t,e,s){const r=t.skills[e],n=t.log.slice(-3).filter(l=>l.skill===e).length;return(r.n?2-yt(r.hist):2.4)*600/tt(t,e,s)/(1+n*3)}function Ot(t,e,s,{grade:r=t.years[0],skill:n,rng:l,now:o=0}={}){const a=t.years.indexOf(r);if(!l||a<0||s.course!==t.id)throw new RangeError("Invalid course, year or random stream");if(e.some(p=>p.course&&p.course!==t.id))throw new RangeError("Mixed courses");const i=xt.filter(p=>(!n||p===n)&&e.some(y=>y.skillId===p));if(!i.length)throw new RangeError("No matching items");const c=i.map(p=>Vt(s,p,o));let g=l.float()*c.reduce((p,y)=>p+y,0);const w=i.find((p,y)=>(g-=c[y])<0)||i.at(-1),f=tt(s,w,o),b=f-Mt(.65)+a*105,L=s.log.filter(p=>p.skill===w).slice(-8).reverse();function Q(p){const y=L.findIndex(_=>_.id===p.id);return Math.abs(p.difficulty-b)+(y<0?0:y===0?400:12*(8-y))}const T=l.shuffle(e.filter(p=>p.skillId===w)),H=Math.min(...T.map(Q));return{...T.find(p=>Q(p)<=H+28),course:t.id,scaffold:et(f),grade:r}}function Pt(t,e,s){return e.toLowerCase()===s.toLowerCase()?"Kijk nog eens naar de hoofdletters.":t.skillId==="verb"&&e.replace(/[dt]+$/,"")===s.replace(/[dt]+$/,"")?"Kijk naar de uitgang. "+t.hint:e.replaceAll("'","")===s.replaceAll("'","")?"Waar hoort de apostrof?":t.hint}function Wt(t,e,s){return e.toLowerCase()===s.toLowerCase()?"Check the capital letters.":e.replaceAll("'","")===s.replaceAll("'","")?"Where does the apostrophe belong? "+t.hint:t.skillId==="marks"&&e.replace(/[^\p{L}]/gu,"")===s.replace(/[^\p{L}]/gu,"")?"Read it aloud. Check the punctuation. "+t.hint:t.overseas&&e===t.overseas?"That spelling is used overseas. Try the New Zealand spelling. "+t.hint:t.sound&&e===t.sound?"It sounds right. Which meaning fits the sentence? "+t.hint:t.skillId==="verb"&&/ed$/.test(e)&&!/ed$/.test(s)?"Try a different verb form. "+t.hint:t.hint}function Dt(t,e){const s={...t};return s.options&&(s.options=e.shuffle(s.options)),s.parts&&(s.parts=e.shuffle(s.parts),s.parts.join(" ")===t.answer&&s.parts.push(s.parts.shift())),s}const ct=t=>String(t??"").normalize("NFC").trim().replace(/\s+/gu," ").replace(/[’‘]/gu,"'"),Bt=new Map([["nl",Pt],["en",Wt]]);function Ft(t,e){const s=Lt.find(i=>i.id===(t.course??ft.id)),r=Bt.get(s?.lang);if(!r)throw new RangeError("Unknown course");const n=ct(e),l=ct(t.answer);if(!n)return{empty:!0,correct:!1};const o=t.skillId==="syntax"&&!t.options,a=l===n||o&&l.toLowerCase()===n.toLowerCase();return{correct:a,message:a?t.why:r(t,n,l)}}function Gt(t,e,{correct:s,usedHint:r=!1},{now:n=0}={}){if(e.course!==t.course)throw new RangeError("Result belongs to another course");const l=t.skills[e.skillId],o=tt(t,e.skillId,n),a=!r,i=a?1:.15;return l.r=Qt(o+(l.n<20?40:24)*(i-It(o,e.difficulty)),250,1250),l.n=Math.min(999999,l.n+1),a&&(l.solo=Math.min(l.n,l.solo+1)),l.hist.push(Number(a)),l.hist.length>_t&&l.hist.shift(),t.log.push({t:n,skill:e.skillId,id:e.id,grade:e.grade,solo:a}),t.log.length>Ct&&t.log.shift(),{solo:a,rating:l.r}}const J=(t,e)=>e===0||e===1&&!!(t&1)||e===2&&!!(t&2);function Ut(t,e){if(e.id!==t.id)throw new RangeError("Wrong curriculum");const s=n=>({...n,course:t.id}),r={...e,region:t,bank:e.bank.map(s),harbour:e.harbour.map(s),tales:e.tales.map(n=>({...n,pages:n.pages.map(l=>({...l,tasks:l.tasks.map(s)}))})),state:n=>ut(n).courses[t.id]??dt(null,t),goal:(n,l)=>e.goals[n][l],nextProblem(n,l){const o=Ot(t,r.bank,n,l);return{...o,goal:r.goal(o.level,o.skillId)}},echoes:(n,l)=>Yt(e,n,l),coda:n=>zt(e,n),current:(n,l)=>D(r,n,l),start:(...n)=>$t(r,...n),practise:(...n)=>Kt(r,...n),answer:(...n)=>Xt(r,...n),advance:(...n)=>Jt(r,...n),commit:(...n)=>qt(t,...n)};return r}function Yt({words:t,tales:e},s,r){const n=s.paths[r],l=[];s.memories[r]&&l.push(t.arrivals[r]),r===2&&s.memories[3]&&l.push(t.lights);for(const o of[1,2]){if(!(n&2<<o))continue;const a=(r+o)%3;l.push(e[a].endings[s.gifts[a]-1].gift)}return s.album.tune&&l.push(t.tune),l}function zt({words:t,tales:e},s){return s.coda?[t.coda[0],...s.gifts.map((r,n)=>e[n].endings[r-1].gift),t.rooms[s.room-1],t.coda[1],t.coda[s.coda===2?2:3]]:[]}function D(t,e,s){if(e.course!==t.region.id)return null;const{tales:r,bank:n,harbour:l,region:o}=t,a=s<0?e.practice:e.books[s],i=o.years.indexOf(a?.level);if(i<0)return null;let c;if(s<0)c=a.id>=800?l[a.id-800]:n.find(g=>g.id===a.id);else{const g=r[s].pages[a.at===5?4:a.at];if(a.at===4||!g)return null;c={...g.tasks[i],level:a.level,page:g,id:1e3+s*100+a.at*10+a.level,difficulty:495+105*i}}return!c||c.sources&&c.level!==a.level?null:Dt({...c,course:o.id,goal:t.goal(c.level,c.skillId),grade:a.level,scaffold:a.scaffold},new pt(a.seed))}function W(t,e,s,r,n=1){Object.assign(t,{at:e,level:s,seed:r.int(1,4294967295),solved:!1,help:!1,misses:0,scaffold:n})}function q(t,e,s,r,n,l){const o=r===4?null:t.tales[s].pages[r===5?4:r]?.tasks[t.region.years.indexOf(n)];W(e.books[s],r,n,l,o?et(e.skills[o.skillId].r):1)}function $t(t,e,s,r,n,l,o){if(e.course!==t.region.id||!t.region.years.includes(r))return!1;if(s<0){if(D(t,e,-1)&&!e.practice.solved)return!1;const a=t.nextProblem(e,{grade:r,skill:o,rng:n,now:l});e.practice={id:a.id,focus:!!o},W(e.practice,0,r,n,a.scaffold)}else{const a=e.books[s];if(!a||a.level&&a.at!==7)return!1;q(t,e,s,0,r,n)}return!0}function Kt(t,e,s,r,n,l){if(e.course!==t.region.id||!t.region.years.includes(s))return!1;const o=D(t,e,-1),a=l==="next";if(a&&(!o||!e.practice.solved))return!1;if(l==="harbour"||a&&o.sources){const c=t.harbour[a?o.step+1:0];return c?(e.practice={id:c.id,focus:!1},W(e.practice,0,c.level,r,et(e.skills[c.skillId].r)),!0):!1}const i=a?e.practice?.focus&&o.skillId:l;return e.practice=null,$t(t,e,-1,s,r,n,i)}function Xt(t,e,s,r,n){const l=s<0?e.practice:e.books[s],o=D(t,e,s);if(!o||l.solved)return!1;const a=Ft(o,r);return a.empty?!1:(a.correct?(l.solved=!0,Gt(e,o,{correct:!0,usedHint:l.help||!!l.misses},{now:n})):(l.help=!0,l.misses=Math.min(3,l.misses+1)),a)}function Jt(t,e,s,r,n,l){const o=e.books[s];if(e.course!==t.region.id||!o?.level)return!1;if(r==="next"&&o.solved&&D(t,e,s))q(t,e,s,o.at+1,o.level,l);else if(r==="secret"&&o.at===4&&n&3)q(t,e,s,5,o.level,l);else if(r==="choose"&&o.at===7)W(o,4,o.level,l);else if(/^end[012]$/.test(r)&&(o.at===4||o.at===6)){const a=Number(r.at(-1));if(a&&(o.at!==6||!J(n,a)))return!1;o.last=a+1,o.seen|=1<<a,W(o,7,o.level,l)}else return!1;return!0}function qt(t,e,s,r,n){if(s!==e.language)return!1;const l=ut(s),o=l.courses[t.id]??dt(null,t),a=o.books.map(c=>c.at),i=r(o,K(e));if(!i||o.course!==t.id)return!1;l.courses[t.id]=o,o.books.forEach((c,g)=>{c.at===7&&a[g]!==7&&(l.gifts[g]=c.last)}),e.language=l;try{if(n())return i}catch{}return s===void 0?delete e.language:e.language=s,!1}const te=new Map([[ft,()=>z(()=>import("./dutch-TYmZ_yQL.js"),__vite__mapDeps([0,1]))],[jt,()=>z(()=>import("./english-CX0cjwfe.js"),__vite__mapDeps([2,1]))]]);async function ee(t){const e=te.get(t);if(!e)throw new RangeError("Unknown course");const{pack:s}=await e();return Ut(t,s)}function se(t,e){const s=t.filter(r=>r.localService&&r.lang.split(/[-_]/)[0].toLowerCase()===e.lang);return s.find(r=>r.lang.replace("_","-").toLowerCase()===e.locale.toLowerCase())||s[0]}const v=(t,e)=>Array.from({length:t},(s,r)=>e(r)).join(""),d=(t,e,s,r)=>`<circle cx="${t}" cy="${e}" r="${s}" fill="${r}"/>`,m=(t,e)=>`<path d="${t}" fill="${e}"/>`,re=v(52,t=>d((t*73+11)%416,(t*t*7+7)%114,t%4?.8:1.6,"#fff8cdbc")),E="#ffe296",j="#fff8d6",V="#18243e";function ne(t,e,s,r){return`<g transform="translate(${t} ${e}) scale(${s})">${m("M0 0 L-21 0 -12 -16 -18 -14 -8 -33 -14 -30 0 -58 14 -30 8 -33 18 -14 12 -16 21 0Z",r)}</g>`}function ht(t,e){return[-t,t].map(s=>d(s,0,e,V)+d(s-1,-1.5,e*.38,"white")).join("")}function oe(){const t=`<path d="M0 0H82Q18 32 71 150H0" fill="#102640"/>
    <path d="M40 118Q14 71 54 7M43 69Q51 40 122 1" stroke="#28475a" stroke-width="9" fill="none"/>
    ${v(8,s=>d(6+17*s,2-s*2,28-s,s%2?"#0e3749":"#14505a"))}
    ${v(6,s=>`<path stroke="#26585b" stroke-width="2" d="M${56+s*11} 0v${80-s*12}"/>${d(56+s*11,80-s*12,3,E)}`)}
    ${v(7,s=>d(s*19,146+s*2,34-s*2,["#165560","#0d3a4b","#137066"][s%3]))}`,e=`<path d="M9 10Q40 9 32 30Q17 33 4 14" fill="#ec7a66" stroke="${E}" stroke-width="2"/>
    <path d="M4 -2Q34 -36 66 -31Q60 8 12 13" fill="#ffe3a3" stroke="${j}" stroke-width="3"/>
    ${m("M13 1Q35 -20 56 -24Q42 -1 16 6Z","#f3ab49")}
    ${d(38,-12,8,"#b65259")}${d(38,-12,5,"#43325b")}${d(39,-14,2,"#fff4bd")}
    <path d="M6 -8Q10 -23 20 -24" stroke="${V}" stroke-width="3" fill="none"/>${d(20,-24,3,E)}`;return`${v(15,s=>ne(s*33,138,.8+s%4*.32,"#1160659c"))}
    ${m("M0 115Q116 92 213 123Q338 86 420 118V150H0","#123756")}
    ${m("M194 150Q250 135 205 123Q291 132 236 150","#e9c278")}
    ${t}<g transform="translate(420) scale(-1 1)">${t}</g>
    <g transform="translate(210 68)"><g class="lt-float">
    ${e}<g transform="scale(-1 1)">${e}</g>
    <ellipse cy="11" rx="8" ry="17" fill="#442858"/>
    ${d(0,0,15,V)}${d(0,2,12,"#ffc252")}${ht(5,3)}
    <g transform="translate(-16 14)"><rect width="32" height="19" rx="2" fill="${j}"/>
    ${m("M0 0L16 12 32 0L16 8Z","#c27b54")}${d(16,10,3.8,"#ca534f")}</g></g></g>`}function le(){return`${v(5,t=>`<g transform="translate(${16+t*93} ${125-13*(t%2)})">
    <rect x="-18" y="-18" width="36" height="36" fill="#273966"/>
    ${m("M-25 -18L0 -39 25 -18Z","#bd5a68")}<rect x="-8" y="-13" width="9" height="11" fill="${E}"/></g>`)}
    <g transform="translate(214 67)"><g class="lt-float">
    ${m("M-92 -18C-71 -60 24 -47 52 -7Q77 12 92 -22Q70 -42 72 -54Q95 -56 105 -37Q118 -53 138 -46Q127 -18 105 -18C100 42 -26 64 -80 27Q-106 10 -92 -18","#21518a")}
    ${m("M-90 -17C-65 -58 12 -42 46 -9Q55 11 20 24Q-36 45 -88 18Q-101 4 -90 -17","#498ec4")}
    ${m("M-91 14Q-41 41 23 19Q-20 62 -80 27Z","#fff2c6")}
    ${m("M-17 11Q12 50 39 32Q28 9 1 4","#306b9f")}
    ${m("M-76 -28Q-63 -64 -24 -54Q-7 -50 -3 -36L-7 -28Q-42 -38 -76 -28","#ff9381")}
    ${v(6,t=>d(-71+t*13,-28-5*Math.sin(t*.62),7,"#ffc19b"))}
    ${d(-42,-49,3,j)}${d(-25,-43,3,j)}${d(-58,-41,3,j)}
    ${d(-59,-2,7,V)}${d(-61,-4,2.4,"white")}<ellipse cx="-46" cy="8" rx="8" ry="4" fill="#ef96a1"/>
    <path fill="none" stroke="${V}" stroke-linecap="round" stroke-width="3" d="M-91 9Q-82 18 -73 8"/>
    ${v(4,t=>d(10+t*10,-13+t*5,3.6,"#a5e5e5"))}</g></g>
    ${v(3,t=>`<path fill="${["#75e4de","#1f9fb4","#145485"][t]}" d="M-40 ${120+t*11} ${v(8,e=>`q16 ${e%2?-13:12} 32 0t32 0`)}V165H-40Z"/>`)}
    ${v(8,t=>`<circle cx="${t%2?70+t*4:320+t*6}" cy="${20+t*13}" r="${3+t%3}" fill="none" stroke="#e0fcfcad" stroke-width="1.5"/>`)}`}function ae(t){return`${v(2,e=>`<g transform="translate(${e*420} 0) scale(${e?-1:1} 1)">
    ${v(6,s=>d(4+s*23,104+s*3,40-s%3*8,"#ed9e8d"))}
    ${v(5,s=>d(s*22,134+s*3,49-s%3*10,"#915280"))}</g>`)}
    <g transform="translate(246 68) rotate(9)">
    ${m("M-33 -12H33L39 90H-39Z","#653956")}${m("M-25 0H14L18 90H-32Z","#ab5953")}
    ${m("M-45 -16L-13 -50 0 -68 12 -50 45 -16Z","#372950")}
    ${m("M-37 -21L-10 -49 0 -60 -10 -21Z","#776297")}
    <rect x="-43" y="-20" width="86" height="6" fill="${E}"/>
    ${d(0,6,30,V)}${d(0,6,26,E)}${d(0,6,22,j)}
    <g transform="translate(0 6)">${v(12,e=>`<path transform="rotate(${30*e})" stroke="#773745" stroke-width="2" d="M0 -21v4"/>`)}
    <path stroke="#572c42" stroke-width="3.5" stroke-linecap="round" d="M0 -14V0L10 3" fill="none" transform="rotate(${t*30})"/></g>
    ${v(3,e=>`<rect x="${-24+e*17}" y="45" width="10" height="21" rx="5" fill="${E}"/>`)}</g>
    ${m("M0 126Q45 101 125 124T250 132Q360 90 420 110V150H0","#352858")}
    <g transform="translate(144 90)"><g class="lt-float">
    ${m("M-28 -27L-10 -19Q0 -22 9 -19L28 -27Q23 -17 26 -6C36 44 -36 44 -26 -6Z","#793f45")}
    ${d(-11,0,14,j)}${d(11,0,14,j)}${ht(11,7)}
    ${m("M-5 5H5L0 12Z","#f38a35")}${m("M-16 18Q-13 9 0 15Q12 9 16 18Q8 22 0 18Q-8 22 -16 18","#8ee9dc")}
    </g></g>`}function st(t,e=0,s=!1){const r=[["#0c294d","#27877d","#c2ee88"],["#172c64","#3674ae","#78e7df"],["#45285e","#cf6472","#ffd774"]][t],n="lt-sky-"+t,l=[206,300,182][t];return`<svg class="lt-art" viewBox="0 0 420 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs><linearGradient id="${n}" x2="0" y2="1">${r.map((o,a)=>`<stop offset="${a/2}" stop-color="${o}"/>`).join("")}</linearGradient></defs>
    <rect width="420" height="150" fill="url(#${n})"/>${re}
    ${d(l,59,61,"#ffe68429")}${d(l,59,49,"#ffec9f4d")}${d(l,59,37,"#fff2bb")}
    ${[oe,le,ae][t](e)}
    <g class="lt-glints">${v(s?22:7+e,o=>`<path d="M0 -6L1 -1L5 0L1 1L0 6L-1 1L-5 0L-1 -1Z"
      transform="translate(${(o*113+53)%410} ${(o*73+21)%124+12})" fill="${o%2?j:E}"/>`)}</g></svg>`}const $=(t,e,s="",r="")=>`<button type="button" class="${s}" data-lt="${t}" ${r}>${e}</button>`,M=t=>`<p>${I(t)}</p>`,S=(t,e)=>t.year+" "+e,gt=t=>$("home",t.shelf),rt=t=>$("music",t.music,"lt-night"),mt=t=>[1,2,4].filter(e=>e&t).length,B=(t,e)=>e[t.region.lang==="nl"?0:1];function A(t,e,s,r=""){return`<section class="lt-wrap">
    <header>${$("back","‹","lt-night",`aria-label="${t.back}"`)}
    <h2>${e}</h2><strong>${r}</strong></header>
    <div role="alert" class="lt-error"></div>${s}</section>`}function ie(t,e,s,r,n){const l=r.at===7?t.end+" "+mt(r.seen)+"/3":r.level?t.resume+" · "+S(t,r.level):t.open,o=n.paths[s]&3?"✧ "+t.secret:"";return $("book"+s,`${st(s,r.at,!!r.last)}
    <span class="lt-caption"><strong>${e.title}</strong><span>${e.hook}</span>
    <small>${l} ${o}</small></span>`,"lt-cover")}function ce({words:t,region:e,tales:s},r,n,l){const o=r.books.filter(i=>i.last).length,a=n.gifts.filter(Boolean).length;return A(t,t.title,`<div class="lt-tools">
    <div class="lt-row">${t.year}
    ${e.years.map(i=>$("grade"+i,i,"",`aria-pressed="${l===i}"`)).join("")}</div>
    ${$("studio","✎ "+t.studio,"lt-gold")}</div>
    <p>${t.welcome}</p>
    <div class="lt-covers">${s.map((i,c)=>ie(t,i,c,r.books[c],n)).join("")}</div>
    ${a>o?`<small>${t.island} · ${a}/3</small>`:""}
    <div class="lt-row">${n.coda?$("coda",t.door,"lt-gold"):""}
    ${rt(t)}</div>
    <small>${t.yearNote}</small>`,o+"/3")}function fe(t,e,s){const{words:r,harbour:n}=t,l=t.current(e,-1),o=Object.entries(X).map(([a,i])=>{const c=e.skills[a];return $("skill-"+a,`${B(t,i)}<small>${c.n?c.solo+" / "+c.n:r.fresh}</small>`)});return A(r,r.studio,`<div class="lt-paper">
    ${l?$("resume","▶ "+r.continue+" "+B(t,X[l.skillId])+" · "+S(r,e.practice.level),"lt-gold"):""}
    <p>${r.practice}</p>
    ${$("mix",r.mix,"lt-mint")}
    ${$("skill-harbour",r.source+" · "+S(r,n[0].level))}
    <div class="lt-skills">${o.join("")}</div>
    ${l&&!e.practice.solved?`<small>${r.replace}</small>`:""}
    </div>`,S(r,s))}function bt(t,e){return`<details><summary>✎ ${t.write}</summary>
    ${M(e.tell)}
    <label>${t.privacy}
    <textarea rows="4" autocomplete="off" spellcheck="false" maxlength="1200"></textarea></label>
    ${M(t.review)}</details>`}function ue(t,e,s,r,n,l){const o=t.words,a=e.endings[s.last-1];return`<div class="lt-paper"><strong>✧ ${o.relics[n]} · ${mt(s.seen)}/3 ${o.endings}</strong>
    ${M(a.text)}
    <div class="lt-callout">${M(a.gift)}
    ${o.names[n]} ${o.visitor} · ${B(t,Zt[n+2])}</div>
    ${r.coda?$("coda",o.unlock,"lt-gold"):""}
    ${bt(o,e)}
    ${$("home",o.follow,"lt-mint")}
    <div class="lt-row">${$("choose",o.choose)}
    ${$("replay",o.replay+" · "+S(o,l))}</div>${rt(o)}</div>`}function de(t,e,s,r,n){const l=t.words,o=r.paths[n],a=s.at===4,i=a&&o&3,c=e.gates.filter((w,f)=>!J(o,f+1)),g=e.endings.map((w,f)=>!J(o,f)||a&&f?"":$("end"+f,(s.seen&1<<f?"✓ ":"")+w.label,f?"lt-mint":""));return`<div class="lt-paper">
    <strong>${l.ending}</strong>
    ${i?t.echoes(r,n).map(M).join("")+$("secret",l.path,"lt-gold"):""}
    ${g.join("")}
    ${c.length?`<div class="lt-callout">
      ${l.keys}
      ${c.map(w=>`<small>✧ ${w}</small>`).join("")}</div>`:""}
    ${gt(l)}</div>`}function pe(t,e,s){return t.options?t.options.map((n,l)=>$("opt"+l,I(n))).join(""):`<form>${t.parts?`<output class="lt-built"></output><div class="lt-row">
      ${t.parts.map((n,l)=>$("tile"+l,I(n),"",'aria-pressed="false"')).join("")}
      </div>${$("undo","↶ "+e.undo)}`:`<input type="text" aria-labelledby="lt-prompt" maxlength="140" autocomplete="off" lang="${s}"
       autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${e.placeholder}">`}<button type="submit" class="lt-gold">${e.check}</button></form>`}function vt(t,e,s,r=""){if(!s.help)return I(r);const n=s.misses>=(e.scaffold===0?1:2);return`<span>${I(r||e.hint)}${n?`<br>${t.example} <b>${I(e.answer)}</b>`:""}</span>`}function Y(t,e,s,r){const{words:n,region:l,harbour:o}=t,a=e.page?n.next:n.another;return`<div class="lt-paper lt-task">
    <small>${B(t,X[e.skillId])} ${r?$("speak","▷ "+n.speak):""}</small>
    <strong id="lt-prompt" lang="${l.lang}">${I(e.prompt)}</strong>
    ${s.solved?`<div class="lt-callout" role="status" tabindex="-1">
      <strong>✓ ${I(e.answer)}</strong>${M(e.why)}<small>${I(e.goal)}</small></div>
      ${e.page?M(e.page.reveal):""}${e.tell?bt(n,e):""}
      ${e.step===o.length-1?$("studio",n.done,"lt-gold"):$("next",a+" ›","lt-gold")+(e.page?"":$("studio",n.other))}`:`${pe(e,n,l.lang)}<div class="lt-row">${$("hint",n.hint)}
      <div class="lt-hint" role="status">${vt(n,e,s)}</div></div>`}
    </div>`}function $e(t,e,s,r,n,l,o){const a=t.words;if(n?.sources){const b=n.sources.map(([L,Q])=>`<div><strong>${I(L)}</strong>${M(Q)}</div>`);return A(a,a.cases[n.step<7?0:1],`<div class="lt-spread"><article class="lt-paper">${b.join("")}</article>
        ${Y(t,n,e.practice,o)}</div>`,n.step+1+"/"+t.harbour.length)}if(r<0)return A(a,a.studio,Y(t,n,e.practice,o),S(a,n.grade));const i=e.books[r],c=t.tales[r],g=i.at<4?a.page+" "+(i.at+1)+"/4":i.at===5?a.secret:a.last,w=`<article class="lt-leaf">${st(r,i.at,i.solved||i.at===7)}
    <small>${g} · ${S(a,i.level)}</small>
    ${i.at===5?t.echoes(s,r).map(M).join(""):""}
    ${n?M(n.page.text):""}
    </article>`,f=n?Y(t,n,i,o):i.at===7?ue(t,c,i,s,r,l):de(t,c,i,s,r);return A(a,c.title,`<div class="lt-spread">${w}${f}</div>`,"✧")}function he(t,e){const s=t.words;return A(s,s.door,`<div class="lt-paper">
    <div class="lt-triptych">${t.tales.map((r,n)=>st(n,7,!0)).join("")}</div>
    ${t.coda(e).map(M).join("")}
    ${e.coda===2?$("song","♫ "+s.song,"lt-gold"):""}
    <small>${s.turn}</small>
    <div class="lt-row">${gt(s)}${rt(s)}</div></div>`,"3/3")}function ge(t){let e=!1;const s=window.speechSynthesis,r=()=>{e&&s.cancel(),e=!1},n=()=>se(s?.getVoices()||[],t);function l(o){if(e)return r();const a=n();if(!a)return;const i=[o.page?.text,...(o.sources||[]).flat(),o.prompt,...o.options||[]].filter(Boolean).join(" "),c=new SpeechSynthesisUtterance(i);c.lang=a.lang,c.voice=a,c.rate=.9,c.onend=c.onerror=()=>{e=!1},e=!0,s.speak(c)}return{read:l,stop:r,voice:n}}async function Qe(t,e,s=!1){const r=lt(at().lang),{profile:n,mode:l}=t;if(!r||!n||n!==it())return;const o=Rt("","lt-screen","moon");o.lang=r.lang;const a=()=>o.isConnected&&lt(at().lang)===r&&t.profile===n&&t.mode===l&&it()===n;o.textContent=U("De boeken gaan open…","Opening the books…");let i;try{i=await ee(r)}catch{if(!a())return;o.innerHTML=`<section class="lt-wrap" role="alert">${U("Je boeken konden niet laden.","Your books could not load.")}
      <button>${U("Terug","Back")}</button></section>`,o.querySelector("button").onclick=e;return}a()&&me({game:t,course:i,profile:n,valid:a,root:o,back:e,fromConcert:s})}function me({game:t,course:e,profile:s,valid:r,root:n,back:l,fromConcert:o}){const{region:a,words:i,answer:c,current:g,commit:w,start:f,practise:b,advance:L}=e,Q=u=>n.querySelector(u),T=new pt(Date.now()),H=ge(a);let N=s.language,p=e.state(N);const y=s.curriculum?.groep||Number(Et(s.curriculum)?.split("_").at(-1))||6;let _=p.grade||Ht(a,y,St(s.curriculum)),R,x=-1,O,F,G;const kt=()=>x<0?p.practice:p.books[x],P=u=>{const h=r()&&w(s,N,u,Nt);if(!h){const k=Q(".lt-error");return k.textContent=i.save,k.scrollIntoView({block:"nearest"}),!1}return N=s.language,p=N.courses[a.id],h};function C(u,h=!1){H.stop(),R=u,R!=="read"&&(x=-1),O=R==="read"&&g(p,x);const k=K(s);Z.overlay(["bloom","coast","lanterns"][x]||"moon"),n.innerHTML=R==="home"?ce(e,p,k,_):R==="studio"?fe(e,p,_):R==="coda"?he(e,k):$e(e,p,k,x,O,_,H.voice()),F=O&&be({answer:c,w:i,q:O,get:Q,mark:kt,edit:P,i:x,show:C}),n.scrollTop=0,(h&&Q("[role=status]")||n).focus({preventScroll:!0}),h&&Q(".lt-task .lt-gold").scrollIntoView({block:"nearest"})}function nt(u){P(h=>b(h,_,T,Date.now(),u))&&C("read")}function ot(u,h=!1){(h||!p.books[u].level)&&!P(k=>f(k,u,_,T))||(x=u,Z.pad(x),C("read"))}function wt(u){if(G?.stop(),G=null,!r()||s.language!==N){H.stop(),n.isConnected&&Tt();return}if(u==="song"){const{album:h}=K(s);h.tune&&(G=At({id:6,input:h.tune},h,!0));return}if(u==="speak")return H.read(O);if(H.stop(),u==="back")return R==="home"?l():C(R==="read"&&x<0?"studio":"home");if(u==="music"){if(o)return l();const h=Q("section");return z(async()=>{const{chorus:k}=await import("./chorus-CW1BCK1F.js");return{chorus:k}},__vite__mapDeps([3,4,5,6,7,8,9])).then(({chorus:k})=>{r()&&h.isConnected&&k(t,l)})}if(["studio","home","coda"].includes(u))return C(u);if(u.startsWith("grade")){const h=Number(u.at(-1));return!a.years.includes(h)||_===h||!P(k=>(k.grade=h,!0))?void 0:(_=h,C("home"))}if(u.startsWith("book"))return ot(Number(u.at(-1)));if(u==="replay")return ot(x,!0);if(u==="mix"||u.startsWith("skill-"))return nt(u.split("-")[1]);if(u==="resume")return C("read");if(F&&/^(hint|opt|tile|undo|submit)/.test(u))return F(u);if(x<0&&u==="next")return nt("next");P((h,k)=>L(h,x,u,k.paths[x],T))&&(u.startsWith("end")&&Z.comboTone(8),C("read"))}ve(n,wt),C("home")}function be({answer:t,w:e,q:s,get:r,mark:n,edit:l,i:o,show:a}){const i=[];function c(f){const b=r(".lt-hint");b.innerHTML=vt(e,s,n(),f),b.scrollIntoView({block:"nearest"})}function g(f){if(!s||n().solved)return;if(!f?.trim())return c(e.empty);const b=l(L=>t(L,o,f,Date.now()));if(b){if(!b.correct){c(b.message);return}Z.comboTone(n().at+2),a("read",!0)}}function w(f){f===-1?i.pop():i.includes(f)?i.splice(i.indexOf(f),1):i.push(f),r("output").textContent=i.map(b=>s.parts[b]).join(" "),s.parts.forEach((b,L)=>r(`[data-lt=tile${L}]`).setAttribute("aria-pressed",i.includes(L))),Z.pad(i.length)}return f=>{if(f==="hint"){(n().help||l(b=>((o<0?b.practice:b.books[o]).help=!0,!0)))&&c();return}if(f.startsWith("opt"))return g(s.options[Number(f.at(-1))]);if(f.startsWith("tile"))return w(Number(f.at(-1)));if(f==="undo")return w(-1);if(f==="submit")return s.parts&&i.length<s.parts.length?c(e.all):g(s.parts?r("output").textContent:r("input").value)}}function ve(t,e){t.onclick=s=>{const r=s.target.closest("button[data-lt]");!r||!t.contains(r)||(Z.sfx("click"),e(r.dataset.lt))},t.onsubmit=s=>{s.preventDefault(),e("submit")},t.onkeydown=s=>{s.stopPropagation(),s.key==="Escape"&&!s.repeat&&(s.preventDefault(),e("back"))}}export{Qe as language};

const a=[["🧥","#6a4389","#ec9b69","🌙","🪡"],["🌫️","#245582","#9ad9da","⛵","🐳"],["🌳","#164f57","#f8ca77","🐸","☂️"],["📖","#494c9f","#ddb1e2","🪶","🎈"],["🚂","#724866","#ffbc64","🧳","🕰️"],["🪸","#174e83","#6bd6c3","🐚","🫧"],["🐉","#3d437f","#83d7fe","❄️","🏮"],["🗺️","#43296b","#fc9897","🦋","🌟"]],n=t=>a[t][0],r=(t,s,o,c)=>`<text x="${t}" y="${s}" font-size="${o}" text-anchor="middle">${c}</text>`;function h(t=7){const[s,o,c,f,d]=a[t],l=Array.from({length:28},(i,e)=>`<circle cx="${(e*83+t*31)%360}" cy="${(e*e+t*5)%75}" r="${e%4===1?1.6:.8}" fill="#ffefc0"/>`).join("");return`<svg class="vz-theatre" viewBox="0 0 360 125" aria-hidden="true">
    <defs><linearGradient id="vz-dusk" x2="0%" y2="100%"><stop stop-color="${o}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>
    <path fill="url(#vz-dusk)" d="M0 0h360v125H0z"/>${l}
    <circle cx="${t%2?88:273}" cy="43" r="22" fill="#ffe9ad"/>
    <path fill="#292a57" opacity=".53" d="M0 87L53 44l35 34 36-15 58 26 54-22 52 16 37-41 35 41v42H0z"/>
    <path fill="#143657" d="M0 89Q70 80 114 99Q178 70 245 95Q320 81 360 95V125H0z"/>
    <path fill="none" stroke="#fddc97" stroke-dasharray="3 5" stroke-width="2" d="M14 110Q201 91 344 110"/>
    ${r(62,103,27,f)}${r(298,103,29,d)}
    <g class="vz-orbit">${r(180,90,68,s)}</g></svg>`}export{n as i,h as s};

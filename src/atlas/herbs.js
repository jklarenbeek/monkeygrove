import { friend } from '../screens/figures.js';

// Two labelled shop samples, never a guide to identifying wild plants.
const sprig = `<path d="M56 77Q55 50 61 24" fill="none" stroke="#326343" stroke-width="4"/>` +
  [0,1,2].map((n) => [-1,1].map(side => `<g transform="translate(${57+n*2} ${74-n*16}) scale(${side*(1-n*.16)} ${1-n*.16}) rotate(${-n*11})">
    <path d="M0 0L6 -11L8 -8L14 -16L16 -13L23 -18L25 -15L37 -18L30 -8L33 -7L23 -2L25 1L14 3L15 5L5 3Z"
      fill="${['#087a52','#269d54','#67bf43'][n]}" stroke="#126b41" stroke-width="1.5"/>
    <path d="M1 0L30 -14M11 -5L13 -11M16 -7L22 -5" fill="none" stroke="#d7f882" stroke-width="1.7"/></g>`).join('')).join('');
const bark = [0,1,2].map(i => `<g transform="translate(${32+i*21} ${25+i%2*4}) rotate(${i*13-13})">
  <rect x="-9" y="0" width="18" height="58" rx="6" fill="#b85628" stroke="#7b351d" stroke-width="2"/>
  <path d="M-5 5V48M2 25V55" stroke="#e68943" stroke-width="4"/>
  <ellipse rx="9" ry="5" fill="#71341f" stroke="#ffa85d" stroke-width="2"/>
  <path d="M7 1Q-1 -5 -4 0T2 1" stroke="#fcaa6b" fill="none" stroke-width="2"/></g>`).join('');

export function jar(pick) {
  if (pick !== 'mint' && pick !== 'cinnamon') return '';
  return `<svg width="114" viewBox="0 0 116 102" style="max-width:100%" aria-hidden="true">
    <ellipse cx="58" cy="94" rx="49" ry="6" fill="#74341c38"/>
    <path d="M23 15V22Q12 25 12 35V81Q12 94 25 94H91Q104 94 104 81V35Q104 25 93 22V15Z" fill="#dbf9f8" stroke="#237780" stroke-width="3"/>
    ${pick === 'mint' ? sprig : bark}
    <path d="M20 33V59" stroke="white" stroke-width="6" stroke-linecap="round"/>
    <rect x="18" y="4" width="80" height="13" rx="5" fill="#cb7837" stroke="#753919" stroke-width="3"/>
    <path d="M25 9H88" stroke="#ffcb67" stroke-width="3"/></svg>`;
}

export function counter(key) {
  const artwork = {
    label: friend('🐒') + ' 🏷️ 💨', bark: jar('cinnamon'), custom: '📖 🍃 👨‍👩‍👧', study: '🧪 🧐 🫖',
    share: '🌳 🛶 💬', wild: '🌿 🔍 🌱',
  };
  return `<div aria-hidden="true" style="background:repeating-linear-gradient(90deg,#ffdcc0 0 28px,#fff3d4 28px 56px);border-bottom:7px solid #a85830;border-radius:15px;padding:8px;font-size:2em">
    ${artwork[key] || jar('mint') + ' ' + friend('🐒')}</div>`;
}

// The pantry of a shop: one shelf per ingredient, with every packet that is there and an empty
// place for every packet that still fits. Six of twelve is something to see, not only to read.
import './pantry.css';

const art = {
  flour: '<path d="M6 8q8-4 16 0l2 18q-10 4-20 0z" fill="#fff4dc"/><path d="M6 8q8 4 16 0l-1-4q-7 3-14 0z" fill="#e2cda6"/><path d="M5 14h18l.8 7H4.300z" fill="#e4a64a"/><path d="M14 14.500v6M11.500 16l2.500 2 2.500-2" stroke="#fff4dc" stroke-width="1.600" fill="none"/>',
  berries: '<path d="M3 14h22l-3 12H6z" fill="#8fd0c0"/><path d="M3 14h22l-.6 3H3.600z" fill="#5fae9c"/><g fill="#5a55c8"><circle cx="8" cy="11" r="4"/><circle cx="20" cy="11" r="4"/></g><g fill="#e0476b"><circle cx="14" cy="10" r="4.500"/><circle cx="11" cy="6.500" r="3"/><circle cx="17.500" cy="6.500" r="3"/></g>',
  milk: '<path d="M7 11l4-6h7l4 6v16H7z" fill="#f7fbff"/><path d="M11 5h7l4 6H7z" fill="#cfe4f2"/><path d="M7 16h15v7H7z" fill="#4c9fdc"/><path d="M11 2h7v3h-7z" fill="#4c9fdc"/>',
  dough: '<path d="M3 20h22v6H3z" fill="#9aa7ad"/><path d="M5 20q0-12 9-12t9 12z" fill="#f3dcae"/><path d="M8 16q2-5 6-5" stroke="#fff3d6" stroke-width="2" fill="none" stroke-linecap="round"/>',
  sauce: '<path d="M7 9h14q3 2 3 5v12H4V14q0-3 3-5z" fill="#d94a35"/><path d="M7 4h14v5H7z" fill="#f0ba49"/><path d="M4 15h20v7H4z" fill="#fff4dc"/><circle cx="14" cy="18.500" r="2.600" fill="#d94a35"/>',
  cheese: '<path d="M2 17L20 5q6 4 6 12z" fill="#ffdc6e"/><path d="M2 17h24v9H2z" fill="#f5b63c"/><g fill="#d8932a"><circle cx="8" cy="21.500" r="2.200"/><circle cx="17" cy="20.500" r="1.700"/><circle cx="21.500" cy="23.500" r="1.500"/></g>',
  tomato: '<circle cx="14" cy="17" r="10" fill="#e8483a"/><path d="M8 14q2-4 5-4" stroke="#ff9a86" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M14 9l-6-2 4-1 2-4 2 4 4 1z" fill="#4c9f45"/>',
  mushroom: '<path d="M10 16h8l1 10H9z" fill="#fff1d8"/><path d="M2 17Q3 5 14 5t12 12z" fill="#dd4f3f"/><g fill="#fff1e0"><circle cx="9" cy="12" r="2"/><circle cx="17" cy="10" r="2.400"/></g>',
  carrot: '<path d="M8 10h12l-6 17z" fill="#f58a2e"/><path d="M10.500 15h4M12 20h3" stroke="#d96c16" stroke-width="1.600"/><path d="M14 10L8 3l5 2 1-4 1 4 5-2z" fill="#54a84c"/>',
};
const packet = id => `<svg aria-hidden="true" viewBox="0 0 28 28">${art[id] || art.flour}</svg>`;

// Many shelves under each other are lower, so that they still fit on one page.
export const shelf = (id, count, limit, many) => ['div', { class: 'pantry-shelf' + (many ? ' low' : ''), 'aria-hidden': 'true', style: `--row:${limit > 12 ? Math.ceil(limit / 2) : many ? 12 : 6}` },
  Array.from({ length: limit }, (_, i) => ['i', i < count ? { innerHTML: packet(id) } : { class: 'free' }])];

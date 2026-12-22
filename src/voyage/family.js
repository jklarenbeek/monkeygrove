import { t, explorerName } from '../i18n.js';
import { say } from '../atlas/paper.js';
import { appendExplorer, profiles } from '../state.js';
import { SKILLS } from '../language/items.js';
import { documentLanguage, languages } from '../locales.js';
import { card, grid, button, panel, tip, esc } from './ui.js';
import { pilot } from './pilot.js';
import { encode, decode, limit } from './transfer.js';
import { focus, goals, periods } from './growth.js';
import '../atlas/map.css';

function label(row) {
  return row.verbal ? say(...SKILLS[row.id]) : t('skill.' + row.id);
}

export function family(ctx, back) {
  const { p, w, course, lang } = ctx;
  const title = t('voyage.family');
  const home = () => family(ctx, back);
  if (!p) return transfer(ctx, back);
  const now = Date.now(), all = goals(p, course, now);
  const heading = esc(explorerName(p));
  const progress = (monthly, verbal) => {
    const chosen = verbal ? course.state(p.language) : p.math;
    const format = new Intl.DateTimeFormat(documentLanguage(lang), monthly ? { month: 'short' } : { day: 'numeric', month: 'short' });
    const data = periods(chosen, now, monthly, !verbal);
    const max = Math.max(1, ...data.map(r => r.count));
    const chart = data.map(r => `<div class="vz-period">
      <small>${format.format(r.from)}</small><div style="width:${r.count * 100 / max}%"><i style="width:${r.count ? r.solo * 100 / r.count : 0}%"></i></div>
      <b>${r.count ? r.solo + '/' + r.count : '–'}</b></div>`).join('');
    const list = all.filter(r => r.verbal === verbal);
    const goal = focus(list);
    const buttons = {
      'vz-weeks': () => progress(false, verbal), 'vz-months': () => progress(true, verbal),
      'vz-verbal': () => progress(monthly, true), 'vz-number': () => progress(monthly, false),
      'vz-pilot': () => pilot(ctx, home),
      'vz-transfer': () => transfer(ctx, home),
    };
    const pill = (key, name, on) => button('vz-' + key, name, on ? 'at-gold' : '');
    const advice = goal ? card(`<h3>🌱 ${w.focus} · ${esc(label(goal))}</h3>
      <p>${w[goal.kind]} · ${w.why}</p><small>${t('atlas.map')} → ${t('voyage')} → ${w.focus}</small>`) : '';
    const table = list.map(row => `<p class="vz-goal"><span>${esc(label(row))} (${row.n})</span><b>${w[row.kind]}</b></p>`).join('');
    panel(title, card(heading) + button('vz-transfer', '📁 ' + w.move, 'at-mint') +
      grid(pill('number', w.arithmetic, !verbal) + pill('verbal', '📖 ' + languages[p.lang]?.[0], verbal) +
        pill('weeks', w.weeks, !monthly) + pill('months', w.months, monthly)) +
      card(chart + '<small>' + w.counts + '</small>' + (!verbal ? '<p>' + t('parents.independent_note') + '</p>' : '')) + advice + card('<h3>' + w.goals + '</h3>' + table) +
      button('vz-pilot', '🔎 ' + w.test, 'at-link'), buttons, back);
  };
  progress(false, false);
}

function transfer(ctx, back) {
  const { p, w } = ctx;
  const again = () => transfer(ctx, back);
  function confirm(data) {
    const taken = new Set(profiles().map(explorerName));
    let n = 1;
    while (taken.has(t('start.alias', { n }))) n++;
    const name = t('start.alias', { n });
    const add = () => {
      if (!appendExplorer(data, n, name)) return tip(w.save);
      panel(w.move, card('✓ ' + esc(name)) + button('vz-ok', w.next, 'at-mint'), { 'vz-ok': back }, back);
    };
    panel(w.move, card(languages[data.lang][0] + ' · ' + esc(name)) +
      button('vz-add', w.import, 'at-gold'), { 'vz-add': add }, again);
  }
  const exportFile = () => {
    const a = document.createElement('a');
    const blob = new Blob([encode(p)], { type: 'application/json' });
    if (blob.size > limit) return tip(w.invalid);
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = 'monkeygrove-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  const root = panel(w.move, card(w.moveInfo) +
    (p ? button('vz-export', '↓ ' + w.download, 'at-mint') : '') +
    button('vz-import', '↑ ' + w.upload) + '<input hidden type="file" accept=".json,application/json">',
  { 'vz-export': exportFile, 'vz-import': () => input.click() }, back);
  const input = root.querySelector('input');
  input.onchange = async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    const text = file.size <= limit ? await file.text().catch(() => '') : '';
    if (!root.isConnected) return;
    const data = decode(text);
    if (!data) return tip(w.invalid);
    confirm(data);
  };
}

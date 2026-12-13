import { loadActivity } from '../scenes/load.js';
import { stageLabel, topicLabel } from './school.js';
import { expeditionReport } from './expedition-report.js';
// Parents dashboard overlay: pedagogy blurb, curriculum coverage (with optional
// pack/birthday/stage/strictness controls), business coverage, and the per-skill
// accuracy overview.
import { render, backBtn, esc, PET_EMOJI } from './core.js';
import { routes } from '../math/trail.js';
import { t, explorerName } from '../i18n.js';
import { coverageForReport, getPack, listPacks } from '../curriculum/index.js';
import { functioneringsniveau, schoolStage } from '../curriculum/placement.js';
import { memoryAnalytics } from '../memory/engine.js';
import { money, businessModeLabel } from './business-labels.js';
import { STAGE_MODES } from '../stage/data.js';
import { parentWonders } from '../story/wonders.js';

// The deeper "cohesion of nature" reveals (SUPER_PROMPT Phase 7) — a door, not a
// worksheet: gentle "did you know" cards for the parent about the one structure under
// the whole game (the Gem Tree's 64 = the I Ching = the 64 codons of DNA; change one
// line at a time). Opt-in reading, never on the clock.
function wondersHtml() {
  const cards = parentWonders();
  if (!cards.length) return '';
  return `<div class="card">
    <h3>✨ ${t('parents.wonders')}</h3>
    ${cards.map((w) => `
      <div style="margin-bottom:10px">
        <div style="font-weight:800">${t(w.titleKey)}</div>
        <div style="font-size:14px;line-height:1.5;color:var(--ink-soft)">${t(w.bodyKey)}</div>
      </div>`).join('')}
  </div>`;
}

export function curriculumPackLabel(pack) {
  if (pack.titleKey === pack.countryKey) return t(pack.titleKey);
  const country = pack.countryKey ? t(pack.countryKey) : pack.countryCode || pack.id;
  return `${country} - ${t(pack.titleKey)}`;
}

const familyLink = () => `<button class="btn soft" id="vz-family">📊 ${t('voyage.family')}</button>`;

function connect(el, profile, back) {
  el.querySelector('#vz-family').onclick = async () => {
    const current = () => el.isConnected;
    const mod = await loadActivity(import('../voyage/voyage.js'), current);
    return mod?.voyage(profile, back, current, true);
  };
}

export function showParentProfileSelect({ profiles = [], onChoose, onBack }) {
  const el = render(`
    ${backBtn()}
    <h2>${esc(t('parents.choose_child'))}</h2>
    ${familyLink()}
    ${profiles.length ? `
      <div class="card parent-picker-card">
        <div class="tile-grid parent-profile-grid">
          ${profiles.map((profile) => {
            const petId = profile.avatar?.creature || profile.avatar?.pet || profile.pets?.[0] || 'bunny';
            const pet = PET_EMOJI[petId] || '🐵';
            const pack = profile.curriculum?.packId ? getPack(profile.curriculum.packId) : null;
            const stage = pack ? displayStage(pack, profile.curriculum) : null;
            const stageText = pack && stage ? stageLabel(pack, stage) : '';
            return `
              <button class="tile parent-profile-tile" data-parent-profile="${esc(profile.id)}">
                <span class="t-icon">${pet}</span>
                <span class="t-name">${esc(explorerName(profile))}</span>
                ${stageText ? `<span class="t-price">${esc(stageText)}</span>` : ''}
              </button>`;
          }).join('')}
        </div>
      </div>`
      : `<div class="card parent-picker-card"><p>${esc(t('parents.no_profiles'))}</p></div>`}
  `);
  el.querySelector('#scr-back').addEventListener('click', onBack);
  connect(el, null, onBack);
  el.querySelectorAll('[data-parent-profile]').forEach((button) => {
    button.addEventListener('click', () => onChoose?.(button.dataset.parentProfile));
  });
}

// The stage to display: parent/age stage when known, else the child-said groep
// (an unsure-trail profile has no age estimate, but after Mimi's Check it does
// have a groep — better than "Stage ?").
function displayStage(pack, curriculum) {
  return schoolStage(curriculum);
}

// The read-only "where is this child right now" card: country / path / stage /
// working level as chips, plus any watch-outs from the last check. Deliberately has
// NO editable controls — the adjustable knobs live in their own settings card below,
// so a parent can read the status at a glance without wading through form fields.
function curriculumStatusHtml(profile, report) {
  if (!profile?.curriculum || !report) return '';
  const pack = getPack(profile.curriculum.packId);
  const stage = displayStage(pack, profile.curriculum);
  const checkup = profile.curriculum.checkup;
  const level = functioneringsniveau(profile.curriculum);
  const topics = pack.stages.find(s => s.id === stage)?.skills;
  return `
    <div class="card">
      <h3>${esc(t('parents.curriculum'))}</h3>
      <div class="curriculum-meta">
        ${pack.locale ? '' : `<div class="chip">${esc(t('parents.country'))}: ${esc(pack.countryKey ? t(pack.countryKey) : pack.countryCode || pack.id)}</div>`}
        <div class="chip">${esc(t('parents.curriculum_pack'))}: ${esc(t(pack.titleKey))}</div>
        ${profile.curriculum.birthDate ? `<div class="chip">${esc(t('parents.birthday'))}: ${esc(profile.curriculum.birthDate)}</div>` : ''}
        <div class="chip">${esc(t('parents.stage'))}: ${esc(stageLabel(pack, stage))}</div>
        ${profile.curriculum.groep ? `<div class="chip">${esc(t('parents.groep'))}: ${esc(stageLabel(pack, 'grade_' + profile.curriculum.groep))}</div>` : ''}
        ${level ? `<div class="chip">${esc(t('parents.level'))}: ≈ ${esc(pack.locale ? stageLabel(pack, 'grade_' + level.grade) + (level.top ? '+' : '') : level.label)}</div>` : ''}
        ${checkup?.completed && checkup.on ? `<div class="chip">${esc(t('parents.last_check'))}: ${esc(checkup.on)}</div>` : ''}
      </div>
      ${topics ? `<p class="parent-note"><strong>${t('math.topics')}</strong> · ${topics.map(skill =>
        esc(topicLabel(pack, stage, skill))).join(' · ')}</p>` : ''}
      ${checkup?.misconceptions?.length ? `
      <div class="parent-note">${esc(t('parents.misconceptions'))}</div>
      <div class="curriculum-objectives">
        ${checkup.misconceptions.map((tag) => `<span class="curriculum-pill partial">${esc(t(`misconception.${tag}`))}</span>`).join('')}
      </div>` : ''}
    </div>`;
}

// The coverage card: one progress bar + objective pills per curriculum domain.
// Its own card so the "how far along" detail no longer competes with the status
// chips and the editable controls for space.
function curriculumCoverageHtml(profile, report, businessReport = null, stageReport = null) {
  if (!profile?.curriculum || !report) return '';
  const pack = getPack(profile.curriculum.packId);
  const coverage = coverageForReport(pack.id, report, { business: businessReport, stage: stageReport });
  const domains = Object.values(coverage.domains).filter((d) => d.total > 0);
  if (!domains.length) return '';
  return `
    <div class="card">
      <h3>${esc(t('parents.coverage'))}</h3>
      <div class="parent-note">${esc(t('parents.coverage_intro'))}</div>
      ${domains.map((d) => `
        <div class="curriculum-domain">
          <div class="skill-row">
            <div class="s-name">${esc(t(d.labelKey))}</div>
            <div class="s-bar"><div class="s-fill" style="width:${Math.round((d.covered / Math.max(1, d.total)) * 100)}%"></div></div>
            <div class="curriculum-count">${d.covered}/${d.total}</div>
          </div>
          <div class="curriculum-objectives">
            ${d.objectives.map((o) => `<span class="curriculum-pill ${o.coverage}">${esc(t(o.titleKey))} · ${esc(t(`parents.${o.coverage}`))}</span>`).join('')}
          </div>
        </div>
      `).join('')}
    </div>`;
}

// The editable controls, gathered into their own clearly-labelled card so parents
// know exactly which of the numbers above they can change: pack, birthday, stage,
// targeting, Memory Grove, and the "ask Mimi for a new check" action.
function curriculumSettingsHtml(profile) {
  if (!profile?.curriculum) return '';
  const pack = getPack(profile.curriculum.packId);
  const packs = listPacks();
  const stage = displayStage(pack, profile.curriculum);
  const strictness = profile.curriculum.strictness || 'soft';
  const memoryOn = !!profile.memory?.enabled;
  return `
    <div class="card">
      <h3>${esc(t('parents.settings_title'))}</h3>
      <div class="parent-note">${esc(t('parents.settings_intro'))} ${esc(t('math.hint'))}</div>
      <div class="curriculum-controls">
        <label>
          <span>${esc(t('parents.curriculum_pack'))}</span>
          <select data-pack>
            ${packs.map((p) => `<option value="${esc(p.id)}" ${p.id === pack.id ? 'selected' : ''}>${esc(curriculumPackLabel(p))}</option>`).join('')}
          </select>
        </label>
        <label>
          <span>${esc(t('parents.birthday'))}</span>
          <input type="date" data-birth-date value="${esc(profile.curriculum.birthDate || '')}">
        </label>
        <label>
          <span>${esc(t('parents.stage'))}</span>
          <select data-stage>
            ${!stage ? '<option value="" selected disabled>—</option>' : ''}
            ${pack.stages.map((s) => `<option value="${esc(s.id)}" ${s.id === stage ? 'selected' : ''}>${esc(stageLabel(pack, s.id))}</option>`).join('')}
          </select>
        </label>
        <label>
          <span>${esc(t('parents.strictness'))}</span>
          <select data-strictness>
            <option value="soft" ${strictness === 'soft' ? 'selected' : ''}>${esc(t('parents.strictness_soft'))}</option>
            <option value="strict" ${strictness === 'strict' ? 'selected' : ''}>${esc(t('parents.strictness_strict'))}</option>
          </select>
        </label>
        <label>
          <span>${esc(t('parents.memory'))}</span>
          <select data-memory>
            <option value="on" ${memoryOn ? 'selected' : ''}>${esc(t('parents.memory_on'))}</option>
            <option value="off" ${!memoryOn ? 'selected' : ''}>${esc(t('parents.memory_off'))}</option>
          </select>
        </label>
      </div>
      <div class="parent-note">${esc(t('parents.memory_hint'))}</div>
      <div class="menu-row" style="justify-content:flex-start">
        ${profile.flags?.checkupRequested
          ? `<div class="chip">✓ ${esc(t('parents.check_requested'))}</div>`
          : `<button class="btn soft" data-request-checkup>${esc(t('parents.request_check'))}</button>`}
      </div>
    </div>`;
}

function parentBusinessHtml(businessReport, packId) {
  if (!businessReport) return '';
  const modes = Object.entries(businessReport.modes || {});
  const shops = Object.entries(businessReport.shops || {});
  // Per-shop breakdown: bakery vs pizzeria orders + profit today, so parents see each
  // shop's activity separately (the objective coverage below still spans both shops).
  const shopLines = shops.map(([id, s]) => `
    <div class="skill-row">
      <div class="s-name">${esc(t('business.zone.' + id))}</div>
      <div style="font-size:12px;color:var(--ink-soft);min-width:150px;text-align:right">
        ${esc(t('business.orders_served', { n: s.ordersServed || 0 }))} · ${esc(money(s.profitCents))}
      </div>
    </div>`).join('');
  return `
    <div class="card">
      <h3>${esc(t('parents.business'))}</h3>
      <div class="curriculum-meta">
        <div class="chip">${esc(t('business.orders_served', { n: businessReport.ordersServed || 0 }))}</div>
        <div class="chip">${esc(t('business.profit'))}: ${esc(money(businessReport.profitCents))}</div>
      </div>
      ${shopLines}
      <div class="curriculum-objectives">
        ${modes.map(([id, mode]) => {
          const coverage = mode?.coverage || 'partial';
          const label = businessModeLabel(id, packId) || t('parents.business');
          return `<span class="curriculum-pill ${esc(coverage)}">${esc(label)} · ${esc(t(`parents.${coverage}`))}</span>`;
        }).join('')}
      </div>
    </div>`;
}

// The music stage's per-song practice, mirroring the business panel — song titles with
// a covered/started/ready pill each, so parents see Kiki's stage feeds real objectives.
function parentStageHtml(stageReport) {
  if (!stageReport) return '';
  const modes = Object.entries(stageReport.modes || {});
  if (!modes.some(([, mode]) => (mode.attempts || 0) > 0)) return '';
  return `
    <div class="card">
      <h3>${esc(t('parents.stage_practice'))}</h3>
      <div class="curriculum-objectives">
        ${modes.map(([id, mode]) => {
          const coverage = mode?.coverage || 'playable';
          const label = t(STAGE_MODES[id]?.titleKey || 'stage.songs');
          return `<span class="curriculum-pill ${esc(coverage)}">${esc(label)} · ${esc(t(`parents.${coverage}`))}</span>`;
        }).join('')}
      </div>
    </div>`;
}

// Memory Grove analytics (docs/06 §4.7/§7): adoption + walk tallies and the key
// signal — recall accuracy on anchored vs comparable unanchored facts. Hidden
// until the child has actually used the feature.
function parentMemoryHtml(profile) {
  const a = memoryAnalytics(profile);
  if (!a.anchorsAdopted && !a.walksBuilt) return '';
  const pct = (r) => (r == null ? '—' : `${Math.round(r * 100)}%`);
  const rateRow = (labelKey, rate, n) => `
    <div class="skill-row">
      <div class="s-name">${esc(t(labelKey))}</div>
      <div class="s-bar"><div class="s-fill" style="width:${Math.round((rate || 0) * 100)}%"></div></div>
      <div style="font-size:12px;color:var(--ink-soft);min-width:110px;text-align:right">${pct(rate)} · ${esc(t('parents.attempts', { n }))}</div>
    </div>`;
  return `
    <div class="card">
      <h3>🧠 ${esc(t('parents.memory'))}</h3>
      <div class="curriculum-meta">
        <div class="chip">${esc(t('parents.memory_anchors', { n: a.anchorsAdopted }))}</div>
        <div class="chip">${esc(t('parents.memory_walks', { n: a.walksBuilt }))}</div>
        ${a.bestWalkStreak ? `<div class="chip">${esc(t('parents.memory_streak', { n: a.bestWalkStreak }))}</div>` : ''}
      </div>
      <div class="tagline" style="color:var(--ink-soft);text-shadow:none;margin-bottom:6px">${esc(t('parents.memory_recall'))}</div>
      ${rateRow('parents.memory_anchored', a.anchoredRate, a.anchoredN)}
      ${rateRow('parents.memory_unanchored', a.unanchoredRate, a.unanchoredN)}
      ${a.memFirstN || a.modelFirstN ? `
        <div class="tagline" style="color:var(--ink-soft);text-shadow:none;margin:10px 0 6px">${esc(t('parents.memory_ab'))}</div>
        ${rateRow('parents.memory_memfirst', a.memFirstRate, a.memFirstN)}
        ${rateRow('parents.memory_modelfirst', a.modelFirstRate, a.modelFirstN)}` : ''}
      ${a.probeCount ? `
        <div class="tagline" style="color:var(--ink-soft);text-shadow:none;margin:10px 0 6px">${esc(t('parents.memory_probe'))}</div>
        <div class="curriculum-meta">
          ${a.probePre != null ? `<div class="chip">${esc(t('parents.memory_probe_pre', { n: Math.round(a.probePre * 100) }))}</div>` : ''}
          ${a.probePost != null ? `<div class="chip">${esc(t('parents.memory_probe_post', { n: Math.round(a.probePost * 100) }))}</div>` : ''}
        </div>` : ''}
    </div>`;
}

function letterReport({ used }) {
  const steps = ['read', 'plan', 'count'].filter((_, i) => used & (1 << i))
    .map((step) => t('parentGuide.' + step)).join(', ');
  const recap = steps ? t('parentGuide.tried', { steps }) : t('parentGuide.alone');
  const first = used & -used;
  return `<p>✉️ ${esc(recap)}</p><p>🏠 ${esc(t('parentGuide.ask' + first))}</p>`;
}

function studied(profile) {
  return Object.values(profile?.language?.courses || {}).some(c => c.log.length);
}

function shortReport(profile) {
  const last = profile.grove?.sharing;
  const did = last?.completed ? t(last.scene === 'picnic' ? 'start.rolls' : 'start.coconuts', {
    n: Math.floor(Number(last.total) / Number(last.groups)), k: Number(last.groups),
    how: t(last.aided ? 'start.helped' : 'start.alone'),
    spare: Number(last.total) % Number(last.groups) ? t('start.spare') : '',
  }) : t(profile.math?.log?.length || studied(profile) ? 'start.played' : 'start.empty');
  return `<section class="card family-summary">
    <h3>${esc(explorerName(profile))}</h3><p>${esc(did)}</p>
    ${profile.post?.mimi ? letterReport(profile.post.mimi)
    : `<p>🧺 ${t('start.next')}</p><p>🏠 ${t(last?.total === 8 ? 'start.other' : 'start.home')}</p>`}
  </section>`;
}

function trailReport(trail) {
  const rows = routes.filter((id) => trail?.[id]);
  if (!rows.length) return '';
  const row = (id) => {
    const { solo, done, level } = trail[id];
    const next = ['sharing', 'lanterns'].includes(id) ? '' : ' · ' + t('trail.level' + level);
    return `<p>${esc(t('trail.' + id))} <b>${solo}/${done}</b>${esc(next)}</p>`;
  };
  return `<section class="card" data-trail><h3>${esc(t('trail.title'))}</h3>
    <p>${esc(t('trail.about'))}</p>${rows.map(row).join('')}</section>`;
}

export function showParents({ report, details = false, profile, onReopen, businessReport = null, stageReport = null, onClose, onCurriculumChange, onRequestCheckup = null, onMemoryToggle = null, onClearGuide = null }) {
  const el = render(`
    ${backBtn()}
    <h2>${t('parents.title')}</h2>
    ${familyLink()}
    ${profile ? shortReport(profile) : ''}
    ${studied(profile) ? '<div data-language-report></div>' : ''}
    <details class="family-details" ${details ? 'open' : ''}>
    <summary class="btn soft">${t('start.details')}</summary>
    <div class="card"><p style="margin:0;font-size:15px;line-height:1.5">${t('parents.body')}</p></div>
    ${profile?.post?.mimi && onClearGuide ? `<section class="card">
      <h3>${esc(t('parentGuide.title'))}</h3>
      <p>${esc(t('parentGuide.explain'))}</p>
      <button class="btn soft" data-clear-guide>${esc(t('parentGuide.clear'))}</button>
      <p role="status" data-guide-status></p>
    </section>` : ''}
    ${trailReport(profile?.trail)}
    ${profile && report ? `
    ${curriculumStatusHtml(profile, report)}
    ${onCurriculumChange ? curriculumSettingsHtml(profile) : ''}
    ${expeditionReport(profile)}
    ${curriculumCoverageHtml(profile, report, businessReport, stageReport)}
    ${parentBusinessHtml(businessReport, profile.curriculum?.packId)}
    ${parentStageHtml(stageReport)}
    ${parentMemoryHtml(profile)}
    <div class="card">
      <h3>${t('parents.skills')} — ${esc(explorerName(profile))}</h3>
      ${Object.entries(report.worlds).map(([w, info]) => info.skills.filter((s) => s.n > 0).map((s) => `
        <div class="skill-row">
          <div class="s-name">${t(s.nameKey)}</div>
          <div class="s-bar"><div class="s-fill" style="width:${Math.round(s.acc10 * 100)}%"></div></div>
          <div style="font-size:12px;color:var(--ink-soft);min-width:90px;text-align:right">
            ${Math.round(s.acc10 * 100)}% · ${t('parents.attempts', { n: s.n })}${s.mastered ? ' · 🌟' : ''}
          </div>
        </div>`).join('')).join('') || '<p style="font-size:14px;color:var(--ink-soft)">—</p>'}
    </div>` : ''}
    ${wondersHtml()}
    </details>
  `);
  el.querySelector('#scr-back').addEventListener('click', onClose);
  connect(el, profile, onReopen || onClose);
  const language = el.querySelector('[data-language-report]');
  if (language) import('../language/report.js').then(({ languageReport }) => {
    if (language.isConnected) language.innerHTML = languageReport(profile.language);
  });
  el.querySelector('[data-pack]')?.addEventListener('change', (e) => {
    onCurriculumChange?.({ packId: e.target.value });
  });
  el.querySelector('[data-birth-date]')?.addEventListener('change', (e) => {
    onCurriculumChange?.({ birthDate: e.target.value });
  });
  el.querySelector('[data-stage]')?.addEventListener('change', (e) => {
    onCurriculumChange?.({ confirmedStage: e.target.value });
  });
  el.querySelector('[data-strictness]')?.addEventListener('change', (e) => {
    onCurriculumChange?.({ strictness: e.target.value });
  });
  el.querySelector('[data-request-checkup]')?.addEventListener('click', () => {
    onRequestCheckup?.();
  });
  el.querySelector('[data-clear-guide]')?.addEventListener('click', () => {
    if (!onClearGuide()) el.querySelector('[data-guide-status]').textContent = t('parentGuide.failed');
  });
  el.querySelector('[data-memory]')?.addEventListener('change', (e) => {
    onMemoryToggle?.(e.target.value === 'on');
  });
}

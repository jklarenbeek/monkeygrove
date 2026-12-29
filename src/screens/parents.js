// Parents dashboard overlay: pedagogy blurb, curriculum coverage (with optional
// pack/birthday/stage/strictness controls), business coverage, and the per-skill
// accuracy overview. A changed setting redraws the numbers in place, so opened
// sections and the scroll position stay as the parent left them.
import { loadActivity } from '../scenes/load.js';
import { open, heading, button, closeButton } from '../ui.js';
import { explorer, shown } from './figures.js';
import { stageLabel, topicLabel } from './school.js';
import { expeditionReport } from './expedition-report.js';
import { routes } from '../math/trail.js';
import { t, explorerName } from '../i18n.js';
import { coverageForReport, getPack, listPacks } from '../curriculum/index.js';
import { functioneringsniveau, schoolStage } from '../curriculum/placement.js';
import { memoryAnalytics } from '../memory/engine.js';
import { money, businessModeLabel } from './business-labels.js';
import { STAGE_MODES } from '../stage/data.js';
import { parentWonders } from '../story/wonders.js';
import { helpActions, helpCard } from './help.js';
import { confirmRemoval } from './explorers.js';
import { budget } from '../atlas/rainy-plan.js';
import { chapters } from '../atlas/kite-cases.js';
import { fares } from '../town/fare-cases.js';

// What appflow.js needs for this page only, so it arrives together with it.
export { aggregateBusinessReport } from '../business/engine.js';
export { stageReport } from '../stage/engine.js';

const SOFT = 'color:var(--ink-soft)';
const card = (title, ...content) => ['div', { class: 'card' }, ['h3', {}, title], content];
const chip = (...text) => ['div', { class: 'chip' }, text.join(': ')];
const note = text => ['div', { class: 'parent-note' }, text];
/** '2026-12-25' as a parent writes it: "25 dec 2026". The day stays on one line. */
export function day(date, lang = document.documentElement.lang || 'en') {
  const at = new Date(date);
  return isNaN(at) ? String(date) : new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeZone: 'UTC' }).format(at).replaceAll(' ', '\u00a0');
}
const paragraph = text => ['p', {}, text];
const pill = (coverage, ...text) => ['span', { class: 'curriculum-pill ' + coverage }, text.join(' · ')];
const pills = content => ['div', { class: 'curriculum-objectives' }, content];
const row = (name, ...content) => ['div', { class: 'skill-row' }, ['div', { class: 's-name' }, name], content];
const bar = share => ['div', { class: 's-bar' }, ['div', { class: 's-fill', style: `width:${Math.round(share * 100)}%` }]];
const aside = (width, text) => ['div', { style: `font-size:calc(12px * var(--text-scale));${SOFT};min-width:${width}px;text-align:right` }, text];

// The deeper "cohesion of nature" reveals (SUPER_PROMPT Phase 7) — a door, not a
// worksheet: gentle "did you know" cards for the parent about the one structure under
// the whole game (the Gem Tree's 64 = the I Ching = the 64 codons of DNA; change one
// line at a time). Opt-in reading, never on the clock.
function wondersCard() {
  const cards = parentWonders();
  return cards.length > 0 && card(`✨ ${t('parents.wonders')}`, cards.map(w => ['div', { style: 'margin-bottom:10px' },
    ['div', { style: 'font-weight:800;font-size:calc(16px * var(--text-scale))' }, t(w.titleKey)],
    ['div', { style: `font-size:calc(14px * var(--text-scale));line-height:1.5;${SOFT}` }, t(w.bodyKey)]]));
}

export function curriculumPackLabel(pack) {
  if (pack.titleKey === pack.countryKey) return t(pack.titleKey);
  const country = pack.countryKey ? t(pack.countryKey) : pack.countryCode || pack.id;
  return `${country} - ${t(pack.titleKey)}`;
}

const familyLink = () => button('vz-family', 'soft', 'family', `📊 ${t('voyage.family')}`);

async function family(root, profile, back) {
  const current = () => root.isConnected;
  const mod = await loadActivity(import('../voyage/voyage.js'), current);
  return mod?.voyage(profile, back, current, { parent: true });
}

export function showParentProfileSelect({ profiles = [], onChoose, onBack }) {
  const root = open(() => [
    closeButton(),
    heading(t('parents.choose_child')),
    familyLink(),
    ['div', { class: 'card parent-picker-card' }, profiles.length
      ? ['div', { class: 'tile-grid parent-profile-grid' }, profiles.map((profile) => {
        const { curriculum } = profile;
        const pack = curriculum?.packId && getPack(curriculum.packId);
        const stage = pack && schoolStage(curriculum);
        return ['button', { class: 'tile parent-profile-tile', 'data-parent-profile': profile.id, on: { click: { action: 'choose', with: profile.id } } },
          ['span', { class: 't-icon' }, shown(explorer(profile))],
          ['span', { class: 't-name' }, explorerName(profile)],
          stage && ['span', { class: 't-price' }, stageLabel(pack, stage)]];
      })]
      : paragraph(t('parents.no_profiles'))],
  ], {
    close: onBack,
    choose: id => onChoose?.(id),
    family: () => { family(root, null, onBack); },
  })();
}

// The read-only "where is this child right now" card: country / path / stage /
// working level as chips, plus any watch-outs from the last check. Deliberately has
// NO editable controls — the adjustable knobs live in their own settings card below,
// so a parent can read the status at a glance without wading through form fields.
// The stage is the parent's or the age's when known, else the child-said groep.
function curriculumStatus({ curriculum }) {
  const pack = getPack(curriculum.packId), stage = schoolStage(curriculum);
  const { birthDate, groep, checkup } = curriculum;
  const level = functioneringsniveau(curriculum);
  const topics = pack.stages.find(s => s.id === stage)?.skills;
  return card(t('parents.curriculum'),
    ['div', { class: 'curriculum-meta' },
      !pack.locale && chip(t('parents.country'), pack.countryKey ? t(pack.countryKey) : pack.countryCode || pack.id),
      chip(t('parents.curriculum_pack'), t(pack.titleKey)),
      birthDate && chip(t('parents.birthday'), birthDate),
      chip(t('parents.stage'), stageLabel(pack, stage)),
      groep > 0 && chip(t('parents.groep'), stageLabel(pack, 'grade_' + groep)),
      level && chip(t('parents.level'), '≈ ' + (pack.locale ? stageLabel(pack, 'grade_' + level.grade) + (level.top ? '+' : '') : level.label)),
      checkup?.completed && checkup.on && chip(t('parents.last_check'), day(checkup.on))],
    topics && ['p', { class: 'parent-note' }, ['strong', {}, t('math.topics')],
      ' · ' + topics.map(skill => topicLabel(pack, stage, skill)).join(' · ')],
    checkup?.misconceptions?.length > 0 && [
      note(t('parents.misconceptions')),
      pills(checkup.misconceptions.map(tag => pill('partial', t(`misconception.${tag}`))))]);
}

// The coverage card: one progress bar + objective pills per curriculum domain.
// Its own card so the "how far along" detail no longer competes with the status
// chips and the editable controls for space.
function curriculumCoverage(profile, report, businessReport = null, stageReport = null) {
  const pack = getPack(profile.curriculum.packId);
  const coverage = coverageForReport(pack.id, report, { business: businessReport, stage: stageReport });
  const domains = Object.values(coverage.domains).filter((d) => d.total > 0);
  return domains.length > 0 && card(t('parents.coverage'), note(t('parents.coverage_intro')),
    domains.map(d => ['div', { class: 'curriculum-domain' },
      row(t(d.labelKey), bar(d.covered / d.total), ['div', { class: 'curriculum-count' }, `${d.covered}/${d.total}`]),
      pills(d.objectives.map(o => pill(o.coverage, t(o.titleKey), t(`parents.${o.coverage}`))))]));
}

const option = (value, label) => ['option', { value }, label];
const field = (label, control) => ['label', {}, ['span', {}, label], control];
const select = (name, value, options) =>
  ['select', { ['data-' + name]: true, value, on: { change: name } }, options];

// The editable controls, gathered into their own clearly-labelled card so parents
// know exactly which of the numbers above they can change: pack, birthday, stage,
// targeting, Memory Grove, and the "ask Mimi for a new check" action.
function curriculumSettings({ curriculum, memory, flags }) {
  const pack = getPack(curriculum.packId), stage = schoolStage(curriculum);
  return card(t('parents.settings_title'),
    note(`${t('parents.settings_intro')} ${t('math.hint')}`),
    ['div', { class: 'curriculum-controls' },
      field(t('parents.curriculum_pack'), select('pack', pack.id, listPacks().map(p => option(p.id, curriculumPackLabel(p))))),
      field(t('parents.birthday'), ['input', { type: 'date', 'data-birth-date': true, value: curriculum.birthDate || '', on: { change: 'birthday' } }]),
      field(t('parents.stage'), select('stage', stage || '', [
        !stage && ['option', { value: '', disabled: true }, '—'], pack.stages.map(s => option(s.id, stageLabel(pack, s.id)))])),
      field(t('parents.strictness'), select('strictness', curriculum.strictness || 'soft', [
        option('soft', t('parents.strictness_soft')), option('strict', t('parents.strictness_strict'))])),
      field(t('parents.memory'), select('memory', memory?.enabled ? 'on' : 'off', [
        option('on', t('parents.memory_on')), option('off', t('parents.memory_off'))]))],
    note(t('parents.memory_hint')),
    ['div', { class: 'menu-row', style: 'justify-content:flex-start' }, flags?.checkupRequested
      ? chip(`✓ ${t('parents.check_requested')}`)
      : button(undefined, 'soft', 'check', t('parents.request_check'), { 'data-request-checkup': true })]);
}

// Both shops together, then one line per shop, so parents see the activity of the
// bakery and the pizzeria apart (the coverage below still spans both shops).
function parentBusiness(businessReport, packId) {
  if (!businessReport) return null;
  const { modes = {}, shops = {}, ordersServed, profitCents } = businessReport;
  const served = n => t('business.orders_served', { n: n || 0 });
  // The bakery and the other shops practise the same skill in several jobs. Name it once.
  const bySkill = new Map();
  for (const [id, { coverage = 'partial' }] of Object.entries(modes)) {
    const label = businessModeLabel(id, packId) || t('parents.business');
    bySkill.set(label, [...bySkill.get(label) || [], coverage]);
  }
  return card(t('parents.business'),
    ['div', { class: 'curriculum-meta' }, chip(served(ordersServed)), chip(t('business.profit'), money(profitCents))],
    Object.entries(shops).map(([id, shop]) => row(t('business.zone.' + id), aside(150, `${served(shop.ordersServed)} · ${money(shop.profitCents)}`))),
    pills([...bySkill].map(([label, all]) => {
      const coverage = all.every(c => c === all[0]) ? all[0] : 'partial';
      return pill(coverage, label, t(`parents.${coverage}`));
    })));
}

// The music stage's per-song practice, mirroring the business panel — song titles with
// a covered/started/ready pill each, so parents see Kiki's stage feeds real objectives.
function parentStage(stageReport) {
  const modes = Object.entries(stageReport?.modes || {});
  return modes.some(([, mode]) => mode.attempts > 0) && card(t('parents.stage_practice'),
    pills(modes.map(([id, { coverage = 'playable' }]) => pill(coverage, t(STAGE_MODES[id]?.titleKey || 'stage.songs'), t(`parents.${coverage}`)))));
}

// Memory Grove analytics (docs/06 §4.7/§7): adoption + walk tallies and the key
// signal — recall accuracy on anchored vs comparable unanchored facts. Hidden
// until the child has actually used the feature.
function parentMemory(profile) {
  const a = memoryAnalytics(profile);
  if (!a.anchorsAdopted && !a.walksBuilt) return null;
  const rate = (name, share, n) => row(t('parents.memory_' + name), bar(share || 0),
    aside(110, `${share == null ? '—' : `${Math.round(share * 100)}%`} · ${t('parents.attempts', { n })}`));
  const above = (margin, name) => ['div', { class: 'tagline', style: `${SOFT};text-shadow:none;margin:${margin}` }, t('parents.memory_' + name)];
  const count = (name, n) => chip(t('parents.memory_' + name, { n }));
  return card(`🧠 ${t('parents.memory')}`,
    ['div', { class: 'curriculum-meta' }, count('anchors', a.anchorsAdopted), count('walks', a.walksBuilt),
      a.bestWalkStreak > 0 && count('streak', a.bestWalkStreak)],
    above('0 0 6px', 'recall'),
    rate('anchored', a.anchoredRate, a.anchoredN),
    rate('unanchored', a.unanchoredRate, a.unanchoredN),
    (a.memFirstN || a.modelFirstN) > 0 && [above('10px 0 6px', 'ab'),
      rate('memfirst', a.memFirstRate, a.memFirstN),
      rate('modelfirst', a.modelFirstRate, a.modelFirstN)],
    a.probeCount > 0 && [above('10px 0 6px', 'probe'), ['div', { class: 'curriculum-meta' },
      a.probePre != null && count('probe_pre', Math.round(a.probePre * 100)),
      a.probePost != null && count('probe_post', Math.round(a.probePost * 100))]]);
}

function letterReport({ used }) {
  const steps = ['read', 'plan', 'count'].filter((_, i) => used & (1 << i))
    .map((step) => t('parentGuide.' + step)).join(', ');
  return [
    paragraph('✉️ ' + (steps ? t('parentGuide.tried', { steps }) : t('parentGuide.alone'))),
    paragraph('🏠 ' + t('parentGuide.ask' + (used & -used)))];
}

function studied(profile) {
  return Object.values(profile?.language?.courses || {}).some(c => c.log.length);
}

function shortReport(profile) {
  const last = profile.grove?.sharing;
  const mathAt = profile.math?.log?.at(-1)?.t || 0;
  const readingAt = Math.max(0, ...Object.values(profile.language?.courses || {}).map(c => c.log.at(-1)?.t || 0));
  const sharing = last?.completed && (last.at || 0) >= Math.max(mathAt, readingAt);
  const did = sharing ? t(last.scene === 'picnic' ? 'start.rolls' : 'start.coconuts', {
    n: Math.floor(Number(last.total) / Number(last.groups)), k: Number(last.groups),
    how: t(last.aided ? 'start.helped' : 'start.alone'),
    spare: Number(last.total) % Number(last.groups) ? t('start.spare') : '',
  }) : t(profile.math?.log?.length || studied(profile) ? 'start.played' : 'start.empty');
  const followUp = sharing ? [paragraph(`🧺 ${t('start.next')}`), paragraph(`🏠 ${t(last.total === 8 ? 'start.other' : 'start.home')}`)]
    : paragraph(`🏠 ${t(readingAt > mathAt ? 'parents.read_next' : 'parents.math_next')}`);
  return ['section', { class: 'card family-summary' },
    ['h3', {}, explorerName(profile)], paragraph(did),
    profile.post?.mimi && readingAt <= mathAt ? letterReport(profile.post.mimi) : followUp];
}

function pockets(key, row, label) {
  function describe(plan) {
    const { need, goal, amounts } = budget(key, plan);
    return [need, goal, 'spare'].map((name, i) => label(name) + ' ' + amounts[i]).join(' · ');
  }
  const first = row.firstPlan ? describe(row.firstPlan) : '…';
  if (!row.answer) return first + ' → …';
  const last = describe(row.plan);
  return first === last ? first : first + ' → ' + last;
}

function caseReport(flags, { id, cases }, prefix, icon) {
  const records = flags?.[id];
  const label = key => /^\d+$/.test(key) ? key : t(prefix + key);
  const rows = cases.filter(([key]) => records?.[key]);
  return rows.length > 0 && ['section', { class: 'card', ['data-' + id]: true },
    ['h3', {}, icon + label('title')], paragraph(label('family')),
    rows.map(([key, a, b, correct]) => {
      const { first, helped, answer } = records[key];
      const pick = first === a || first === b ? label(first) : '…';
      const result = answer !== correct ? ' → …' : first === correct ? '' : ' → ' + label(correct);
      return ['p', {}, label(key), ['br'], ['b', {}, id === 'rainy' && records[key].plan ? pockets(key, records[key], label) : pick + result],
        ' · ' + t(helped ? 'start.helped' : 'start.alone')];
    })];
}

function trailReport(trail) {
  const rows = routes.filter((id) => trail?.[id]);
  return rows.length > 0 && ['section', { class: 'card', 'data-trail': true }, ['h3', {}, t('trail.title')],
    paragraph(t('trail.about')),
    rows.map((id) => {
      const { solo, done, level } = trail[id];
      return ['p', {}, t('trail.' + id) + ' ', ['b', {}, `${solo}/${done}`],
        !['sharing', 'lanterns'].includes(id) && ' · ' + t('trail.level' + level)];
    })];
}

function skillReport(profile, report) {
  const practised = [...Object.values(report.worlds), report.business].filter(Boolean).flatMap(world => world.skills.filter(s => s.n > 0));
  return card(`${t('parents.skills')} — ${explorerName(profile)}`, note(t('parents.independent_note')), practised.length
    ? practised.map(s => row(t(s.nameKey), bar(s.independent || 0),
      aside(90, `${s.independent == null ? '—' : Math.round(s.independent * 100) + '%'} · ${t('parents.attempts', { n: s.n })}${s.independentMastered ? ' · 🌟' : ''}`)))
    : ['p', { style: 'font-size:calc(14px * var(--text-scale));' + SOFT }, '—']);
}

// `profile` is the live player: a callback changes it, and the next draw shows it.
// The reports count what was practised, so no setting on this screen changes them.
export function showParents({ report, details = false, profile, onReopen, businessReport = null, stageReport = null, onClose, onCurriculumChange, onRequestCheckup = null, onMemoryToggle = null, onClearGuide = null, onRemove = null }) {
  let language = '', guideFailed = false;
  const help = { along: false };
  const taught = profile?.curriculum && report;
  const draw = open(() => [
    closeButton(),
    heading(t('parents.title')),
    familyLink(),
    profile && shortReport(profile),
    studied(profile) && ['div', { 'data-language-report': true, innerHTML: language }],
    ['details', { class: 'family-details', open: details },
      ['summary', { class: 'btn soft' }, t('start.details')],
      ['div', { class: 'card' }, ['p', { style: 'margin:0;font-size:calc(15px * var(--text-scale));line-height:1.5' }, t('parents.body')]],
      profile?.post?.mimi && onClearGuide && ['section', { class: 'card' },
        ['h3', {}, t('parentGuide.title')],
        paragraph(t('parentGuide.explain')),
        button(undefined, 'soft', 'clear', t('parentGuide.clear'), { 'data-clear-guide': true }),
        ['p', { role: 'status', 'data-guide-status': true }, guideFailed && t('parentGuide.failed')]],
      chapters.map(([lesson, prefix, icon]) => caseReport(profile?.flags, lesson, prefix, icon)),
      caseReport(profile?.flags, fares, 'fare.', '⛵ '),
      trailReport(profile?.trail),
      taught && curriculumStatus(profile),
      taught && onCurriculumChange && curriculumSettings(profile),
      profile && report && [
        expeditionReport(profile),
        taught && curriculumCoverage(profile, report, businessReport, stageReport),
        parentBusiness(businessReport, profile.curriculum?.packId),
        parentStage(stageReport),
        parentMemory(profile),
        skillReport(profile, report)],
      wondersCard()],
    helpCard(help),
    profile && onRemove && button('parent-remove', 'soft', 'remove', `🗑️ ${t('ui.delete')} · ${explorerName(profile)}`),
  ], {
    close: onClose,
    family() {
      const { open } = root.querySelector('.family-details');
      family(root, profile, () => onReopen(open));
    },
    pack: (_, e) => onCurriculumChange({ packId: e.currentTarget.value }),
    birthday: (_, e) => onCurriculumChange({ birthDate: e.currentTarget.value }),
    stage: (_, e) => onCurriculumChange({ confirmedStage: e.currentTarget.value }),
    strictness: (_, e) => onCurriculumChange({ strictness: e.currentTarget.value }),
    memory: (_, e) => onMemoryToggle?.(e.currentTarget.value === 'on'),
    check: () => onRequestCheckup?.(),
    clear() { guideFailed = !onClearGuide(); },
    remove() { confirmRemoval(root, explorerName(profile), onRemove); },
    ...helpActions(help, () => draw()),
  });
  const root = draw();
  if (studied(profile)) import('../language/report.js').then(({ languageReport }) => {
    language = languageReport(profile.language);
    draw();
  });
}

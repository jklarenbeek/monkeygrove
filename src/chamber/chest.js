import { loadSave, persistNow } from '../state.js';
import { t } from '../i18n.js';

// One ticket per completed chamber. Answer history and per-answer payouts
// already belong to the explorer. Only roll back the chest if storage fails.
export function chestTicket(g, independent) {
  const p = g.profile, token = g.flowToken;
  const landing = !g.duel && g.lastHubEntry?.type === 'portal' && g.lastHubEntry.worldId;
  const roll = g.rewards.rollChest(g.chamberIndex);
  let paid;
  return () => {
    const save = loadSave();
    if (token !== g.flowToken || g.profile !== p || save.activeProfile !== p.id || !save.profiles.includes(p)) return;
    if (paid) return paid;
    const hadGarden = Object.hasOwn(p, 'groveLand');
    const { bananas, egg, stats, owned, flags, groveLand } = p;
    const rewards = [...roll.rewards];
    const garden = landing && g.atlas?.chamberPrize(p, landing, independent);
    const guided = garden && flags.firstQuest === 'tide';
    if (garden) {
      rewards.push('🚩 ' + t('world.' + landing) + ' × ' + garden.count, '💧 +1');
      if (garden.text) rewards.push(garden.text);
      if (guided || flags.firstQuest === 'ready') {
        p.flags = { ...flags, firstQuest: 'garden', questPlot: landing };
        rewards.push('🌷 ' + t('quest.reward'));
      }
    }
    p.stats = { ...stats, chambers: stats.chambers + 1 };
    p.bananas += roll.bananas;
    p.egg = { ...egg, points: egg.points + roll.points };
    if (roll.hatId) p.owned = { ...owned, hats: [...owned.hats, roll.hatId] };
    if (!persistNow()) {
      Object.assign(p, { bananas, egg, stats, owned, flags, groveLand });
      if (!hadGarden) delete p.groveLand;
      return;
    }
    paid = { rewards, guided, seed: garden?.seed };
    return paid;
  };
}

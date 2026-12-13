// Authoring only. The order of tracks, pages and sources is part of the save format.
export function gradedPack({ id, years }, { words, goals, align, mechanics, sentences, texts, harbour, stories }) {
  const bank = mechanics.flatMap((rows, tier) =>
    [...rows, ...sentences[tier], ...texts[tier]].map((q, index) => ({
      ...align(q, years[tier]), id: tier * 100 + index, difficulty: 495 + tier * 105 + (index % 3 - 1) * 22,
    })));

  const tales = stories.map(tale => ({
    ...tale, pages: tale.pages.map(page => ({ ...page, tasks: page.tasks.map((q, tier) => align(q, years[tier])) })),
  }));
  return { id, words, goals, bank, harbour, tales };
}

export function pairedTexts({ years }, align, papers, investigations) {
  return investigations.flatMap((questions, tier) => questions.map((item, step) => {
    const caseIndex = Math.floor(step / 3);
    return { ...align(item, years[tier]), step, total: questions.length, id: 800 + tier * 10 + step,
      difficulty: 495 + 105 * tier, caseIndex, sources: papers[caseIndex] };
  }));
}

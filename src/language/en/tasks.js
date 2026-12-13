import { arrange, write } from '../items.js';

export const build = (parts, hint, why) => arrange(parts, hint, why, 'Put the pieces in order. Start with a capital letter.');
export const sound = (prompt, answer, other, hint, why) =>
  ({ ...write('spell', prompt, answer, hint, why), sound: other });
export const local = (prompt, answer, other, hint, why) =>
  ({ ...write('spell', prompt, answer, hint, why), overseas: other });

import { settings } from '../state.js';

// Only offer a course with complete instruction, activities and feedback
// in the selected language. A switch never resets a saved Dutch book.
export const canStudyDutch = () => settings().lang === 'nl';

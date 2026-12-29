// "3/4" in a piece of HTML text, written as a child writes it: the 3 above a bar, the 4 below.
// The bar is only a line. A screen reader hears the stroke, or it would read 34.
export const stacked = html => html.replace(/(\d+)\s*\/\s*(\d+)/g,
  '<span class="frac"><span class="n">$1</span><span class="sr-only">/</span><span class="d">$2</span></span>');

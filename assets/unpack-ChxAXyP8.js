async function s(n){const e=await fetch(n);if(!e.ok)throw new Error("Missing course data");const o=e.body.pipeThrough(new DecompressionStream("gzip"));return new Response(o).json()}export{s as u};

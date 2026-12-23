import { packJSON } from './pack-json.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Only data, never executable code. Development and the self-contained HTML
// read the source modules directly. Workbox precaches each hashed pack once.
const reader = fileURLToPath(new URL('../src/language/unpack.js', import.meta.url));

export function contentPacks() {
  return {
    name: 'grove-content',
    apply: 'build',
    async load(id) {
      if (id.endsWith('/src/curriculum/sequences.js')) {
        const sequences = await import(pathToFileURL(id).href);
        return packed(this, 'sequences', sequences, 'export const { NL_PO, STEP_DATA, routes, fieldYears } =');
      }
      if (id.endsWith('/src/help/texts.js')) {
        const { helpTexts, subjects } = await import(pathToFileURL(id).href);
        return packed(this, 'help', { helpTexts, subjects }, 'export const { helpTexts, subjects } =');
      }
      const match = id.match(/\/src\/voyage\/text\/([a-z]+)\.js$/);
      if (!match && !id.endsWith('/src/villages/narration.js')) return;
      const { default: data } = await import(pathToFileURL(id).href);
      return packed(this, match ? 'voyage-' + match[1] : 'narration', data, 'export default');
    },
    async transform(code, id) {
      if (!id.endsWith('/three/build/three.module.js')) return;
      const data = [], edits = [];
      // Three ships its GLSL library as plain string constants. Keep all
      // shader bytes, including preprocessor lines, in their original order.
      for (const node of this.parse(code).body) {
        if (node.type !== 'VariableDeclaration') continue;
        for (const { init } of node.declarations) {
          if (init?.type !== 'Literal' || typeof init.value !== 'string' || !init.value.includes('\n')) continue;
          edits.push([init.start, init.end, data.push(init.value) - 1]);
        }
      }
      if (!data.length) this.error('Review the shader library for this Three version');
      for (const [from, to, i] of edits.reverse()) code = code.slice(0, from) + 'groveSources[' + i + ']' + code.slice(to);
      return await packed(this, 'glsl', data, 'const groveSources =') + code;
    },
  };
}

async function packed(plugin, name, data, declaration) {
  const source = await packJSON(name, data);
  const ref = plugin.emitFile({ type: 'asset', name: name + '.bin', source });
  return `import { unpack as groveRead } from ${JSON.stringify(reader)};
    ${declaration} await groveRead(import.meta.ROLLUP_FILE_URL_${ref});\n`;
}

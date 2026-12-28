// The soft edge of a sun shadow costs sixteen readings of the shadow map for every
// pixel. Nearly every pixel lies fully in the sun or fully in the shade, and there five
// readings give the same answer: the corners of the patch and one in the middle. Only
// where they disagree, at the edge of a shadow, the full blend is still made.
import { ShaderChunk } from 'three';

const PATCH = 'uv -= f * texelSize;';

export function quickShadows(source) {
  const start = source.indexOf(PATCH), end = source.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )');
  if (start < 0 || end < start) return source; // another three.js: its own shadows still work
  const from = start + PATCH.length, look = at => `texture2DCompare( shadowMap, uv + texelSize * ${at}, shadowCoord.z )`;
  return source.slice(0, from) + `
			float middle = texture2DCompare( shadowMap, uv, shadowCoord.z );
			float around = middle + ${['vec2( - 1., - 1. )', 'vec2( 2., - 1. )', 'vec2( - 1., 2. )', 'vec2( 2. )'].map(look).join(' + ')};
			if ( around < .5 || around > 4.5 ) {
				shadow = middle;
			} else {
` + source.slice(from, end) + `			}
			// The rim of the shadow box: what comes in or goes out does so softly.
			vec2 rim = abs( shadowCoord.xy * 2. - 1. );
			shadow = mix( shadow, 1., smoothstep( .82, .98, max( rim.x, rim.y ) ) );

		` + source.slice(end);
}

// Before the first material is compiled. Asking twice changes nothing.
export function useQuickShadows() {
  if (!ShaderChunk.shadowmap_pars_fragment.includes('float around')) {
    ShaderChunk.shadowmap_pars_fragment = quickShadows(ShaderChunk.shadowmap_pars_fragment);
  }
}

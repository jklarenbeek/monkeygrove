// The Crab King takes the numbers, and the colours go with them: one round patch of land and sea
// turns grey and dim. The amount is worked out for the corners of a thing, not for every point of
// the picture. A material with the define KEEPS_COLOUR stays as it is, and so does what is high up.
import { ShaderChunk, ShaderLib } from 'three';

// The middle on the ground, how far it reaches, and how much is gone. One value for all materials.
export const drain = { value: { x: 0, y: 0, z: 1, w: 0 } };
const AMOUNT = at => `uDrain.w * ( 1. - smoothstep( uDrain.z * .55, uDrain.z, distance( ${at}, uDrain.xy ) ) )`;
const GREY = (colour, amount) => `${colour} = mix( ${colour}, vec3( dot( ${colour}, vec3( .3, .59, .11 ) ) ) * vec3( .6, .64, .7 ), ${amount} );`;

// For a shader of its own, such as the sea.
export const DRAIN_GLSL = `
uniform vec4 uDrain;
vec3 drained(vec3 colour, vec2 at) { float gone = ${AMOUNT('at')}; ${GREY('colour', 'gone')} return colour; }`;

// Before the first material is compiled. Asking twice changes nothing.
export function useDrain() {
  if (ShaderLib.lambert.uniforms.uDrain) return;
  ShaderLib.lambert.uniforms.uDrain = drain;
  ShaderChunk.color_pars_vertex += '\n#if defined( LAMBERT ) && ! defined( KEEPS_COLOUR )\nuniform vec4 uDrain;\nvarying float vDrain;\n#endif';
  ShaderChunk.color_pars_fragment += '\n#if defined( LAMBERT ) && ! defined( KEEPS_COLOUR )\nvarying float vDrain;\n#endif';
  ShaderChunk.project_vertex += `
#if defined( LAMBERT ) && ! defined( KEEPS_COLOUR )
	vec4 drainAt = vec4( transformed, 1. );
	#ifdef USE_INSTANCING
		drainAt = instanceMatrix * drainAt;
	#endif
	drainAt = modelMatrix * drainAt;
	vDrain = ${AMOUNT('drainAt.xz')} * ( 1. - smoothstep( 3., 3.6, drainAt.y ) );
#endif`;
  ShaderChunk.opaque_fragment += `
#if defined( LAMBERT ) && ! defined( KEEPS_COLOUR )
	${GREY('gl_FragColor.rgb', 'vDrain')}
#endif`;
}

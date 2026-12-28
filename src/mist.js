// Soft banks of mist, low over the ground of an island on a foggy day: trees and roofs stick out of them.
// They drift slowly over the land and stay where they are when the explorer walks on. One draw.
import { Color, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import { GFX } from './gfx.js';

const SPAN = 26; // the field of banks repeats itself after so many tiles, far out of sight
const white = new Color(0xf3ffff);
// From here to the middle of the picture, on a field without an end.
export const wrapped = (at, middle) => ((at - middle) % SPAN + SPAN * 1.5) % SPAN - SPAN / 2;

export function mist() {
  const many = GFX.tier === 'low' ? 5 : 15, geo = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const seen = new InstancedBufferAttribute(new Float32Array(many), 1);
  geo.setAttribute('seen', seen);
  const mesh = new InstancedMesh(geo, new ShaderMaterial({
    uniforms: { tint: { value: new Color() } },
    vertexShader: `attribute float seen; varying vec2 at; varying float much;
    void main() { at = uv * 2. - 1.; much = seen; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 tint; varying vec2 at; varying float much;
    void main() { float k = max(0., 1. - dot(at, at)); gl_FragColor = vec4(tint, k * k * much);
      #include <colorspace_fragment>
    }`,
    transparent: true, depthWrite: false,
  }), many);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1; // never over a label
  mesh.raycast = () => {};
  const m = new Matrix4(), size = new Vector3();
  return {
    mesh,
    update(p, time, middle) {
      mesh.material.uniforms.tint.value.copy(p.rim).lerp(white, .45 * (1 - p.night * .7));
      for (let i = 0; i < many; i++) {
        const x = wrapped(i * 9.13 + time * (.16 + i % 3 * .05), middle.x), z = wrapped(i * 15.71 + Math.sin(time * .05 + i) * 1.4, middle.z);
        const edge = Math.min(1, (SPAN / 2 - Math.max(Math.abs(x), Math.abs(z))) / 4); // comes and goes unseen
        m.makeRotationY(i * 1.3).scale(size.set(8 + i % 4 * 1.7, 1, 4.6 + i % 3 * 1.2)).setPosition(middle.x + x, .55 + i % 4 * .34, middle.z + z);
        mesh.setMatrixAt(i, m);
        seen.setX(i, Math.max(0, edge) * (.5 + .1 * Math.sin(time * .23 + i * 2)));
      }
      mesh.instanceMatrix.needsUpdate = seen.needsUpdate = true;
    },
  };
}

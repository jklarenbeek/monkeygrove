// The home island lies in the middle of the island clock. This is where its first cell ends up, so
// all other land can be given in cells of the home island.
export const origin = { x: 15, z: 26 };
export const at = (x, z) => ({ x: x + origin.x, z: z + origin.z });

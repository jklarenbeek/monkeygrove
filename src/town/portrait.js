import { getCreature } from '../models.js';
import { voxelSvg } from '../voxelsvg.js';

export const face = id => voxelSvg(getCreature(id).small, { turn: .23, tw: 22, th: 6, vh: 10, front: .97 })
  .replace('mg-dev-voxel', 'bt-animal');

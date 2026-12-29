/** A fixed living-room fixture; never reads or writes the user's saved home. */
export type Vec3 = [number, number, number];
export type Surface = 'wood' | 'fabric' | 'linen';
export type RoomPart = {
  name: string; shape: 'box' | 'cylinder' | 'sphere';
  position: Vec3; size: Vec3; color: string; surface?: Surface;
};
const box = (name: string, position: Vec3, size: Vec3, color: string, surface?: Surface): RoomPart =>
  ({name, shape: 'box', position, size, color, surface});
export const roomParts: RoomPart[] = [
  box('바닥', [-3, -.06, 2.5], [6, .12, 5], '#ffffff', 'wood'),
  box('천장', [-3, 2.76, 2.5], [6, .12, 5], '#f2f0e8'),
  box('북쪽 벽', [-3, 1.35, 0], [6, 2.7, .16], '#eeece4'),
  box('동쪽 벽', [0, 1.35, 2.5], [.16, 2.7, 5], '#eeece4'),
  box('남쪽 벽', [-3, 1.35, 5], [6, 2.7, .16], '#eeece4'),
  box('창 아래 벽', [-6, .4, 2.5], [.16, .8, 5], '#eeece4'),
  box('창 위 벽', [-6, 2.53, 2.5], [.16, .34, 5], '#eeece4'),
  box('창 옆 벽 A', [-6, 1.58, .35], [.16, 1.56, .7], '#eeece4'),
  box('창 옆 벽 B', [-6, 1.58, 4.65], [.16, 1.56, .7], '#eeece4'),
  ...[.8, 2.36].map((y, i) => box(`창 가로틀 ${i}`, [-5.94, y, 2.5], [.19, .07, 3.7], '#f4f1e9')),
  ...[.7, 2.5, 4.3].map((z, i) => box(`창 세로틀 ${i}`, [-5.94, 1.58, z], [.15, 1.56, .055], '#efede6')),
  box('창턱', [-5.84, .75, 2.5], [.37, .055, 3.8], '#ddd0b9'),
  box('먼 풍경', [-10, 1, 2.5], [.1, 8, 15], '#cbd5cc'),
  box('먼 건물', [-8.5, .65, 3.4], [1, 1.3, 1.7], '#d5d6cd'),
  ...[.5, 4.5].flatMap((z, i) => Array.from({length: 9}, (_, n) => box(`커튼 ${i}-${n}`, [-5.72 + Math.sin(n * 1.8) * .025, 1.35, z + (n - 4) * .045], [.035, 2.2, .06], '#e8dfce', 'linen'))),
  ...[0, 5].map((z, i) => box(`가로 걸레받이 ${i}`, [-3, .055, z === 0 ? .1 : 4.9], [5.8, .11, .035], '#deddd7')),
  box('세로 걸레받이', [-.1, .055, 2.5], [.035, .11, 4.8], '#deddd7'),
  box('러그', [-3, .009, 1.6], [3.7, .015, 2.7], '#eee7d8', 'linen'),
  box('TV 수납장', [-.35, .25, 2.2], [.45, .5, 2], '#aa8057', 'wood'),
  box('TV 화면', [-.21, 1.16, 2.2], [.07, .85, 1.45], '#252c2c'),
  box('TV 받침', [-.21, .65, 2.2], [.12, .3, .07], '#313632'),
  {name: '램프 받침', shape: 'cylinder', position: [-5.2, .04, 3.9], size: [.4, .08, .4], color: '#655b45'},
  {name: '램프 기둥', shape: 'cylinder', position: [-5.2, .85, 3.9], size: [.035, 1.7, .035], color: '#655b45'},
  {name: '램프 갓', shape: 'cylinder', position: [-5.2, 1.54, 3.9], size: [.45, .35, .45], color: '#f5e6c6'},
  {name: '화분', shape: 'cylinder', position: [-5.3, .19, .5], size: [.32, .38, .32], color: '#c3aa8a'},
  ...[0, 1, 2, 3, 4].map(n => ({name: `잎 ${n}`, shape: 'sphere' as const, position: [-5.3 + Math.sin(n * 2) * .15, .5 + n * .07, .5 + Math.cos(n * 2) * .12] as Vec3, size: [.3, .3, .3] as Vec3, color: '#667f58'})),
];
export const roomModels = [
  {name: '패브릭 소파', path: '/assets/models/minoom-sofa.glb', position: [-4.5, 0, 1.4] as Vec3, size: [2.5, .85, .95] as Vec3, rotation: Math.PI / 2},
  {name: '오크 커피 테이블', path: '/assets/models/modern_coffee_table_01.glb', position: [-2.9, 0, 1.5] as Vec3, size: [1.15, .42, .65] as Vec3, rotation: 0},
  {name: '라운지 체어', path: '/assets/models/modern_arm_chair_01.glb', position: [-3.7, 0, 4.05] as Vec3, size: [.83, .9, .86] as Vec3, rotation: Math.PI},
];
export const roomObstacles = [
  ...roomModels.map(m => ({x: m.position[0], z: m.position[2], w: Math.abs(Math.cos(m.rotation)) * m.size[0] + Math.abs(Math.sin(m.rotation)) * m.size[2], d: Math.abs(Math.sin(m.rotation)) * m.size[0] + Math.abs(Math.cos(m.rotation)) * m.size[2]})),
  {x: -.35, z: 2.2, w: .45, d: 2}, {x: -5.2, z: 3.9, w: .45, d: .45}, {x: -5.3, z: .5, w: .5, d: .5},
];
export const roomLighting = {background: '#dce5e4', sky: '#f3f3e8', ground: '#adab96', sun: '#fff0d8', sunPosition: [-9, 4, 4] as Vec3, sunTarget: [-3, 0, 2.5] as Vec3};
export const ROOM_REVISION = 'living-room-1';

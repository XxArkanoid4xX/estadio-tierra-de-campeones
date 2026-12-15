import * as T from 'three';
import { FRONT_RADIUS, TRACK, type Point } from './layout.ts';
import { MeshBatch } from './mesh.ts';

export const OUTER_TRACK = TRACK.radius + TRACK.laneWidth * TRACK.lanes;
const CURVE_POINTS = 76;

export function laneLoop(radius: number, y: number): Point[] {
  const points: Point[] = [];
  for (const end of [-1, 1]) {
    for (let i = 0; i <= CURVE_POINTS; i++) {
      const angle = Math.PI * i / CURVE_POINTS + (end > 0 ? Math.PI : 0);
      points.push([radius * Math.cos(angle), y, end * TRACK.half - radius * Math.sin(angle)]);
    }
  }
  return points;
}

function ribbon(batch: MeshBatch, inside: number, outside: number, height: number, color: string) {
  const a = laneLoop(inside, height), b = laneLoop(outside, height);
  for (let i = 0; i < a.length; i++) {
    const next = (i + 1) % a.length;
    batch.quad(a[i], b[i], b[next], a[next], color);
  }
}

export function buildTrack() {
  const colors = ['#1858a5', '#1a5eab', '#205dad', '#195baa'];
  const track = new MeshBatch(), markings = new MeshBatch(), surround = new MeshBatch();
  const white = '#e8f4ff';
  ribbon(surround, OUTER_TRACK, FRONT_RADIUS + .30, .007, '#9faeb0');
  ribbon(surround, TRACK.radius - .6, TRACK.radius, .009, '#285e99');

  for (let lane = 0; lane <= TRACK.lanes; lane++) {
    const d = TRACK.radius + lane * TRACK.laneWidth;
    if (lane !== TRACK.lanes) ribbon(track, d, d + TRACK.laneWidth, .024, colors[lane % colors.length]);
    ribbon(markings, d - .037, d + .037, .060, white);
    if (lane === TRACK.lanes) continue;
    for (const end of [-1, 1]) {
      const a = .02 + lane * .049;
      const r = d + TRACK.laneWidth / 2;
      markings.box([r * Math.cos(a), .062, end * (TRACK.half + r * Math.sin(a))], [.80,.009,.087], end < 0 ? '#e7b963' : white, end * a);
      markings.box([-r,.062,end * (17.7 + lane * 1.28)], [.78,.012,.075], '#e8bc68');
    }
  }
  markings.box([-TRACK.radius - TRACK.laneWidth * TRACK.lanes / 2,.063,TRACK.half-.70],[TRACK.laneWidth*TRACK.lanes,.015,.125], white);
  for(const side of [-1,1]) {
    for(let i=0;i<56;i++) {
      const a=Math.PI*i/56,b=Math.PI*(i+1)/56,r=TRACK.radius-.6;
      const ax=Math.cos(a)*r,bx=Math.cos(b)*r,az=TRACK.half+Math.sin(a)*r,bz=TRACK.half+Math.sin(b)*r;
      track.quad([ax,.002,side*TRACK.half],[bx,.002,side*TRACK.half],[bx,.002,side*bz],[ax,.002,side*az],'#1e60a9');
    }
    surround.box([13,.029,side*69.5],[3.75,.085,8.2],'#b9a084');
    markings.box([13,.032,side*64.9],[1.21,.015,.13],white);
  }
  const group = new T.Group();
  group.add(track.mesh(undefined,false), surround.mesh(undefined,false), markings.mesh(undefined,false));
  return group;
}

import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Seat } from '../data/seats.ts';
import type { SectorId } from '../model/layout.ts';
import { viewPose, type ViewMode } from './poses.ts';

interface Flight {
  start: number;
  duration: number;
  from: T.Vector3;
  to: T.Vector3;
  fromLook: T.Vector3;
  toLook: T.Vector3;
  fromFov: number;
  toFov: number;
}

export function createCamera(canvas: HTMLCanvasElement, invalidate: () => void) {
  const camera = new T.PerspectiveCamera(43, 1.5, .8, 1180);
  camera.position.set(147, 129, -167);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 1.8, -8);
  controls.enableDamping = true;
  controls.dampingFactor = .105;
  controls.maxPolarAngle = Math.PI * .499;
  controls.minDistance = 6;
  controls.maxDistance = 670;
  controls.screenSpacePanning = true;
  controls.zoomSpeed = .85;
  controls.rotateSpeed = .7;
  controls.addEventListener('change', invalidate);
  controls.update();

  let mode: ViewMode = 'overview', animation: Flight | null = null;
  const origin = new T.Vector3(), target = new T.Vector3();
  let yaw = 0, pitch = 0, pointer: { id: number; x: number; y: number } | null = null;

  function go(next: ViewMode, sector: SectorId | null, seat: Seat | null, instant = false) {
    const pose = viewPose(next, camera.aspect, sector, seat);
    origin.set(...pose.position);
    target.set(...pose.target);
    const direction = target.clone().sub(origin).normalize();
    yaw = Math.atan2(direction.x, direction.z);
    pitch = Math.asin(direction.y);

    const previousLook = mode === 'seat' && !animation
      ? camera.getWorldDirection(new T.Vector3()).multiplyScalar(22).add(camera.position)
      : controls.target.clone();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    mode = next;
    camera.near = next === 'seat' ? .14 : .8;
    camera.updateProjectionMatrix();
    controls.enabled = false;
    pointer = null;
    animation = {
      start: performance.now(), duration: instant || reduced ? 0 : 780,
      from: camera.position.clone(), to: origin.clone(), fromLook: previousLook, toLook: target.clone(),
      fromFov: camera.fov, toFov: next === 'seat' ? 59 : 43,
    };
    invalidate();
  }

  function update(time: number) {
    if (animation) {
      const f = animation.duration ? T.MathUtils.clamp((time - animation.start) / animation.duration, 0, 1) : 1;
      const eased = f * f * (3 - 2 * f);
      camera.position.lerpVectors(animation.from, animation.to, eased);
      controls.target.lerpVectors(animation.fromLook, animation.toLook, eased);
      camera.lookAt(controls.target);
      const fov = T.MathUtils.lerp(animation.fromFov, animation.toFov, eased);
      if (fov !== camera.fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      if (f === 1) {
        animation = null;
        controls.enabled = mode !== 'seat';
        if (controls.enabled) controls.update();
      }
      return animation !== null;
    }
    return controls.enabled && controls.update();
  }

  function aim() {
    const cosine = Math.cos(pitch);
    camera.lookAt(
      origin.x + Math.sin(yaw) * cosine * 20,
      origin.y + Math.sin(pitch) * 20,
      origin.z + Math.cos(yaw) * cosine * 20,
    );
    invalidate();
  }

  function down(event: PointerEvent) {
    if (mode !== 'seat' || animation || pointer || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent) {
    if (!pointer || event.pointerId !== pointer.id) return;
    yaw -= (event.clientX - pointer.x) * .005;
    pitch = T.MathUtils.clamp(pitch + (event.clientY - pointer.y) * .005, -1.28, 1.28);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    aim();
  }

  function up(event: PointerEvent) {
    if (pointer?.id === event.pointerId) pointer = null;
  }

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  function zoom(factor: number) {
    if (animation) return;
    if (mode === 'seat') {
      camera.fov = T.MathUtils.clamp(camera.fov * factor, 42, 78);
      camera.updateProjectionMatrix();
    } else {
      const offset = camera.position.clone().sub(controls.target);
      offset.setLength(T.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance));
      camera.position.copy(controls.target).add(offset);
      controls.update();
    }
    invalidate();
  }

  function key(event: KeyboardEvent) {
    if (animation || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const dx = event.key === 'ArrowLeft' ? -.13 : event.key === 'ArrowRight' ? .13 : 0;
    const dy = event.key === 'ArrowUp' ? -.11 : event.key === 'ArrowDown' ? .11 : 0;
    if (mode === 'seat') {
      yaw += dx;
      pitch = T.MathUtils.clamp(pitch - dy, -1.28, 1.28);
      aim();
    } else {
      const spherical = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      spherical.theta += dx;
      spherical.phi = T.MathUtils.clamp(spherical.phi + dy, .004, controls.maxPolarAngle);
      camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(spherical));
      controls.update();
      invalidate();
    }
  }
  canvas.addEventListener('keydown', key);

  return {
    camera, go, update, zoom,
    get moving() { return Boolean(animation); },
    dispose() {
      controls.removeEventListener('change', invalidate);
      controls.dispose();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('keydown', key);
    },
  };
}

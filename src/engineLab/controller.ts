import {LookDrag} from '../controls';
import {VirtualJoystick} from '../mobileInput';
import {PLAYER_RADIUS, overlaps} from '../domain';
import {roomObstacles} from './room';

export type Pose = {x: number; z: number; yaw: number; pitch: number};
export const initialPose = (): Pose => ({x: -1.6, z: 3.8, yaw: .9, pitch: -.12});
export function canMove(x: number, z: number) {
  const r = PLAYER_RADIUS;
  return Number.isFinite(x) && Number.isFinite(z) && x > -5.9 + r && x < -.1 - r && z > .1 + r && z < 4.9 - r &&
    !roomObstacles.some(o => overlaps({x, z, w: r * 2, d: r * 2}, o));
}
export function movePose(pose: Pose, x: number, z: number, seconds: number) {
  const len = Math.max(1, Math.hypot(x, z)), dt = Math.min(.04, Math.max(0, seconds));
  const dx = (x * Math.cos(pose.yaw) + z * Math.sin(pose.yaw)) / len * 2 * dt;
  const dz = (-x * Math.sin(pose.yaw) + z * Math.cos(pose.yaw)) / len * 2 * dt;
  const nextX=canMove(pose.x+dx,pose.z)?pose.x+dx:pose.x;
  return {...pose, x:nextX, z:canMove(nextX,pose.z+dz)?pose.z+dz:pose.z};
}
export const RUN_SECONDS = 12;
/** Same safe aisle and view path, independent of renderer and frame rate. */
export function routePose(seconds: number): Pose {
  const t = Math.min(1, Math.max(0, seconds / RUN_SECONDS));
  const z = 3.8 - Math.sin(t * Math.PI) * 2.6;
  return {x: -1.6, z, yaw: Math.atan2(2.9, z - 1.4), pitch: -.2};
}
/** Shared mouse/touch/keyboard input. Babylon's automatic camera controls are disabled. */
export class LabController {
  pose = initialPose();
  private keys = new Set<string>();
  private drag = new LookDrag();
  private stick = new VirtualJoystick();
  private axis: [number, number] = [0, 0];
  private cleanups: (() => void)[] = [];
  enabled = true;
  bind(canvas: HTMLCanvasElement, joystick: HTMLElement) {
    const on = (target: EventTarget, name: string, listener: EventListener) => {
      target.addEventListener(name, listener); this.cleanups.push(() => target.removeEventListener(name, listener));
    };
    on(window, 'keydown', ((e: KeyboardEvent) => {
      if((e.target as HTMLElement)?.closest('button,a,input,select,textarea,summary') || e.ctrlKey || e.metaKey || e.altKey) return;
      if(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)) {e.preventDefault(); this.keys.add(e.code);}
    }) as EventListener);
    on(window, 'keyup', ((e: KeyboardEvent) => {this.keys.delete(e.code);}) as EventListener);
    on(canvas, 'pointerdown', ((e: PointerEvent) => {if(e.button !== 0 || !this.enabled) return; e.preventDefault(); canvas.focus(); if(this.drag.start(e.pointerId,e.clientX,e.clientY))canvas.setPointerCapture(e.pointerId);}) as EventListener);
    on(canvas, 'pointermove', ((e: PointerEvent) => {const [x,y] = this.drag.move(e.pointerId,e.clientX,e.clientY);if(!this.enabled)return;this.pose.yaw -= x * .004; this.pose.pitch = Math.max(-1.2,Math.min(1.2,this.pose.pitch-y*.004));}) as EventListener);
    const end = ((e: PointerEvent) => this.drag.end(e.pointerId)) as EventListener;
    for(const name of ['pointerup','pointercancel','lostpointercapture'])on(canvas,name,end);
    on(joystick,'pointerdown',((e: PointerEvent) => {if(!this.enabled)return;e.preventDefault();if(this.stick.start(e.pointerId,e.clientX,e.clientY))joystick.setPointerCapture(e.pointerId);}) as EventListener);
    on(joystick,'pointermove',((e: PointerEvent) => {const value=this.stick.move(e.pointerId,e.clientX,e.clientY);if(value)this.axis=value;}) as EventListener);
    const stopStick = ((e: PointerEvent) => {if(this.stick.end(e.pointerId))this.axis=[0,0];}) as EventListener;
    for(const name of ['pointerup','pointercancel','lostpointercapture'])on(joystick,name,stopStick);
    on(window,'blur',this.resetInput);on(window,'minoom:input-reset',this.resetInput);
    on(document,'visibilitychange',this.resetInput);
  }
  resetInput = () => {this.keys.clear();this.drag.end();this.stick.end();this.axis=[0,0];};
  update(dt: number) {
    if(!this.enabled)return this.pose;
    const k=this.keys;
    this.pose=movePose(this.pose,Number(k.has('KeyD'))-Number(k.has('KeyA'))+this.axis[0],Number(k.has('KeyS'))-Number(k.has('KeyW'))+this.axis[1],dt);
    if(k.has('ArrowLeft'))this.pose.yaw+=Math.min(dt,.04)*1.4;
    if(k.has('ArrowRight'))this.pose.yaw-=Math.min(dt,.04)*1.4;
    if(k.has('ArrowUp'))this.pose.pitch=Math.min(1.2,this.pose.pitch+Math.min(dt,.04));
    if(k.has('ArrowDown'))this.pose.pitch=Math.max(-1.2,this.pose.pitch-Math.min(dt,.04));
    return this.pose;
  }
  dispose(){this.resetInput();this.cleanups.splice(0).forEach(fn=>fn());}
}

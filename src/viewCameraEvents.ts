import type {ViewPose} from './savedViews';
export const CAPTURE_VIEW='minoom:capture-view',APPLY_VIEW='minoom:apply-view';
export type ViewRequest={pose?:ViewPose;reply:(pose:ViewPose|null)=>void};
/** Event-driven: orbiting does not publish camera state to React every frame. */
export function captureView():ViewPose|null{let pose:ViewPose|null=null;window.dispatchEvent(new CustomEvent<ViewRequest>(CAPTURE_VIEW,{detail:{reply:value=>{pose=value}}}));return pose;}
export function applyView(value:ViewPose){let applied=false;window.dispatchEvent(new CustomEvent<ViewRequest>(APPLY_VIEW,{detail:{pose:value,reply:pose=>{applied=Boolean(pose)}}}));return applied;}

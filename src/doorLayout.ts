export type DoorOpening={id:string;x:number;z:number;axis:string;width?:number};
export const DOOR_HEAD=2.1,WALL_TOP=2.7,DOOR_THICKNESS=.055;
export function doorWidth(d:DoorOpening){return d.width??(d.axis==='x'?2:1.4);}
/** Match the existing structural opening; wide room openings use paired leaves. */
export function doorLeaves(d:DoorOpening,opened:boolean){
 const width=doorWidth(d),paired=width>1.5,length=(paired?width/2:width)-.02,base=d.axis==='x'?0:-Math.PI/2;
 return (paired?[1,-1]:[1]).map(side=>{const hinge=-side*(width/2-.01),angle=opened?side*Math.PI/2:0,localX=hinge+side*length/2*Math.cos(angle),localZ=-side*length/2*Math.sin(angle);return {side,length,rotation:base+angle,x:d.x+localX*Math.cos(base)+localZ*Math.sin(base),z:d.z-localX*Math.sin(base)+localZ*Math.cos(base)};});
}
export function openDoorObstacles(d:DoorOpening){return doorLeaves(d,true).map(p=>({x:p.x,z:p.z,w:Math.abs(Math.cos(p.rotation))*p.length+Math.abs(Math.sin(p.rotation))*DOOR_THICKNESS,d:Math.abs(Math.sin(p.rotation))*p.length+Math.abs(Math.cos(p.rotation))*DOOR_THICKNESS}));}

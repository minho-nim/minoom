import {readRoomLighting} from '../src/roomLighting';
import {afterEach,beforeEach,describe,expect,it} from 'vitest';
import {interact,interactionLabel} from '../src/Scene';
import {connection} from '../src/backend';
import {canWalk,initial,type HomeData,type Item} from '../src/domain';
import {player,useHome} from '../src/store';
import {clearInteractionPath} from '../src/interactions';

const originalHome=useHome.getState(),originalPlayer={...player},originalPeer=connection.peer;
beforeEach(()=>{
 useHome.setState({data:structuredClone(initial),persist:false,error:'',panel:null});
 Object.assign(player,{x:-2,z:3.5,yaw:0,action:'idle',emotion:'',seat:''});
 connection.peer=null;
});
afterEach(()=>{useHome.setState(originalHome);Object.assign(player,originalPlayer);connection.peer=originalPeer});

function fixture(item:Item,x:number,z:number):HomeData{
 return {...structuredClone(initial),items:[item],placements:[{id:'fixture',itemId:item.id,x,z,rotation:0,scale:1}]};
}

describe('가구 이용과 벽 충돌',()=>{
 it('벽 반대편 소파로 순간 이동하지 않는다',()=>{
  Object.assign(player,{x:-4.5,z:-.3});
  expect(canWalk(player.x,player.z,useHome.getState().data)).toBe(true);
  interact();
  expect(player.action).toBe('idle');
  expect(player.seat).toBe('');
  expect([player.x,player.z]).toEqual([-4.5,-.3]);
 });
 it('벽 너머 소파에는 앉기 안내를 표시하지 않는다',()=>{
  Object.assign(player,{x:-4.5,z:-.3});
  expect(interactionLabel()).toBe('가까운 가구 이용');
 });
 it('같은 공간의 소파에 앉고 안전하게 일어선다',()=>{
  Object.assign(player,{x:-3.5,z:2.2});
  expect(canWalk(player.x,player.z,useHome.getState().data)).toBe(true);
  expect(interactionLabel()).toBe('소파에 앉기');interact();
  expect(player.action).toBe('sit');expect(player.seat.startsWith('p0:')).toBe(true);
  expect(interactionLabel()).toBe('일어나기');interact();
  expect(player.action).toBe('idle');expect(player.seat).toBe('');
  expect(canWalk(player.x,player.z,useHome.getState().data)).toBe(true);
 });
 it('침대에 눕고 침대 밖으로 일어선다',()=>{
  Object.assign(player,{x:-2.9,z:-3.2});
  expect(interactionLabel()).toBe('침대에 눕기');interact();
  expect(player.action).toBe('lie');expect(player.seat).toBe('p4');interact();
  expect(player.action).toBe('idle');expect(canWalk(player.x,player.z,useHome.getState().data)).toBe(true);
 });
 it('가까운 식탁 의자를 이용한다',()=>{
  const chair=initial.items.find(i=>i.kind==='의자')!;
  useHome.setState({data:fixture(chair,-3,3)});Object.assign(player,{x:-2.2,z:3});
  expect(interactionLabel()).toBe('의자에 앉기');interact();
  expect(player.action).toBe('sit');expect(player.seat).toBe('fixture');
 });
 it('같은 공간에서 조명을 켜고 끈다',()=>{
  Object.assign(player,{x:-5.4,z:4.4});
  expect(interactionLabel()).toBe('조명 끄기');interact();
  expect(readRoomLighting(useHome.getState().data)).toMatchObject({living:{on:false},bedroom:{on:true},studio:{on:true}});
  expect(player.action).toBe('idle');
 });
 it('닫힌 문 자체는 열 수 있고 다시 닫을 수 있다',()=>{
  const data={...fixture(initial.items[0],-4.5,3),doors:{...initial.doors,bedroom:false}};
  useHome.setState({data});Object.assign(player,{x:-1.5,z:.6});
  expect(interactionLabel()).toBe('문 열기');interact();expect(useHome.getState().data.doors.bedroom).toBe(true);
  expect(interactionLabel()).toBe('문 닫기');interact();expect(useHome.getState().data.doors.bedroom).toBe(false);
 });
 it('상대방이 사용하는 단일 좌석은 그대로 거절한다',()=>{
  const chair=initial.items.find(i=>i.kind==='의자')!;
  useHome.setState({data:fixture(chair,-3,3)});Object.assign(player,{x:-2.2,z:3});
  connection.peer={id:'partner',x:-3,z:3,yaw:0,action:'sit',seat:'fixture',emotion:''};interact();
  expect(player.action).toBe('idle');expect(useHome.getState().error).toBe('상대방이 사용 중이에요.');
 });
 it('가구 목록 앞의 막힌 소파 대신 같은 방의 조명을 안내하고 이용한다',()=>{
  const sofa=initial.items.find(i=>i.kind==='소파')!,lamp=initial.items.find(i=>i.kind==='조명')!;
  const data=fixture(sofa,-4.5,1.4);data.items.push(lamp);data.placements.push({id:'lamp',itemId:lamp.id,x:-4.5,z:-1,rotation:0,scale:1});
  useHome.setState({data});Object.assign(player,{x:-4.5,z:-.3});
  expect(interactionLabel()).toBe('조명 끄기');interact();
  expect(readRoomLighting(useHome.getState().data)).toMatchObject({living:{on:true},bedroom:{on:false},studio:{on:true}});expect([player.x,player.z]).toEqual([-4.5,-.3]);
 });
 it('일어설 곳이 벽 반대편이면 같은 방의 다른 공간을 찾는다',()=>{
  const chair=initial.items.find(i=>i.kind==='의자')!;
  useHome.setState({data:fixture(chair,-.5,-2)});Object.assign(player,{x:-.5,z:-2,action:'sit',seat:'fixture'});
  expect(canWalk(.9,-2,useHome.getState().data)).toBe(true);
  interact();expect(player.action).toBe('idle');expect(player.x).toBeLessThan(0);
  expect(canWalk(player.x,player.z,useHome.getState().data)).toBe(true);
 });
 it('같은 거리라도 다른 방의 벽 너머 문은 열거나 닫지 않는다',()=>{
  const data={...structuredClone(initial),items:[],placements:[]};
  useHome.setState({data});Object.assign(player,{x:.26,z:-.3});
  expect(canWalk(player.x,player.z,data)).toBe(true);const before={...data.doors};
  expect(interactionLabel()).toBe('가까운 가구 이용');interact();
  expect(useHome.getState().data.doors).toEqual(before);
 });
 it('빈 좌석으로 이동하는 실제 경로가 막히면 위치와 행동을 바꾸지 않는다',()=>{
  const sofa={...initial.items.find(i=>i.kind==='소파')!,size:[.5,.85,.8] as Item['size']};
  useHome.setState({data:fixture(sofa,-.6,-2)});Object.assign(player,{x:-1.5,z:-2});
  connection.peer={id:'partner',x:-1.15,z:-2,yaw:0,action:'sit',seat:'fixture:-0.55',emotion:''};
  const before={...player};interact();
  expect(player).toEqual(before);expect(interactionLabel()).toBe('가까운 가구 이용');
 });
 it('양쪽 좌석이 비어 있으면 벽에 막힌 쪽 대신 접근 가능한 좌석을 쓴다',()=>{
  const sofa={...initial.items.find(i=>i.kind==='소파')!,size:[.5,.85,.8] as Item['size']};
  useHome.setState({data:fixture(sofa,-.6,-2)});Object.assign(player,{x:-1.5,z:-2});
  expect(interactionLabel()).toBe('소파에 앉기');interact();
  expect(player.action).toBe('sit');expect(player.seat).toBe('fixture:-0.55');expect(player.x).toBeLessThan(0);
 });
});

describe('이용 경로 검사',()=>{
 const empty={...initial,items:[],placements:[]};
 it('열린 방문 통로를 허용하고 닫힌 문은 막는다',()=>{
  const from={x:-1.5,z:.6},to={x:-1.5,z:-.6};
  expect(clearInteractionPath(from,to,empty)).toBe(true);
  expect(clearInteractionPath(from,to,{...empty,doors:{...empty.doors,bedroom:false}})).toBe(false);
 });
 it('양 끝점이 걸을 수 있어도 중간의 얇은 벽을 통과하지 않는다',()=>{
  const from={x:-4,z:-1},to={x:-3,z:1};
  expect(canWalk(from.x,from.z,empty)).toBe(true);expect(canWalk(to.x,to.z,empty)).toBe(true);
  expect(clearInteractionPath(from,to,empty)).toBe(false);
 });
 it('중심선만 통과해도 몸 너비가 문틀에 걸리면 거절한다',()=>{
  expect(clearInteractionPath({x:-1.95,z:.6},{x:-1.95,z:-.6},empty)).toBe(false);
 });
 it('이용할 가구만 제외하고 다른 가구는 통과하지 않는다',()=>{
  const chair=initial.items.find(i=>i.kind==='의자')!,data=fixture(chair,-3,3),from={x:-2.2,z:3},to={x:-3,z:3};
  expect(clearInteractionPath(from,to,data,'fixture')).toBe(true);
  const blocker={...chair,id:'blocker',kind:'수납장' as const,size:[.2,1,.8] as Item['size']};
  data.items.push(blocker);data.placements.push({id:'blocker',itemId:blocker.id,x:-2.6,z:3,rotation:Math.PI/4,scale:1.2});
  expect(clearInteractionPath(from,to,data,'fixture')).toBe(false);
 });
 it('잘못된 좌표를 허용하지 않는다',()=>{
  expect(clearInteractionPath({x:NaN,z:3},{x:-3,z:3},empty)).toBe(false);
 });
});

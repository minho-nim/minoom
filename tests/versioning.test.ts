import {afterEach,describe,it,expect} from 'vitest';
import {mkdtempSync,writeFileSync,readFileSync,rmSync,mkdirSync} from 'node:fs';
import path from 'node:path';
// Build/maintenance scripts run in Node; fixtures exercise real coordinated file changes.
// @ts-expect-error Node scripts intentionally remain plain JavaScript.
import {bump} from '../scripts/bump-version.mjs';
// @ts-expect-error Node scripts intentionally remain plain JavaScript.
import {checkVersion} from '../scripts/check-version.mjs';
const dirs:string[]=[];
afterEach(()=>{dirs.splice(0).forEach(dir=>rmSync(dir,{recursive:true,force:true}));});
function fixture(){
 const root=mkdtempSync(path.join(process.cwd(),'.version-test-'));dirs.push(root);
 write(root,'package.json',JSON.stringify({name:'minoom',version:'0.1.0'}));
 write(root,'package-lock.json',JSON.stringify({version:'0.1.0',packages:{'':{version:'0.1.0'}}}));
 write(root,'CHANGELOG.md','# 변경 기록\n\n## 기준선(v0.1.0) — 2026-12-30\n\n- 기존 기록\n');
 write(root,'README.md','# minoom미눔\n\n## 새 소식\n\n- **v0.1.0** — 기존 소식\n\n## 실행\n');
 return root;
}
function write(root:string,file:string,text:string){writeFileSync(path.join(root,file),text);}
function read(root:string,file:string){return readFileSync(path.join(root,file),'utf8');}
const metadata=['package.json','package-lock.json','CHANGELOG.md','README.md'];
const options={level:'minor',title:'생활하기',why:'모바일 이동과 가구 이용 개선',news:'휴대폰에서 생활하기',today:'2026-12-30'};
describe('큰 기능 묶음 단위 버전 관리',()=>{
 it('현재 저장소의 기록과 번호가 일치한다',()=>{expect(checkVersion()).toBe(JSON.parse(read('.', 'package.json')).version);});
 it('잠금 파일 루트 번호가 다르면 거부한다',()=>{
  const root=fixture();write(root,'package-lock.json',JSON.stringify({version:'0.1.0',packages:{'':{version:'0.2.0'}}}));
  expect(()=>checkVersion(root)).toThrow('잠금 파일');
 });
 it('변경 기록이나 새 소식의 최신 번호 불일치를 거부한다',()=>{
  const root=fixture();write(root,'CHANGELOG.md','# 변경 기록\n\n## 다른 번호(v0.2.0)\n');expect(()=>checkVersion(root)).toThrow('CHANGELOG');
  write(root,'CHANGELOG.md','# 변경 기록\n\n## 기준(v0.1.0)\n');write(root,'README.md','# minoom미눔\n');expect(()=>checkVersion(root)).toThrow('README');
 });
 it('실제 생성된 빌드 번호가 없거나 오래됐으면 거부한다',()=>{
  const root=fixture();expect(()=>checkVersion(root,true)).toThrow('version.json 없음');
  mkdirSync(path.join(root,'dist'));write(root,'dist/version.json','{"version":"0.0.9"}');expect(()=>checkVersion(root,true)).toThrow('번호 불일치');
  write(root,'dist/version.json','{"version":"0.1.0"}');expect(checkVersion(root,true)).toBe('0.1.0');
 });
 it('미리 보기는 번호·기록·소식을 변경하지 않는다',()=>{
  const root=fixture(),before=metadata.map(f=>read(root,f));const result=bump({root,...options,dry:true});
  expect(result.to).toBe('0.2.0');expect(result.files).toHaveLength(4);expect(metadata.map(f=>read(root,f))).toEqual(before);
 });
 it('독립 기능 묶음 확정 시 네 파일을 함께 올리고 기존 기록을 보존한다',()=>{
  const root=fixture();bump({root,...options});expect(checkVersion(root)).toBe('0.2.0');
  expect(read(root,'CHANGELOG.md')).toContain('기존 기록');expect(read(root,'README.md')).toContain('기존 소식');
  expect(read(root,'CHANGELOG.md')).toContain('모바일 이동과 가구 이용 개선');
 });
 it('버그 수정 묶음은 PATCH만 한 번 올린다',()=>{
  const root=fixture();bump({root,...options,level:'patch'});expect(checkVersion(root)).toBe('0.1.1');
 });
 it('새 소식 제목이 빠지면 번호와 기록을 쓰지 않는다',()=>{
  const root=fixture();write(root,'README.md','# minoom미눔\n');const before=metadata.map(f=>read(root,f));
  expect(()=>bump({root,...options})).toThrow('새 소식');expect(metadata.map(f=>read(root,f))).toEqual(before);
 });
 it('필수 기록이 비었으면 파일을 쓰기 전에 중단한다',()=>{
  const root=fixture(),before=metadata.map(f=>read(root,f));expect(()=>bump({root,...options,why:''})).toThrow('모두 입력');
  expect(metadata.map(f=>read(root,f))).toEqual(before);
 });
});

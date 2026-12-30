import {describe,it,expect} from 'vitest';
import {initial} from '../src/domain';
import {formatStorageBytes,hasLocalAssets,homeAssetRefs,inlineAssetBlob,readSavedHome,rewriteHomeAssets} from '../src/localAssetRefs';
describe('로컬 파일 경로와 기존 데이터 보존',()=>{
 it('파일 경로만 바꾸고 가구 ID·크기·방향·시간과 배치를 보존한다',()=>{const d=structuredClone(initial);d.items[0]={...d.items[0],photo:'data:image/jpeg;base64,AQID',modelYaw:Math.PI/2};const before=structuredClone(d),next=rewriteHomeAssets(d,p=>p.startsWith('data:')?'local-asset:one':p);expect(next.items[0]).toEqual({...before.items[0],photo:'local-asset:one'});expect(next.placements).toBe(d.placements);expect(d).toEqual(before);});
 it('변경이 없으면 원본 객체를 그대로 돌려준다',()=>{expect(rewriteHomeAssets(initial,p=>p)).toBe(initial);});
 it('사진·GLB·추가 사진·모델 미리보기 경로를 빠짐없이 모으고 중복을 합친다',()=>{const d=structuredClone(initial);d.items[0]={...d.items[0],photo:'one',model:'two',sourcePhotos:['one','three'],modelAsset:{origin:'upload',preview:'four'}};expect([...homeAssetRefs(d).keys()]).toEqual(expect.arrayContaining(['one','two','three','four']));expect([...homeAssetRefs(d).keys()].filter(p=>p==='one')).toHaveLength(1);const n=rewriteHomeAssets(d,p=>p==='three'?'local-asset:extra':p);expect(n.items[0].sourcePhotos).toEqual(['one','local-asset:extra']);expect(hasLocalAssets(n)).toBe(true);expect(hasLocalAssets(initial)).toBe(false);});
 it('기존 base64 파일의 바이트와 MIME을 그대로 복원한다',async()=>{const blob=inlineAssetBlob('data:application/octet-stream;base64,AAH+/w==');expect(blob.type).toBe('application/octet-stream');expect([...new Uint8Array(await blob.arrayBuffer())]).toEqual([0,1,254,255]);});
 it('URI 인코딩된 기존 파일도 보존하고 잘못된 원본은 오류로 처리한다',async()=>{expect(await inlineAssetBlob('data:text/plain,%EB%AF%B8%EB%88%94').text()).toBe('미눔');for(const s of ['broken','data:image/jpeg','data:image/jpeg;base64,!!!'])expect(()=>inlineAssetBlob(s)).toThrow('원본');});
 it('잘못된 집 데이터를 기본값으로 덮어쓰지 않고 오류를 알린다',()=>{expect(readSavedHome(JSON.stringify(initial))).toEqual(initial);for(const raw of ['broken','{}','null'])expect(()=>readSavedHome(raw)).toThrow('원본');});
 it('브라우저가 제공한 용량을 읽기 쉽게 표시한다',()=>{expect(formatStorageBytes(0)).toBe('0 B');expect(formatStorageBytes(1500000)).toBe('1.5 MB');expect(formatStorageBytes(2000000000)).toBe('2 GB');});
});

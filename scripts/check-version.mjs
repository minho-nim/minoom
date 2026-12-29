import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export function checkVersion(root='.',build=false){
 const json=file=>JSON.parse(readFileSync(path.join(root,file),'utf8'));
 const pkg=json('package.json'),lock=json('package-lock.json'),errors=[];
 const version=pkg.version;
 if(!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version))errors.push('package.json 버전 형식');
 if(lock.version!==version||lock.packages?.['']?.version!==version)errors.push('잠금 파일 버전 불일치');
 const changelog=readFileSync(path.join(root,'CHANGELOG.md'),'utf8');
 if(changelog.match(/^## .*\(v([^\)]+)\)/m)?.[1]!==version)errors.push('CHANGELOG 최신 번호 불일치');
 const readme=readFileSync(path.join(root,'README.md'),'utf8');
 const news=readme.split(/^## 새 소식\s*$/m)[1]?.split(/^## /m)[0];
 if(news?.match(/\*\*v([^*]+)\*\*/)?.[1]!==version)errors.push('README 새 소식 최신 번호 불일치');
 if(build){
  if(!existsSync(path.join(root,'dist/version.json')))errors.push('빌드의 version.json 없음');
  else if(json('dist/version.json').version!==version)errors.push('빌드의 version.json 번호 불일치');
 }
 if(errors.length)throw Error(errors.join('\n'));
 return version;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(`버전 정합성 통과: v${checkVersion('.',process.argv.includes('--build'))}`);}
 catch(error){console.error(error.message);process.exitCode=1;}
}

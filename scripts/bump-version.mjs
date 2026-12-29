// 원본: minho-nim/minoffia-skills (파일 SHA fd8ccce29f44af3037045d4cad24063c05045dd3) (.claude/skills/version-bump/scripts/bump-version.mjs)
// 버전 올리기(미노피아가 만듦, 2026-12-12 소유자 "버전정보를 자동으로 기록하고 업데이트 하는 스킬"). AI·인터넷 없음.
// 사용: node bump-version.mjs <patch|minor|major> --title "짧은 제목" --why "소유자 \"요청\": 무엇을 왜" --news "새 소식 한 줄"
//        [--pkg package.json] [--changelog CHANGELOG.md] [--readme README.md] [--dry]
// 하는 일: package.json(과 옆 package-lock.json) 버전 → CHANGELOG 맨 위 항목 → README '## 새 소식' 맨 위 한 줄. 새 버전을 찍는다.
// minoom미눔: auto는 사용하지 않는다. 검증한 작업 단위로 수동 선택하며 커밋·태그·푸시·배포는 실행하지 않는다.
import fs from 'node:fs';
import path from 'node:path';

export function nextVersion(cur, level) {
  const m = /^(\d+)\.(\d+)\.(\d+)/.exec(cur);
  if (!m) throw new Error(`버전 모양이 이상해요: ${cur}`);
  let [ma, mi, pa] = m.slice(1).map(Number);
  if (level === 'major') { ma += 1; mi = 0; pa = 0; }
  else if (level === 'minor') { mi += 1; pa = 0; }
  else if (level === 'patch') pa += 1;
  else throw new Error(`단계는 patch·minor·major 중 하나예요: ${level}`);
  return `${ma}.${mi}.${pa}`;
}

const kstDate = (d = new Date()) => new Date(d.getTime() + 9 * 3600_000).toISOString().slice(0, 10);

export function bump({ root = '.', level, title, why, news, pkg = 'package.json', changelog = 'CHANGELOG.md', readme = 'README.md', dry = false, today = kstDate() }) {
  if (!title?.trim() || !why?.trim() || !news?.trim()) throw new Error('제목·변경 이유·새 소식을 모두 입력해주세요.');
  const pkgPath = path.resolve(root, pkg);
  const text = fs.readFileSync(pkgPath, 'utf8');
  const cur = JSON.parse(text).version;
  const next = nextVersion(cur, level);
  const out = { from: cur, to: next, files: [] };
  const pending = [];
  const write = (p, t) => { out.files.push(path.relative(root, p) || p); pending.push([p, t]); };
  write(pkgPath, text.replace(/"version":\s*"[^"]*"/, `"version": "${next}"`));
  const lock = path.join(path.dirname(pkgPath), 'package-lock.json');
  if (path.basename(pkgPath) === 'package.json' && fs.existsSync(lock)) {
    const j = JSON.parse(fs.readFileSync(lock, 'utf8'));
    j.version = next;
    if (j.packages?.['']) j.packages[''].version = next;
    write(lock, `${JSON.stringify(j, null, 2)}\n`);
  }
  if (title && why) {
    const cl = path.resolve(root, changelog);
    const entry = `## ${title}(v${next}) — ${today}\n\n- ${why}\n\n`;
    const old = fs.existsSync(cl) ? fs.readFileSync(cl, 'utf8') : '# 변경 기록\n\n';
    const h = /^# .*\n+/.exec(old);
    write(cl, h ? old.slice(0, h[0].length) + entry + old.slice(h[0].length) : entry + old);
  }
  const rd = path.resolve(root, readme);
  if (news && fs.existsSync(rd)) {
    const r = fs.readFileSync(rd, 'utf8');
    const h = /^## 새 소식[^\n]*\n+/m.exec(r);
    if (h) write(rd, r.slice(0, h.index + h[0].length) + `- **v${next}** — ${news}\n` + r.slice(h.index + h[0].length));
    else throw new Error("README에 '## 새 소식' 제목이 필요합니다. 파일은 변경하지 않았습니다.");
  }
  if (!fs.existsSync(rd)) throw new Error("README가 없습니다. 파일은 변경하지 않았습니다.");
  if (!dry) for (const [file, content] of pending) fs.writeFileSync(file, content);
  return out;
}

function arg(name) { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : undefined; }

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  let level = process.argv[2];
  if (!level || level.startsWith('--')) { console.error('단계(patch·minor·major)를 먼저 적어 주세요.'); process.exit(2); }
  if (level === 'auto') throw new Error('minoom미눔은 검증한 작업을 확인해 patch·minor·major를 직접 선택합니다.');
  const r = bump({ level, title: arg('title'), why: arg('why'), news: arg('news'), pkg: arg('pkg'), changelog: arg('changelog'), readme: arg('readme'), dry: process.argv.includes('--dry') });
  console.log(`${r.from} → ${r.to} (${level})${process.argv.includes('--dry') ? ' [미리 보기, 파일 안 바꿈]' : ''}`);
  for (const f of r.files) console.log(`- ${f}`);
  if (r.note) console.log(r.note);
}


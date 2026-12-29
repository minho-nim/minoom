import {configDefaults,defineConfig} from 'vitest/config';

export default defineConfig({
 test:{
  // 개발 스킬의 node:test 스크립트는 앱의 Vitest 테스트가 아니다.
  exclude:[...configDefaults.exclude,'.agents/**','.claude/**'],
 },
});

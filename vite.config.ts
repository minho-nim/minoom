import {defineConfig,type Plugin} from 'vite';
import react from '@vitejs/plugin-react';
import {readFileSync} from 'node:fs';
const version=JSON.parse(readFileSync(new URL('./package.json',import.meta.url),'utf8')).version as string;
const base=process.env.VITE_BASE_PATH||'/';
const versionFile=():Plugin=>({
 name:'minoom-version',
 configureServer(server){server.middlewares.use((req,res,next)=>{
  const path=req.url?.split('?')[0];
  if(path!=='/version.json'&&path!==`${base.replace(/\/$/,'')}/version.json`)return next();
  res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');
  res.end(JSON.stringify({version,source:'development',builtAt:null}));
 });},
 generateBundle(){this.emitFile({type:'asset',fileName:'version.json',source:JSON.stringify({version,source:'build',builtAt:new Date().toISOString()},null,2)});},
});
export default defineConfig({base,define:{__APP_VERSION__:JSON.stringify(version)},plugins:[react(),versionFile()],build:{rollupOptions:{output:{manualChunks:{three:['three'],online:['@supabase/supabase-js']}}}}});

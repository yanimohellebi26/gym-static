// Isolated UI test server: the production account module is replaced only in
// this in-memory bundle. No account credentials, remote writes, or demo backdoor.
import {build} from 'esbuild';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {ensurePoseModel} from '../../scripts/pose-model.mjs';
const root=path.resolve('dist'),port=Number(process.env.UI_TEST_PORT||4187);
await ensurePoseModel();
const bundle=await build({entryPoints:['dist/app.js'],bundle:true,write:false,format:'esm',plugins:[{
  name:'isolated-ui-account',setup(builder){
    builder.onResolve({filter:/^\.\/account\.js$/},()=>({path:'ui-account',namespace:'fixture'}));
    builder.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:`
      import {emptyState,validateState} from './domain.js';
      export async function connectAccount(ids){
        document.querySelector('#save-status').textContent='Enregistré sur ce téléphone';
        return validateState(JSON.parse(localStorage.getItem('serie.ui.fixture')||'null')||emptyState(),ids);
      }
      export function saveAccount(state){localStorage.setItem('serie.ui.fixture',JSON.stringify(state));return true;}
      export const accountMode=()=>'account',guestRecovery=()=>null,deleteOnlineNotebook=async()=>{};
    `,resolveDir:root}));
  }
}]});
// Auth tests exercise the real account code and SDK. Only HTTP responses are
// intercepted by Playwright; this test-only build never contacts production.
// /auth.html : inscriptions et Google ouverts ; /auth-closed.html : fermés, comme en production.
const authBuild=open=>build({entryPoints:['dist/app.js'],bundle:true,write:false,format:'esm',define:{
  'process.env.SIGNUP_ENABLED':JSON.stringify(open),'process.env.GOOGLE_SIGNIN_ENABLED':JSON.stringify(open),
  'process.env.SUPABASE_URL':JSON.stringify('https://auth.serie.test'),
  'process.env.SUPABASE_PUBLISHABLE_KEY':JSON.stringify('sb_publishable_isolated_auth_test')
}});
const authBundles={'/auth':await authBuild('true'),'/auth-closed':await authBuild('false')};
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname.startsWith('/vendor/mediapipe/')){
    const vendorRoot=path.resolve('node_modules/@mediapipe/tasks-vision');
    const file=path.resolve(vendorRoot,url.pathname.slice('/vendor/mediapipe/'.length));
    if(!file.startsWith(vendorRoot+path.sep)){res.writeHead(403).end();return;}
    try{const content=await fs.readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'}).end(content);}catch{res.writeHead(404).end();}
    return;
  }
  if(url.pathname==='/app.js'){res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'}).end(bundle.outputFiles[0].contents);return;}
  const auth=authBundles[url.pathname.replace(/(-app\.js|\.html)$/,'')];
  if(auth&&url.pathname.endsWith('-app.js')){res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'}).end(auth.outputFiles[0].contents);return;}
  if(auth&&url.pathname.endsWith('.html')){const html=(await fs.readFile(path.join(root,'index.html'),'utf8')).replace('./app.js','.'+url.pathname.replace('.html','-app.js'));res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'}).end(html);return;}
  const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  try{const content=await fs.readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(content);}catch{res.writeHead(404).end();}
}).listen(port,'127.0.0.1',()=>console.log(`UI tests: http://127.0.0.1:${port}`));

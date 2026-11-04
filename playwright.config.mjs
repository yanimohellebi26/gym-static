import path from 'node:path';
import fs from 'node:fs';
const localLibraries=path.resolve('artifacts/mobile/webkit-libs/usr/lib/x86_64-linux-gnu');
if(fs.existsSync(localLibraries))process.env.LD_LIBRARY_PATH=[localLibraries,process.env.LD_LIBRARY_PATH].filter(Boolean).join(':');
import {defineConfig} from '@playwright/test';
const chromeChannel=process.env.PLAYWRIGHT_CHROMIUM_CHANNEL || (fs.existsSync('/usr/bin/google-chrome')?'chrome':undefined);
export default defineConfig({
  testDir:'tests/browser',testMatch:'*.spec.mjs',fullyParallel:true,workers:2,timeout:30000,
  reporter:[['list'],['html',{outputFolder:'artifacts/mobile/report',open:'never'}]],
  outputDir:'artifacts/mobile/results',
  use:{baseURL:'http://127.0.0.1:4187',locale:'fr-FR',timezoneId:'Europe/Paris',isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce',screenshot:'only-on-failure',trace:'retain-on-failure'},
  projects:[
    {name:'chrome-320',use:{browserName:'chromium',channel:chromeChannel,viewport:{width:320,height:640}}},
    {name:'webkit-390',use:{browserName:'webkit',viewport:{width:390,height:844},launchOptions:{env:{...process.env}}}},
    {name:'chrome-360',use:{browserName:'chromium',channel:chromeChannel,viewport:{width:360,height:780}}},
    {name:'chrome-390',use:{browserName:'chromium',channel:chromeChannel,viewport:{width:390,height:844}}},
    {name:'chrome-430',use:{browserName:'chromium',channel:chromeChannel,viewport:{width:430,height:932}}}
  ],
  webServer:{command:'node tests/browser/server.mjs',url:'http://127.0.0.1:4187',reuseExistingServer:false,timeout:20000}
});

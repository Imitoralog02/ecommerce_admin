import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {requirePassingReport} from './ci-report.mjs';

const root=path.resolve(fileURLToPath(new URL('../',import.meta.url)));
const reports=path.join(root,'.ci-reports');
const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>
  !/^(?:VITE_|API_PROXY_TARGET|AUTH_|BUSINESS_|SPRING_|JWT_|POSTGRES_|REDIS_|MAIL_|INTERNAL_|PASSWORD_)/i.test(key) && key!=='NODE_OPTIONS'));
env.CI='true';env.VITE_API_BASE_URL='/api/v1';
function run(binary,args=[]){
  const result=spawnSync(process.execPath,[path.join(root,binary),...args],{cwd:root,env,stdio:'inherit',windowsHide:true});
  if(result.error||result.status!==0)throw Error('CI step failed: '+path.basename(binary));
}
try{
  fs.mkdirSync(reports,{recursive:true});
  for(const name of ['tests.json','junit.xml','summary.json']){
    const file=path.join(reports,name);if(fs.existsSync(file))fs.unlinkSync(file);
  }
  run('tools/ci-report.test.mjs');
  run('node_modules/eslint/bin/eslint.js',['.']);
  run('node_modules/typescript/bin/tsc',['-p','tsconfig.test.json']);
  run('node_modules/typescript/bin/tsc',['-p','tsconfig.ci.json']);
  run('node_modules/vitest/vitest.mjs',['run','--config','vitest.ci.config.ts']);
  const summary=requirePassingReport(JSON.parse(fs.readFileSync(path.join(reports,'tests.json'),'utf8')));
  run('node_modules/typescript/bin/tsc',['-b']);
  for(const mode of ['staging','production']){
    run('node_modules/vite/bin/vite.js',['build','--config','vite.ci.config.ts','--mode',mode,'--outDir',`.ci-dist/${mode}`]);
    if(!fs.existsSync(path.join(root,`.ci-dist/${mode}/index.html`)))throw Error('Missing admin build: '+mode);
  }
  fs.writeFileSync(path.join(reports,'summary.json'),JSON.stringify({...summary,builds:['staging','production']},null,2));
  console.log('PASS admin CI: '+JSON.stringify(summary));
}catch(error){console.error(error.message);process.exitCode=1;}

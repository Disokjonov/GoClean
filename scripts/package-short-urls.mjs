// V3.5. Run only after the normal build and checks. Keep dist/client intact.
// Materialize a separate, disposable Render publish tree. No file deletion.
import assert from 'node:assert/strict';
import {copyFile, mkdir, readFile, readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {constants} from 'node:fs';

const input = 'dist/client';
const output = 'dist/render-public';
const domain = 'https://go-clean.uz';
const read = file => readFile(join(input, file));
const xml = (await read('sitemap.xml')).toString();
const urls = [...xml.matchAll(/<loc>https:\/\/go-clean\.uz([^<]+)<\/loc>/g)].map(m=>m[1]);
const canonical = new Set(urls);
assert.equal(urls.length,50);
assert.equal(canonical.size,50);
assert(canonical.has('/') && canonical.has('/ru/'));
const destinations = new Map();
const old = new Set();
const config = await readFile('render.yaml','utf8');
assert(config.includes('staticPublishPath: ./dist/render-public\n'));
const rules = new Map([...config.matchAll(/- type: redirect\n +source: (\S+)\n +destination: (\S+)/g)].map(m=>[m[1],m[2]]));
for(const path of urls) {
  if(path==='/' || path==='/ru/')continue;
  assert(/^\/(ru|uz)\/[a-z][a-z-]*$/.test(path));
  assert(!rules.has(path),path+' must be a terminal URL');
  const slug = path.slice(4);
  assert(canonical.has('/uz/'+slug) && canonical.has('/ru/'+slug));
  const ru = path.startsWith('/ru/');
  const alias = (ru?'ru/':'') + slug + '.html';
  const physical = path.slice(1)+'.html';
  const target = ru ? path.slice(1)+'/index.html' : physical;
  assert.equal(rules.get('/'+alias),path,alias);
  if(!ru)assert.equal(rules.get('/'+slug),path);
  const data = await read(physical);
  assert((await read(alias)).equals(data),alias+' is no longer a copy of its target');
  assert(data.toString().includes('<link rel="canonical" href="'+domain+path+'">'));
  old.add(alias);
  destinations.set(physical,target);
}
assert.equal(old.size,48);
assert.equal(destinations.size,48);
for(const [from,to] of rules) {
  assert(!old.has(to.slice(1)),from+' would create a chain');
  assert(!rules.has(to),from+' must target a final path');
}
const plan = new Map();
async function scan(dir='') {
  for(const item of await readdir(join(input,dir),{withFileTypes:true})) {
    const file=join(dir,item.name);
    if(item.isDirectory()){await scan(file);continue}
    assert(item.isFile(),'unexpected file type '+file);
    // Root UZ HTML is already present in uz/. Copy each byte-identical pair once.
    if(old.has(file)&&!destinations.has(file))continue;
    const target=destinations.get(file)??file;
    assert(!plan.has(target) && !old.has(target),'colliding output '+target);
    plan.set(target,file);
  }
}
await scan();
for (const [from,to] of destinations)assert.equal(plan.get(to),from);
for (const from of rules.keys()) {
  if(rules.get(from)==='/' || !canonical.has(rules.get(from))) continue; // Existing home/auth/booking rules are out of scope.
  const path=from.replace(/\/$/,'').slice(1);
  for (const name of [path,path+'.html',path+'/index.html'])assert(!plan.has(name),'rule shadowed: '+from);
}
await mkdir(output); // Fail closed on stale output. A clean npm run build recreates dist.
for(const [to,from] of plan) {
  await mkdir(join(output,to,'..'),{recursive:true});
  await copyFile(join(input,from),join(output,to),constants.COPYFILE_EXCL);
}
console.log('V3.5 publish tree',output,plan.size,'files, 48 redirect sources left free.');

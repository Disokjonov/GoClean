import {cardSource} from './mobile-images.mjs';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import vm from 'node:vm';

import {publicPath,publicText} from './public-paths.mjs';
const origin = 'https://go-clean.uz';
const client = 'dist/client';
const read = file => readFile(join(client,file),'utf8');
const match = (html,regex) => Array.from(html.matchAll(regex),m=>m[1]);
const services = 'general-cleaning after-renovation-cleaning carpet-cleaning furniture-cleaning office-cleaning marble-cleaning window-cleaning curtain-cleaning facade-cleaning paving-cleaning blanket-cleaning emergency-cleaning odor-removal mold-removal disinfection'.split(' ');
const pages = [...services,'services','business','blog','about','contact','cleaning-preparation-guide','post-renovation-cleaning-checklist','terms','privacy'];
const inventory = ['/',...pages.map(name=>'/'+name+'.html')];
const expected = inventory.flatMap(path=>[path,'/ru'+path]);
const sitemap = match(await read('sitemap.xml'),/<loc>([^<]+)<\/loc>/g);
assert.deepEqual(sitemap.sort(),expected.map(path=>origin+publicPath(path)).sort(),'Sitemap must list both versions of every public cleaning page once');
const other = ['/laundry/','/laundry/ru/','/offer.html','/business-request.html','/ru/business-request.html','/legal.html','/service.html','/ru/search-general-cleaning.html'];
const routes = [...expected,...other];
const file = route => route.endsWith('/') ? route+'index.html' : route;
const htmlFiles = new Set(routes.map(file));
async function checkSource(dir=''){
  for(const entry of await readdir(join('site-v34',dir),{withFileTypes:true})){
    const path = join(dir,entry.name);
    if(entry.isDirectory()) { await checkSource(path); continue; }
    assert(entry.isFile() && (htmlFiles.has('/'+path) || /^(?:art\/[\w-]+\.(?:webp|woff2|avif)|site\.css|site\.js|office-print\.js|fonts\.txt|sitemap\.xml)$/.test(path)),path);
    const bytes=await readFile(join('site-v34',path));
    const built=/\.(html|xml)$/.test(path)?Buffer.from(publicText(bytes.toString('utf8'))):bytes;
    assert(built.equals(await readFile(join(client,path))),path+' differs from source');
  }
}
await checkSource();
// This policy covers both the current templates and legacy JS/assets still published by Render.
async function checkContactPolicy(folder) {
  for (const entry of await readdir(folder,{withFileTypes:true})) {
    const path=join(folder,entry.name);
    if(entry.isDirectory()){await checkContactPolicy(path);continue}
    if(!/\.(?:html?|js|json|txt|xml|svg|css)$/i.test(path))continue;
    const text=await readFile(path,'utf8');
    assert.doesNotMatch(text,/posthog|gc\.insights\.|gc-analytics|insights-edit|ph-no-capture|phc_\w{16}/i,path+' still contains the retired analytics integration');
    assert.doesNotMatch(text,/mailto:|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\bemail\b|goclean[.]uz|@gocleanuz\b/i,path+' has a retired contact or domain');
    for(const url of match(text,/(https?:\/\/t\.me\/[^"'\s<>]+)/gi))
      assert.equal(url,'https://t.me/Cleango_wash',path+' Telegram destination');
  }
}
await checkContactPolicy(client);
const js = await read('site.js');
new vm.Script(js);
// Keep marketing features off and prevent duplicate or unsanitized analytics.
const consentIndex=js.indexOf("gtag('consent','default'");
assert(consentIndex>=0 && consentIndex<js.indexOf("gtag('config'"),'Apply advertising defaults before GA4 config');
for(const rule of ["ad_storage:'denied'","ad_user_data:'denied'","ad_personalization:'denied'",
  'allow_google_signals:false','allow_ad_personalization_signals:false','page_location:safePage',
  'page_referrer:referrer','navigator.globalPrivacyControl','navigator.doNotTrack']){
  assert(js.includes(rule),'Analytics safeguard missing: '+rule);
}
assert.doesNotMatch(js,/analytics_storage['"]?\s*:\s*['"]granted|gtag\s*\(\s*['"]event['"]\s*,\s*['"]page_view/);
assert.equal((js.match(/measure\(['"]generate_lead['"]/g)||[]).length,1,'One successful-lead trigger');
new vm.Script(await read('office-print.js'));
for(const marker of ['G-E2XMQ78J2J','phone_click','telegram_click','entry_page','entry_channel','generate_lead','goclean-leads.bositkhans01.workers.dev/api/lead','response.ok','pending.has','response.json()','language:','/api/lead','business','order','meta','callback','contact','discount','consultation']){
  assert(js.includes(marker),marker);
}
assert(!/mockCount|mockContext|reviewData|testFail|Sinov nusxasi|Демонстрация|preventDefault\(\).*data-outbound/.test(js));
const assets = new Set(match(await read('site.css'),/url\(["']?([^"')]+)["']?\)/g));
const phoneMedia='(max-width: 420px) and (max-resolution: 2dppx) and (orientation: portrait)';
const phoneDetail=['max-resolution: 2dppx','resolution: 3dppx']
  .map(density=>'(max-width: 480px) and ('+density+') and (orientation: portrait) and (pointer: coarse) and (scripting: enabled)')
  .join(', ');
const spacer='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const deferredSource='<source data-defer media="'+phoneDetail+'" srcset="'+spacer+'"/>';
assert(js.includes('matchMedia(spacer.media)') && js.includes('spacer.remove();'),'Restore the service photo on approach');
const mobileBackdrop='@media '+phoneMedia+' {\n  .home-intro{--phone-photo:url(art/dawn-bg.webp)}';
assert((await read('site.css')).includes(mobileBackdrop),'Keep the lightweight backdrop limited to the phone hero');
for(const home of ['index.html','ru/index.html']){
  const html=await read(home);
  assert(html.includes('<picture class="home-detail">\n'+deferredSource),home+' 2x and 3x phone photo loading');
  assert(html.includes('<source media="screen and (max-width:740px) and (pointer:coarse)" srcset="/art/logo-mobile.webp"/><img alt="GoClean" height="172" src="/art/logo.webp" width="400"/>'),home+' responsive logo with original fallback');
  assert(html.includes('<source type="image/avif" media="'+phoneMedia+'" srcset="/art/detail-1254-74.avif"'),home+' mobile service photo');
  assert.match(html,/<img [^>]*fetchpriority="high"[^>]*id="hero" src="\/art\/day\.webp"/);
  assert.match(html,/<img [^>]*id="detail" loading="lazy" src="\/art\/detail\.webp" width="1254"\/>/);
}
const bodies = new Map();
for(const path of routes){
  const html = await read(file(path));
  const clean=publicPath(path);
  const telegramCount=path.startsWith('/laundry/')?2:/\/(?:contact|about|office-cleaning)\.html$/.test(path)?1:0;
  assert.equal((html.match(/href="https:\/\/t\.me\/Cleango_wash"/g)||[]).length,telegramCount,path+' Telegram links');
  if(/\/(?:general-cleaning|facade-cleaning|services)\.html$/.test(path)){
    assert.doesNotMatch(html,/\b(?:500|18)[\s.,]*000\b|bir xodim chaqiruvi|за вызов одного сотрудника/i,path+' unpublished rate');
    for(const service of ['general-cleaning','facade-cleaning']){
      if(path.endsWith('/services.html')){
        const card=html.split('class="catalog-card-body"').find(s=>s.includes('data-item="'+service+'"'));
        assert(card && /class="catalog-price">[^]*?(?:operator|оператор)/i.test(card),path+' '+service+' operator quote');
      }else if(path.endsWith('/'+service+'.html')){
        assert(/class="detail-price">(?:(?!<\/div>)[\s\S])*(?:operator|оператор)/i.test(html),path+' operator quote');
      }
    }
  }
  if(clean.startsWith('/uz/'))assert.equal(await read(clean+'.html'),html,clean+' alias');
  assert(!/(?:href|data-path)="(?:https:\/\/go-clean\.uz)?\/(?:ru\/|uz\/)?[a-z-]+\.html[?#"]/.test(html.replace(/<body [^>]+>/,'')),path+' legacy navigation');
  assert(!/https:\/\/go-clean\.uz\/[^"<> ]*\.html/.test(html),path+' legacy SEO');

  bodies.set(path,html);
  const ru = path.startsWith('/ru/') || path.startsWith('/laundry/');
  assert(html.includes('<html lang="'+(ru?'ru':'uz')+'">'),path);
  assert(html.includes('data-path="'+clean+'"'),path);
  assert.equal((html.match(/<h1\b/g)||[]).length,1,path);
  assert(!/Демонстрация|Sinov nusxasi|mockContext|demo-note|Bu sinov|noindex,nofollow|connect-src 'none'|data-outbound|calculator-card|id="calculator"/i.test(html),path);
  assert(html.includes('href="/site.css?v=37"') && html.includes('src="/site.js?v=42"'),path);
  const indexable=expected.includes(path)||path.startsWith('/laundry/');
  assert(html.includes('name="robots" content="'+(indexable?'index':'noindex')+',follow"'),path);
  if(indexable){
    assert.deepEqual(match(html,/<link rel="canonical" href="([^"]+)"/g),[origin+(path.startsWith('/laundry/')?'/laundry/':clean)],path);
    assert(/<title>[^<]+<\/title>/.test(html)&&/<meta name="description" content="[^"]+"/.test(html),path);
  }
  if(expected.includes(path)){
    const uz=path.replace(/^\/ru\//,'/');
    for(const code of ['uz','ru','x-default']){
      const dest=publicPath((code==='ru'?'/ru':'')+uz);
      assert(html.includes('hreflang="'+code+'" href="'+origin+dest+'"'),path+' '+code);
      if(code!=='x-default')assert(html.includes('data-lang="'+code+'" data-path="'+dest+'" href="'+dest+'"'),path+' switch '+code);
    }
  }
  for(const href of match(html,/<a [^>]*?href="([^"]+)"/g)){
    if(href.startsWith('#'))assert(html.includes('id="'+href.slice(1)+'"'),path+' '+href);
    else if(href.startsWith('/'))assert(routes.map(publicPath).includes(href.split(/[?#]/)[0]),path+' '+href);
    else assert(/^(tel:|https:\/\/(t\.me\/Cleango_wash$|policies\.google\.com\/))/.test(href),path+' '+href);
  }
  const home=path==='/' || path==='/ru/';
  const cards={'services':13,'office-cleaning':6,business:6,blog:2};
  const slug=path.split('/').pop().replace('.html','');
  assert.equal(html.split('srcset="/art/logo-mobile.webp"').length-1,1,path+' phone logo');
  assert.equal(html.split(cardSource).length-1,cards[slug]??0,path+' deferred cards');
  const assetsHtml=home ? html.replace(deferredSource,'') : html.replaceAll(cardSource,'');
  for(const src of match(assetsHtml,/\b(?:src|srcset)="([^"]+)"/g)){
    assert(src.startsWith('/'),path+' '+src);
    assets.add(src.split('?')[0]);
  }
  for(const form of match(html,/(<form\b[\s\S]*?<\/form>)/g)){
    for(const key of ['name','phone'])assert(new RegExp('<input [^>]*name="'+key+'"[^>]*required').test(form),path+' '+key);
    assert(form.includes('method="post"') && form.includes('name="website"'),path);
    assert(!/<(?:input|textarea)[^>]*(?:name="area"|name="message"|id="area")[^>]*required/.test(form),path);
  }
  const nodes=match(html,/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)
    .map(s=>JSON.parse(s)).flatMap(x=>x['@graph']||[x]);
  if(services.includes(slug)){
    const crumbs = nodes.filter(n=>n['@type']==='BreadcrumbList');
    assert.equal(crumbs.length,1,path);
    const links = match(html.match(/<div class="breadcrumbs">([\s\S]*?)<\/div>/)?.[1]||'',/href="([^"]+)"/g);
    const section=publicPath((ru?'/ru':'')+(slug==='office-cleaning'?'/business.html':'/services.html'));
    assert.equal(links[1],section,path);
    assert.equal(crumbs[0].itemListElement[1].item,origin+section,path);
    assert(nodes.some(n=>n['@type']==='Service'),path);
    assert(html.includes('/art/'+slug+'.webp'),path);
  }
  if(slug==='services')assert.equal(match(html,/data-item="([^"]+)"/g).length,15,path);
  if(slug==='blog')for(const post of ['cleaning-preparation-guide','post-renovation-cleaning-checklist'])assert(html.includes('href="'+(ru?'/ru/':'/uz/')+post+'"'),path);
  if(path.startsWith('/laundry/')){
    const rows = source => match(source,/<tbody[^>]*>([\s\S]*?)<\/tbody>/g)
      .flatMap(t=>match(t,/<tr[^>]*>([\s\S]*?)<\/tr>/g)).map(row=>row.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim());
    assert.equal(rows(html).length,68);
    assert.deepEqual(rows(html),rows(await readFile('laundry/index.html','utf8')),path);
  }
}
// Use the detail page as the source of truth for each published numeric rate.
const rates = ['furniture','marble','carpet','paving','window','curtain','blanket'];
for (const prefix of ['', '/ru']) {
  const catalog = bodies.get(prefix+'/services.html');
  const cards = catalog.split('class="catalog-card-body"').slice(1);
  for (const name of rates) {
    const id = name+'-cleaning';
    const card = cards.find(part=>part.includes('data-item="'+id+'"'));
    const detail = bodies.get(prefix+'/'+id+'.html');
    const values = detail.match(/class="detail-price"><strong>([^<]+)<\/strong><span>([^<]+)<\/span>/);
    assert(values && /\d/.test(values[1]),prefix+' rate missing '+id);
    assert(card?.includes('class="catalog-price"><strong>'+values[1]+'</strong><small>'+values[2]+'</small>'),prefix+' catalog mismatch '+id);
  }
  const guide=bodies.get(prefix+'/blog.html');
  const office=bodies.get(prefix+'/office-cleaning.html');
  assert(office.includes('src="/office-print.js?v=1"') && office.includes('id="office-checklist"'));
  assert.equal((office.match(/data-checklist-field\b/g)||[]).length,16);
  assert(guide.includes('href="'+publicPath(prefix+'/office-cleaning.html')+'#office-checklist"'));
  assert(guide.includes('id="cleaning-supplies"'));
  for(const service of ['general-cleaning','after-renovation-cleaning']){
    assert(bodies.get(prefix+'/'+service+'.html').includes('href="'+publicPath(prefix+'/blog.html')+'#cleaning-supplies"'));
  }
  for(const id of ['general-cleaning','after-renovation-cleaning','furniture-cleaning','office-cleaning']){
    const service=bodies.get(prefix+'/'+id+'.html');
    assert(guide.includes('href="'+publicPath(prefix+'/'+id+'.html')+'"'),id+' missing from guide');
    assert(service.includes('href="'+publicPath(prefix+'/blog.html')+'#choose-cleaning"'),id+' missing guide link');
  }
}
for(const src of assets)assert((await readFile(join(client,src))).length>0,src);
console.log('GoClean release verified: 58 pages, 25 language pairs, 30 services, 2 × 68 Laundry prices and all linked assets.');

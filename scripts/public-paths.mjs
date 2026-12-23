import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

// The host resolves /ru/name and /uz/name from language folders. Some bare
// top-level slugs still have permanent redirects to the old .html files.
const legacy = new Set(['/service.html','/legal.html','/ru/search-general-cleaning.html']);
export function publicPath(path) {
  if (!path.endsWith('.html') || legacy.has(path)) return path;
  const slug = path.slice(0,-5);
  return path.startsWith('/ru/') || path === '/offer.html' ? slug : '/uz'+slug;
}

export function publicText(text) {
  // Local anchors, route metadata, JSON-LD and sitemap. Keep queries/fragments.
  return text
    .replace("script-src 'self' https://www.googletagmanager.com;", "script-src 'self' https://www.googletagmanager.com https://us-assets.i.posthog.com;")
    .replace("connect-src 'self' https://goclean-leads.", "connect-src 'self' https://us.i.posthog.com https://us-assets.i.posthog.com https://goclean-leads.")
    .replaceAll('<!-- contact:email:disabled -->','')
    .replace(/((?:\b(?:href|data-path)="|https:\/\/go-clean\.uz))(\/(?:ru\/)?[a-z-]+\.html)(?=["?#<])/g,
    (_,prefix,path)=>prefix+publicPath(path))
    .replaceAll('/site.js?v=34"', '/site.js?v=37"')
    .replaceAll('/site.css?v=34"', '/site.css?v=35"');
}

export async function writePublicPages(client) {
  const sitemap = await readFile(join(client,'sitemap.xml'),'utf8');
  const pages = Array.from(sitemap.matchAll(/<loc>https:\/\/go-clean\.uz([^<]+)<\/loc>/g),m=>m[1]);
  pages.push(...legacy,'/offer.html','/business-request.html','/ru/business-request.html','/laundry/','/laundry/ru/');
  await mkdir(join(client,'uz'),{recursive:true});
  for (const page of pages) {
    const filename=join(client,page.endsWith('/') ? page+'index.html' : page);
    const text=publicText(await readFile(filename,'utf8'));
    await writeFile(filename,text);
    // Keep old inbound links useful without JS, with a single canonical.
    const url=publicPath(page);
    if(url.startsWith('/uz/')) await writeFile(join(client,url+'.html'),text);
  }
  await writeFile(join(client,'sitemap.xml'),publicText(sitemap));
}

// The header already displays the logo with brightness(0). The lossless
// phone variant stores the same 400 x 171 alpha plane without unused colour.
const phone = 'screen and (max-width:740px) and (pointer:coarse)';
const logo = '<source media="'+phone+'" srcset="/art/logo-mobile.webp"/>';
const blank = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
export const cardSource = '<source data-card media="'+phone+' and (scripting:enabled)" srcset="'+blank+'"/>';
const picture = (source, image) => '<picture style="display:contents">'+source+image+'</picture>';

export function mobileImages(html) {
  const slug = html.match(/<body[^>]* data-slug="([^"]*)"/)?.[1];
  // Home uses an empty slug. Only skip documents without a page marker.
  if (slug === undefined) return html;
  let page = html.replace(/<img [^>]*src="\/art\/logo\.webp"[^>]*>/, image => picture(logo, image));
  if (!['services', 'office-cleaning', 'business', 'blog'].includes(slug)) return page;

  // Keep the first catalog row and all hero images on their native path.
  // The original img remains in the HTML, including its alt text and size.
  let cards = 0;
  return page.replace(/<img [^>]*src="\/art\/(?!logo\.)[^"]+\.webp"[^>]*>/g, image => {
    if (slug !== 'blog' && !image.includes('loading="lazy"')) return image;
    if (slug === 'services' && ++cards <= 2) return image;
    return picture(cardSource, image);
  });
}

import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const priceNumber = new Intl.NumberFormat("fr-FR");
const origin = "https://go-clean.uz";
const routes = { uz: "/laundry/", ru: "/laundry/ru/" };
const copy = {
  uz: {
    title: "Toshkentda kimyoviy tozalash va kir yuvish | GoClean Laundry",
    heading: "Toshkentda kimyoviy tozalash va kir yuvish",
    description: "Kiyim, poyabzal va uy tekstilini tozalash. GoClean Laundry narxlarini ko‘ring va savollaringizni operatorga bering.",
    price: "Narxlarni ko‘rish", contact: "Bog‘lanish", catalog: "Xizmatlar va narxlar",
    unitNote: "Narxlar so‘mda. Maxsus o‘lchov birliklari tegishli satrlarda yozilgan. Birligi ko‘rsatilmagan xizmatlar bo‘yicha operator bilan aniqlashtiring.",
    item: "Buyum yoki xizmat", amount: "Narx", currency: "so‘m",
    question: "Buyumingiz ro‘yxatda yo‘qmi?", help: "Xizmat va narxni operator bilan aniqlashtiring.",
    call: "Qo‘ng‘iroq qilish", home: "GoClean bosh sahifasi", skip: "Asosiy mazmunga o‘tish",
    menu: "Bo‘limlar", language: "Til"
  },
  ru: {
    title: "Химчистка и стирка в Ташкенте | GoClean Laundry",
    heading: "Химчистка и стирка в Ташкенте",
    description: "Чистка одежды, обуви и домашнего текстиля. Посмотрите цены GoClean Laundry и уточните детали у оператора.",
    price: "Посмотреть цены", contact: "Связаться", catalog: "Услуги и цены",
    unitNote: "Цены указаны в сумах. Особые единицы измерения указаны в соответствующих строках. Если единица не указана, уточните её у оператора.",
    item: "Изделие или услуга", amount: "Цена", currency: "сум",
    question: "Не нашли своё изделие?", help: "Уточните услугу и стоимость у оператора.",
    call: "Позвонить", home: "На главную GoClean", skip: "К основному содержанию",
    menu: "Разделы", language: "Язык"
  }
};
const escapeHtml = value => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export async function writeLaundryPages(directory) {
  const groups = JSON.parse(await readFile(new URL("../laundry/prices.json", import.meta.url), "utf8"));
  for (const [lang, labels] of Object.entries(copy)) {
    const isRussian = lang === "ru";
    const other = isRussian ? "uz" : "ru";
    const catalog = groups.map(group => {
      const heading = escapeHtml(group[lang]);
      const photo = group.image ? `<img src="/laundry/assets/${group.image}.webp" alt="" width="640" height="420" loading="lazy">` : "";
      const rows = group.items.map(([uz, ru, amount]) =>
        `<tr><th scope="row">${escapeHtml(isRussian ? ru : uz)}</th><td>${priceNumber.format(amount)})+(?!\\d))/g, " ")} ${labels.currency}</td></tr>`
      ).join("\n");
      return `<details class="price-group"><summary>${heading}</summary><div class="price-body">${photo}
        <table aria-label="${heading}"><thead><tr><th scope="col">${labels.item}</th><th scope="col">${labels.amount}</th></tr></thead>
        <tbody>${rows}</tbody></table></div></details>`;
    }).join("\n");
    const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${labels.title}</title>
<meta name="description" content="${labels.description}">
<link rel="canonical" href="${origin + routes[lang]}">
<link rel="alternate" hreflang="uz" href="${origin + routes.uz}">
<link rel="alternate" hreflang="ru" href="${origin + routes.ru}">
<link rel="alternate" hreflang="x-default" href="${origin + routes.uz}">
<link rel="stylesheet" href="/laundry/laundry.css">
</head>
<body>
<a class="skip-link" href="#content">${labels.skip}</a>
<header class="masthead wrap">
<a class="wordmark" href="${routes[lang]}"><span>GoClean</span> Laundry</a>
<nav aria-label="${labels.menu}"><a href="#prices">${labels.catalog}</a><a href="#contact">${labels.contact}</a></nav>
<a class="language" href="${routes[other]}" lang="${other}" hreflang="${other}" aria-label="${isRussian ? "O‘zbekcha" : "Русский"}">${other.toUpperCase()}</a>
</header>
<main id="content">
<section class="hero wrap">
  <div class="hero-copy">
    <h1>${labels.heading}</h1>
    <p>${labels.description}</p>
    <div class="actions"><a class="button primary" href="#prices">${labels.price}</a><a class="button secondary" href="#contact">${labels.contact}</a></div>
  </div>
</section>
<section class="prices wrap" id="prices">
  <h2>${labels.catalog}</h2><p class="unit-note">${labels.unitNote}</p>
  <div class="catalog">${catalog}</div>
</section>
<section class="contact wrap" id="contact">
  <h2>${labels.question}</h2><p>${labels.help}</p>
  <div class="actions"><a class="button primary" href="tel:+998977071515">${labels.call} <span>+998 97 707 15 15</span></a><a class="button secondary" href="https://t.me/gocleanuz">Telegram</a></div>
</section>
</main>
<footer class="footer wrap"><span>GoClean Laundry</span><a href="${isRussian ? "/ru/" : "/"}">${labels.home}</a></footer>
</body></html>
`;
    await writeFile(resolve(directory, isRussian ? "ru/index.html" : "index.html"), html);
  }
}

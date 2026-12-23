(()=>{
'use strict';
const $=(s,n=document)=>n.querySelector(s),all=(s,n=document)=>Array.from(n.querySelectorAll(s));
const lang=()=>document.documentElement.lang==='ru';

// Replace legacy addresses without dropping campaign parameters or fragments.
const canonicalPath=document.body.dataset.path;
if(/^\/(?:ru|uz)\/[a-z-]+$|^\/offer$/.test(canonicalPath) && location.pathname!==canonicalPath
   && /^https?:$/.test(location.protocol)){
  history.replaceState(history.state,'',canonicalPath+location.search+location.hash);
}
const live = ['go-clean.uz','www.go-clean.uz','goclean-uz.onrender.com'].includes(location.hostname);
const analytics = live && document.body.dataset.slug !== 'laundry';
// Keep only a site route and a short source category for this tab. No raw
// referrer, incoming query string, customer fields or generated identifier.
function entryContext(){
  const key='goclean.entry.v1',now=Date.now();
  const page=canonicalPath;
  const incoming=new URLSearchParams(location.search);
  let ref='';
  try{ref=new URL(document.referrer).hostname}catch{}
  const internal=ref===location.hostname;
  const categories={
    chatgpt:['chatgpt','chatgpt.com','chat.openai.com'],
    perplexity:['perplexity','perplexity.ai','www.perplexity.ai'],
    google:['google','google.com','www.google.com','google.uz','www.google.uz'],
    yandex:['yandex','yandex.uz','yandex.ru','ya.ru'],
    telegram:['telegram','t.me','web.telegram.org'],
    instagram:['instagram','ig','instagram.com','www.instagram.com','l.instagram.com'],
    facebook:['facebook','fb','facebook.com','www.facebook.com','m.facebook.com']
  };
  const tag=(incoming.get('utm_source')||'').toLowerCase();
  const match=Object.keys(categories).find(k=>categories[k].includes(tag||ref));
  const channel=match||(tag?'campaign':ref&&!internal?'referral':'unknown');
  let entry={page,channel};
  try{
    const prev=JSON.parse(sessionStorage.getItem(key)||'null');
    // A language switch can carry the same source tag into the new URL.
    if(internal && prev && now>=prev.time && now-prev.time<1800000 &&
       (!tag || prev.channel===channel) &&
       /^\/(?:ru\/|(?:ru|uz)\/[a-z-]{1,50}|offer)?$/.test(prev.page) &&
       [...Object.keys(categories),'campaign','referral','unknown'].includes(prev.channel)){
      entry={page:prev.page,channel:prev.channel};
    }
    sessionStorage.setItem(key,JSON.stringify({...entry,time:now}));
  }catch{ /* Storage may be disabled. The page still works. */ }
  return entry;
}
const entry=analytics&&canonicalPath&&!canonicalPath.endsWith('.html')?entryContext():null;
// Optional, event-only analytics. The lead flow and GA4 are independent.
let insight=()=>{};
if (analytics && entry && /^(www\.)?go-clean\.uz$/.test(location.hostname)) {
  try {
    const consentKey='gc.insights.v1', ru=lang();
    const label=ru?'Настройки аналитики':'Tahlil sozlamalari';
    let storageError=false;
    const readChoice=()=>{try{return storageError?'no':localStorage.getItem(consentKey)}catch{return null}};
    const blocked=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1';
    const allowed=()=>!blocked()&&readChoice()==='yes';
    const names=new Set(['$pageview','form_start','phone_click','telegram_click','generate_lead']);
    const leads=new Set(['order','callback','consultation','business','contact','meta','discount']);
    const services=new Set(['general-cleaning','after-renovation-cleaning','carpet-cleaning',
      'furniture-cleaning','office-cleaning','marble-cleaning','window-cleaning','curtain-cleaning',
      'facade-cleaning','paving-cleaning','blanket-cleaning','emergency-cleaning','odor-removal',
      'mold-removal','disinfection']);
    const pages=new Set([...services,'about','blog','business','contact','services','terms','privacy',
      'business-request','cleaning-preparation-guide','post-renovation-cleaning-checklist']);
    const knownPath=path=>['/','/ru/','/offer'].includes(path)||
      (/^\/(ru|uz)\/[a-z-]+$/.test(path)&&pages.has(path.split('/')[2]));
    const serviceKeys=new Set([...services,'general-office','regular-office','warehouse','after-renovation']);
    let sdk,loading=false,active=false;
    const seen=new WeakSet();

    // Rebuild the envelope at the last SDK hook. Never spread SDK defaults,
    // campaign parameters, referrers, user input or arbitrary extra fields.
    function filterEvent(event){
      if(!active||!allowed()||!names.has(event?.event))return null;
      const {token,distinct_id,service_slug,lead_source}=event.properties||{};
      if(!token||!distinct_id)return null;
      const properties={token,distinct_id,$process_person_profile:false,
        site_language:ru?'ru':'uz',entry_channel:entry.channel};
      if(knownPath(canonicalPath))properties.page_path=canonicalPath;
      if(knownPath(entry.page))properties.entry_page=entry.page;
      if(serviceKeys.has(service_slug))properties.service_slug=service_slug;
      if(event.event==='generate_lead'&&leads.has(lead_source))properties.lead_source=lead_source;
      return {event:event.event,uuid:event.uuid,timestamp:event.timestamp,properties};
    }
    insight=(event,service,source)=>{
      if(!active||!allowed()||!names.has(event))return;
      try{
        const fields={};
        if(serviceKeys.has(service))fields.service_slug=service;
        if(event==='generate_lead'&&leads.has(source))fields.lead_source=source;
        sdk.capture(event,fields);
      }catch{}
    };
    document.addEventListener('focusin',e=>{
      const form=e.target.closest?.('form');
      if(!form||!active||!allowed()||seen.has(form))return;
      seen.add(form);
      insight('form_start',document.body.dataset.slug);
    });
    function sync(){
      if(!allowed()){
        const stop=active;
        active=false;
        if(stop)try{sdk.opt_out_capturing()}catch{}
        return;
      }
      if(active||loading)return;
      if(!window.posthog){
        const script=document.createElement('script');
        script.id='gc-analytics';script.async=true;
        script.referrerPolicy='no-referrer';
        script.src='https://us-assets.i.posthog.com/static/array.js';
        loading=true;
        script.onload=()=>{loading=false;if(window.posthog)sync()};
        script.onerror=()=>{loading=false;script.remove()};
        document.head.append(script);
        return;
      }
      try {
        if(!sdk){
          const ph=window.posthog;
          ph.init('phc_nXofdN4uShwrsUMYX4NM5AiS54YDnNEj6dkUPWRqQGor',{
            api_host:'https://us.i.posthog.com',ui_host:'https://us.posthog.com',
            defaults:'2026-08-30',person_profiles:'never',ip:false,
            persistence:'memory',disable_persistence:true,request_batching:false,
            save_campaign_params:false,save_referrer:false,store_google:false,
            advanced_disable_flags:true,disable_external_dependency_loading:true,
            disable_session_recording:true,autocapture:false,enable_heatmaps:false,
            capture_pageview:false,capture_pageleave:false,capture_dead_clicks:false,
            capture_performance:false,capture_exceptions:false,disable_surveys:true,
            disable_web_experiments:true,disable_product_tours:true,disable_conversations:true,
            mask_all_text:true,mask_all_element_attributes:true,before_send:filterEvent
          });
          sdk=ph;
        }
        if(!allowed())return;
        if(sdk.has_opted_out_capturing())sdk.opt_in_capturing({captureEventName:false});
        active=true;
        insight('$pageview',document.body.dataset.slug);
      }catch{active=false}
    }

    const footer=$('footer');
    const edit=document.createElement('button');
    edit.type='button';edit.className='insights-edit';edit.textContent=label;
    const promptId='gc-analytics-prompt';
    function ask(manual=false){
      if(blocked())return;
      document.getElementById(promptId)?.remove();
      const q=document.createElement('aside');
      q.id=promptId;q.className='ph-no-capture';
      q.setAttribute('aria-label',label);
      const info=document.createElement('p');
      info.id='gc-analytics-description';
      info.textContent=ru
        ?'Разрешить PostHog учитывать просмотры страниц, нажатия на кнопки связи, начало и отправку заявок? Выбор можно изменить внизу страницы.'
        :'PostHog orqali sahifa ko‘rishlari, aloqa tugmalariga bosishlar, boshlangan va yuborilgan arizalar sonini hisoblashga rozimisiz? Tanlovni sahifa pastida o‘zgartirishingiz mumkin.';
      const actions=document.createElement('div');
      q.append(info,actions);
      const close=()=>{
        const next=manual?edit:q.nextElementSibling;
        q.remove();
        if(next){
          if(!manual&&!next.hasAttribute('tabindex')){
            next.tabIndex=-1;
            next.addEventListener('blur',()=>next.removeAttribute('tabindex'),{once:true});
          }
          next.focus({preventScroll:!manual});
        }
      };
      q.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close()}});
      for(const [choice,title] of [['yes',ru?'Разрешить':'Roziman'],['no',ru?'Отклонить':'Rad etish']]){
        const b=document.createElement('button');
        b.type='button';b.textContent=title;
        b.setAttribute('aria-describedby',info.id);
        b.onclick=()=>{
          try{localStorage.setItem(consentKey,choice);storageError=false}
          catch{
            // Quota may block writes while still allowing erasure of a stale opt-in.
            storageError=true;
            if(choice==='no')try{localStorage.removeItem(consentKey)}catch{}
            sync();
            info.textContent=ru?'Не удалось сохранить выбор. На этой странице PostHog отключён.':'Tanlov saqlanmadi. Bu sahifada PostHog o‘chirildi.';
            return;
          }
          close();
          sync();
        };
        actions.append(b);
      }
      const hero=$('main .intro');
      if(hero&&!manual)hero.after(q);
      else if(footer)footer.before(q);
      else document.body.append(q);
      if(manual){
        q.scrollIntoView({block:'center',behavior:'instant'});
        actions.firstChild.focus({preventScroll:true});
      }
    }
    function reconcile(){
      if(readChoice()||blocked())document.getElementById(promptId)?.remove();
      sync();
    }
    if(!blocked()){
      edit.onclick=()=>ask(true);
      footer?.append(edit);
      if(!readChoice())ask();
      window.addEventListener('storage',e=>{
        if(e.key===consentKey||e.key===null)reconcile();
      });
      window.addEventListener('pageshow',reconcile);
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)reconcile()});
      sync();
    }
  }catch{}
}
function measure(event,service,extra={}){
  if(!entry)return;
  const context={site_language:document.documentElement.lang,entry_page:entry.page,entry_channel:entry.channel};
  if(service && /^[a-z-]{1,48}$/.test(service) && /(?:-cleaning|-removal|^disinfection|^regular-office|^general-office|^warehouse|^after-renovation)$/.test(service))
    context.service_slug=service;
  insight(event,context.service_slug,extra.lead_source);
  try{window.gtag?.('event',event,{...context,...extra})}catch{ /* Never block a contact action. */ }
}
if (analytics) {
  const analyticsMeasurementId='G-E2XMQ78J2J';
  window.dataLayer=window.dataLayer||[];
  window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
  window.gtag('js',new Date());
  window.gtag('config',analyticsMeasurementId);
  document.addEventListener('click',event=>{
    const link=event.target?.closest?.('a[href]');
    if(link?.protocol==='tel:')measure('phone_click',document.body.dataset.slug);
    if(link?.href==='https://t.me/Cleango_wash')measure('telegram_click',document.body.dataset.slug);
  },{capture:true});
  const analyticsScript=document.createElement('script');
  analyticsScript.async=true;
  analyticsScript.src=`https://www.googletagmanager.com/gtag/js?id=${analyticsMeasurementId}`;
  const loadAnalytics=()=>document.head.appendChild(analyticsScript);
  if(document.readyState==='complete')loadAnalytics();else window.addEventListener('load',loadAnalytics,{once:true});
}
const endpoint = live ? 'https://goclean-leads.bositkhans01.workers.dev/api/lead' : '/api/lead';
const names = {
  type: {office:['Ofis','Офис'],retail:['Do‘kon','Магазин'],mall:['Savdo markazi','Торговый центр'],production:['Ishlab chiqarish','Производство'],warehouse:['Ombor','Склад'],apartment:['Ko‘p qavatli uy','Многоквартирный дом'],other:['Boshqa','Другое']},
  service: {'regular-office':['Muntazam ofis tozalash','Регулярная уборка офиса'],'general-office':['Ofisni general tozalash','Генеральная уборка офиса'],warehouse:['Ombor va sex tozalash','Уборка склада и цеха'],'after-renovation':['Ta’mirdan keyin tozalash','Уборка после ремонта'],'facade-cleaning':['Fasad va oyna yuvish','Мойка фасада и окон'],disinfection:['Dezinfeksiya','Дезинфекция'],other:['Biznes tozalash','Уборка для бизнеса']}
};
const tr=(a,b)=>lang()?b:a;
function context(s){
 const p=new URLSearchParams(s);
 const a=['type','service'].map(key=>[key,p.get(key)]).filter(([k,v])=>v && Object.hasOwn(names[k],v));
 return Object.fromEntries(a);
}
function pathFor(k){
 let q=k.split('?')[0],params=new URLSearchParams(k.split('?')[1]);
 if(q==='/service.html'){
 let id=params.get('slug');if(id==='after-renovation')id='after-renovation-cleaning';
 if(!/^[a-z-]+$/.test(id||'')||!((id.endsWith('-cleaning')||id.endsWith('-removal')||id==='disinfection')))id='services';
 return (params.get('lang')==='ru'?'/ru/':'/')+id+'.html'
 }
 if(q==='/legal.html')return params.get('type')==='terms'?'/terms.html':'/privacy.html';
 if(q==='/ru/search-general-cleaning.html')return '/ru/general-cleaning.html';
 if(q==='/offer')return '/offer.html';
 return k
}
function page(){

 const listen=(node,event,fn)=>node?.addEventListener(event,fn);
 const route=document.body.dataset.path||'/',frag=location.hash.slice(1),k=route+location.search;
 const params=new URLSearchParams(location.search);
 const tracking=new URLSearchParams();
 for(const [key,val] of params){
   if(/^(utm_(source|medium|campaign|term|content|id)|gclid|wbraid|gbraid|fbclid|yclid|offer|area|type|service|lang)$/.test(key))tracking.set(key,val);
 }
 if (['/service.html','/legal.html','/ru/search-general-cleaning.html'].includes(route)) {
   const dest=pathFor(k);
   if(/^\/(ru\/)?(services|general-cleaning|furniture-cleaning|carpet-cleaning|curtain-cleaning|window-cleaning|paving-cleaning|blanket-cleaning|after-renovation-cleaning|facade-cleaning|office-cleaning|marble-cleaning|emergency-cleaning|mold-removal|odor-removal|disinfection|privacy|terms)\.html$/.test(dest)){
     if(route==='/legal.html')tracking.delete('type');
     const publicDest=(dest.startsWith('/ru/')?'':'/uz')+dest.slice(0,-5);
     location.replace(publicDest+(tracking.size?'?'+tracking:'')+location.hash);
     return;
   }
 }
 const incoming=route.endsWith('/business-request') ? context(params) : {};
 const menu=$('#menu'),drawer=$('#drawer'),dlg=$('#enquiry'),form=$('#callback'),optional=$('#optional'),person=$('#your-name'),phone=$('#your-phone'),area=$('#area'),submit=$('button[type=submit]',form),result=$('.result',dlg);
 const slug=document.body.dataset.slug,base=document.body.dataset.name;
 const lab=tr('Buyurtma berish','Заказать уборку'),send=submit.innerText,done=tr('Ariza qabul qilindi','Заявка принята');
 const hint=tr('Operator sizga qo‘ng‘iroq qiladi. U bilan ish hajmi, vaqt va narxni kelishib olasiz.','Оператор позвонит, чтобы согласовать объём работ, время и стоимость.');
 const nm=tr('Ismingizni kiriting (kamida 2 harf).','Укажите имя (минимум 2 буквы).'), ph=tr('Telefon raqamini 9 ta raqam bilan kiriting. +998 kodini qo‘shishingiz mumkin.','Введите 9 цифр. Можно указать код +998.'),ar=tr('Musbat son kiriting yoki bo‘sh qoldiring.','Укажите положительное число или оставьте поле пустым.');
 const error=tr('Ariza yuborilmadi. Qayta urinib ko‘ring yoki bizga qo‘ng‘iroq qiling.','Не удалось отправить заявку. Попробуйте ещё раз или позвоните нам.');

 let stamp=0;
 const note=$('.note',form).textContent;
 const label=(key,id)=>Object.hasOwn(names[key],id)?names[key][id][+lang()]:'';
 const contextText=Object.entries(incoming).map(([key,id])=>names[key][id][+lang()]).join(' · ');

 all('a[data-lang]').forEach(a=>{
   if(!tracking.size)return;
   const url=new URL(a.href);
   for(const [key,val] of tracking)url.searchParams.set(key,val);
   a.href=url.href;
 });
 if(contextText&&$('#businessLead')){
   const blk=$('[data-business-context]');blk.hidden=false;blk.textContent=contextText;
   $('#businessLead [name=object]').value=incoming.type||'';$('#businessLead [name=service]').value=incoming.service||''
 }

 const business=$('#businessLead');
 if(business && Number(params.get('area'))>0 && Number.isFinite(Number(params.get('area')))){
   const field=$('.optional-area',business);
   field.hidden=false;
   $('.optional-area-toggle',business).setAttribute('aria-expanded','true');
   $('input[name=area]',business).value=Number(params.get('area'));
 }
 function open(btn){
  reset();const d=btn.dataset,discount=d.request==='discount';
  const sel=discount?'':d.request||contextText||base;
  $('#selection').textContent=sel;
  $('#dialog-title').textContent=discount?tr('Chegirmani so‘rash','Уточнить условия скидки'):lab;
  $('#next-step').textContent=discount?tr('Operator ushbu xizmat uchun chegirma borligini aniqlashtiradi.','Оператор уточнит, доступна ли скидка для выбранной услуги.'):hint;
  optional.hidden=discount||['curtain-cleaning','blanket-cleaning','furniture-cleaning'].includes(d.item||slug);
  const intent=d.option?context(d.option):incoming;
  Object.assign(form.dataset,{type:intent.type||'',service:intent.service||d.item||slug,locale:document.documentElement.lang,selection:sel});

  form.dataset.discount=String(discount);
  form.dataset.business=String(!!d.option||['office-cleaning','business-request','business'].includes(slug));
  form.dataset.businessService=intent.service||'';
  reveal(dlg);person.focus({preventScroll:true});
 }
 function reset(){
  stamp++;form.reset();form.hidden=false;result.hidden=true;optional.open=false;submit.disabled=false;submit.firstElementChild.textContent=send;

  all('.error',form).forEach(a=>a.textContent='');
  all('[aria-invalid]',form).forEach(x=>x.removeAttribute('aria-invalid'));
  $('.note',form).textContent=note;
  $('.note',form).setAttribute('role','status');
  form.removeAttribute('aria-busy');
 }
 // One header keeps the language switch, links and focus order identical.
 const header=$('body > header'),bar=$('.bar',header),hero=$('main .intro');
 const call=$('header a[href^="tel:"]');
 const quickCall=document.createElement('a');
 quickCall.className='quick-call';
 quickCall.href=call.href;
 quickCall.setAttribute('aria-label',tr('Telefon qilish','Позвонить')+' '+call.textContent.trim());
 quickCall.append(call.querySelector('svg').cloneNode(true));
 header.after(quickCall);
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 // Touch screens can end :active before the next frame. Give a fast tap
 // a short release without delaying a click, a call or an outgoing link.
 listen(document,'pointerup',event=>{
   if(event.pointerType!=='touch'||motion.matches)return;
   const target=event.target.closest('button:not(:disabled),.primary,.primary-button,.dial,.quick-call,summary,.language a');
   if(target && !target.closest('dialog:not(.is-shown)')){
     target.animate?.([{scale:target.matches('summary')?'0.99':'0.964'},{scale:'1'}],
       {duration:185,easing:'cubic-bezier(.22,.78,.24,1)'});
   }
 });
 const touchLayout=matchMedia('(max-width: 960px), (pointer: coarse)');
 let pendingFrame=0,parked=false,floating=false;
 function updateNav(){
   pendingFrame=0;
   const edge=header.getBoundingClientRect().bottom;
   const away=edge < -18;
   // scrollY rounds to device pixels, while the hero height may be fractional.
   // A short return margin keeps the bar steady on small touch-scroll reversals.
   const past=away && (hero ? hero.getBoundingClientRect().bottom <= (floating ? 12 : 1) : edge < (floating ? -56 : -68));
   if(away!==parked){
     parked=away;
     header.classList.toggle('is-parked',away);
     if(away && past)void bar.offsetHeight;
   }
   if(past!==floating){
     floating=past;
     header.classList.toggle('is-floating',past);
     quickCall.classList.toggle('is-visible',past);
   }
   // Keep form fields and submit controls clear while the visitor is typing.
   if(past && touchLayout.matches){
     const x=quickCall.offsetLeft+quickCall.offsetWidth/2;
     const y=quickCall.offsetTop+quickCall.offsetHeight/2;
     const control=[y,y-22,y+22].some(top=>document.elementsFromPoint(x,top)
       .some(el=>!quickCall.contains(el)&&el.closest('#gc-analytics-prompt, .insights-edit, form, [data-checklist-field], .checklist-print-actions, .action-pair, .primary-button, .mini-order, summary, a[href^="tel:"]')));
     quickCall.classList.toggle('is-clear',!!control);
   }
 }
 function queueNav(){if(!pendingFrame)pendingFrame=requestAnimationFrame(updateNav)}
 window.addEventListener('scroll',queueNav,{passive:true});
 for(const event of ['resize','pageshow','load'])listen(window,event,queueNav);
 if('ResizeObserver' in window){
   const observer=new ResizeObserver(queueNav);
   observer.observe(document.body);
   if(hero)observer.observe(hero);
 }
 updateNav();

 // Let the exit transition finish while the native dialog still owns focus.
 const closing=new WeakMap();
 function reveal(panel){
   if(panel.open)return;
   panel.showModal();
   panel.scrollTop=0;
   void panel.offsetHeight;
   panel.classList.add('is-shown');
 }
 function dismiss(panel){
   if(!panel.open)return Promise.resolve();
   if(closing.has(panel))return closing.get(panel);
   panel.classList.remove('is-shown');
   const fade=panel.getAnimations?.().find(a=>a.transitionProperty==='opacity');
   const finish=()=>{
     if(!panel.classList.contains('is-shown')&&panel.open)panel.close();
     closing.delete(panel);
   };
   if(!fade){finish();return Promise.resolve()}
   const exit=fade.finished.then(finish,finish);
   closing.set(panel,exit);
   return exit;
 }
 listen(menu,'click',()=>{
   reveal(drawer);
   menu.setAttribute('aria-expanded','true');
 });
 listen(drawer,'close',()=>menu.setAttribute('aria-expanded','false'));
 listen(dlg,'close',reset);
 listen(matchMedia('(max-width:960px)'),'change',e=>{if(!e.matches)dismiss(drawer)});
 for(const d of [drawer,dlg]){
   listen(d,'cancel',e=>{e.preventDefault();dismiss(d)});
   listen(d,'click',e=>{if(e.target===d||e.target.closest('.dismiss'))dismiss(d)});
   listen(d,'close',()=>{d.classList.remove('is-shown');queueNav()});
 }
 function anchor(id,initial=false){
   const el=document.getElementById(id);
   if(!el)return;
   el.scrollIntoView({block:'start',behavior:initial?'instant':'auto'});
   if(id!=='top'){
     el.tabIndex=-1;
     el.focus({preventScroll:true});
   }
 }
 listen(document,'click',async e=>{
   const a=e.target.closest('a'),req=e.target.closest('[data-request]');
   const fromDrawer=e.target.closest('#drawer');
   if(req){
     e.preventDefault();
     if(fromDrawer){
       if(closing.has(drawer))return;
       await dismiss(drawer);
     }
     if(!dlg.open)open(req);
     return;
   }
   if(a?.getAttribute('href')?.startsWith('#')){
     e.preventDefault();
     if(fromDrawer)await dismiss(drawer);
     anchor(a.getAttribute('href').slice(1));
     return;
   }
   if(a&&fromDrawer)dismiss(drawer);
   if(a?.hasAttribute('data-lang')&&a.getAttribute('aria-current')==='page'){e.preventDefault();return}
   if(e.target.closest('[data-print-checklist]')){e.preventDefault();window.print()}
 });

 all('[data-filter]').forEach(btn=>listen(btn,'click',()=>{
  all('[data-filter]').forEach(b=>{b.setAttribute('aria-pressed',String(btn===b));b.classList.toggle('active',b===btn)});
  all('.catalog-card').forEach(el=>el.hidden=!(btn.dataset.filter==='all'||el.dataset.category===btn.dataset.filter))
 }));
 all('.optional-area-toggle').forEach(btn=>listen(btn,'click',()=>{
  const a=$('.optional-area',btn.form);a.hidden=!a.hidden;btn.setAttribute('aria-expanded',String(!a.hidden));if(a.hidden)$('input',a).value='';else $('input',a).focus();
 }));
 function valid(v){const n=v.replace(/\D/g,'');return /^\+?[\d() \u00a0-]+$/.test(v)&&((!v.startsWith('+')&&n.length===9)||(n.startsWith('998')&&n.length===12))}

 // Keep the existing seven Worker lead types. Explicit fields also keep worksheet
 // values out of the request, even if more controls are added later.
 function submissionPage(){
   const current=location.pathname+(tracking.size?'?'+tracking:'');
   if(!entry)return current;
   const fields=new URLSearchParams(tracking);
   if(entry.page!==canonicalPath)fields.set('entry_path',entry.page);
   if(!tracking.has('utm_source') && entry.channel!=='unknown')fields.set('entry_channel',entry.channel);
   const withEntry=location.pathname+(fields.size?'?'+fields:'');
   // The lead receiver accepts at most 240 characters in this field.
   return withEntry.length<=240?withEntry:current;
 }
 function payloadFor(f,personName,phoneValue,sq,choice){
   const value=phoneValue.replace(/\D/g,'');
   const body={
     name:personName.trim(),phone:'+998'+(value.length===12?value.slice(3):value),
     language:document.documentElement.lang,website:f.elements.website.value,
     page:submissionPage()
   };
   const area=sq?{area:Number(sq)+' m²'}:{};
   if(f.id==='metaLeadForm')return {...body,type:'meta',service:choice.value};
   if(f.id==='callbackForm')return {...body,type:'contact',message:f.elements.message.value.trim()};
   if(f.dataset.discount==='true')return {...body,type:'discount',source:tr('Bosh sahifa','Главная страница')};
   if(f===business||f.dataset.business==='true'){
     const object=label('type',f===business?incoming.type:f.dataset.type);
     const service=label('service',f===business?incoming.service:f.dataset.businessService);
     return {...body,type:'business',...area,...(object?{object}:{}),...(service?{service}:{})};
   }
   let service=f.dataset.serviceName||f.dataset.selection;
   if(!service && slug==='post-renovation-cleaning-checklist')service=tr('Ta’mirdan keyin tozalash','Уборка после ремонта');
   if(!service && slug==='cleaning-preparation-guide')service=tr('General tozalash','Генеральная уборка');
   if(service||sq)return {...body,type:'order',service:service||tr('Tozalash','Уборка'),...area};
   return {...body,type:slug?'consultation':'callback'};
 }
 const pending=new WeakSet();
 async function deliver(payload,service){
   const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},
     body:JSON.stringify(payload),signal:AbortSignal.timeout?.(20000)});
   if(!response.ok || (await response.json()).ok!==true)throw new Error('lead');
   if(analytics && !payload.website.trim()){
     measure('generate_lead',service,{lead_source:payload.type});
   }
 }
 all('form').forEach(f=>{
  const isMain=f===form;
  const name=isMain?person:$('[name=name]',f),num=isMain?phone:$('[name=phone]',f),size=isMain?area:$('input[name=area]',f),choice=$('select[name=service]',f),out=$(isMain?'.note':'.outcome',f),button=$('[type=submit]',f);
  if(!button)return;
  listen(f,'input',e=>{e.target.removeAttribute('aria-invalid');if(!isMain)out.hidden=true;else{const z=document.getElementById(e.target.getAttribute('aria-describedby'));if(z)z.textContent=''}});
  listen(f,'submit',async e=>{
   e.preventDefault();if((isMain&&closing.has(dlg))||button.disabled||pending.has(f)||!name||!num)return;
   const sq=size&&size.getClientRects().length?size.value.trim().replace(',','.'):'';
   const invalid=[[name,(name.value.match(/\p{L}/gu)||[]).length>=2&&name.value.trim().length<=80?'':nm],[num,valid(num.value.trim())?'':ph],[size,sq&&(!/^\d+(\.\d+)?$/.test(sq)||!Number.isFinite(+sq)||+sq<=0)?ar:''],[choice,choice&&!choice.value?tr('Xizmatni tanlang.','Выберите услугу.'):'']];
   let first;
   for(const [input,why] of invalid){if(!input)continue;input.setAttribute('aria-invalid',String(!!why));if(isMain)document.getElementById(input.getAttribute('aria-describedby')).textContent=why;if(why&&!first)first=[input,why]}
   if(first){if(!isMain){out.hidden=false;out.textContent=first[1]}first[0].focus();return}

   const at=stamp, data=payloadFor(f,name.value,num.value,sq,choice);
   pending.add(f);
   button.disabled=true;
   f.setAttribute('aria-busy','true');
   if(isMain)button.firstElementChild.textContent=tr('Yuborilmoqda…','Отправляем…');
   let ok=false;
   const service=f.dataset.businessService||f.dataset.service||incoming.service||
     (slug==='cleaning-preparation-guide'?'general-cleaning':slug==='post-renovation-cleaning-checklist'?'after-renovation-cleaning':slug);
   try{await deliver(data,service);ok=true}
   catch{ /* Keep the form editable on network or validation failures. */ }
   finally{
     pending.delete(f);
     f.removeAttribute('aria-busy');
     button.disabled=false;
     if(isMain)button.firstElementChild.textContent=send;
   }
   if(!f.isConnected||(isMain&&(at!==stamp||!dlg.open)))return;
   if(!ok){out.hidden=false;out.textContent=error;out.setAttribute('role','alert');return}
   f.reset();
   if(isMain){
     f.hidden=true;
     $('#dialog-title').textContent=done;
     result.hidden=false;
     $('.result button').focus();
   }else{
     out.hidden=false;
     out.setAttribute('role','status');
     out.textContent=tr('Ariza qabul qilindi. Operator siz bilan bog‘lanadi.','Заявка принята. Оператор свяжется с вами.');
     out.tabIndex=-1;
     out.focus({preventScroll:true});
     if(size){
       size.closest('.optional-area').hidden=true;
       $('.optional-area-toggle',f).setAttribute('aria-expanded','false');
     }
   }
  });
 });
 if(!slug && params.get('offer')==='first-order'){
    const offer=$('[data-request="discount"]');
    if(offer&&!dlg.open)open(offer);
 }
 function mirror(){all('[data-checklist-field]').forEach(el=>{let copy=el.nextElementSibling;if(!copy?.classList.contains('paper')){copy=document.createElement('span');copy.className='paper';el.after(copy)}copy.textContent=el.value||' '})}
 listen(window,'beforeprint',mirror);

 if(frag)requestAnimationFrame(()=>anchor(frag,true));
 document.body.dataset.ready='1';
}
page();
})();

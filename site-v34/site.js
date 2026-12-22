(()=>{
'use strict';
const $=(s,n=document)=>n.querySelector(s),all=(s,n=document)=>Array.from(n.querySelectorAll(s));
const lang=()=>document.documentElement.lang==='ru';

const live = ['go-clean.uz','www.go-clean.uz','goclean-uz.onrender.com'].includes(location.hostname);
const analytics = live && document.body.dataset.slug !== 'laundry';
if (analytics) {
  const analyticsMeasurementId='G-E2XMQ78J2J';
  window.dataLayer=window.dataLayer||[];
  window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
  window.gtag('js',new Date());
  window.gtag('config',analyticsMeasurementId);
  document.addEventListener('click',event=>{
    if(event.target?.closest?.('a[href^="tel:" i]'))window.gtag('event','phone_click');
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
     location.replace(dest+(tracking.size?'?'+tracking:'')+location.hash);
     return;
   }
 }
 const incoming=route.endsWith('/business-request.html') ? context(params) : {};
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
  dlg.showModal();dlg.scrollTop=0;person.focus({preventScroll:true});
 }
 function reset(){
  stamp++;form.reset();form.hidden=false;result.hidden=true;optional.open=false;submit.disabled=false;submit.firstElementChild.textContent=send;

  all('.error',form).forEach(a=>a.textContent='');
  all('[aria-invalid]',form).forEach(x=>x.removeAttribute('aria-invalid'));
  $('.note',form).textContent=note;
  $('.note',form).setAttribute('role','status');
  form.removeAttribute('aria-busy');
 }
 listen(menu,'click',()=>{drawer.showModal();menu.setAttribute('aria-expanded','true')});
 listen(drawer,'close',()=>menu.setAttribute('aria-expanded','false'));listen(dlg,'close',reset);
 listen(matchMedia('(max-width:960px)'),'change',e=>{if(!e.matches)drawer.close()});
 all('dialog').forEach(d=>listen(d,'click',e=>{if(e.target===d||e.target.closest('.dismiss'))d.close()}));
 function anchor(id){
  const el=document.getElementById(id); if(el){el.scrollIntoView({block:'start',behavior:'instant'});if(id!=='top'){el.tabIndex=-1;el.focus({preventScroll:true})}}
 }
 listen(document,'click',e=>{
  const a=e.target.closest('a'),req=e.target.closest('[data-request]');
  if(a&&a.closest('#drawer'))drawer.close();
  if(req){e.preventDefault();drawer.close();open(req);return}
  if(a?.getAttribute('href')?.startsWith('#')&&!a.getAttribute('href').startsWith('#/')){
   e.preventDefault();anchor(a.getAttribute('href').slice(1));return
  }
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
 function payloadFor(f,personName,phoneValue,sq,choice){
   const value=phoneValue.replace(/\D/g,'');
   const body={
     name:personName.trim(),phone:'+998'+(value.length===12?value.slice(3):value),
     language:document.documentElement.lang,website:f.elements.website.value,
     page:location.pathname+(tracking.size?'?'+tracking:'')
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
 async function deliver(payload){
   const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},
     body:JSON.stringify(payload),signal:AbortSignal.timeout?.(20000)});
   if(!response.ok || (await response.json()).ok!==true)throw new Error('lead');
   if(analytics && !payload.website.trim()){
     try{ window.gtag?.('event','generate_lead',{lead_source:payload.type}) }catch{ /* A blocked tag must not prompt a duplicate submission. */ }
   }
 }
 all('form').forEach(f=>{
  const isMain=f===form;
  const name=isMain?person:$('[name=name]',f),num=isMain?phone:$('[name=phone]',f),size=isMain?area:$('input[name=area]',f),choice=$('select[name=service]',f),out=$(isMain?'.note':'.outcome',f),button=$('[type=submit]',f);
  if(!button)return;
  listen(f,'input',e=>{e.target.removeAttribute('aria-invalid');if(!isMain)out.hidden=true;else{const z=document.getElementById(e.target.getAttribute('aria-describedby'));if(z)z.textContent=''}});
  listen(f,'submit',async e=>{
   e.preventDefault();if(button.disabled||pending.has(f)||!name||!num)return;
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
   try{await deliver(data);ok=true}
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

 if(frag)requestAnimationFrame(()=>anchor(frag));
 document.body.dataset.ready='1';
}
page();
})();

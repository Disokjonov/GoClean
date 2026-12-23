// Use the existing print handler and keep ordinary browser printing intact.
document.addEventListener('click', event => {
  if (!event.target.closest('#office-checklist [data-print-checklist]')) return;
  document.body.setAttribute('data-office-print','');
  window.addEventListener('afterprint', () => document.body.removeAttribute('data-office-print'), {once:true});
}, true);

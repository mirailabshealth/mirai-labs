// Shared educational controls. No commerce or analytics initialization.
(()=>{
  document.querySelectorAll('.edu-links a').forEach(a=>{if(new URL(a.href).origin===location.origin && new URL(a.href).pathname===location.pathname && !new URL(a.href).hash)a.setAttribute('aria-current','page');});
  const clear = document.getElementById('clear-research');
  if (clear) {
    clear.hidden = false;
    clear.addEventListener('click', () => {
      const status = document.getElementById('clear-status');
      try {
        localStorage.removeItem('mirai_education_age_v1');
        localStorage.removeItem('mirai_research_list');
        status.textContent = 'Saved research and age acknowledgment cleared on this browser. Reload any other open Mirai tabs.';
      } catch {
        status.textContent = 'Storage is unavailable. Clear site data using your browser settings.';
      }
    });
  }
  // Care-navigation and general information pages are not research resources.
  if(document.body.dataset.siteSection==='care')return;
  let acknowledged=false;try{acknowledged=localStorage.getItem('mirai_education_age_v1')==='21';}catch{}
  if(acknowledged)return;
  const dialog=document.createElement('dialog');dialog.setAttribute('aria-labelledby','age-title');dialog.setAttribute('aria-describedby','age-explanation');
  dialog.style.cssText='max-width:520px;width:calc(100% - 32px);padding:30px;border:1px solid #ddd;border-radius:20px;color:#172033;background:#fff;font:16px/1.7 system-ui';
  dialog.innerHTML='<h2 id="age-title" style="font-size:25px;font-weight:750;margin:0 0 14px">Welcome to Mirai Health 未来</h2><p id="age-explanation">This educational resource is intended for adults aged 21 and over. Research information is not medical advice. Research compounds are not for human or animal consumption. Consult qualified healthcare providers for medical concerns.</p><p>Research dose context is literature only — not a recommendation.</p><div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:22px"><button id="age-yes" style="background:#b91c1c;color:white;border:0;border-radius:9px;padding:12px 18px;font:inherit;cursor:pointer">I am 21 or older — continue</button><button id="age-no" style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:9px;padding:12px 18px;font:inherit;cursor:pointer">I am under 21</button></div><p id="age-status" role="status"></p>';
  const style=document.createElement('style');style.textContent='dialog::backdrop{background:rgba(15,23,42,.78)}';document.head.append(style);document.body.append(dialog);
  dialog.addEventListener('cancel',e=>e.preventDefault());
  dialog.querySelector('#age-yes').onclick=()=>{try{localStorage.setItem('mirai_education_age_v1','21');}catch{}dialog.close();dialog.remove();};
  dialog.querySelector('#age-no').onclick=()=>{dialog.querySelector('#age-status').textContent='This resource is restricted to adults aged 21 and over. Please close this page.';dialog.querySelector('#age-yes').disabled=true;};
  if(typeof dialog.showModal==='function')dialog.showModal();else{dialog.setAttribute('open','');dialog.style.cssText+=';position:fixed;inset:0;z-index:99999;margin:auto;box-shadow:0 0 0 100vmax rgba(15,23,42,.9)';}
})();

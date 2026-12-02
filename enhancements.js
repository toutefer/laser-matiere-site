document.querySelectorAll('.reveal-details').forEach(details=>{
  const stage=details.querySelector('.reveal-stage'), slider=details.querySelector('input[type="range"]');
  const update=()=>{stage.style.setProperty('--reveal',`${slider.value}%`);slider.setAttribute('aria-valuetext',`${100-Number(slider.value)} % après, ${slider.value} % avant`)};
  let pointer=null;
  const move=e=>{const rect=stage.getBoundingClientRect();slider.value=Math.max(0,Math.min(100,Math.round((e.clientX-rect.left)/rect.width*100)));update()};
  stage.addEventListener('pointerdown',e=>{if(e.button!==0)return;pointer=e.pointerId;stage.setPointerCapture(pointer);move(e)});
  stage.addEventListener('pointermove',e=>{if(e.pointerId===pointer)move(e)});
  stage.addEventListener('lostpointercapture',()=>{pointer=null});
  slider.addEventListener('input',update);update();
});
try{
  const raw=sessionStorage.getItem('lm-sim-draft');
  if(raw){const draft=JSON.parse(raw),form=document.getElementById('quoteform');if(form){form.elements.service.value=draft.technique||'Impression UV';form.elements.material.value=draft.material||'';form.elements.description.value=draft.description||'';document.getElementById('formstatus').textContent='Votre projet du simulateur est prérempli. Joignez votre aperçu PNG à l’e-mail.';sessionStorage.removeItem('lm-sim-draft')}}
}catch{}

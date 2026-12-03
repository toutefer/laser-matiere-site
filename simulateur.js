(()=>{
  'use strict';
  const $=id=>document.getElementById(id),canvas=$('preview'),baseCtx=canvas.getContext('2d');let ctx=baseCtx;
  const fields=['size','rotation','opacity','width','height','pos-x','pos-y','curve','wrap-turn','bow','shade','glass'];
  let object=null,design=null,mode='text',before=false,demo=true,gesture=null,objectVersion=0,designVersion=0;
  const pointers=new Map();
  let outline=null,holes=[],trace=null,traceDrag=null;const ink=document.createElement('canvas');
  const traceTouches=new Map();let pinch=null,traceZoom=1,traceX=0,traceY=0;
  const stage=canvas.parentElement,loupe=document.createElement('canvas'),zoomBar=document.createElement('div');
  const advanced=document.createElement('section');advanced.className='sim-mask sim-advanced';advanced.innerHTML=`<div class="sim-adjust-heading"><h3>Studio avancé</h3><span>Optionnel</span></div><div class="sim-mask-tools"><button type="button" id="save-project">Enregistrer le projet</button></div><p>Réglez votre personnalisation selon votre support.</p><label class="sim-advanced-check"><input type="checkbox" id="remove-bg"> Retirer le fond blanc du logo</label><label class="sim-advanced-check"><input type="checkbox" id="white-uv" checked> Sous-couche blanche UV (couleurs plus opaques)</label><details><summary>Perspective du motif</summary><p>Adaptez le motif à un support photographié de biais. Surface plate uniquement.</p><div class="sim-range"><label for="persp-x">Perspective horizontale</label><output id="persp-x-value">0 %</output><input type="range" id="persp-x" min="-75" max="75" value="0"></div><div class="sim-range"><label for="persp-y">Perspective verticale</label><output id="persp-y-value">0 %</output><input type="range" id="persp-y" min="-75" max="75" value="0"></div></details><div class="sim-range"><label for="compare">Comparateur avant / après</label><output id="compare-value">Après</output><input type="range" id="compare" min="0" max="100" value="0"></div><p>Déplacez le curseur pour comparer. Le devis conserve toujours le résultat complet.</p><div class="sim-adjust-grid"><label>Largeur souhaitée (mm)<input type="number" id="real-width" min="1" max="10000" step="0.1" placeholder="Ex. 70"></label><label>Hauteur souhaitée (mm)<input type="number" id="real-height" min="1" max="10000" step="0.1" placeholder="Ex. 140"></label></div><p>Dimensions indicatives transmises au devis, sans modifier l'échelle de la photo.</p><label class="sim-upload"><strong>Reprendre un projet enregistré</strong><input type="file" id="load-project" accept=".json,application/json"></label><p id="advanced-status" role="status">Les projets sont enregistrés sur votre appareil.</p>`;stage.parentElement.querySelector('.sim-mask').after(advanced);
  const advancedStatus=msg=>{$('advanced-status').textContent=msg};
  const maskSection=$('mask-outline').closest('.sim-mask'),automaticButton=document.createElement('button');automaticButton.type='button';automaticButton.id='auto-select';automaticButton.textContent='Détection automatique';$('mask-outline').after(automaticButton);
  const autoHelp=document.createElement('p');autoHelp.id='auto-note';autoHelp.textContent='Détection automatique : cliquez une fois pour rechercher le contour. Choisissez le bon type de support et privilégiez une photo de face, avec l’objet au centre. Corrigez les points rouges avant de valider.';maskSection.querySelector('.sim-mask-tools').after(autoHelp);$('mask-outline').textContent='Tracé manuel';
  const projectInputs=[...fields,'object-type','print-text','text-color','font-family','project-desc','surface','finish','persp-x','persp-y','real-width','real-height','remove-bg','white-uv'];
  const layerInputs=['size','rotation','opacity','width','height','pos-x','pos-y','print-text','text-color','font-family','persp-x','persp-y','remove-bg'];
  let layers=[],selectedLayer=0,history=[],historyIndex=-1,historyTimer=null,restoring=false;
  const extras=document.createElement('details');extras.className='sim-mask sim-extras';extras.innerHTML='<summary>Motifs supplémentaires et catalogue</summary><p>Ajoutez un prénom, un logo ou une image sans modifier les autres éléments. Sélectionnez un motif pour le déplacer et le régler.</p><div class="sim-mask-tools"><button type="button" id="add-text-layer">Ajouter un texte</button><button type="button" id="remove-layer">Supprimer le motif sélectionné</button></div><input id="layer-file" type="file" accept="image/*" hidden><details><summary>Catalogue de motifs</summary><div class="sim-catalog"><button type="button" data-symbol="heart">♥ Cœur</button><button type="button" data-symbol="star">★ Étoile</button><button type="button" data-symbol="spark">✦ Éclat</button><button type="button" data-symbol="flower">✿ Fleur</button><button type="button" data-symbol="paw">● Patte</button></div></details><p id="quality-note" role="status">Importez une image pour vérifier sa définition.</p>';
  maskSection.before(extras);
  const guide=document.createElement('details');guide.className='sim-mask sim-extras';guide.innerHTML='<summary>Comment utiliser le simulateur ?</summary><ol><li>Importez une photo de votre objet, puis un motif ou un texte.</li><li>Déplacez, redimensionnez et tournez le motif sur l’aperçu. Si besoin, définissez la zone à imprimer.</li><li>Vérifiez le résultat et demandez un devis : votre simulation sera jointe automatiquement.</li></ol>';maskSection.before(guide);
  const estimate=document.createElement('details');estimate.className='sim-mask sim-extras';estimate.innerHTML='<summary>Dimensions et budget indicatif</summary><p>Renseignez les dimensions souhaitées dans le Studio avancé pour estimer la surface à personnaliser.</p><label class="sim-label" for="estimate-qty">Quantité</label><input id="estimate-qty" type="number" min="1" max="10000" step="1" value="1"><p id="estimate-result" role="status">Tarif personnalisé sur devis.</p><p>Le prix dépend du support, de la préparation et de la quantité. Aucun prix définitif n’est calculé sans validation de l’atelier.</p>';advanced.after(estimate);
  const undoBar=document.createElement('div');undoBar.className='sim-history';undoBar.innerHTML='<button type="button" id="undo-edit" disabled>↶ Annuler</button><button type="button" id="redo-edit" disabled>↷ Rétablir</button>';stage.parentElement.querySelector('.sim-tools').after(undoBar);
  const advancedGroup=document.createElement('details');advancedGroup.className='sim-extras sim-advanced-group';advancedGroup.innerHTML='<summary>Studio avancé · finition, perspective et sauvegarde</summary>';advanced.before(advancedGroup);advancedGroup.append(advanced);
  const quality=$('quality-note');$('design-name').after(quality);
  const readSettings=ids=>Object.fromEntries(ids.map(id=>[id,$(id).type==='checkbox'?$(id).checked:$(id).value]));
  function writeSettings(settings){for(const [id,v] of Object.entries(settings||{})){const el=$(id);if(!el)continue;if(el.type==='checkbox')el.checked=!!v;else el.value=v}}
  function snapshotLayer(){return {design,mode,settings:readSettings(layerInputs)}}
  function syncLayer(){layers[selectedLayer]=snapshotLayer()}
  function loadLayer(l){design=l.design;mode=l.mode;writeSettings(l.settings)}
  const layerPicker=document.createElement('div');
  layerPicker.className='sim-photo-picker';
  layerPicker.setAttribute('role','group');
  layerPicker.setAttribute('aria-label','Motif à modifier');
  function updateLayerUI(){
    if(!layers.length)return;
    let photos=0, texts=0;
    layers.forEach((layer,index)=>{
      let button=layerPicker.children[index];
      if(!button){
        button=document.createElement('button');
        button.type='button';
        button.addEventListener('click',()=>selectLayer(index));
        layerPicker.append(button);
      }
      const image=layer.mode==='image';
      const label=image?'la photo '+(++photos):'le texte '+(++texts);
      button.textContent='Modifier '+label;
      button.setAttribute('aria-pressed',String(index===selectedLayer));
      button.disabled=!!trace;
      if(index===selectedLayer)$('remove-layer').textContent='Supprimer '+label;
    });
    while(layerPicker.children.length>layers.length)layerPicker.lastElementChild.remove();
    const empty=layers.length===1 && mode==='text' && !$('print-text').value.trim();
    layerPicker.hidden=demo||empty;
    $('remove-layer').hidden=demo||empty;
    $('remove-layer').disabled=!!trace;
    $('add-text-layer').disabled=!!trace||layers.length>=8;
    $('add-image-layer').disabled=demo||!!trace||layers.length>=8||!layers.some(l=>l.mode==='image'&&l.design||l.mode==='text'&&l.settings['print-text']?.trim());layerText.hidden=mode!=='text';if(document.activeElement!==$('layer-text'))$('layer-text').value=$('print-text').value;updateQuality()}
  function updateQuality(){if(!design||mode!=='image'){$('quality-note').textContent='Sélectionnez un motif image pour vérifier sa qualité.';return}const w=imageWidth(design),h=imageHeight(design),mmW=number('real-width'),mmH=number('real-height'),dpi=Math.min(mmW?w*25.4/mmW:Infinity,mmH?h*25.4/mmH:Infinity);$('quality-note').textContent=`Image : ${w} × ${h} px. `+(Number.isFinite(dpi)?`Environ ${Math.round(dpi)} ppp aux dimensions demandées. ${dpi<150?'Attention : risque de pixellisation.':'Définition indicative correcte.'}`:`À 300 ppp : environ ${Math.round(w*25.4/300)} × ${Math.round(h*25.4/300)} mm.`)}
  function estimatePrice(){const a=number('real-width'),b=number('real-height'),qty=Math.max(1,Math.min(10000,Math.floor(number('estimate-qty')||1))),count=layers.filter(l=>l.mode==='image'&&l.design||l.mode==='text'&&l.settings['print-text']?.trim()).length,type=$('object-type').value,base=type==='Housse de protection'?25:type==='Tablette'?20:['Coque de téléphone','Verre','Stylo'].includes(type)?15:['Thermos','Bouteille','Autre objet'].includes(type)&&a>0&&b>0&&a*b/100<=150?15:null,limit=base===15?150:450,tooLarge=a>0&&b>0&&a*b/100>limit,finish=$('finish').value;const amount=base!==null&&count>0&&!tooLarge&&finish!=='relief'&&finish!=='texture'?(base+Math.max(0,count-1)*5)*qty:null;return {a,b,qty,count,amount,base,tooLarge}}
  function updateEstimate(){const p=estimatePrice(),tech='Impression UV',price=p.amount===null?'Sur devis':`Tarif approximatif : ${p.amount.toLocaleString('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0})}`; $('estimate-result').textContent=`${tech} · ${p.qty} pièce(s) · ${p.count} motif(s). `+(p.a>0&&p.b>0?`Surface indicative ${(p.a*p.b/100).toFixed(1)} cm² par pièce. `:'')+price+(p.amount===null?'.':' (hors fourniture du support et livraison, à confirmer).');$('live-price').textContent=p.amount===null?'Sur devis':`≈ ${p.amount.toLocaleString('fr-FR')} €`;
    const photos=layers.filter(l=>l.mode==='image'&&l.design).length;
    $('photo-total').textContent=demo?'':photos+' photo'+(photos>1?'s':'')+' à imprimer · '+$('live-price').textContent+' · +5 € par motif supplémentaire et par pièce.';
    updateQuality()}
  function historyState(){syncLayer();return {layers:layers.slice(),selectedLayer,settings:readSettings(projectInputs),view:[traceZoom,traceX,traceY],qty:$('estimate-qty').value}}
  function historyButtons(){$('undo-edit').disabled=historyIndex<=0||!!trace;$('redo-edit').disabled=historyIndex>=history.length-1||!!trace}
  function commitHistory(){clearTimeout(historyTimer);historyTimer=null;if(restoring||!object||trace)return;const v=historyState(),last=history[historyIndex];if(last&&last.layers.length===v.layers.length&&last.selectedLayer===v.selectedLayer&&last.qty===v.qty&&last.view.every((n,i)=>n===v.view[i])&&JSON.stringify(last.settings)===JSON.stringify(v.settings)&&last.layers.every((l,i)=>l.design===v.layers[i].design&&l.mode===v.layers[i].mode&&JSON.stringify(l.settings)===JSON.stringify(v.layers[i].settings)))return;history=history.slice(0,historyIndex+1);history.push(v);if(history.length>25)history.shift();historyIndex=history.length-1;historyButtons()}
  function scheduleHistory(){if(restoring||trace)return;clearTimeout(historyTimer);historyTimer=setTimeout(commitHistory,250)}
  function restoreHistory(index){if(trace||index<0||index>=history.length)return;clearTimeout(historyTimer);restoring=true;const v=history[index];historyIndex=index;[traceZoom,traceX,traceY]=v.view;layers=v.layers.slice();selectedLayer=v.selectedLayer;writeSettings(v.settings);$('estimate-qty').value=v.qty;loadLayer(layers[selectedLayer]);updateLayerUI();updateEstimate();updateValues();surfaceChanged();restoring=false;historyButtons()}
  function addLayer(kind,img=null){if(!object||trace||layers.length>=8)return;commitHistory();syncLayer();mode=kind;design=img;for(const [id,v] of Object.entries({'size':'30','rotation':'0','opacity':'100','width':'100','height':'100','pos-x':'50','pos-y':'50','persp-x':'0','persp-y':'0','print-text':kind==='text'?'Votre texte':'','remove-bg':false}))writeSettings({[id]:v});layers.push(snapshotLayer());selectedLayer=layers.length-1;updateValues();updateLayerUI();showAfter();commitHistory();status('Nouveau motif ajouté. Les réglages s’appliquent au motif sélectionné.')}
  const layerText=document.createElement('label');layerText.className='sim-layer-text';layerText.innerHTML='Texte du motif sélectionné<input id="layer-text" type="text" maxlength="120" placeholder="Votre prénom ou texte">';extras.querySelector('.sim-mask-tools').after(layerText);
  function catalogSymbol(key){const c=document.createElement('canvas');c.width=c.height=600;const g=c.getContext('2d');g.fillStyle=$('text-color').value;g.translate(300,300);if(key==='paw'){g.beginPath();g.ellipse(0,65,112,92,0,0,Math.PI*2);for(const [x,y] of [[-138,-50],[-56,-120],[56,-120],[138,-50]]){g.moveTo(x+42,y);g.ellipse(x,y,42,59,0,0,Math.PI*2)}g.fill()}else{g.font='480px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText({heart:'♥',star:'★',spark:'✦',flower:'✿'}[key]||'★',0,10)}return c}
  $('add-text-layer').addEventListener('click',()=>{addLayer('text');$('layer-text').focus()});
  $('add-image-layer').addEventListener('click',()=>{if(!trace&&layers.length<8)$('layer-file').click()});
  $('layer-file').addEventListener('change',async e=>{try{if(e.target.files[0])addLayer('image',await loadFile(e.target.files[0]))}catch(err){status(err.message)}finally{e.target.value=''}});
  function selectLayer(index){
    if(trace||index===selectedLayer)return;
    commitHistory();
    designVersion++;
    selectedLayer=index;
    loadLayer(layers[index]);
    updateValues();
    showAfter();
    clearTimeout(historyTimer);
    history[historyIndex]=historyState();
  }
  $('layer-text').addEventListener('input',()=>{if(trace)return;mode='text';$('print-text').value=$('layer-text').value;showAfter()});
  $('remove-layer').addEventListener('click',()=>{
    if(trace||demo)return;
    commitHistory();
    designVersion++;
    if(layers.length===1){
      design=null;
      mode='text';
      $('print-text').value='';
      $('design-name').textContent='Choisissez un visuel à imprimer.';
      $('design-thumb').hidden=true;
      $('design-file').value='';
      syncLayer();
    }else{
      layers.splice(selectedLayer,1);
      selectedLayer=Math.min(selectedLayer,layers.length-1);
      loadLayer(layers[selectedLayer]);
    }
    updateValues();
    showAfter();
    commitHistory();
  });
  extras.querySelector('.sim-catalog').addEventListener('click',e=>{const key=e.target.dataset.symbol;if(key)addLayer('image',catalogSymbol(key))});
  $('undo-edit').addEventListener('click',()=>{commitHistory();restoreHistory(historyIndex-1)});$('redo-edit').addEventListener('click',()=>restoreHistory(historyIndex+1));
  for(const id of ['real-width','real-height','estimate-qty'])$(id).addEventListener('input',()=>{updateEstimate();scheduleHistory()});
  const comparison=$('compare').parentElement;comparison.classList.add('sim-compare');stage.after(comparison);
  const compareHelp=advanced.querySelectorAll('p')[2];comparison.append(compareHelp);
  let cleanedDesign=null,cleanedSource=null;const perspectiveLayer=document.createElement('canvas');
  loupe.className='trace-loupe';loupe.width=loupe.height=300;loupe.hidden=true;loupe.setAttribute('aria-hidden','true');stage.append(loupe);
  zoomBar.className='trace-zoom';zoomBar.hidden=true;zoomBar.innerHTML='<button type="button" data-z="out" aria-label="Dézoomer la photo">−</button><button type="button" data-z="reset">Photo 100 %</button><button type="button" data-z="in" aria-label="Zoomer la photo">+</button>';stage.before(zoomBar);
  const livePreview=document.createElement('div');livePreview.className='sim-live-preview';zoomBar.before(livePreview);
  const liveHeader=document.createElement('div');liveHeader.className='sim-live-head';liveHeader.innerHTML='<span>APERÇU EN DIRECT</span><button type="button" id="preview-expand" aria-expanded="false">Agrandir l’aperçu</button>';
  const livePrice=document.createElement('span');livePrice.id='live-price';livePrice.textContent='Sur devis';livePrice.setAttribute('aria-label','Tarif approximatif');liveHeader.querySelector('span').after(livePrice);
  const motifTools=$('rotate-left').closest('.sim-tools');
  motifTools.setAttribute('aria-label','Position, rotation et taille du motif');
  const directions=[['←','la gauche',-1,0],['→','la droite',1,0],['↑','le haut',0,-1],['↓','le bas',0,1]];
  for(const [arrow,label,dx,dy] of directions){
    const button=document.createElement('button');
    button.type='button';
    button.textContent=arrow;
    button.title='Déplacer le motif vers '+label;
    button.setAttribute('aria-label',button.title);
    button.addEventListener('click',()=>adjust(()=>setPosition(number('pos-x')+dx,number('pos-y')+dy)));
    motifTools.insertBefore(button,$('rotate-left'));
  }
  livePreview.append(liveHeader,zoomBar,stage,motifTools,layerPicker,undoBar);
  undoBar.prepend($('remove-layer'));
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented||previewReleased||trace||event.altKey||!(event.ctrlKey||event.metaKey)||event.key.toLowerCase()!=='z')return;
    if(event.target.closest('textarea, [contenteditable="true"], input:not([type="range"])')||document.querySelector('dialog[open]'))return;
    const action=$(event.shiftKey?'redo-edit':'undo-edit');
    if(!event.shiftKey)commitHistory();
    if(!action.disabled){event.preventDefault();action.click();}
  });
  // Follow the editing sequence: define the area, adjust the design, then compare.
  const fineSettings=$('result').querySelector('.sim-adjustments'),finishSettings=$('result').querySelector('.sim-finish');
  livePreview.after(fineSettings,guide,maskSection,$('cylinder-settings'),extras,finishSettings,advancedGroup,estimate);
  fineSettings.querySelector('.sim-position').before(comparison);
  const workspace=$('result').closest('.sim-workspace');
  const validatePreview=document.createElement('button');
  validatePreview.type='button';
  validatePreview.className='btn cta sim-validate';
  validatePreview.textContent='Valider mon aperçu';
  livePreview.append(validatePreview);
  const compactLayout=window.matchMedia('(max-width:780px), (any-pointer:coarse)');
  const mobileTools=document.createElement('div');
  mobileTools.className='sim-mobile-tools';
  const desktopEditor=document.createElement('div');
  desktopEditor.className='sim-desktop-editor';
  function arrangePreview(){
    if(compactLayout.matches){
      if(desktopEditor.isConnected) desktopEditor.replaceWith(livePreview,fineSettings);
      livePreview.before(mobileTools);
      mobileTools.append(liveHeader,zoomBar,motifTools,layerPicker,undoBar);
      livePreview.after(validatePreview);
    }else{
      livePreview.append(liveHeader,zoomBar,stage,motifTools,layerPicker,undoBar,validatePreview);
      mobileTools.remove();
      if(!desktopEditor.isConnected) livePreview.before(desktopEditor);
      desktopEditor.append(livePreview,fineSettings);
    }
  }
  arrangePreview();
  compactLayout.addEventListener('change',arrangePreview);
  let previewReleased=false;
  function releasePreview(released){
    previewReleased=released;
    workspace.classList.toggle('is-validated',released);
    validatePreview.textContent=released?'Reprendre la modification':'Valider mon aperçu';
  }
  validatePreview.addEventListener('click',()=>{
    if(trace)return;
    commitHistory();
    releasePreview(!previewReleased);
  });
  const dimFields=$('real-width').closest('.sim-adjust-grid');estimate.querySelector('summary').after(dimFields);
  estimate.querySelector('p').textContent='Tarif approximatif : coque, verre et petit objet dès 15 € · tablette 20 € · housse de protection 25 € · +5 € par motif supplémentaire. Impression UV sur support fourni. PC, grandes pièces et finitions complexes : sur devis.';
  let previewExpanded=false,traceExpanded=false;
  let panPhoto=false,photoPinch=null;const zoomImage=document.createElement('canvas');
  const panButton=document.createElement('button');panButton.type='button';panButton.id='photo-pan';panButton.textContent='Déplacer photo';panButton.setAttribute('aria-pressed','false');zoomBar.append(panButton);
  function updateZoomUI(){zoomBar.children[1].textContent=`Photo ${Math.round(traceZoom*100)} %`;panButton.hidden=!!trace||traceZoom===1;panButton.setAttribute('aria-pressed',String(panPhoto));panButton.textContent=panPhoto?'Déplacer motif':'Déplacer photo';canvas.classList.toggle('is-photo-pan',panPhoto&&!trace)}
  panButton.addEventListener('click',()=>{panPhoto=!panPhoto;updateZoomUI();$('stage-legend').textContent=panPhoto?'Glissez pour déplacer la photo':'Glissez le motif · Pincez pour zoomer la photo'});
  function setPreviewSize(expanded){previewExpanded=expanded;livePreview.classList.toggle('is-expanded',expanded);$('preview-expand').setAttribute('aria-expanded',String(expanded));$('preview-expand').textContent=expanded?'Réduire l’aperçu':'Agrandir l’aperçu';if(object)render()}
  $('preview-expand').addEventListener('click',()=>{traceExpanded=false;setPreviewSize(!previewExpanded)});
  function viewAt(z,x,y){const old=traceZoom;traceZoom=clamp(z,1,6);traceX=clamp(x-(x-traceX)*traceZoom/old,1-traceZoom,0);traceY=clamp(y-(y-traceY)*traceZoom/old,1-traceZoom,0);zoomBar.children[1].textContent=`Photo ${Math.round(traceZoom*100)} %`}
  function resetTraceView(){traceZoom=1;traceX=traceY=0;traceTouches.clear();pinch=null;traceDrag=null;loupe.hidden=true;panPhoto=false;photoPinch=null;updateZoomUI()}
  zoomBar.addEventListener('click',e=>{const action=e.target.dataset.z;if(!object||!action)return;if(action==='reset')resetTraceView();else viewAt(traceZoom*(action==='in'?1.5:1/1.5),.5,.5);render()});
  function showPhotoZoom(){if(traceZoom===1)return;const w=canvas.width,h=canvas.height;if(zoomImage.width!==w||zoomImage.height!==h){zoomImage.width=w;zoomImage.height=h}const z=zoomImage.getContext('2d');z.clearRect(0,0,w,h);z.drawImage(canvas,0,0);baseCtx.clearRect(0,0,w,h);baseCtx.drawImage(zoomImage,traceX*w,traceY*h,w*traceZoom,h*traceZoom)}
  function magnify(p,e){const r=canvas.getBoundingClientRect(),c=loupe.getContext('2d'),n=300,srcW=imageWidth(object),srcH=imageHeight(object),factor=3,sw=n/2/factor/r.width*srcW/traceZoom,sh=n/2/factor/r.height*srcH/traceZoom;c.fillStyle='#182331';c.fillRect(0,0,n,n);c.drawImage(object,p.x*srcW-sw/2,p.y*srcH-sh/2,sw,sh,0,0,n,n);c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.moveTo(150,0);c.lineTo(150,132);c.moveTo(150,168);c.lineTo(150,300);c.moveTo(0,150);c.lineTo(132,150);c.moveTo(168,150);c.lineTo(300,150);c.stroke();c.strokeStyle='#ff1028';c.lineWidth=3;c.stroke();c.beginPath();c.arc(150,150,8,0,Math.PI*2);c.stroke();loupe.style.left=`${clamp(e.clientX-75,8,window.innerWidth-158)}px`;loupe.style.top=`${e.clientY>180?e.clientY-172:Math.min(window.innerHeight-158,e.clientY+32)}px`;loupe.hidden=false}
  const fonts={modern:'Arial, sans-serif',classic:'Georgia, serif',script:'cursive',mono:'Courier New, monospace',bold:'Impact, fantasy'};
  const fontFamily=()=>fonts[$('font-family').value]||fonts.modern;
  function pathOf(points){const p=new Path2D();points.forEach((v,i)=>{const x=v.x*canvas.width,y=v.y*canvas.height;i?p.lineTo(x,y):p.moveTo(x,y)});p.closePath();return p}
  function clipPrint(c){if(outline)c.clip(pathOf(outline));for(const hole of holes){const p=new Path2D();p.rect(0,0,canvas.width,canvas.height);p.addPath(pathOf(hole));c.clip(p,'evenodd')}}
  const addPoint=document.createElement('button');
  addPoint.type='button';
  addPoint.id='add-contour-point';
  addPoint.textContent='Ajouter un point';
  $('mask-done').before(addPoint);
  addPoint.addEventListener('click',()=>{
    trace.inserting=!trace.inserting;
    maskUI();
    if(trace.inserting) livePreview.scrollIntoView({block:'nearest'});
  });
  function maskUI(){
    addPoint.hidden=!(trace?.automatic || trace?.kind==='edit');
    addPoint.setAttribute('aria-pressed',String(!!trace?.inserting));
    addPoint.textContent=trace?.inserting?'Annuler l’ajout':'Ajouter un point';
validatePreview.disabled=!!trace;motifTools.hidden=!!trace;const active=!!trace,editing=trace?.kind==='edit';$('auto-select').disabled=active;for(const id of ['mask-done','mask-cancel'])$(id).hidden=!active;$('mask-undo').hidden=!active||editing;$('mask-done').disabled=!trace||(!editing&&trace.points.length<3);$('mask-undo').disabled=!trace||!trace.points.length||(trace.automatic&&!trace.additions.some(p=>trace.points.includes(p)));$('mask-outline').disabled=active;$('mask-hole').disabled=active||!outline;$('mask-edit').disabled=active||!outline;$('mask-clear').disabled=active||!outline;$('result').querySelector('.sim-stage').classList.toggle('is-tracing',active);$('mask-status').textContent=trace?.inserting?'Touchez le contour à l’endroit où ajouter le point.':editing?'Glissez un point rouge pour le déplacer. Pour supprimer un point, maintenez-le immobile 1,5 s puis relâchez, ou faites un clic droit. Confirmez la suppression.':active?`${trace.kind==='outline'?'Contour':'Zone à exclure'} : ${trace.points.length} point(s). Touchez pour ajouter, glissez pour déplacer. Pour supprimer un point, maintenez-le immobile 1,5 s puis relâchez, ou faites un clic droit. Une confirmation sera demandée.`:outline?`Contour actif · ${holes.length} zone(s) exclue(s).`:'Aucune zone définie : motif libre.'}
  function traceGuides(){
    if(!trace)return;
    const w=canvas.width,h=canvas.height,c=baseCtx,scale=w/(canvas.getBoundingClientRect().width||w)/traceZoom,radius=4.5*scale;
    c.save();c.lineJoin='round';c.lineCap='round';c.lineWidth=2.5*scale;c.setLineDash([7*scale,5*scale]);
    if(trace.kind!=='edit')for(const points of [outline,...holes].filter(Boolean)){c.strokeStyle='#18ffb0';c.stroke(pathOf(points))}
    const shapes=trace.kind==='edit'?trace.shapes:[trace.points];
    for(const points of shapes){c.setLineDash([7*scale,5*scale]);c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x*w,p.y*h):c.moveTo(p.x*w,p.y*h));if(points.length>2)c.closePath();c.strokeStyle='#fff';c.lineWidth=4.5*scale;c.stroke();c.strokeStyle='#ff1028';c.lineWidth=2.5*scale;c.stroke();c.setLineDash([]);for(const p of points){c.beginPath();c.arc(p.x*w,p.y*h,radius,0,Math.PI*2);c.fillStyle='#ff1028';c.fill();c.strokeStyle='#161616';c.lineWidth=2.5*scale;c.stroke();c.strokeStyle='#fff';c.lineWidth=1.2*scale;c.stroke()}}
    if(traceDrag?.fresh){const p=traceDrag.point;c.beginPath();c.arc(p.x*w,p.y*h,radius,0,Math.PI*2);c.fillStyle='#ff1028';c.fill();c.strokeStyle='#fff';c.lineWidth=1.2*scale;c.stroke()}
    c.restore();
  }
  function beginTrace(kind){if(!object)return;releasePreview(false);traceDrag=null;trace=kind==='edit'?{kind,points:[],shapes:[outline,...holes].map(points=>points.map(p=>({...p})))}:{kind,points:[]};maskUI();if(!previewExpanded){traceExpanded=true;setPreviewSize(true)}showAfter();livePreview.scrollIntoView({block:'nearest',behavior:'smooth'})}
  $('mask-outline').addEventListener('click',()=>beginTrace('outline'));$('mask-hole').addEventListener('click',()=>beginTrace('hole'));
  $('mask-edit').addEventListener('click',()=>beginTrace('edit'));
  $('mask-undo').addEventListener('click',()=>{traceDrag=null;
    if(trace?.automatic){
      const last=trace.additions.filter(p=>trace.points.includes(p)).pop();
      if(last) trace.points.splice(trace.points.indexOf(last),1);
    }else trace?.points.pop();
    maskUI();render()});$('mask-cancel').addEventListener('click',()=>{traceDrag=null;trace=null;maskUI();showAfter()});$('mask-clear').addEventListener('click',()=>{outline=null;holes=[];traceDrag=null;trace=null;maskUI();showAfter()});
  $('mask-done').addEventListener('click',()=>{if(!trace||trace.kind!=='edit'&&trace.points.length<3)return;if(trace.kind==='edit'){outline=trace.shapes[0];holes=trace.shapes.slice(1)}else if(trace.kind==='outline'){outline=trace.points;holes=[]}else holes.push(trace.points);traceDrag=null;trace=null;maskUI();showAfter()});
  const number=id=>Number($(id).value),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const status=message=>{$('sim-status').textContent=message};
  function loadImage(src){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Impossible de lire cette image.'));img.src=src})}
  const sourceFiles=new WeakMap();
  async function loadFile(file){
    const image=await decodeFile(file);
    sourceFiles.set(image,file);
    return image;
  }
  async function decodeFile(file){
    if(!file||(!file.type.startsWith('image/')&&!/\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(file.name||'')))throw Error('Choisissez un fichier image JPG, PNG ou WebP.');
    if(file.size>35*1024*1024)throw Error('Cette image dépasse 35 Mo. Choisissez un fichier plus léger.');
    if(typeof createImageBitmap==='function'){try{return await createImageBitmap(file)}catch{}}
    const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Impossible de lire le fichier.'));reader.readAsDataURL(file)});
    try{return await loadImage(data)}catch{throw Error('Format non reconnu. Essayez une photo JPG ou PNG.')}
  }
  const imageWidth=img=>img.naturalWidth||img.width,imageHeight=img=>img.naturalHeight||img.height;
  function activeDesign(){if(!design||!$('remove-bg').checked)return design;if(cleanedSource===design)return cleanedDesign;const b=document.createElement('canvas'),s=Math.min(1,1800/Math.max(imageWidth(design),imageHeight(design)));b.width=Math.max(1,Math.round(imageWidth(design)*s));b.height=Math.max(1,Math.round(imageHeight(design)*s));const c=b.getContext('2d',{willReadFrequently:true});c.drawImage(design,0,0,b.width,b.height);const im=c.getImageData(0,0,b.width,b.height),d=im.data,w=b.width,h=b.height,n=w*h,seen=new Uint8Array(n),q=new Int32Array(n);let head=0,tail=0;function add(i){if(seen[i])return;seen[i]=1;const k=i*4,min=Math.min(d[k],d[k+1],d[k+2]),max=Math.max(d[k],d[k+1],d[k+2]);if(d[k+3]<8||(min>230&&max-min<24)){q[tail++]=i;d[k+3]=0}}for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}while(head<tail){const i=q[head++];if(i%w)add(i-1);if(i%w<w-1)add(i+1);if(i>=w)add(i-w);if(i<n-w)add(i+w)}c.putImageData(im,0,0);cleanedSource=design;cleanedDesign=b;return b}
  function automaticSelection(){if(!object||trace)return;const sample=document.createElement('canvas'),s=Math.min(1,240/Math.max(imageWidth(object),imageHeight(object)));sample.width=Math.max(2,Math.round(imageWidth(object)*s));sample.height=Math.max(2,Math.round(imageHeight(object)*s));const g=sample.getContext('2d',{willReadFrequently:true});g.drawImage(object,0,0,sample.width,sample.height);const found=detectOutlinePixels(g.getImageData(0,0,sample.width,sample.height).data,sample.width,sample.height,$('object-type').value);if(!found){$('auto-note').textContent='Contour non détecté. Essayez une photo de face, sur fond uni, ou utilisez le tracé manuel.';return}beginTrace('outline');trace.points=found.points;trace.automatic=true;trace.additions=[];maskUI();render();$('auto-note').textContent='Contour proposé : vérifiez les points rouges, corrigez si nécessaire, puis validez.'}
  function projectImage(img){if(!img)return null;const c=document.createElement('canvas'),s=Math.min(1,1800/Math.max(imageWidth(img),imageHeight(img)));c.width=Math.max(1,Math.round(imageWidth(img)*s));c.height=Math.max(1,Math.round(imageHeight(img)*s));c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/png')}
  function validPolygon(points){return Array.isArray(points)&&points.length>=3&&points.length<=2000&&points.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1)}
  function saveProject(){if(!object||demo||trace){advancedStatus('Importez votre objet et validez le contour avant d’enregistrer le projet.');return}try{syncLayer();const settings=Object.fromEntries(projectInputs.map(id=>[id,$(id).type==='checkbox'?$(id).checked:$(id).value])),data={format:'laser-matieres-projet-v1',object:projectImage(object),design:projectImage(design),mode,settings,outline,holes,layers:layers.map(l=>({...l,design:projectImage(l.design)})),selectedLayer,qty:$('estimate-qty').value};const blob=new Blob([JSON.stringify(data)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='laser-matieres-projet.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);advancedStatus('Projet enregistré. Conservez ce fichier pour reprendre votre simulation.')}catch{advancedStatus('Impossible d’enregistrer le projet sur ce navigateur.')}}
  async function restoreProject(file){if(!file)return;try{if(file.size>35*1024*1024)throw Error();const p=JSON.parse(await file.text()),isImage=s=>typeof s==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s);if(p.format!=='laser-matieres-projet-v1'||!isImage(p.object)||(p.design!==null&&!isImage(p.design))||!p.settings||!['image','text'].includes(p.mode)||(p.mode==='image'&&!p.design)||(p.outline!==null&&!validPolygon(p.outline))||!Array.isArray(p.holes)||p.holes.length>100||!p.holes.every(validPolygon))throw Error();const [o,d]=await Promise.all([loadImage(p.object),p.design?loadImage(p.design):null]);const savedLayers=Array.isArray(p.layers)&&p.layers.length>0&&p.layers.length<=8?await Promise.all(p.layers.map(async l=>{if(!l||!['image','text'].includes(l.mode)||l.mode==='image'&&!isImage(l.design)||l.design!==null&&!isImage(l.design)||!l.settings)throw Error();return {mode:l.mode,design:l.design?await loadImage(l.design):null,settings:Object.fromEntries(layerInputs.filter(id=>typeof l.settings[id]==='string'||typeof l.settings[id]==='boolean').map(id=>[id,l.settings[id]]))}})):null;objectVersion++;designVersion++;setObject(o,false);design=d;mode=p.mode;for(const id of projectInputs){const el=$(id),v=p.settings[id];if(el.type==='checkbox'&&typeof v==='boolean')el.checked=v;else if(typeof v==='string'&&v.length<=10000){if(el.tagName==='SELECT'&&!Array.from(el.options).some(o=>o.value===v))continue;el.value=v}}outline=p.outline;holes=p.holes;if(savedLayers){layers=savedLayers;selectedLayer=clamp(Number(p.selectedLayer)||0,0,layers.length-1)|0;loadLayer(layers[selectedLayer])}else{layers=[snapshotLayer()];selectedLayer=0}$('estimate-qty').value=Math.max(1,Math.min(10000,Number(p.qty)||1));history=[];historyIndex=-1;maskUI();updateAdvanced();updateValues();surfaceChanged();commitHistory();importStatus('object','✓ Objet du projet',true,false,o);if(d)importStatus('design','✓ Motif du projet',true,false,d);else $('design-name').textContent='Texte personnalisé';advancedStatus('Projet restauré : photos, réglages et tracés récupérés.');status('Votre projet est prêt à reprendre.')}catch{advancedStatus('Fichier non reconnu ou endommagé. Choisissez un projet enregistré depuis ce simulateur.')}finally{$('load-project').value=''}}
  function updateAdvanced(){for(const id of ['persp-x','persp-y'])$(id+'-value').textContent=$(id).value+' %';const v=number('compare');$('compare-value').textContent=v===0?'Après':v===100?'Avant':`${v} % avant`;const flat=$('surface').value==='flat';$('persp-x').disabled=$('persp-y').disabled=!flat;$('auto-select').disabled=!!trace}
  let warpCache=null,textCache=null;
  function textTexture(text,color){const key=text+'|'+color+'|'+fontFamily();if(textCache?.key===key)return textCache.canvas;const t=document.createElement('canvas'),c=t.getContext('2d');c.font=`800 100px ${fontFamily()}`;t.width=Math.min(2200,Math.max(1,Math.ceil(c.measureText(text).width+8)));t.height=136;c.font=`800 100px ${fontFamily()}`;c.textBaseline='middle';c.fillStyle=color;c.fillText(text,4,68,t.width-8);textCache={key,canvas:t};return t}
  // Inverse cylindrical projection: each output strip samples the angular
  // position on a cylinder, preserving the original image's alpha channel.
  function curvedTexture(source,axis){
    const key=[axis,number('curve'),number('wrap-turn'),number('bow'),number('shade')].join('|');
    if(warpCache?.source===source&&warpCache.key===key)return warpCache;
    const k=Math.min(1,850/Math.max(imageWidth(source),imageHeight(source))),w=Math.max(2,Math.round(imageWidth(source)*k)),h=Math.max(2,Math.round(imageHeight(source)*k));
    const horizontal=axis==='horizontal',along=horizontal?h:w,cross=horizontal?w:h,margin=Math.ceil(cross*.23),out=document.createElement('canvas');out.width=w+(horizontal?margin*2:0);out.height=h+(horizontal?0:margin*2);
    const g=out.getContext('2d'),srcAlong=horizontal?imageHeight(source):imageWidth(source),srcCross=horizontal?imageWidth(source):imageHeight(source),span=.001+number('curve')/100*(Math.PI/2-.025),turn=number('wrap-turn')/100*span*.8,bow=number('bow')/100,shade=number('shade')/100;
    const steps=Math.min(400,along);
    for(let i=0;i<steps;i++){
      const a=Math.round(i*along/steps),b=Math.round((i+1)*along/steps);if(a===b)continue;
      const angleAt=x=>Math.asin(clamp((2*x/along-1)*Math.sin(span),-1,1));
      const theta=angleAt((a+b)/2),u0=(angleAt(a)-turn)/(2*span)+.5,u1=(angleAt(b)-turn)/(2*span)+.5;
      if(u1<=0||u0>=1)continue;
      const lo=clamp(u0,0,1),hi=clamp(u1,0,1),range=u1-u0;
      const da=a+(b-a)*(lo-u0)/range,db=a+(b-a)*(hi-u0)/range,sw=Math.max(.01,(hi-lo)*srcAlong),shift=margin+bow*(1-Math.cos(theta))*cross*.23;
      g.globalAlpha=clamp(1-shade*.65*(1-Math.cos(theta)),0,1);
      if(horizontal)g.drawImage(source,0,lo*srcAlong,srcCross,sw,shift,da,cross,Math.max(.01,db-da));
      else g.drawImage(source,lo*srcAlong,0,sw,srcCross,da,shift,Math.max(.01,db-da),cross);
    }
    warpCache={source,key,canvas:out,w,h,margin,horizontal};return warpCache;
  }
  function drawWrapped(source,dw,dh,axis){const warp=curvedTexture(source,axis),sx=dw/warp.w,sy=dh/warp.h;ctx.globalAlpha*=1-number('glass')/100;ctx.drawImage(warp.canvas,-dw/2-(warp.horizontal?warp.margin*sx:0),-dh/2-(warp.horizontal?0:warp.margin*sy),warp.canvas.width*sx,warp.canvas.height*sy)}
  function importStatus(kind,message,ready=false,error=false,img=null){const label=$(kind+'-name'),thumb=$(kind+'-thumb');label.textContent=message;label.classList.toggle('is-ready',ready);label.classList.toggle('is-error',error);if(img){const small=document.createElement('canvas'),s=Math.min(1,120/Math.max(imageWidth(img),imageHeight(img)));small.width=Math.max(1,Math.round(imageWidth(img)*s));small.height=Math.max(1,Math.round(imageHeight(img)*s));small.getContext('2d').drawImage(img,0,0,small.width,small.height);thumb.src=small.toDataURL();thumb.hidden=false}}
  function updateValues(){for(const id of fields)$(id+'-value').textContent=$(id).value+(id==='rotation'?'°':' %')}
  function setPosition(x,y){$('pos-x').value=clamp(x,0,100);$('pos-y').value=clamp(y,0,100)}
  function defaults(){ $('size').value=demo?20:45;$('rotation').value=0;$('opacity').value=100;$('width').value=100;$('height').value=100;$('curve').value=85;$('wrap-turn').value=0;$('bow').value=20;$('shade').value=35;$('glass').value=$('object-type').value==='Verre'?15:0;setPosition(demo?43:50,demo?55:50);updateValues() }
  function fitPreview(){const ratio=canvas.width/canvas.height,limit=window.innerHeight*(window.innerWidth<=780?.42:.56);canvas.style.setProperty('--preview-width',`${Math.round(limit*ratio)}px`);if(object)render()}
  function drawPerspective(source,c,px,py){const w=source.width,h=source.height,cx=w*number('pos-x')/100,cy=h*number('pos-y')/100,kx=px/100*.65,ky=py/100*.65;const map=(x,y)=>{const a=x-cx,b=y-cy,d=Math.max(.2,1+kx*a/w+ky*b/h);return [cx+a/d,cy+b/d]};const steps=12;function tri(a,b,d){const A=map(...a),B=map(...b),D=map(...d),ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-a[0],vy=d[1]-a[1],det=ux*vy-uy*vx,ax=B[0]-A[0],ay=B[1]-A[1],bx=D[0]-A[0],by=D[1]-A[1],m11=(ax*vy-bx*uy)/det,m12=(ay*vy-by*uy)/det,m21=(bx*ux-ax*vx)/det,m22=(by*ux-ay*vx)/det;c.save();c.beginPath();c.moveTo(...A);c.lineTo(...B);c.lineTo(...D);c.closePath();c.clip();c.transform(m11,m12,m21,m22,A[0]-m11*a[0]-m21*a[1],A[1]-m12*a[0]-m22*a[1]);c.drawImage(source,0,0);c.restore()}for(let j=0;j<steps;j++)for(let i=0;i<steps;i++){const a=[i*w/steps,j*h/steps],b=[(i+1)*w/steps,j*h/steps],d=[i*w/steps,(j+1)*h/steps],e=[(i+1)*w/steps,(j+1)*h/steps];tri(a,b,d);tri(d,b,e)}}
  function render(forceAfter=false){
    if(!object)return;const w=canvas.width,h=canvas.height;
    historyButtons();
    if(!trace&&traceExpanded){traceExpanded=false;previewExpanded=false;livePreview.classList.remove('is-expanded');$('preview-expand').setAttribute('aria-expanded','false');$('preview-expand').textContent='Agrandir l’aperçu'}
    updateAdvanced();comparison.hidden=!!trace;
    zoomBar.hidden=false;updateZoomUI();
    if(!trace&&(traceTouches.size||!loupe.hidden)){traceTouches.clear();pinch=null;traceDrag=null;loupe.hidden=true}
    ctx=baseCtx;
    if(trace&&!forceAfter){ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(traceX*w,traceY*h);ctx.scale(traceZoom,traceZoom);ctx.fillStyle='#202831';ctx.fillRect(0,0,w,h);ctx.drawImage(object,0,0,w,h);traceGuides();ctx.restore();return}
    ctx.clearRect(0,0,w,h);ctx.fillStyle='#202831';ctx.fillRect(0,0,w,h);ctx.drawImage(object,0,0,w,h);
    if(before&&!forceAfter){showPhotoZoom();return}
    syncLayer();const active=layers[selectedLayer];for(const l of layers){loadLayer(l);drawMotif(w,h)}loadLayer(active);ctx=baseCtx;
    if(!forceAfter&&number('compare')>0){const split=w*number('compare')/100;ctx.save();ctx.beginPath();ctx.rect(0,0,split,h);ctx.clip();ctx.drawImage(object,0,0,w,h);ctx.restore();if(split<w){ctx.save();ctx.strokeStyle='#fff';ctx.lineWidth=Math.max(2,w/300);ctx.beginPath();ctx.moveTo(split,0);ctx.lineTo(split,h);ctx.stroke();ctx.restore()}}
    if(!forceAfter){traceGuides();showPhotoZoom()}
  }
  function drawMotif(w,h){ctx=baseCtx;
    const size=Math.min(w,h)*number('size')/100, width=number('width')/100;
    const finish=$('finish').value,enhanced=finish!=='standard',surface=$('surface').value,px=number('persp-x'),py=number('persp-y'),perspective=surface==='flat'&&(px!==0||py!==0),noWhite=!$('white-uv').checked,layered=enhanced||perspective||noWhite;
    if(layered){if(ink.width!==w||ink.height!==h){ink.width=w;ink.height=h}ctx=ink.getContext('2d');ctx.clearRect(0,0,w,h)}
    ctx.save();if(!perspective)clipPrint(ctx);ctx.translate(w*number('pos-x')/100,h*number('pos-y')/100);ctx.rotate(number('rotation')*Math.PI/180);ctx.scale(width,number('height')/100);ctx.globalAlpha=number('opacity')/100;
    if(mode==='image'&&design){const source=activeDesign(),ratio=imageWidth(source)/imageHeight(source),dw=ratio>=1?size:size*ratio,dh=ratio>=1?size/ratio:size;if(surface==='flat')ctx.drawImage(source,-dw/2,-dh/2,dw,dh);else drawWrapped(source,dw,dh,surface)}
    else if(surface!=='flat'){const text=$('print-text').value.trim();if(text){const t=textTexture(text,$('text-color').value),ratio=t.width/t.height,dw=ratio>=1?size:size*ratio,dh=ratio>=1?size/ratio:size;drawWrapped(t,dw,dh,surface)}}
    else {const text=$('print-text').value.trim();if(text){ctx.fillStyle=$('text-color').value;const lines=text.split(/\n/).slice(0,5);const longest=lines.reduce((a,b)=>a.length>b.length?a:b,'');let font=Math.max(9,size*.28);ctx.font=`800 ${font}px ${fontFamily()}`;const measured=ctx.measureText(longest).width;if(measured>size){font*=size/measured;ctx.font=`800 ${font}px ${fontFamily()}`}ctx.textAlign='center';ctx.textBaseline='middle';lines.forEach((line,i)=>ctx.fillText(line,0,(i-(lines.length-1)/2)*font*1.14))}}
    ctx.restore();
    if(enhanced){const g=ctx;g.save();g.globalCompositeOperation='source-atop';if(finish==='gloss'||finish==='relief'){const gradient=g.createLinearGradient(0,0,w,h);gradient.addColorStop(0,'rgba(255,255,255,.03)');gradient.addColorStop(.36,'rgba(255,255,255,.24)');gradient.addColorStop(.48,'rgba(255,255,255,.02)');gradient.addColorStop(1,'rgba(0,0,0,.14)');g.fillStyle=gradient;g.fillRect(0,0,w,h)}else if(finish==='matte'){g.fillStyle='rgba(210,210,210,.13)';g.fillRect(0,0,w,h)}else{const tile=document.createElement('canvas');tile.width=5;tile.height=5;const t=tile.getContext('2d');t.fillStyle='rgba(255,255,255,.16)';t.fillRect(1,1,1,1);t.fillStyle='rgba(0,0,0,.12)';t.fillRect(3,3,1,1);g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(0,0,w,h)}g.restore()}
    if(layered){ctx=baseCtx;ctx.save();clipPrint(ctx);if(noWhite)ctx.globalCompositeOperation='multiply';if(finish==='relief'){ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=Math.max(2,w/230);ctx.shadowOffsetX=w/420;ctx.shadowOffsetY=w/420}if(perspective){if(perspectiveLayer.width!==w||perspectiveLayer.height!==h){perspectiveLayer.width=w;perspectiveLayer.height=h}const pc=perspectiveLayer.getContext('2d');pc.clearRect(0,0,w,h);drawPerspective(ink,pc,px,py);ctx.drawImage(perspectiveLayer,0,0)}else ctx.drawImage(ink,0,0);ctx.restore()}
  }
  function setObject(img,isDemo){object=img;demo=isDemo;outline=null;holes=[];trace=null;resetTraceView();maskUI();const scale=Math.min(1,1800/Math.max(imageWidth(img),imageHeight(img)));canvas.width=Math.max(1,Math.round(imageWidth(img)*scale));canvas.height=Math.max(1,Math.round(imageHeight(img)*scale));fitPreview();defaults();syncLayer();history=[];historyIndex=-1;showAfter();commitHistory()}
  async function importPhoto(kind,file){if(!file)return;const version=kind==='object'?++objectVersion:++designVersion;const current=()=>version===(kind==='object'?objectVersion:designVersion);try{importStatus(kind,'Chargement de la photo…');const img=await loadFile(file);if(!current())return;if(kind==='object'){if(demo&&mode==='text'&&$('print-text').value==='VOTRE LOGO')$('print-text').value='';setObject(img,false);status('Photo 1 chargée. Sélectionnez maintenant le visuel à imprimer.')}else{design=img;mode='image';showAfter();status('Photo 2 chargée : le visuel est appliqué sur votre objet.')}importStatus(kind,'✓ Photo chargée : '+(file.name||'image copiée'),true,false,img)}catch(err){if(current()){importStatus(kind,err.message,false,true);status(err.message);$(kind+'-file').value=''}}}
  for(const kind of ['object','design']){
    const input=$(kind+'-file'),drop=$(kind+'-drop');input.addEventListener('change',()=>importPhoto(kind,input.files[0]));
    drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('is-over')});drop.addEventListener('dragleave',()=>drop.classList.remove('is-over'));drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('is-over');importPhoto(kind,e.dataTransfer.files[0])});
    $(kind+'-paste').addEventListener('click',async()=>{try{if(!navigator.clipboard?.read)throw Error();const items=await navigator.clipboard.read();for(const item of items){const type=item.types.find(t=>t.startsWith('image/'));if(type){const blob=await item.getType(type);await importPhoto(kind,new File([blob],'image-copiee.'+(type.split('/')[1]||'png'),{type}));return}}throw Error()}catch{importStatus(kind,'Copiez une photo dans votre presse-papiers, ou ouvrez le simulateur dans Chrome/Safari pour sélectionner un fichier.',false,true)}});
  }
  $('copy-link').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);$('copy-link').textContent='Lien copié ✓'}catch{window.prompt('Copiez ce lien dans votre navigateur :',location.href)}});
  $('generate').addEventListener('click',()=>{if(!object||demo){importStatus('object','Sélectionnez d’abord la photo de votre objet.',false,true);$('object-file').focus();return}if(!layers.some(l=>l.mode==='image'&&l.design||l.mode==='text'&&l.settings['print-text'].trim())){importStatus('design','Sélectionnez un visuel ou saisissez un texte.',false,true);$('design-file').focus();return}showAfter();status('Aperçu créé ! Déplacez le motif sur votre objet pour affiner le résultat.');$('result').scrollIntoView({behavior:'smooth',block:'start'})});
  const gestureHint='Glissez le motif · Pincez pour zoomer la photo';
  $('auto-select').addEventListener('click',automaticSelection);
  $('save-project').addEventListener('click',saveProject);
  $('load-project').addEventListener('change',e=>restoreProject(e.target.files[0]));
  for(const id of ['remove-bg','white-uv','persp-x','persp-y','compare'])$(id).addEventListener('input',()=>{updateAdvanced();showAfter()});
  function showAfter(){before=false;$('preview-toggle').setAttribute('aria-pressed','false');$('preview-toggle').textContent="Voir l'original";$('stage-legend').textContent=trace?'Un doigt : point · Deux doigts : zoom et déplacement':gestureHint;render();syncLayer();updateLayerUI();updateEstimate();scheduleHistory()}
  $('use-text').addEventListener('click',()=>{mode='text';designVersion++;$('design-name').textContent='Texte personnalisé';showAfter()});
  $('print-text').addEventListener('input',()=>{mode='text';designVersion++;$('design-name').textContent='Texte personnalisé';showAfter()});
  for(const id of ['text-color','font-family','finish'])$(id).addEventListener('input',()=>{showAfter()});
  for(const id of fields)$(id).addEventListener('input',()=>{updateValues();showAfter()});
  function surfaceChanged(){const surface=$('surface').value;$('cylinder-settings').hidden=surface==='flat';$('surface-hint').textContent=surface==='flat'?'Adapté aux coques, PC et tablettes.':'Le motif suit une projection cylindrique. Ajustez la courbure sous l’image.';showAfter()}
  $('surface').addEventListener('change',surfaceChanged);
  $('object-type').addEventListener('change',()=>{const type=$('object-type').value;$('surface').value=type==='Stylo'?'horizontal':['Verre','Thermos','Bouteille'].includes(type)?'vertical':'flat';$('glass').value=type==='Verre'?15:0;updateValues();surfaceChanged()});
  $('reset').addEventListener('click',()=>{defaults();$('persp-x').value=$('persp-y').value=$('compare').value=0;$('white-uv').checked=true;$('remove-bg').checked=false;showAfter();status('Réglages réinitialisés.')});
  $('preview-toggle').addEventListener('click',()=>{before=!before;$('preview-toggle').setAttribute('aria-pressed',String(before));$('preview-toggle').textContent=before?'Voir la simulation':"Voir l'original";$('stage-legend').textContent=before?'Photo originale':gestureHint;render()});
  const normalizeAngle=n=>((n+180)%360+360)%360-180;
  const setSize=n=>{$('size').value=clamp(Math.round(n),2,200)};
  const setRotation=n=>{$('rotation').value=Math.round(normalizeAngle(n))};
  const adjust=fn=>{fn();updateValues();showAfter()};
  $('rotate-left').addEventListener('click',()=>adjust(()=>setRotation(number('rotation')-90)));
  $('rotate-right').addEventListener('click',()=>adjust(()=>setRotation(number('rotation')+90)));
  $('zoom-out').addEventListener('click',()=>adjust(()=>setSize(number('size')/1.12)));
  $('zoom-in').addEventListener('click',()=>adjust(()=>setSize(number('size')*1.12)));
  $('center').addEventListener('click',()=>adjust(()=>setPosition(50,50)));
  window.addEventListener('resize',fitPreview);
  const point=e=>({x:e.clientX,y:e.clientY});
  function geometry(){const a=[...pointers.values()];if(!a.length)return null;const p=a[0],q=a[1];return q?{x:(p.x+q.x)/2,y:(p.y+q.y)/2,distance:Math.hypot(q.x-p.x,q.y-p.y),angle:Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI}:{...p,distance:0,angle:0}}
  function startGesture(){const g=geometry();gesture=g?{...g,x0:number('pos-x'),y0:number('pos-y'),size:number('size'),rotation:number('rotation'),viewX:traceX,viewY:traceY}:null}
  function tracePoint(e,r){return {x:clamp(((e.clientX-r.left)/r.width-traceX)/traceZoom,0,1),y:clamp(((e.clientY-r.top)/r.height-traceY)/traceZoom,0,1)}}
  function pinchGeometry(){const [a,b]=traceTouches.values(),r=canvas.getBoundingClientRect();return b?{x:((a.x+b.x)/2-r.left)/r.width,y:((a.y+b.y)/2-r.top)/r.height,d:Math.hypot(a.x-b.x,a.y-b.y)}:null}
  function cancelPoint(){if(traceDrag&&!traceDrag.fresh)Object.assign(traceDrag.point,traceDrag.original);traceDrag=null;loupe.hidden=true}
  function findTracePoint(event) {
    const rect = canvas.getBoundingClientRect();
    const at = tracePoint(event, rect);
    const shapes = trace.kind === 'edit' ? trace.shapes : [trace.points];
    let best = event.pointerType === 'touch' ? 13 : 9;
    let nearest = null;
    for (const shape of shapes) {
      for (const point of shape) {
        const distance = Math.hypot((point.x-at.x)*rect.width, (point.y-at.y)*rect.height)*traceZoom;
        if (distance <= best) { best = distance; nearest = point; }
      }
    }
    return nearest;
  }
  function deleteTracePoint(point) {
    const shapes = trace.kind === 'edit' ? trace.shapes : [trace.points];
    const shape = shapes.find(points => points.includes(point));
    if (!shape) return;
    if (trace.kind === 'edit' && shape.length <= 3) {
      $('mask-status').textContent = 'Gardez au moins trois points pour fermer ce contour.';
      return;
    }
    if (!window.confirm('Supprimer ce point du contour ?')) return;
    shape.splice(shape.indexOf(point), 1);
    maskUI();
    render();
  }
  function insertOnNearestEdge(point,shapes,bounds) {
    let best=null, minimum=Infinity;
    for(const shape of shapes){
      for(let i=0;i<shape.length;i++){
        const a=shape[i], b=shape[(i+1)%shape.length];
        const dx=(b.x-a.x)*bounds.width, dy=(b.y-a.y)*bounds.height;
        const x=(point.x-a.x)*bounds.width, y=(point.y-a.y)*bounds.height;
        const t=clamp((x*dx+y*dy)/(dx*dx+dy*dy||1),0,1);
        const distance=Math.hypot(x-t*dx,y-t*dy);
        if(distance<minimum){ minimum=distance; best={shape,index:i+1}; }
      }
    }
    if(best) best.shape.splice(best.index,0,point);
  }
  function finishTraceDrag(event, drag) {
    if (drag.fresh) {
      if(trace.automatic || trace.inserting){
        insertOnNearestEdge(drag.point,trace.shapes || [trace.points],canvas.getBoundingClientRect());
        trace.additions?.push(drag.point);
        trace.inserting=false;
      }else trace.points.push(drag.point);
      return;
    }
    const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
    if (event.pointerType !== 'mouse' && !drag.moved && distance <= 7 && event.timeStamp - drag.startedAt >= 1500) {
      deleteTracePoint(drag.point);
    }
  }
  canvas.addEventListener('contextmenu', event => {
    if (!trace) return;
    event.preventDefault();
    if (event.button !== 2 || (event.pointerType && event.pointerType !== 'mouse') || traceTouches.size) return;
    const target = findTracePoint(event);
    if (target) deleteTracePoint(target);
  });
    canvas.addEventListener('pointerdown', event => {
    if (!trace || event.button !== 2 || traceTouches.size) return;
    const point = findTracePoint(event);
    if (point) { event.preventDefault(); deleteTracePoint(point); }
  });
  canvas.addEventListener('pointerdown',e=>{if(!object||e.button!==0||pointers.size>=2)return;if(trace){if(traceTouches.size>=2)return;traceTouches.set(e.pointerId,point(e));canvas.setPointerCapture(e.pointerId);if(traceTouches.size===2){cancelPoint();const g=pinchGeometry();pinch={...g,z:traceZoom,anchorX:(g.x-traceX)/traceZoom,anchorY:(g.y-traceY)/traceZoom};render();return}if(pinch)return;const at=tracePoint(e,canvas.getBoundingClientRect());let nearest=trace.inserting?null:findTracePoint(e);const fresh=!nearest;if(fresh&&trace.kind==='edit'&&!trace.inserting)return;nearest=nearest||at;traceDrag={id:e.pointerId,point:nearest,fresh,original:{...nearest},dx:nearest.x-at.x,dy:nearest.y-at.y};Object.assign(traceDrag,{startX:e.clientX,startY:e.clientY,startedAt:e.timeStamp,moved:false});render();magnify(nearest,e);return}if(!pointers.size)commitHistory();pointers.set(e.pointerId,point(e));canvas.setPointerCapture(e.pointerId);if(pointers.size===2){if(gesture&&!panPhoto&&!before)setPosition(gesture.x0,gesture.y0);const g=geometry(),r=canvas.getBoundingClientRect();const x=(g.x-r.left)/r.width,y=(g.y-r.top)/r.height;photoPinch={z:traceZoom,d:g.distance,anchorX:(x-traceX)/traceZoom,anchorY:(y-traceY)/traceZoom};render()}else{photoPinch=null;startGesture()}});
  canvas.addEventListener('pointermove',e=>{if(trace){if(!traceTouches.has(e.pointerId))return;traceTouches.set(e.pointerId,point(e));if(pinch){const g=pinchGeometry();if(g){traceZoom=clamp(pinch.z*g.d/Math.max(1,pinch.d),1,6);traceX=clamp(g.x-pinch.anchorX*traceZoom,1-traceZoom,0);traceY=clamp(g.y-pinch.anchorY*traceZoom,1-traceZoom,0);zoomBar.children[1].textContent=`Photo ${Math.round(traceZoom*100)} %`;render()}return}if(traceDrag?.id===e.pointerId){if(Math.hypot(e.clientX-traceDrag.startX,e.clientY-traceDrag.startY)>7)traceDrag.moved=true;const at=tracePoint(e,canvas.getBoundingClientRect());traceDrag.point.x=clamp(at.x+traceDrag.dx,0,1);traceDrag.point.y=clamp(at.y+traceDrag.dy,0,1);render();magnify(traceDrag.point,e)}return}if(!pointers.has(e.pointerId)||!gesture)return;pointers.set(e.pointerId,point(e));const g=geometry(),r=canvas.getBoundingClientRect();if(photoPinch){if(pointers.size===2){const x=(g.x-r.left)/r.width,y=(g.y-r.top)/r.height;traceZoom=clamp(photoPinch.z*g.distance/Math.max(1,photoPinch.d),1,6);traceX=clamp(x-photoPinch.anchorX*traceZoom,1-traceZoom,0);traceY=clamp(y-photoPinch.anchorY*traceZoom,1-traceZoom,0);render()}return}if(panPhoto||before){traceX=clamp(gesture.viewX+(g.x-gesture.x)/r.width,1-traceZoom,0);traceY=clamp(gesture.viewY+(g.y-gesture.y)/r.height,1-traceZoom,0)}else{setPosition(gesture.x0+(g.x-gesture.x)/r.width/traceZoom*100,gesture.y0+(g.y-gesture.y)/r.height/traceZoom*100);updateValues()}render()});
  const endGesture=e=>{if(traceTouches.delete(e.pointerId)){if(traceDrag?.id===e.pointerId){if(e.type==='pointerup'){const drag=traceDrag;traceDrag=null;finishTraceDrag(e,drag);}else cancelPoint();loupe.hidden=true;maskUI();render()}if(!traceTouches.size)pinch=null;return}if(pointers.delete(e.pointerId)){startGesture();if(!pointers.size){photoPinch=null;syncLayer();updateLayerUI();commitHistory()}}};
  canvas.addEventListener('wheel',e=>{if(!object)return;e.preventDefault();const r=canvas.getBoundingClientRect();viewAt(traceZoom*Math.exp(-e.deltaY*.003),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);render()},{passive:false});
  canvas.addEventListener('pointerup',endGesture);canvas.addEventListener('pointercancel',endGesture);canvas.addEventListener('lostpointercapture',endGesture);
  $('download').addEventListener('click',()=>{if(!object){status('Importez d’abord votre objet.');return}render(true);canvas.toBlob(blob=>{if(!blob){status('Impossible de créer le fichier.');return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='laser-matieres-apercu.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);status('Aperçu préparé. Vous pourrez le joindre à votre demande de devis.')},'image/png');render()});
  $('share-preview').addEventListener('click',()=>{if(!object)return;render(true);canvas.toBlob(async blob=>{if(!blob)return;const file=new File([blob],'laser-matieres-apercu.jpg',{type:'image/jpeg'});try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'Mon aperçu Laser & Matières'});return}}catch(e){if(e.name==='AbortError')return}const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);status('Image enregistrée pour pouvoir la partager.')},'image/jpeg',.92);render()});
  const quoteDialog=$('simulation-quote'),quoteForm=$('simulation-quote-form'),quoteFile=$('quote-file');let quotePreviewUrl=null;
  // Stay below the mail service's combined 10 MB limit.
  async function quoteImage(image,role,maxBytes){
    const source=sourceFiles.get(image);
    if(source && source.size<=maxBytes){
      const name=(source.name||'image').replace(/[^a-zA-Z0-9._-]/g,'-').slice(-110);
      return new File([source],role+'-'+name,{type:source.type});
    }
    const copy=document.createElement('canvas');
    const width=imageWidth(image),height=imageHeight(image);
    let scale=Math.min(1,2400/Math.max(width,height));
    while(true){
      copy.width=Math.max(1,Math.round(width*scale));
      copy.height=Math.max(1,Math.round(height*scale));
      copy.getContext('2d').drawImage(image,0,0,copy.width,copy.height);
      const blob=await new Promise(resolve=>copy.toBlob(resolve,'image/webp',.94));
      if(!blob)throw Error('Image illisible');
      if(blob.size<=maxBytes)return new File([blob],role+(blob.type==='image/webp'?'.webp':'.png'),{type:blob.type});
      if(Math.max(copy.width,copy.height)<=1)throw Error('Image trop lourde');
      scale*=.75;
    }
  }
  function attachFile(input,file){
    const transfer=new DataTransfer();
    transfer.items.add(file);
    input.files=transfer.files;
    if(input.files[0]?.size!==file.size)throw Error('Pièce jointe indisponible');
  }
  $('send-quote').addEventListener('click',()=>{
    if(trace){status('Validez ou annulez votre tracé avant de demander un devis.');$('mask-done').scrollIntoView({block:'center',behavior:'smooth'});return}
    if(!object||demo){status('Importez la photo de votre objet avant de demander un devis.');$('object-file').scrollIntoView({block:'center',behavior:'smooth'});return}
    if(!layers.some(l=>l.mode==='image'&&l.design||l.mode==='text'&&l.settings['print-text'].trim())){status('Ajoutez un motif ou un texte avant de demander un devis.');$('design-file').scrollIntoView({block:'center',behavior:'smooth'});return}
    const button=$('send-quote');button.disabled=true;status('Préparation de votre simulation pour le devis…');
    render(true);
    const photos=[{image:object,role:'01-support-vierge'},...layers.flatMap((layer,i)=>layer.mode==='image'&&layer.design?[{image:layer.design,role:'02-visuel-'+(i+1)}]:[])];
    canvas.toBlob(async blob=>{
      if(!blob){button.disabled=false;status('Impossible de préparer la simulation. Veuillez réessayer.');return}
      try{
        const file=new File([blob],'03-rendu-final.jpg',{type:'image/jpeg'});
        const budget=9500000-file.size;
        if(budget<=0)throw Error('Aperçu trop lourd');
        const sourcesFit=photos.every(p=>sourceFiles.has(p.image)) &&
          photos.reduce((total,p)=>total+sourceFiles.get(p.image).size,0)<=budget;
        const files=[];
        for(const p of photos)files.push(await quoteImage(p.image,p.role,sourcesFit?budget:Math.floor(budget/photos.length)));
        const fields=document.createDocumentFragment();
        for(const [index,photo] of files.entries()){
          const input=document.createElement('input');
          input.type='file';input.hidden=true;
          input.name=photos[index].role;
          input.dataset.quotePhoto='true';
          attachFile(input,photo);
          fields.append(input);
        }
        quoteForm.querySelectorAll('[data-quote-photo]').forEach(input=>input.remove());
        quoteForm.append(fields);
        attachFile(quoteFile,file);
        quoteForm.querySelector('[name="Quantite"]').value=$('estimate-qty').value;$('quote-material').value=$('object-type').value;$('quote-technique').value='Impression UV';
        $('quote-surface').value=$('surface').selectedOptions[0].textContent;
        $('quote-finish').value=$('finish').selectedOptions[0].textContent;
        const description=$('project-desc').value.trim(),motif=layers.map((l,i)=>`Motif ${i+1} : ${l.mode==='image'?'image importée':l.settings['print-text']}`).join('\n');
        const dims=[['Largeur',number('real-width')],['Hauteur',number('real-height')]].filter(([,v])=>v>0&&v<=10000).map(([label,v])=>`${label} souhaitée : ${v} mm`);
        const uv=`Sous-couche blanche UV : ${$('white-uv').checked?'souhaitée':'sans blanc (aperçu indicatif)'}`;
        const price=estimatePrice();$('quote-description').value=[description,motif,...dims,uv,price.amount===null?'Tarif sur devis':`Tarif approximatif : ${price.amount} € hors fourniture et livraison`].filter(Boolean).join('\n');
        if(quotePreviewUrl)URL.revokeObjectURL(quotePreviewUrl);quotePreviewUrl=URL.createObjectURL(blob);$('quote-thumb').src=quotePreviewUrl;
        $('attachment-info').textContent=[...files,file].map(f=>f.name).join(' · ');
        $('quote-error').textContent='';$('quote-submit').disabled=false;
        $('quote-submit').textContent='Envoyer mon devis avec les images ↗';
        quoteDialog.showModal();status('Les images de votre projet sont jointes au devis.');
      }catch{status('Impossible de joindre les images. Réessayez dans Chrome ou Safari.')}
      finally{button.disabled=false}
    },'image/jpeg',.92);
    render();
  });
  $('quote-close').addEventListener('click',()=>quoteDialog.close());
  quoteDialog.addEventListener('click',e=>{if(!sending && e.target===quoteDialog)quoteDialog.close()});
  const sendButton=$('quote-submit'),sendStatus=$('quote-error');
  const alternatives=document.createElement('div');
  alternatives.className='sim-help';
  sendButton.after(alternatives);
  let sending=false,downloadUrls=[];
  function clearAlternatives(){
    alternatives.replaceChildren();
    downloadUrls.forEach(url=>URL.revokeObjectURL(url));
    downloadUrls=[];
  }
  quoteDialog.addEventListener('close',clearAlternatives);
  quoteDialog.addEventListener('cancel',e=>{if(sending)e.preventDefault()});
  function offerEmail(data){
    clearAlternatives();
    const files=[...data.values()].filter(value=>value instanceof File && value.size);
    const address='laser.matiere@gmail.com';
    const subject='Demande de devis UV — '+data.get('Objet à personnaliser');
    const body=[...data].filter(([key,value])=>typeof value==='string' && !key.startsWith('_') && value)
      .map(([key,value])=>key+' : '+value).join('\n');
    const intro=document.createElement('p');
    intro.textContent='Envoi par e-mail : enregistrez les images ci-dessous, puis joignez-les au message préparé.';
    alternatives.append(intro);
    for(const file of files){
      const link=document.createElement('a');
      link.href=URL.createObjectURL(file);downloadUrls.push(link.href);
      link.download=file.name;link.textContent='Enregistrer '+file.name;
      link.style.cssText='display:block;padding:6px;overflow-wrap:anywhere;text-decoration:underline';
      alternatives.append(link);
    }
    const mail=document.createElement('a');mail.className='btn cta';
    mail.href='mailto:'+address+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
    mail.textContent='Ouvrir mon e-mail pour l’atelier';
    alternatives.append(mail);
    if(navigator.canShare?.({files})){
      const share=document.createElement('button');share.type='button';share.className='btn';
      share.textContent='Partager les images avec ma messagerie';
      share.onclick=async()=>{
        try{await navigator.share({files,title:subject,text:'Destinataire : '+address+'\n'+body})}
        catch(error){if(error.name!=='AbortError')sendStatus.textContent='Enregistrez les images puis ouvrez le message ci-dessous.'}
      };
      alternatives.prepend(share);
    }
  }
  quoteForm.addEventListener('submit',async e=>{
    e.preventDefault();
    if(sending)return;
    if(!quoteFile.files.length||!quoteForm.querySelector('[data-quote-photo]')?.files.length){
      sendStatus.textContent='Images manquantes. Fermez cette fenêtre et préparez à nouveau le devis.';return;
    }
    const data=new FormData(quoteForm);
    data.delete('_next');
    clearAlternatives();
    sending=true;sendButton.disabled=true;$('quote-close').disabled=true;
    sendButton.textContent='Envoi de la demande…';sendStatus.textContent='Transmission des images en cours…';
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),45000);
    try{
      const response=await fetch(quoteForm.action.replace('formsubmit.co/','formsubmit.co/ajax/'),{
        method:'POST',body:data,headers:{Accept:'application/json'},signal:controller.signal
      });
      const result=await response.json();
      if(!response.ok || String(result.success)!=='true')throw Error('Demande non confirmée');
      quoteDialog.close();
      status('Votre demande a été prise en charge par le service d’envoi.');
      window.location.assign('?devis=envoye');
    }catch{
      sendStatus.textContent='Envoi non confirmé. Votre projet est toujours ici. Vous pouvez réessayer ou utiliser votre messagerie ci-dessous.';
      offerEmail(data);
    }finally{
      clearTimeout(timeout);sending=false;sendButton.disabled=false;$('quote-close').disabled=false;
      sendButton.textContent='Envoyer mon devis avec les images ↗';
    }
  });
  maskUI();defaults();
  if(new URLSearchParams(location.search).get('devis')==='envoye'){
    const confirmation=document.createElement('p');
    confirmation.setAttribute('role','status');
    confirmation.className='sim-card';
    confirmation.textContent='Merci ! Votre demande de devis a été transmise au service d’envoi. Vous pouvez fermer cette page.';
    document.querySelector('.sim-main').prepend(confirmation);
    status(confirmation.textContent);
    confirmation.scrollIntoView({block:'center'});
  }else{
    status('Importez une photo de votre objet pour commencer.');
  }
})();

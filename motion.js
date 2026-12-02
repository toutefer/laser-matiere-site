(()=>{const video=document.getElementById('logo-motion'),emblem=document.querySelector('.uv-emblem');const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
if(video){const mark=video.closest('.brand-symbol');const hide=()=>mark?.classList.remove('is-animating');video.muted=true;video.playbackRate=2.4;video.addEventListener('playing',()=>mark?.classList.add('is-animating'));for(const name of ['pause','ended','error'])video.addEventListener(name,hide);if(!reduced.matches){video.play().catch(hide)}reduced.addEventListener?.('change',e=>{if(e.matches){video.pause();hide()}})}
if(emblem&&!reduced.matches){if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{for(const item of entries)if(item.isIntersecting){emblem.classList.add('is-lit');observer.disconnect()}},{threshold:.5});observer.observe(emblem)}else emblem.classList.add('is-lit')}
})();

(()=>{
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const kindForPhoto=item=>item.dataset.kind||
    (item.closest('.uv-hero-grid,.transformations,.uv-tech')?'uv':
      item.classList.contains('service-img')&&!item.dataset.title?.includes('3D')?'laser':null);
  const attach=(element,kind)=>{
    if(!['uv','laser'].includes(kind))return false;
    element.classList.add('scan-target');
    element.dataset.scanKind=kind;
    if(!element.querySelector(':scope > .laser-scan')){
      const beam=document.createElement('span');beam.className='laser-scan';beam.setAttribute('aria-hidden','true');element.append(beam);
    }
    return true;
  };
  const scan=element=>{
    if(reduced.matches||!element?.dataset.scanKind)return;
    element.classList.remove('is-scanning');
    void element.offsetWidth;
    element.classList.add('is-scanning');
  };
  const bind=(element,kind)=>{
    if(!attach(element,kind))return;
    element.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')scan(element)});
    element.addEventListener('focus',()=>{if(element.matches(':focus-visible'))scan(element)});
  };
  const dialog=document.getElementById('lightbox'),image=document.getElementById('lightimage');
  const frame=document.createElement('div');frame.className='lightimage-frame';image.before(frame);frame.append(image);
  let opening=0;
  document.querySelectorAll('[data-image]').forEach(item=>{
    const kind=kindForPhoto(item);bind(item,kind);
    const showScan=()=>{
      const current=++opening;
      frame.classList.remove('is-scanning');
      delete frame.dataset.scanKind;
      if(!attach(frame,kind))return;
      image.decode().catch(()=>{}).then(()=>{if(dialog.open&&opening===current)scan(frame)});
    };
    item.addEventListener('click',showScan);
    if(item.tagName!=='BUTTON')item.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')showScan()});
  });
  dialog.addEventListener('close',()=>{opening++;frame.classList.remove('is-scanning')});
  document.querySelectorAll('[data-filter]').forEach(button=>{
    const kind=button.dataset.filter;bind(button,kind);
    button.addEventListener('click',()=>{
      if(!['uv','laser'].includes(kind))return;
      scan(button);
      document.querySelectorAll(`.work[data-kind="${kind}"]:not([hidden])`).forEach((item,index)=>{
        if(index<3)setTimeout(()=>{if(!item.hidden)scan(item)},index*100);
      });
    });
  });
  document.querySelectorAll('#nav a[href="#uv"],#nav a[href="#transformations"],#nav a[href="#expertises"]').forEach(link=>{
    const kind=link.hash==='#expertises'?'laser':'uv';bind(link,kind);
    link.addEventListener('click',()=>{
      scan(link);
      const first=document.querySelector(`${link.hash} [data-scan-kind="${kind}"]`);
      if(first)setTimeout(()=>scan(first),450);
    });
  });
})();

(() => {
  const intro = document.querySelector('#lm-intro');
  const logo = document.querySelector('.brand-symbol');
  if (!intro || !logo || !intro.showModal || location.hash ||
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;

  const video = intro.querySelector('video');
  const sound = intro.querySelector('.lm-sound');
  const progress = intro.querySelector('progress');
  let closed = false;
  function dismiss() {
    if (closed) return;
    closed = true;
    clearTimeout(startLimit);
    clearTimeout(playLimit);
    video.pause();
    intro.close();
    intro.remove();
  }
  function finish() {
    if (closed) return;
    const target = logo.getBoundingClientRect();
    const box = video.getBoundingClientRect();
    const dx = target.left + target.width / 2 - box.left - box.width / 2;
    const dy = target.top + target.height / 2 - box.top - box.height / 2;
    video.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + target.width / (box.width * .62) + ')';
    intro.classList.add('lm-exit');
    setTimeout(dismiss, 880);
  }
  const startLimit = setTimeout(dismiss, 4500);
  const playLimit = setTimeout(dismiss, 16000);
  video.onplaying = () => clearTimeout(startLimit);
  video.onended = finish;
  video.onerror = dismiss;
  video.ontimeupdate = () => {
    if (video.duration) progress.value = video.currentTime / video.duration;
  };
  intro.querySelector('.lm-skip').onclick = dismiss;
  intro.oncancel = dismiss;
  sound.onclick = () => {
    video.muted = !video.muted;
    sound.textContent = video.muted ? 'Activer le son' : 'Couper le son';
    if (video.paused) video.play().catch(dismiss);
  };
  window.addEventListener('pagehide', dismiss, { once: true });
  window.addEventListener('hashchange', dismiss, { once: true });
  intro.showModal();
  video.muted = true;
  video.src = 'assets/intro-lm.mp4';
  video.play().catch(dismiss);
})();
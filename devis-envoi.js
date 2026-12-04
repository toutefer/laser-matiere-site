document.querySelectorAll('form[data-devis]').forEach(form => {
  const status = form.querySelector('[data-envoi-status]');
  const button = form.querySelector('[type=submit]');
  const file = form.querySelector('[name=attachment]');
  let timer;
  function checkSize() {
    file.setCustomValidity(file.files[0]?.size >= 10000000 ? 'Choisissez un fichier de moins de 10 Mo.' : '');
  }
  const notice = document.createElement('dialog');
  notice.className = 'devis-notice';
  notice.setAttribute('aria-labelledby', 'devis-notice-title');
  notice.setAttribute('aria-describedby', 'devis-notice-steps devis-notice-wait');
  notice.innerHTML = `
    <h2 id="devis-notice-title"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4 20-7ZM11 13 22 2"/></svg>Envoi de votre devis</h2>
    <p id="devis-notice-steps">Sur la page suivante, cochez « Je ne suis pas un robot ».</p>
    <p id="devis-notice-wait">Même après la coche verte, gardez la page ouverte jusqu’au message <strong>« Demande transmise »</strong>.</p>
    <button type="button">Continuer l’envoi</button>`;
  document.body.append(notice);
  let confirmed = false;
  form.addEventListener('submit', event => {
    if (confirmed || typeof notice.showModal !== 'function') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    checkSize();
    if (!button.disabled && form.reportValidity() && !notice.open) notice.showModal();
  }, true);
  notice.querySelector('button').addEventListener('click', () => {
    if (!notice.open) return;
    notice.close();
    confirmed = true;
    try { form.requestSubmit(button); }
    finally { confirmed = false; }
  });
  notice.addEventListener('click', event => {
    if (event.target !== notice) return;
    const rect = notice.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) notice.close();
  });
  file.addEventListener('change', checkSize);
  window.addEventListener('pageshow', () => {
    clearInterval(timer);
    timer = undefined;
    button.disabled = false;
    status.replaceChildren();
  });
  form.addEventListener('submit', event => {
    if (event.defaultPrevented) return;
    if (timer !== undefined) { event.preventDefault(); return; }
    checkSize();
    if (!form.reportValidity()) { event.preventDefault(); return; }
    button.disabled = true;
    const began = Date.now();
    const clock = document.createElement('span');
    clock.setAttribute('aria-hidden', 'true');
    status.replaceChildren('Envoi en cours. Gardez la page ouverte jusqu’à la confirmation, même après la vérification anti-robot. ', clock);
    function tick() {
      const remaining = Math.max(0, 90 - Math.floor((Date.now() - began) / 1000));
      if (remaining === 0) {
        clearInterval(timer);
        status.textContent = 'L’envoi prend plus de 1 min 30. Gardez la page ouverte et attendez la confirmation avant de renvoyer votre devis.';
        form.dispatchEvent(new Event('devis-attente'));
        return;
      }
      clock.textContent = 'Repère indicatif : ' + Math.floor(remaining / 60) + ' min ' + String(remaining % 60).padStart(2, '0') + ' s.';
    }
    tick();
    timer = setInterval(tick, 1000);
  });
});

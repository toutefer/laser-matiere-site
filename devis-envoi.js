document.querySelectorAll('form[data-devis]').forEach(form => {
  const status = form.querySelector('[data-envoi-status]');
  const button = form.querySelector('[type=submit]');
  const file = form.querySelector('[name=attachment]');
  let timer;
  function checkSize() {
    file.setCustomValidity(file.files[0]?.size >= 10000000 ? 'Choisissez un fichier de moins de 10 Mo.' : '');
  }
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
    window.alert('Vous allez être redirigé vers la page de vérification. Cochez « Je ne suis pas un robot ».\n\nMême après la coche verte, gardez la page ouverte jusqu’au message « Demande transmise ». Vous pourrez alors la fermer.');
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

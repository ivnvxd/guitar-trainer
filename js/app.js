/* Start: apply settings, route to the page in the link, and enable offline use on HTTPS. */
(function (root) {
  'use strict';
  const GT = root.GT;
  // The launcher opens a separate tab without a referrer. Never embed a private destination here.
  if (GT.labSource) {
    const bar = document.createElement('div');
    bar.className = 'lab-return';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = '← Back to Lab';
    const message = document.createElement('span');
    message.setAttribute('role', 'status');
    button.addEventListener('click', () => {
      message.textContent = 'If this tab stays open, close this tab to return to Lab.';
      root.close();
    });
    bar.append(button, message);
    document.querySelector('.topbar').append(bar);
  }
  GT.audio.setVoice(GT.voice());
  GT.audio.setVolume(GT.settings.volume);
  GT.applySound();
  GT.applyTheme();
  const sound = document.querySelector('.sound-btn');
  // Settings shows the same switch, so it is drawn again there.
  if (sound) sound.addEventListener('click', () => { GT.setMuted(!GT.settings.muted); if (location.hash.startsWith('#/settings')) { const y = root.scrollY; GT.render(); root.scrollTo(0, y); } });
  // The skip link moves the keyboard focus to the page. It must not change the link of the page.
  const skip = document.querySelector('.skip-link');
  if (skip) skip.addEventListener('click', e => { e.preventDefault(); document.getElementById('main').focus(); });
  root.addEventListener('hashchange', GT.render);
  GT.render();
  if ('serviceWorker' in navigator && root.isSecureContext && root.location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => { /* the site works without it */ });
  }
})(window);

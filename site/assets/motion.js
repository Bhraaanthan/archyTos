/* Animation switch shared by every page.
   The animations are the lesson, so they play by default, even when the
   computer has "reduce motion" turned on. The header button turns them off
   (remembered on this device). */
(function () {
  'use strict';
  let off = false;
  try { off = localStorage.getItem('archy-motion') === 'off'; } catch (e) { /* storage blocked */ }
  document.documentElement.classList.toggle('no-motion', off);
  window.ArchyMotion = { off };
  document.addEventListener('DOMContentLoaded', () => {
    const theme = document.getElementById('themeBtn');
    if (!theme) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'motionbtn'; b.id = 'motionBtn';
    b.textContent = off ? 'Motion off' : 'Motion on';
    b.setAttribute('aria-pressed', String(!off));
    b.title = off ? 'Turn animations on' : 'Turn animations off';
    b.addEventListener('click', () => {
      try { localStorage.setItem('archy-motion', off ? 'on' : 'off'); } catch (e) { return; }
      location.reload();
    });
    theme.parentNode.insertBefore(b, theme);
  });
})();

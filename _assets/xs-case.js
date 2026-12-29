(() => {
  const menu = document.querySelector('.xs-menu');
  const dialog = document.querySelector('.xs-zoom:not(.point-film)');
  const buttons = [...menu.querySelectorAll('button')];
  const panels = buttons.map(btn => document.getElementById(btn.getAttribute('aria-controls')));
  const show = i => {
    buttons.forEach((btn, j) => {
      btn.setAttribute('aria-pressed', String(i === j));
      panels[j].hidden = i !== j;
    });
  };
  buttons.forEach((btn, i) => btn.addEventListener('click', () => {
    show(i);
    window.acGoal?.('pilot_screen_click', undefined, {screen:panels[i].id});
  }));
  const resetReport = () => show(0);
  document.querySelectorAll('a[href="#screens"]').forEach(link => link.addEventListener('click', resetReport));
  resetReport();
  menu.hidden = false;
  if (!dialog.showModal) return;
  const full = dialog.querySelector('img');
  document.querySelectorAll('.xs-shot').forEach(link => {
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click', event => {
      if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      full.src = link.href;
      full.alt = link.querySelector('img').alt;
      dialog.showModal();
      const pane = full.parentElement;
      pane.scrollTo(0,0);
      window.acGoal?.('pilot_screen_zoom', undefined, {screen:link.closest('figure').id});
    });
  });
  dialog.addEventListener('click', e => { if(e.target === dialog) dialog.close(); });
})();

(() => {
  const film = document.querySelector('.point-film');
  if (!film?.showModal) return;
  const link = document.querySelector('.point-open');
  const player = film.querySelector('video');
  link.setAttribute('aria-haspopup','dialog');
  link.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    film.showModal();
    player.play().catch(() => { if(film.open && player.error) location.assign(link.href); });
    window.acGoal?.('pilot_markup_play');
  });
  film.addEventListener('close', () => {player.pause();player.currentTime=0;});
  film.addEventListener('click', e => {if(e.target===film)film.close();});
})();

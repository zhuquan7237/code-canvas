'use strict';
const gallery = document.querySelector('#android-gallery');
if (gallery) {
  const nav = gallery.querySelector('[data-gallery-nav]');
  const tabs = [...nav.querySelectorAll('a[href^="#view-"]')];
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
  if (tabs.length && panels.every(Boolean)) {
    nav.setAttribute('role', 'tablist');
    const select = (index, focus = false) => {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[i].hidden = !active;
      });
      if (focus) tabs[index].focus();
    };
    tabs.forEach((tab, i) => {
      const panel = panels[i];
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      tab.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        select(i, true);
      });
      tab.addEventListener('keydown', event => {
        let next;
        if (event.key === 'ArrowLeft') next = (i + tabs.length - 1) % tabs.length;
        else if (event.key === 'ArrowRight') next = (i + 1) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        else if (event.key === ' ' || event.key === 'Enter') next = i;
        else return;
        event.preventDefault();
        select(next, true);
      });
    });
    const activateHash = () => {
      const index = panels.findIndex(panel => '#' + panel.id === location.hash);
      if (index < 0) return false;
      select(index);
      return true;
    };
    if (!activateHash()) select(0);
    window.addEventListener('hashchange', activateHash);
  }
}

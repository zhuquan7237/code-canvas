'use strict';
if (typeof IntersectionObserver === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      target.classList.add('in-view');
      observer.unobserve(target);
    });
  }, {threshold: .2});
  document.querySelectorAll('.chapter h2, .flow li, .demo-player').forEach(el => observer.observe(el));
}

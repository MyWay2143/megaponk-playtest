(() => {
  let requested = 0;
  let finish;
  window.MegaPonkBook = {
    get requested() { return requested; },
    open(root) {
      requested = matchMedia('(prefers-reduced-motion: reduce)').matches ? 2 : 1;
      return new Promise(resolve => {
        finish = () => {
          root.dataset.coverOpen = 'true';
          resolve();
        };
      });
    },
    begin() { document.getElementById('loading').classList.add('opening'); },
    complete() { if (finish) { finish(); finish = null; } }
  };
})();

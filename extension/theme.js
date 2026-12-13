// Theme for the settings page. Loaded in <head> so it applies before the first paint.
// 'system' (the default) follows the browser's light/dark preference.
(() => {
  const apply = (theme) => {
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
    else delete document.documentElement.dataset.theme;
  };

  apply(localStorage.getItem('theme'));

  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('theme');
    select.value = localStorage.getItem('theme') || 'system';
    select.addEventListener('change', () => {
      localStorage.setItem('theme', select.value);
      apply(select.value);
    });
  });
})();

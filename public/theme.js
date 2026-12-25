(() => {
  const key = 'hive.theme';
  const root = document.documentElement;

  function apply(value) {
    const dark = value !== 'light';
    root.dataset.theme = dark ? 'dark' : 'light';
    document.querySelectorAll('.theme').forEach((button) => {
      button.setAttribute('aria-pressed', String(dark));
      button.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    });
  }

  
  try {
    apply(localStorage.getItem(key));
  } catch {
    apply('dark');
  }
  document.addEventListener('DOMContentLoaded', () => {
    apply(root.dataset.theme);
    document.querySelectorAll('.theme').forEach((button) => {
      button.addEventListener('click', () => {
        apply(root.dataset.theme === 'dark' ? 'light' : 'dark');
        try {
          localStorage.setItem(key, root.dataset.theme);
        } catch {
          /* The current page still works when storage is blocked. */
        }
      });
    });
  });
  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) apply(event.newValue);
  });
})();

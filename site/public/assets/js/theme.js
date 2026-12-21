/* Sets the colour theme before first paint so there is no flash. */
(function () {
  try {
    var t = localStorage.getItem('cidt-theme');
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  } catch (e) {}
})();

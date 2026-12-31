// Some browser extensions add attributes (bis_skin_checked, bis_register,
// __processed_*) to the server HTML before React hydrates, which shows up as a
// hydration mismatch in the dev overlay. This inline script removes only those
// attributes during page load; real hydration errors are still reported.
export const stripExtensionAttrs = `(function () {
  var injected = /^(bis_|__processed_)/;
  function clean(el) {
    Array.prototype.slice.call(el.attributes).forEach(function (a) {
      if (injected.test(a.name)) el.removeAttribute(a.name);
    });
  }
  var observer = new MutationObserver(function (records) {
    records.forEach(function (r) {
      if (injected.test(r.attributeName)) r.target.removeAttribute(r.attributeName);
    });
  });
  observer.observe(document.documentElement, { attributes: true, subtree: true });
  clean(document.documentElement);
  document.querySelectorAll("*").forEach(clean);
  window.addEventListener("load", function () {
    setTimeout(function () { observer.disconnect(); }, 5000);
  });
})();`;

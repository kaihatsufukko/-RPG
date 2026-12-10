/* ==========================================================================
   起動。各ファイルの init を、決まった順番で呼ぶ。
   ひとつが失敗しても、ほかの仕掛けは動くようにしてある。
   ========================================================================== */
(function () {
  'use strict';

  var UC = window.UC;
  if (!UC) return;

  UC.ready(function () {
    ['core', 'sound', 'fx', 'hero', 'civic', 'town', 'play', 'underground', 'stamps'].forEach(function (name) {
      try {
        if (UC[name] && UC[name].init) UC[name].init();
      } catch (e) {
        if (window.console) console.error('[' + name + ']', e);
      }
    });
    try { UC.lang.init(); } catch (e) { if (window.console) console.error('[lang]', e); }

    /* 来てくれた方には、まず一つ */
    setTimeout(function () { UC.give('visit'); }, 1600);
  });
})();

/*
 * Google tag (gtag.js) + Consent Mode v2 — loaded first-party so the tag is
 * present on first paint and Google can detect it. Defaults to DENIED
 * (cookieless, no personal data) until the visitor accepts the cookie banner,
 * where the React app calls gtag('consent','update', ...) to upgrade.
 */
(function () {
  var AW_ID = 'AW-18440943739';
  var prior = null;
  try {
    prior = localStorage.getItem('kp-consent');
  } catch (e) {
    /* storage blocked — stay denied */
  }
  var granted = prior === 'granted' ? 'granted' : 'denied';

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = gtag;

  // Consent DEFAULT must be set before the tag config.
  gtag('consent', 'default', {
    ad_storage: granted,
    analytics_storage: granted,
    ad_user_data: granted,
    ad_personalization: granted,
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500,
  });

  gtag('js', new Date());
  gtag('config', AW_ID);

  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + AW_ID;
  document.head.appendChild(s);
})();

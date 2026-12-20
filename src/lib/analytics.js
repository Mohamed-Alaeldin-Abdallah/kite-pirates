import { GA4_ID, META_PIXEL_ID, GOOGLE_ADS_ID } from './config';

const CONSENT_KEY = 'kp-consent';

export function getConsent() {
  try {
    return localStorage.getItem(CONSENT_KEY); // 'granted' | 'denied' | null
  } catch {
    return null;
  }
}

export function setConsent(value) {
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {
    /* storage blocked — fail closed (stays denied) */
  }
}

// gtag shim — safe to call repeatedly.
function gtagBoot() {
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }
}

// Map our 'granted'/'denied' to the Consent Mode v2 signal set.
function consentSignals(granted) {
  const v = granted ? 'granted' : 'denied';
  return {
    ad_storage: v,
    analytics_storage: v,
    ad_user_data: v,
    ad_personalization: v,
  };
}

let initialized = false;
let metaLoaded = false;

/**
 * Google Consent Mode v2 + load the Google tag on every page.
 *
 * The tag is present on first paint (so Google can detect it and basic
 * conversion modeling works) but DEFAULTS TO DENIED — no cookies and no
 * personal data are stored until the visitor accepts the cookie banner, at
 * which point grantConsent() upgrades the signals. Runs once.
 */
export function initAnalytics() {
  if (initialized) return;
  initialized = true;
  if (!GA4_ID && !GOOGLE_ADS_ID && !META_PIXEL_ID) return;

  const prior = getConsent(); // 'granted' | 'denied' | null
  gtagBoot();

  // Consent DEFAULT must be set before any tag config.
  window.gtag('consent', 'default', {
    ...consentSignals(prior === 'granted'),
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500,
  });

  if (GA4_ID || GOOGLE_ADS_ID) {
    const firstId = GA4_ID || GOOGLE_ADS_ID;
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(firstId)}`;
    document.head.appendChild(s);
    window.gtag('js', new Date());
    if (GA4_ID) {
      window.gtag('config', GA4_ID, { anonymize_ip: true, allow_google_signals: false });
    }
    if (GOOGLE_ADS_ID) {
      window.gtag('config', GOOGLE_ADS_ID);
    }
  }

  // Meta Pixel has no Consent Mode — load it only if consent is already granted.
  if (prior === 'granted') loadMetaPixel();
}

function loadMetaPixel() {
  if (!META_PIXEL_ID || metaLoaded) return;
  metaLoaded = true;
  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = !0;
    n.version = '2.0';
    n.queue = [];
    t = b.createElement(e);
    t.async = !0;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  window.fbq('init', META_PIXEL_ID);
  window.fbq('track', 'PageView');
}

/** Visitor ACCEPTED — upgrade Google consent + load the (cookie-based) Meta Pixel. */
export function grantConsent() {
  setConsent('granted');
  gtagBoot();
  window.gtag('consent', 'update', consentSignals(true));
  loadMetaPixel();
}

/** Visitor DECLINED — keep everything cookieless / denied. */
export function denyConsent() {
  setConsent('denied');
  gtagBoot();
  window.gtag('consent', 'update', consentSignals(false));
}

/**
 * Fire a Google Ads conversion event (e.g. on a completed booking). Works for
 * every visitor once initAnalytics has run: cookieless/modeled under denial,
 * full conversion once consent is granted.
 */
export function trackConversion(eventName = 'ads_conversion_Book_appointment_1', params = {}) {
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
}

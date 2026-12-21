import { GA4_ID, META_PIXEL_ID } from './config';

/*
 * The Google tag (gtag.js) and the Consent Mode v2 default are loaded
 * first-party from /gtag-init.js (see index.html) so the tag is present on
 * first paint and Google can detect it. This module only handles consent
 * UPDATES, optional GA4 / Meta Pixel, and conversion events.
 */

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

function gtagBoot() {
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }
}

// Consent Mode v2 signal set.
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
 * Runs once on load. The Ads tag is already configured by /gtag-init.js; here
 * we optionally configure GA4, and load the (cookie-based) Meta Pixel only if
 * the visitor previously granted consent.
 */
export function initAnalytics() {
  if (initialized) return;
  initialized = true;
  gtagBoot();

  if (GA4_ID) {
    window.gtag('config', GA4_ID, { anonymize_ip: true, allow_google_signals: false });
  }
  if (getConsent() === 'granted') loadMetaPixel();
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

/** Visitor ACCEPTED — upgrade Google consent + load the Meta Pixel. */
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
 * Fire a Google Ads conversion (e.g. on a completed booking). Modeled/
 * cookieless under denial, full once consent is granted.
 */
export function trackConversion(eventName = 'ads_conversion_Book_appointment_1', params = {}) {
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
}

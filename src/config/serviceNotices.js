/**
 * Markets where the subscription service has been discontinued.
 *
 * An entry here:
 *   - shows the permanent ServiceClosedBanner on the home and login pages;
 *   - closes sign-up: the "Sign up" link on /login is hidden, goToSignup() is a
 *     no-op, and the /signup route redirects to /login. Without this the CTA
 *     would still send visitors to the carrier landing in landingUrls.js (or,
 *     if that mapping were simply removed, to the internal /signup form).
 *
 * Dates are calendar dates (YYYY-MM-DD), rendered in the UI locale.
 * Existing users can still sign in — that is the backend's call, not ours.
 */
export const SERVICE_NOTICES = {
  football2: {
    CZ: {
      stoppedOn:   '2026-10-01', // last day new subscriptions were accepted / billing stopped
      // No "access valid until" date on purpose: billing retries extended some
      // subscribers' access well past 8 Oct (up to late October), so a single
      // date would contradict what support tells customers.
      supportEmail: 'czgp@cc-sms.com',
    },
  },
}

export function getServiceNotice(brand, country) {
  return SERVICE_NOTICES[brand]?.[country] || null
}

export function isSignupClosed(brand, country) {
  return Boolean(getServiceNotice(brand, country))
}

/**
 * Service operator identification + price + cancellation instructions,
 * shown in the footer on EVERY page of the matching brand × country.
 *
 * Consumer-protection rules require the operator's identity, the price and
 * how to cancel to be visible without digging into /terms. Values are the
 * market's legal text and stay in the market language whatever UI locale is
 * active; only the field labels come from i18n (`footer.operator.*`).
 *
 * To add a market, add a `<brand>.<COUNTRY>` entry. A brand × country with no
 * entry shows nothing extra in the footer.
 */
export const OPERATOR_INFO = {
  football2: {
    CZ: {
      company:      'DNA Mobile Content Ltd',
      address:      '168, Triq San Kristofru, Valletta VLT 1467, Malta',
      registration: 'C 110955',
      vat:          'MT31824004',
      email:        'czgp@cc-sms.com',
      phone:        '211153681',
      price:        '99 Kč/týden včetně DPH',
      cancellation: 'SMS ve tvaru STOP GOAL na číslo 90355',
    },
  },
}

export function getOperatorInfo(brand, country) {
  return OPERATOR_INFO[brand]?.[country] || null
}

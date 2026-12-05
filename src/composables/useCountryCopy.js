import { useI18n } from 'vue-i18n'
import { getCountryKey } from '@/config/brand'

// Per-country copy on top of the brand copy. For a key prefix like 'hero.f2',
// `ct('headline1')` returns `hero.f2.country.<COUNTRY>.headline1` when that
// key exists (e.g. IQ in src/brands/football2/i18n/locales/{en,ar}.json) and
// falls back to `hero.f2.headline1` otherwise. Country keys only need to live
// in the languages that country offers.
export function useCountryCopy(prefix) {
  const { t, te } = useI18n()
  const country = getCountryKey()
  return function ct(key, params) {
    const specific = `${prefix}.country.${country}.${key}`
    return te(specific) ? t(specific, params || {}) : t(`${prefix}.${key}`, params || {})
  }
}

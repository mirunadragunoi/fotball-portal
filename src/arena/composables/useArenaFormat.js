import { useI18n } from 'vue-i18n'

const BCP47 = { en: 'en-GB', ro: 'ro-RO', cz: 'cs-CZ', sk: 'sk-SK', pl: 'pl-PL', fr: 'fr-FR' }

export function useArenaFormat() {
  const { locale } = useI18n()
  const tag = () => BCP47[locale.value] || 'en-GB'
  function date(iso) {
    if (!iso) return ''
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ''
    return new Intl.DateTimeFormat(tag(), { day: 'numeric', month: 'long', year: 'numeric' }).format(d)
  }
  function num(n) {
    if (n === null || n === undefined) return ''
    return new Intl.NumberFormat(tag()).format(n)
  }
  return { date, num }
}

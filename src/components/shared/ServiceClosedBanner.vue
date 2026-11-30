<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useBrandStore } from '@/stores/brand'
import { getCountryKey } from '@/config/brand'
import { getServiceNotice } from '@/config/serviceNotices'

// Permanent (non-dismissible) notice for markets whose subscription service
// was discontinued. Renders nothing elsewhere. See config/serviceNotices.js.

const { t, locale } = useI18n()
const brandStore = useBrandStore()

const notice = computed(() => getServiceNotice(brandStore.activeBrand, getCountryKey()))

const BCP47 = { en: 'en-GB', cz: 'cs-CZ', sk: 'sk-SK', pl: 'pl-PL', ro: 'ro-RO', fr: 'fr-FR' }

// Parse YYYY-MM-DD as a local calendar date (no UTC shift).
function formatDate(iso) {
  const [y, m, d] = String(iso).split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(BCP47[locale.value] || locale.value, {
    day: 'numeric', month: 'long', year: 'numeric',
  })
}

const brandName = computed(() => brandStore.config?.displayName || '')
</script>

<template>
  <section v-if="notice" class="scb" role="region" :aria-label="t('serviceNotice.title')">
    <div class="scb__inner">
      <h2 class="scb__title">{{ t('serviceNotice.title') }}</h2>
      <p class="scb__line">{{ t('serviceNotice.stopped', { brand: brandName, date: formatDate(notice.stoppedOn) }) }}</p>
      <p class="scb__line">{{ t('serviceNotice.noNew') }}</p>
      <p class="scb__line">{{ t('serviceNotice.access', { date: formatDate(notice.accessUntil) }) }}</p>
      <p class="scb__line">
        {{ t('serviceNotice.support') }}
        <a :href="`mailto:${notice.supportEmail}`" class="scb__link">{{ notice.supportEmail }}</a>
      </p>
    </div>
  </section>
</template>

<style scoped>
.scb {
  padding: 16px var(--content-padding) 0;
}

.scb__inner {
  max-width: var(--max-content-width);
  margin-inline: auto;
  padding: 16px 20px;
  border-radius: var(--radius-card);
  border: 1px solid var(--color-accent);
  border-left-width: 6px;
  background: var(--color-surface);
  color: var(--color-text);
  font-family: var(--font-body);
  font-size: 14px;
  line-height: 1.55;
}

.scb__title {
  margin: 0 0 6px;
  font-family: var(--font-heading);
  font-size: 16px;
  font-weight: 800;
}

.scb__line { margin: 0; }

.scb__link {
  color: inherit;
  font-weight: 700;
  text-decoration: underline;
}
</style>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import { useBrandStore } from '@/stores/brand'
import { getCompetitionsForBrand, COMPETITION_TIER_ORDER } from '@/config/europeanCompetitions'
import CompetitionCard from '@/components/shared/CompetitionCard.vue'

const { t } = useI18n()
const brandStore = useBrandStore()

// The most important entry points: UEFA club cups + top 5 leagues + the
// brand's local league(s). All static config — no API call.
// Entries flagged `top: true` join them (IQ: Iraqi, Saudi, Qatari, Egyptian
// leagues + the Asian Champions League), ordered by COMPETITION_TIER_ORDER.
const TOP_TIERS = ['european-cup', 'top5', 'local']
const tierIndex = (c) => COMPETITION_TIER_ORDER.indexOf(c.tier)
const competitions = computed(() =>
  getCompetitionsForBrand(brandStore.activeBrand)
    .filter((c) => TOP_TIERS.includes(c.tier) || c.top)
    .sort((a, b) => tierIndex(a) - tierIndex(b)),
)
</script>

<template>
  <section class="top-comps" aria-labelledby="top-comps-heading">
    <div class="top-comps__inner">
      <div class="top-comps__head">
        <h2 id="top-comps-heading" class="top-comps__title">{{ t('home.topCompetitions') }}</h2>
        <RouterLink to="/competitions" class="top-comps__all">
          {{ t('home.viewAllCompetitions') }} <span class="rtl-flip" aria-hidden="true">→</span>
        </RouterLink>
      </div>

      <div class="top-comps__grid">
        <CompetitionCard
          v-for="comp in competitions"
          :key="comp.id"
          :competition="comp"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.top-comps {
  padding: 40px var(--content-padding) 0;
}

.top-comps__inner {
  max-width: var(--max-content-width);
  margin-inline: auto;
}

.top-comps__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.top-comps__title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 24px;
  font-weight: 800;
  color: var(--color-text);
}

.top-comps__all {
  color: var(--color-primary);
  font-size: 14px;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
}

.top-comps__all:hover {
  text-decoration: underline;
}

.top-comps__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 14px;
}

@media (max-width: 767px) {
  .top-comps {
    padding: 24px 16px 0;
  }
  .top-comps__grid {
    /* minmax(0, …): plain 1fr has an auto minimum, so long nowrap names
       widened the columns past the screen (sideways scroll on mobile). */
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
}
</style>

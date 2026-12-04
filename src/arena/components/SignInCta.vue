<script setup>
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuth } from '@/composables/useAuth'

const props = defineProps({
  label: { type: String, default: '' },
  redirect: { type: String, default: '' },
  ghost: { type: Boolean, default: false },
})
const { t } = useI18n()
const route = useRoute()
const { goToLogin } = useAuth()
</script>

<template>
  <button
    type="button"
    class="arena-btn"
    :class="{ 'arena-btn--ghost': ghost }"
    @click="goToLogin(props.redirect || route.fullPath)"
  >
    {{ label || t('arena.cta.signIn') }}
  </button>
</template>

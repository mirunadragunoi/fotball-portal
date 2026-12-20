<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseButton from '@/components/shared/BaseButton.vue'

const { t, te } = useI18n()

// The question and answers are in the QUIZ language (contentLang / contentDir,
// from the API response), which may differ from the page language. Badges,
// feedback and the button are page chrome and follow the page direction.
const props = defineProps({
  question: { type: Object, required: true },
  selectedId: { type: Number, default: null },
  answered: { type: Boolean, default: false },
  isCorrect: { type: Boolean, default: false },
  contentLang: { type: String, default: null },
  contentDir: { type: String, default: 'ltr' },
})

const emit = defineEmits(['select', 'next'])

function labelFor(group, key) {
  if (!key) return ''
  return te(`trivia.${group}.${key}`) ? t(`trivia.${group}.${key}`) : ''
}

const difficultyLabel = computed(() => labelFor('difficulty', props.question.difficulty))
const topicLabel = computed(() => labelFor('topic', props.question.topic))

// Option markers in the quiz's own script (Arabic quizzes: أ ب ج د).
const OPTION_LETTERS = {
  ar: ['أ', 'ب', 'ج', 'د'],
}
function optionLetter(index) {
  if (props.question.type === 'boolean') return ''
  const set = OPTION_LETTERS[props.contentLang]
  return set?.[index] ?? String.fromCharCode(65 + index)
}

function optionClass(answer) {
  if (!props.answered) return ''
  if (answer.id === props.question.correctAnswerId) return 'trivia-option--correct'
  if (answer.id === props.selectedId) return 'trivia-option--wrong'
  return 'trivia-option--dim'
}
</script>

<template>
  <div class="trivia-question">
    <div class="trivia-question__badges">
      <span v-if="topicLabel" class="trivia-question__badge">{{ topicLabel }}</span>
      <span v-if="difficultyLabel" class="trivia-question__badge trivia-question__badge--muted">{{ difficultyLabel }}</span>
    </div>

    <div class="trivia-question__content" :lang="contentLang || undefined" :dir="contentDir">
      <h2 class="trivia-question__text" id="trivia-question-heading">{{ question.question }}</h2>

      <ul class="trivia-question__options" role="list" aria-labelledby="trivia-question-heading">
        <li v-for="(answer, index) in question.answers" :key="answer.id">
          <button
            type="button"
            class="trivia-option"
            :class="optionClass(answer)"
            :disabled="answered"
            :aria-pressed="selectedId === answer.id"
            @click="emit('select', answer.id)"
          >
            <span class="trivia-option__letter" aria-hidden="true">{{ optionLetter(index) }}</span>
            <span class="trivia-option__text">{{ answer.text }}</span>
          </button>
        </li>
      </ul>
    </div>

    <div v-if="answered" class="trivia-question__footer">
      <p
        class="trivia-question__feedback"
        :class="isCorrect ? 'trivia-question__feedback--ok' : 'trivia-question__feedback--bad'"
        role="status"
      >
        <slot name="feedback" />
      </p>
      <BaseButton variant="primary" size="md" @click="emit('next')">
        <slot name="next-label" />
      </BaseButton>
    </div>
  </div>
</template>

<style scoped>
.trivia-question {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.trivia-question__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.trivia-question__badge {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 4px 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-primary) 18%, transparent);
  color: var(--color-primary);
}

.trivia-question__badge--muted {
  background: color-mix(in srgb, var(--color-text) 10%, transparent);
  color: var(--color-text-secondary);
}

.trivia-question__content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.trivia-question__text {
  font-family: var(--font-heading);
  font-size: clamp(22px, 4vw, 32px);
  font-weight: 700;
  line-height: 1.2;
  color: var(--color-text);
  margin: 0;
}

.trivia-question__options {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.trivia-option {
  width: 100%;
  min-height: 52px;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  border-radius: var(--radius-card);
  border: 2px solid var(--color-line);
  background: var(--color-surface);
  color: var(--color-text);
  font-family: var(--font-body);
  font-size: 15px;
  text-align: start;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease, transform 0.1s ease;
}

.trivia-option:hover:not(:disabled) {
  border-color: var(--color-primary);
  transform: translateY(-1px);
}

.trivia-option:disabled {
  cursor: default;
}

.trivia-option__letter:empty {
  display: none;
}

.trivia-option__letter {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  font-weight: 800;
  font-size: 13px;
  background: color-mix(in srgb, var(--color-text) 8%, transparent);
}

.trivia-option--correct {
  border-color: var(--color-primary);
  background: color-mix(in srgb, var(--color-primary) 12%, var(--color-surface));
}

.trivia-option--wrong {
  border-color: var(--color-red, #e53935);
  background: color-mix(in srgb, var(--color-red, #e53935) 10%, var(--color-surface));
}

.trivia-option--dim {
  opacity: 0.55;
}

.trivia-question__footer {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  padding-top: 8px;
}

.trivia-question__feedback {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.trivia-question__feedback--ok {
  color: var(--color-primary);
}

.trivia-question__feedback--bad {
  color: var(--color-red, #e53935);
}
</style>

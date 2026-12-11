<script setup lang="ts">
import type { SelectedVerseAction } from '~/types/bible/selectedVerseAction.type'

defineProps<{
  actions: SelectedVerseAction[]
  copySuccess?: boolean
}>()

const emit = defineEmits<{
  'open-view': [component: Component]
}>()

const handleClick = (action: SelectedVerseAction) => {
  if ('action' in action && action.action) {
    action.action()
    return
  }

  if ('component' in action && action.component) {
    emit('open-view', action.component)
  }
}

const isCopyAction = (action: SelectedVerseAction) => action.icon === 'copy'

</script>

<template>
  <div class="flex flex-wrap gap-2">
    <button
      v-for="(action, index) in actions"
      :key="`${action.icon}-${index}`"
      type="button"
      class="btn h-10 gap-2 rounded-control border-0 px-3.5 text-sm font-semibold"
      :class="copySuccess && isCopyAction(action) ? 'bg-success text-success-content' : 'bg-base-200 hover:bg-base-300'"
      @click="handleClick(action)"
    >
      <Icon :icon="copySuccess && isCopyAction(action) ? 'check' : action.icon" :size="18" />
      {{ copySuccess && isCopyAction(action) ? 'Copiado' : action.label }}
    </button>
  </div>
</template>

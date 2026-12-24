<script setup lang="ts">
import { thickenIconStroke } from '~/utils/icon'

defineProps<{
  icon: keyof typeof ICON_MAP
  size?: number
}>()

const ICON_MAP = {
  circle_question: 'lucide:circle-question-mark',
  book_open: 'lucide:book-open-text',
  book: 'lucide:book',
  swap_horiz: 'lucide:repeat',

  document: 'lucide:file-text',
  clock: 'lucide:clock',
  edit: 'lucide:pencil',
  help: 'lucide:circle-question-mark',
  palette: 'lucide:palette',
  broom: 'mdi:broom',
  share: 'lucide:share-2',

  menu: 'bibleasy:menu',
  home: 'lucide:home',
  user: 'lucide:user',
  book_marked: 'lucide:book-marked',
  check: 'lucide:check',
  chevron_left: 'lucide:chevron-left',
  chevron_right: 'lucide:chevron-right',
  chevron_down: 'lucide:chevron-down',
  chevron_up: 'lucide:chevron-up',
  globe: 'lucide:globe',
  search: 'lucide:search',
  close: 'lucide:x',
  keyboard: 'lucide:keyboard',
  rocket: 'lucide:rocket',
  bookmark: 'lucide:bookmark',
  compare: 'lucide:git-compare',
  copy: 'lucide:copy',
  download: 'lucide:download',
  image: 'lucide:image',
  info: 'lucide:info',
  file_text: 'lucide:file-text',
  fullscreen: 'lucide:maximize',
  fullscreen_exit: 'lucide:minimize',
  zoom_in: 'lucide:zoom-in',
  zoom_out: 'lucide:zoom-out',
  more_horizontal: 'lucide:ellipsis',
  sparkles: 'lucide:sparkles',
  zap: 'lucide:zap',
  smartphone: 'lucide:smartphone',
  star: 'lucide:star',
  trending_up: 'lucide:trending-up',
  arrow_right: 'lucide:arrow-right',
  heart: 'lucide:heart',
  message_circle: 'lucide:message-circle',
  bug: 'lucide:bug',
  lightbulb: 'lucide:lightbulb',
  attachment: 'lucide:paperclip',
  list_filter: 'lucide:list-filter',
  line_height_decrease: 'lucide:fold-vertical',
  line_height_increase: 'lucide:unfold-vertical',
  reset: 'lucide:rotate-ccw',

  history: 'tabler:history',
  letter_case: 'tabler:letter-case',

  github: 'simple-icons:github',
  linkedin: 'simple-icons:linkedin',
} as const

</script>

<template>
  <NuxtIcon :name="ICON_MAP[icon]" :size="size" :customize="thickenIconStroke" />
</template>
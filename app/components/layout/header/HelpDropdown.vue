<script setup lang="ts">
import { usePopoverCloseWatcher } from '~/composables/usePopoverCloseWatcher'

const popover = ref()
const isOpen = ref(false)

usePopoverCloseWatcher({
  isOpen: () => isOpen.value,
  onClose: () => popover.value.hide(),
})

const supportModal = useSupportModal()

const toggle = (event: Event) => {
  popover.value.toggle(event)
}

const openSupport = () => {
  popover.value.hide()
  supportModal.open()
}

defineExpose({ toggle })
</script>

<template>
  <div>
    <Popover ref="popover" @show="isOpen = true" @hide="isOpen = false">
      <div class="w-80 space-y-1.5 text-base-content">
        <button
          type="button"
          class="group flex items-start gap-3 p-3 rounded-group hover:bg-base-300 cursor-pointer transition-colors w-full text-left"
          @click="openSupport"
        >
          <div class="flex size-10 shrink-0 items-center justify-center rounded-control bg-base-300 text-primary leading-none transition-colors group-hover:bg-base-100 [&_svg]:block">
            <Icon icon="message_circle" :size="18" class="text-primary" />
          </div>
          <div class="min-w-0">
            <span class="font-bold text-sm">Enviar Feedback</span>
            <p class="text-xs text-base-content/60 mt-0.5 leading-relaxed">
              Reporte bugs, sugira melhorias ou peça ajuda diretamente para nossa equipe.
            </p>
          </div>
        </button>
        <RouterLink
          to="/help"
          class="group flex items-start gap-3 p-3 rounded-group hover:bg-base-300 cursor-pointer transition-colors"
          @click="popover.hide()"
        >
          <div class="flex size-10 shrink-0 items-center justify-center rounded-control bg-base-300 text-primary leading-none transition-colors group-hover:bg-base-100 [&_svg]:block">
            <Icon icon="circle_question" :size="18" class="text-primary" />
          </div>
          <div class="min-w-0">
            <span class="font-bold text-sm">Central de Ajuda</span>
            <p class="text-xs text-base-content/60 mt-0.5 leading-relaxed">
              Perguntas frequentes, guias e tutoriais sobre o uso da plataforma.
            </p>
          </div>
        </RouterLink>
        <RouterLink
          to="/help/contribute"
          class="group flex items-start gap-3 p-3 rounded-group hover:bg-base-300 cursor-pointer transition-colors"
          @click="popover.hide()"
        >
          <div class="flex size-10 shrink-0 items-center justify-center rounded-control bg-base-300 text-primary leading-none transition-colors group-hover:bg-base-100 [&_svg]:block">
            <Icon icon="heart" :size="18" class="text-primary" />
          </div>
          <div class="min-w-0">
            <span class="font-bold text-sm">Como contribuir</span>
            <p class="text-xs text-base-content/60 mt-0.5 leading-relaxed">
              Veja como ajudar a melhorar o Bibleasy.
            </p>
          </div>
        </RouterLink>
      </div>
    </Popover>
  </div>
</template>

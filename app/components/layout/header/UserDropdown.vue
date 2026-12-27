<script setup lang="ts">
import { ref } from 'vue';
import { usePopoverCloseWatcher } from '~/composables/usePopoverCloseWatcher'

const popover = ref()
const isOpen = ref(false)

usePopoverCloseWatcher({
  isOpen: () => isOpen.value,
  onClose: () => popover.value.hide(),
})

const toggle = (event: Event) => {
  popover.value.toggle(event)
}

defineExpose({
  toggle,
})
</script>

<template>
  <Popover ref="popover" @show="isOpen = true" @hide="isOpen = false">
    <div class="w-72 sm:w-80 p-5">
      <div class="flex flex-col items-center gap-3 mb-5">
        <div class="rounded-group p-4 bg-base-300 flex items-center justify-center aspect-square">
          <Icon icon="user" :size="32" class="text-primary" />
        </div>
        <div class="text-center">
          <p class="font-semibold text-base text-base-content">
            Usuário
          </p>
          <p class="text-sm text-base-content/60 mt-0.5">
            Convidado
          </p>
        </div>
      </div>

      <div class="space-y-3">
        <div class="flex items-start gap-3 p-4 rounded-group bg-base-100">
          <div class="rounded-control p-2 bg-base-300 flex-shrink-0 mt-0.5 flex items-center justify-center aspect-square">
            <Icon icon="info" :size="18" class="text-primary" />
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-semibold text-base-content mb-1.5">
              Login em breve
            </p>
            <p class="text-xs text-base-content/70 leading-relaxed">
              O sistema de autenticação ainda será desenvolvido. Em breve você poderá fazer login e personalizar sua experiência de leitura.
            </p>
          </div>
        </div>
      </div>
    </div>
  </Popover>
</template>


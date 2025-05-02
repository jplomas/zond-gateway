<template>
  <div class="fixed top-4 right-4 z-[99999] flex flex-col gap-2 min-w-[300px] max-w-[500px]">
    <Message
      v-for="msg in toastStore.messages"
      :key="msg.id"
      :show="true"
      :message="msg.message"
      :type="msg.type"
      @close="toastStore.removeToast(msg.id)"
    />
  </div>
</template>

<script setup lang="ts">
import { useToastStore } from '@/stores/toast'
import Message from '@/components/Message.vue'

const toastStore = useToastStore()
</script> 
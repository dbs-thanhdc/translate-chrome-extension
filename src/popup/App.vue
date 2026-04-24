<template>
  <div class="min-h-screen bg-gray-950 text-gray-100 p-4 font-mono">
    <!-- Header -->
    <div class="flex items-center gap-3 mb-6 pb-4 border-b border-gray-800">
      <div class="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center text-sm font-bold">
        翻
      </div>
      <div>
        <h1 class="text-sm font-semibold text-white tracking-wide">i18n Translate</h1>
        <p class="text-xs text-gray-500">JP → VI interceptor</p>
      </div>
    </div>

    <!-- Config list -->
    <ConfigList
      :configs="configs"
      @update="handleUpdate"
      @delete="handleDelete"
    />

    <!-- Divider -->
    <div class="my-4 border-t border-gray-800" />

    <!-- Add new -->
    <AddConfigForm @add="handleAdd" />

    <!-- Toast -->
    <Transition name="toast">
      <div
        v-if="toast"
        class="fixed bottom-4 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-xs px-4 py-2 rounded-full shadow-lg"
      >
        {{ toast }}
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import type { DomainConfig } from '../types';
import ConfigList from './components/ConfigList.vue';
import AddConfigForm from './components/AddConfigForm.vue';

const configs = ref<DomainConfig[]>([]);
const toast = ref<string | null>(null);

function showToast(msg: string) {
  toast.value = msg;
  setTimeout(() => (toast.value = null), 2000);
}

async function loadConfigs() {
  const res = await chrome.runtime.sendMessage({ type: 'GET_ALL_CONFIGS' });
  if (res.success) configs.value = res.data;
}

async function handleAdd(config: DomainConfig) {
  await chrome.runtime.sendMessage({ type: 'SAVE_CONFIG', payload: config });
  await loadConfigs();
  showToast(`✓ Đã thêm ${config.domain}`);
}

async function handleUpdate(config: DomainConfig) {
  await chrome.runtime.sendMessage({ type: 'SAVE_CONFIG', payload: config });
  await loadConfigs();
  showToast('✓ Đã lưu');
}

async function handleDelete(domain: string) {
  await chrome.runtime.sendMessage({ type: 'DELETE_CONFIG', domain });
  await loadConfigs();
  showToast(`✓ Đã xóa ${domain}`);
}

onMounted(loadConfigs);
</script>

<style scoped>
.toast-enter-active, .toast-leave-active { transition: opacity 0.3s, transform 0.3s; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateX(-50%) translateY(8px); }
</style>

<template>
  <div class="space-y-3">
    <p class="text-xs text-gray-500 font-semibold uppercase tracking-wider">Thêm domain mới</p>

    <div>
      <label class="text-xs text-gray-500 mb-1 block">Domain</label>
      <input
        v-model="form.domain"
        class="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-indigo-500 transition-colors"
        placeholder="app.example.com"
      />
    </div>

    <div>
      <label class="text-xs text-gray-500 mb-1 block">JP URL <span class="text-gray-600">(tuỳ chọn)</span></label>
      <input
        v-model="form.jpUrl"
        class="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-indigo-500 transition-colors"
        placeholder="/assets/i18n/jp.json"
      />
    </div>

    <div>
      <label class="text-xs text-gray-500 mb-1 block">
        vi.json
        <span v-if="viData" class="text-emerald-400 ml-1">✓ {{ fileName }}</span>
      </label>
      <label
        class="flex items-center gap-2 cursor-pointer bg-gray-900 border border-dashed border-gray-700 hover:border-indigo-500 rounded-lg px-3 py-2 transition-colors"
      >
        <svg class="w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
        </svg>
        <span class="text-xs text-gray-500">{{ viData ? 'Chọn lại' : 'Upload vi.json' }}</span>
        <input type="file" accept=".json" class="hidden" @change="handleFileUpload" />
      </label>
    </div>

    <button
      @click="handleAdd"
      :disabled="!canSubmit"
      :class="[
        'w-full py-2 rounded-lg text-xs font-semibold transition-all duration-200',
        canSubmit
          ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
          : 'bg-gray-800 text-gray-600 cursor-not-allowed'
      ]"
    >
      + Thêm domain
    </button>

    <p v-if="error" class="text-xs text-red-400">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import type { DomainConfig } from '../../types';

const emit = defineEmits<{ add: [config: DomainConfig] }>();

const form = ref({ domain: '', jpUrl: '/assets/i18n/jp.json' });
const viData = ref<Record<string, unknown> | null>(null);
const fileName = ref('');
const error = ref('');

const canSubmit = computed(() => form.value.domain.trim() !== '' && viData.value !== null);

function handleFileUpload(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  fileName.value = file.name;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      viData.value = JSON.parse(e.target?.result as string);
      error.value = '';
    } catch {
      error.value = 'File JSON không hợp lệ';
      viData.value = null;
    }
  };
  reader.readAsText(file);
}

function handleAdd() {
  if (!canSubmit.value || !viData.value) return;

  const domain = form.value.domain.trim().replace(/^https?:\/\//, '').replace(/\/$/, '');

  emit('add', {
    domain,
    jpUrl: form.value.jpUrl || '/assets/i18n/jp.json',
    viData: viData.value,
    enabled: true,
    missingKeys: [],
  });

  // Reset
  form.value = { domain: '', jpUrl: '/assets/i18n/jp.json' };
  viData.value = null;
  fileName.value = '';
}
</script>

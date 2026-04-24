<template>
  <div class="bg-gray-900 rounded-xl border border-gray-800 p-3 space-y-3">
    <!-- Header row -->
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-2 min-w-0">
        <span
          :class="['w-2 h-2 rounded-full flex-shrink-0', local.enabled ? 'bg-emerald-400' : 'bg-gray-600']"
        />
        <span class="text-xs font-semibold text-white truncate">{{ local.domain }}</span>
      </div>
      <div class="flex items-center gap-2 flex-shrink-0">
        <!-- Toggle -->
        <button
          @click="toggleEnabled"
          :class="[
            'relative w-10 h-5 rounded-full transition-colors duration-200',
            local.enabled ? 'bg-indigo-500' : 'bg-gray-700'
          ]"
        >
          <span
            :class="[
              'absolute left-0 top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200',
              local.enabled ? 'translate-x-5' : 'translate-x-0.5'
            ]"
          />
        </button>
        <!-- Delete -->
        <button
          @click="$emit('delete', local.domain)"
          class="text-gray-600 hover:text-red-400 transition-colors p-1"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- JP URL -->
    <div>
      <label class="text-xs text-gray-500 mb-1 block">JP URL</label>
      <input
        v-model="local.jpUrl"
        @change="save"
        class="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-indigo-500 transition-colors"
        placeholder="/assets/i18n/jp.json"
      />
    </div>

    <!-- Upload vi.json -->
    <div>
      <label class="text-xs text-gray-500 mb-1 block">
        vi.json
        <span v-if="hasViData" class="text-emerald-400 ml-1">✓ đã upload</span>
      </label>
      <label
        class="flex items-center gap-2 cursor-pointer bg-gray-800 border border-dashed border-gray-700 hover:border-indigo-500 rounded-lg px-3 py-2 transition-colors"
      >
        <svg class="w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
        </svg>
        <span class="text-xs text-gray-500">{{ uploadLabel }}</span>
        <input type="file" accept=".json" class="hidden" @change="handleFileUpload" />
      </label>
    </div>

    <!-- Missing keys -->
    <div v-if="local.missingKeys.length > 0">
      <details class="group">
        <summary class="text-xs text-yellow-500 cursor-pointer select-none">
          ⚠ {{ local.missingKeys.length }} missing keys
        </summary>
        <div class="mt-1 max-h-20 overflow-y-auto bg-gray-800 rounded p-2">
          <p
            v-for="key in local.missingKeys"
            :key="key"
            class="text-xs text-gray-400 font-mono"
          >{{ key }}</p>
        </div>
      </details>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import type { DomainConfig } from '../../types';

const props = defineProps<{ config: DomainConfig }>();
const emit = defineEmits<{
  update: [config: DomainConfig];
  delete: [domain: string];
}>();

const local = ref<DomainConfig>({ ...props.config });

const hasViData = computed(() => Object.keys(local.value.viData).length > 0);
const uploadLabel = computed(() =>
  hasViData.value ? 'Chọn file mới để thay thế' : 'Chọn file vi.json'
);

function toggleEnabled() {
  local.value.enabled = !local.value.enabled;
  save();
}

function save() {
  emit('update', { ...local.value });
}

function handleFileUpload(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      local.value.viData = JSON.parse(e.target?.result as string);
      local.value.missingKeys = []; // reset on new upload
      save();
    } catch {
      alert('File JSON không hợp lệ');
    }
  };
  reader.readAsText(file);
}
</script>

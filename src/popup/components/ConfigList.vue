<template>
  <div class="space-y-2">
    <p v-if="configs.length === 0" class="text-xs text-gray-600 text-center py-6">
      Chưa có domain nào. Thêm mới bên dưới.
    </p>
    <ConfigItem
      v-for="config in configs"
      :key="config.domain"
      :config="config"
      @update="$emit('update', $event)"
      @delete="$emit('delete', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import type { DomainConfig } from '../../types';
import ConfigItem from './ConfigItem.vue';

defineProps<{ configs: DomainConfig[] }>();
defineEmits<{
  update: [config: DomainConfig];
  delete: [domain: string];
}>();
</script>

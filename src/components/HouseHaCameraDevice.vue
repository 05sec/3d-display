<script setup lang="ts">
import HouseMarkerAnchorDevice from './HouseMarkerAnchorDevice.vue';
import HouseHaCameraDevicePanel from './HouseHaCameraDevicePanel.vue';

const props = defineProps<{
  deviceId: string;
  entityId: string;
  name: string;
  localX: number;
  localY: number;
  localZ: number;
  active: boolean;
}>();

const emit = defineEmits<{
  (e: 'toggle', markerId: string): void;
}>();
</script>

<template>
  <HouseMarkerAnchorDevice
    :marker-id="props.deviceId"
    :name="props.name"
    :local-x="props.localX"
    :local-y="props.localY"
    :local-z="props.localZ"
    :clickable="true"
    :online="true"
    :active="props.active"
    @toggle="emit('toggle', $event)"
  >
    <template #card>
      <HouseHaCameraDevicePanel
        :entity-id="props.entityId"
        :display-name="props.name"
        :active="props.active"
      />
    </template>
  </HouseMarkerAnchorDevice>
</template>

<template>
  <div
    class="m-menu-item"
    :class="{ 'is-active': isActive }"
    @click="handleClick"
  >
    <slot></slot>
  </div>
</template>

<script setup>
import { computed, inject } from "vue";
const props = defineProps({
  index: {
    type: [String, Number],
    required: true,
  },
  active: {
    type: Boolean,
    default: undefined,
  },
});
const emit = defineEmits(["click"]);
const updateActive = inject("updateActive");
const activeIndex = inject("activeIndex");
const isActive = computed(() => props.active ?? props.index === activeIndex?.value);

const handleClick = (event) => {
  updateActive?.(props.index);
  emit("click", event);
};
</script>

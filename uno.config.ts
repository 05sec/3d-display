import { defineConfig, presetUno } from 'unocss';

/**
 * UnoCSS：大屏 marker / 弹卡 的自定义动画 keyframes（与原先 scoped 样式一致）
 */
export default defineConfig({
  presets: [presetUno()],
  preflights: [
    {
      getCSS: () => `
@keyframes house-pulse-outer {
  from { transform: translate(-50%, -50%) scale(1); opacity: 1; }
  to { transform: translate(-50%, -50%) scale(1.3); opacity: 0.55; }
}
@keyframes house-pulse-inner {
  from { transform: translate(-50%, -50%) scale(1); }
  to { transform: translate(-50%, -50%) scale(1.15); }
}
@keyframes house-line-h-grow {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}
@keyframes house-line-v-grow {
  from { transform: scaleY(0); }
  to { transform: scaleY(1); }
}
@keyframes house-box-reveal {
  from { opacity: 0; transform: scale(0.85); }
  to { opacity: 1; transform: scale(1); }
}
`,
    },
  ],
  theme: {
    keyframes: {},
  },
});

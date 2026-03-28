<script setup lang="ts">
import {onBeforeUnmount, onMounted, reactive, ref, shallowRef} from "vue"
import autofit from "autofit.js";
import gsap from "gsap";
import {HouseAssets, HouseScreen} from "./model/house.js";
import DataPanel from "./components/DataPanel.vue";
import mHeader from "./components/mHeader/index.vue";
import mMenu from "./components/mMenu/index.vue";
import mMenuItem from "./components/mMenuItem/index.vue";
import emitter from "./utils/emitter.js";
import { getStatisticForScreen } from "./api";

const activeCanvasScreen = shallowRef<HouseScreen | null>(null);
const assets = shallowRef<HouseAssets | null>(null)
const state = reactive({
  progress: 0,
  showDataPanels: true, // 控制侧边数据面板显示
  /** 与 HouseScreen._rotationPaused 同步：true 表示当前未旋转，按钮显示「播放动画」 */
  rotationPaused: false,
  statistics: {
    agentCount: 0,
    onlineAgentCount: 0,
    innerNetDeviceCount: 0,
    micRecordCount: 0,
    photoCount: 0,
  } as {
    agentCount: number;
    onlineAgentCount: number;
    innerNetDeviceCount: number;
    micRecordCount: number;
    photoCount: number;
  }
})

const pageElement = ref<HTMLElement | null>(null);

const handleFullscreenChange = () => {
  const el = pageElement.value;
  const isFullscreen = !!el && document.fullscreenElement === el;
  activeCanvasScreen.value?.setFullscreenMode?.(isFullscreen);
};

// 时间数据
const currentTime = ref('')
const currentDate = ref('')

// 时间更新函数
const updateTime = () => {
  const now = new Date()
  currentTime.value = now.toLocaleTimeString('zh-CN', { 
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
  currentDate.value = now.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}

let timeInterval: number | null = null

const onHouseRotationPaused = (paused: boolean) => {
  state.rotationPaused = paused;
};

onMounted(async () => {
    pageElement.value = document.getElementById('large-screen');
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    // 自动适配
    autofit.init({
      dh: 1080,
      dw: 1920,
      el: "#large-screen",
      resize: true,
    })
    
    // 初始化时间
    updateTime()
    timeInterval = setInterval(updateTime, 1000)
    
    initScene()
    await hideLoading()

    // 获取统计信息
    try {
      const statistics = await getStatisticForScreen();
      state.statistics = {
        agentCount: statistics.agentCount || 0,
        onlineAgentCount: statistics.onlineAgentCount || 0,
        innerNetDeviceCount: statistics.innerNetDeviceCount || 0,
        micRecordCount: statistics.micRecordCount || 0,
        photoCount: statistics.photoCount || 0,
      };
      console.log('统计数据加载成功:', state.statistics);
    } catch (error) {
      console.error('获取统计数据失败:', error);
    }
    
    // 监听数据面板显示/隐藏事件
    emitter.$on('hideDataPanels', () => {
      state.showDataPanels = false;
    });
    
    emitter.$on('showDataPanels', () => {
      state.showDataPanels = true;
    });

    emitter.$on('houseRotationPaused', onHouseRotationPaused);
})

async function hideLoading() {
  return new Promise((resolve) => {
    let tl = gsap.timeline()
    tl.to(".loading-text span", {
      y: "200%",
      opacity: 0,
      ease: "power4.inOut",
      duration: 1.2,
      stagger: 0.2,
    })
    tl.to(
        ".loading",
        {
          opacity: 0,
          ease: "power4.inOut",
          onComplete: () => {
            resolve(undefined)
          }
        },
        "-=1"
    )
  })
}

function loadScreen(assets: HouseAssets) {
  const canvas = document.querySelector('#canvas-screen') as HTMLCanvasElement;
  if (!canvas) {
    console.error('Canvas element not found: #canvas-screen');
    return;
  }
  activeCanvasScreen.value = new HouseScreen(canvas, assets, {}, {});
  state.rotationPaused = activeCanvasScreen.value.isRotationPaused();
}

async function play() {
  activeCanvasScreen.value?.time.resume();
  activeCanvasScreen.value?.animateTl.timeScale(1);
  activeCanvasScreen.value?.animateTl.play();
}

// 初始化加载资源
function initAssets(onLoadCallback?: () => void) {
  const canvas = document.querySelector('#canvas-screen') as HTMLCanvasElement;
  if (!canvas) {
    console.error('Canvas element not found in initAssets: #canvas-screen');
    return;
  }

  assets.value = new HouseAssets();
  // 资源加载进度
  let params = {
    progress: 0,
  }
  assets.value.instance.on("onProgress", (_path: string, itemsLoaded: number, itemsTotal: number) => {
    let p = Math.floor((itemsLoaded / itemsTotal) * 100)
    gsap.to(params, {
      progress: p,
      onUpdate: () => {
        state.progress = Math.floor(params.progress)
      },
    })
  })
  // 资源加载完成
  assets.value.instance.on("onLoad", () => {
    onLoadCallback && onLoadCallback()
  })
}


function releaseThreeJsResources() {
  if (activeCanvasScreen.value) {
    if (activeCanvasScreen.value.animateTl) {
      activeCanvasScreen.value.animateTl.kill();
    }
    activeCanvasScreen.value.destroy();
    activeCanvasScreen.value = null;
  }

  if (assets.value) {
    assets.value.instance.destroy();
    assets.value = null;
  }
}

function toggleRotationAnimation() {
  const screen = activeCanvasScreen.value;
  if (!screen) return;
  state.rotationPaused = screen.toggleRotationPaused();
}

function setShowDataPanels (){
  state.showDataPanels = !state.showDataPanels
}

function initScene() {
  // 初始化资源
  initAssets(async () => {
    // 加载场景
    if (assets.value) {
      loadScreen(assets.value)
    }
    await play()
  })
}

onBeforeUnmount(()=>{
    releaseThreeJsResources()

    document.removeEventListener('fullscreenchange', handleFullscreenChange);
    activeCanvasScreen.value?.setFullscreenMode?.(false);

    // 清理时间定时器
    if (timeInterval) {
      clearInterval(timeInterval)
    }
    
    // 清理事件监听
    emitter.$off('hideDataPanels');
    emitter.$off('showDataPanels');
    emitter.$off('houseRotationPaused', onHouseRotationPaused);
})
</script>

<template>
  <div id="large-screen">
    <m-header title="战训实验室管理面板" sub-text="digital 3D display" class="m-header">
      <template v-slot:left>
        <div class="m-header-weather"><span>已连接</span></div>
      </template>
      <template v-slot:right>
        <div class="m-header-date">
          <span>{{ currentDate }}</span>
          <span>{{ currentTime }}</span>
        </div>
      </template>
    </m-header>
    <div class="top-menu">
        <mMenu :default-active="state.activeIndex">
          <mMenuItem @click="toggleRotationAnimation" index="1">{{ state.rotationPaused ? '播放动画' : '停止动画' }}</mMenuItem>
        <div class="top-menu-mid-space"></div>
          <mMenuItem @click="setShowDataPanels" index="2">隐藏仪表</mMenuItem>
      </mMenu>
    </div>
    <!-- 左侧数据面板：环境监测 + 内容存储量 + 设备规模 -->
    <DataPanel 
      v-if="state.showDataPanels"
      position="left" 
      :charts="['temp-humidity', 'content-storage', 'device-scale']"
      :statistics="state.statistics"
    />
    
    <!-- 右侧数据面板：空气质量 + 能耗 + 在线状态 -->
    <DataPanel 
      v-if="state.showDataPanels"
      position="right" 
      :charts="['air-quality', 'energy', 'online-status']"
      :statistics="state.statistics"
    />
    
    <canvas id="canvas-screen"></canvas>

<!--    加载动画-->
    <div class="loading">
      <div class="loading-text">
        <span style="--index: 1">L</span>
        <span style="--index: 2">O</span>
        <span style="--index: 3">A</span>
        <span style="--index: 4">D</span>
        <span style="--index: 5">I</span>
        <span style="--index: 6">N</span>
        <span style="--index: 7">G</span>
      </div>
    </div>
  </div>
</template>

<style lang="scss">
// 全局样式重置
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden; // 防止出现滚动条
  background: #000; // 设置黑色背景
}

#app {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
}
</style>

<style scoped lang="scss">
  #large-screen {
    position: relative;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
  }
  #canvas-screen {
    position: absolute;
    z-index: 1;
    width: 100%;
    height: 100%
  }
  .loading {
    position: absolute;
    width: 100%;
    height: 100%;
    z-index: 999;
    background-color: rgba(0, 0, 0);
    pointer-events: none;
    &-text {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      span {
        font-size: 2vw;
        animation: blurAni 1.5s calc(var(--index) / 5 * 1s) alternate infinite;
        color: white;
      }
    }
  }

  .m-header {
    position: absolute;
    top: 0;
  }

  .m-header-weather,
  .m-header-date {
    span {
      padding-right: 10px;
      color: #c4f3fe;
      font-size: 14px;
    }
  }
  
  .m-header-date {
    span {
      font-family: 'Consolas', monospace;
      font-variant-numeric: tabular-nums;  // 等宽数字
    }
  }

  .top-menu {
    position: absolute;
    left: 0px;
    right: 0px;
    top: 40px;
    height: 40px;
    z-index: 99;
    display: flex;
    justify-content: center;
    .top-menu-mid-space {
      width: 800px;
    }
  }
</style>

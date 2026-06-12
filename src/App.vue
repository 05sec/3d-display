<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, reactive, ref} from "vue"
import autofit from "autofit.js";
import gsap from "gsap";
// import DataPanel from "./components/DataPanel.vue";
import mHeader from "./components/mHeader/index.vue";
import mMenu from "./components/mMenu/index.vue";
import mMenuItem from "./components/mMenuItem/index.vue";
import HouseCanvas from "./components/HouseCanvas.vue";
import CameraStreamTest from "./components/CameraStreamTest.vue";
import { getStatisticForScreen } from "./api";

const isCameraTestRoute = computed(() => window.location.pathname === '/camera-test');

const state = reactive({
  activeIndex: "1",
  progress: 0,
  showDataPanels: true, // 控制侧边数据面板显示
  autoRotation: true,
  autoCarousel: true,
  sceneRotationPaused: false,
  rotationSpeed: (Math.PI * 2) / 60,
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
  state.sceneRotationPaused = paused;
};

const onPanelVisibilityChange = (visible: boolean) => {
  state.showDataPanels = visible;
};

const toggleAutoRotation = () => {
  state.autoRotation = !state.autoRotation;
};

const toggleAutoCarousel = () => {
  state.autoCarousel = !state.autoCarousel;
};

onMounted(async () => {
  if (isCameraTestRoute.value) {
    return;
  }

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

onBeforeUnmount(()=>{
    // 清理时间定时器
    if (timeInterval) {
      clearInterval(timeInterval)
    }
})
</script>

<template>
  <CameraStreamTest v-if="isCameraTestRoute" />
  <div v-else id="large-screen">
    <m-header title="智能物联网作战平台" sub-text="嘉兴技侦" class="m-header">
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
        <mMenuItem
          index="auto-rotation"
          :active="state.autoRotation"
          @click="toggleAutoRotation"
        >
          自动旋转
        </mMenuItem>
        <div class="top-menu-mid-space"></div>
        <mMenuItem
          index="auto-carousel"
          :active="state.autoCarousel"
          @click="toggleAutoCarousel"
        >
          自动轮播
        </mMenuItem>
      </mMenu>
    </div>
    <!-- 左侧数据面板：环境监测 + 内容存储量 + 设备规模 -->
    <!-- <DataPanel 
      v-if="state.showDataPanels"
      position="left" 
      :charts="['temp-humidity', 'content-storage', 'device-scale']"
      :statistics="state.statistics"
    /> -->
    
    <!-- 右侧数据面板（空气质量/在线状态/24小时能耗）临时移除 -->
    
    <HouseCanvas
      :rotation-paused="!state.autoRotation"
      :rotation-speed="state.rotationSpeed"
      :carousel-enabled="state.autoCarousel"
      @panel-visibility-change="onPanelVisibilityChange"
      @rotation-paused-change="onHouseRotationPaused"
    />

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

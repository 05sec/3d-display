<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import * as echarts from 'echarts';
import 'echarts-liquidfill';

const props = defineProps<{
  position: 'left' | 'right'
  charts: string[]
  statistics?: {
    agentCount: number;
    onlineAgentCount: number;
    innerNetDeviceCount: number;
    micRecordCount: number;
    photoCount: number;
  }
}>();

// ECharts 实例引用
const tempHumidityChart = shallowRef<echarts.ECharts | null>(null);
const deviceStatusChart = shallowRef<echarts.ECharts | null>(null);
const energyChart = shallowRef<echarts.ECharts | null>(null);
const airQualityChart = shallowRef<echarts.ECharts | null>(null);
// 新增的三个图表
const contentStorageChart = shallowRef<echarts.ECharts | null>(null); // A类：内容存储量（环形饼图）
const deviceScaleChart = shallowRef<echarts.ECharts | null>(null); // B类：设备规模（矩形树图）
const onlineStatusChart = shallowRef<echarts.ECharts | null>(null); // C类：在线状态（水球图）

// 动态数据 - 使用统计数据或默认值
const currentTemp = ref(22.5);
const currentHumidity = ref(65);
const airQualityIndex = ref(35);

// 更新温湿度数据的定时器
let tempHumidityTimer: number | null = null;
let energyTimer: number | null = null;
let airQualityTimer: number | null = null;

onMounted(() => {
  initCharts();
  startDataUpdate();
});

// 监听统计数据变化，更新图表
watch(() => props.statistics, (newStats) => {
  if (newStats) {
    // 更新设备运行时长图表（使用终端数据）
    if (deviceStatusChart.value) {
      updateDeviceStatusChart();
    }
    // 更新能耗图表（使用内网设备数）
    if (energyChart.value) {
      updateEnergyChart();
    }
    // 更新空气质量图表（使用音频数量）
    if (airQualityChart.value) {
      updateAirQualityChart();
    }
    // 更新环境监测图表（使用图像数量）
    if (tempHumidityChart.value) {
      updateTempHumidityChart();
    }
    // 更新新增的三个图表
    if (contentStorageChart.value) {
      updateContentStorageChart();
    }
    if (deviceScaleChart.value) {
      updateDeviceScaleChart();
    }
    if (onlineStatusChart.value) {
      updateOnlineStatusChart();
    }
  }
}, { deep: true, immediate: true });

onBeforeUnmount(() => {
  if (tempHumidityTimer) clearInterval(tempHumidityTimer);
  if (energyTimer) clearInterval(energyTimer);
  if (airQualityTimer) clearInterval(airQualityTimer);
  tempHumidityChart.value?.dispose();
  deviceStatusChart.value?.dispose();
  energyChart.value?.dispose();
  airQualityChart.value?.dispose();
  contentStorageChart.value?.dispose();
  deviceScaleChart.value?.dispose();
  onlineStatusChart.value?.dispose();
});

function initCharts() {
  // 根据props.charts决定初始化哪些图表
  const chartId = props.position;
  
  if (props.charts.includes('temp-humidity')) {
    const tempHumidityEl = document.getElementById(`temp-humidity-${chartId}`);
    if (tempHumidityEl) {
      tempHumidityChart.value = echarts.init(tempHumidityEl);
      updateTempHumidityChart();
    }
  }

  if (props.charts.includes('device-status')) {
    const deviceStatusEl = document.getElementById(`device-status-${chartId}`);
    if (deviceStatusEl) {
      deviceStatusChart.value = echarts.init(deviceStatusEl);
      updateDeviceStatusChart();
    }
  }

  if (props.charts.includes('energy')) {
    const energyEl = document.getElementById(`energy-${chartId}`);
    if (energyEl) {
      energyChart.value = echarts.init(energyEl);
      updateEnergyChart();
    }
  }

  if (props.charts.includes('air-quality')) {
    const airQualityEl = document.getElementById(`air-quality-${chartId}`);
    if (airQualityEl) {
      airQualityChart.value = echarts.init(airQualityEl);
      updateAirQualityChart();
    }
  }

  // 新增的三个图表初始化
  if (props.charts.includes('content-storage')) {
    const contentStorageEl = document.getElementById(`content-storage-${chartId}`);
    if (contentStorageEl) {
      contentStorageChart.value = echarts.init(contentStorageEl);
      updateContentStorageChart();
    }
  }

  if (props.charts.includes('device-scale')) {
    const deviceScaleEl = document.getElementById(`device-scale-${chartId}`);
    if (deviceScaleEl) {
      deviceScaleChart.value = echarts.init(deviceScaleEl);
      updateDeviceScaleChart();
    }
  }

  if (props.charts.includes('online-status')) {
    const onlineStatusEl = document.getElementById(`online-status-${chartId}`);
    if (onlineStatusEl) {
      onlineStatusChart.value = echarts.init(onlineStatusEl);
      updateOnlineStatusChart();
    }
  }
}

function updateTempHumidityChart() {
  if (!tempHumidityChart.value) return;

  const stats = props.statistics || {
    photoCount: 0,
  };

  // 使用图像数量来影响温湿度显示
  // 图像数量多表示活动频繁，温度可能稍高，湿度可能稍低
  const photoCount = stats.photoCount || 0;
  // 将图像数量映射到温度范围：18-28度
  const mappedTemp = 18 + (photoCount / 1000) % 10; // 每1000张图像影响1度，循环在10度范围内
  // 将图像数量映射到湿度范围：50-80%
  const mappedHumidity = 50 + (photoCount / 500) % 30; // 每500张图像影响1%，循环在30%范围内

  const option = {
    backgroundColor: 'transparent',
    title: [
      {
        text: '温度',
        left: '25%',
        top: '85%',
        textAlign: 'center',
        textStyle: {
          fontSize: 14,
          color: '#00ffff',
        }
      },
      {
        text: '湿度',
        left: '75%',
        top: '85%',
        textAlign: 'center',
        textStyle: {
          fontSize: 14,
          color: '#00ffff',
        }
      }
    ],
    series: [
      // 温度仪表盘
      {
        type: 'gauge',
        center: ['25%', '50%'],
        radius: '80%',
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 50,
        splitNumber: 5,
        itemStyle: {
          color: '#00ffff',
        },
        progress: {
          show: true,
          width: 8,
        },
        pointer: {
          show: true,
          length: '60%',
          width: 4,
        },
        axisLine: {
          lineStyle: {
            width: 8,
            color: [[1, '#004444']],
          }
        },
        axisTick: {
          distance: -12,
          splitNumber: 5,
          lineStyle: {
            width: 1,
            color: '#00ffff',
          }
        },
        splitLine: {
          distance: -14,
          length: 8,
          lineStyle: {
            width: 2,
            color: '#00ffff',
          }
        },
        axisLabel: {
          distance: -20,
          color: '#00ffff',
          fontSize: 10,
        },
        detail: {
          valueAnimation: true,
          formatter: function(value: number) {
            return `${value.toFixed(1)}°C`;
          },
          color: '#00ffff',
          fontSize: 16,
          offsetCenter: [0, '70%'],
        },
        data: [{
          value: mappedTemp,
        }]
      },
      // 湿度仪表盘
      {
        type: 'gauge',
        center: ['75%', '50%'],
        radius: '80%',
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 100,
        splitNumber: 5,
        itemStyle: {
          color: '#00ff88',
        },
        progress: {
          show: true,
          width: 8,
        },
        pointer: {
          show: true,
          length: '60%',
          width: 4,
        },
        axisLine: {
          lineStyle: {
            width: 8,
            color: [[1, '#004444']],
          }
        },
        axisTick: {
          distance: -12,
          splitNumber: 5,
          lineStyle: {
            width: 1,
            color: '#00ff88',
          }
        },
        splitLine: {
          distance: -14,
          length: 8,
          lineStyle: {
            width: 2,
            color: '#00ff88',
          }
        },
        axisLabel: {
          distance: -20,
          color: '#00ff88',
          fontSize: 10,
        },
        detail: {
          valueAnimation: true,
          formatter: function(value: number) {
            return `${value.toFixed(1)}%`;
          },
          color: '#00ff88',
          fontSize: 16,
          offsetCenter: [0, '70%'],
        },
        data: [{
          value: mappedHumidity,
        }]
      }
    ]
  };

  tempHumidityChart.value.setOption(option);
}

function updateDeviceStatusChart() {
  if (!deviceStatusChart.value) return;

  // 使用统计数据：终端总数、在线终端数、内网设备数、音频数、图像数
  const stats = props.statistics || {
    agentCount: 0,
    onlineAgentCount: 0,
    innerNetDeviceCount: 0,
    micRecordCount: 0,
    photoCount: 0,
  };

  const maxValue = Math.max(
    stats.agentCount || 0,
    stats.onlineAgentCount || 0,
    Math.floor((stats.innerNetDeviceCount || 0) / 50), // 内网设备数较大，除以50显示
    Math.floor((stats.micRecordCount || 0) / 20), // 音频数较大，除以20显示
    Math.floor((stats.photoCount || 0) / 500) // 图像数很大，除以500显示
  ) || 24;

  const devices = [
    { name: '终端总数', value: Math.min(stats.agentCount || 0, maxValue), max: maxValue },
    { name: '已在线设备', value: Math.min(stats.onlineAgentCount || 0, maxValue), max: maxValue },
    { name: '网络中设备', value: Math.min(Math.floor((stats.innerNetDeviceCount || 0) / 50), maxValue), max: maxValue },
    { name: '已存录音频数量', value: Math.min(Math.floor((stats.micRecordCount || 0) / 20), maxValue), max: maxValue },
    { name: '已存储图像数量', value: Math.min(Math.floor((stats.photoCount || 0) / 500), maxValue), max: maxValue },
  ];

  const option = {
    backgroundColor: 'transparent',
    grid: {
      left: '15%',
      right: '10%',
      top: '10%',
      bottom: '10%',
    },
    xAxis: {
      type: 'value',
      max: maxValue,
      axisLabel: {
        color: '#00ffff',
        fontSize: 10,
        formatter: '{value}'
      },
      splitLine: {
        lineStyle: {
          color: '#004444',
        }
      },
      axisLine: {
        lineStyle: {
          color: '#00ffff',
        }
      },
    },
    yAxis: {
      type: 'category',
      data: devices.map(d => d.name),
      axisLabel: {
        color: '#00ffff',
        fontSize: 11,
      },
      axisLine: {
        lineStyle: {
          color: '#00ffff',
        }
      },
      axisTick: {
        show: false,
      }
    },
    series: [
      {
        type: 'bar',
        data: devices.map(d => d.value),
        barWidth: '60%',
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#004488' },
            { offset: 1, color: '#00ffff' }
          ]),
          borderRadius: [0, 4, 4, 0],
        },
        label: {
          show: true,
          position: 'right',
          color: '#00ffff',
          fontSize: 11,
          formatter: '{c}'
        }
      }
    ]
  };

  deviceStatusChart.value.setOption(option);
}

function updateEnergyChart() {
  if (!energyChart.value) return;

  const stats = props.statistics || {
    innerNetDeviceCount: 0,
  };

  const hours = Array.from({ length: 24 }, (_, i) => `${i}:00`);
  // 使用内网设备数生成能耗数据（基于设备数计算，添加一些波动）
  const baseEnergy = (stats.innerNetDeviceCount || 0) / 200; // 每200个设备约1kWh
  const energyData = hours.map((_, i) => {
    // 模拟24小时能耗曲线，白天高，夜间低
    const hourFactor = i >= 6 && i <= 18 ? 1.2 : 0.6; // 白天1.2倍，夜间0.6倍
    return baseEnergy * hourFactor * (0.8 + Math.random() * 0.4); // 添加±20%波动
  });

  const option = {
    backgroundColor: 'transparent',
    grid: {
      left: '10%',
      right: '10%',
      top: '15%',
      bottom: '15%',
    },
    xAxis: {
      type: 'category',
      data: hours.filter((_, i) => i % 4 === 0),
      axisLabel: {
        color: '#00ffff',
        fontSize: 10,
        interval: 0,
      },
      axisLine: {
        lineStyle: {
          color: '#00ffff',
        }
      },
      axisTick: {
        show: false,
      }
    },
    yAxis: {
      type: 'value',
      name: 'kWh',
      nameTextStyle: {
        color: '#00ffff',
        fontSize: 11,
      },
      axisLabel: {
        color: '#00ffff',
        fontSize: 10,
      },
      splitLine: {
        lineStyle: {
          color: '#004444',
        }
      },
      axisLine: {
        lineStyle: {
          color: '#00ffff',
        }
      },
    },
    series: [
      {
        type: 'line',
        data: energyData.filter((_, i) => i % 4 === 0),
        smooth: true,
        itemStyle: {
          color: '#00ffff',
        },
        lineStyle: {
          color: '#00ffff',
          width: 2,
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(0, 255, 255, 0.5)' },
            { offset: 1, color: 'rgba(0, 255, 255, 0)' }
          ])
        },
        symbol: 'circle',
        symbolSize: 6,
      }
    ]
  };

  energyChart.value.setOption(option);
}

function updateAirQualityChart() {
  if (!airQualityChart.value) return;

  const stats = props.statistics || {
    micRecordCount: 0,
  };

  // 使用音频数量作为空气质量指数（映射到0-300范围）
  // 音频数量越多，表示活动越频繁，空气质量可能更好（映射为更低的AQI值）
  const micCount = stats.micRecordCount || 0;
  // 将音频数量映射到AQI范围：0-300，数量越多AQI越低（空气质量越好）
  const mappedAQI = Math.max(0, Math.min(300, 300 - (micCount / 10))); // 每10个音频降低1点AQI

  const getAQILevel = (aqi: number) => {
    if (aqi <= 50) return { level: '优', color: '#00ff88' };
    if (aqi <= 100) return { level: '良', color: '#ffff00' };
    if (aqi <= 150) return { level: '轻度污染', color: '#ff9900' };
    if (aqi <= 200) return { level: '中度污染', color: '#ff0000' };
    return { level: '重度污染', color: '#990099' };
  };

  const aqiInfo = getAQILevel(mappedAQI);

  const option = {
    backgroundColor: 'transparent',
    series: [
      {
        type: 'gauge',
        startAngle: 180,
        endAngle: 0,
        min: 0,
        max: 300,
        splitNumber: 6,
        center: ['50%', '75%'],
        radius: '120%',
        itemStyle: {
          color: aqiInfo.color,
        },
        progress: {
          show: true,
          width: 12,
        },
        pointer: {
          show: true,
          length: '60%',
          width: 5,
        },
        axisLine: {
          lineStyle: {
            width: 12,
            color: [[1, '#004444']],
          }
        },
        axisTick: {
          distance: -16,
          splitNumber: 5,
          lineStyle: {
            width: 1,
            color: '#00ffff',
          }
        },
        splitLine: {
          distance: -18,
          length: 10,
          lineStyle: {
            width: 2,
            color: '#00ffff',
          }
        },
        axisLabel: {
          distance: -30,
          color: '#00ffff',
          fontSize: 10,
        },
        detail: {
          valueAnimation: true,
          formatter: function(value: number) {
            return `{value|${value.toFixed(0)}}\n{unit|AQI}\n{level|${aqiInfo.level}}`;
          },
          rich: {
            value: {
              fontSize: 32,
              fontWeight: 'bold',
              color: aqiInfo.color,
            },
            unit: {
              fontSize: 14,
              color: '#00ffff',
              padding: [5, 0, 0, 0],
            },
            level: {
              fontSize: 16,
              color: aqiInfo.color,
              padding: [10, 0, 0, 0],
            }
          },
          offsetCenter: [0, '-10%'],
        },
        data: [{
          value: mappedAQI,
        }]
      }
    ]
  };

  airQualityChart.value.setOption(option);
}

// A类：内容存储量（资源类）- 环形饼图
function updateContentStorageChart() {
  if (!contentStorageChart.value) return;

  const stats = props.statistics || {
    photoCount: 0,
    micRecordCount: 0,
  };

  const option = {
    backgroundColor: 'transparent',
    tooltip: { 
      trigger: 'item',
      formatter: '{b}: {c}'
    },
    series: [{
      type: 'pie',
      radius: ['40%', '60%'],
      label: { 
        formatter: '{b}\n{c}',
        color: '#00ffff',
        fontSize: 12,
      },
      itemStyle: {
        borderColor: 'rgba(0, 0, 0, 0.3)',
        borderWidth: 2,
      },
      data: [
        { name: '图像', value: stats.photoCount || 0, itemStyle: { color: '#00ffff' } },
        { name: '音频', value: stats.micRecordCount || 0, itemStyle: { color: '#00ff88' } },
      ]
    }]
  };

  contentStorageChart.value.setOption(option);
}

// B类：设备规模（数量结构类）- 基础柱状图
function updateDeviceScaleChart() {
  if (!deviceScaleChart.value) return;

  const stats = props.statistics || {
    agentCount: 0,
    onlineAgentCount: 0,
  };

  // 准备数据 - 只保留设备总数和在线数量
  const categories = ['设备总数', '在线数量'];
  const values = [
    stats.agentCount || 0,
    stats.onlineAgentCount || 0,
  ];
  const colors = [
    new echarts.graphic.LinearGradient(0, 0, 1, 0, [
      { offset: 0, color: '#004488' },
      { offset: 1, color: '#00ff88' }
    ]),
    new echarts.graphic.LinearGradient(0, 0, 1, 0, [
      { offset: 0, color: '#004488' },
      { offset: 1, color: '#00ffff' }
    ]),
  ];

  const option = {
    backgroundColor: 'transparent',
    grid: {
      left: '15%',
      right: '10%',
      top: '10%',
      bottom: '10%',
    },
    tooltip: { 
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      },
      formatter: '{b}: {c}',
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      borderColor: '#00ffff',
      textStyle: { color: '#00ffff' }
    },
    xAxis: {
      type: 'category',
      data: categories,
      axisLabel: {
        color: '#00ffff',
        fontSize: 11,
        rotate: 0,
      },
      axisLine: {
        lineStyle: {
          color: '#00ffff',
        }
      },
      axisTick: {
        show: false,
      }
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        color: '#00ffff',
        fontSize: 10,
      },
      splitLine: {
        lineStyle: {
          color: '#004444',
        }
      },
      axisLine: {
        lineStyle: {
          color: '#00ffff',
        }
      },
    },
    series: [{
      type: 'bar',
      data: values.map((value, index) => ({
        value: value,
        itemStyle: {
          color: colors[index],
          borderRadius: [4, 4, 0, 0],
        }
      })),
      barWidth: '60%',
      label: {
        show: true,
        position: 'top',
        color: '#00ffff',
        fontSize: 11,
        formatter: '{c}'
      }
    }]
  };

  deviceScaleChart.value.setOption(option);
}

// C类：在线状态（健康度/进度类）- 水球图
function updateOnlineStatusChart() {
  if (!onlineStatusChart.value) return;

  const stats = props.statistics || {
    onlineAgentCount: 0,
    agentCount: 0,
  };

  const online = stats.onlineAgentCount || 0;
  const total = stats.agentCount || 1; // 避免除零
  const rate = total > 0 ? online / total : 0;

  const option = {
    backgroundColor: 'transparent',
    series: [{
      type: 'liquidFill',
      radius: '80%',
      data: [rate],
      label: { 
        formatter: (rate * 100).toFixed(1) + '%\n在线率',
        fontSize: 16,
        color: '#00ffff',
        fontWeight: 'bold',
      },
      outline: { 
        show: false 
      },
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#00ffff' },
          { offset: 1, color: '#00ff88' }
        ]),
        shadowBlur: 20,
        shadowColor: 'rgba(0, 255, 255, 0.5)',
      },
      backgroundStyle: {
        color: 'rgba(0, 68, 68, 0.3)',
        borderWidth: 2,
        borderColor: '#00ffff',
      },
      waveAnimation: true,
      animationDuration: 2000,
      animationDurationUpdate: 1000,
    }]
  };

  onlineStatusChart.value.setOption(option);
}

function startDataUpdate() {
  // 动态更新温湿度数据
  tempHumidityTimer = window.setInterval(() => {
    currentTemp.value = 20 + Math.random() * 6; // 20-26度
    currentHumidity.value = 60 + Math.random() * 20; // 60-80%
    updateTempHumidityChart();
  }, 3000);

  // 定期更新能耗数据
  energyTimer = window.setInterval(() => {
    updateEnergyChart();
  }, 10000);

  // 动态更新空气质量数据
  airQualityTimer = window.setInterval(() => {
    airQualityIndex.value = 20 + Math.random() * 60; // 20-80 良好范围
    updateAirQualityChart();
  }, 5000);
}
</script>

<template>
  <div class="data-panel" :class="position">
    <!-- <div v-if="charts.includes('temp-humidity')" :class="['panel-section', position === 'left' ? 'left-panel' : 'right-panel']">
      <div class="corner-decor corner-tl"></div>
      <div class="corner-decor corner-tr"></div>
      <div class="corner-decor corner-bl"></div>
      <div class="corner-decor corner-br"></div>
      <div class="section-title">环境监测</div>
      <div class="chart-container" :id="`temp-humidity-${position}`"></div>
    </div> -->
    
    <div v-if="charts.includes('air-quality')" :class="['panel-section', position === 'left' ? 'left-panel' : 'right-panel']">
      <div class="corner-decor corner-tl"></div>
      <div class="corner-decor corner-tr"></div>
      <div class="corner-decor corner-bl"></div>
      <div class="corner-decor corner-br"></div>
      <div class="section-title">空气质量</div>
      <div class="chart-container" :id="`air-quality-${position}`"></div>
    </div>
    
    <div v-if="charts.includes('device-status')" :class="['panel-section', position === 'left' ? 'left-panel' : 'right-panel']">
      <div class="corner-decor corner-tl"></div>
      <div class="corner-decor corner-tr"></div>
      <div class="corner-decor corner-bl"></div>
      <div class="corner-decor corner-br"></div>
      <div class="section-title">设备运行时长</div>
      <div class="chart-container small" :id="`device-status-${position}`"></div>
    </div>
    
    <!-- A类：内容存储量（资源类）- 环形饼图 -->
    <div v-if="charts.includes('content-storage')" :class="['panel-section', position === 'left' ? 'left-panel' : 'right-panel']">
      <div class="corner-decor corner-tl"></div>
      <div class="corner-decor corner-tr"></div>
      <div class="corner-decor corner-bl"></div>
      <div class="corner-decor corner-br"></div>
      <div class="section-title">内容存储量</div>
      <div class="chart-container small" :id="`content-storage-${position}`"></div>
    </div>
    
    <!-- B类：设备规模（数量结构类）- 矩形树图 -->
    <div v-if="charts.includes('device-scale')" :class="['panel-section', position === 'left' ? 'left-panel' : 'right-panel']">
      <div class="corner-decor corner-tl"></div>
      <div class="corner-decor corner-tr"></div>
      <div class="corner-decor corner-bl"></div>
      <div class="corner-decor corner-br"></div>
      <div class="section-title">设备规模</div>
      <div class="chart-container small" :id="`device-scale-${position}`"></div>
    </div>
    
    <!-- C类：在线状态（健康度/进度类）- 水球图 -->
    <div v-if="charts.includes('online-status')" :class="['panel-section', position === 'left' ? 'left-panel' : 'right-panel']">
      <div class="corner-decor corner-tl"></div>
      <div class="corner-decor corner-tr"></div>
      <div class="corner-decor corner-bl"></div>
      <div class="corner-decor corner-br"></div>
      <div class="section-title">在线状态</div>
      <div class="chart-container small" :id="`online-status-${position}`"></div>
    </div>
    
    <div v-if="charts.includes('energy')" :class="['panel-section', position === 'left' ? 'left-panel' : 'right-panel']">
      <div class="corner-decor corner-tl"></div>
      <div class="corner-decor corner-tr"></div>
      <div class="corner-decor corner-bl"></div>
      <div class="corner-decor corner-br"></div>
      <div class="section-title">24小时能耗</div>
      <div class="chart-container small" :id="`energy-${position}`"></div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.data-panel {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 380px;
  z-index: 100;
  
  &.left {
    left: 20px;
  }
  
  &.right {
    right: 20px;
  }
}

.panel-section {
  position: relative;
  margin-bottom: 40px;
  background: rgba(0, 0, 0, 0.6);
  border: none;
  border-radius: 8px;
  backdrop-filter: blur(10px);
  padding: 25px 20px;
  transition: transform 0.8s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.8s;
  overflow: visible;
  
  // 角部装饰 - 仅保留四角发光效果，多层重叠
  .corner-decor {
    position: absolute;
    width: 24px;
    height: 24px;
    z-index: 2;
    pointer-events: none;
    
    // 内层边框 - 使用伪元素创建
    &::before {
      content: '';
      position: absolute;
      width: 16px;
      height: 16px;
      border: 1px solid rgba(0, 255, 255, 0.3);
      filter: drop-shadow(0 0 6px rgba(0, 255, 255, 0.3)) 
              drop-shadow(0 0 3px rgba(0, 255, 255, 0.25));
    }
    
    &.corner-tl {
      top: -1px;
      left: -1px;
      border-top: 2px solid rgba(0, 255, 255, 0.5);
      border-left: 2px solid rgba(0, 255, 255, 0.5);
      border-top-left-radius: 8px;
      filter: drop-shadow(0 0 8px rgba(0, 255, 255, 0.5)) 
              drop-shadow(0 0 4px rgba(0, 255, 255, 0.4));
      
      &::before {
        top: 4px;
        left: 4px;
        border-top: 1px solid rgba(0, 255, 255, 0.3);
        border-left: 1px solid rgba(0, 255, 255, 0.3);
        border-top-left-radius: 4px;
        border-bottom: none;
        border-right: none;
      }
    }
    
    &.corner-tr {
      top: -1px;
      right: -1px;
      border-top: 2px solid rgba(0, 255, 255, 0.5);
      border-right: 2px solid rgba(0, 255, 255, 0.5);
      border-top-right-radius: 8px;
      filter: drop-shadow(0 0 8px rgba(0, 255, 255, 0.5)) 
              drop-shadow(0 0 4px rgba(0, 255, 255, 0.4));
      
      &::before {
        top: 4px;
        right: 4px;
        border-top: 1px solid rgba(0, 255, 255, 0.3);
        border-right: 1px solid rgba(0, 255, 255, 0.3);
        border-top-right-radius: 4px;
        border-bottom: none;
        border-left: none;
      }
    }
    
    &.corner-bl {
      bottom: -1px;
      left: -1px;
      border-bottom: 2px solid rgba(0, 255, 255, 0.5);
      border-left: 2px solid rgba(0, 255, 255, 0.5);
      border-bottom-left-radius: 8px;
      filter: drop-shadow(0 0 8px rgba(0, 255, 255, 0.5)) 
              drop-shadow(0 0 4px rgba(0, 255, 255, 0.4));
      
      &::before {
        bottom: 4px;
        left: 4px;
        border-bottom: 1px solid rgba(0, 255, 255, 0.3);
        border-left: 1px solid rgba(0, 255, 255, 0.3);
        border-bottom-left-radius: 4px;
        border-top: none;
        border-right: none;
      }
    }
    
    &.corner-br {
      bottom: -1px;
      right: -1px;
      border-bottom: 2px solid rgba(0, 255, 255, 0.5);
      border-right: 2px solid rgba(0, 255, 255, 0.5);
      border-bottom-right-radius: 8px;
      filter: drop-shadow(0 0 8px rgba(0, 255, 255, 0.5)) 
              drop-shadow(0 0 4px rgba(0, 255, 255, 0.4));
      
      &::before {
        bottom: 4px;
        right: 4px;
        border-bottom: 1px solid rgba(0, 255, 255, 0.3);
        border-right: 1px solid rgba(0, 255, 255, 0.3);
        border-bottom-right-radius: 4px;
        border-top: none;
        border-left: none;
      }
    }
  }
  
  // 左侧面板的 3D 效果
  &.left-panel {
    transform: perspective(1200px) rotateX(10deg) rotateY(10deg) translateZ(0);
    
    &:hover {
      transform: perspective(1200px) rotateX(6deg) rotateY(15deg) translateZ(25px);
      box-shadow: 
        25px 35px 60px rgba(0, 0, 0, 0.6),
        0 0 50px rgba(0, 255, 255, 0.4);
      
      .corner-decor {
        filter: drop-shadow(0 0 12px rgba(0, 255, 255, 0.6)) 
                drop-shadow(0 0 6px rgba(0, 255, 255, 0.5))
                drop-shadow(0 0 3px rgba(0, 255, 255, 0.4));
        
        &::before {
          filter: drop-shadow(0 0 8px rgba(0, 255, 255, 0.4)) 
                  drop-shadow(0 0 4px rgba(0, 255, 255, 0.3));
        }
      }
    }
  }
  
  // 右侧面板的 3D 效果
  &.right-panel {
    transform: perspective(1200px) rotateX(10deg) rotateY(-10deg) translateZ(0);
    
    &:hover {
      transform: perspective(1200px) rotateX(6deg) rotateY(-15deg) translateZ(25px);
      box-shadow: 
        -25px 35px 60px rgba(0, 0, 0, 0.6),
        0 0 50px rgba(0, 255, 255, 0.4);
      
      .corner-decor {
        filter: drop-shadow(0 0 12px rgba(0, 255, 255, 0.6)) 
                drop-shadow(0 0 6px rgba(0, 255, 255, 0.5))
                drop-shadow(0 0 3px rgba(0, 255, 255, 0.4));
        
        &::before {
          filter: drop-shadow(0 0 8px rgba(0, 255, 255, 0.4)) 
                  drop-shadow(0 0 4px rgba(0, 255, 255, 0.3));
        }
      }
    }
  }
  
  &:last-child {
    margin-bottom: 0;
  }
}

.section-title {
  color: #00ffff;
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 20px;
  padding-bottom: 10px;
  text-align: center;
  text-shadow: 0 0 10px rgba(0, 255, 255, 0.5);
  border-bottom: 1px solid rgba(0, 255, 255, 0.2);
  position: relative;
  z-index: 2;
}

.chart-container {
  width: 100%;
  height: 200px;
  position: relative;
  z-index: 2;
  
  &.small {
    height: 180px;
  }
}
</style>


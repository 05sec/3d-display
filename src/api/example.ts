/**
 * API 使用示例
 * 
 * 这个文件展示了如何使用封装的统计接口
 */

import {
  getStatisticForScreen,
  getAgentCount,
  getInnerNetDeviceCount,
  getAgentMicRecordCount,
  getAgentPhotoCount,
  updateApiConfig
} from './index';

// 如果需要更新配置（例如从用户输入获取）
// updateApiConfig('http://localhost:8080', 'your-token-here');

/**
 * 示例 1: 获取大屏统计信息（无参数）
 */
export async function example1() {
  try {
    const data = await getStatisticForScreen();
    console.log('大屏统计信息:', data);
    // 输出: { agentCount: 100, onlineAgentCount: 80, ... }
  } catch (error) {
    console.error('获取统计信息失败:', error);
  }
}

/**
 * 示例 2: 获取大屏统计信息（带时间范围）
 */
export async function example2() {
  try {
    const startAt = '2024-01-01T00:00:00Z';
    const endAt = '2024-01-31T23:59:59Z';
    
    const data = await getStatisticForScreen({ startAt, endAt });
    console.log('指定时间范围的统计信息:', data);
  } catch (error) {
    console.error('获取统计信息失败:', error);
  }
}

/**
 * 示例 3: 获取终端数量
 */
export async function example3() {
  try {
    const data = await getAgentCount();
    console.log('终端数量:', data);
    // 输出: { total: 100, online: 80 }
  } catch (error) {
    console.error('获取终端数量失败:', error);
  }
}

/**
 * 示例 4: 获取内网设备数量
 */
export async function example4() {
  try {
    const agentId = 'agent-123';
    const data = await getInnerNetDeviceCount({ agentId });
    console.log('内网设备数量:', data);
    // 输出: { count: 50 }
  } catch (error) {
    console.error('获取内网设备数量失败:', error);
  }
}

/**
 * 示例 5: 获取音频数量
 */
export async function example5() {
  try {
    const agentId = 'agent-123';
    const data = await getAgentMicRecordCount({ agentId });
    console.log('音频数量:', data);
    // 输出: { count: 200 }
  } catch (error) {
    console.error('获取音频数量失败:', error);
  }
}

/**
 * 示例 6: 获取图像数量
 */
export async function example6() {
  try {
    const agentId = 'agent-123';
    const data = await getAgentPhotoCount({ agentId });
    console.log('图像数量:', data);
    // 输出: { count: 150 }
  } catch (error) {
    console.error('获取图像数量失败:', error);
  }
}

/**
 * 示例 7: 在 Vue 组件中使用
 */
export function example7() {
  // 在 Vue 组件中：
  /*
  import { ref, onMounted } from 'vue';
  import { getStatisticForScreen } from '@/api';
  
  const statistics = ref(null);
  const loading = ref(false);
  
  onMounted(async () => {
    loading.value = true;
    try {
      statistics.value = await getStatisticForScreen();
    } catch (error) {
      console.error('加载统计数据失败:', error);
    } finally {
      loading.value = false;
    }
  });
  */
}

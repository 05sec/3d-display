import { HouseAssets, HouseScreen } from './model/house.js'

// 屏幕配置映射
export const screenMap = {
  house: {
    assets: HouseAssets,
    screen: HouseScreen,
    data: {
      // 默认数据
      markers: [
        { x: 6, y: 0.6, z: -6 },
        { x: -3, y: 0.6, z: 4 },
        { x: 2, y: 0.6, z: 8 }
      ]
    }
  }
}

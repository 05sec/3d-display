import { Resource } from '@/mini3d';

/** 房屋 GLB 等资源加载（供 HouseCanvas 使用） */
export class HouseAssets {
  constructor() {
    this.init();
  }
  init() {
    this.instance = new Resource();
    const baseUrl = import.meta.env.BASE_URL;
    const assets = [
      {
        type: 'DRACO',
        name: 'house',
        path: baseUrl + 'house.glb',
      },
    ];
    this.instance.loadAll(assets);
  }
}

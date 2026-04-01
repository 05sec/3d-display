import {
  Group,
  MeshStandardMaterial,
  DirectionalLight,
  HemisphereLight,
  PointLight,
  Color,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  AmbientLight,
  EdgesGeometry,
  LineBasicMaterial,
  LineSegments,
  Vector3,
  SphereGeometry,
  BackSide,
  PointsMaterial,
  AdditiveBlending,
  Fog,
  ShaderMaterial,
} from 'three';
import {
  Mini3d,
  Label3d,
  Grid,
  Particles,
} from '@/mini3d';
import gsap from 'gsap';
import { InteractionManager } from 'three.interactive';
import emitter from '@/utils/emitter';
import { getSpeakerRealtimeImages } from '@/api';

import { Resource } from '@/mini3d';
import { RadialGradientShader } from '@/mini3d/shader/RadialGradientShader';

export class HouseAssets {
  constructor() {
    this.init();
  }
  init() {
    this.instance = new Resource();
    let base_url = import.meta.env.BASE_URL;
    let assets = [
      {
        type: 'DRACO',
        name: 'house',
        path: base_url + 'house.glb',
      },
    ];
    this.instance.loadAll(assets);
  }
}

export class HouseScreen extends Mini3d {
  constructor(canvas, assets, config, data) {
    super(canvas);
    // 设置渐变背景色 - 从天空蓝到深色
    this.scene.background = new Color(0x1a2332);

    // 添加雾效果实现平滑过渡
    const fogColor = new Color(0x1a2332);
    this.scene.fog = new Fog(fogColor, 40, 200); // 从距离40开始，到200完全融入雾中

    this.camera.instance.position.set(-30, 25, 30);
    this.camera.instance.near = 1;
    this.camera.instance.far = 100000; // 增大远裁剪面以支持无限背景
    this.camera.instance.updateProjectionMatrix();
    this._camHomePos = this.camera.instance.position.clone();
    this._camHomeTarget = this.camera.controls ? this.camera.controls.target.clone() : new Vector3(0, 0, 0);
    this._zoomed = false;
    this._rotationPaused = false; // 默认播放旋转动画
    
    this.interactionManager = new InteractionManager(this.renderer.instance, this.camera.instance, this.canvas);

    this.assets = assets;
    this.data = data;
    this.config = config;
    
    this.rootGroup = new Group();
    this.scene.add(this.rootGroup);

    this.labelGroup = new Group();
    this.rootGroup.add(this.labelGroup);
    this.label3d = new Label3d(this);
    this.label3d.setRenderLevel(10); // 设置标签层级，确保显示在 canvas 之上

    this.houseMesh = null;
    this.houseRotationSpeed = (Math.PI * 2) / 60; // full revolution every 60 seconds
    this.fullscreenEnabled = false;
    
    this.initEnvironment();
    this.init();
  }

  init() {
    this.createHouse();
    this.createGround();
    this.createCeiling();
    this.createGrid(); // 创建网格平面
    this.createParticles(); // 创建上升波纹
    // 仅保留用户指定的两个点位
    this.createUserDefinedPoints();
    this.createAnimations();
  }

  initEnvironment() {
    const ambientLight = new AmbientLight(0xffffff, 0.4);
    this.scene.add(ambientLight);

    const hemisphereLight = new HemisphereLight(0x87ceeb, 0x8b4513, 0.8); // 天蓝色到棕色
    hemisphereLight.position.set(0, 50, 0);
    this.scene.add(hemisphereLight);

    const directionalLight = new DirectionalLight(0xffffff, 1.5);
    directionalLight.position.set(20, 30, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.radius = 5;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 1;
    directionalLight.shadow.camera.far = 100;
    directionalLight.shadow.camera.left = -30;
    directionalLight.shadow.camera.right = 30;
    directionalLight.shadow.camera.top = 30;
    directionalLight.shadow.camera.bottom = -30;
    this.scene.add(directionalLight);

    this.createPointLight({
      color: '#ffffff',
      intensity: 200,
      distance: 50,
      x: 0,
      y: 8,
      z: 0,
    });

    // 环境点光源 - 模拟环境反射
    this.createPointLight({
      color: '#f0f8ff',
      intensity: 100,
      distance: 80,
      x: -10,
      y: 5,
      z: 10,
    });

    this.createPointLight({
      color: '#f0f8ff',
      intensity: 100,
      distance: 80,
      x: 10,
      y: 5,
      z: -10,
    });
  }

  createPointLight(pointParams) {
    const pointLight = new PointLight(
      new Color(pointParams.color),
      pointParams.intensity,
      pointParams.distance,
    );
    pointLight.position.set(pointParams.x, pointParams.y, pointParams.z);
    pointLight.castShadow = false;
    this.scene.add(pointLight);
  }

  createHouse() {
    // 加载房屋模型
    const resource = this.assets?.instance?.getResource('house');
    if (!resource) {
      console.error('Failed to get resource: house');
      return;
    }

    let mesh = resource.scene.clone();
    mesh.userData.type = 'house';

    mesh.scale.set(1, 1, 1);
    mesh.position.set(0, 0, 0);

    mesh.traverse((child) => {
      if (child.isMesh && child.geometry) {
        child.castShadow = true;
        child.receiveShadow = true;

        child.material = new MeshLambertMaterial({
          color: 0x004444,
          transparent: true,
          opacity: 0.5,
        });

        const edges = new EdgesGeometry(child.geometry);
        const edgesMaterial = new LineBasicMaterial({ color: 0x00ffff });
        const line = new LineSegments(edges, edgesMaterial);
        child.add(line);
      }
    });

    this.rootGroup.add(mesh);
    this.houseMesh = mesh;
    return mesh;
  }

  createGround() {
    // 创建无限延伸的地面，带径向渐变效果
    const groundGeometry = new PlaneGeometry(100000, 100000);
    const groundMaterial = new MeshStandardMaterial({
      color: 0x0a1a2a, // 深蓝黑色，科技感背景
      roughness: 0.9,
      metalness: 0.1,
      transparent: true,
      opacity: 1.0,
      fog: true, // 启用雾效果
    });

    // 应用径向渐变着色器，实现从中心到边缘的平滑过渡
    new RadialGradientShader(groundMaterial, {
      centerColor: 0x0a1a2a, // 中心深蓝色
      edgeColor: 0x1a2332, // 边缘与背景色一致
      radius: 150.0, // 渐变半径
      fadeStart: 0.3, // 从30%距离开始淡出
      fadeEnd: 0.85, // 在85%距离完全透明
      centerAlpha: 0.95,
      edgeAlpha: 0.0,
    });

    const ground = new Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2; // 旋转90度使其水平
    ground.position.y = -0.1; // 稍微低于房屋
    ground.receiveShadow = true;
    ground.castShadow = false;

    this.rootGroup.add(ground);
    this.ground = ground;
    return ground;
  }

  createCeiling() {
    // 创建无限半径的半球天花板，与背景色融合
    const ceilingGeometry = new SphereGeometry(50000, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
    const ceilingMaterial = new MeshStandardMaterial({
      color: 0x2a3a52, // 更深的蓝灰色，与背景渐变
      transparent: true,
      opacity: 0.4, // 降低透明度，更柔和
      side: BackSide, // 内表面可见
      depthWrite: false, // 禁用深度写入，使其看起来在无限远处
      fog: true, // 启用雾效果
    });
    const ceiling = new Mesh(ceilingGeometry, ceilingMaterial);
    ceiling.position.y = 0; // 调整到与地面同一水平面
    ceiling.receiveShadow = false; // 无限远处不接收阴影
    ceiling.renderOrder = -1; // 先渲染天花板
    this.rootGroup.add(ceiling);
    this.ceiling = ceiling;
    return ceiling;
  }

  createInfoLabel(item) {
    if (!item) return null;
    const position = item.position || item;
    const imageUrl = item.imageUrl;
    const cameraName = item.cameraName ?? '摄像头';
    const online = item.online ?? true;
    const showAnchor = item.showAnchor ?? true;
    const labelAnchorY = showAnchor ? (position.y + 0.6) : position.y;
    const anchorAtPolylineStart = item.anchorAtPolylineStart ?? false;
    const showActualAnchorDebug = item.showActualAnchorDebug ?? false;
    const containerOffsetStyle = anchorAtPolylineStart
      ? 'left: 20px; top: -163px;'
      : '';
    if (!position || !imageUrl) return null;
    const statusText = online ? '在线' : '离线';
    const statusColor = online ? '#00ff88' : '#888';
    let label = this.label3d.create('', 'house-info-label', true);
    label.init(
      `<div class="house-info-label" style="
          position: relative;
          width: 40px;
          height: 40px;
          pointer-events: none;
        ">
        <div class="house-info-content" style="
          position: absolute;
          left: 50%;
          top: 50%;
          width: 400px;
          height: 300px;
          pointer-events: none;
          ${containerOffsetStyle}
        ">
        <!-- 折线：拆分为水平线与竖直线，便于分别动画 -->
        <div class="line-h" style="
            position: absolute;
            left: 0px;   /* 起点 X */
            top: 0px;    /* 起点 Y */
            width: 110px;  /* 横线长度：到达 box 左边缘 110 - 12 */
            border-top: 2px solid rgba(0,255,255,.8);
          "></div>
        <div class="line-v" style="
            position: absolute;
            left: 110px;   /* 与 box 左边缘对齐 */
            top: 0px;    /* 与横线起点对齐 */
            height: 90px; /* 到达 box 顶边 90 - 12 */
            border-right: 2px solid rgba(0,255,255,.8);
          "></div>

        ${showAnchor ? `
        <!-- 圆点 -->
        <div class="circle outer" style="
            position:absolute; left:12px; top:12px;
            width:12px; height:12px; transform:translate(-50%, -50%);
            border:2px solid rgba(0,255,255,.85);
            border-radius:50%; background:transparent;
            box-shadow:0 0 12px rgba(0,255,255,.35);
          "></div>
        <div class="circle inner" style="
            position:absolute; left:12px; top:12px; transform:translate(-50%,-50%);
            width:6px; height:6px; border-radius:50%;
            background:rgba(0,255,255,.95);
            box-shadow:0 0 10px rgba(0,255,255,.6), 0 0 20px rgba(0,255,255,.35);
          "></div>
        ` : ''}

        <div class="box" style="
            position: absolute;
            left: 110px;
            top: 90px;
            width: 400px;
            height: 300px;
            border: 2px solid rgba(0,255,255,.6);
            background: rgba(0,0,0,.8);
            overflow: hidden;
            box-shadow: 0 0 20px rgba(0,255,255,.3);
            display: flex;
            flex-direction: column;
          ">
          <div class="box-header" style="
            flex: 0 0 50%;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 4px;
            padding: 6px 8px;
            border-bottom: 1px solid rgba(0,255,255,.25);
            min-height: 0;
          ">
            <span class="camera-name" style="
              font-size: 13px;
              font-weight: bold;
              color: #00ffff;
              text-shadow: 0 0 8px rgba(0,255,255,.5);
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
              max-width: 100%;
            ">${cameraName}</span>
            <span class="camera-status" style="
              font-size: 10px;
              color: ${statusColor};
            ">${statusText}</span>
          </div>
          <div class="box-img" style="
            flex: 1;
            min-height: 0;
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
            background: rgba(0,0,0,.3);
          ">
            <img src="${imageUrl}" alt="" style="
              display: block;
              max-width: 100%;
              max-height: 100%;
              width: auto;
              height: auto;
              object-fit: contain;
            " />
          </div>
        </div>
        </div>
      </div>`,
      new Vector3(position.x, labelAnchorY, position.z),
    );
    this.label3d.setLabelStyle(label, 0.015, 'x', Math.PI / 2, 'auto');
    label.element.style.cursor = 'pointer';
    if (showActualAnchorDebug) {
      const debugAnchor = document.createElement('div');
      debugAnchor.style.cssText = `
        position: absolute;
        left: 50%;
        top: 50%;
        width: 0;
        height: 0;
        pointer-events: none;
        z-index: 9999;
      `;
      debugAnchor.innerHTML = `
        <div style="position:absolute;left:-1px;top:-12px;width:2px;height:24px;background:#ff2bd6;box-shadow:0 0 8px rgba(255,43,214,.8);"></div>
        <div style="position:absolute;left:-12px;top:-1px;width:24px;height:2px;background:#ff2bd6;box-shadow:0 0 8px rgba(255,43,214,.8);"></div>
        <div style="position:absolute;left:-4px;top:-4px;width:8px;height:8px;border-radius:50%;background:#ff2bd6;box-shadow:0 0 10px rgba(255,43,214,.95);"></div>
        <div style="position:absolute;left:8px;top:-18px;color:#ff2bd6;font-size:12px;font-weight:700;white-space:nowrap;text-shadow:0 0 6px rgba(255,43,214,.9);">实际锚点</div>
      `;
      label.element.appendChild(debugAnchor);
    }
    // 默认隐藏折线与对话框，待放大时显示
    const lineH = label.element.querySelector('.line-h');
    const lineV = label.element.querySelector('.line-v');
    const boxEl = label.element.querySelector('.box');
    if (lineH) lineH.style.display = 'none';
    if (lineV) lineV.style.display = 'none';
    if (boxEl) boxEl.style.display = 'none';
    // 记录目标长度，便于动画
    const H_LEN = 110; // 与样式保持一致
    const V_LEN = 90; // 与样式保持一致
    label.element.addEventListener('click', (e) => {
      e.stopPropagation();

      if (!this._zoomed) {
        // 不移动相机，仅停止模型转动并展示标签
        // 按序显示折线与对话框（横线 -> 竖线 -> 对话框）
        if (lineH) {
          lineH.style.display = '';
          gsap.set(lineH, { width: 0 });
        }
        if (lineV) {
          lineV.style.display = '';
          gsap.set(lineV, { height: 0 });
        }
        if (boxEl) {
          boxEl.style.display = '';
          gsap.set(boxEl, { opacity: 0, scale: 0.85, transformOrigin: '50% 50%' });
        }

        const tlReveal = gsap.timeline();
        if (lineH) tlReveal.to(lineH, { duration: 0.28, width: H_LEN, ease: 'power1.out' });
        if (lineV) tlReveal.to(lineV, { duration: 0.28, height: V_LEN, ease: 'power1.out' }, '>-0.02');
        if (boxEl) tlReveal.to(boxEl, { duration: 0.32, opacity: 1, scale: 1, ease: 'power2.out' }, '>-0.02');
        
        // 隐藏侧边数据面板
        emitter.$emit('hideDataPanels');
        
        // 暂停模型旋转
        this._rotationPaused = true;
        emitter.$emit('houseRotationPaused', this._rotationPaused);
        this._zoomed = true;
      } else {
        // 相机未移动过，无需恢复；仅按序收起并隐藏（对话框 -> 竖线 -> 横线）
        const tlHide = gsap.timeline({ onComplete: () => {
          if (lineH) lineH.style.display = 'none';
          if (lineV) lineV.style.display = 'none';
          if (boxEl) boxEl.style.display = 'none';
        }});
        if (boxEl) tlHide.to(boxEl, { duration: 0.18, opacity: 0, scale: 0.85, ease: 'power1.in' });
        if (lineV) tlHide.to(lineV, { duration: 0.20, height: 0, ease: 'power1.in' }, '>-0.02');
        if (lineH) tlHide.to(lineH, { duration: 0.20, width: 0, ease: 'power1.in' }, '>-0.02');
        
        // 显示侧边数据面板
        emitter.$emit('showDataPanels');
        
        // 恢复模型旋转
        this._rotationPaused = false;
        emitter.$emit('houseRotationPaused', this._rotationPaused);
        this._zoomed = false;
      }
    });

    const outer = label.element.querySelector('.outer');
    const inner = label.element.querySelector('.inner');
    const box = label.element.querySelector('.box');
    if (outer) {
      gsap.to(outer, {
        duration: 1.8,
        scale: 1.28,
        opacity: 0.55,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        transformOrigin: '50% 50%'
      });
      gsap.to(outer, {
        duration: 1.8,
        boxShadow: '0 0 18px rgba(0,255,255,.55)',
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true
      });
    }
    if (inner) {
      gsap.to(inner, {
        duration: 1.2,
        scale: 1.15,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        transformOrigin: '50% 50%'
      });
    }
    label.setParent(this.labelGroup);
    return label;
  }

  addMarkerAtPoint(point, imageUrl, options = {}) {
    if (!point || !imageUrl) return null;
    const {
      cameraName = '摄像头',
      online = true,
      showAnchor = true,
      showActualAnchorDebug = false,
    } = options;
    
    const data = { 
      position: { x: point.x, y: point.y, z: point.z },
      imageUrl,
      cameraName,
      online,
      showAnchor,
      showActualAnchorDebug,
    };
    
    // 创建可视化标签（上半部分：摄像头名称+在线状态，下半部分：图片撑满）
    const label = this.createInfoLabel(data);
    
    return label;
  }

  // 按用户当前俯视图需求创建设备点位
  createUserDefinedPoints() {
    const devicePoints = [
      { name: '米家智能门锁pro', x: -10.2, y: 2.0, z: -6.8 },
      { name: '小爱触屏音箱8', x: 1, y: 1, z: -5.2, agentId: 'c93bf2ae7cb127e9c3ab36179364580e' },
      { name: '天猫精灵CC8Pro', x: 2.2, y: 1.0, z: -5.4, agentId: '8e30bfcf537e2db22ca14d164f722341' },
      { name: '小米路由器4A千兆版', x: 3.6, y: 0.2, z: 6.8 },
      { name: '红米智能电视', x: -10.8, y: 1.4, z: 0.2 },
      { name: '小米人在传感器2S', x: -10.8, y: 0.4, z: 0.5 },
      { name: '米家多模网关2', x: -10.8, y: 0.4, z: -0.5 },
      { name: '米家摄像头C500 双摄版', x: -10.6, y: 3.8, z: 7.2 },
      { name: '米家客厅吸顶灯', x: -5, y: 3.8, z: 0 },
      { name: '米家扫地机器人5pro', x: -9.7, y: 0.1, z: 6.8 },
      { name: '米家空调（健康风1.5匹）', x: -5, y: 1.3, z: 6.6 },
    ];

    devicePoints.forEach((point) => {
      this.createPointAnchor(point);
      this.createPlanDeviceLabel(point);
    });

    this.createSpeakerRealtimeLabels(devicePoints);
  }

  async createSpeakerRealtimeLabels(devicePoints = []) {
    const targetPoints = devicePoints.filter((point) => point.agentId);
    if (!targetPoints.length) return;

    try {
      const imageMap = await getSpeakerRealtimeImages(targetPoints.map((point) => point.agentId));
      targetPoints.forEach((point) => {
        const imageUrl = imageMap[point.agentId];
        if (!imageUrl) return;
        this.addMarkerAtPoint(point, imageUrl, {
          cameraName: point.name,
          online: true,
          showAnchor: false,
          anchorAtPolylineStart: true,
          showActualAnchorDebug: false,
        });
      });
    } catch (error) {
      console.warn('获取音箱实时图像失败:', error);
    }
  }

  // 使用同心圆锚点替代大黄点（与摄像头点位风格一致）
  createPointAnchor(point) {
    const anchor = this.label3d.create('', 'house-point-anchor', true);
    anchor.init(
      `<div style="position: relative; width: 20px; height: 20px; pointer-events: none;">
        <div class="outer" style="
          position:absolute; left:50%; top:50%; transform:translate(-50%, -50%);
          width:14px; height:14px; border-radius:50%;
          border:2px solid rgba(0,255,255,.85);
          box-shadow:0 0 12px rgba(0,255,255,.35);
        "></div>
        <div class="inner" style="
          position:absolute; left:50%; top:50%; transform:translate(-50%, -50%);
          width:6px; height:6px; border-radius:50%;
          background:rgba(0,255,255,.95);
          box-shadow:0 0 10px rgba(0,255,255,.6), 0 0 20px rgba(0,255,255,.35);
        "></div>
      </div>`,
      new Vector3(point.x, point.y, point.z),
    );
    anchor.setParent(this.labelGroup);
    this.label3d.setLabelStyle(anchor, 0.012, 'x', Math.PI / 2, 'auto');

    const outer = anchor.element.querySelector('.outer');
    const inner = anchor.element.querySelector('.inner');
    if (outer) {
      gsap.to(outer, {
        duration: 1.8,
        scale: 1.3,
        opacity: 0.55,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        transformOrigin: '50% 50%',
      });
    }
    if (inner) {
      gsap.to(inner, {
        duration: 1.2,
        scale: 1.15,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        transformOrigin: '50% 50%',
      });
    }
    return anchor;
  }

  createCoordinateLabel(point) {
    const label = this.label3d.create('', 'house-coordinate-label', true);
    label.init(
      `<div style="
        pointer-events: none;
        min-width: 150px;
        padding: 6px 10px;
        border: 1px solid rgba(255, 204, 0, 0.65);
        background: rgba(0, 0, 0, 0.65);
        color: #ffdd66;
        font-size: 12px;
        line-height: 1.4;
        border-radius: 6px;
        text-shadow: 0 0 8px rgba(255, 204, 0, 0.35);
        box-shadow: 0 0 10px rgba(255, 204, 0, 0.25);
      ">
        <div style="font-weight: bold; margin-bottom: 2px;">${point.name}</div>
        <div>x: ${point.x.toFixed(1)} | y: ${point.y.toFixed(1)} | z: ${point.z.toFixed(1)}</div>
      </div>`,
      new Vector3(point.x, point.y + 1.2, point.z),
    );
    label.setParent(this.labelGroup);
    this.label3d.setLabelStyle(label, 0.012, 'x', Math.PI / 2, 'auto');
    return label;
  }

  createPlanDeviceLabel(point) {
    const label = this.label3d.create('', 'house-device-label', true);
    label.init(
      `<div style="
        pointer-events: none;
        min-width: 180px;
        max-width: 280px;
        padding: 6px 10px;
        border: 1px solid rgba(0, 255, 255, 0.6);
        background: rgba(0, 20, 30, 0.75);
        color: #9dfdff;
        font-size: 12px;
        line-height: 1.35;
        border-radius: 6px;
        box-shadow: 0 0 10px rgba(0, 255, 255, 0.25);
      ">
        <div style="font-weight: bold; margin-bottom: 2px;">${point.name}</div>
      </div>`,
      new Vector3(point.x, point.y + 0.9, point.z),
    );
    label.setParent(this.labelGroup);
    this.label3d.setLabelStyle(label, 0.0105, 'x', Math.PI / 2, 'auto');
    return label;
  }

  createAnimations() {
    // 创建动画时间线
    const tl = gsap.timeline({
      onComplete: () => { },
    });

    tl.pause();
    this.animateTl = tl;

    tl.to(this.camera.instance.position, {
      duration: 2,
      x: -8,
      y: 10,
      z: 20,
      ease: 'circ.out',
    });
  }

  // 创建网格平面
  createGrid() {
    this.grid = new Grid(
      { scene: this.rootGroup, time: this.time },
      {
        position: new Vector3(0, -0.05, 0), // 稍微高于地面
        gridSize: 300, // 增大网格范围到300
        gridDivision: 30, // 增加分割数保持密度
        gridColor: 0x00ffff, // 青色网格线
        shapeSize: 1,
        shapeColor: 0x00eeee, // 青色十字形
        pointSize: 0.15,
        pointColor: 0x004444, // 深青色点阵
        pointLayout: {
          row: 300, // 增加点阵密度以覆盖更大范围
          col: 300,
        },
        pointBlending: AdditiveBlending,
      }
    );
  }

  // 创建上升波纹粒子
  createParticles() {
    this.particles = new Particles(
      { time: this.time },
      {
        num: 20, // 粒子数量
        range: 40, // 运动范围
        speed: 0.05, // 运动速度
        dir: 'up', // 向上运动
        material: new PointsMaterial({
          map: Particles.createTexture(),
          size: 1.5,
          color: 0x00ffff, // 青色粒子
          transparent: true,
          opacity: 0.6,
          depthTest: false,
          depthWrite: false,
          vertexColors: true,
          blending: AdditiveBlending, // 加法混合实现发光效果
          sizeAttenuation: true,
        }),
      }
    );
    
    this.particleGroup = new Group();
    this.particleGroup.name = 'ParticleGroup';
    this.rootGroup.add(this.particleGroup);
    this.particleGroup.rotation.x = -Math.PI / 2; // 旋转90度使粒子垂直上升
    this.particleGroup.position.y = 0; // 从地面开始
    this.particles.setParent(this.particleGroup);
    this.particles.enable = true;
  }

  update(delta = 0) {
    super.update(delta);
    // 只有在未暂停时才旋转模型
    if (!this._rotationPaused) {
      this.rootGroup.rotation.y += delta * this.houseRotationSpeed;
    }
    this.interactionManager && this.interactionManager.update();
  }

  resize() {
    super.resize();
    this.applyFullscreenOffset();
  }

  setFullscreenMode(enabled) {
    if (this.fullscreenEnabled === enabled) {
      return;
    }
    this.fullscreenEnabled = enabled;
    this.applyFullscreenOffset();
  }

  isRotationPaused() {
    return this._rotationPaused;
  }

  toggleRotationPaused() {
    this._rotationPaused = !this._rotationPaused;
    emitter.$emit('houseRotationPaused', this._rotationPaused);
    return this._rotationPaused;
  }

  applyFullscreenOffset() {
    if (!this.fullscreenEnabled) {
      this.rootGroup.position.set(0, 0, 0);
      return;
    }
    const camera = this.camera.instance;
    const controls = this.camera.controls;
    const target = controls ? controls.target : new Vector3(0, 0, 0);
    const distance = camera.position.distanceTo(target);
    const aspect = this.sizes.width / this.sizes.height || 1;
    const fovRad = (camera.fov * Math.PI) / 180;
    const frustumHeight = 2 * Math.tan(fovRad / 2) * distance;
    const frustumWidth = frustumHeight * aspect;
    this.rootGroup.position.set(-frustumWidth * 0.2, frustumHeight * 0.2, 0);
  }

  destroy() {
    super.destroy();
    // 清除时间监听
    this.time.off('tick');
  }
}

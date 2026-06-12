<script setup lang="ts">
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
} from "three";
import {
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  useSlots,
  watch,
} from "vue";
import { Mini3d, Grid, Particles } from "@/mini3d";
import { Resource } from "@/mini3d/utils/Resource";
import gsap from "gsap";
import { RadialGradientShader } from "@/mini3d/shader/RadialGradientShader";
import type { HouseScreenBindings } from "./houseScreenInjection";
import HouseMarkerAnchorDevice from "./HouseMarkerAnchorDevice.vue";
import HouseYuyinDevice from "./HouseYuyinDevice.vue";
import HouseHaCameraDevice from "./HouseHaCameraDevice.vue";
import {
  SPEAKER_AGENT_TMALL,
  SPEAKER_AGENT_XIAOAI,
} from "./houseMarkerConstants";
import { HOUSE_SCREEN_KEY } from "./houseScreenInjection";

type HouseSceneConfig = {
  rotationPaused?: boolean;
  rotationSpeed?: number;
};

class HouseScreen extends Mini3d implements HouseScreenBindings {
  _camHomePos: Vector3;
  _camHomeTarget: Vector3;
  _zoomed: boolean;
  _rotationPaused: boolean;
  assets: Resource;
  config: HouseSceneConfig;
  rootGroup: Group;
  houseMesh: Mesh | null;
  houseRotationSpeed: number;
  fullscreenEnabled: boolean;
  animateTl?: gsap.core.Timeline;
  grid: Grid | undefined;
  particles: Particles | undefined;
  particleGroup: Group | undefined;
  ground: Mesh | undefined;
  ceiling: Mesh | undefined;

  constructor(
    canvas: HTMLCanvasElement,
    assets: Resource,
    config: HouseSceneConfig = {},
  ) {
    super(canvas);
    this.scene.background = new Color(0x1a2332);

    const fogColor = new Color(0x1a2332);
    this.scene.fog = new Fog(fogColor, 40, 200);

    this.camera.instance.position.set(-30, 25, 30);
    this.camera.instance.near = 1;
    this.camera.instance.far = 100000;
    this.camera.instance.updateProjectionMatrix();
    this._camHomePos = this.camera.instance.position.clone();
    this._camHomeTarget = this.camera.controls
      ? this.camera.controls.target.clone()
      : new Vector3(0, 0, 0);
    this._zoomed = false;
    this._rotationPaused = config.rotationPaused ?? false;

    this.assets = assets;
    this.config = config;

    this.rootGroup = new Group();
    this.scene.add(this.rootGroup);

    this.houseMesh = null;
    this.houseRotationSpeed = config.rotationSpeed ?? (Math.PI * 2) / 60;
    this.fullscreenEnabled = false;

    this.initEnvironment();
    this.init();
  }

  init() {
    this.createHouse();
    this.createGround();
    this.createCeiling();
    this.createGrid();
    this.createParticles();
    this.createAnimations();
  }

  initEnvironment() {
    const ambientLight = new AmbientLight(0xffffff, 0.4);
    this.scene.add(ambientLight);

    const hemisphereLight = new HemisphereLight(0x87ceeb, 0x8b4513, 0.8);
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
      color: "#ffffff",
      intensity: 200,
      distance: 50,
      x: 0,
      y: 8,
      z: 0,
    });

    this.createPointLight({
      color: "#f0f8ff",
      intensity: 100,
      distance: 80,
      x: -10,
      y: 5,
      z: 10,
    });

    this.createPointLight({
      color: "#f0f8ff",
      intensity: 100,
      distance: 80,
      x: 10,
      y: 5,
      z: -10,
    });
  }

  createPointLight(pointParams: {
    color: string;
    intensity: number;
    distance: number;
    x: number;
    y: number;
    z: number;
  }) {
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
    const resource = this.assets?.getResource("house");
    if (!resource) {
      console.error("Failed to get resource: house");
      return;
    }

    const mesh = resource.scene.clone();
    mesh.userData.type = "house";

    mesh.scale.set(0.15, 0.15, 0.15);
    mesh.position.set(0, 0, 0);

    mesh.traverse((child: any) => {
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
    const groundGeometry = new PlaneGeometry(100000, 100000);
    const groundMaterial = new MeshStandardMaterial({
      color: 0x0a1a2a,
      roughness: 0.9,
      metalness: 0.1,
      transparent: true,
      opacity: 1.0,
      fog: true,
    });

    new RadialGradientShader(groundMaterial, {
      centerColor: 0x0a1a2a,
      edgeColor: 0x1a2332,
      radius: 150.0,
      fadeStart: 0.3,
      fadeEnd: 0.85,
      centerAlpha: 0.95,
      edgeAlpha: 0.0,
    });

    const ground = new Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.1;
    ground.receiveShadow = true;
    ground.castShadow = false;

    this.rootGroup.add(ground);
    this.ground = ground;
    return ground;
  }

  createCeiling() {
    const ceilingGeometry = new SphereGeometry(
      50000,
      64,
      32,
      0,
      Math.PI * 2,
      0,
      Math.PI / 2,
    );
    const ceilingMaterial = new MeshStandardMaterial({
      color: 0x2a3a52,
      transparent: true,
      opacity: 0.4,
      side: BackSide,
      depthWrite: false,
      fog: true,
    });
    const ceiling = new Mesh(ceilingGeometry, ceilingMaterial);
    ceiling.position.y = 0;
    ceiling.receiveShadow = false;
    ceiling.renderOrder = -1;
    this.rootGroup.add(ceiling);
    this.ceiling = ceiling;
    return ceiling;
  }

  createAnimations() {
    const tl = gsap.timeline({
      onComplete: () => {},
    });

    tl.pause();
    this.animateTl = tl;

    tl.to(this.camera.instance.position, {
      duration: 2,
      x: -8,
      y: 10,
      z: 20,
      ease: "circ.out",
    });
  }

  createGrid() {
    this.grid = new Grid(
      { scene: this.rootGroup, time: this.time },
      {
        position: new Vector3(0, -0.05, 0),
        gridSize: 300,
        gridDivision: 30,
        gridColor: 0x00ffff,
        shapeSize: 1,
        shapeColor: 0x00eeee,
        pointSize: 0.15,
        pointColor: 0x004444,
        pointLayout: {
          row: 300,
          col: 300,
        },
        pointBlending: AdditiveBlending,
      },
    );
  }

  createParticles() {
    this.particles = new Particles(
      { time: this.time },
      {
        num: 20,
        range: 40,
        speed: 0.05,
        dir: "up",
        material: new PointsMaterial({
          map: Particles.createTexture(),
          size: 1.5,
          color: 0x00ffff,
          transparent: true,
          opacity: 0.6,
          depthTest: false,
          depthWrite: false,
          vertexColors: true,
          blending: AdditiveBlending,
          sizeAttenuation: true,
        }),
      },
    );

    this.particleGroup = new Group();
    this.particleGroup.name = "ParticleGroup";
    this.rootGroup.add(this.particleGroup);
    this.particleGroup.rotation.x = -Math.PI / 2;
    this.particleGroup.position.y = 0;
    this.particles.setParent(this.particleGroup);
    this.particles.enable = true;
  }

  update(delta = 0) {
    super.update(delta);
    if (!this._rotationPaused) {
      this.rootGroup.rotation.y += delta * this.houseRotationSpeed;
    }
  }

  resize() {
    super.resize();
    this.applyFullscreenOffset();
  }

  setFullscreenMode(enabled: boolean) {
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
    return this._rotationPaused;
  }

  setRotationPaused(paused: boolean) {
    this._rotationPaused = !!paused;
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
}

const props = withDefaults(
  defineProps<{
    rotationPaused?: boolean;
    rotationSpeed?: number;
    carouselEnabled?: boolean;
  }>(),
  {
    rotationPaused: false,
    rotationSpeed: (Math.PI * 2) / 60,
    carouselEnabled: true,
  },
);

const emit = defineEmits<{
  (e: "panel-visibility-change", visible: boolean): void;
  (e: "rotation-paused-change", paused: boolean): void;
}>();

const slots = useSlots();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const activeCanvasScreen = shallowRef<HouseScreen | null>(null);
provide(HOUSE_SCREEN_KEY, activeCanvasScreen);

const assets = shallowRef<Resource | null>(null);
const activeMarkerId = ref<string | null>(null);
const carouselMarkerIds = [
  "marker-speaker-xiaoai",
  "marker-speaker-tmall",
  "marker-camera-c500",
  "marker-camera-2k-2d07",
];
let carouselTimer: number | null = null;

const handleFullscreenChange = () => {
  activeCanvasScreen.value?.setFullscreenMode?.(!!document.fullscreenElement);
};

function syncSceneState() {
  const hasActiveMarker = !!activeMarkerId.value;
  const paused = props.rotationPaused;
  activeCanvasScreen.value?.setRotationPaused(paused);
  emit("panel-visibility-change", !hasActiveMarker);
  emit("rotation-paused-change", paused);
}

function clearCarouselTimer() {
  if (carouselTimer !== null) {
    window.clearTimeout(carouselTimer);
    carouselTimer = null;
  }
}

function pickNextCarouselMarker() {
  const candidates = carouselMarkerIds.filter(
    (id) => id !== activeMarkerId.value,
  );
  const pool = candidates.length ? candidates : carouselMarkerIds;
  return pool[Math.floor(Math.random() * pool.length)] ?? null;
}

function scheduleCarouselNext(delay = 5000) {
  if (!props.carouselEnabled) return;
  clearCarouselTimer();
  carouselTimer = window.setTimeout(() => {
    if (!props.carouselEnabled) return;
    activeMarkerId.value = null;
    syncSceneState();

    carouselTimer = window.setTimeout(() => {
      if (!props.carouselEnabled) return;
      const nextMarkerId = pickNextCarouselMarker();
      if (nextMarkerId) {
        activeMarkerId.value = nextMarkerId;
        syncSceneState();
      }
      scheduleCarouselNext(5000);
    }, 900);
  }, delay);
}

function startMarkerCarousel() {
  if (!props.carouselEnabled) return;
  clearCarouselTimer();
  const nextMarkerId = pickNextCarouselMarker();
  if (nextMarkerId) {
    activeMarkerId.value = nextMarkerId;
    syncSceneState();
  }
  scheduleCarouselNext(5000);
}

function handleToggleMarker(markerId: string) {
  activeMarkerId.value = activeMarkerId.value === markerId ? null : markerId;
  syncSceneState();
  if (props.carouselEnabled) {
    scheduleCarouselNext(5000);
  }
}

onMounted(() => {
  const canvas = canvasRef.value;
  if (!canvas) {
    console.error("Canvas element not found in HouseCanvas.");
    return;
  }

  const assetResource = new Resource();
  const baseUrl = import.meta.env.BASE_URL;
  assetResource.loadAll([
    {
      type: "DRACO",
      name: "house",
      path: baseUrl + "house.glb",
    },
  ]);
  assets.value = assetResource;
  assets.value.on("onLoad", async () => {
    if (!canvas || !assets.value) return;

    activeCanvasScreen.value = new HouseScreen(canvas, assets.value, {
      rotationPaused: props.rotationPaused,
      rotationSpeed: props.rotationSpeed,
    });
    const screen = activeCanvasScreen.value;

    syncSceneState();
    handleFullscreenChange();
    screen.time.resume();
    screen.animateTl?.timeScale(1);
    screen.animateTl?.play();
    startMarkerCarousel();
  });

  document.addEventListener("fullscreenchange", handleFullscreenChange);
});

watch(
  () => props.rotationPaused,
  () => syncSceneState(),
);

watch(
  () => props.rotationSpeed,
  (speed) => {
    if (activeCanvasScreen.value) {
      activeCanvasScreen.value.houseRotationSpeed = speed;
    }
  },
);

watch(
  () => props.carouselEnabled,
  (enabled) => {
    clearCarouselTimer();
    if (!enabled) {
      activeMarkerId.value = null;
      syncSceneState();
      return;
    }
    startMarkerCarousel();
  },
);

onBeforeUnmount(() => {
  clearCarouselTimer();
  document.removeEventListener("fullscreenchange", handleFullscreenChange);
  activeCanvasScreen.value?.setFullscreenMode?.(false);
  if (activeCanvasScreen.value?.animateTl) {
    activeCanvasScreen.value.animateTl.kill();
  }
  activeCanvasScreen.value?.destroy();
  activeCanvasScreen.value = null;

  assets.value?.destroy();
  assets.value = null;
});
</script>

<template>
  <div class="absolute inset-0 z-[1]">
    <canvas
      id="canvas-screen"
      ref="canvasRef"
      class="absolute inset-0 h-full w-full"
    />
    <div class="pointer-events-none absolute inset-0 z-30">
      <HouseMarkerAnchorDevice
        marker-id="marker-door-lock"
        name="电脑"
        :local-x="0.8"
        :local-y="0"
        :local-z="3.5"
        :active="activeMarkerId === 'marker-door-lock'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>
      <HouseYuyinDevice
        device-id="marker-speaker-xiaoai"
        :agent-id="SPEAKER_AGENT_XIAOAI"
        name="智能门锁"
        :local-x="0.8"
        :local-y="-2.5"
        :local-z="3.5"
        :active="activeMarkerId === 'marker-speaker-xiaoai'"
        @toggle="handleToggleMarker"
      >
        <template v-if="slots.card" #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template v-if="slots['speaker-card']" #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseYuyinDevice>

      <HouseYuyinDevice
        device-id="marker-speaker-tmall"
        :agent-id="SPEAKER_AGENT_TMALL"
        name="智能路由器"
        :local-x="0.8"
        :local-y="1.8"
        :local-z="3.5"
        :active="activeMarkerId === 'marker-speaker-tmall'"
        @toggle="handleToggleMarker"
      >
        <template v-if="slots.card" #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template v-if="slots['speaker-card']" #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseYuyinDevice>

      <HouseMarkerAnchorDevice
        marker-id="marker-router-4a"
        name="小米摄像头"
        :local-x="0.8"
        :local-y="3.2"
        :local-z="4.5"
        :active="activeMarkerId === 'marker-router-4a'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>

      <HouseMarkerAnchorDevice
        marker-id="marker-tv"
        name="大华摄像头"
        :local-x="0.8"
        :local-y="3.2"
        :local-z="5.8"
        :active="activeMarkerId === 'marker-tv'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>
      <!-- 
      <HouseMarkerAnchorDevice
        marker-id="marker-presence"
        name="小米人在传感器2S"
        :local-x="-10.8"
        :local-y="0.5"
        :local-z="0.4"
        :active="activeMarkerId === 'marker-presence'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>
      <HouseMarkerAnchorDevice
        marker-id="marker-gateway"
        name="米家多模网关2"
        :local-x="-10.8"
        :local-y="-0.5"
        :local-z="0.4"
        :active="activeMarkerId === 'marker-gateway'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>
     
      <HouseHaCameraDevice
        device-id="marker-camera-c500"
        entity-id="camera.xiaomi_2k_770a"
        name="小米摄像头770A"
        :local-x="-10.6"
        :local-y="7.2"
        :local-z="3.8"
        :active="activeMarkerId === 'marker-camera-c500'"
        @toggle="handleToggleMarker"
      />
      <HouseHaCameraDevice
        device-id="marker-camera-2k-2d07"
        entity-id="camera.xiaomi_2k_2d07"
        name="小米摄像头2D07"
        :local-x="-8.9"
        :local-y="6.4"
        :local-z="3.2"
        :active="activeMarkerId === 'marker-camera-2k-2d07'"
        @toggle="handleToggleMarker"
      />
      <HouseMarkerAnchorDevice
        marker-id="marker-ceiling-light"
        name="米家客厅吸顶灯"
        :local-x="-5"
        :local-y="0"
        :local-z="3.8"
        :active="activeMarkerId === 'marker-ceiling-light'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>
      <HouseMarkerAnchorDevice
        marker-id="marker-vacuum"
        name="米家扫地机器人5pro"
        :local-x="-9.7"
        :local-y="6.8"
        :local-z="0.1"
        :active="activeMarkerId === 'marker-vacuum'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>
      <HouseMarkerAnchorDevice
        marker-id="marker-ac"
        name="米家空调（健康风1.5匹）"
        :local-x="-5"
        :local-y="6.6"
        :local-z="1.3"
        :active="activeMarkerId === 'marker-ac'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice> -->
    </div>
  </div>
</template>

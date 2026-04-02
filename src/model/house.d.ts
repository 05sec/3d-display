import type {
  Scene,
  Group,
  Vector3,
  PerspectiveCamera,
  WebGLRenderer,
  PointLight,
  Mesh
} from 'three'
import type { GSAPTimeline } from 'gsap'

// Minimal types for runtime classes used by House modules
export type ResourceAsset = {
  type: string
  name: string
  path: string
}

export class Resource {
  constructor(options?: { dracoPath?: string })
  itemsLoaded: number
  itemsTotal: number
  assets: Array<{ type: string; name: string; path: string; data: unknown }>
  loadAll(assets: ResourceAsset[]): Promise<unknown[]>
  getResource(name: string): any
  on(event: 'onProgress', cb: (url: string, itemsLoaded: number, itemsTotal: number) => void): void
  on(event: 'onLoad', cb: () => void): void
  on(event: 'onError', cb: (err: unknown) => void): void
  off(event: string, cb?: Function): void
  destroy(): void
}

export type CameraControls = {
  target: Vector3
  update(): void
}

export type CameraController = {
  instance: PerspectiveCamera
  controls?: CameraControls
}

export class Mini3d {
  constructor(canvas: HTMLCanvasElement)
  canvas: HTMLCanvasElement
  scene: Scene
  sizes: { width: number; height: number }
  camera: CameraController
  renderer: { instance: WebGLRenderer }
  time: {
    resume(): void
    on(event: 'tick', cb: (delta: number, elapsedTime: number) => void): void
    off(event: string, cb?: Function): void
  }
  update(): void
  destroy(): void
}

export class HouseAssets {
  constructor()
  instance: Resource
  init(): void
}

export type PointLightParams = {
  color: string
  intensity: number
  distance: number
  x: number
  y: number
  z: number
}

export class HouseScreen extends Mini3d {
  constructor(canvas: HTMLCanvasElement, assets: HouseAssets, config?: unknown)

  // state
  _camHomePos: Vector3
  _camHomeTarget: Vector3
  _zoomed: boolean

  // externals
  assets: HouseAssets
  rootGroup: Group
  animateTl?: GSAPTimeline
  houseMesh: Mesh | null
  houseRotationSpeed: number
  fullscreenEnabled: boolean

  // lifecycle / logic
  init(): void
  initEnvironment(): void
  createPointLight(params: PointLightParams): PointLight
  createHouse(): Mesh | null
  createGround(): Mesh
  createCeiling(): Mesh
  createAnimations(): void
  update(delta?: number): void
  resize(): void
  setFullscreenMode(enabled: boolean): void
  isRotationPaused(): boolean
  toggleRotationPaused(): boolean
  setRotationPaused(paused: boolean): boolean
  destroy(): void
}

export {};


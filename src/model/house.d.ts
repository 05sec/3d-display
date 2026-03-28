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
  camera: CameraController
  renderer: { instance: WebGLRenderer }
  time: { resume(): void; off(event: string, cb?: Function): void }
  update(): void
  destroy(): void
}

export type Label3dInstance = {
  element: HTMLElement
  setParent(group: Group): void
}

export class Label3d {
  constructor(screen: Mini3d)
  create(html: string, className?: string, useHtml?: boolean): Label3dInstance
  setLabelStyle(label: Label3dInstance, scale: number, axis: 'x' | 'y' | 'z', rotation: number, align?: string): void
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
  constructor(canvas: HTMLCanvasElement, assets: HouseAssets, config: unknown, data: unknown)

  // state
  clicked: boolean
  _camHomePos: Vector3
  _camHomeTarget: Vector3
  _zoomed: boolean

  // externals
  interactionManager: unknown
  assets: HouseAssets
  data: unknown
  labelGroup: Group
  label3d: Label3d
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
  createInfoLabel(item: { position: Vector3; imageUrl: string; cameraName?: string; online?: boolean }): Label3dInstance | null
  addMarkerAtPoint(point: Vector3, imageUrl: string, options?: { cameraName?: string; online?: boolean }): Label3dInstance | null
  createAnimations(): void
  update(delta?: number): void
  resize(): void
  setFullscreenMode(enabled: boolean): void
  isRotationPaused(): boolean
  toggleRotationPaused(): boolean
  destroy(): void
}

export {};


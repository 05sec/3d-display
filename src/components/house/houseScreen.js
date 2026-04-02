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
} from 'three';
import { Mini3d, Grid, Particles } from '@/mini3d';
import gsap from 'gsap';
import { RadialGradientShader } from '@/mini3d/shader/RadialGradientShader';

/**
 * 大屏房屋 Three 场景（原 model/house.js 中的 HouseScreen，与 HouseCanvas 同目录维护）
 */
export class HouseScreen extends Mini3d {
  constructor(canvas, assets, config = {}) {
    super(canvas);
    this.scene.background = new Color(0x1a2332);

    const fogColor = new Color(0x1a2332);
    this.scene.fog = new Fog(fogColor, 40, 200);

    this.camera.instance.position.set(-30, 25, 30);
    this.camera.instance.near = 1;
    this.camera.instance.far = 100000;
    this.camera.instance.updateProjectionMatrix();
    this._camHomePos = this.camera.instance.position.clone();
    this._camHomeTarget = this.camera.controls ? this.camera.controls.target.clone() : new Vector3(0, 0, 0);
    this._zoomed = false;
    this._rotationPaused = true;

    this.assets = assets;
    this.config = config;

    this.rootGroup = new Group();
    this.scene.add(this.rootGroup);

    this.houseMesh = null;
    this.houseRotationSpeed = (Math.PI * 2) / 60;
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
      color: '#ffffff',
      intensity: 200,
      distance: 50,
      x: 0,
      y: 8,
      z: 0,
    });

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
    const resource = this.assets?.instance?.getResource('house');
    if (!resource) {
      console.error('Failed to get resource: house');
      return;
    }

    const mesh = resource.scene.clone();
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
    const ceilingGeometry = new SphereGeometry(50000, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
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
      ease: 'circ.out',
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
        dir: 'up',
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
    this.particleGroup.name = 'ParticleGroup';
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
    return this._rotationPaused;
  }

  setRotationPaused(paused) {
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

  destroy() {
    super.destroy();
  }
}

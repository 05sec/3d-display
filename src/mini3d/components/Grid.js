import {
  Mesh,
  DoubleSide,
  Vector2,
  Vector3,
  Shape,
  ShapeGeometry,
  MeshBasicMaterial,
  GridHelper,
  Group,
  BufferGeometry,
  BufferAttribute,
  PointsMaterial,
  Points,
  AdditiveBlending,
  NormalBlending,
  MultiplyBlending,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils';
import { DiffuseShader } from '../shader/DiffuseShader';
export class Grid {
  constructor({ scene, time }, options) {
    this.scene = scene;
    this.time = time;
    this.instance = null;
    let defaultOptions = {
      position: new Vector3(0, 0, 0),
      gridSize: 100,
      gridDivision: 20,
      gridColor: 0x28373a,
      shapeSize: 1,
      shapeColor: 0x8e9b9e,
      pointSize: 0.2,
      pointColor: 0x28373a,
      pointLayout: {
        row: 200,
        col: 200,
      },
      pointBlending: NormalBlending,
    };
    this.options = Object.assign({}, defaultOptions, options);
    this.init();
  }
  init() {
    let group = new Group();
    group.name = 'Grid';
    let grid = this.createGridHelp();
    let shapes = this.createShapes();
    let points = this.createPoint();
    group.add(grid, shapes, points);
    group.position.copy(this.options.position);
    this.instance = group;
    this.scene.add(group);
  }
  createShapes() {
    let { gridSize, gridDivision, shapeSize, shapeColor } = this.options;
    let shapeSpace = gridSize / gridDivision;
    let range = gridSize / 2;
    let shapeMaterial = new MeshBasicMaterial({
      color: shapeColor,
      side: DoubleSide,
      transparent: true,
      opacity: 1.0,
    });
    
    // 为形状添加径向渐变透明度效果
    shapeMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uRadius = { value: gridSize / 2 };
      shader.uniforms.uFadeStart = { value: 0.4 };
      shader.uniforms.uFadeEnd = { value: 0.95 };
      
      shader.vertexShader = shader.vertexShader.replace(
        'void main() {',
        `
          varying vec3 vPosition;
          void main() {
            vPosition = position;
        `
      );
      
      shader.fragmentShader = shader.fragmentShader.replace(
        'void main() {',
        `
          varying vec3 vPosition;
          uniform float uRadius;
          uniform float uFadeStart;
          uniform float uFadeEnd;
          void main() {
        `
      );
      
      shader.fragmentShader = shader.fragmentShader.replace(
        'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
        `
          // 计算径向距离（考虑旋转后的坐标）
          float dist = length(vPosition.xy);
          float normalizedDist = clamp(dist / uRadius, 0.0, 1.0);
          
          // 平滑渐变
          float fadeFactor = smoothstep(uFadeStart, uFadeEnd, normalizedDist);
          float finalAlpha = mix(1.0, 0.0, fadeFactor);
          
          gl_FragColor = vec4(outgoingLight, diffuseColor.a * finalAlpha);
        `
      );
    };
    
    let shapeGeometrys = [];
    for (let i = 0; i < gridDivision + 1; i++) {
      for (let j = 0; j < gridDivision + 1; j++) {
        let shapeGeometry = this.createPlus(shapeSize);
        shapeGeometry.translate(
          -range + i * shapeSpace,
          -range + j * shapeSpace,
          0,
        );
        shapeGeometrys.push(shapeGeometry);
      }
    }
    let geometry = mergeGeometries(shapeGeometrys);
    let shapeMesh = new Mesh(geometry, shapeMaterial);
    shapeMesh.renderOrder = -1;
    shapeMesh.rotateX(-Math.PI / 2);
    shapeMesh.position.y += 0.01;
    return shapeMesh;
  }
  createGridHelp() {
    let { gridSize, gridDivision, gridColor } = this.options;
    let gridHelp = new GridHelper(gridSize, gridDivision, gridColor, gridColor);
    
    // 为网格线添加径向渐变透明度效果
    if (gridHelp.material) {
      gridHelp.material.transparent = true;
      gridHelp.material.opacity = 0.8;
      
      // 自定义着色器以实现径向渐变透明效果
      gridHelp.material.onBeforeCompile = (shader) => {
        shader.uniforms.uRadius = { value: gridSize / 2 };
        shader.uniforms.uFadeStart = { value: 0.4 };
        shader.uniforms.uFadeEnd = { value: 0.95 };
        
        shader.vertexShader = shader.vertexShader.replace(
          'void main() {',
          `
            varying vec3 vPosition;
            void main() {
              vPosition = position;
          `
        );
        
        shader.fragmentShader = shader.fragmentShader.replace(
          'void main() {',
          `
            varying vec3 vPosition;
            uniform float uRadius;
            uniform float uFadeStart;
            uniform float uFadeEnd;
            void main() {
          `
        );
        
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
            #ifdef OPAQUE
            diffuseColor.a = 1.0;
            #endif
            
            // 计算径向距离
            float dist = length(vPosition.xz);
            float normalizedDist = clamp(dist / uRadius, 0.0, 1.0);
            
            // 平滑渐变
            float fadeFactor = smoothstep(uFadeStart, uFadeEnd, normalizedDist);
            float finalAlpha = mix(1.0, 0.0, fadeFactor);
            
            gl_FragColor = vec4(outgoingLight, diffuseColor.a * finalAlpha);
          `
        );
      };
    }
    
    return gridHelp;
  }
  createPoint() {
    let { gridSize, pointSize, pointColor, pointBlending, pointLayout } =
      this.options;
    const rows = pointLayout.row;
    const cols = pointLayout.col;
    const positions = new Float32Array(rows * cols * 3);
    const alphas = new Float32Array(rows * cols); // 存储每个点的透明度
    
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        let x = (i / (rows - 1)) * gridSize - gridSize / 2;
        let y = 0;
        let z = (j / (cols - 1)) * gridSize - gridSize / 2;
        let index = (i * cols + j) * 3;
        positions[index] = x;
        positions[index + 1] = y;
        positions[index + 2] = z;
        
        // 计算径向距离并设置透明度
        let dist = Math.sqrt(x * x + z * z);
        let normalizedDist = Math.min(dist / (gridSize / 2), 1.0);
        let fadeStart = 0.4;
        let fadeEnd = 0.95;
        let fadeFactor = Math.max(0, Math.min(1, (normalizedDist - fadeStart) / (fadeEnd - fadeStart)));
        // 使用平滑插值
        fadeFactor = fadeFactor * fadeFactor * (3 - 2 * fadeFactor); // smoothstep
        alphas[i * cols + j] = 1.0 - fadeFactor;
      }
    }
    
    var geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('alpha', new BufferAttribute(alphas, 1));
    
    let material = new PointsMaterial({
      size: pointSize,
      sizeAttenuation: true,
      color: pointColor,
      blending: pointBlending,
      transparent: true,
      opacity: 1.0,
      vertexColors: false,
    });
    
    // 自定义着色器以使用顶点透明度
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        'void main() {',
        `
          attribute float alpha;
          varying float vAlpha;
          void main() {
            vAlpha = alpha;
        `
      );
      
      shader.fragmentShader = shader.fragmentShader.replace(
        'void main() {',
        `
          varying float vAlpha;
          void main() {
        `
      );
      
      shader.fragmentShader = shader.fragmentShader.replace(
        'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
        `
          gl_FragColor = vec4(outgoingLight, diffuseColor.a * vAlpha);
        `
      );
    };
    
    const particles = new Points(geometry, material);

    return particles;
  }
  setPointMode() {}

  createPlus(shapeSize = 50) {
    let w = shapeSize / 6 / 3;
    let h = shapeSize / 3;
    let points = [
      new Vector2(-h, -w),
      new Vector2(-w, -w),
      new Vector2(-w, -h),
      new Vector2(w, -h),
      new Vector2(w, -h),
      new Vector2(w, -w),
      new Vector2(h, -w),
      new Vector2(h, w),
      new Vector2(w, w),
      new Vector2(w, h),
      new Vector2(-w, h),
      new Vector2(-w, w),
      new Vector2(-h, w),
    ];
    let shape = new Shape(points);
    let shapeGeometry = new ShapeGeometry(shape, 24);
    return shapeGeometry;
  }
}

import { Color } from 'three';

/**
 * RadialGradientShader - 径向渐变着色器
 * 用于创建从中心到边缘的平滑渐变透明效果
 */
export class RadialGradientShader {
  constructor(material, config) {
    this.shader = null;
    this.config = Object.assign(
      {
        centerColor: 0x0a1a2a, // 中心颜色
        edgeColor: 0x0a1a2a, // 边缘颜色
        radius: 50.0, // 渐变半径
        fadeStart: 0.3, // 开始淡出的位置 (0-1)
        fadeEnd: 0.9, // 完全透明的位置 (0-1)
        centerAlpha: 1.0, // 中心透明度
        edgeAlpha: 0.0, // 边缘透明度
      },
      config,
    );
    this.init(material);
  }

  init(material) {
    let { centerColor, edgeColor, radius, fadeStart, fadeEnd, centerAlpha, edgeAlpha } = this.config;
    
    material.onBeforeCompile = (shader) => {
      this.shader = shader;

      shader.uniforms = {
        ...shader.uniforms,
        uCenterColor: { value: new Color(centerColor) },
        uEdgeColor: { value: new Color(edgeColor) },
        uRadius: { value: radius },
        uFadeStart: { value: fadeStart },
        uFadeEnd: { value: fadeEnd },
        uCenterAlpha: { value: centerAlpha },
        uEdgeAlpha: { value: edgeAlpha },
      };

      shader.vertexShader = shader.vertexShader.replace(
        'void main() {',
        `
          varying vec3 vPosition;
          void main() {
            vPosition = position;
        `,
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        'void main() {',
        `
          varying vec3 vPosition;
          uniform vec3 uCenterColor;
          uniform vec3 uEdgeColor;
          uniform float uRadius;
          uniform float uFadeStart;
          uniform float uFadeEnd;
          uniform float uCenterAlpha;
          uniform float uEdgeAlpha;
        
          void main() {
        `,
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        /* glsl */ `
          #ifdef OPAQUE
          diffuseColor.a = 1.0;
          #endif
          
          #ifdef USE_TRANSMISSION
          diffuseColor.a *= transmissionAlpha + 0.1;
          #endif
          
          // 计算到中心的距离
          float dist = length(vPosition.xz);
          float normalizedDist = clamp(dist / uRadius, 0.0, 1.0);
          
          // 计算渐变系数
          float gradientFactor = smoothstep(uFadeStart, uFadeEnd, normalizedDist);
          
          // 混合颜色
          vec3 finalColor = mix(uCenterColor, uEdgeColor, gradientFactor);
          
          // 混合透明度
          float finalAlpha = mix(uCenterAlpha, uEdgeAlpha, gradientFactor);
          
          // 应用到输出
          outgoingLight = outgoingLight * finalColor;
          
          gl_FragColor = vec4(outgoingLight, diffuseColor.a * finalAlpha);
        `,
      );
    };
  }

  // 更新着色器参数
  update(params) {
    if (!this.shader) return;
    
    if (params.centerColor !== undefined) {
      this.shader.uniforms.uCenterColor.value.set(params.centerColor);
    }
    if (params.edgeColor !== undefined) {
      this.shader.uniforms.uEdgeColor.value.set(params.edgeColor);
    }
    if (params.radius !== undefined) {
      this.shader.uniforms.uRadius.value = params.radius;
    }
    if (params.fadeStart !== undefined) {
      this.shader.uniforms.uFadeStart.value = params.fadeStart;
    }
    if (params.fadeEnd !== undefined) {
      this.shader.uniforms.uFadeEnd.value = params.fadeEnd;
    }
    if (params.centerAlpha !== undefined) {
      this.shader.uniforms.uCenterAlpha.value = params.centerAlpha;
    }
    if (params.edgeAlpha !== undefined) {
      this.shader.uniforms.uEdgeAlpha.value = params.edgeAlpha;
    }
  }
}


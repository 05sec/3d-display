declare module '@/mini3d' {
  import type { PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
  export class Resource {
    constructor(options?: { dracoPath?: string });
    loadAll(assets: Array<{ type: string; name: string; path: string }>): Promise<unknown[]>;
    getResource(name: string): any;
    on(event: 'onLoad', cb: () => void): void;
    off(event: string, cb?: Function): void;
    destroy(): void;
  }

  export class Mini3d {
    constructor(canvas: HTMLCanvasElement);
    scene: Scene;
    sizes: { width: number; height: number };
    camera: {
      instance: PerspectiveCamera;
      controls?: {
        target: Vector3;
      };
    };
    renderer: {
      instance: WebGLRenderer;
    };
    time: {
      resume(): void;
      on(event: 'tick', cb: (delta: number, elapsedTime: number) => void): void;
      off(event: string, cb?: Function): void;
    };
    update(delta?: number): void;
    resize(): void;
    destroy(): void;
  }

  export class Grid {
    constructor(context: any, options: any);
  }

  export class Particles {
    static createTexture(): any;
    constructor(context: any, options: any);
    setParent(parent: any): void;
    enable: boolean;
  }
}

declare module '@/mini3d/shader/RadialGradientShader' {
  export class RadialGradientShader {
    constructor(material: any, options: any);
  }
}

declare module '@/mini3d/utils/Resource' {
  export class Resource {
    constructor(options?: { dracoPath?: string });
    loadAll(assets: Array<{ type: string; name: string; path: string }>): Promise<unknown[]>;
    getResource(name: string): any;
    on(event: 'onLoad', cb: () => void): void;
    off(event: string, cb?: Function): void;
    destroy(): void;
  }
}

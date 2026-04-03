import type { InjectionKey, ShallowRef } from 'vue';
import type { Group, PerspectiveCamera } from 'three';

export type HouseScreenBindings = {
  sizes: {
    width: number;
    height: number;
  };
  camera: {
    instance: PerspectiveCamera;
    controls?: {
      target: { x: number; y: number; z: number };
    };
  };
  rootGroup: Group;
  time: {
    resume(): void;
    on(event: 'tick', cb: (delta: number, elapsedTime: number) => void): void;
    off(event: string, cb?: Function): void;
  };
  animateTl?: {
    timeScale(value: number): void;
    play(): void;
    kill(): void;
  };
  setFullscreenMode(enabled: boolean): void;
  setRotationPaused(paused: boolean): boolean;
  destroy(): void;
};

export const HOUSE_SCREEN_KEY: InjectionKey<ShallowRef<HouseScreenBindings | null>> = Symbol('houseScreen');

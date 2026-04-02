import type { InjectionKey, ShallowRef } from 'vue';
import type { HouseScreen } from './house';

export const HOUSE_SCREEN_KEY: InjectionKey<ShallowRef<HouseScreen | null>> = Symbol('houseScreen');

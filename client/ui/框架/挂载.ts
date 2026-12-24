import { createApp } from 'vue';
import 界面根 from '../界面/界面根.vue';

export function 挂载界面框架(): Promise<void> {
  if (typeof document === 'undefined' || !document.getElementById('app')) return Promise.resolve();
  createApp(界面根).mount('#app');
  return Promise.resolve();
}

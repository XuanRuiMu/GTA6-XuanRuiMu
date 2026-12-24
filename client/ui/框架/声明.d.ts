declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const 组件: DefineComponent<Record<string, unknown>, Record<string, unknown>, any>;
  export default 组件;
}

import { readFile } from 'node:fs/promises';

const 归一 = (v) => {
  const 长 = Math.hypot(v[0], v[1], v[2]);
  return v.map((值) => 值 / 长);
};
const 点 = (甲, 乙) => 甲[0] * 乙[0] + 甲[1] * 乙[1] + 甲[2] * 乙[2];
const 绕Y转 = (v, 角) => [v[0] * Math.cos(角) + v[2] * Math.sin(角), v[1], -v[0] * Math.sin(角) + v[2] * Math.cos(角)];

const 世界法线 = 归一([0.36, 0.5, 0.79]);
const 世界光向 = 归一([-0.4, 0.7, 0.59]);
const 相机偏航们 = [0, Math.PI];

const 行人们 = 相机偏航们.map((偏航) => {
  const 光在相机 = 绕Y转(世界光向, -偏航);
  const 正确法线 = 绕Y转(世界法线, -偏航);
  return {
    偏航度: Math.round((偏航 * 180) / Math.PI),
    正确亮度: 点(正确法线, 光在相机),
    错误亮度: 点(世界法线, 光在相机)
  };
});

for (const 行 of 行人们) console.log(`yaw ${行.偏航度}° 正确=${行.正确亮度.toFixed(4)} 错误=${行.错误亮度.toFixed(4)}`);

const 正确差 = Math.abs(行人们[0].正确亮度 - 行人们[1].正确亮度);
const 错误差 = Math.abs(行人们[0].错误亮度 - 行人们[1].错误亮度);
console.log(`正确实现随镜头差=${正确差.toExponential(2)}，错误实现随镜头差=${错误差.toFixed(4)}`);
if (!(正确差 < 1e-9)) throw new Error('正确实现下受光不该随镜头变化');
if (!(错误差 > 0.5)) throw new Error('错误实现应表现出明显的随镜头变化');

const 源 = await readFile(new URL('../client/world/js/行人.js', import.meta.url), 'utf8');
const 起 = 源.indexOf('mat.normalNode = Fn(');
const 段 = 源.slice(起, 源.indexOf('})();', 起) + 5);
if (!段.includes('cameraViewMatrix.transformDirection(')) throw new Error('行人.js 的 normalNode 未接 cameraViewMatrix');
console.log('源码契约通过：normalNode 已接 cameraViewMatrix.transformDirection');

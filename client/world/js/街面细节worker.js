import { 布放灯杆, 布放树位 } from './街面细节布放.js';
import { 处理叶簇图集像素 } from '../../../shared/domain/树冠图谱.js';

const 矩阵组名 = [
  '灯杆组',
  '悬臂组',
  '黄箱组',
  '大道透镜组',
  '街灯透镜组',
  '路名牌组',
  '行人灯箱组',
  '行人灯杆组',
  '灯头组'
];

function 打包灯杆(结果) {
  const 打包 = {};
  const 转移 = [];
  for (const 名 of 矩阵组名) {
    const 组 = 结果[名];
    打包[名] = Float32Array.from(组.值);
    转移.push(打包[名].buffer);
    打包[`${名}数`] = 组.数量;
  }
  打包.音频信号 = 结果.音频信号;
  打包.信号路口 = 结果.信号路口;
  打包.占地 = 结果.占地;
  打包.路灯点 = 结果.路灯点;
  打包.行人灯点 = 结果.行人灯点;
  打包.杆位 = 结果.杆位;
  return { 打包, 转移 };
}

const 提交 = (编号, 结果, 转移 = []) => self.postMessage({ 编号, 结果 }, 转移);

self.onmessage = ({ data }) => {
  const { 编号, 类型, 数据 } = data || {};
  try {
    if (类型 === '布放灯杆') {
      const { 打包, 转移 } = 打包灯杆(布放灯杆(数据));
      提交(编号, 打包, 转移);
    } else if (类型 === '布放树木') {
      提交(编号, { 树位: 布放树位(数据) });
    } else if (类型 === '图集') {
      const 像素 = new Uint8Array(数据.像素);
      const 处理 = 处理叶簇图集像素(像素, 数据.尺寸, 数据.格数);
      提交(编号, 处理, [处理.像素.buffer]);
    } else {
      提交(编号, null);
    }
  } catch (错) {
    self.postMessage({ 编号, 失败: String((错 && 错.message) || 错) });
  }
};

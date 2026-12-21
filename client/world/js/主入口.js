import { 取文本 } from '../../locales/index.js';
import * as THREE from 'three/webgpu';
import { 创建材质守护 } from './材质守护.js';
import { 创建诊断, 诊断开启 } from './诊断.js';
import { 安装绘制计数器 } from './绘制计数器.js';
import { 街面命中参数, 街面击杀上报冷却毫秒 } from '../../../shared/domain/街面命中领域.js';
import { 武器射击施加, 武器散布方向, 武器射击档位, 武器射击间隔秒, 节奏容差毫秒 } from '../../../shared/domain/武器领域.js';
import { 武器表, 是武器编号 } from '../../../shared/domain/武器定义.js';
import { 连发记录空, 推进连发记录 } from '../../../shared/domain/战斗领域.js';
import { 推进游戏分钟, 游戏时钟时段, 时段对应预设, 取预设起始分钟 } from '../../../shared/domain/世界时钟.js';
import { pass, mrt, output, normalView, positionView, metalness, roughness, vec2, smoothstep, max } from 'three/tsl';
import { ssr } from 'three/addons/tsl/display/SSRNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { denoise } from 'three/addons/tsl/display/DenoiseNode.js';
import { fsr1 } from 'three/addons/tsl/display/FSR1Node.js';
import { 创建后处理 } from './后处理.js';
import { ClusteredLighting } from 'three/addons/lighting/ClusteredLighting.js';
import { 取地点标签, 取岛屿边界纵坐标, 是否在输入框打字, 道路表, 街区表, 纽约地标表, 最近道路, 取街块 } from './城市配置.js';
import { 构建城市网格, 铺装广场矩形 } from './城市网格.js';
import { 创建场景颜色快照 } from './水面.js';
import { 构建行政区 } from './行政区.js';
import { 构建地标 } from './地标.js';
import { 构建城市街块 } from './建筑.js';
import { 生成垂直切片, 切片开关 } from './街区生成器/生成器注册.js';
import { 构建区域切片 } from './切片构建.js';
import { 构建街道细节 } from './街道细节.js';
import { 创建交通系统, 创建高速车流 } from './交通.js';
import { 构建路面标线 } from './路面标线.js';
import { 创建街面涂鸦 } from './街面涂鸦.js';
import { 设置材质库渲染器上限, 释放材质库 } from './材质库.js';
import { 第三人称控制器管理 } from './控制器.js';
import { 触屏控制 } from './触屏控制.js';
import { 手柄控制 } from './手柄控制.js';
import { 创建战斗输入总线, 安装键鼠战斗输入, 开火事件名 } from '../../ui/战斗输入.js';
import * as 意图 from '../../input/意图.js';
import { 摄像机系统, 镜头预设 } from './摄像机.js';
import { 光照系统 } from './光照.js';
import { 纽约地图系统 } from './纽约地图.js';
import { 创建水下生态 } from './水下生态.js';
import { 布置场景剔除, 更新场景剔除, 设置剔除档, 设置剔除预算, 设置实测三角形源 } from './场景剔除.js';
import { 合批场景 } from './静态合批.js';
import { 收敛材质, 材质收敛根表 } from './材质收敛.js';
import { 性能实验 } from './性能实验.js';
import { 分块剔除半径 } from '../../../shared/domain/距离剔除.js';
import { 取楼体分块键, 取覆盖分块键 } from '../../../shared/domain/远景剔除.js';
import { 世界飘字 } from './世界飘字.js';
import { 反馈执行器 } from './反馈执行器.js';
import { 音响引擎 } from '../../audio/音响引擎.js';
import { 道路查询半径米, 默认人行道宽米 } from '../../audio/合成参数.js';
import { 城市统一量, 设置各向异性上限, 设置程序化贴图边长, 归并顶点色材质 } from './TSL材质.js';
import { 获取画质设置, 帧率间隔, 应用运行期档位, 画质输入 } from '../../ui/画质设置.js';
import { 取画质预设, 车辆密度系数, 行人密度系数 } from '../../../shared/domain/画质档.js';
import { 启动设置同步 } from '../../ui/设置数据.js';
import { 同步驾驶辅助到游戏 } from '../../ui/设置与引导.js';
import { 篮球场地 } from '../../../shared/domain/篮球场地.js';
import { 抢劫交互 } from './抢劫交互.js';
import { 情景交互 } from './情景交互.js';
import { 玩法交互 } from './玩法交互.js';
import { 室内入口 } from './室内入口.js';
import { 彩蛋呈现 } from './彩蛋呈现.js';
import { 创建街道家具 } from './街道家具.js';
import { 射击反馈, 命中部位喷溅强度 } from './射击反馈.js';
import { 由服务端损伤, 触发项, 应爆炸, 空车况 } from './车辆损伤.js';
import { 任务演出 } from './任务演出.js';
import { 射击靶呈现 } from './射击靶呈现.js';
import { 无人机呈现 } from './无人机呈现.js';
import { 派发每帧, 注册每帧回调 } from './帧回调.js';
import { 模拟时钟, 应用实体渲染插值, 位置跳变, 取瞬移标记, 清除瞬移标记, 取帧推进秒 } from './模拟时钟.js';
import { 行人群, 行人骨架, 行人肤色板, 组合行人外观, 写入行人外观 } from './行人.js';
import { 按区域时段取外观 } from '../../../shared/domain/行人外观表.js';
import { 取预设时段, 是夜间时段, 天气参数表 } from '../../../shared/domain/天气.js';
import { 水面常量 } from '../../../shared/domain/水面.js';
import { 取命中表面, 取近战音效, 路灯应亮, 钳制时间缩放, 世界帧间隔 } from '../../../shared/domain/材质族.js';
import { 电台界面 } from '../../ui/电台界面.js';
import { 建每帧画质, 应用画质预算, 建树木风速源, 建画质控制器, 同步控制器档位 } from './画质接线.js';
import { 创建预编译调度 } from './预编译调度.js';
import { 建首帧预热 } from './首帧预热.js';
import { 读取人物资源 } from './人物资源.js';
import { 安装设置请求合并 } from '../../network/设置请求合并.js';
import { 建长帧探针 } from './长帧探针.js';
import { 创建街面细节任务 } from './街面细节任务.js';
import { 绘制叶簇图集像素, 叶簇图集尺寸, 叶簇图集格数 } from './树木.js';
import { 阶段文案, 阶段进度 } from '../../ui/加载阶段.js';
import { 档位目标帧时间, 缩放写入预算, 地图刷新预算, 阴影分摊表 } from '../../../shared/domain/性能预算.js';
import { 建节流闸 } from './分帧调度.js';
import { 设置树木风速源 } from './树木.js';
import { 目的地注册表 } from '../../../shared/domain/罪恶都市世界.js';
import { 登记探索 } from '../../gameplay/存档.js';
import { 写本地, 记录静默异常 } from '../../../shared/domain/静默异常.js';

const 航迹参数 = Object.freeze({
  最小速度米每秒: 0.6,
  速度平滑比: 0.35,
  最小采样间隔秒: 1e-4,
  入水强度: 1,
  入水判定下限米: 0.05,
  潮位来源档位: 'medium'
});

const 行人区域判定 = Object.freeze({
  海滩海岸米: 220,
  商业中心半径米: 900,
  工业街区步长: 3,
  夜店街区步长: 5,
  警区街区步长: 7
});

const 地名探索判定 = Object.freeze({
  到达半径米: 260
});

function 取行人区域(x, z) {
  const 街区 = 取街块(x, z);
  if (街区?.park) return '公园';
  const 海岸 = 取岛屿边界纵坐标(z);
  if (Math.min(Math.abs(x - 海岸.westX), Math.abs(x - 海岸.eastX)) < 行人区域判定.海滩海岸米) return '海滩';
  const 街区号 = Math.abs(Math.floor(Number(街区?.id) || 0));
  if (街区号 % 行人区域判定.警区街区步长 === 0) return '警区';
  if (街区号 % 行人区域判定.夜店街区步长 === 0) return '夜店';
  if (街区号 % 行人区域判定.工业街区步长 === 0) return '工业区';
  return Math.hypot(x, z) < 行人区域判定.商业中心半径米 ? '商业区' : '住宅区';
}


async function initApp() {
  const container = document.getElementById('canvas-container');
  const loadingOverlay = document.getElementById('loading-overlay');
  const loadingStatus = document.getElementById('loading-status');
  const loadingFill = document.getElementById('loading-progress');
  const 初始画质 = 获取画质设置();
  const 初始预设 = 初始画质.预设;

  let 已报到进度 = 0;

  const setLoadingProgress = (p, seconds = 0.25) => {
    if (!loadingFill) return;
    const 值 = Math.min(1, Math.max(已报到进度, p));
    已报到进度 = 值;
    loadingFill.style.animation = 'none';
    loadingFill.style.transition = `transform ${seconds}s ease`;
    loadingFill.style.transform = `scaleX(${值})`;
  };
  function beginLoadingStage(name) {
    if (loadingStatus) loadingStatus.textContent = 阶段文案(name);
    setLoadingProgress(阶段进度(name, 0));
  }

  async function showLoadingStage(name) {
    beginLoadingStage(name);
    if (document.hidden) return;
    await new Promise((resolve) => {
      const timeout = setTimeout(resolve, 100);
      requestAnimationFrame(() => {
        clearTimeout(timeout);
        setTimeout(resolve, 0);
      });
    });
  }

  const 街面任务 = 创建街面细节任务();
  const 叶簇绘制 = 绘制叶簇图集像素();
  const 叶簇图集承诺 = 街面任务.图集({ 像素: 叶簇绘制.像素, 尺寸: 叶簇图集尺寸, 格数: 叶簇图集格数 })
    .then((处理) => ({ ...处理, 瓦片米: 叶簇绘制.瓦片米 }))
    .catch((错) => {
      记录静默异常('街景', '叶簇图集 worker 降级', 错, { 频控: 20 });
      return null;
    });

  await showLoadingStage('renderer');

  const isFirefox = typeof navigator !== 'undefined' && /Firefox\//.test(navigator.userAgent);
  const renderer = new THREE.WebGPURenderer({
    antialias: !isFirefox,
    powerPreference: 'high-performance',
    reversedDepthBuffer: true
  });
  renderer.setPixelRatio(1);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.lighting = new ClusteredLighting(256, 32, 28, 48);
  container.appendChild(renderer.domElement);

  let initTimings = [];
  let initMark = performance.now();
  const markInit = (label) => {
    const now = performance.now();
    initTimings.push(`${label} ${Math.round(now - initMark)}ms`);
    initMark = now;
  };

  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) {
    renderer.dispose();
    renderer.domElement.remove();
    if (loadingFill) loadingFill.parentElement.style.visibility = 'hidden';
    if (loadingStatus) loadingStatus.textContent = 取文本('加载.需要WebGPU');
    return;
  }
  markInit('renderer');
  设置材质库渲染器上限(renderer);
  const 最大各向异性 = Math.max(1, Math.floor(renderer.backend?.capabilities?.getMaxAnisotropy?.() || 16));
  设置各向异性上限(Math.min(最大各向异性, 初始预设.各向异性级别));
  设置程序化贴图边长(初始预设.程序化贴图边长);

  const 人物预取 = (() => {
    try {
      const 角色 = localStorage.getItem('leonida.character') === 'jason' ? 'jason' : 'lucia';
      return 读取人物资源(角色);
    } catch {
      return null;
    }
  })();
  人物预取?.catch?.(() => {});

  await showLoadingStage('lighting');
  const scene = new THREE.Scene();
  const lightingSystem = new 光照系统(scene, renderer);
  设置树木风速源(建树木风速源(() => lightingSystem.天气?.取参数?.()));
  markInit('lighting');

  await showLoadingStage('cityGrid');
  const cityGrid = 构建城市网格(scene);
  markInit('cityGrid');
  const 街面灯杆承诺 = 街面任务.布放灯杆({ 广场矩形: 铺装广场矩形 || [] })
    .catch((错) => {
      记录静默异常('街景', '灯杆布放 worker 降级', 错, { 频控: 20 });
      return null;
    });
  await showLoadingStage('boroughs');
  const boroughs = 构建行政区(scene, { sidewalks: cityGrid.sidewalks });
  markInit('boroughs');
  await showLoadingStage('landmarks');
  const { colliders: landmarkColliders } = 构建地标(scene);
  markInit('landmarks');
  await showLoadingStage('blocks');
  const cityBlocks = 构建城市街块(scene, landmarkColliders);
  markInit('blocks');
  const 切片设置 = 切片开关();
  let 区域切片 = null;
  if (切片设置.开) {
    try {
      const 切片结果 = 生成垂直切片({ 形态: 切片设置.形态 });
      区域切片 = 构建区域切片(scene, 切片结果);
      console.info(`[世界区域] ${切片结果.区域id} ${切片结果.生成器}：建筑 ${切片结果.统计.建筑}、路网 ${切片结果.统计.路网段}、树木 ${切片结果.统计.树木}、家具 ${切片结果.统计.街道家具}、运河 ${切片结果.统计.运河段}`);
    } catch (错误) {
      console.error('[世界区域] 垂直切片构建失败，退回旧网格形态', 错误);
    }
  }
  const allColliders = [...landmarkColliders, ...cityBlocks.colliders, ...boroughs.colliders, ...(cityGrid.colliders || []), ...(区域切片?.colliders || [])];

  await showLoadingStage('streetDetails');
  const [灯杆布放, 图集预计算] = await Promise.all([街面灯杆承诺, 叶簇图集承诺]);
  const streetDetails = await 构建街道细节(scene, allColliders, { 灯杆: 灯杆布放, 图集: 图集预计算, 街面任务 });
  街面任务.销毁();
  const 街道家具系统 = 创建街道家具({ 场景: scene, 人行道表: cityGrid.sidewalks, 建筑表: allColliders });
  街道家具系统.设置密度(初始预设.街面实例倍率);
  markInit('streetDetails');
  await showLoadingStage('traffic');
  const trafficSystem = 创建交通系统(scene, cityGrid.sidewalks, [
    ...cityGrid.footprints,
    ...streetDetails.footprints,
    ...allColliders.filter((c) => !c.obb && (c.minY ?? 0) < 3.5)
  ], streetDetails.signalIntersections);
  markInit('traffic');
  const highwayTraffic = 创建高速车流(scene, cityGrid.highwayLanes);
  await showLoadingStage('roadPaint');
  构建路面标线(scene, trafficSystem.network, cityGrid.roadPaint);
  const 街面涂鸦 = 创建街面涂鸦({
    场景: scene,
    街区: cityBlocks.allBlocks,
    建筑表: allColliders,
    取路距: (x, z) => 最近道路(x, z, 道路查询半径米)[0]?.dist ?? Infinity,
    画质档: 初始预设.档位
  });
  markInit('roadPaint');

  await showLoadingStage('controllers');
  const controllerManager = new 第三人称控制器管理(scene, allColliders);
  const 水下生态 = 创建水下生态(scene, controllerManager);
  try {
    await controllerManager.entities.person.人物就绪;
  } catch (人物错误) {
    console.error('[人物] 主角模型加载失败，继续以基础人物运行', 人物错误);
  }
  trafficSystem.setWorld({
    ground: (x, z) => controllerManager.getGroundHeight(x, z, 'person'),
    colliders: (x, z, r) => controllerManager.nearColliders(x, z, r),
    contact: (c, x, y, z, r, out) => controllerManager.sphereContact(c, x, y, z, r, out)
  });
  let mapSystem = null;
  const cameraSystem = new 摄像机系统(renderer.domElement, controllerManager);
  if (区域切片?.trees) 注册每帧回调(() => 区域切片.trees.update(cameraSystem.camera.position));
  cityGrid.水面系统.设置相机(cameraSystem.camera);
  const touchControls = new 触屏控制(controllerManager);
  const audioSystem = new 音响引擎({
    控制器: controllerManager,
    交通: trafficSystem,
    道路信息: (x, z) => {
      const 最近 = 最近道路(x, z, 道路查询半径米)[0] ?? null;
      const 街区 = 取街块(x, z);
      const 海岸 = 取岛屿边界纵坐标(z);
      return {
        路面距离: 最近 ? 最近.dist : Infinity,
        路面半宽: 最近 ? 最近.road.width * 0.5 : 0,
        人行道宽: 最近 ? (最近.road.sidewalk ?? 默认人行道宽米) : 0,
        公园: !!(街区 && 街区.park),
        在水面: false,
        海岸距离: Math.min(Math.abs(x - 海岸.westX), Math.abs(x - 海岸.eastX))
      };
    }
  });
  globalThis.__game = { renderer, scene, camera: cameraSystem.camera, cameraSystem, controllerManager, trafficSystem, highwayTraffic, mapSystem, audioSystem, quality: null, 设置: { 驾驶辅助: 同步驾驶辅助到游戏() } };
  const 动作执行器 = new 反馈执行器({ 取自己id: () => globalThis.__leonidaSelfId ?? '' });
  动作执行器.安装();
  globalThis.__game.动作执行器 = 动作执行器;
  注册每帧回调(() => 动作执行器.每帧());
  globalThis.__game.水面 = cityGrid.水面系统;
  const 手机音乐打开 = () => {
    const 手机 = document.getElementById('phone-system');
    return Boolean(手机) && !手机.hidden && !手机.classList.contains('hidden') && Boolean(document.querySelector('.phone-radio-status'));
  };
  const 电台栏 = new 电台界面({
    驾驶载具: () => controllerManager.activeMode !== 'person',
    手机音乐打开
  });
  globalThis.__game.电台栏 = 电台栏;
  const 抢劫交互系统 = new 抢劫交互(controllerManager);
  const 情景交互系统 = new 情景交互(controllerManager);
  const 玩法交互系统 = new 玩法交互(controllerManager);
  const 室内系统 = new 室内入口({ 场景: scene, 控制器: controllerManager, 相机: cameraSystem });
  globalThis.__game.worldInteractions = { 抢劫: 抢劫交互系统, 玩法: 玩法交互系统, 情景: 情景交互系统 };
  globalThis.__game.室内 = 室内系统;
  const 彩蛋系统 = new 彩蛋呈现({ 场景: scene, 控制器: controllerManager, 相机: cameraSystem });
  globalThis.__game.彩蛋 = 彩蛋系统.校验接口();
  globalThis.__game.区域切片 = 区域切片;
  globalThis.__game.区域 = { 开关: 切片设置, 切片段数: 区域切片?.统计 ?? null };
  globalThis.__game.街道家具 = 街道家具系统;
  globalThis.__game.街面涂鸦 = 街面涂鸦;
  globalThis.__game.街道家具表 = { 人行道: cityGrid.sidewalks, 建筑: allColliders, 街区: 街区表, 道路: 道路表 };
  globalThis.__game.材质守护 = 创建材质守护({ 场景: scene });
  const 诊断 = 诊断开启() ? 创建诊断({ 渲染器: renderer, 取材质守护: () => globalThis.__game?.材质守护 }) : null;
  if (诊断) globalThis.__game.诊断 = 诊断;
  window.addEventListener('pagehide', () => { 动作执行器.销毁(); 电台栏.销毁(); 抢劫交互系统.销毁(); 情景交互系统.销毁(); 玩法交互系统.销毁(); 室内系统.销毁(); 彩蛋系统.销毁(); 街道家具系统.销毁(); 射击反馈系统.销毁(); 任务演出系统.销毁(); 战斗输入.销毁(); 街面涂鸦.销毁(); globalThis.__game.材质守护.停止(); 释放材质库(); }, { once: true });
  globalThis.dispatchEvent(new CustomEvent('leonida:ready'));
  window.addEventListener('pagehide', (event) => { if (!event.persisted) audioSystem.销毁(); });
  markInit('controllers');

  await showLoadingStage('culling');
  const cullingRoots = ['ManhattanCityGrid', 'ManhattanCityBlocks', 'ManhattanStreetDetails', 'ManhattanLandmarks', 'Boroughs', 'RoadMarkings', '立面近景']
    .map((name) => scene.getObjectByName(name))
    .filter(Boolean);
  scene.traverse((对象) => {
    if (!对象.isMesh) return;
    if (对象.name === 'SurveyedBuildingChunk' && !对象.userData.分块键 && 对象.geometry) {
      if (!对象.geometry.boundingBox) 对象.geometry.computeBoundingBox();
      const 盒 = 对象.geometry.boundingBox;
      const 中心 = 盒 ? 盒.getCenter(new THREE.Vector3()) : null;
      对象.userData.分块键 = 取楼体分块键({ x: 中心 ? 中心.x : 0, z: 中心 ? 中心.z : 0 });
      对象.userData.分块键表 = 盒 ? 取覆盖分块键(盒.min.x, 盒.max.x, 盒.min.z, 盒.max.z) : [对象.userData.分块键];
    }
    if (对象.userData.cullDistance) return;
    if (/^(SurveyedBuildingChunk|RoadMarkingsChunk|TimesSquareBillboards|TimesSquareBillboardBases)/.test(对象.name)) 对象.userData.cullDistance = 分块剔除半径(初始预设.分块剔除半径米, Math.round(初始预设.视距米 * 0.5));
  });
  const 收敛根表 = [...材质收敛根表, '区域切片_罪恶都市', '彩蛋物件', '街道家具'];
  const 材质收敛统计 = 性能实验('材质收敛') ? 收敛材质(scene, { 根表: 性能实验('收敛扩面') ? 收敛根表 : 材质收敛根表 }) : { 合并前: 0, 合并后: 0, 合并数: 0, 跳过节点材质: 0, 关闭: true };
  globalThis.__game.材质收敛 = 材质收敛统计;
  console.info(`[材质收敛] ${材质收敛统计.合并前} → ${材质收敛统计.合并后}（合并 ${材质收敛统计.合并数}，跳过节点材质 ${材质收敛统计.跳过节点材质}${材质收敛统计.关闭 ? '，实验关闭' : ''}）`);
  const 顶点色统计 = 性能实验('顶点色归并') ? 归并顶点色材质(scene, { 根表: 收敛根表 }) : { 关闭: true, 组: 0, 合并材质: 0, 影响网格: 0, 新增顶点: 0 };
  globalThis.__game.顶点色归并 = 顶点色统计;
  console.info(`[顶点色归并] ${顶点色统计.合并材质} 套材质 → ${顶点色统计.组} 套（${顶点色统计.影响网格} 网格，${顶点色统计.新增顶点} 顶点${顶点色统计.关闭 ? '，实验关闭' : ''}）`);
  合批场景({
    场景: scene,
    根组表: [
      { 根: 'Boroughs', 格边长: 6000, 剔除米: 1400 },
      { 根: 'ManhattanLandmarks', 格边长: 4000 },
      { 根: 'ManhattanCityGrid', 格边长: 4000 },
      { 根: 'ManhattanCityBlocks', 格边长: 3000 },
      { 根: 'ManhattanStreetDetails', 格边长: 1400, 合并实例: false }
    ],
    排除网格: (对象) => Boolean(对象.isInstancedMesh && 对象.geometry?.attributes?.aTreeData)
  });
  布置场景剔除(scene, cullingRoots, lightingSystem.sunLight.shadow, cameraSystem.camera.position);
  const dynamicRoots = [
    trafficSystem.group,
    highwayTraffic.group,
    scene.getObjectByName('StoreClusteredLights'),
    scene.getObjectByName('StreetClusteredLights'),
    ...Object.values(controllerManager.entities).map((entity) => entity.mesh),
    controllerManager.entities.cyclist.helmet
  ];
  scene.updateMatrixWorld(true);
  scene.matrixWorldAutoUpdate = false;
  markInit('culling');

  await showLoadingStage('ui');
  const scenePass = pass(scene, cameraSystem.camera, { samples: 初始预设.后处理.抗锯齿采样 });
  scenePass.renderTarget.storeMultisampledColorBuffer = true;
  const ssrFade = smoothstep(360.0, 180.0, positionView.z.negate());
  const maxSSRRoughness = 0.75;
  const sceneMRT = mrt({
    output: output,
    normal: normalView,
    metalRough: vec2(max(metalness, smoothstep(maxSSRRoughness, 0.25, roughness).mul(城市统一量.uRoadWetness).mul(0.7)).mul(ssrFade), roughness)
  });
  sceneMRT.setBlendMode('normal', new THREE.BlendMode(THREE.MaterialBlending));
  sceneMRT.setBlendMode('metalRough', new THREE.BlendMode(THREE.MaterialBlending));
  scenePass.setMRT(sceneMRT);

  const 场景原始颜色 = scenePass.getTextureNode('output');
  const scenePassDepth = scenePass.getTextureNode('depth');
  const scenePassNormal = scenePass.getTextureNode('normal');
  const scenePassMetalRough = scenePass.getTextureNode('metalRough');

  const 场景快照 = 创建场景颜色快照({ 渲染器: renderer, 源纹理: scenePass.renderTarget.texture });
  globalThis.__game.水面折射快照 = 场景快照;
  const scenePassColor = 场景快照.采样节点();

  const ssrPass = ssr(场景原始颜色, scenePassDepth, scenePassNormal, {
    metalnessNode: scenePassMetalRough.r,
    roughnessNode: scenePassMetalRough.g,
    camera: cameraSystem.camera
  });
  ssrPass.blurQuality = 1;
  ssrPass.maxDistance.value = 64;
  ssrPass.thickness.value = 0.85;
  ssrPass.quality.value = 0.6;
  ssrPass.binaryRefine = true;
  ssrPass.intensity.value = 0.85;
  ssrPass.screenEdgeFadeBlack = true;

  const _SSR尺寸 = new THREE.Vector2();
  const SSR模糊层数期望 = 5;
  let SSR上次尺寸键 = '';
  let SSR纹理缺失已告警 = false;
  const 夹SSR模糊层数 = () => {
    const 纹理 = ssrPass._blurRenderTarget?.texture;
    if (!纹理 || !Array.isArray(纹理.mipmaps)) {
      if (!SSR纹理缺失已告警) {
        SSR纹理缺失已告警 = true;
        console.warn('[反射] 取不到 SSR 模糊纹理（SSRNode._blurRenderTarget 变动？），本轮跳过 mip 层数夹取');
      }
      return 0;
    }
    renderer.getDrawingBufferSize(_SSR尺寸);
    const 缩放 = Math.max(0.01, Number(ssrPass.resolutionScale) || 1);
    const 宽 = Math.max(1, Math.round(_SSR尺寸.x * 缩放));
    const 高 = Math.max(1, Math.round(_SSR尺寸.y * 缩放));
    const 允许 = Math.max(1, Math.floor(Math.log2(Math.max(宽, 高))) + 1);
    const 目标 = Math.max(1, Math.min(SSR模糊层数期望, 允许));
    const 尺寸键 = `${宽}x${高}`;
    if (尺寸键 !== SSR上次尺寸键) {
      SSR上次尺寸键 = 尺寸键;
      ssrPass._blurRenderTarget.setSize(宽, 高);
    }
    if (目标 !== 纹理.mipmaps.length) {
      const 旧层 = 纹理.mipmaps.length;
      纹理.mipmaps.length = 目标;
      for (let i = 旧层; i < 目标; i += 1) 纹理.mipmaps[i] = {};
      纹理.needsUpdate = true;
    }
    const 记 = globalThis.__game.SSR模糊层数;
    if (!记 || 记.宽 !== 宽 || 记.高 !== 高 || 记.实际 !== 纹理.mipmaps.length) {
      globalThis.__game.SSR模糊层数 = { 宽, 高, 允许, 实际: 纹理.mipmaps.length };
    }
    return 纹理.mipmaps.length;
  };
  夹SSR模糊层数();

  const reflectionMask = scenePassMetalRough.r.mul(smoothstep(maxSSRRoughness, 0.55, scenePassMetalRough.g));
  const reflections = ssrPass.mul(reflectionMask);
  const 反射快照 = 创建场景颜色快照({ 渲染器: renderer, 源纹理: ssrPass.getTextureNode().value });
  globalThis.__game.水面反射快照 = 反射快照;
  cityGrid.水面系统.设置后处理({ 场景颜色: scenePassColor, 反射: 反射快照.全屏节点() });

  const aoPass = ao(scenePassDepth, scenePassNormal, cameraSystem.camera);
  aoPass.radius.value = 2.0;
  let occlusion;
  try {
    occlusion = denoise(aoPass.getTextureNode(), { depth: scenePassDepth, normal: scenePassNormal, camera: cameraSystem.camera });
  } catch {
    occlusion = denoise(aoPass.getTextureNode(), scenePassDepth, scenePassNormal, cameraSystem.camera);
  }
  const sceneColor = fsr1(场景原始颜色).getTextureNode();
  const colorGrade = 创建后处理(renderer, sceneColor, reflections, occlusion.r, cameraSystem.camera);
  const renderPipeline = new THREE.RenderPipeline(renderer, colorGrade.outputNode);
  const 已报帧异常 = new Set();
  const 安全调用 = (名称, 执行) => {
    try {
      执行();
    } catch (错误) {
      if (!已报帧异常.has(名称)) {
        已报帧异常.add(名称);
        console.error(`[帧] ${名称} 异常，本帧继续渲染`, 错误 instanceof Error ? 错误.message : 错误, 错误 instanceof Error ? 错误.stack : '');
      }
    }
  };
  let 渲染分段 = null;
  const 渲染一帧 = () => {
    const 映射 = renderer.toneMapping;
    const 色域 = renderer.outputColorSpace;
    try {
      const 起 = performance.now();
      夹SSR模糊层数();
      renderPipeline.render();
      if (渲染分段) 渲染分段('渲染主体', performance.now() - 起);
    } finally {
      if (renderer.toneMapping !== 映射) renderer.toneMapping = 映射;
      if (renderer.outputColorSpace !== 色域) renderer.outputColorSpace = 色域;
    }
    const 快照起 = performance.now();
    安全调用('场景颜色快照', () => 场景快照.提交());
    安全调用('水面反射快照', () => 反射快照.提交());
    if (渲染分段) 渲染分段('渲染快照', performance.now() - 快照起);
  };
  const 遮蔽相关节点 = [aoPass, occlusion];
  let 反射遮蔽上次 = { 反射: null, 遮蔽: null };
  const 应用反射遮蔽 = (反射开, 遮蔽开) => {
    if (反射遮蔽上次.反射 === 反射开 && 反射遮蔽上次.遮蔽 === 遮蔽开) return;
    反射遮蔽上次 = { 反射: 反射开, 遮蔽: 遮蔽开 };
    ssrPass.updateBeforeType = 反射开 ? THREE.NodeUpdateType.FRAME : THREE.NodeUpdateType.NONE;
    for (const 节点 of 遮蔽相关节点) {
      if (节点 && 'updateBeforeType' in 节点) 节点.updateBeforeType = 遮蔽开 ? THREE.NodeUpdateType.FRAME : THREE.NodeUpdateType.NONE;
    }
    colorGrade.设置输入权重?.({ 反射: 反射开 ? 1 : 0, 遮蔽: 遮蔽开 ? 1 : 0 });
    cityGrid.水面系统.设置后处理({
      场景颜色: scenePassColor,
      反射: (反射开 ? 反射快照 : 场景快照).全屏节点()
    });
  };
  globalThis.__game.反射遮蔽 = () => ({ ...反射遮蔽上次 });

  const 任务演出系统 = new 任务演出({ 相机系统: cameraSystem, 音频: audioSystem, 后期: colorGrade });
  globalThis.__game.任务演出 = 任务演出系统;
  let activeQuality = { frameInterval: 0, 档位: 初始预设.档位, 用户缩放: 1, 开关: null, 预设: 初始预设, 帧率上限: 初始画质.帧率上限 };
  let 画质自适应 = null;
  let 画质帧 = null;
  let 最近渲染统计 = { 绘制: 0, 三角形: 0 };
  安装绘制计数器(renderer, {
    每帧: (统计) => { 最近渲染统计 = { 绘制: 统计.绘制, 三角形: 统计.三角形 }; }
  });
  设置实测三角形源(() => 最近渲染统计.三角形);
  let 应用画质 = () => {};

  const 应用渲染缩放 = (有效) => {
    scenePass.setResolutionScale(有效);
    const 后处理 = activeQuality.预设?.后处理 ?? {};
    ssrPass.resolutionScale = 有效 * (Number(后处理.反射分辨率) || 1);
    aoPass.resolutionScale = 有效 * (Number(后处理.环境光遮蔽分辨率) || 1);
    夹SSR模糊层数();
  };
  应用渲染缩放(初始预设.渲染缩放);
  if (性能实验('调试钩子', false)) globalThis.__game.调试渲染缩放 = 应用渲染缩放;
  const 缩放闸 = 建节流闸({ ...缩放写入预算, 初始值: 初始预设.渲染缩放 });
  const 写入渲染缩放 = (缩放) => 缩放闸.请求(Math.max(0.5, Math.min(1, 缩放)));

  const 画质预算依赖 = {
    设置剔除预算: ({ 档位, 视距米 }) => 设置剔除预算({ 档位, 视距米 }),
    设置后处理预算: (档位, 级别) => colorGrade.应用后处理预算(档位, 级别),
    设置树阵画质: (档位) => streetDetails.treeField?.设置画质?.(档位)
  };

  const 应用自适应状态 = (状态) => {
    if (!状态 || typeof 状态 !== 'object') return;
    const 用户缩放 = Number(activeQuality.用户缩放) || 1;
    const 档分摊 = 阴影分摊表[状态.档位] ?? 阴影分摊表.medium;
    const 阴影降载 = Number(状态.阴影刷新加) || 0;
    应用画质({
      档位: 状态.档位,
      帧率上限: activeQuality.帧率上限,
      开关: activeQuality.开关 ?? undefined,
      预设: {
        ...状态.预设,
        渲染缩放: 状态.渲染缩放 / 用户缩放,
        阴影刷新间隔: 状态.预设.阴影刷新间隔 + (Number(状态.阴影刷新加) || 0),
        雨粒子上限: Math.round(状态.预设.雨粒子上限 * (Number(状态.粒子倍率) || 1))
      },
      缩放比例: 用户缩放,
      渲染缩放覆盖: 状态.渲染缩放 * 用户缩放,
      阴影分摊: {
        每帧预算毫秒: Math.max(0.5, 档分摊.每帧预算毫秒 / (1 + 阴影降载)),
        最长间隔帧数: 档分摊.最长间隔帧数,
        预估成本毫秒: 档分摊.预估成本毫秒
      },
      来源: '自适应'
    }, true);
    colorGrade.应用后处理预算(状态.档位, 状态.后处理裁剪级);
    if (状态.档位 !== 画质输入().档位) 应用运行期档位(状态.档位);
  };

  const 上报画质建议 = (建议) => {
    try {
      window.dispatchEvent(new CustomEvent('leonida:画质建议', { detail: 建议 }));
    } catch (错误) { 记录静默异常('画质', '建议事件派发失败', 错误, { 频控: 30 }); }
  };

  const 建画质链路 = () => {
    画质自适应 = 建画质控制器({
      初始档位: activeQuality.档位,
      允许降档: 画质输入().自适应 !== false,
      应用档位: 应用自适应状态,
      应用降载: (状态) => { if (状态) colorGrade.应用后处理预算(状态.档位, 状态.后处理裁剪级); },
      应用建议: 上报画质建议,
      取渲染统计: () => ({ drawCall: 最近渲染统计.绘制, 可见三角形: 最近渲染统计.三角形 })
    });
    画质帧 = 建每帧画质(画质自适应.控制器, {
      取用户缩放: () => Number(activeQuality.用户缩放) || 1,
      写渲染缩放: 写入渲染缩放
    });
  };
  建画质链路();

  应用画质 = (settings, 延迟缩放 = false) => {
    if (!settings || typeof settings !== 'object') return;
    const 预设 = settings.预设 ?? 取画质预设(settings.档位);
    const 开关 = settings.开关 ?? { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true, 云: true, 粒子: true, 植被: true };
    const 用户缩放 = Number.isFinite(Number(settings.缩放比例)) && Number(settings.缩放比例) > 0
      ? Math.max(0.5, Math.min(1, Number(settings.缩放比例)))
      : (Number(activeQuality.用户缩放) || 1);
    const 有效缩放 = Number.isFinite(Number(settings.渲染缩放覆盖))
      ? Math.max(0.5, Math.min(1, Number(settings.渲染缩放覆盖)))
      : Math.max(0.5, Math.min(1, 预设.渲染缩放 * 用户缩放));
    activeQuality = {
      frameInterval: 帧率间隔(settings.帧率上限),
      帧率上限: settings.帧率上限,
      档位: 预设.档位,
      用户缩放,
      开关,
      预设
    };
    if (延迟缩放) 缩放闸.请求(有效缩放);
    else {
      应用渲染缩放(有效缩放);
      缩放闸.重置();
    }
    const 阴影开 = 开关.阴影 !== false;
    renderer.shadowMap.enabled = 阴影开;
    lightingSystem.sunLight.castShadow = 阴影开;
    lightingSystem.sunLight.shadow.intensity = 阴影开 ? 1 : 0;
    lightingSystem.设置阴影档({ 贴图边长: 预设.阴影贴图边长, 范围米: 预设.阴影范围米 });
    lightingSystem.设置阴影刷新档(预设.阴影刷新间隔, settings.阴影分摊 ?? 阴影分摊表[预设.档位]);
    lightingSystem.设置雾密度倍率(预设.雾密度倍率);
    lightingSystem.设置画质({
      ...预设,
      云层数: 开关.云 === false ? 0 : 预设.云层数,
      雨粒子上限: 开关.粒子 === false ? 0 : 预设.雨粒子上限
    });
    设置各向异性上限(Math.min(最大各向异性, 预设.各向异性级别));
    设置程序化贴图边长(预设.程序化贴图边长);
    const 反射开 = 开关.反射 !== false && 预设.反射;
    const 遮蔽开 = 开关.环境光遮蔽 !== false && 预设.后处理.环境光遮蔽;
    ssrPass.enabled = 反射开;
    aoPass.enabled = 遮蔽开;
    应用反射遮蔽(反射开, 遮蔽开);
    colorGrade.设置运动模糊(开关.运动模糊 !== false && 预设.运动模糊);
    colorGrade.设置运动模糊档(预设.档位);
    colorGrade.设置后处理档({
      泛光: 开关.泛光 !== false ? 预设.后处理.泛光强度 : 0,
      颗粒: 预设.后处理.颗粒强度,
      泛光分辨率: 预设.后处理.泛光分辨率
    });
    trafficSystem.setDensity(车辆密度系数(预设), 行人密度系数(预设));
    highwayTraffic.setDensity(车辆密度系数(预设));
    街道家具系统.设置密度(预设.街面实例倍率);
    街面涂鸦.设置画质(预设.档位);
    if (streetDetails.treeField?.group) streetDetails.treeField.group.visible = 开关.植被 !== false;
    设置剔除档({ 视距米: 预设.视距米, 投影远平面米: lightingSystem.sunLight.shadow.camera.far, 投影放大系数: 预设.投影放大系数 });
    应用画质预算(预设, 画质预算依赖);
    画质自适应?.控制器.设置允许降档(settings.自适应 !== false);
    同步控制器档位(画质自适应?.控制器, 预设.档位, settings.来源);
  };
  globalThis.__game.quality = {
    get 帧间隔() { return activeQuality.frameInterval; },
    get 档位() { return activeQuality.档位; },
    get 建议() { return 画质自适应?.控制器.诊断().建议 ?? null; },
    应用设置: 应用画质
  };
  window.addEventListener('leonida:quality', event => globalThis.__game.quality.应用设置(event.detail));
  globalThis.__game.quality.应用设置(获取画质设置());

  const elLocation = document.getElementById('hud-location');
  const 取武器 = () => globalThis.__leonidaWorld?.快照?.self?.weapon;
  const 取弹药 = () => {
    const 武器 = 取武器();
    if (!武器 || 武器 === 'fists') return null;
    const 槽 = globalThis.__leonidaWorld?.快照?.self?.weapons?.[String(武器)];
    const 数量 = Number(槽?.magazine);
    return Number.isFinite(数量) ? 数量 : null;
  };
  const 战斗输入 = 创建战斗输入总线({
    派发(事件) {
      if (事件.类型 === '开火') {
        const 事件名 = 开火事件名(取武器());
        if (事件名) window.dispatchEvent(new CustomEvent(事件名, { detail: { held: 事件.held } }));
      }
      else if (事件.类型 === '空弹匣') {
        globalThis.__game?.射击反馈?.干响(controllerManager.getActiveEntity());
        世界飘字(取文本('战斗.弹匣为空'), { 位置: '下方', 时长毫秒: 1200 });
      }
      else if (事件.类型 === '近战') window.dispatchEvent(new CustomEvent('leonida:punch', { detail: { 招式: 事件.招式 } }));
      else if (事件.类型 === '瞄准') window.dispatchEvent(new CustomEvent('leonida:character-action', { detail: 'aim' }));
      else window.dispatchEvent(new Event('leonida:reload'));
    },
    取武器,
    取弹药
  });
  安装键鼠战斗输入({ 总线: 战斗输入 });
  touchControls.设置战斗输入(战斗输入);
  globalThis.__game.战斗输入 = 战斗输入;
  const gamepadControls = new 手柄控制(controllerManager, cameraSystem, {
    onCycleMode: (step) => {
      const modes = ['person', 'car', 'cyclist', 'helicopter', 'boat'];
      selectMode(modes[(modes.indexOf(controllerManager.activeMode) + step + modes.length) % modes.length]);
    },
    onCycleCamera: cycleCamera,
    onToggleMap: () => mapSystem.toggleFullMap(!mapSystem.isFullMapOpen),
    onCloseMap: () => mapSystem.toggleFullMap(false),
    战斗输入
  });

  function selectMode(mode) {
    if (mode !== 'person' && 室内系统.在室内()) return;
    const 原模式 = controllerManager.activeMode;
    controllerManager.setMode(mode);
    audioSystem.载具切换(原模式, controllerManager.activeMode);
    touchControls.setMode(controllerManager.activeMode);
    globalThis.dispatchEvent(new CustomEvent('leonida:mode', { detail: controllerManager.activeMode }));
    gamepadControls.reset();
    document.body.dataset.mode = mode;

    const currentCam = cameraSystem.getActivePreset();
    if (currentCam.category !== 'follow') {
      selectCamera('chase', false);
    }
  }

  const 篮球场 = { x: 篮球场地.中心X, z: 篮球场地.中心Z, 半径: 篮球场地.半径 };
  const 服务器船只 = new Map();
  const 服务器行人 = [];
  const 载具闲置池 = new Map();
  const 行人闲置池 = [];
  const 同步编号集 = new Set();
  const 载具模式表 = Object.freeze({ boat: 'boat', helicopter: 'helicopter', plane: 'helicopter', bicycle: 'cyclist' });
  const 行人上限 = 64;
  const 行人剔除半径 = 240;
  const 行人剔除平方 = 行人剔除半径 * 行人剔除半径;
  let 服务器行人群 = null;
  let 外观槽告警 = false;
  let 行人区域 = '住宅区';
  let 行人时段 = '黄昏';
  let 时间缩放 = 1;
  let 游戏分钟 = 取预设起始分钟((() => { try { return localStorage.getItem('leonida.time') || 'golden'; } catch { return 'golden'; } })());
  let 上次时段 = 游戏时钟时段(游戏分钟);
  globalThis.__leonidaGameMinute = 游戏分钟;

  const 警服表 = Object.freeze({
    patrol: Object.freeze({ 上衣: 0x1f3159, 衬衫: 0x9aa7c4, 裤: 0x141820, 鞋: 0x121214, 领带: 0x0d1526 }),
    swat: Object.freeze({ 上衣: 0x191b1e, 衬衫: 0x2b2f34, 裤: 0x111316, 鞋: 0x0b0b0c, 领带: 0x16181b }),
    noose: Object.freeze({ 上衣: 0x23262d, 衬衫: 0x3a3f48, 裤: 0x15171b, 鞋: 0x0c0c0d, 领带: 0x1b1e23 }),
    army: Object.freeze({ 上衣: 0x39412d, 衬衫: 0x4c5539, 裤: 0x262b1e, 鞋: 0x14150f, 领带: 0x2d3323 }),
    sniper: Object.freeze({ 上衣: 0x1b2436, 衬衫: 0x33405a, 裤: 0x121722, 鞋: 0x0d0f13, 领带: 0x141b2a }),
    k9: Object.freeze({ 上衣: 0x24262b, 衬衫: 0x3d424a, 裤: 0x16181c, 鞋: 0x0e0e10, 领带: 0x1d1f24 }),
    security: Object.freeze({ 上衣: 0x272a30, 衬衫: 0xb4bac4, 裤: 0x1a1c20, 鞋: 0x111113, 领带: 0x12161f })
  });
  function 编号种子(编号) {
    let 值 = 2166136261;
    for (let i = 0; i < 编号.length; i++) {
      值 ^= 编号.charCodeAt(i);
      值 = Math.imul(值, 16777619);
    }
    return (值 >>> 0) % 10007 + 1;
  }

  function 制服款式(编号) {
    if (编号.startsWith('guard-')) return 'security';
    if (编号.includes('-swat-')) return 'swat';
    if (编号.includes('-noose-')) return 'noose';
    if (编号.includes('-army-')) return 'army';
    if (编号.includes('-sniper-')) return 'sniper';
    if (编号.includes('-k9-')) return 'k9';
    return 'patrol';
  }

  function 写民用外观(骨架, 编号, 区域, 时段) {
    const 外观 = 按区域时段取外观(区域, 时段, 编号种子(编号));
    const 成品 = 组合行人外观({
      肤色: 外观.肤色,
      发色: 外观.发色,
      上衣: 外观.上衣.颜色,
      衬衫: 外观.外套.颜色,
      裤: 外观.下装.颜色,
      领带: 外观.围巾.颜色,
      鞋: 外观.鞋.颜色,
      鞋底: 0x14141a,
      下摆: 0.955,
      款式: 1,
      长裤: 外观.下装.种类 !== '短裤' && 外观.下装.种类 !== '沙滩裤' && 外观.下装.种类 !== '短裙',
      女性: 外观.性别 === '女'
    });
    if (!写入行人外观(骨架, 成品) && !外观槽告警) {
      外观槽告警 = true;
      console.warn('[行人] 外观槽位与骨架不符，民用外观着色已跳过', { 编号, 外观: 外观.id });
    }
  }

  function 写制服外观(骨架, 编号) {
    const 款式 = 警服表[制服款式(编号)] ?? 警服表.patrol;
    const 肤色 = 行人肤色板[Math.abs(Math.round(骨架.seed * 7919)) % 行人肤色板.length];
    const 外观 = 组合行人外观({
      肤色, 发色: 0x14100d, 上衣: 款式.上衣, 衬衫: 款式.衬衫, 裤: 款式.裤, 领带: 款式.领带,
      鞋: 款式.鞋, 鞋底: 0x0d0d0e, 下摆: 0.955, 款式: 1, 长裤: true, 袜色: 1
    });
    if (!写入行人外观(骨架, 外观) && !外观槽告警) {
      外观槽告警 = true;
      console.warn('[行人] 外观槽位与骨架不符，制服着色已跳过', { 编号, 期望槽位: 12 });
    }
  }

  function 取服务器行人群() {
    if (服务器行人群) return 服务器行人群;
    服务器行人群 = new 行人群(行人上限);
    for (const 网格 of 服务器行人群.meshes) {
      网格.name = '服务器行人';
      网格.frustumCulled = false;
      scene.add(网格);
    }
    return 服务器行人群;
  }

  function 租载具(模式) {
    const 池 = 载具闲置池.get(模式);
    const 旧 = 池 && 池.pop();
    if (旧) {
      旧.visible = true;
      return 旧;
    }
    const 模板 = controllerManager.entities[模式]?.mesh;
    if (!模板) return null;
    const 网格 = 模板.clone(true);
    网格.visible = true;
    scene.add(网格);
    return 网格;
  }

  function 还载具(模式, 网格) {
    网格.visible = false;
    网格.name = `服务器载具池:${模式}`;
    const 池 = 载具闲置池.get(模式);
    if (池) 池.push(网格);
    else 载具闲置池.set(模式, [网格]);
  }

  function 建载具记录(实体) {
    const 模式 = 载具模式表[实体.variant] ?? 'car';
    const 网格 = 租载具(模式);
    if (!网格) return null;
    return { 类别: 'vehicle', 模式, 网格, 骨架: null, 序号: -1, x: 0, z: 0, heading: 0, 地面Y: 0 };
  }

  function 建行人记录(编号) {
    if (!取服务器行人群() || 服务器行人.length >= 行人上限) return null;
    const 骨架 = 行人闲置池.pop() ?? new 行人骨架({ seed: 编号种子(编号), female: false, scale: 0.98, girth: 1.03, hair: 0.12, armSwing: 1, stride: 1 });
    骨架.placed = false;
    const 制服 = 编号.startsWith('guard-') || /-(swat|noose|army|sniper|k9)-/.test(编号) || 编号.startsWith('police');
    if (制服) 写制服外观(骨架, 编号);
    else 写民用外观(骨架, 编号, 行人区域, 行人时段);
    const 记录 = { 类别: 'ped', 模式: '', 网格: null, 骨架, 序号: 服务器行人.length, 编号, 编号制服: 制服, x: 0, z: 0, heading: 0, 地面Y: 0 };
    服务器行人.push(记录);
    return 记录;
  }

  function 退役记录(记录) {
    if (记录.类别 === 'vehicle') {
      if (记录.网格) 还载具(记录.模式, 记录.网格);
      return;
    }
    if (记录.骨架) {
      记录.骨架.placed = false;
      行人闲置池.push(记录.骨架);
    }
    const 末位 = 服务器行人.pop();
    if (末位 && 末位 !== 记录) {
      服务器行人[记录.序号] = 末位;
      末位.序号 = 记录.序号;
    }
  }

  function 行人地面高度(记录) {
    return 记录.地面Y;
  }

  function 同步服务器实体(entities) {
    const 自己载具 = globalThis.__leonidaServerSelfVehicle;
    const 列表 = Array.isArray(entities) ? entities : [];
    同步编号集.clear();
    for (const 实体 of 列表) {
      const 编号 = typeof 实体?.id === 'string' ? 实体.id : '';
      if (!编号 || 编号 === 自己载具) continue;
      const 类别 = 实体.kind === 'ped' ? 'ped' : 'vehicle';
      const x = Number(实体.position?.x) || 0;
      const y = Number(实体.position?.y) || 0;
      const z = Number(实体.position?.z) || 0;
      const 朝向 = Number(实体.heading) || 0;
      同步编号集.add(编号);
      let 记录 = 服务器船只.get(编号);
      if (记录 && 记录.类别 !== 类别) {
        服务器船只.delete(编号);
        退役记录(记录);
        记录 = null;
      }
      if (!记录) {
        记录 = 类别 === 'ped' ? 建行人记录(编号) : 建载具记录(实体);
        if (!记录) continue;
        服务器船只.set(编号, 记录);
      }
      if (记录.类别 === 'ped') {
        记录.x = x;
        记录.z = z;
        记录.heading = 朝向;
        记录.地面Y = y;
        continue;
      }
      const 网格 = 记录.网格;
      网格.name = `服务器载具:${编号}`;
      网格.position.set(x, y, z);
      网格.rotation.y = 朝向;
      网格.updateMatrixWorld(true);
    }
    for (const [编号, 记录] of 服务器船只) {
      if (同步编号集.has(编号)) continue;
      服务器船只.delete(编号);
      退役记录(记录);
    }
    globalThis.__leonidaServerVehicleCount = 服务器船只.size - 服务器行人.length;
    globalThis.__leonidaServerPedCount = 服务器行人.length;
  }

  const 航迹记录 = new Map();
  let 航迹时刻 = 0;
  let 上次玩家高度 = null;

  function 取航迹列表() {
    const 现在 = performance.now();
    const 间隔 = 航迹时刻 ? Math.max(航迹参数.最小采样间隔秒, (现在 - 航迹时刻) / 1000) : 航迹参数.最小采样间隔秒;
    航迹时刻 = 现在;
    const 列表 = [];
    const 存活 = new Set();
    for (const [编号, 记录] of 服务器船只) {
      if (记录.类别 !== 'vehicle' || !记录.网格?.visible) continue;
      存活.add(编号);
      const 位 = 记录.网格.position;
      const 上帧 = 航迹记录.get(编号);
      const 瞬时 = 上帧 ? Math.hypot(位.x - 上帧.x, 位.z - 上帧.z) / 间隔 : 0;
      const 速度 = 上帧 ? 上帧.速度 + (瞬时 - 上帧.速度) * 航迹参数.速度平滑比 : 瞬时;
      航迹记录.set(编号, { x: 位.x, z: 位.z, 速度 });
      if (速度 < 航迹参数.最小速度米每秒) continue;
      列表.push({ x: 位.x, z: 位.z, 速度, 朝向: 记录.网格.rotation.y });
    }
    for (const 编号 of 航迹记录.keys()) if (!存活.has(编号)) 航迹记录.delete(编号);
    const 自己 = controllerManager.activeMode === 'person' ? null : controllerManager.getActiveEntity();
    const 自己速度 = Math.abs(Number(自己?.speed) || 0);
    if (自己?.position && 自己速度 >= 航迹参数.最小速度米每秒) {
      列表.push({ x: 自己.position.x, z: 自己.position.z, 速度: 自己速度, 朝向: Number(自己.heading) || 0 });
    }
    return 列表;
  }

  function 检测入水(位置, 高度) {
    const 水线 = 水面常量.海面基准高度;
    const 岸 = 取岛屿边界纵坐标(位置.z);
    const 在水域 = 位置.x < 岸.westX || 位置.x > 岸.eastX;
    const 入水 = 上次玩家高度 !== null && 上次玩家高度 > 水线 && 高度 <= 水线 + 航迹参数.入水判定下限米 && 在水域;
    上次玩家高度 = 高度;
    if (!入水) return;
    const 潮位 = Number(cityGrid.水面系统.统计?.().潮位) || 0;
    cityGrid.水面系统.记录入水(位置.x, 水线 + 潮位, 位置.z, 航迹参数.入水强度);
  }

  function 更新服务器行人(dt) {
    const 群 = 服务器行人群;
    if (!群) return;
    if (globalThis.__game?.任务演出?.降载?.更新远处AI === false) return;
    const 相机 = cameraSystem.camera.position;
    群.begin();
    for (let i = 0; i < 服务器行人.length; i++) {
      const 记录 = 服务器行人[i];
      const dx = 记录.x - 相机.x;
      const dz = 记录.z - 相机.z;
      const 距离平方 = dx * dx + dz * dz;
      if (距离平方 > 行人剔除平方) continue;
      记录.骨架.update(dt, 记录.x, 记录.z, 记录.heading, 行人地面高度, 记录, 0, true);
      群.add(记录.骨架, Math.sqrt(距离平方));
    }
    群.end();
  }
  const 任务敌人战术外观 = Object.freeze({
    掩体: Object.freeze({ 缩放Y: 0.68, 倾角: 0, 颜色: 0x75ffd1 }),
    换位: Object.freeze({ 缩放Y: 0.7, 倾角: 0.08, 颜色: 0x75ffd1 }),
    包夹: Object.freeze({ 缩放Y: 0.92, 倾角: 0.22, 颜色: 0xffd575 }),
    冲锋: Object.freeze({ 缩放Y: 0.92, 倾角: 0.32, 颜色: 0xff8a5a }),
    压制: Object.freeze({ 缩放Y: 0.8, 倾角: 0.12, 颜色: 0xffe08a }),
    交火: Object.freeze({ 缩放Y: 1, 倾角: 0, 颜色: 0x75ffd1 }),
    搜索: Object.freeze({ 缩放Y: 1, 倾角: -0.08, 颜色: 0x9ad0ff }),
    警戒: Object.freeze({ 缩放Y: 1, 倾角: 0, 颜色: 0x9ad0ff }),
    求援: Object.freeze({ 缩放Y: 1, 倾角: 0, 颜色: 0x9ad0ff }),
    撤退: Object.freeze({ 缩放Y: 0.86, 倾角: -0.2, 颜色: 0x9ad0ff }),
    投降: Object.freeze({ 缩放Y: 0.5, 倾角: 0.9, 颜色: 0xbfbfbf }),
    倒地: Object.freeze({ 缩放Y: 0.3, 倾角: 1.2, 颜色: 0x6b6b6b })
  });
  const 任务敌人默认外观 = 任务敌人战术外观.交火;
  const 任务实体模型 = new Map();
  function 同步任务实体(entities) {
    for (const 实体 of entities || []) {
      let 模型 = 任务实体模型.get(实体.id);
      if (!模型) {
        let 网格;
        if (实体.kind === 'ped') 网格 = controllerManager.entities.person.mesh.clone(true);
        else if (实体.kind === 'pickup') 网格 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshStandardMaterial({ color: 0xff5aa5, emissive: 0xff2a7a, emissiveIntensity: 0.6 }));
        else 网格 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.4, 12), new THREE.MeshStandardMaterial({ color: 0x75ffd1, emissive: 0x1affb8, emissiveIntensity: 0.5 }));
        网格.name = `任务实体:${实体.id}`;
        网格.visible = 实体.存活 !== false;
        scene.add(网格);
        模型 = { 网格 };
        任务实体模型.set(实体.id, 模型);
      }
      模型.网格.visible = 实体.存活 !== false;
      模型.网格.position.set(Number(实体.x) || 0, Number(实体.y) || (实体.kind === 'pickup' ? 0.6 : 0.9), Number(实体.z) || 0);
      if (实体.kind === 'enemy') {
        const 外观 = 任务敌人战术外观[实体.战术状态] ?? 任务敌人默认外观;
        模型.网格.scale.y = 实体.投降 === true ? 任务敌人战术外观.投降.缩放Y : 外观.缩放Y;
        模型.网格.rotation.z = 实体.投降 === true ? 任务敌人战术外观.投降.倾角 : 外观.倾角;
        const 材质 = 模型.网格.material;
        if (材质 && 材质.emissive) {
          const 压制 = Math.max(0, Math.min(1, (Number(实体.压制值) || 0) / 100));
          材质.emissive.setHex(实体.投降 === true ? 任务敌人战术外观.投降.颜色 : 外观.颜色);
          材质.emissiveIntensity = 0.45 + 压制 * 0.5;
        }
      }
    }
    for (const [id, 模型] of 任务实体模型) {
      if (!(entities || []).some(实体 => 实体.id === id)) {
        scene.remove(模型.网格);
        任务实体模型.delete(id);
      }
    }
  }
  const 射击靶系统 = new 射击靶呈现({ 场景: scene });
  const 无人机系统 = new 无人机呈现({ 场景: scene });
  window.addEventListener('leonida:world-snapshot', event => {
    globalThis.__leonidaServerSelfVehicle = event.detail?.self?.vehicleId ?? null;
    射击靶系统.同步(event.detail?.self?.玩法);
    无人机系统.同步(event.detail?.self?.玩法);
    cameraSystem.设置外部追随(无人机系统.追随目标());
    同步服务器实体(event.detail?.entities);
    同步任务实体(event.detail?.missionEntities);
  });
  cityGrid.水面系统.设置天气源(() => lightingSystem.天气?.取参数?.() ?? 天气参数表.晴);
  cityGrid.水面系统.设置航迹源(取航迹列表);
  注册每帧回调(更新服务器行人);
  const 射击反馈系统 = new 射击反馈({
    场景: scene,
    相机系统: cameraSystem,
    控制器: controllerManager,
    音频: audioSystem
  });
  dynamicRoots.push(射击反馈系统.组);
  globalThis.__game.射击反馈 = 射击反馈系统;
  globalThis.__game.相机系统 = cameraSystem;
  const 取通缉星级 = () => {
    const 自己 = globalThis.__leonidaWorld?.快照?.self;
    const 通缉 = 自己?.通缉;
    const 值 = typeof 通缉 === 'number' ? 通缉 : Number(通缉?.等级 ?? 通缉?.星级 ?? 自己?.通缉星级 ?? 自己?.wanted ?? 0);
    return Number.isFinite(值) ? 值 : 0;
  };
  let 街道连发 = 连发记录空;
  let 上次街面开火毫秒 = Number.NEGATIVE_INFINITY;
  const 街面射线 = new THREE.Vector3();
  let 街面击杀上报时刻 = Number.NEGATIVE_INFINITY;
  const 处理开火 = (事件) => {
    const 实体 = controllerManager.getActiveEntity();
    if (实体?.type !== 'person') return;
    const 编号 = 取武器();
    if (!是武器编号(编号)) return;
    const 武器 = 武器表[编号];
    const 瞄准 = 战斗输入.取状态().瞄准 === true;
    const 档位 = 武器射击档位(武器, { 正在按住: 事件?.detail?.held === true, 正在瞄准: 瞄准 });
    if (!档位) return;
    const 现在 = performance.now();
    const 间隔毫秒 = 武器射击间隔秒(武器, 档位) * 1000;
    if (现在 - 上次街面开火毫秒 + 节奏容差毫秒 < 间隔毫秒) return;
    上次街面开火毫秒 = 现在;
    const 推进 = 推进连发记录(街道连发, { 武器: 编号, 现在毫秒: 现在, 间隔毫秒, 计入: 档位 === '连发' });
    街道连发 = 推进.记录;
    const 姿态 = globalThis.__leonidaWorld?.快照?.self?.姿态;
    const 施加 = 武器射击施加(武器, {
      档位,
      瞄准: 瞄准 ? '瞄准' : '腰射',
      姿态: 姿态?.蹲伏 === true ? '蹲' : '站',
      连发序号: 推进.序号
    });
    if (!施加) return;
    audioSystem.枪声(实体);
    射击反馈系统.开火(实体, 施加);
    controllerManager.播放上半身('fire');
    const 相机 = cameraSystem.camera;
    const 视线 = 相机.getWorldDirection(街面射线);
    const 方向 = 武器散布方向(武器, 视线, {
      档位,
      瞄准: 瞄准 ? '瞄准' : '腰射',
      姿态: 姿态?.蹲伏 === true ? '蹲' : '站',
      连发序号: 推进.序号
    });
    const 命中 = trafficSystem.街面射击(
      { x: 相机.position.x, y: 相机.position.y, z: 相机.position.z },
      方向,
      街面命中参数.射程,
      施加.街面冲击
    );
    if (!命中) return;
    射击反馈系统.落点({ x: 命中.x, y: 命中.y, z: 命中.z }, 命中.类型, 命中.部位);
    if (命中.类型 === '行人') 射击反馈系统.命中模型(施加.单发伤害, 命中.部位);
    window.dispatchEvent(new CustomEvent('leonida:bullet-impact', {
      detail: { x: 命中.x, y: 命中.y, z: 命中.z, 表面: 取命中表面(命中.类型) }
    }));
    if (命中.类型 !== '行人') return;
    if (现在 - 街面击杀上报时刻 < 街面击杀上报冷却毫秒) return;
    街面击杀上报时刻 = 现在;
    globalThis.__leonidaWorld?.发送?.('traffic:street-kill', { x: Number(命中.x.toFixed(2)), z: Number(命中.z.toFixed(2)) });
  };
  window.addEventListener('leonida:fire', 处理开火);
  window.addEventListener('leonida:ped-sever', (事件) => {
    const 详情 = 事件?.detail;
    if (!详情) return;
    const 点 = { x: Number(详情.x), y: Number(详情.y), z: Number(详情.z) };
    if (![点.x, 点.y, 点.z].every(Number.isFinite)) return;
    射击反馈系统.断肢喷发(点);
    射击反馈系统.血液喷溅(点, 命中部位喷溅强度[详情.命中部位] ?? 1);
  });
  window.addEventListener('leonida:punch', () => {
    const 实体 = controllerManager.getActiveEntity();
    if (实体?.type !== 'person') return;
    audioSystem.拳头(实体);
  });
  const 近战音效事件表 = ['leonida:melee-hit', 'leonida:melee-blocked', 'leonida:melee-perfect', 'leonida:melee-counter',
    'leonida:melee-dodge', 'leonida:melee-guard', 'leonida:melee-grab', 'leonida:melee-release', 'leonida:melee-escape',
    'leonida:melee-downed', 'leonida:melee-execute'];
  for (const 事件名 of 近战音效事件表) {
    window.addEventListener(事件名, (事件) => {
      const 音效 = 取近战音效(事件名);
      if (!音效) return;
      const 详情 = 事件?.detail ?? {};
      const 点 = { x: Number(详情.x), y: Number(详情.y), z: Number(详情.z) };
      const 位置 = [点.x, 点.y, 点.z].every(Number.isFinite) ? 点 : controllerManager.getActiveEntity()?.position ?? null;
      audioSystem.子弹命中(位置, 音效.表面);
      if (事件名 === 'leonida:melee-hit' || 事件名 === 'leonida:melee-execute') {
        window.dispatchEvent(new CustomEvent('leonida:bullet-impact', { detail: { x: 位置?.x, y: 位置?.y, z: 位置?.z, 表面: 音效.表面 } }));
      }
    });
  }
  const 近战意图协议表 = Object.freeze({ 格挡: 'combat:guard', 闪避: 'combat:dodge', 擒拿: 'combat:grab' });
  window.addEventListener('leonida:melee-intent', (事件) => {
    const 详情 = 事件?.detail ?? {};
    const 协议 = 近战意图协议表[详情.类型];
    if (!协议) return;
    const 世界 = globalThis.__leonidaWorld;
    if (typeof 世界?.发送 !== 'function' || !世界?.快照?.self) return;
    const 载荷 = 详情.类型 === '格挡' ? { 按住: 详情.按住 === true } : 详情.类型 === '闪避' ? { 方向: 详情.方向 } : {};
    世界.发送(协议, 载荷);
  });
  window.addEventListener('leonida:reload', () => {
    const 实体 = controllerManager.getActiveEntity();
    if (实体?.type !== 'person') return;
    controllerManager.播放上半身('reload');
  });
  window.addEventListener('leonida:action-rejected', (事件) => {
    const 详情 = 事件?.detail;
    if (详情?.action !== 'combat:shoot' || 详情?.原因 !== '弹匣为空') return;
    射击反馈系统.干响(controllerManager.getActiveEntity());
  });
  globalThis.__服务器载具网格 = 编号 => 按编号取载具模型(编号);
  const 载具车况 = new Map();
  const 按编号取载具模型 = 编号 => {
    const 记录 = 服务器船只.get(编号);
    return 记录 && 记录.类别 === 'vehicle' ? 记录.网格 : null;
  };
  const 取载具位姿 = 编号 => {
    const 网格 = 按编号取载具模型(编号);
    if (网格) return { 位置: 网格.position, 朝向: 网格.rotation?.y ?? 0 };
    if (globalThis.__leonidaServerSelfVehicle !== 编号) return null;
    const 实体 = controllerManager.getActiveEntity();
    if (!实体 || 实体.type === 'person' || !实体.position) return null;
    return { 位置: 实体.position, 朝向: Number(实体.heading) || 0 };
  };
  const 处理载具受损 = (事件) => {
    const 编号 = String(事件?.payload?.vehicleId ?? '');
    if (!编号) return;
    const 车况 = 由服务端损伤(事件.payload?.损伤);
    const 之前 = 载具车况.get(编号) ?? 空车况;
    载具车况.set(编号, 车况);
    const 位姿 = 取载具位姿(编号);
    if (!位姿) return;
    const 旧触发 = 触发项(之前);
    for (const 项 of 触发项(车况)) {
      if (旧触发.includes(项)) continue;
      射击反馈系统.车辆受损({ 位置: 位姿.位置, 朝向: 位姿.朝向, 区域: 项 === '轮胎' ? (车况.左 >= 车况.右 ? '左' : '右') : String(事件.payload?.区域 ?? '前'), 强度: Math.min(1, Number(事件.payload?.强度) || 0.2), 等级: String(事件.payload?.等级 ?? '轻损') });
    }
    if (事件.payload?.等级 === '报废' || 应爆炸(车况)) 射击反馈系统.爆炸(位姿.位置);
  };
  window.addEventListener('leonida:traffic-explosion', (事件) => {
    const 点 = 事件?.detail;
    if (!点 || !Number.isFinite(Number(点.x)) || !Number.isFinite(Number(点.z))) return;
    射击反馈系统.爆炸({ x: Number(点.x), y: Number.isFinite(Number(点.y)) ? Number(点.y) : 0.6, z: Number(点.z) });
    globalThis.__leonidaWorld?.发送?.('traffic:explosion', { x: Number(点.x), z: Number(点.z) });
  });
  window.addEventListener('leonida:world-event', (事件) => {
    const 类型 = 事件?.detail?.type;
    if (类型 === 'player:damaged') 射击反馈系统.受击();
    else if (类型 === 'collection:found') audioSystem.拾取();
    else if (类型 === 'vehicle:damaged') 处理载具受损(事件.detail);
    else if (类型 === 'explosion') {
      const 点 = 事件.detail?.payload;
      if (点 && Number.isFinite(Number(点.x)) && Number.isFinite(Number(点.z))) 射击反馈系统.爆炸({ x: Number(点.x), y: 0.6, z: Number(点.z) });
    }
    else if (类型 === 'vehicle:exploded') {
      const 位置 = 事件.detail?.payload;
      if (位置 && Number.isFinite(Number(位置.x)) && Number.isFinite(Number(位置.z))) 射击反馈系统.爆炸({ x: Number(位置.x), y: Number(位置.y) || 0.6, z: Number(位置.z) });
    }
    任务演出系统.处理(事件?.detail);
  });
  let 篮球模式 = false;
  function 检测篮球场() {
    if (controllerManager.activeMode !== 'person') { if (篮球模式) { 篮球模式 = false; globalThis.dispatchEvent(new CustomEvent('leonida:mode', { detail: controllerManager.activeMode })); } return; }
    const 暂停中 = document.body.classList.contains('game-paused');
    const 位置 = controllerManager.getActiveEntity().position;
    const 在场内 = !暂停中 && Math.hypot(位置.x - 篮球场.x, 位置.z - 篮球场.z) <= 篮球场.半径;
    if (在场内 && !篮球模式) { 篮球模式 = true; globalThis.dispatchEvent(new CustomEvent('leonida:mode', { detail: 'basketball' })); }
    else if (!在场内 && 篮球模式) { 篮球模式 = false; globalThis.dispatchEvent(new CustomEvent('leonida:mode', { detail: 'person' })); }
  }
  function 创建篮球场() {
    const 组 = new THREE.Group();
    const 地板 = new THREE.Mesh(new THREE.CircleGeometry(篮球场.半径, 48), new THREE.MeshStandardMaterial({ color: 0x27584d, roughness: 0.92 }));
    地板.rotation.x = -Math.PI / 2;
    地板.position.set(篮球场.x, 0.05, 篮球场.z);
    地板.receiveShadow = true;
    const 场线材质 = new THREE.MeshStandardMaterial({ color: 0xe8dcc3, roughness: 0.9 });
    const 中圈 = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.55, 48), 场线材质);
    中圈.rotation.x = -Math.PI / 2;
    中圈.position.set(篮球场.x, 0.07, 篮球场.z);
    const 罚球圈 = new THREE.Mesh(new THREE.RingGeometry(5.6, 5.85, 64), 场线材质);
    罚球圈.rotation.x = -Math.PI / 2;
    罚球圈.position.set(篮球场.x, 0.07, 篮球场.z);
    const 篮架 = new THREE.Group();
    const 立柱 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 3.5, 12), new THREE.MeshStandardMaterial({ color: 0x46525c, roughness: 0.6, metalness: 0.4 }));
    立柱.position.set(0, 1.75, -0.5);
    立柱.castShadow = true;
    const 篮板 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.05, 0.06), new THREE.MeshStandardMaterial({ color: 0xf1e9d7, roughness: 0.7 }));
    篮板.position.set(0, 3.42, 0);
    篮板.castShadow = true;
    const 篮筐 = new THREE.Mesh(new THREE.TorusGeometry(0.229, 0.023, 10, 24), new THREE.MeshStandardMaterial({ color: 0xe2622b, roughness: 0.45, metalness: 0.6 }));
    篮筐.rotation.x = Math.PI / 2;
    篮筐.position.set(0, 3.05, 0.36);
    篮架.add(立柱, 篮板, 篮筐);
    篮架.position.set(篮球场.x, 0, 篮球场.z - 篮球场.半径 + 0.6);
    组.add(地板, 中圈, 罚球圈, 篮架);
    return 组;
  }
  scene.add(创建篮球场());

  function selectCamera(camId, snap = false) {
    cameraSystem.setCameraPreset(camId, snap);
  }

  function cycleCamera(step) {
    const n = 镜头预设.length;
    const idx = 镜头预设.findIndex((p) => p.id === cameraSystem.activePresetId);
    selectCamera(镜头预设[(idx + step + n) % n].id, true);
  }

  const TIME_TRANSITION = 2;
  function selectTime(timeId, instant = false) {
    if (instant) {
      lightingSystem.applyPreset(timeId);
      colorGrade.applyPreset(lightingSystem.activePresetId);
    } else if (timeId !== lightingSystem.activePresetId) {
      lightingSystem.transitionTo(timeId, TIME_TRANSITION);
      colorGrade.transitionTo(lightingSystem.activePresetId, TIME_TRANSITION);
    }
    globalThis.dispatchEvent(new CustomEvent('leonida:time', { detail: lightingSystem.activePresetId }));
  }

  window.addEventListener('leonida:mode-set', (e) => selectMode(String(e.detail || 'person')));
  window.addEventListener('leonida:camera-set', (e) => {
    const 预设 = String(e.detail || 'chase');
    if (任务演出系统.请求相机预设(预设)) return;
    selectCamera(预设, true);
  });
  window.addEventListener('leonida:time-set', (e) => {
    const 预设 = String(e.detail || 'golden');
    游戏分钟 = 取预设起始分钟(预设);
    上次时段 = 游戏时钟时段(游戏分钟);
    globalThis.__leonidaGameMinute = 游戏分钟;
    selectTime(预设);
  });
  window.addEventListener('leonida:time-scale', (e) => { 时间缩放 = 钳制时间缩放(e?.detail?.值 ?? e?.detail); });
  window.addEventListener('leonida:sound-set', (e) => {
    写本地('leonida.sound', e.detail !== false ? '1' : '0');
  });
  window.addEventListener('leonida:map-request', () => mapSystem.toggleFullMap(true));

  function 切换纯净视图() {
    const 已最小 = document.body.classList.toggle('hud-minimized');
    window.dispatchEvent(new CustomEvent('leonida:hud-minimized', { detail: 已最小 }));
  }

  document.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('button') : null;
    if (btn && e.detail > 0) btn.blur();
  });

  const roadNames = new Set(道路表.map((r) => r.name));
  const placeNames = new Set(纽约地标表.map((l) => l.name));
  let locationText = '';
  function renderLocation(label) {
    if (!elLocation || label === locationText) return;
    locationText = label;
    elLocation.classList.toggle('hidden', !label);
    let place = '';
    let streets = label;
    const split = label.indexOf(' · ');
    if (split >= 0) {
      place = label.slice(0, split);
      streets = label.slice(split + 3);
    } else if (placeNames.has(label) || (!label.includes(' & ') && !roadNames.has(label))) {
      place = label;
      streets = '';
    }
    const nodes = [];
    if (place) {
      const el = document.createElement('div');
      el.className = 'location-place';
      el.textContent = place;
      nodes.push(el);
    }
    if (streets) {
      const row = document.createElement('div');
      row.className = 'location-signs';
      const 附近词 = 取文本('位置.附近');
      if (streets.startsWith(`${附近词} `)) {
        streets = streets.slice(附近词.length + 1);
        const 附近节点 = document.createElement('span');
        附近节点.className = 'location-near';
        附近节点.textContent = 附近词;
        row.appendChild(附近节点);
      }
      for (const name of streets.split(' & ')) {
        const sign = document.createElement('span');
        sign.className = 'street-sign';
        sign.textContent = name;
        row.appendChild(sign);
      }
      nodes.push(row);
    }
    elLocation.replaceChildren(...nodes);
  }

  function teleport失败(x, z, destinationKey, 错误) {
    const 类型 = 错误 instanceof Error ? 错误.name : typeof 错误;
    const 消息 = 错误 instanceof Error ? 错误.message : typeof 错误 === 'string' ? 错误 : '';
    const 说明 = new Error(`载具传送失败：${destinationKey || `${x},${z}`}（${类型}${消息 ? `：${消息}` : ''}）`);
    说明.name = '传送失败';
    Object.assign(说明, { code: 'TELEPORT_ACTIVE_FAILED', 目的地: destinationKey || `${x},${z}`, 原因类型: 类型 });
    return 说明;
  }

  function teleportTo(x, z, heading = Math.PI, destinationKey = '') {
    if (destinationKey) globalThis.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: destinationKey }));
    let destination;
    try {
      destination = controllerManager.teleportActiveTo(x, z, heading);
      if (!destination || !Number.isFinite(destination.x) || !Number.isFinite(destination.z)) throw new Error('没有可用落点');
    } catch (错误) { throw teleport失败(x, z, destinationKey, 错误); }
    touchControls.reset();
    gamepadControls.reset();
    cameraSystem.resetForTeleport();
    selectCamera('chase', true);
    mapSystem.waypoint = {
      x: destination.x,
      z: destination.z,
      name: 取地点标签(destination.x, destination.z)
    };
    return destination;
  }

  mapSystem = new 纽约地图系统({
    controllerManager,
    cameraSystem,
    allBlocks: cityBlocks.allBlocks,
    onToggle: (open) => {
      controllerManager.resetInput();
      touchControls.setEnabled(!open);
      gamepadControls.setEnabled(!open);
      const mapHint = document.getElementById('fullmap-hover-info');
      if (open && touchControls.available && mapHint) {
        mapHint.textContent = 取文本('地图.触屏提示');
      }
    },
    onTeleport: teleportTo
  });
  globalThis.__game.mapSystem = mapSystem;

  window.addEventListener('keydown', (e) => {
    if (是否在输入框打字(e)) return;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    switch (意图.命中动作(e)) {
      case '切模式人':
        selectMode('person');
        break;
      case '切模式车':
        selectMode('car');
        break;
      case '切模式自行车':
        selectMode('cyclist');
        break;
      case '切模式直升机':
        selectMode('helicopter');
        break;
      case '相机跟随':
        selectCamera('chase', true);
        break;
      case '相机动作':
        selectCamera('action', true);
        break;
      case '相机第一人称':
        selectCamera('pov', true);
        break;
      case '相机塔楼大道':
        selectCamera('towerRoad', true);
        break;
      case '相机光明广场':
        selectCamera('lumina', true);
        break;
      case '相机中央车站':
        selectCamera('central', true);
        break;
      case '切相机':
        cycleCamera(e.shiftKey ? -1 : 1);
        break;
      case '纯净视图':
        切换纯净视图();
        break;
      case '声音开关':
        audioSystem.设置启用(!audioSystem.启用);
        写本地('leonida.sound', audioSystem.启用 ? '1' : '0');
        break;
      default:
        return;
    }
    e.preventDefault();
  });

  window.addEventListener('resize', () => {
    cameraSystem.onResize(window.innerWidth, window.innerHeight);
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (mapSystem.isFullMapOpen) {
      mapSystem.resizeFullCanvas();
      mapSystem.renderFullMap();
    }
  });

  selectMode(controllerManager.activeMode);
  selectCamera('chase', true);
  selectTime(localStorage.getItem('leonida.time') || 'golden', true);
  markInit('ui');

  await showLoadingStage('postFX');
  scene.visible = false;
  渲染一帧();
  scene.visible = true;
  markInit('postFX');

  const 预编译 = 创建预编译调度({
    渲染器: renderer,
    场景: scene,
    相机: cameraSystem.camera,
    档位: 初始预设.档位,
    签名: 初始预设.档位,
    动态根表: dynamicRoots,
    准备: () => {
      renderer.setRenderTarget(scenePass.renderTarget);
      renderer.setMRT(sceneMRT);
    },
    恢复: () => {
      renderer.setMRT(null);
      renderer.setRenderTarget(null);
    }
  });
  预编译.收集();
  globalThis.__GTA6预编译 = 预编译;
  await showLoadingStage('warmup');
  const 首帧预热 = 建首帧预热({
    渲染器: renderer,
    场景: scene,
    相机: cameraSystem.camera,
    准备: () => {
      renderer.setRenderTarget(scenePass.renderTarget);
      renderer.setMRT(sceneMRT);
    },
    恢复: () => {
      renderer.setMRT(null);
      renderer.setRenderTarget(null);
    },
    记录: console
  });
  globalThis.__GTA6首帧预热 = 首帧预热;
  const 首屏进度 = (已, 总) => setLoadingProgress(阶段进度('warmup', 已 / Math.max(1, 总)), 0.3);
  if (预编译.统计.缓存命中) {
    console.info('[首帧预热] 预编译清单命中，按清单首屏键编译，跳过全场景 compileAsync');
    await 预编译.编译首屏((已, 总) => 首屏进度(已, 总));
  } else {
    await 首帧预热.首屏编译((已, 总) => 首屏进度(已, 总));
  }
  markInit('首屏编译');

  let lastTime = performance.now();
  let elapsed = 0;
  let fpsTimer = 0;
  let lastRenderedAt = -Infinity;
  let 上次地图毫秒 = -Infinity;
  let warmedUp = false; 

  const 预热小地图 = () => {
    if (typeof mapSystem.预热 !== 'function') {
      mapSystem.update();
      return;
    }
    mapSystem.预热();
  };

  const 长帧探针 = 建长帧探针(globalThis.__GTA6长帧配置 || {});
  let 接管载具预热状态 = 0;
  const 预热接管载具模型 = () => {
    if (接管载具预热状态 !== 0 || !性能实验('载具预热', true)) return;
    const 资源 = controllerManager.entities?.car?.真实车辆;
    if (!资源?.容器) return;
    接管载具预热状态 = 1;
    const 起 = performance.now();
    renderer.compileAsync(资源.容器, cameraSystem.camera, scene)
      .then(() => { 接管载具预热状态 = 2; console.info(`[预热] 接管载具模型 ${Math.round(performance.now() - 起)}ms`); })
      .catch((错) => { 接管载具预热状态 = 0; 记录静默异常('主入口', '预热载具模型失败', 错, { 频控: 20 }); });
  };
  globalThis.__GTA6长帧 = 长帧探针;
  渲染分段 = (名, 毫秒) => 长帧探针.记录段(名, 毫秒);
  let 段起点 = 0;
  const 段始 = () => { 段起点 = performance.now(); };
  const 段止 = (名) => { 长帧探针.记录段(名, performance.now() - 段起点); };

  const 人物取证开 = (() => {
    try { return new URLSearchParams(location.search).get('人物取证') === '1'; } catch { return false; }
  })();
  if (人物取证开) {
    const 装人物取证 = () => {
      const 实体 = controllerManager.getActiveEntity?.();
      const 状态 = 实体?.真实人物;
      if (!状态) return false;
      for (const 子 of scene.children) 子.visible = 子 === 实体.mesh;
      for (const 子 of 实体.mesh.children) 子.visible = 子 === 状态.容器;
      状态.容器.visible = true;
      const 平涂 = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
      状态.容器.traverse(节点 => { if (!节点.isMesh) return; 节点.__原材质 = 节点.material; 节点.material = 平涂; });
      scene.background = new THREE.Color(0x000000);
      scene.fog = null;
      const 相机 = cameraSystem.camera;
      const 纯黑 = new THREE.Color(0x000000);
      let 方位 = 0;
      cameraSystem.update = () => { 摆位(); };
      const 摆位 = () => {
        const 中心 = new THREE.Vector3();
        状态.容器.getWorldPosition(中心);
        const 角 = 方位 * Math.PI / 180;
        const 距 = (1.75 / 0.8 / 2) / Math.tan(30 * Math.PI / 360);
        相机.fov = 30;
        相机.aspect = innerWidth / innerHeight;
        相机.near = 0.01;
        相机.far = 5000;
        相机.position.set(中心.x + Math.sin(角) * 距, 中心.y + 0.875, 中心.z + Math.cos(角) * 距);
        相机.lookAt(中心.x, 中心.y + 0.875, 中心.z);
        相机.updateProjectionMatrix();
        相机.updateMatrixWorld(true);
        scene.background = 纯黑;
        scene.fog = null;
        for (const 子 of scene.children) if (子 !== 实体.mesh) 子.visible = false;
      };
      globalThis.__人物取证 = {
        设方位(度) { 方位 = 度; 摆位(); return 方位; },
        摆位,
        身份() {
          let 网格数 = 0; let 蒙皮数 = 0; let 骨骼数 = 0;
          const 材质集 = new Set();
          状态.容器.traverse(节点 => {
            if (节点.isSkinnedMesh) { 蒙皮数++; 骨骼数 = Math.max(骨骼数, 节点.skeleton?.bones?.length ?? 0); }
            if (!节点.isMesh) return;
            网格数++;
            for (const 材质 of (Array.isArray(节点.material) ? 节点.material : [节点.material])) if (材质) 材质集.add(材质.uuid);
          });
          return { 网格数, 蒙皮数, 骨骼数, 材质数: 材质集.size, 平涂材质数: 1 * 材质集.size > 0 ? 1 : 0 };
        },
        原身份() {
          let 网格数 = 0; let 蒙皮数 = 0; let 骨骼数 = 0; const 贴图集 = new Set(); const 材质集 = new Set();
          状态.容器.traverse(节点 => {
            if (节点.isSkinnedMesh) { 蒙皮数++; 骨骼数 = Math.max(骨骼数, 节点.skeleton?.bones?.length ?? 0); }
            if (!节点.isMesh) return;
            网格数++;
            const 材质 = 节点.__原材质 ?? 节点.material;
            for (const 项 of (Array.isArray(材质) ? 材质 : [材质])) { if (!项) continue; 材质集.add(项.uuid); if (项.map) 贴图集.add(项.map.uuid); }
          });
          return { 网格数, 蒙皮数, 骨骼数, 材质数: 材质集.size, 贴图数: 贴图集.size };
        }
      };
      return true;
    };
    if (!装人物取证()) {
      const 句柄 = setInterval(() => { if (装人物取证()) clearInterval(句柄); }, 400);
    }
  }

  const 实体前态 = { 实体: null, x: 0, y: 0, z: 0, 朝向: 0, 朝向有效: false, 有效: false };

  function 取世界帧间隔(rawDt, 时间缩放) {
    const dt = 世界帧间隔(rawDt, 时间缩放);
    return dt;
  }

  function 记录实体前态() {
    const 实体 = controllerManager.getActiveEntity();
    if (!实体 || !实体.position) {
      实体前态.有效 = false;
      return;
    }
    if (实体 !== 实体前态.实体) {
      实体前态.实体 = 实体;
      实体前态.有效 = false;
    }
    if (取瞬移标记(实体)) {
      清除瞬移标记(实体);
      实体前态.有效 = false;
    } else if (位置跳变(实体前态, 实体.position)) {
      实体前态.有效 = false;
    }
    实体前态.x = 实体.position.x;
    实体前态.y = 实体.position.y;
    实体前态.z = 实体.position.z;
    const 朝向 = Number(实体.heading);
    if (Number.isFinite(朝向)) {
      实体前态.朝向 = 朝向;
      实体前态.朝向有效 = true;
    } else {
      实体前态.朝向有效 = false;
    }
    实体前态.有效 = true;
  }

  function 应用渲染插值(alpha) {
    const 实体 = controllerManager.getActiveEntity();
    if (!实体 || 实体 !== 实体前态.实体) return;
    if (!应用实体渲染插值(实体, 实体前态, alpha)) 实体前态.有效 = false;
  }

  renderer.setAnimationLoop((now) => {
    const frameInterval = Number(globalThis.__game?.quality?.帧间隔) || 0;
    if (frameInterval > 0 && now - lastRenderedAt + 0.5 < frameInterval) return;
    lastRenderedAt = now;
    长帧探针.开始帧();
    const rawDt = (now - lastTime) * 0.001;
    lastTime = now;
    诊断?.记录帧(rawDt * 1000);
    const 帧dt = 世界帧间隔(rawDt, 1);
    段始();
    画质帧?.每帧(帧dt, rawDt * 1000);
    缩放闸.冲刷(rawDt * 1000, 档位目标帧时间(globalThis.__game?.quality?.档位 ?? 初始预设.档位), 应用渲染缩放);
    段止('画质');
    const 帧间隔 = 取世界帧间隔(rawDt, 时间缩放);
    const 帧 = 模拟时钟.推进(帧间隔);
    诊断?.记录时钟(帧);
    游戏分钟 = 推进游戏分钟(游戏分钟, rawDt);
    globalThis.__leonidaGameMinute = 游戏分钟;
    const 时钟时段 = 游戏时钟时段(游戏分钟);
    if (时钟时段 !== 上次时段) {
      上次时段 = 时钟时段;
      selectTime(时段对应预设[时钟时段]);
    }
    const 天气参数 = lightingSystem.天气?.取参数?.() ?? 天气参数表.晴;
    const 时段名 = 取预设时段(lightingSystem.activePresetId);
    const 夜间 = 是夜间时段(时段名);

    trafficSystem.setEnvironment(天气参数.雨量, 夜间 ? 1 : 0, { 时段: 时段名, 区域: 行人区域, 档位: globalThis.__game?.quality?.档位 });
    段始();
    gamepadControls.update(帧dt);
    战斗输入.每帧(now);
    let 街道毫秒 = 0;
    let 交通毫秒 = 0;
    for (let 步 = 0; 步 < 帧.步数; 步 += 1) {
      const dt = 帧.步长秒;
      elapsed += dt;
      记录实体前态();
      安全调用('室内系统', () => 室内系统.每帧(dt));
      controllerManager.update(dt, elapsed, cameraSystem.initialized ? cameraSystem.currentPos : null);
      controllerManager.poseCharacters(dt, cameraSystem.initialized ? cameraSystem.currentPos : null);
      const 街道起 = performance.now();
      街道家具系统.每帧(dt, cameraSystem.currentPos, 路灯应亮(夜间, 天气参数.雨量, 天气参数.光照压暗));
      街道毫秒 += performance.now() - 街道起;
      cityGrid.水面系统.更新(dt);
      const 交通起 = performance.now();
      trafficSystem.update(
        dt,
        elapsed,
        cameraSystem.currentPos,
        controllerManager.getActiveEntity(),
        controllerManager.activeMode,
        cameraSystem.camera
      );
      highwayTraffic.update(dt, cameraSystem.camera, controllerManager.getActiveEntity(), controllerManager.activeMode);
      交通毫秒 += performance.now() - 交通起;
      射击反馈系统.每帧(dt);
      任务演出系统.每帧(dt);
      水下生态.更新(dt, cameraSystem.camera);
      globalThis.__leonidaRemotePlayers?.更新(globalThis.__leonidaLatestPlayers || [], globalThis.__leonidaSelfId || '', cameraSystem.camera, dt);
    }
    应用渲染插值(帧.alpha);
    长帧探针.记录段('街道家具', 街道毫秒);
    长帧探针.记录段('交通', 交通毫秒);
    段止('控制器');
    const 自己位置 = controllerManager.getActiveEntity().position;
    段始();
    检测入水(自己位置, Number(自己位置.y) || 0);
    const 新区域 = 取行人区域(自己位置.x, 自己位置.z);
    if (新区域 !== 行人区域 || 时段名 !== 行人时段) {
      行人区域 = 新区域;
      行人时段 = 时段名;
      for (const 记录 of 服务器行人) {
        if (记录.编号制服) continue;
        写民用外观(记录.骨架, 记录.编号, 行人区域, 行人时段);
      }
    }
    audioSystem.设置室内(室内系统.在室内());
    audioSystem.设置水下(controllerManager.serverDiving === true);
    检测篮球场();
    安全调用('相机系统', () => cameraSystem.update(帧dt, elapsed));
    派发每帧(取帧推进秒(帧), elapsed, 帧);
    段止('世界杂项');
    streetDetails.signalClock.value = 帧.渲染秒;
    if (boroughs.update) boroughs.update(elapsed); 
    段始();
    cityBlocks.update(cameraSystem.currentPos.x, cameraSystem.currentPos.z);
    if (cityBlocks.updateLights) cityBlocks.updateLights(cameraSystem.camera);
    街面涂鸦.更新(cameraSystem.currentPos);
    段止('建筑流式');
    段始();
    if (streetDetails.update) streetDetails.update(cameraSystem.camera);
    段止('街面细节');
    lightingSystem.update(cameraSystem.currentPos, rawDt * 1000, 档位目标帧时间(globalThis.__game?.quality?.档位 ?? 初始预设.档位));
    colorGrade.update(rawDt);
    段始();
    if (rawDt * 1000 <= 档位目标帧时间(globalThis.__game?.quality?.档位 ?? 初始预设.档位) * 地图刷新预算.帧倍率 &&
      performance.now() - 上次地图毫秒 >= 地图刷新预算.最小间隔毫秒) {
      上次地图毫秒 = performance.now();
      mapSystem.update();
    }
    段止('地图');
    const 海岸 = 取岛屿边界纵坐标(自己位置.z);
    const 临海 = Math.min(Math.abs(自己位置.x - 海岸.westX), Math.abs(自己位置.x - 海岸.eastX)) < 120 ? 1 : 0;
    globalThis.__game.环境状态 = { 时段: 时段名, 夜间, 雨量: 天气参数.雨量, 光照压暗: 天气参数.光照压暗 };
    audioSystem.设置时段(lightingSystem.activePresetId);
    audioSystem.设置通缉等级?.(取通缉星级());
    audioSystem.更新(帧间隔, elapsed, cameraSystem.camera, 夜间, { weather: 天气参数.雨量, coastal: 临海 });
    电台栏.每帧();
    段始();
    if (warmedUp && 任务演出系统.降载?.更新场景剔除 !== false) 更新场景剔除(cameraSystem.camera.position);
    段止('剔除');
    for (const root of dynamicRoots) root.updateMatrixWorld();

    if (!warmedUp) {
      渲染一帧();
      安全调用('地图预热', 预热小地图);
      markInit('warmup');
    }
    诊断?.重置渲染统计();
    段始();
    渲染一帧();
    段止('渲染');
    诊断?.记录渲染();
    if (warmedUp) 预编译.每帧(rawDt * 1000, 档位目标帧时间(globalThis.__game?.quality?.档位 ?? 初始预设.档位));
    长帧探针.结束帧();
    预热接管载具模型();

    if (!warmedUp) {
      warmedUp = true;
      markInit('firstFrame');
      const device = renderer.backend.device;
      setLoadingProgress(1);
      if (loadingOverlay) loadingOverlay.classList.add('hidden');
      Promise.resolve(device && device.queue.onSubmittedWorkDone()).catch((错误) => { 记录静默异常('主入口', 'GPU 提交等待失败', 错误, { 频控: 600 }); }).then(() => {
        markInit('gpu');
        console.log(`[init] ${initTimings.join(', ')}`);
        initTimings = null;
        audioSystem.就绪 = true;
        audioSystem.应用设置?.();
        globalThis.dispatchEvent(new CustomEvent('leonida:world-ready'));
      });
    }

    fpsTimer += Math.max(0, rawDt);
    if (fpsTimer >= 0.25) {
      fpsTimer = 0;
      const activeEnt = controllerManager.getActiveEntity();
      const where = activeEnt.position;
      renderLocation(取地点标签(where.x, where.z));
      let 最近地名 = null;
      let 最近距离 = 地名探索判定.到达半径米;
      for (const 目的地 of 目的地注册表) {
        const 距离 = Math.hypot(where.x - 目的地.x, where.z - 目的地.z);
        if (距离 <= 最近距离) { 最近距离 = 距离; 最近地名 = 目的地; }
      }
      if (最近地名) 登记探索('地名', 最近地名.id);
      globalThis.dispatchEvent(new CustomEvent('leonida:location', { detail: { label: locationText, x: where.x, y: where.y, z: where.z, heading: activeEnt.heading } }));
    }
  });
}

let 世界渲染已启动 = false;

安装设置请求合并();
启动设置同步();

export async function 启动世界渲染() {
  if (世界渲染已启动) return;
  世界渲染已启动 = true;
  try {
    await initApp();
  } catch (error) {
    console.error('WORLD_INIT_FAILED', error);
    globalThis.dispatchEvent(new CustomEvent('leonida:world-failed', { detail: { code: 'WORLD_INIT_FAILED' } }));
  }
}

import { 取文本 } from '../../locales/index.js';
import * as THREE from 'three/webgpu';
import { 创建材质守护 } from './材质守护.js';
import { 创建诊断, 诊断开启 } from './诊断.js';
import { 街面命中参数, 街面击杀上报冷却毫秒 } from '../../../shared/domain/街面命中领域.js';
import { pass, mrt, output, normalView, positionView, metalness, roughness, vec2, smoothstep, max } from 'three/tsl';
import { ssr } from 'three/addons/tsl/display/SSRNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { denoise } from 'three/addons/tsl/display/DenoiseNode.js';
import { fsr1 } from 'three/addons/tsl/display/FSR1Node.js';
import { 创建后处理 } from './后处理.js';
import { ClusteredLighting } from 'three/addons/lighting/ClusteredLighting.js';
import { 取地点标签, 取岛屿边界纵坐标, 是否在输入框打字, 道路表, 街区表, 纽约地标表 } from './城市配置.js';
import { 构建城市网格 } from './城市网格.js';
import { 构建行政区 } from './行政区.js';
import { 构建地标 } from './地标.js';
import { 构建城市街块 } from './建筑.js';
import { 构建街道细节 } from './街道细节.js';
import { 创建交通系统, 创建高速车流 } from './交通.js';
import { 构建路面标线 } from './路面标线.js';
import { 第三人称控制器管理 } from './控制器.js';
import { 触屏控制 } from './触屏控制.js';
import { 手柄控制 } from './手柄控制.js';
import { 创建战斗输入总线, 安装键鼠战斗输入, 开火事件名 } from '../../ui/战斗输入.js';
import * as 意图 from '../../input/意图.js';
import { 摄像机系统, 镜头预设 } from './摄像机.js';
import { 光照系统 } from './光照.js';
import { 纽约地图系统 } from './纽约地图.js';
import { 创建水下生态 } from './水下生态.js';
import { 布置场景剔除, 更新场景剔除, 设置剔除档 } from './场景剔除.js';
import { 分块剔除半径 } from '../../../shared/domain/距离剔除.js';
import { 世界飘字 } from './世界飘字.js';
import { 城市音频系统 } from './音频系统.js';
import { 城市统一量, 设置各向异性上限, 设置程序化贴图边长 } from './TSL材质.js';
import { 获取画质设置, 帧率间隔 } from '../../ui/画质设置.js';
import { 取画质预设, 车辆密度系数, 行人密度系数 } from '../../../shared/domain/画质档.js';
import { 启动设置同步 } from '../../ui/设置数据.js';
import { 篮球场地 } from '../../../shared/domain/篮球场地.js';
import { 抢劫交互 } from './抢劫交互.js';
import { 玩法交互 } from './玩法交互.js';
import { 室内入口 } from './室内入口.js';
import { 创建街道家具 } from './街道家具.js';
import { 射击反馈, 命中部位喷溅强度 } from './射击反馈.js';
import { 由服务端损伤, 触发项, 应爆炸, 空车况 } from './车辆损伤.js';
import { 任务演出 } from './任务演出.js';
import { 射击靶呈现 } from './射击靶呈现.js';
import { 无人机呈现 } from './无人机呈现.js';
import { 派发每帧, 注册每帧回调 } from './帧回调.js';
import { 行人群, 行人骨架, 行人肤色板, 组合行人外观, 写入行人外观 } from './行人.js';


async function initApp() {
  const container = document.getElementById('canvas-container');
  const loadingOverlay = document.getElementById('loading-overlay');
  const loadingStatus = document.getElementById('loading-status');
  const loadingFill = document.getElementById('loading-progress');
  const 初始画质 = 获取画质设置();
  const 初始预设 = 初始画质.预设;

  const STAGE_MS = {
    data: 1800, renderer: 50, lighting: 60, cityGrid: 1800, boroughs: 560, landmarks: 200, blocks: 2100,
    streetDetails: 2200, traffic: 860, roadPaint: 170, controllers: 50, culling: 730, ui: 50, postFX: 60,
    compile: 3900, warmup: 1950, gpu: 300
  };
  const stageNames = Object.keys(STAGE_MS);
  const totalStageMs = stageNames.reduce((sum, name) => sum + STAGE_MS[name], 0);
  const loadingStartedAt = performance.now();
  let loadingStage = { from: 0, to: STAGE_MS.data / totalStageMs };

  const setLoadingProgress = (p, seconds = 0.3) => {
    if (!loadingFill) return;
    loadingFill.style.animation = 'none';
    loadingFill.style.transition = `transform ${seconds}s ${seconds > 0.3 ? 'linear' : 'ease'}`;
    loadingFill.style.transform = `scaleX(${Math.min(1, Math.max(0, p))})`;
  };
  const setStageProgress = (f) => setLoadingProgress(loadingStage.from + (loadingStage.to - loadingStage.from) * f);

  function beginLoadingStage(message, name, glide = true) {
    if (loadingStatus) loadingStatus.textContent = message;
    const index = stageNames.indexOf(name);
    const before = stageNames.slice(0, index).reduce((sum, n) => sum + STAGE_MS[n], 0);
    loadingStage = { from: before / totalStageMs, to: (before + STAGE_MS[name]) / totalStageMs };
    if (!glide) return setLoadingProgress(loadingStage.from);
    const ranMs = before - STAGE_MS.data;
    const pace = ranMs >= 1000 ? Math.min(4, Math.max(0.5, (performance.now() - loadingStartedAt) / ranMs)) : 1;
    setLoadingProgress(loadingStage.to, (STAGE_MS[name] * pace) / 1000);
  }

  async function showLoadingStage(message, name, glide) {
    beginLoadingStage(message, name, glide);
    if (document.hidden) return;
    await new Promise((resolve) => {
      const timeout = setTimeout(resolve, 100);
      requestAnimationFrame(() => {
        clearTimeout(timeout);
        setTimeout(resolve, 0);
      });
    });
  }

  await showLoadingStage(取文本('加载.图形'), 'renderer');

  const isFirefox = typeof navigator !== 'undefined' && /Firefox\//.test(navigator.userAgent);
  const renderer = new THREE.WebGPURenderer({
    antialias: !isFirefox,
    powerPreference: 'high-performance',
    reversedDepthBuffer: true
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 初始预设.渲染缩放));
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
  const 最大各向异性 = Math.max(1, Math.floor(renderer.backend?.capabilities?.getMaxAnisotropy?.() || 16));
  设置各向异性上限(Math.min(最大各向异性, 初始预设.各向异性级别));
  设置程序化贴图边长(初始预设.程序化贴图边长);

  await showLoadingStage(取文本('加载.天空光照'), 'lighting');
  const scene = new THREE.Scene();
  const lightingSystem = new 光照系统(scene, renderer);
  markInit('lighting');

  await showLoadingStage(取文本('加载.街道公园'), 'cityGrid');
  const cityGrid = 构建城市网格(scene);
  markInit('cityGrid');
  await showLoadingStage(取文本('加载.桥梁外围'), 'boroughs');
  const boroughs = 构建行政区(scene, { sidewalks: cityGrid.sidewalks });
  markInit('boroughs');
  await showLoadingStage(取文本('加载.地标'), 'landmarks');
  const { colliders: landmarkColliders } = 构建地标(scene);
  markInit('landmarks');
  await showLoadingStage(取文本('加载.建筑立面'), 'blocks');
  const cityBlocks = 构建城市街块(scene, landmarkColliders);
  markInit('blocks');
  const allColliders = [...landmarkColliders, ...cityBlocks.colliders, ...boroughs.colliders, ...(cityGrid.colliders || [])];

  await showLoadingStage(取文本('加载.街景'), 'streetDetails');
  const streetDetails = 构建街道细节(scene, allColliders);
  const 街道家具系统 = 创建街道家具({ 场景: scene, 人行道表: cityGrid.sidewalks, 建筑表: allColliders });
  街道家具系统.设置密度(初始预设.街面实例倍率);
  markInit('streetDetails');
  await showLoadingStage(取文本('加载.交通行人'), 'traffic');
  const trafficSystem = 创建交通系统(scene, cityGrid.sidewalks, [
    ...cityGrid.footprints,
    ...streetDetails.footprints,
    ...allColliders.filter((c) => !c.obb && (c.minY ?? 0) < 3.5)
  ], streetDetails.signalIntersections);
  markInit('traffic');
  const highwayTraffic = 创建高速车流(scene, cityGrid.highwayLanes);
  await showLoadingStage(取文本('加载.道路标线'), 'roadPaint');
  构建路面标线(scene, trafficSystem.network, cityGrid.roadPaint);
  markInit('roadPaint');

  await showLoadingStage(取文本('加载.玩家控制'), 'controllers');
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
  const touchControls = new 触屏控制(controllerManager);
  const audioSystem = new 城市音频系统({ controllerManager, trafficSystem, highwayTraffic, streetDetails }, {});
  audioSystem.setEnabled(true);
  globalThis.__game = { renderer, scene, camera: cameraSystem.camera, cameraSystem, controllerManager, trafficSystem, highwayTraffic, mapSystem, audioSystem, quality: null };
  const 抢劫交互系统 = new 抢劫交互(controllerManager);
  const 玩法交互系统 = new 玩法交互(controllerManager);
  const 室内系统 = new 室内入口({ 场景: scene, 控制器: controllerManager, 相机: cameraSystem });
  globalThis.__game.worldInteractions = { 抢劫: 抢劫交互系统, 玩法: 玩法交互系统 };
  globalThis.__game.室内 = 室内系统;
  globalThis.__game.街道家具 = 街道家具系统;
  globalThis.__game.街道家具表 = { 人行道: cityGrid.sidewalks, 建筑: allColliders, 街区: 街区表, 道路: 道路表 };
  globalThis.__game.材质守护 = 创建材质守护({ 场景: scene });
  const 诊断 = 诊断开启() ? 创建诊断({ 渲染器: renderer, 取材质守护: () => globalThis.__game?.材质守护 }) : null;
  if (诊断) globalThis.__game.诊断 = 诊断;
  window.addEventListener('pagehide', () => { 抢劫交互系统.销毁(); 玩法交互系统.销毁(); 室内系统.销毁(); 街道家具系统.销毁(); 射击反馈系统.销毁(); 任务演出系统.销毁(); 战斗输入.销毁(); globalThis.__game.材质守护.停止(); }, { once: true });
  globalThis.dispatchEvent(new CustomEvent('leonida:ready'));
  window.addEventListener('pagehide', (event) => { if (!event.persisted) audioSystem.dispose(); });
  markInit('controllers');

  await showLoadingStage(取文本('加载.可见性阴影'), 'culling');
  const cullingRoots = ['ManhattanCityGrid', 'ManhattanCityBlocks', 'ManhattanStreetDetails', 'ManhattanLandmarks', 'Boroughs', 'RoadMarkings']
    .map((name) => scene.getObjectByName(name))
    .filter(Boolean);
  scene.traverse((对象) => {
    if (对象.userData.cullDistance || !对象.isMesh) return;
    if (/^(SurveyedBuildingChunk|RoadMarkingsChunk)/.test(对象.name)) 对象.userData.cullDistance = 分块剔除半径(初始预设.分块剔除半径米, Math.round(初始预设.视距米 * 0.5));
  });
  布置场景剔除(scene, cullingRoots, lightingSystem.sunLight.shadow);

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

  await showLoadingStage(取文本('加载.特效界面'), 'ui');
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
  const RENDER_SCALE = 初始预设.渲染缩放;
  scenePass.setResolutionScale(RENDER_SCALE);

  const scenePassColor = scenePass.getTextureNode('output');
  const scenePassDepth = scenePass.getTextureNode('depth');
  const scenePassNormal = scenePass.getTextureNode('normal');
  const scenePassMetalRough = scenePass.getTextureNode('metalRough');

  const ssrPass = ssr(scenePassColor, scenePassDepth, scenePassNormal, {
    metalnessNode: scenePassMetalRough.r,
    roughnessNode: scenePassMetalRough.g,
    camera: cameraSystem.camera
  });
  ssrPass.resolutionScale = RENDER_SCALE * 初始预设.后处理.反射分辨率;
  ssrPass.blurQuality = 1;
  ssrPass.maxDistance.value = 64;
  ssrPass.thickness.value = 0.85;
  ssrPass.quality.value = 0.6;
  ssrPass.binaryRefine = true;
  ssrPass.intensity.value = 0.85;
  ssrPass.screenEdgeFadeBlack = true;

  const reflectionMask = scenePassMetalRough.r.mul(smoothstep(maxSSRRoughness, 0.55, scenePassMetalRough.g));
  const reflections = ssrPass.mul(reflectionMask);

  const aoPass = ao(scenePassDepth, scenePassNormal, cameraSystem.camera);
  aoPass.resolutionScale = 初始预设.后处理.环境光遮蔽分辨率 * RENDER_SCALE;
  aoPass.radius.value = 2.0;
  let occlusion;
  try {
    occlusion = denoise(aoPass.getTextureNode(), { depth: scenePassDepth, normal: scenePassNormal, camera: cameraSystem.camera });
  } catch {
    occlusion = denoise(aoPass.getTextureNode(), scenePassDepth, scenePassNormal, cameraSystem.camera);
  }
  const sceneColor = fsr1(scenePassColor).getTextureNode();
  const colorGrade = 创建后处理(renderer, sceneColor, reflections, occlusion.r);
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
  const 渲染一帧 = () => {
    const 映射 = renderer.toneMapping;
    const 色域 = renderer.outputColorSpace;
    try {
      renderPipeline.render();
    } finally {
      if (renderer.toneMapping !== 映射) renderer.toneMapping = 映射;
      if (renderer.outputColorSpace !== 色域) renderer.outputColorSpace = 色域;
    }
  };
  const 任务演出系统 = new 任务演出({ 相机系统: cameraSystem, 音频: audioSystem, 后期: colorGrade });
  globalThis.__game.任务演出 = 任务演出系统;
  let activeQuality = { frameInterval: 0 };
  const 应用画质 = (settings) => {
    if (!settings || typeof settings !== 'object') return;
    const 预设 = settings.预设 ?? 取画质预设(settings.档位);
    const 开关 = settings.开关 ?? { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true };
    const 缩放 = 预设.渲染缩放;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 缩放));
    renderer.setSize(window.innerWidth, window.innerHeight);
    const 阴影开 = 开关.阴影 !== false;
    renderer.shadowMap.enabled = 阴影开;
    lightingSystem.sunLight.castShadow = 阴影开;
    lightingSystem.sunLight.shadow.intensity = 阴影开 ? 1 : 0;
    lightingSystem.设置阴影档({ 贴图边长: 预设.阴影贴图边长, 范围米: 预设.阴影范围米 });
    lightingSystem.设置阴影刷新档(预设.阴影刷新间隔);
    lightingSystem.设置雾密度倍率(预设.雾密度倍率);
    设置各向异性上限(Math.min(最大各向异性, 预设.各向异性级别));
    设置程序化贴图边长(预设.程序化贴图边长);
    scenePass.setResolutionScale(缩放);
    ssrPass.enabled = 开关.反射 !== false && 预设.反射;
    ssrPass.resolutionScale = 缩放 * 预设.后处理.反射分辨率;
    aoPass.enabled = 开关.环境光遮蔽 !== false && 预设.后处理.环境光遮蔽;
    aoPass.resolutionScale = 预设.后处理.环境光遮蔽分辨率 * 缩放;
    colorGrade.设置后处理档({
      泛光: 开关.泛光 !== false ? 预设.后处理.泛光强度 : 0,
      颗粒: 预设.后处理.颗粒强度,
      泛光分辨率: 预设.后处理.泛光分辨率
    });
    trafficSystem.setDensity(车辆密度系数(预设), 行人密度系数(预设));
    highwayTraffic.setDensity(车辆密度系数(预设));
    街道家具系统.设置密度(预设.街面实例倍率);
    设置剔除档({ 视距米: 预设.视距米, 投影远平面米: lightingSystem.sunLight.shadow.camera.far, 投影放大系数: 预设.投影放大系数 });
    activeQuality = { frameInterval: 帧率间隔(settings.帧率上限) };
  };
  globalThis.__game.quality = {
    get 帧间隔() { return activeQuality.frameInterval; },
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
    写制服外观(骨架, 编号);
    const 记录 = { 类别: 'ped', 模式: '', 网格: null, 骨架, 序号: 服务器行人.length, x: 0, z: 0, heading: 0, 地面Y: 0 };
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

  function 更新服务器行人(dt) {
    const 群 = 服务器行人群;
    if (!群) return;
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
  const 取自己编号 = () => globalThis.__leonidaWorld?.快照?.self?.id;
  const 在射击靶玩法 = () => globalThis.__leonidaWorld?.快照?.self?.玩法?.类型 === '射击靶';
  const 播放开火 = () => {
    const 实体 = controllerManager.getActiveEntity();
    if (实体?.type !== 'person') return;
    audioSystem.gunshot(实体);
    射击反馈系统.开火(实体);
    controllerManager.播放上半身('fire');
  };
  window.addEventListener('leonida:fire', () => {
    if (在射击靶玩法()) 播放开火();
  });
  const 街面射线 = new THREE.Vector3();
  let 街面击杀上报时刻 = Number.NEGATIVE_INFINITY;
  window.addEventListener('leonida:fire', () => {
    const 相机 = cameraSystem.camera;
    const 方向 = 相机.getWorldDirection(街面射线);
    const 命中 = trafficSystem.街面射击(
      { x: 相机.position.x, y: 相机.position.y, z: 相机.position.z },
      { x: 方向.x, y: 方向.y, z: 方向.z },
      街面命中参数.射程
    );
    if (!命中) return;
    射击反馈系统.落点({ x: 命中.x, y: 命中.y, z: 命中.z }, 命中.类型, 命中.部位);
    if (命中.类型 !== '行人') return;
    const 现在 = performance.now();
    if (现在 - 街面击杀上报时刻 < 街面击杀上报冷却毫秒) return;
    街面击杀上报时刻 = 现在;
    globalThis.__leonidaWorld?.发送?.('traffic:street-kill', { x: Number(命中.x.toFixed(2)), z: Number(命中.z.toFixed(2)) });
  });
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
    controllerManager.播放上半身('fire');
  });
  window.addEventListener('leonida:reload', () => {
    const 实体 = controllerManager.getActiveEntity();
    if (实体?.type !== 'person') return;
    audioSystem.换弹(实体);
    controllerManager.播放上半身('reload');
  });
  window.addEventListener('leonida:action-rejected', (事件) => {
    const 详情 = 事件?.detail;
    if (详情?.action !== 'combat:shoot' || 详情?.原因 !== '弹匣为空') return;
    射击反馈系统.干响(controllerManager.getActiveEntity());
  });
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
    else if (类型 === 'combat:shot') {
      const 详情 = 事件.detail;
      if (详情?.actorId === 取自己编号() && 详情?.payload?.weaponId && 详情.payload.weaponId !== 'fists') 播放开火();
    }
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
  window.addEventListener('leonida:camera-set', (e) => selectCamera(String(e.detail || 'chase'), true));
  window.addEventListener('leonida:time-set', (e) => selectTime(String(e.detail || 'golden')));
  window.addEventListener('leonida:sound-set', (e) => {
    try { localStorage.setItem('leonida.sound', e.detail !== false ? '1' : '0'); } catch {   }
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
        audioSystem.setEnabled(!audioSystem.enabled);
        try { localStorage.setItem('leonida.sound', audioSystem.enabled ? '1' : '0'); } catch {   }
        break;
      case '喇叭':
        if (!mapSystem.isFullMapOpen) audioSystem.honk(controllerManager.getActiveEntity());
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

  const COMPILE_POOL = 16;
  const nextTask = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((resolve) => setTimeout(resolve, 0)));
  async function precompileShaders() {
    await showLoadingStage(取文本('加载.反射辉光'), 'postFX');
    scene.visible = false;
    渲染一帧();
    scene.visible = true;
    markInit('postFX');

    const culled = [];
    const jobs = [];
    const jobByMaterial = new Map();
    const pipelines = new Set();
    scene.traverseVisible((o) => {
      if (o.frustumCulled) {
        culled.push(o);
        o.frustumCulled = false;
      }
      if (!o.isMesh && !o.isLine && !o.isPoints && !o.isSprite) return;
      if (o.userData.shadowProxy) return;
      const pipeline = o.userData.sharesPipelineWith || o;
      if (pipelines.has(pipeline)) return;
      pipelines.add(pipeline);
      if (o.isInstancedMesh || Array.isArray(o.material)) {
        jobs.push([o]);
        return;
      }
      let job = jobByMaterial.get(o.material);
      if (!job) {
        job = [];
        jobByMaterial.set(o.material, job);
        jobs.push(job);
      }
      job.push(o);
    });

    await showLoadingStage(取文本('加载.着色器').replace('{已完成}', '0').replace('{总批数}', String(jobs.length)), 'compile', false);
    renderer.setRenderTarget(scenePass.renderTarget);
    renderer.setMRT(sceneMRT);
    const compile = async (object) => {
      await nextTask();
      try {
        await renderer.compileAsync(object, cameraSystem.camera, scene);
      } catch (e) {
        console.warn('[compile]', e); 
      }
    };
    let next = 0;
    let done = 0;
    const worker = async () => {
      while (next < jobs.length) {
        const job = jobs[next++];
        for (const object of job) await compile(object);
        done++;
        if (loadingStatus) loadingStatus.textContent = 取文本('加载.着色器').replace('{已完成}', String(done)).replace('{总批数}', String(jobs.length));
        setStageProgress(done / jobs.length);
      }
    };
    await Promise.all(Array.from({ length: COMPILE_POOL }, worker));
    renderer.setMRT(null);
    renderer.setRenderTarget(null);
    for (const o of culled) o.frustumCulled = true;
  }

  await precompileShaders();
  markInit('compile');
  await showLoadingStage(取文本('加载.首帧阴影'), 'warmup');

  let lastTime = performance.now();
  let elapsed = 0;
  let fpsTimer = 0;
  let lastRenderedAt = -Infinity;
  let warmedUp = false; 

  renderer.setAnimationLoop((now) => {
    const frameInterval = Number(globalThis.__game?.quality?.帧间隔) || 0;
    if (frameInterval > 0 && now - lastRenderedAt + 0.5 < frameInterval) return;
    lastRenderedAt = now;
    const rawDt = (now - lastTime) * 0.001;
    lastTime = now;
    诊断?.记录帧(rawDt * 1000);
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    elapsed += dt;

    gamepadControls.update(dt);
    战斗输入.每帧(now);
    controllerManager.update(dt, elapsed, cameraSystem.initialized ? cameraSystem.currentPos : null);
    controllerManager.poseCharacters(dt, cameraSystem.initialized ? cameraSystem.currentPos : null);
    安全调用('室内系统', () => 室内系统.每帧(dt));
    街道家具系统.每帧(dt, cameraSystem.currentPos, lightingSystem.activePresetId === 'midnight' || lightingSystem.activePresetId === 'twilight');
    audioSystem.设置室内(室内系统.在室内());
    射击反馈系统.每帧(dt);
    任务演出系统.每帧(dt);
    检测篮球场();
    水下生态.更新(dt, cameraSystem.camera);
    globalThis.__leonidaRemotePlayers?.更新(globalThis.__leonidaLatestPlayers || [], globalThis.__leonidaSelfId || '', cameraSystem.camera, dt);
    安全调用('相机系统', () => cameraSystem.update(dt, elapsed));
    派发每帧(dt, elapsed);
    streetDetails.signalClock.value = elapsed;
    trafficSystem.update(
      dt,
      elapsed,
      cameraSystem.currentPos,
      controllerManager.getActiveEntity(),
      controllerManager.activeMode,
      cameraSystem.camera
    );
    highwayTraffic.update(dt, cameraSystem.camera, controllerManager.getActiveEntity(), controllerManager.activeMode);
    if (boroughs.update) boroughs.update(elapsed); 
    cityBlocks.update(cameraSystem.currentPos.x, cameraSystem.currentPos.z);
    if (cityBlocks.updateLights) cityBlocks.updateLights(cameraSystem.camera);
    if (streetDetails.update) streetDetails.update(cameraSystem.camera);
    lightingSystem.update(cameraSystem.currentPos);
    colorGrade.update();
    mapSystem.update();
    const 天气 = lightingSystem.activePresetId === 'twilight' ? 0.75 : lightingSystem.activePresetId === 'midday' ? 0.15 : 0.35;
    const 海岸 = 取岛屿边界纵坐标(controllerManager.getActiveEntity().position.z);
    const 临海 = Math.min(Math.abs(controllerManager.getActiveEntity().position.x - 海岸.westX), Math.abs(controllerManager.getActiveEntity().position.x - 海岸.eastX)) < 120 ? 1 : 0;
    audioSystem.设置时段(lightingSystem.activePresetId);
    audioSystem.update(dt, elapsed, cameraSystem.camera, lightingSystem.activePresetId === 'midnight', { weather: 天气, coastal: 临海 });
    if (warmedUp) 更新场景剔除(cameraSystem.camera.position); 
    for (const root of dynamicRoots) root.updateMatrixWorld();

    if (!warmedUp) {
      const culled = [];
      const pipelines = new Set();
      scene.traverseVisible((o) => {
        const pipeline = o.userData.sharesPipelineWith || o;
        if (pipelines.has(pipeline)) return;
        pipelines.add(pipeline);
        if (o.frustumCulled) {
          culled.push(o);
          o.frustumCulled = false;
        }
      });
      渲染一帧();
      for (const o of culled) o.frustumCulled = true;
      markInit('warmup');
    }
    诊断?.重置渲染统计();
    渲染一帧();
    诊断?.记录渲染();
    if (!warmedUp) {
      warmedUp = true;
      markInit('firstFrame');
      const device = renderer.backend.device;
      beginLoadingStage(取文本('加载.等待首帧'), 'gpu');
      Promise.resolve(device && device.queue.onSubmittedWorkDone()).catch(() => {}).then(() => {
        markInit('gpu');
        console.log(`[init] ${initTimings.join(', ')}`);
        initTimings = null;
        setLoadingProgress(1);
        if (loadingOverlay) loadingOverlay.classList.add('hidden');
        audioSystem.ready = true;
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
      globalThis.dispatchEvent(new CustomEvent('leonida:location', { detail: { label: locationText, x: where.x, y: where.y, z: where.z, heading: activeEnt.heading } }));
    }
  });
}

let 世界渲染已启动 = false;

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

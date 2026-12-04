import { 取文本 } from '../../locales/index.js';
import * as THREE from 'three/webgpu';
import { 创建材质守护 } from './材质守护.js';
import { pass, mrt, output, normalView, positionView, metalness, roughness, vec2, smoothstep, max } from 'three/tsl';
import { ssr } from 'three/addons/tsl/display/SSRNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { denoise } from 'three/addons/tsl/display/DenoiseNode.js';
import { fsr1 } from 'three/addons/tsl/display/FSR1Node.js';
import { createPostProcessing } from './post-processing.js';
import { ClusteredLighting } from 'three/addons/lighting/ClusteredLighting.js';
import { getLocationLabel, getIslandBoundsAtZ, isTypingInField, ROADS, BLOCKS, NYC_LANDMARKS } from './city-config.js';
import { buildCityGrid } from './city-grid.js';
import { buildBoroughs } from './boroughs.js';
import { buildLandmarks } from './landmarks.js';
import { buildCityBlocks } from './buildings.js';
import { buildStreetDetails } from './street-details.js';
import { createTrafficSystem, createHighwayTraffic } from './traffic.js';
import { buildRoadPaint } from './road-paint.js';
import { ThirdPersonControllerManager } from './controllers.js';
import { TouchControls } from './touch-controls.js';
import { GamepadControls } from './gamepad-controls.js';
import { 创建战斗输入总线, 安装键鼠战斗输入, 开火事件名 } from '../../ui/战斗输入.js';
import * as 意图 from '../../input/意图.js';
import { CameraSystem, CAMERA_PRESETS } from './cameras.js';
import { LightingSystem } from './lighting.js';
import { NYCMapSystem } from './nyc-map.js';
import { 创建水下生态 } from './水下生态.js';
import { setupSceneCulling, updateSceneCulling } from './scene-culling.js';
import { 分块剔除半径 } from '../../../shared/domain/距离剔除.js';
import { CityAudioSystem } from './audio-system.js';
import { cityUniforms, 设置各向异性上限 } from './tsl-materials.js';
import { 获取画质设置 } from '../../ui/画质设置.js';
import { 篮球场地 } from '../../../shared/domain/篮球场地.js';
import { 抢劫交互 } from './抢劫交互.js';
import { 玩法交互 } from './玩法交互.js';
import { 室内入口 } from './室内入口.js';
import { 创建街道家具 } from './街道家具.js';
import { 射击反馈 } from './射击反馈.js';
import { 任务演出 } from './任务演出.js';
import { 射击靶呈现 } from './射击靶呈现.js';
import { 无人机呈现 } from './无人机呈现.js';
import { 派发每帧 } from './帧回调.js';


async function initApp() {
  const container = document.getElementById('canvas-container');
  const loadingOverlay = document.getElementById('loading-overlay');
  const loadingStatus = document.getElementById('loading-status');
  const loadingFill = document.getElementById('loading-progress');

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
  renderer.setPixelRatio(1.0);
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
  设置各向异性上限(renderer.backend?.capabilities?.getMaxAnisotropy?.());

  await showLoadingStage(取文本('加载.天空光照'), 'lighting');
  const scene = new THREE.Scene();
  const lightingSystem = new LightingSystem(scene, renderer);
  markInit('lighting');

  await showLoadingStage(取文本('加载.街道公园'), 'cityGrid');
  const cityGrid = buildCityGrid(scene);
  markInit('cityGrid');
  await showLoadingStage(取文本('加载.桥梁外围'), 'boroughs');
  const boroughs = buildBoroughs(scene, { sidewalks: cityGrid.sidewalks });
  markInit('boroughs');
  await showLoadingStage(取文本('加载.地标'), 'landmarks');
  const { colliders: landmarkColliders } = buildLandmarks(scene);
  markInit('landmarks');
  await showLoadingStage(取文本('加载.建筑立面'), 'blocks');
  const cityBlocks = buildCityBlocks(scene, landmarkColliders);
  markInit('blocks');
  const allColliders = [...landmarkColliders, ...cityBlocks.colliders, ...boroughs.colliders, ...(cityGrid.colliders || [])];

  await showLoadingStage(取文本('加载.街景'), 'streetDetails');
  const streetDetails = buildStreetDetails(scene, allColliders);
  const 街道家具系统 = 创建街道家具({ 场景: scene, 人行道表: cityGrid.sidewalks, 建筑表: allColliders });
  markInit('streetDetails');
  await showLoadingStage(取文本('加载.交通行人'), 'traffic');
  const trafficSystem = createTrafficSystem(scene, cityGrid.sidewalks, [
    ...cityGrid.footprints,
    ...streetDetails.footprints,
    ...allColliders.filter((c) => !c.obb && (c.minY ?? 0) < 3.5)
  ], streetDetails.signalIntersections);
  markInit('traffic');
  const highwayTraffic = createHighwayTraffic(scene, cityGrid.highwayLanes);
  await showLoadingStage(取文本('加载.道路标线'), 'roadPaint');
  buildRoadPaint(scene, trafficSystem.network, cityGrid.roadPaint);
  markInit('roadPaint');

  await showLoadingStage(取文本('加载.玩家控制'), 'controllers');
  const controllerManager = new ThirdPersonControllerManager(scene, allColliders);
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
  const cameraSystem = new CameraSystem(renderer.domElement, controllerManager);
  const touchControls = new TouchControls(controllerManager);
  const audioSystem = new CityAudioSystem({ controllerManager, trafficSystem, highwayTraffic, streetDetails }, {});
  audioSystem.setEnabled(true);
  globalThis.__game = { renderer, scene, camera: cameraSystem.camera, cameraSystem, controllerManager, trafficSystem, highwayTraffic, mapSystem, audioSystem, quality: null };
  const 抢劫交互系统 = new 抢劫交互(controllerManager);
  const 玩法交互系统 = new 玩法交互(controllerManager);
  const 室内系统 = new 室内入口({ 场景: scene, 控制器: controllerManager, 相机: cameraSystem });
  globalThis.__game.worldInteractions = { 抢劫: 抢劫交互系统, 玩法: 玩法交互系统 };
  globalThis.__game.室内 = 室内系统;
  globalThis.__game.街道家具 = 街道家具系统;
  globalThis.__game.街道家具表 = { 人行道: cityGrid.sidewalks, 建筑: allColliders, 街区: BLOCKS, 道路: ROADS };
  globalThis.__game.材质守护 = 创建材质守护({ 场景: scene });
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
    if (/^(SurveyedBuildingChunk|RoadMarkingsChunk)/.test(对象.name)) 对象.userData.cullDistance = 分块剔除半径(1050, 600);
  });
  setupSceneCulling(scene, cullingRoots, lightingSystem.sunLight.shadow);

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
  const scenePass = pass(scene, cameraSystem.camera);
  scenePass.renderTarget.storeMultisampledColorBuffer = true;
  const ssrFade = smoothstep(360.0, 180.0, positionView.z.negate());
  const maxSSRRoughness = 0.75;
  const sceneMRT = mrt({
    output: output,
    normal: normalView,
    metalRough: vec2(max(metalness, smoothstep(maxSSRRoughness, 0.25, roughness).mul(cityUniforms.uRoadWetness).mul(0.7)).mul(ssrFade), roughness)
  });
  sceneMRT.setBlendMode('normal', new THREE.BlendMode(THREE.MaterialBlending));
  sceneMRT.setBlendMode('metalRough', new THREE.BlendMode(THREE.MaterialBlending));
  scenePass.setMRT(sceneMRT);
  const RENDER_SCALE = 1;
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
  ssrPass.resolutionScale = RENDER_SCALE;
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
  aoPass.resolutionScale = 0.5 * RENDER_SCALE; 
  aoPass.radius.value = 2.0;
  let occlusion;
  try {
    occlusion = denoise(aoPass.getTextureNode(), { depth: scenePassDepth, normal: scenePassNormal, camera: cameraSystem.camera });
  } catch {
    occlusion = denoise(aoPass.getTextureNode(), scenePassDepth, scenePassNormal, cameraSystem.camera);
  }
  const sceneColor = fsr1(scenePassColor).getTextureNode();
  const colorGrade = createPostProcessing(renderer, sceneColor, reflections, occlusion.r);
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
  globalThis.__game.quality = {
    get 帧间隔() { return activeQuality.frameInterval; },
    应用设置(settings) {
      if (!settings || typeof settings !== 'object') return;
      const scale = Math.max(0.4, Math.min(1, Number(settings.settings?.renderScale) || 1));
      const shadows = settings.settings?.shadows !== false;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, scale));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.shadowMap.enabled = shadows;
      lightingSystem.sunLight.castShadow = shadows;
      lightingSystem.sunLight.shadow.intensity = shadows ? 1 : 0;
      scenePass.setResolutionScale(scale);
      ssrPass.enabled = settings.settings?.ssr !== false;
      aoPass.enabled = settings.settings?.ao !== false;
      colorGrade.setBloomStrength(Number(settings.settings?.bloom) || 0);
      trafficSystem.setDensity?.(settings.settings?.maxTraffic ?? 28);
      highwayTraffic.setDensity?.(Math.max(2, Math.round((settings.settings?.maxTraffic ?? 28) / 3)));
      const fps = Number(settings.fpsLimit);
      activeQuality = { frameInterval: [30, 60, 90, 120, 144, 165, 240].includes(fps) ? 1000 / fps : 0 };
    }
  };
  window.addEventListener('leonida:quality', event => globalThis.__game.quality.应用设置(event.detail));
  globalThis.__game.quality.应用设置(获取画质设置());

  const elLocation = document.getElementById('hud-location');
  const 取武器 = () => globalThis.__leonidaWorld?.快照?.self?.weapon;
  const 战斗输入 = 创建战斗输入总线({
    派发(事件) {
      if (事件.类型 === '开火') window.dispatchEvent(new CustomEvent(开火事件名(取武器()), { detail: { held: 事件.held } }));
      else if (事件.类型 === '瞄准') window.dispatchEvent(new CustomEvent('leonida:character-action', { detail: 'aim' }));
      else window.dispatchEvent(new Event('leonida:reload'));
    },
    取武器
  });
  安装键鼠战斗输入({ 总线: 战斗输入 });
  globalThis.__game.战斗输入 = 战斗输入;
  const gamepadControls = new GamepadControls(controllerManager, cameraSystem, {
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
  function 同步服务器载具(entities) {
    const 自己载具 = globalThis.__leonidaServerSelfVehicle;
    for (const entity of entities || []) {
      const 模式 = entity.variant === 'boat' ? 'boat' : entity.variant === 'helicopter' || entity.variant === 'plane' ? 'helicopter' : entity.variant === 'bicycle' ? 'cyclist' : 'car';
      if (entity.id === 自己载具) continue;
      let 模型 = 服务器船只.get(entity.id);
      if (!模型) {
        const 模板 = controllerManager.entities[模式]?.mesh;
        if (!模板) continue;
        const 网格 = 模板.clone(true);
        网格.name = `服务器载具:${entity.id}`;
        网格.visible = true;
        scene.add(网格);
        模型 = { 网格, 模式 };
        服务器船只.set(entity.id, 模型);
      }
      模型.网格.position.set(Number(entity.position?.x) || 0, Number(entity.position?.y) || 0, Number(entity.position?.z) || 0);
      模型.网格.rotation.y = Number(entity.heading) || 0;
    }
    for (const [id, boat] of 服务器船只) {
      if (!(entities || []).some(entity => entity.id === id) || id === 自己载具) {
        scene.remove(boat.网格);
        服务器船只.delete(id);
      }
    }
    globalThis.__leonidaServerVehicleCount = 服务器船只.size;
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
    同步服务器载具(event.detail?.entities);
    同步任务实体(event.detail?.missionEntities);
  });
  const 射击反馈系统 = new 射击反馈({
    场景: scene,
    相机系统: cameraSystem,
    控制器: controllerManager,
    音频: audioSystem
  });
  dynamicRoots.push(射击反馈系统.组);
  globalThis.__game.射击反馈 = 射击反馈系统;
  globalThis.__game.相机系统 = cameraSystem;
  window.addEventListener('leonida:fire', () => {
    const 实体 = controllerManager.getActiveEntity();
    if (实体?.type !== 'person') return;
    audioSystem.gunshot(实体);
    射击反馈系统.开火(实体);
    controllerManager.播放上半身('fire');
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
  window.addEventListener('leonida:world-event', (事件) => {
    const 类型 = 事件?.detail?.type;
    if (类型 === 'player:damaged') 射击反馈系统.受击();
    else if (类型 === 'collection:found') audioSystem.拾取();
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
    const n = CAMERA_PRESETS.length;
    const idx = CAMERA_PRESETS.findIndex((p) => p.id === cameraSystem.activePresetId);
    selectCamera(CAMERA_PRESETS[(idx + step + n) % n].id, true);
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

  const roadNames = new Set(ROADS.map((r) => r.name));
  const placeNames = new Set(NYC_LANDMARKS.map((l) => l.name));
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
      name: getLocationLabel(destination.x, destination.z)
    };
    return destination;
  }

  mapSystem = new NYCMapSystem({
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
    if (isTypingInField(e)) return;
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
    const frameInterval = globalThis.__game?.quality?.帧间隔 ?? 0;
    if (now - lastRenderedAt + 0.5 < frameInterval) return;
    lastRenderedAt = now;
    const rawDt = (now - lastTime) * 0.001;
    lastTime = now;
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
    const 海岸 = getIslandBoundsAtZ(controllerManager.getActiveEntity().position.z);
    const 临海 = Math.min(Math.abs(controllerManager.getActiveEntity().position.x - 海岸.westX), Math.abs(controllerManager.getActiveEntity().position.x - 海岸.eastX)) < 120 ? 1 : 0;
    audioSystem.设置时段(lightingSystem.activePresetId);
    audioSystem.update(dt, elapsed, cameraSystem.camera, lightingSystem.activePresetId === 'midnight', { weather: 天气, coastal: 临海 });
    if (warmedUp) updateSceneCulling(cameraSystem.camera.position); 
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
    渲染一帧();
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
      renderLocation(getLocationLabel(where.x, where.z));
      globalThis.dispatchEvent(new CustomEvent('leonida:location', { detail: { label: locationText, x: where.x, y: where.y, z: where.z, heading: activeEnt.heading } }));
    }
  });
}

let 世界渲染已启动 = false;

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

import * as THREE from 'three/webgpu';
import { 潜水按键 } from './按键配置.js';
import { 绑定输入安全清理 } from './输入设置.js';
import {
  ISLAND_BOUNDS,
  CENTRAL_PARK_BOUNDS,
  getIslandBoundsAtZ,
  isTypingInField,
  blockAt,
  streetZ
} from './city-config.js';
import { cityUniforms, createCarPaintMaterial, createContactShadowMaterial } from './tsl-materials.js';
import {
  BODY_SPECS,
  buildCarGeometry,
  buildCarSidePatch,
  buildSteerableWheelGeo,
  carTipZ,
  createCarWheelMaterial,
  createLoftedCarMaterial
} from './cars.js';
import {
  buildHelicopterBodyGeometry,
  buildHelicopterMainRotorGeometry,
  buildHelicopterTailRotorGeometry,
  createLoftedHelicopterMaterial
} from './helicopter.js';
import { PersonCrowd, PersonRig } from './pedestrians.js';
import { HEADLIGHTS, createVehicleHeadlight, placeVehicleHeadlight, headlightBeamScale } from './vehicle-lights.js';
import { bryantParkLawn } from './landmarks.js';
import { polygonContact } from './building-collision.js';
import { 读取人物资源, 准备人物模型 } from './character-assets.js';
import { 拆分片段表, 分层播放器 } from './动作分层.js';
import { 角度差, 转身滞后, 坡地倾角, 落地冲击强度, 缓冲衰减, 落地缓冲下降 } from '../../../shared/domain/动画分层.js';
import { 取动画步长 } from './程序化动作.js';
import { 追加程序化动作 } from './程序化动作.js';
import { 读取车辆模型 } from './vehicle-assets.js';
import { 当前动作播放, 清洗动作 } from '../../../shared/domain/角色动作.js';
import { 载具冲击速度 } from './vehicle-physics.js';


const SPAWN_Z = streetZ(37);
const groundCollider = { type: 'ground' };

const CAR_DRIVE = {
  speed: 36, reverseSpeed: 10.5, acceleration: 4.5,
  powerSpeed: 14.5, 
  rolling: 0.18, drag: 0.0012, coast: 0.6, brake: 9,
  wheelbase: 2.76, grip: 9.5, cornering: 10.5 
};
const BICYCLE_DRIVE = {
  speed: 19, reverseSpeed: 4.5, acceleration: 6.5,
  powerSpeed: 10.5, 
  rolling: 0.1, drag: 0.004, coast: 0.45, brake: 10.5
};

function driveSpeed(speed, throttle, dt, drive) {
  if (speed * throttle < 0 && Math.abs(speed) < 0.05) speed = 0;
  const braking = speed * throttle < 0;
  const magnitude = Math.abs(speed);
  const deceleration = drive.rolling + (!throttle ? drive.coast : braking ? Math.abs(throttle) * drive.brake : 0);
  const coasting = Math.max(0, magnitude - deceleration * dt) / (1 + drive.drag * magnitude * dt);
  if (!throttle || braking) return Math.sign(speed) * coasting;

  const limit = throttle < 0 ? drive.reverseSpeed : drive.speed;
  let acceleration = drive.acceleration;
  if (drive.powerSpeed) acceleration *= drive.powerSpeed / Math.max(drive.powerSpeed, magnitude);
  return Math.sign(throttle) * Math.min(Math.max(limit, coasting), coasting + Math.abs(throttle) * acceleration * dt);
}

const personGround = (controllers, x, z) => controllers.getGroundHeight(x, z, 'person');

const 台地过渡带米 = 3.0;

function 台地高度(x, z, 矩形, 顶高, 带 = 台地过渡带米) {
  if (!矩形) return null;
  const 内距 = Math.min(x - 矩形.minX, 矩形.maxX - x, z - 矩形.minZ, 矩形.maxZ - z);
  if (内距 <= -带) return null;
  const 比 = Math.max(0, Math.min(1, (内距 + 带) / (带 * 2)));
  return 顶高 * 比 * 比 * (3 - 2 * 比);
}

function collisionBody(mode, radius, heading, margin = 0) {
  const car = mode === 'car';
  const sin = Math.sin(heading), cos = Math.cos(heading);
  const hx = 0.86 + margin, hz = 2.18 + margin;
  return {
    car, sin, cos, hx, hz, radius: radius + margin,
    extX: car ? Math.abs(cos) * hx + Math.abs(sin) * hz : radius + margin,
    extZ: car ? Math.abs(sin) * hx + Math.abs(cos) * hz : radius + margin,
    bottom: mode === 'helicopter' ? -0.25 : 0,
    top: mode === 'helicopter' ? 3.2 : car ? 1.8 : 1.9
  };
}

function buildingContact(c, x, y, z, body, contact) {
  if (y + body.bottom >= c.maxY || y + body.top <= (c.minY ?? 0)) return false;
  if (x + body.extX <= c.minX || x - body.extX >= c.maxX || z + body.extZ <= c.minZ || z - body.extZ >= c.maxZ) return false;
  if (c.polygon) return polygonContact(c.polygon, x, z, body, contact);
  const o = c.obb;
  const cs = o ? o.cs : 1, sn = o ? o.sn : 0;
  const hx = o ? o.hx : (c.maxX - c.minX) * 0.5;
  const hz = o ? o.hz : (c.maxZ - c.minZ) * 0.5;
  const dx = x - (o ? o.cx : (c.minX + c.maxX) * 0.5);
  const dz = z - (o ? o.cz : (c.minZ + c.maxZ) * 0.5);
  const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
  let nx = 0, nz = 0, depth = Infinity;
  if (body.car) {
    const ls = body.sin * cs - body.cos * sn, lc = body.sin * sn + body.cos * cs;
    for (let axis = 0; axis < 4; axis++) {
      const ax = axis === 0 ? 1 : axis === 1 ? 0 : axis === 2 ? lc : ls;
      const az = axis === 0 ? 0 : axis === 1 ? 1 : axis === 2 ? -ls : lc;
      const distance = lx * ax + lz * az;
      const overlap = hx * Math.abs(ax) + hz * Math.abs(az)
        + body.hx * Math.abs(ax * lc - az * ls) + body.hz * Math.abs(ax * ls + az * lc) - Math.abs(distance);
      if (overlap <= 0) return false;
      if (overlap < depth) {
        depth = overlap;
        const sign = distance <= 0 ? -1 : 1;
        nx = ax * sign; nz = az * sign;
      }
    }
  } else {
    const qx = lx - Math.max(-hx, Math.min(hx, lx));
    const qz = lz - Math.max(-hz, Math.min(hz, lz));
    const distance = Math.hypot(qx, qz);
    if (distance >= body.radius) return false;
    if (distance > 0) {
      nx = qx / distance; nz = qz / distance;
      depth = body.radius - distance;
    } else if (hx - Math.abs(lx) <= hz - Math.abs(lz)) {
      nx = lx <= 0 ? -1 : 1;
      depth = hx - Math.abs(lx) + body.radius;
    } else {
      nz = lz <= 0 ? -1 : 1;
      depth = hz - Math.abs(lz) + body.radius;
    }
  }
  if (contact) {
    contact.nx = nx * cs + nz * sn;
    contact.nz = -nx * sn + nz * cs;
    contact.depth = depth;
  }
  return true;
}

function createTaxiDoorDecalTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffbe14';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#111317';
  ctx.beginPath();
  ctx.arc(58, 64, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffbe14';
  ctx.font = '900 32px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('T', 58, 66);
  ctx.fillStyle = '#111317';
  ctx.textAlign = 'left';
  ctx.font = '900 26px Inter, Arial, sans-serif';
  ctx.fillText('VICE CITY TAXI', 112, 42);
  ctx.font = '700 15px JetBrains Mono, monospace';
  ctx.fillText('7Y48 · MEDALLION', 112, 68);
  ctx.font = '600 13px Inter, Arial, sans-serif';
  ctx.fillText('$3.00 INITIAL FARE', 112, 90);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

function createNYLicensePlateTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffb81c';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#0d2244';
  ctx.fillRect(6, 6, 244, 24);
  ctx.fillStyle = '#ffb81c';
  ctx.font = '800 15px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LEONIDA', 128, 23);
  ctx.fillStyle = '#0d2244';
  ctx.font = '900 48px JetBrains Mono, monospace';
  ctx.fillText('7Y48', 128, 82); 
  ctx.font = '700 13px Inter, Arial, sans-serif';
  ctx.fillText('VCC TAXI', 128, 114);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

class ThirdPersonControllerManager {
  constructor(scene, colliders = []) {
    this.scene = scene;
    this.colliders = colliders;
    this.室内碰撞 = null;
    this._colliderCells = null; 
    this.activeMode = 'person'; 

    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      up: false,
      down: false,
      diveUp: false,
      diveDown: false,
      sprint: false
    };

    this.entities = {
      person: this.createPersonEntity(),
      car: this.createCarEntity(),
      cyclist: this.createCyclistEntity(),
      helicopter: this.createHelicopterEntity(),
      boat: this.createBoatEntity()
    };

    Object.values(this.entities).forEach((ent) => {
      if (ent.mesh) {
        ent.mesh.traverse((child) => {
          if (
            child.isMesh &&
            !child.material?.isMeshBasicNodeMaterial &&
            child.material?.type !== 'MeshBasicNodeMaterial' &&
            !child.material?.transparent
          ) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
      }
    });

    this.bindKeyboard();
  }

  setCollisionListener(listener) {
    this._collisionListener = typeof listener === 'function' ? listener : null;
    this._collisionEvent ??= { a: null, b: null, kind: '', x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, speed: 0 };
  }

  reportCollision(a, b, kind, x, y, z, nx, ny, nz, speed) {
    if (!this._collisionListener || speed <= 0.5) return;
    const event = this._collisionEvent;
    event.a = a; event.b = b; event.kind = kind;
    event.x = x; event.y = y; event.z = z;
    event.nx = nx; event.ny = ny; event.nz = nz; event.speed = speed;
    this._collisionListener(event);
  }

  bindKeyboard() {
    const bindings = {
      forward: ['KeyW', 'ArrowUp'],
      backward: ['KeyS', 'ArrowDown'],
      left: ['KeyA', 'ArrowLeft'],
      right: ['KeyD', 'ArrowRight'],
      up: ['Space', 'KeyE'],
      down: ['KeyQ', 'KeyC'],
      diveUp: [潜水按键.上浮],
      diveDown: [潜水按键.下潜],
      sprint: ['ShiftLeft', 'ShiftRight']
    };
    const actionsByCode = new Map(Object.entries(bindings).flatMap(([action, codes]) => codes.map((code) => [code, action])));
    this._pressedCodes = new Set();
    this._keyboardKeys = {};
    this._touchKeys = {};
    this._gamepadKeys = {};

    const onKey = (e, isDown) => {
      const action = actionsByCode.get(e.code);
      if (!action || (isDown && isTypingInField(e))) return;
      if (document.body.dataset.basketball === 'on' && (e.code === 'Space' || e.code === 'KeyE')) return;
      if (isDown) this._pressedCodes.add(e.code);
      else this._pressedCodes.delete(e.code);
      this._keyboardKeys[action] = bindings[action].some((code) => this._pressedCodes.has(code));
      this._blendInput(action);
    };

    window.addEventListener('keydown', (e) => onKey(e, true));
    window.addEventListener('keyup', (e) => onKey(e, false));
    绑定输入安全清理(() => this.resetInput());
  }

  _blendInput(action) {
    const keyboard = this._keyboardKeys[action] || false;
    const touch = this._touchKeys[action] || false;
    const gamepad = this._gamepadKeys[action] || false;
    const strength = Math.max(keyboard, touch, gamepad);
    this.keys[action] = keyboard === true || touch === true || gamepad === true ? true : strength || false;
  }

  _setAnalogInput(source, action, value) {
    if (!Object.hasOwn(this.keys, action)) return;
    const strength = Number(value);
    source[action] = typeof value === 'boolean' ? value : Number.isFinite(strength) ? Math.max(0, Math.min(1, strength)) : 0;
    this._blendInput(action);
  }

  setTouchInput(action, value) {
    this._setAnalogInput(this._touchKeys, action, value);
  }

  setGamepadInput(action, value) {
    this._setAnalogInput(this._gamepadKeys, action, value);
  }

  clearTouchInput() {
    this._touchKeys = {};
    for (const action of Object.keys(this.keys)) this._blendInput(action);
  }

  clearGamepadInput() {
    this._gamepadKeys = {};
    for (const action of Object.keys(this.keys)) this._blendInput(action);
  }

  resetInput() {
    this._pressedCodes.clear();
    this._keyboardKeys = {};
    this._touchKeys = {};
    this._gamepadKeys = {};
    for (const action of Object.keys(this.keys)) this.keys[action] = false;
  }

  设置室内碰撞(参数) {
    this.室内碰撞 = 参数 && typeof 参数.限制 === 'function' && Number.isFinite(参数.地面Y) ? 参数 : null;
  }

  清除室内碰撞() {
    this.室内碰撞 = null;
  }

  setMode(mode) {
    if (!this.entities[mode]) return;
    this.activeMode = mode;
    const active = this.entities[mode];
    if (active.mesh) active.mesh.visible = true;
    if (active.helmet) active.helmet.visible = true;
    if (mode === 'person') active._charHidden = false;
    else if (mode === 'cyclist') {
      active._riderHidden = false;
      active._posedX = NaN;
    }
    const car = this.entities.car;
    if (car) car.mesh.visible = mode === 'car';
    const cyclist = this.entities.cyclist;
    if (cyclist) cyclist.mesh.visible = mode === 'cyclist';
    const helicopter = this.entities.helicopter;
    if (helicopter) helicopter.mesh.visible = mode === 'helicopter';
    const boat = this.entities.boat;
    if (boat) boat.mesh.visible = mode === 'boat' || mode === 'person' && !!this.serverVehicleId;
    const person = this.entities.person;
    if (person) {
      person.mesh.visible = mode === 'person';
      for (const mesh of person.crowd.meshes) mesh.visible = mode === 'person' && !person.真实人物;
      if (person.真实人物) person.真实人物.容器.visible = mode === 'person';
    }
    if (car?.carState) car.carState.value.x = car.carState.value.w = 0;
  }

 设置服务器载具(vehicleId, seat = 'driver', mode = 'car') {
    const allowed = seat === 'driver' && this.entities[mode] ? mode : 'person';
    const ent = this.entities[allowed];
    if (!ent) return;
    if (this.activeMode !== allowed) this.resetInput();
    const 模式改变 = this.activeMode !== allowed || this.serverVehicleId !== (vehicleId || null);
    this.activeMode = allowed;
    this.serverVehicleId = vehicleId || null;
    this.serverSeat = seat;
    this.serverSwimming = false;
    if (!模式改变) return;
    if (allowed === 'person') {
      ent._charHidden = false;
      if (ent.真实人物) ent.真实人物.容器.visible = true;
    }
    this.setMode(allowed);
  }

  设置服务器游泳(游泳) {
    if (this.serverSwimming === 游泳) return;
    this.serverSwimming = 游泳;
    if (游泳) {
      this.serverVehicleId = null;
      this.activeMode = 'person';
      this.setMode('person');
      this.entities.person.position.y = -1.2;
    }
  }

  设置服务器跳伞(跳伞) {
    if (this.serverParachuting === 跳伞) return;
    this.serverParachuting = 跳伞;
    if (!跳伞) return;
    this.serverVehicleId = null;
    this.activeMode = 'person';
    this.setMode('person');
    this.entities.person.position.y = Math.max(0, this.entities.person.position.y);
  }

  设置服务器潜水(潜水) {
    if (this.serverDiving === 潜水) return;
    this.serverDiving = 潜水;
    if (!潜水) return;
    this.serverVehicleId = null;
    this.serverParachuting = false;
    this.serverSwimming = false;
    this.activeMode = 'person';
    this.setMode('person');
    this.entities.person.position.y = Math.min(this.entities.person.position.y, -4.8);
  }

  同步服务器高度(y) {
    if (!Number.isFinite(y)) return;
    const ent = this.getActiveEntity();
    if (!ent) return;
    ent.position.y = y;
    if (ent.mesh) ent.mesh.position.y = y;
  }

  同步服务器位置(position, heading = 0) {
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) return;
    const ent = this.getActiveEntity();
    if (!ent) return;
    const 朝向 = Number.isFinite(heading) ? heading : ent.heading;
    if (this.serverVehicleId) {
      ent.position.x = Number(position.x);
      ent.position.z = Number(position.z);
      const 服务器高度 = Number(position.y);
      ent.position.y = this.activeMode === 'helicopter' || this.activeMode === 'boat' || this.activeMode === 'person'
        ? (Number.isFinite(服务器高度) ? 服务器高度 : ent.position.y)
        : this.getGroundHeight(ent.position.x, ent.position.z, this.activeMode);
      ent.heading = 朝向;
      if (ent.mesh) {
        ent.mesh.position.copy(ent.position);
        ent.mesh.rotation.y = 朝向;
      }
      return;
    }
    const horizontal = Math.hypot(ent.position.x - position.x, ent.position.z - position.z);
    if (horizontal < 1.2) return;
    ent.position.x = Number(position.x);
    ent.position.z = Number(position.z);
    const 服务器高度 = Number(position.y);
    if (Number.isFinite(服务器高度)) ent.position.y = 服务器高度;
    ent.heading = 朝向;
    if (ent.mesh) {
      ent.mesh.position.copy(ent.position);
      ent.mesh.rotation.y = 朝向;
    }
  }

  getActiveEntity() {
    return this.entities[this.activeMode];
  }

  teleportActiveTo(x, z, heading = Math.PI, savedAltitude = null) {
    const ent = this.getActiveEntity();
    this.resetInput();
    if (!Number.isFinite(heading)) heading = ent.heading;
    const heli = this.activeMode === 'helicopter';
    const altitude = heli ? Math.max(0.25, Math.min(380, savedAltitude ?? Math.max(92, ent.position.y))) : 0;
    const destination = this.findTeleportPosition(x, z, heading, altitude);
    if (destination) {
      ent.position.x = destination.x;
      ent.position.z = destination.z;
      ent.heading = heading;
      ent.position.y = heli ? altitude : this.getGroundHeight(destination.x, destination.z, this.activeMode);
    }
    ent.speed = 0;
    if (this.activeMode === 'person') {
      ent.verticalVel = 0;
      ent.jumping = false;
      ent.jumpPrep = 0;
      ent.prevX = ent.position.x;
      ent.prevZ = ent.position.z;
      if (ent.shadow) {
        ent.shadow.position.y = 0.02;
        ent.shadow.scale.set(1, 1, 1);
      }
      ent._charHidden = false;
      if (ent.mesh) ent.mesh.visible = true;
      ent.rig.reset(ent.position.x, ent.position.z, ent.heading, personGround, this);
      ent.crowd.begin();
      ent.crowd.add(ent.rig, 0);
      ent.crowd.end();
    } else if (this.activeMode === 'car') {
      ent.prevX = ent.position.x;
      ent.prevZ = ent.position.z;
      ent.vx = ent.vz = ent.angularVel = ent.steerAngle = 0;
      ent.pitchVel = ent.rollVel = ent.heaveY = ent.heaveVel = 0;
      ent.chassisPivot.rotation.x = ent.chassisPivot.rotation.z = 0;
      ent.chassisPivot.position.y = 0;
      ent.lastCollisionSpark = null;
      for (const wheel of ent.wheels) if (wheel.isFront) wheel.steerPivot.rotation.y = 0;
      if (ent.carState) ent.carState.value.x = ent.carState.value.w = 0;
    } else if (this.activeMode === 'cyclist') {
      ent.leanAngle = ent.leanPivot.rotation.z = 0;
      ent._brakeHold = 0;
      ent._riderHidden = false;
      ent._posedX = NaN;
      if (ent.helmet) ent.helmet.visible = true;
    } else if (heli) {
      ent.verticalSpeed = ent.pitchAngle = ent.rollAngle = 0;
      ent.tiltPivot.rotation.x = ent.tiltPivot.rotation.z = 0;
      ent.tiltPivot.position.y = 0;
    }
    ent.mesh.position.copy(ent.position);
    ent.mesh.rotation.y = ent.heading;
    return { x: ent.position.x, z: ent.position.z };
  }

  findTeleportPosition(x, z, heading, altitude) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    if (this.室内碰撞) return this.室内碰撞.限制(x, z, 0.48);
    const heli = this.activeMode === 'helicopter';
    const radius = heli ? 4.5 : this.activeMode === 'person' ? 0.48 : 0.65;
    const sinH = Math.sin(heading), cosH = Math.cos(heading);
    const shape = collisionBody(this.activeMode, radius, heading, 0.1);
    const reach = Math.max(shape.extX, shape.extZ);
    const margin = heli ? 6000 : 0;
    const entity = this.getActiveEntity();
    const body = { person: [0.48, 1.9], car: [2.4, 1.9], cyclist: [1.0, 1.9], helicopter: [6.2, 3.2], boat: [1.3, 1.6] };
    const others = Object.values(this.entities).filter(e => e !== entity && body[e.type]).map(e => ({
      x: e.position.x, z: e.position.z, radius: body[e.type][0],
      bottom: e.position.y - (e.type === 'helicopter' ? 0.7 : 0), top: e.position.y + body[e.type][1]
    }));
    const cameraBack = Math.cos(0.09) * entity.chaseDistance;
    const cameraUp = entity.chaseHeight + Math.sin(0.09) * entity.chaseDistance * 0.85;
    const clampPoint = (px, pz) => {
      pz = Math.max(ISLAND_BOUNDS.minZ + (heli ? -6000 : 30), Math.min(ISLAND_BOUNDS.maxZ + margin, pz));
      px = Math.max(ISLAND_BOUNDS.minX - margin, Math.min(ISLAND_BOUNDS.maxX + margin, px));
      if (!heli && getIslandBoundsAtZ) {
        const shore = getIslandBoundsAtZ(pz);
        const west = shore.westX + 8, east = shore.eastX - 8;
        if (west > east) return null;
        px = Math.max(west, Math.min(east, px));
      }
      return { x: px, z: pz };
    };
    const clear = (p) => {
      if (!p) return false;
      const baseY = heli ? altitude : this.getGroundHeight(p.x, p.z, this.activeMode);
      const viewTop = baseY + Math.max(body[entity.type][1], cameraUp);
      for (const other of others) {
        if (other.bottom > viewTop + 0.3 || other.top < baseY - (heli ? 0.7 : 0) - 0.3) continue;
        const dx = other.x - p.x, dz = other.z - p.z;
        const back = Math.max(0, Math.min(cameraBack, -dx * sinH - dz * cosH));
        if (Math.hypot(dx + sinH * back, dz + cosH * back) < other.radius + Math.max(body[entity.type][0], 0.5) + 0.1) return false;
      }
      for (const c of this.nearColliders(p.x, p.z, reach)) {
        if (buildingContact(c, p.x, baseY, p.z, shape)) return false;
      }
      return true;
    };
    const origin = clampPoint(x, z);
    if (clear(origin)) return origin;
    const cx = origin ? origin.x : Math.max(ISLAND_BOUNDS.minX, Math.min(ISLAND_BOUNDS.maxX, x));
    const cz = origin ? origin.z : Math.max(ISLAND_BOUNDS.minZ + 30, Math.min(ISLAND_BOUNDS.maxZ, z));
    for (let distance = 4; distance <= 256; distance += 4) {
      for (let i = 0; i < 32; i++) {
        const angle = i * Math.PI / 16;
        const p = clampPoint(cx + Math.cos(angle) * distance, cz + Math.sin(angle) * distance);
        if (clear(p)) return p;
      }
    }
    return null;
  }

  createPersonEntity() {
    const root = new THREE.Group();
    root.name = 'PlayerPerson';
    const crowd = new PersonCrowd(1, { farDistance: Infinity });
    crowd.meshes.forEach((m) => this.scene.add(m));
    const rig = new PersonRig({ seed: 4.2, scale: 1.0, girth: 1.02, hair: 0.18, armSwing: 1.0 });
    const 人物容器 = new THREE.Group();
    人物容器.name = '本地真实人物';
    人物容器.visible = false;
    root.add(人物容器);
    const 人物类型 = localStorage.getItem('leonida.character') === 'jason' ? 'jason' : 'lucia';
    const shadowGeo = new THREE.PlaneGeometry(0.95, 0.95);
    shadowGeo.rotateX(-Math.PI * 0.5);
    const pedShadow = new THREE.Mesh(shadowGeo, createContactShadowMaterial());
    pedShadow.position.y = 0.02;
    pedShadow.renderOrder = 998;
    root.add(pedShadow);
    this.scene.add(root);
    const 实体 = {
      type: 'person',
      label: 'Pedestrian',
      mesh: root,
      shadow: pedShadow,
      crowd,
      rig,
      真实人物: null,
      人物就绪: null,
      position: new THREE.Vector3(-11.6, ISLAND_BOUNDS.sidewalkHeight, SPAWN_Z + 12),
      prevX: -11.6,
      prevZ: SPAWN_Z + 12,
      heading: 0,
      speed: 0,
      verticalVel: 0,
      jumping: false,
      jumpPrep: 0,
      cameraTargetOffset: new THREE.Vector3(0, 1.55, 0),
      chaseDistance: 4.3,
      chaseHeight: 1.95
    };
    实体.人物就绪 = 读取人物资源(人物类型).then(({ gltf }) => {
      const 模型 = 准备人物模型(gltf.scene);
      人物容器.add(模型);
      const mixer = new THREE.AnimationMixer(模型);
      const 动作表 = new Map();
      for (const clip of gltf.animations) 动作表.set(clip.name.toLowerCase(), mixer.clipAction(clip));
      追加程序化动作(动作表, 模型, 片段 => mixer.clipAction(片段));
       const 原始片段 = new Map();
      for (const [名, 动作] of 动作表) 原始片段.set(名, 动作.getClip());
      const 分层片段 = 拆分片段表(原始片段);
      const 分层 = new 分层播放器(new THREE.AnimationMixer(模型), 分层片段.上半身, 分层片段.下半身);
       const 状态 = { 容器: 人物容器, mixer, 动作表, 当前: '', 分层, 手臂: 模型.getObjectByName('UpperArm_R'), 前臂: 模型.getObjectByName('LowerArm_R'), 挥手截止: 0 };
       状态.播放 = (名称) => 分层.播放(当前动作播放(清洗动作(名称)));
      实体.真实人物 = 状态;
      人物容器.visible = this.activeMode === 'person';
      for (const mesh of crowd.meshes) mesh.visible = false;
      状态.播放('idle');
      状态.贴图数 = 0;
      状态.网格数 = 0;
      模型.traverse(节点 => {
        if (!节点.isMesh) return;
        状态.网格数++;
        const 材质列表 = Array.isArray(节点.material) ? 节点.material : [节点.material];
        for (const 材质 of 材质列表) {
          if (!材质) continue;
          if (材质.map) 状态.贴图数++;
          if (!材质.metalnessMap) 材质.metalness = 0;
        }
      });
      if (!状态.贴图数) console.warn('[人物] 主角模型没有贴图', 状态.网格数);
      globalThis.dispatchEvent(new CustomEvent('leonida:local-character-ready', { detail: { character: 人物类型 } }));
      return 状态;
    }).catch(error => {
      for (const mesh of crowd.meshes) mesh.visible = false;
      人物容器.visible = false;
      console.error('[人物] 主角资源不可用', error);
      throw error;
    });
    return 实体;
  }

  createCarEntity() {
    const root = new THREE.Group();
    root.name = 'PlayerTaxiCar';

    const chassisPivot = new THREE.Group();
    root.add(chassisPivot);

    const spec = BODY_SPECS.taxi;
    const taxiLoftMat = createLoftedCarMaterial(spec, 0xffbe14);

    const carBodyGeo = buildCarGeometry(spec, false);
    const carBodyMesh = new THREE.Mesh(carBodyGeo, taxiLoftMat);
    carBodyMesh.castShadow = true;
    carBodyMesh.receiveShadow = true;
    chassisPivot.add(carBodyMesh);

    const doorDecalTex = createTaxiDoorDecalTexture();
    const doorDecalMat = new THREE.MeshStandardNodeMaterial({
      map: doorDecalTex,
      roughness: 0.24,
      metalness: 0.34,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const doorMid = (spec.doors[0] + spec.doors[1]) / 2;
    for (const side of [-1, 1]) {
      const decal = new THREE.Mesh(buildCarSidePatch(spec, side, doorMid - 0.36, doorMid + 0.36, 0.53, 0.81, 0.003), doorDecalMat);
      chassisPivot.add(decal);
    }

    const nyPlateTex = createNYLicensePlateTexture();
    const nyPlateMat = new THREE.MeshStandardNodeMaterial({ map: nyPlateTex, roughness: 0.28 });
    for (const front of [true, false]) {
      const y = spec.plates[front ? 0 : 1];
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.008), nyPlateMat);
      plate.position.set(0, y, carTipZ(spec, y, front) + (front ? 0.003 : -0.003));
      plate.rotation.x = Math.atan((carTipZ(spec, y + 0.07, front) - carTipZ(spec, y - 0.07, front)) / 0.14);
      chassisPivot.add(plate);
    }

    const carState = taxiLoftMat.userData.carState;

    const leftWheelGeo = buildSteerableWheelGeo(spec, -1);
    const rightWheelGeo = buildSteerableWheelGeo(spec, 1);
    const taxiWheelMat = createCarWheelMaterial({ wheelRadius: spec.wheelRadius });

    const wheels = [];
    let 真实车辆 = null;
    let 车辆请求 = 0;
    const wheelCoords = [
      { side: -1, z: spec.wheelZ, isFront: true },
      { side: 1, z: spec.wheelZ, isFront: true },
      { side: -1, z: -spec.wheelZ, isFront: false },
      { side: 1, z: -spec.wheelZ, isFront: false }
    ];
    for (const wc of wheelCoords) {
      const steerPivot = new THREE.Group();
      steerPivot.position.set(wc.side * spec.wheelX, spec.wheelRadius, wc.z);
      const tire = new THREE.Mesh(wc.side < 0 ? leftWheelGeo : rightWheelGeo, taxiWheelMat);
      tire.castShadow = true;
      tire.receiveShadow = true;
      steerPivot.add(tire);
      root.add(steerPivot);
      wheels.push({ steerPivot, tire, isFront: wc.isFront });
    }

    const carShadowGeo = new THREE.PlaneGeometry(2.22, 5.05);
    carShadowGeo.rotateX(-Math.PI * 0.5);
    const carShadow = new THREE.Mesh(carShadowGeo, createContactShadowMaterial());
    carShadow.position.set(0, 0.02, 0.0);
    carShadow.renderOrder = 998;
    root.add(carShadow);

    const headLights = [];
    for (const side of [-1, 1]) {
      const spot = createVehicleHeadlight();
      placeVehicleHeadlight(spot, spec, side);
      chassisPivot.add(spot, spot.target);
      headLights.push(spot);
    }

    this.scene.add(root);
    const 请求 = ++车辆请求;

    const 实体 = {
      type: 'car',
      label: 'Vice City Sports',
      mesh: root,
      chassisPivot,
      carState,
      headLights,
      wheels,
      真实车辆,
      position: new THREE.Vector3(3.6, 0.0, SPAWN_Z + 12),
      prevX: 3.6,
      prevZ: SPAWN_Z + 12,
      heading: 0,
      speed: 0,
      vx: 0,
      vz: 0,
      angularVel: 0,
      pitchVel: 0,
      rollVel: 0,
      heaveY: 0,
      heaveVel: 0,
      lastCollisionSpark: null,
      steerAngle: 0,
      wheelSpin: 0,
      服务器步长: { x: 0, z: 0 },
      _预测位置: { x: 0, z: 0 },
      cameraTargetOffset: new THREE.Vector3(0, 0.96, 0),
      chaseDistance: 5.5,
      chaseHeight: 2.12
    };
    读取车辆模型().then(资源 => {
      if (请求 !== 车辆请求) return;
      实体.真实车辆 = 资源;
      实体.chassisPivot.add(资源.容器);
      for (const child of 实体.chassisPivot.children) if (child.isMesh) child.visible = false;
      for (const wheel of wheels) wheel.tire.visible = false;
    }).catch(() => {});
    return 实体;
  }

  createCyclistEntity() {
    const root = new THREE.Group();
    root.name = 'PlayerCyclist';

    const leanPivot = new THREE.Group();
    root.add(leanPivot);

    const frameMat = createCarPaintMaterial(0x0078e8);
    const tireMat = new THREE.MeshStandardNodeMaterial({
      color: 0x181a1e,
      roughness: 0.60
    });
    const chromeMat = new THREE.MeshStandardNodeMaterial({
      color: 0xe0e8f0,
      roughness: 0.16,
      metalness: 0.78
    });
    const shortsMat = new THREE.MeshStandardNodeMaterial({
      color: 0x1c2028,
      roughness: 0.55
    });
    const helmetMat = new THREE.MeshStandardNodeMaterial({
      color: 0xf4f7fb,
      emissive: 0x181c22,
      roughness: 0.22,
      metalness: 0.25
    });

    const wheelTorusGeo = new THREE.TorusGeometry(0.35, 0.038, 12, 24);
    wheelTorusGeo.rotateY(Math.PI * 0.5);
    const rimTorusGeo = new THREE.TorusGeometry(0.31, 0.018, 8, 24);
    rimTorusGeo.rotateY(Math.PI * 0.5);

    const frontWheel = new THREE.Mesh(wheelTorusGeo, tireMat);
    frontWheel.add(new THREE.Mesh(rimTorusGeo, chromeMat));
    frontWheel.position.set(0, 0.38, 0.58);
    leanPivot.add(frontWheel);

    const rearWheel = new THREE.Mesh(wheelTorusGeo, tireMat);
    rearWheel.add(new THREE.Mesh(rimTorusGeo, chromeMat));
    rearWheel.position.set(0, 0.38, -0.58);
    leanPivot.add(rearWheel);

    const tailLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      new THREE.MeshBasicNodeMaterial({ color: 0xff1e26 })
    );
    tailLed.position.set(0, 0.86, -0.32);
    leanPivot.add(tailLed);

    const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 10), frameMat);
    topTube.rotation.x = Math.PI * 0.46;
    topTube.position.set(0, 0.78, 0.04);
    leanPivot.add(topTube);

    const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.78, 10), frameMat);
    downTube.rotation.x = Math.PI * 0.28;
    downTube.position.set(0, 0.58, 0.16);
    leanPivot.add(downTube);

    const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.64, 10), frameMat);
    seatTube.rotation.x = -0.22;
    seatTube.position.set(0, 0.66, -0.22);
    leanPivot.add(seatTube);

    const saddle = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.16, 8, 10), shortsMat);
    saddle.rotation.x = Math.PI * 0.5;
    saddle.scale.set(1.15, 1.0, 0.55);
    saddle.position.set(0, 0.96, -0.28);
    leanPivot.add(saddle);

    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.68, 10), chromeMat);
    fork.rotation.x = -0.24;
    fork.position.set(0, 0.68, 0.48);
    leanPivot.add(fork);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 10), chromeMat);
    handlebar.rotation.z = Math.PI * 0.5;
    handlebar.position.set(0, 0.98, 0.40);
    leanPivot.add(handlebar);

    const bikeFrame = {
      seat: new THREE.Vector3(0, 0.98, -0.28),
      bars: new THREE.Vector3(0, 0.98, 0.4),
      gripHalf: 0.22,
      bracket: new THREE.Vector3(0, 0.34, -0.145),
      crankLength: 0.17
    };
    const crankPivot = new THREE.Group();
    crankPivot.position.copy(bikeFrame.bracket);
    const crankGeo = new THREE.BoxGeometry(0.016, bikeFrame.crankLength, 0.03).translate(0, -bikeFrame.crankLength / 2, 0);
    const pedalGeo = new THREE.BoxGeometry(0.09, 0.018, 0.07);
    const pedals = [];
    for (const side of [1, -1]) {
      const arm = new THREE.Group();
      arm.rotation.x = side > 0 ? 0 : Math.PI;
      const crank = new THREE.Mesh(crankGeo, chromeMat);
      crank.position.x = side * 0.065;
      const pedal = new THREE.Mesh(pedalGeo, tireMat);
      pedal.position.set(side * 0.1, -bikeFrame.crankLength, 0);
      arm.add(crank, pedal);
      crankPivot.add(arm);
      pedals.push(pedal);
    }
    leanPivot.add(crankPivot);

    const riderCrowd = new PersonCrowd(1, { farDistance: Infinity });
    riderCrowd.meshes.forEach((m) => this.scene.add(m));
    const riderRig = new PersonRig({ seed: 12.8, scale: 1.0, girth: 0.97, hair: 0.1 });
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), helmetMat);
    helmet.scale.set(0.95, 0.68, 1.28);
    this.scene.add(helmet);

    const bikeShadowGeo = new THREE.PlaneGeometry(0.85, 2.25);
    bikeShadowGeo.rotateX(-Math.PI * 0.5);
    const bikeShadow = new THREE.Mesh(bikeShadowGeo, createContactShadowMaterial());
    bikeShadow.position.set(0, 0.02, 0.0);
    bikeShadow.renderOrder = 998;
    root.add(bikeShadow);

    const headLight = new THREE.SpotLight(0xf2f7ff, 0, 20, 0.34, 0.76, 1.25);
    headLight.position.set(0, 1.32, 0.62);
    headLight.target.position.set(0, 0.0, 7.6);
    leanPivot.add(headLight, headLight.target);

    this.scene.add(root);

    return {
      type: 'cyclist',
      label: 'Vice City Bike Lane Cyclist',
      mesh: root,
      leanPivot,
      frontWheel,
      rearWheel,
      crankPivot,
      pedals,
      bikeFrame,
      riderCrowd,
      riderRig,
      helmet,
      headLight,
      position: new THREE.Vector3(5.2, 0.0, SPAWN_Z - 8),
      heading: 0,
      speed: 0,
      leanAngle: 0,
      pedalPhase: 0,
      cameraTargetOffset: new THREE.Vector3(0, 1.35, 0),
      chaseDistance: 4.8,
      chaseHeight: 2.05
    };
  }

  createHelicopterEntity() {
    const root = new THREE.Group();
    root.name = 'PlayerHelicopter';

    const tiltPivot = new THREE.Group();
    root.add(tiltPivot);

    const heliLoftMat = createLoftedHelicopterMaterial();
    const blurDiscMat = new THREE.MeshBasicNodeMaterial({
      color: 0xc8d8e8,
      transparent: true,
      opacity: 0.13,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    const heliBodyGeo = buildHelicopterBodyGeometry();
    const heliBodyMesh = new THREE.Mesh(heliBodyGeo, heliLoftMat);
    heliBodyMesh.castShadow = true;
    heliBodyMesh.receiveShadow = true;
    tiltPivot.add(heliBodyMesh);

    const mainRotorPivot = new THREE.Group();
    mainRotorPivot.position.set(0, 2.66, -0.35);
    const mainRotorGeo = buildHelicopterMainRotorGeometry();
    const mainRotorMesh = new THREE.Mesh(mainRotorGeo, heliLoftMat);
    mainRotorMesh.castShadow = true;
    mainRotorPivot.add(mainRotorMesh);

    const blurDisc = new THREE.Mesh(new THREE.CylinderGeometry(4.85, 4.85, 0.015, 32), blurDiscMat);
    mainRotorPivot.add(blurDisc);
    tiltPivot.add(mainRotorPivot);

    const tailRotorPivot = new THREE.Group();
    tailRotorPivot.position.set(0.18, 2.02, -5.62);
    const tailRotorGeo = buildHelicopterTailRotorGeometry();
    const tailRotorMesh = new THREE.Mesh(tailRotorGeo, heliLoftMat);
    tailRotorPivot.add(tailRotorMesh);
    tiltPivot.add(tailRotorPivot);

    const navRed = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 8, 8),
      new THREE.MeshBasicNodeMaterial({ color: 0xff2b2b })
    );
    navRed.position.set(-1.09, 1.54, -4.35);
    const navGreen = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 8, 8),
      new THREE.MeshBasicNodeMaterial({ color: 0x22ff66 })
    );
    navGreen.position.set(1.09, 1.54, -4.35);
    const navTail = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 8, 8),
      new THREE.MeshBasicNodeMaterial({ color: 0xff3b2b })
    );
    navTail.position.set(0, 2.84, -6.04);
    tiltPivot.add(navRed, navGreen, navTail);

    this.scene.add(root);

    return {
      type: 'helicopter',
      label: 'Sightseeing Helicopter',
      mesh: root,
      tiltPivot,
      mainRotorPivot,
      tailRotorPivot,
      position: new THREE.Vector3(-110, 96, SPAWN_Z - 60),
      heading: 0.62,
      speed: 0,
      verticalSpeed: 0,
      pitchAngle: 0,
      rollAngle: 0,
      cameraTargetOffset: new THREE.Vector3(0, 1.55, 0),
      chaseDistance: 11.4,
      chaseHeight: 3.3
    };
  }

  createBoatEntity() {
    const root = new THREE.Group();
    root.name = 'PlayerBoat';
    const 船体材质 = new THREE.MeshStandardNodeMaterial({ color: 0xf3eee2, roughness: 0.32, metalness: 0.12 });
    const 船体 = new THREE.Mesh(new THREE.CapsuleGeometry(1.25, 4.6, 4, 10).rotateX(Math.PI / 2), 船体材质);
    船体.scale.set(1, 0.55, 1);
    船体.position.y = 0.15;
    const 甲板 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 3.2), new THREE.MeshStandardNodeMaterial({ color: 0x8b5e3c, roughness: 0.7 }));
    甲板.position.set(0, 0.68, -0.2);
    const 驾驶座 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 0.7), new THREE.MeshStandardNodeMaterial({ color: 0x26394a, roughness: 0.6 }));
    驾驶座.position.set(0, 1.05, -0.8);
    const 挡风 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.65, 0.08), new THREE.MeshStandardNodeMaterial({ color: 0x9fdbef, transparent: true, opacity: 0.55, roughness: 0.1 }));
    挡风.position.set(0, 1.4, -0.35);
    挡风.rotation.x = -0.25;
    root.add(船体, 甲板, 驾驶座, 挡风);
    root.position.set(-2110, -2.2, -5600);
    root.visible = false;
    this.scene.add(root);
    return { type: 'boat', label: 'Speedboat', mesh: root, position: root.position.clone(), heading: 0, speed: 0, cameraTargetOffset: new THREE.Vector3(0, 1.2, 0), chaseDistance: 9.5, chaseHeight: 4.1 };
  }

  updateBoat(dt) {
    const boat = this.entities.boat;
    const 油门 = Number(this.keys.forward) - Number(this.keys.backward);
    const 转向 = Number(this.keys.left) - Number(this.keys.right);
    boat.speed += 油门 * 7 * dt;
    boat.speed *= Math.max(0, 1 - dt * 0.35);
    boat.speed = Math.max(-5, Math.min(18, boat.speed));
    boat.heading += 转向 * Math.min(1, Math.abs(boat.speed) / 4) * 1.1 * dt;
    boat.position.x += Math.sin(boat.heading) * boat.speed * dt;
    boat.position.z += Math.cos(boat.heading) * boat.speed * dt;
    boat.position.y = -2.2 + Math.sin(performance.now() * 0.002) * 0.06;
  }

   isPointOnSidewalk(x, z) {
    const b = blockAt(x, z);
    return !!b && !(b.park > 0.6 && !b.median);
  }

  getGroundHeight(x, z, mode = 'person') {
    if (this.室内碰撞 && mode === 'person') return this.室内碰撞.地面Y;
    const 中央公园高 = 台地高度(x, z, CENTRAL_PARK_BOUNDS, 1.24);
    if (中央公园高 !== null) return 中央公园高;
    const 草坪高 = 台地高度(x, z, bryantParkLawn, bryantParkLawn ? bryantParkLawn.top : 0);
    if (草坪高 !== null) return 草坪高;
    if (mode === 'person') {
      return this.isPointOnSidewalk(x, z) ? ISLAND_BOUNDS.sidewalkHeight : 0.0;
    }
    return 0.0;
  }

  nearColliders(x, z, r) {
    const CELL = 48;
    const key = (ix, iz) => (ix + 4096) * 8192 + (iz + 4096);
    if (!this._colliderCells) {
      this._colliderCells = new Map();
      this.colliders.forEach((c, i) => {
        c._order = i;
        for (let ix = Math.floor(c.minX / CELL); ix <= Math.floor(c.maxX / CELL); ix++) {
          for (let iz = Math.floor(c.minZ / CELL); iz <= Math.floor(c.maxZ / CELL); iz++) {
            const k = key(ix, iz);
            let list = this._colliderCells.get(k);
            if (!list) this._colliderCells.set(k, (list = []));
            list.push(c);
          }
        }
      });
      this._nearList = [];
      this._nearStamp = 0;
    }
    const out = this._nearList;
    out.length = 0;
    const stamp = ++this._nearStamp;
    for (let ix = Math.floor((x - r) / CELL); ix <= Math.floor((x + r) / CELL); ix++) {
      for (let iz = Math.floor((z - r) / CELL); iz <= Math.floor((z + r) / CELL); iz++) {
        const list = this._colliderCells.get(key(ix, iz));
        if (!list) continue;
        for (const c of list) {
          if (c._seen === stamp) continue;
          c._seen = stamp;
          out.push(c);
        }
      }
    }
    if (out.length > 1) out.sort((a, b) => a._order - b._order);
    return out;
  }

  sphereContact(c, x, y, z, r, out) {
    const body = this._sphereBody ??= { car: false, sin: 0, cos: 1, hx: 0, hz: 0, radius: 0, extX: 0, extZ: 0, bottom: 0, top: 0 };
    body.radius = body.extX = body.extZ = body.top = r;
    body.bottom = -r;
    return buildingContact(c, x, y, z, body, out);
  }

  resolveHorizontalCollision(pos, radius, carEntity = null, entity = carEntity) {
    if (this.室内碰撞) {
      const 结果 = this.室内碰撞.限制(pos.x, pos.z, radius);
      pos.x = 结果.x;
      pos.z = 结果.z;
      return;
    }
    const mode = entity?.type || this.activeMode;
    const heli = mode === 'helicopter';
    const m = heli ? 6000 : 0;
    pos.x = Math.max(ISLAND_BOUNDS.minX - m, Math.min(ISLAND_BOUNDS.maxX + m, pos.x));
    pos.z = Math.max(ISLAND_BOUNDS.minZ + (heli ? -6000 : 30), Math.min(ISLAND_BOUNDS.maxZ + m, pos.z));
    if (!heli && getIslandBoundsAtZ) {
      const shore = getIslandBoundsAtZ(pos.z);
      const minShoreX = shore.westX + 8.0;
      const maxShoreX = shore.eastX - 8.0;
      if (pos.x < minShoreX) {
        pos.x = minShoreX;
        if (carEntity && carEntity.speed) carEntity.speed *= 0.4;
      } else if (pos.x > maxShoreX) {
        pos.x = maxShoreX;
        if (carEntity && carEntity.speed) carEntity.speed *= 0.4;
      }
    }

    const body = collisionBody(mode, radius, carEntity ? carEntity.heading : 0);
    const { sin: sinH, cos: cosH, extX, extZ } = body;
    const contact = this._buildingContact ??= { nx: 0, nz: 0, depth: 0 };

    const reach = Math.max(extX, extZ) + 6;
    let gx = pos.x;
    let gz = pos.z;
    let near = this.nearColliders(gx, gz, reach);
    for (let i = 0; i < near.length; i++) {
      const c = near[i];
      if (buildingContact(c, pos.x, pos.y, pos.z, body, contact)) {
        const { nx, nz, depth } = contact;
        pos.x += nx * depth;
        pos.z += nz * depth;

        if (this._collisionListener && entity && entity.type !== 'person') {
          const sin = Math.sin(entity.heading || 0);
          const cos = Math.cos(entity.heading || 0);
          const approachSpeed = 载具冲击速度(entity, nx, nz);
          const support = carEntity ? Math.abs(nx * cos - nz * sin) * 0.86 + Math.abs(nx * sin + nz * cos) * 2.18 : radius;
          this.reportCollision(entity, c, 'building', pos.x - nx * support, pos.y + (heli ? 1.1 : 0.56), pos.z - nz * support,
            nx, 0, nz, approachSpeed);
        }

        if (carEntity) {
          const totalVx = sinH * carEntity.speed + (carEntity.vx || 0);
          const totalVz = cosH * carEntity.speed + (carEntity.vz || 0);
          const vn = -(totalVx * nx + totalVz * nz);
          if (vn > 0.5) {
            const headOn = Math.abs(sinH * nx + cosH * nz);
            const sideDot = cosH * nx - sinH * nz;
            carEntity.vx = (carEntity.vx || 0) + nx * vn * 0.42;
            carEntity.vz = (carEntity.vz || 0) + nz * vn * 0.42;
            if (headOn > 0.72) {
              carEntity.speed = -carEntity.speed * 0.25;
            } else {
              carEntity.speed *= (1.0 - 0.62 * headOn);
              carEntity.angularVel = (carEntity.angularVel || 0) + sideDot * (sinH * nx + cosH * nz >= 0 ? -1 : 1) * Math.min(3.2, vn * 0.22);
            }
            carEntity.pitchVel = (carEntity.pitchVel || 0) + (sinH * nx + cosH * nz) * Math.min(14.0, vn) * 0.16;
            carEntity.rollVel = (carEntity.rollVel || 0) - sideDot * Math.min(14.0, vn) * 0.22;
            carEntity.heaveVel = (carEntity.heaveVel || 0) + Math.min(1.4, vn * 0.11);
            if (vn > 2.2) {
              carEntity.lastCollisionSpark = {
                x: pos.x - nx * extX * 0.92,
                y: 0.56,
                z: pos.z - nz * extZ * 0.92,
                nx,
                nz,
                speed: vn
              };
            }
          }
        }

        if (Math.abs(pos.x - gx) > 5 || Math.abs(pos.z - gz) > 5) {
          gx = pos.x;
          gz = pos.z;
          const order = c._order;
          near = this.nearColliders(gx, gz, reach);
          i = -1;
          while (i + 1 < near.length && near[i + 1]._order <= order) i++;
        }
      }
    }
  }

  应用人物姿态(p, dt) {
    const 状态 = p.真实人物;
    if (!状态?.容器) return;
    const 容器 = 状态.容器;
    const 增量 = 角度差(p.heading, p._上一朝向 ?? p.heading);
    p._上一朝向 = p.heading;
    p._转向偏移 = 转身滞后(p._转向偏移 ?? 0, 增量, dt);
    const 采样 = 0.8;
    const 前高 = this.getGroundHeight(p.position.x + Math.sin(p.heading) * 采样, p.position.z + Math.cos(p.heading) * 采样, 'person');
    const 后高 = this.getGroundHeight(p.position.x - Math.sin(p.heading) * 采样, p.position.z - Math.cos(p.heading) * 采样, 'person');
    const 目标倾角 = 坡地倾角(前高, 后高, 采样);
    p._倾角 = (p._倾角 ?? 0) + (目标倾角 - (p._倾角 ?? 0)) * (1 - Math.exp(-dt * 9));
    const 地面 = this.getGroundHeight(p.position.x, p.position.z, 'person');
    const 离地 = Math.max(0, p.position.y - 地面);
    const 落地帧 = p._离地 !== undefined && p._离地 > 0.06 && 离地 <= 0.06;
    const 腾空高度 = p._腾空最高 ?? 0;
    p._腾空最高 = 离地 > 0.06 ? Math.max(腾空高度, 离地) : 0;
    if (落地帧) p._落地 = Math.max(p._落地 ?? 0, 落地冲击强度(Math.sqrt(2 * 9.8 * Math.max(0.15, 腾空高度))));
    p._离地 = 离地;
    p._落地 = 缓冲衰减(p._落地 ?? 0, dt);
    容器.rotation.set(p._倾角, p._转向偏移 ?? 0, 0);
    容器.position.y = -落地缓冲下降(p._落地);
  }

  播放上半身(名称) {
    const p = this.entities.person;
    if (p?.真实人物?.播放) p.真实人物.播放(名称);
  }

  poseCharacters(dt, focusPos = null) {
    const 现在 = performance.now();
    const 动画步长 = 取动画步长(现在, this.动画时刻);
    this.动画时刻 = 现在;
    const focus = focusPos || this.getActiveEntity()?.position;
    const maxDistSq = 320 * 320;

    const p = this.entities.person;
    if (p) {
      const dx = focus ? p.position.x - focus.x : 0;
      const dz = focus ? p.position.z - focus.z : 0;
      if (this.activeMode === 'person' || dx * dx + dz * dz <= maxDistSq) {
        p._charHidden = false;
        if (p.mesh) p.mesh.visible = this.activeMode === 'person';
        for (const mesh of p.crowd.meshes) mesh.visible = this.activeMode === 'person' && !p.真实人物;
        if (p.真实人物) {
          p.真实人物.容器.visible = this.activeMode === 'person';
          const 服务端动作 = globalThis.__leonidaLatestPlayers?.find(player => player.id === globalThis.__leonidaSelfId)?.action;
          p.真实人物.播放(typeof 服务端动作 === 'string' && 服务端动作 ? 服务端动作 : p.jumping || p.verticalVel > 0.1 ? 'jump' : Math.abs(p.speed) > 6 ? 'sprint' : Math.abs(p.speed) > 1.5 ? 'run' : Math.abs(p.speed) > 0.05 ? 'walk' : 'idle');
          p.真实人物.分层.更新(dt, p.真实人物.分层.时钟 + dt);
          p.真实人物.分层.mixer.update(动画步长);
          this.应用人物姿态(p, dt);
          if (p.真实人物.挥手截止 > performance.now()) {
            const t = performance.now() * 0.012;
            if (p.真实人物.手臂) p.真实人物.手臂.rotation.z = -1.22 + Math.sin(t) * 0.18;
            if (p.真实人物.前臂) p.真实人物.前臂.rotation.z = -0.42;
          }
        }
        const groundY = this.getGroundHeight(p.position.x, p.position.z, 'person');
        const air = p.position.y - groundY;
        const jumpAir = p.jumping ? Math.max(0.006, air) : p.jumpPrep > 0 ? -(1 - p.jumpPrep / 0.085) : air > 0.3 ? air : 0;
        if (p.shadow) {
          p.shadow.position.y = groundY - p.position.y + 0.02;
          const sScale = Math.max(0.45, 1 - Math.max(0, jumpAir) * 0.35);
          p.shadow.scale.set(sScale, sScale, 1);
        }
        p.rig.update(动画步长, p.position.x, p.position.z, p.heading, personGround, this, jumpAir);
        p.crowd.begin();
        p.crowd.add(p.rig, 0);
        p.crowd.end();
        for (const mesh of p.crowd.meshes) mesh.visible = this.activeMode === 'person' && !p.真实人物;
      } else if (!p._charHidden) {
        p.rig.placed = false;
        p.crowd.begin();
        p.crowd.end();
        if (p.crowd.updates > 2) {
          if (p.mesh) p.mesh.visible = false;
          p._charHidden = true;
        }
      }
    }

    const b = this.entities.cyclist;
    if (b) {
      const dx = focus ? b.position.x - focus.x : 0;
      const dz = focus ? b.position.z - focus.z : 0;
      if (this.activeMode === 'cyclist' || dx * dx + dz * dz <= maxDistSq) {
        if (b.helmet) b.helmet.visible = true;
        const moved =
          this.activeMode === 'cyclist' ||
          b._riderHidden ||
          b._posedX !== b.position.x ||
          b._posedY !== b.position.y ||
          b._posedZ !== b.position.z ||
          b._posedH !== b.heading ||
          b._posedLean !== b.leanAngle ||
          b._posedPedal !== b.pedalPhase;
        b._riderHidden = false;
        if (moved) {
          b.riderRig.ride(b.leanPivot, b.pedalPhase, b.bikeFrame);
          b.riderCrowd.begin();
          b.riderCrowd.add(b.riderRig, 0);
          b.riderCrowd.end();
          b.helmet.quaternion.copy(b.riderRig.headQuaternion);
          b.helmet.position.set(0, 0.175, -0.012).applyQuaternion(b.helmet.quaternion).add(b.riderRig.headPosition);
          b._posedX = b.position.x;
          b._posedY = b.position.y;
          b._posedZ = b.position.z;
          b._posedH = b.heading;
          b._posedLean = b.leanAngle;
          b._posedPedal = b.pedalPhase;
        }
      } else if (!b._riderHidden) {
        b.riderCrowd.begin();
        b.riderCrowd.end();
        if (b.riderCrowd.updates > 2) {
          if (b.helmet) b.helmet.visible = false;
          b._riderHidden = true;
          b._posedX = NaN;
        }
      }
    }
  }

  update(dt, elapsed, focusPos = null) {
    const heli = this.entities.helicopter;
    heli.mainRotorPivot.rotation.y += dt * 24.0;
    heli.tailRotorPivot.rotation.x += dt * 32.0;

    if (this.activeMode === 'person' && !this.serverVehicleId && !this.serverSwimming && !this.serverDiving) {
      this.updatePerson(dt, elapsed);
    } else if (this.serverParachuting) {
      const p = this.entities.person;
      p.verticalVel = Math.max(-12, p.verticalVel - 9.8 * dt);
      p.position.y += p.verticalVel * dt;
      p.position.x += (Number(this.keys.right) - Number(this.keys.left)) * 3 * dt;
      p.position.z += (Number(this.keys.forward) - Number(this.keys.backward)) * 3 * dt;
      if (p.position.y <= 0) { p.position.y = 0; p.verticalVel = 0; }
    } else if (this.serverDiving) {
      const p = this.entities.person;
      const 长度 = Math.hypot(Number(this.keys.right) - Number(this.keys.left), Number(this.keys.forward) - Number(this.keys.backward));
      if (长度 > 0) {
        const x = Number(this.keys.right) - Number(this.keys.left);
        const z = Number(this.keys.forward) - Number(this.keys.backward);
        p.position.x += x / 长度 * 4 * dt;
        p.position.z += z / 长度 * 4 * dt;
        p.heading = Math.atan2(x, z);
      }
    } else if (this.serverSwimming) {
      const p = this.entities.person;
      const 长度 = Math.hypot(Number(this.keys.left) - Number(this.keys.right), Number(this.keys.forward) - Number(this.keys.backward));
      if (长度 > 0) {
        const x = Number(this.keys.right) - Number(this.keys.left);
        const z = Number(this.keys.forward) - Number(this.keys.backward);
        p.position.x += x / 长度 * 1.5 * dt;
        p.position.z += z / 长度 * 1.5 * dt;
        p.heading = Math.atan2(x, z);
      }
      p.position.y = -1.2;
    } else if (this.serverVehicleId && this.activeMode === 'person') {
      const p = this.entities.person;
      if (this.serverSeat === 'passenger') {
        p.speed = 0;
        p.verticalVel = 0;
      } else {
      const walkSpeed = 1.48;
      p.prevX = p.position.x;
      p.prevZ = p.position.z;
      p.speed = walkSpeed;
      p.jumping = false;
      p.jumpPrep = 0;
      p.verticalVel = 0;
      p.position.x += Math.sin(p.heading) * walkSpeed * dt;
      p.position.z += Math.cos(p.heading) * walkSpeed * dt;
      this.resolveHorizontalCollision(p.position, 0.48, null, p);
      p.position.y = this.getGroundHeight(p.position.x, p.position.z, 'person');
      }
      if (p.position.z < -340) p.heading = 0;
      else if (p.position.z > 340) p.heading = Math.PI;
    }

    if (this.activeMode === 'car') {
      if (this.serverVehicleId) this.updateServerCar(dt);
      else this.updateCar(dt, elapsed);
    } else if (this.activeMode === 'cyclist' && !this.serverVehicleId) {
      this.updateCyclist(dt, elapsed);
    } else if (this.activeMode === 'helicopter' && !this.serverVehicleId) {
      this.updateHelicopter(dt, elapsed);
    } else if (this.activeMode === 'boat' && !this.serverVehicleId) {
      this.updateBoat(dt);
    }

    for (const key of Object.keys(this.entities)) {
      const e = this.entities[key];
      e.mesh.position.copy(e.position);
      e.mesh.rotation.y = e.heading;
    }

    const glow = cityUniforms && cityUniforms.uInteriorGlow ? cityUniforms.uInteriorGlow.value : 0.48;
    const beamScale = headlightBeamScale(glow);
    const car = this.entities.car;
    if (car.headLights) {
      for (const spot of car.headLights) {
        spot.intensity = HEADLIGHTS.intensity * beamScale;
      }
    }
    const bike = this.entities.cyclist;
    if (bike.headLight) {
      const bikeActive = this.activeMode === 'cyclist';
      bike.headLight.intensity = bikeActive ? 115 * beamScale : 0;
    }

    this.poseCharacters(dt, focusPos);
  }

  updatePerson(dt) {
    if (dt <= 0) return;
    const p = this.entities.person;
    const maxSpeed = this.keys.sprint ? 6 : 4;
    const turnRate = 2.6;

    let targetSpeed = 0;
    if (this.keys.forward) targetSpeed = maxSpeed;
    else if (this.keys.backward) targetSpeed = -maxSpeed;

    if (this.keys.left) p.heading += turnRate * dt * this.keys.left;
    if (this.keys.right) p.heading -= turnRate * dt * this.keys.right;

    p.speed = targetSpeed;

    const prevX = p.position.x;
    const prevZ = p.position.z;
    p.prevX = prevX;
    p.prevZ = prevZ;
    const sinH = Math.sin(p.heading);
    const cosH = Math.cos(p.heading);
    const nextX = prevX + sinH * p.speed * dt;
    const nextZ = prevZ + cosH * p.speed * dt;
    p.position.x = nextX;
    p.position.z = nextZ;
    this.resolveHorizontalCollision(p.position, 0.48, null, p);

    if (Math.abs(p.position.x - nextX) > 1e-6 || Math.abs(p.position.z - nextZ) > 1e-6) {
      const actualFwd = ((p.position.x - prevX) * sinH + (p.position.z - prevZ) * cosH) / dt;
      if (p.speed > 0 && actualFwd < p.speed) p.speed = Math.max(0, actualFwd);
      else if (p.speed < 0 && actualFwd > p.speed) p.speed = Math.min(0, actualFwd);
    }

    const groundY = this.getGroundHeight(p.position.x, p.position.z, 'person');
    const JumpLeadTime = 0.085;
    if (this.keys.up && p.position.y <= groundY + 0.02 && !p.jumping && !(p.jumpPrep > 0)) {
      p.jumpPrep = JumpLeadTime;
    }
    if (p.jumpPrep > 0) {
      p.jumpPrep = Math.max(0, p.jumpPrep - dt);
      p.position.y += (groundY - p.position.y) * (1 - Math.exp(-dt * 18));
      if (Math.abs(groundY - p.position.y) < 1e-3) p.position.y = groundY;
      if (p.jumpPrep === 0) {
        p.verticalVel = 5.2;
        p.jumping = true;
      }
    }
    if (p.jumping || p.position.y > groundY + 0.3) {
      if (p.position.y > groundY + 0.3) {
        p.jumping = true;
        p.jumpPrep = 0;
      }
      p.verticalVel -= 14.5 * dt;
      p.position.y += p.verticalVel * dt;
      if (p.position.y <= groundY) {
        p.position.y = groundY;
        p.verticalVel = 0;
        p.jumping = false;
      }
    } else if (!(p.jumpPrep > 0)) {
      p.position.y += (groundY - p.position.y) * (1 - Math.exp(-dt * 18));
      if (Math.abs(groundY - p.position.y) < 1e-3) p.position.y = groundY;
      p.verticalVel = 0;
      p.jumping = false;
    }
  }

  updateServerCar(dt) {
    if (dt <= 0) return;
    this._服务器载具累积 = Math.min(0.2, (this._服务器载具累积 ?? 0) + dt);
    let 步数 = 0;
    while (this._服务器载具累积 >= 0.05 && 步数 < 4) {
      this.updateCar(0.05, true);
      this._服务器载具累积 -= 0.05;
      步数 += 1;
    }
    const c = this.entities.car;
    c.position.y = this.getGroundHeight(c.position.x, c.position.z, 'car');
  }

  服务器载具移动输入() {
    const c = this.entities.car;
    if (this.activeMode !== 'car' || !this.serverVehicleId || this.serverSeat === 'passenger') return null;
    const 长度 = Math.hypot(c.服务器步长.x, c.服务器步长.z);
    if (长度 < 0.001) return { 横: 0, 纵: 0, 速度: 0 };
    return { 横: c.服务器步长.x / 长度, 纵: c.服务器步长.z / 长度, 速度: Math.min(52, 长度 / 0.05) };
  }

  updateCar(dt, 仅预测 = false) {
    if (dt <= 0) return;
    const c = this.entities.car;
    const 起X = c.position.x;
    const 起Z = c.position.z;
    let 虚拟X = 起X;
    let 虚拟Z = 起Z;

    let throttle = 0;
    if (this.keys.forward) throttle = this.keys.forward;
    else if (this.keys.backward) throttle = -this.keys.backward;

    const braking = c.speed * throttle < 0;

    let steerInput = 0;
    if (this.keys.left) steerInput = this.keys.left;
    if (this.keys.right) steerInput = -this.keys.right;

    const prevX = c.position.x;
    const prevZ = c.position.z;
    c.prevX = prevX;
    c.prevZ = prevZ;
    const steps = Math.ceil(dt * 120);
    const step = dt / steps;
    const steerResponse = 1 - Math.exp(-10 * step);
    const yawResponse = 1 - Math.exp(-5 * step);
    const tireResponse = 1 - Math.exp(-4 * step);
    for (let i = 0; i < steps; i++) {
      const sin = Math.sin(c.heading), cos = Math.cos(c.heading);
      const vx = sin * c.speed + c.vx, vz = cos * c.speed + c.vz;
      const forward = vx * sin + vz * cos;
      const sideways = vx * cos - vz * sin;
      const speed = driveSpeed(forward, throttle, step, CAR_DRIVE);
      const acceleration = (speed - forward) / step;
      const tireAcceleration = acceleration + CAR_DRIVE.drag * forward * Math.abs(forward);
      const grip = Math.sqrt(Math.max(0, CAR_DRIVE.grip ** 2 - tireAcceleration ** 2));
      const handbrake = forward * throttle < 0 ? Math.abs(throttle) * Math.min(1, Math.abs(forward) / 5) : 0;
      const lateralGrip = grip * (1 - 0.7 * handbrake);
      const steeringGrip = grip + (CAR_DRIVE.grip - grip) * handbrake;

      const turn = CAR_DRIVE.wheelbase * CAR_DRIVE.cornering;
      const maxSteer = Math.atan(turn / Math.max(speed * speed, turn / Math.tan(0.60)));
      c.steerAngle += (steerInput * maxSteer - c.steerAngle) * steerResponse;
      const yawLimit = steeringGrip / Math.max(2, Math.abs(speed));
      const targetYaw = Math.max(-yawLimit, Math.min(yawLimit, speed * Math.tan(c.steerAngle) / CAR_DRIVE.wheelbase));
      const yawStep = steeringGrip * 0.65 * step;
      c.angularVel += Math.max(-yawStep, Math.min(yawStep, (targetYaw - c.angularVel) * yawResponse));
      c.heading += c.angularVel * step;

      const nextSin = Math.sin(c.heading), nextCos = Math.cos(c.heading);
      const worldX = sin * speed + cos * sideways;
      const worldZ = cos * speed - sin * sideways;
      c.speed = worldX * nextSin + worldZ * nextCos;
      const slip = worldX * nextCos - worldZ * nextSin;
      const correction = Math.max(-lateralGrip * step, Math.min(lateralGrip * step, -slip * tireResponse));
      c.vx = nextCos * (slip + correction);
      c.vz = -nextSin * (slip + correction);
      const 步X = (nextSin * c.speed + c.vx) * step;
      const 步Z = (nextCos * c.speed + c.vz) * step;
      if (仅预测) {
        虚拟X += 步X;
        虚拟Z += 步Z;
        const 预测 = c._预测位置;
        预测.x = 虚拟X;
        预测.z = 虚拟Z;
        预测.y = c.position.y;
        this.resolveHorizontalCollision(预测, 1.35, c);
        虚拟X = 预测.x;
        虚拟Z = 预测.z;
      } else {
        c.position.x += 步X;
        c.position.z += 步Z;
        this.resolveHorizontalCollision(c.position, 1.35, c);
      }

      const targetPitch = -Math.max(-1, Math.min(1, acceleration / CAR_DRIVE.acceleration)) * 0.026;
      const targetRoll = Math.max(-0.09, Math.min(0.09, correction / step * 0.012));
      c.pitchVel += ((targetPitch - c.chassisPivot.rotation.x) * 68 - c.pitchVel * 11.2) * step;
      c.rollVel += ((targetRoll - c.chassisPivot.rotation.z) * 68 - c.rollVel * 11.2) * step;
      c.chassisPivot.rotation.x = Math.max(-0.22, Math.min(0.22, c.chassisPivot.rotation.x + c.pitchVel * step));
      c.chassisPivot.rotation.z = Math.max(-0.26, Math.min(0.26, c.chassisPivot.rotation.z + c.rollVel * step));
      c.heaveVel += (-c.heaveY * 85 - c.heaveVel * 12) * step;
      c.heaveY = Math.max(-0.08, Math.min(0.14, c.heaveY + c.heaveVel * step));
    }
    c.position.y = this.getGroundHeight(c.position.x, c.position.z, 'car');
    c.chassisPivot.position.y = c.heaveY;
    if (仅预测) {
      c.服务器步长.x = 虚拟X - 起X;
      c.服务器步长.z = 虚拟Z - 起Z;
    }

    if (c.carState) {
      c.carState.value.x = braking ? 1 : 0;
      c.carState.value.w = c.speed < -0.2 ? 1 : 0;
    }

    const 末X = 仅预测 ? 虚拟X : c.position.x;
    const 末Z = 仅预测 ? 虚拟Z : c.position.z;
    const forwardDist = (末X - prevX) * Math.sin(c.heading) + (末Z - prevZ) * Math.cos(c.heading);
    const rawWheelStep = forwardDist / 0.35;
    const wheelStep = Math.sign(rawWheelStep) * Math.min(Math.abs(rawWheelStep), 0.48);
    c.wheelSpin = (c.wheelSpin + wheelStep) % (Math.PI * 2);
    for (const w of c.wheels) {
      w.tire.rotation.x = c.wheelSpin + (w.isFront ? 0.0 : 0.55);
      if (w.isFront) w.steerPivot.rotation.y = c.steerAngle;
    }
    if (c.真实车辆) {
      for (const w of c.真实车辆.轮组) {
        w.节点.rotation.x = c.wheelSpin;
        if (w.前轮) w.节点.rotation.y = c.steerAngle;
      }
    }
  }

  updateCyclist(dt) {
    if (dt <= 0) return;
    const b = this.entities.cyclist;

    const handbrake = b.speed > 0 ? +this.keys.up : 0;
    let throttle = 0;
    if (handbrake) throttle = -handbrake;
    else if (this.keys.forward) throttle = +this.keys.forward;
    else if (this.keys.backward) throttle = b.speed > 0 ? -this.keys.backward : -0.6 * this.keys.backward;

    if (b.speed > 0 && throttle < 0) {
      b.speed = driveSpeed(b.speed, throttle, dt, BICYCLE_DRIVE);
      if (b.speed < 0.05) {
        b.speed = 0;
        if (!handbrake) b._brakeHold = 0.25;
      }
    } else if (!handbrake && b._brakeHold > 0 && throttle < 0) {
      b._brakeHold = Math.max(0, b._brakeHold - dt);
      b.speed = 0;
    } else {
      b._brakeHold = 0;
      b.speed = driveSpeed(b.speed, throttle, dt, BICYCLE_DRIVE);
    }

    let turnInput = 0;
    if (this.keys.left) turnInput = this.keys.left;
    if (this.keys.right) turnInput = -this.keys.right;

    if (Math.abs(b.speed) > 0.15) {
      const dirSign = b.speed >= 0 ? 1 : -1;
      b.heading += turnInput * 2.15 * dirSign * dt;
    }

    const prevX = b.position.x;
    const prevZ = b.position.z;
    const sinH = Math.sin(b.heading);
    const cosH = Math.cos(b.heading);
    const nextX = prevX + sinH * b.speed * dt;
    const nextZ = prevZ + cosH * b.speed * dt;
    b.position.x = nextX;
    b.position.z = nextZ;
    this.resolveHorizontalCollision(b.position, 0.65, null, b);

    if (Math.abs(b.position.x - nextX) > 1e-6 || Math.abs(b.position.z - nextZ) > 1e-6) {
      const actualFwd = ((b.position.x - prevX) * sinH + (b.position.z - prevZ) * cosH) / dt;
      if (b.speed > 0 && actualFwd < b.speed) b.speed = Math.max(0, actualFwd);
      else if (b.speed < 0 && actualFwd > b.speed) b.speed = Math.min(0, actualFwd);
    }
    b.position.y = this.getGroundHeight(b.position.x, b.position.z, 'cyclist');

    const targetLean = -turnInput * Math.min(1.0, Math.abs(b.speed) / 9.0) * 0.34;
    b.leanAngle += (targetLean - b.leanAngle) * Math.min(1, dt * 9);
    b.leanPivot.rotation.z = b.leanAngle;

    const wheelDelta = (b.speed / 0.35) * dt;
    b.frontWheel.rotation.x += wheelDelta;
    b.rearWheel.rotation.x += wheelDelta;

    if (throttle > 0 && wheelDelta > 0) b.pedalPhase += wheelDelta / 3.2;
    b.crankPivot.rotation.x = b.pedalPhase;
    for (const pedal of b.pedals) pedal.rotation.x = -b.pedalPhase;
  }

  updateHelicopter(dt, elapsed) {
    const h = this.entities.helicopter;
    const maxHorizSpeed = 52.0;
    const maxVertSpeed = 16.0;

    let fwdInput = 0;
    if (this.keys.forward) fwdInput = this.keys.forward;
    else if (this.keys.backward) fwdInput = -this.keys.backward;

    let yawInput = 0;
    if (this.keys.left) yawInput = this.keys.left;
    if (this.keys.right) yawInput = -this.keys.right;

    let vertInput = 0;
    if (this.keys.up) vertInput = this.keys.up;
    else if (this.keys.down) vertInput = -this.keys.down;

    if (fwdInput !== 0) {
      h.speed += fwdInput * 24.0 * dt;
      h.speed = Math.max(-maxHorizSpeed * 0.6, Math.min(maxHorizSpeed, h.speed));
    } else {
      h.speed *= Math.max(0, 1 - dt * 1.8);
    }

    if (vertInput !== 0) {
      h.verticalSpeed += vertInput * 22.0 * dt;
      h.verticalSpeed = Math.max(-maxVertSpeed, Math.min(maxVertSpeed, h.verticalSpeed));
    } else {
      h.verticalSpeed *= Math.max(0, 1 - dt * 3.5);
    }

    h.heading += yawInput * 1.45 * dt;

    h.position.x += Math.sin(h.heading) * h.speed * dt;
    h.position.z += Math.cos(h.heading) * h.speed * dt;
    h.position.y += h.verticalSpeed * dt;

    if (h.position.y < 0.25) {
      this.reportCollision(h, groundCollider, 'ground', h.position.x, 0.25, h.position.z, 0, 1, 0, -h.verticalSpeed);
    }
    h.position.y = Math.max(0.25, Math.min(380, h.position.y));
    this.resolveHorizontalCollision(h.position, 4.5, null, h);

    const targetPitch = (h.speed / maxHorizSpeed) * 0.24;
    const targetRoll = -yawInput * 0.28;
    h.pitchAngle += (targetPitch - h.pitchAngle) * Math.min(1, dt * 5);
    h.rollAngle += (targetRoll - h.rollAngle) * Math.min(1, dt * 5);

    h.tiltPivot.rotation.x = h.pitchAngle;
    h.tiltPivot.rotation.z = h.rollAngle;
    h.tiltPivot.position.y = Math.sin(elapsed * 2.6) * 0.18;
  }
}

export { ThirdPersonControllerManager };

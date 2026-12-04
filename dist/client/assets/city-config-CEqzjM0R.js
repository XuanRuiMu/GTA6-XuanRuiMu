import { GEO } from './nyc-geodata.js';
import { pointInPolygon } from './polygon.js';
import { 罪恶都市地名, 罪恶都市标签, 罪恶都市路名 } from './vice-city-names.js';
import { 取文本 } from '../../locales/index.js';


const toPts = (flat) => {
  const out = [];
  for (let i = 0; i < flat.length; i += 2) out.push({ x: flat[i], z: flat[i + 1] });
  return out;
};
const CUT_Z = GEO.frame.cutZ;
function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

const STREET_BY_NUMBER = new Map(GEO.streets.map((s) => [s.n, s]));
function streetZ(n) {
  const s = STREET_BY_NUMBER.get(n);
  if (s) return s.z;
  let lo = n - 1;
  let hi = n + 1;
  while (lo > 0 && !STREET_BY_NUMBER.has(lo)) lo--;
  while (hi < 300 && !STREET_BY_NUMBER.has(hi)) hi++;
  const a = STREET_BY_NUMBER.get(lo);
  const b = STREET_BY_NUMBER.get(hi);
  if (a && b) return a.z + ((n - lo) / (hi - lo)) * (b.z - a.z);
  return (42 - n) * 79.5;
}

const PRETTY = {
  'W  END AVE': 'West End Ave', '11 AVE': '11th Ave', 'AMSTERDAM AVE': 'Amsterdam Ave', '10 AVE': '10th Ave',
  'COLUMBUS AVE': 'Columbus Ave', '9 AVE': '9th Ave', 'MANHATTAN AVE': 'Manhattan Ave', 'FREDERICK DOUGLASS BLVD': 'Frederick Douglass Blvd',
  'CENTRAL PARK W': 'Central Park W', '8 AVE': '8th Ave', 'ADAM CLAYTON POWELL JR BLVD': 'Adam Clayton Powell Jr Blvd', '7 AVE': '7th Ave',
  'LENOX AVE': 'Lenox Ave', 'MALCOLM X BLVD': 'Malcolm X Blvd', 'AVE OF THE AMERICAS': '6th Ave', '5 AVE': '5th Ave',
  'MADISON AVE': 'Madison Ave', 'PARK AVE': 'Park Ave', 'PARK AVE S': 'Park Ave S', 'LEXINGTON AVE': 'Lexington Ave',
  '3 AVE': '3rd Ave', '2 AVE': '2nd Ave', '1 AVE': '1st Ave', 'YORK AVE': 'York Ave', 'SUTTON PL': 'Sutton Pl',
  'PLEASANT AVE': 'Pleasant Ave', 'AVE A': 'Ave A', 'E  END AVE': 'East End Ave', 'AVE B': 'Ave B', 'AVE C': 'Ave C',
  'AVE D': 'Ave D', 'VANDERBILT AVE': 'Vanderbilt Ave', 'UNIVERSITY PL': 'University Pl', 'IRVING PL': 'Irving Pl',
  'RIVERSIDE DR': 'Riverside Dr', 'ST NICHOLAS AVE': 'St Nicholas Ave'
};
function prettyName(n) {
  if (PRETTY[n]) return PRETTY[n];
  const m = /^(E|W)\s+(\d+)\s+ST$/.exec(n);
  if (m) return `${m[1]} ${ordinal(+m[2])} St`;
  return n.replace(/\s+/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\b(\d+) (St|Ave)\b/g, (_, d, t) => `${ordinal(+d)} ${t}`);
}
const SHORT = {
  riverside: 'Riverside Dr', 11: '11th Ave', 10: '10th Ave', 9: '9th Ave', manhattan: 'Manhattan Ave', 8: '8th Ave',
  st_nicholas: 'St Nicholas Ave', 7: '7th Ave', 6: '6th Ave', 5: '5th Ave', madison: 'Madison Ave', park: 'Park Ave',
  lex: 'Lexington Ave', 3: '3rd Ave', 2: '2nd Ave', 1: '1st Ave', york: 'York Ave', eastend: 'East End Ave',
  c: 'Ave C', d: 'Ave D', vanderbilt: 'Vanderbilt Ave', university: 'University Pl', irving: 'Irving Pl'
};
const MINOR_AVENUES = new Set(['vanderbilt', 'university', 'irving', 'manhattan', 'st_nicholas', 'riverside', 'c', 'd']);
const CP_SPLIT = new Set(['6', '7']); 

const 道路名称映射 = (name) => 罪恶都市路名(name);
const ALL_AVENUES = GEO.avenues.map((a) => {
  const segs = a.segs;
  const main = segs.reduce((m, s) => (s.z1 - s.z0 > m.z1 - m.z0 ? s : m), segs[0]);
  return {
    id: a.id,
    x: a.x,
    name: 道路名称映射(a.label),
    short: 罪恶都市路名(SHORT[a.id] || a.label),
    dir: main.dir,
    width: main.w, 
    sidewalk: 5.2,
    lanes: main.lanes,
    minZ: Math.min(...segs.map((s) => s.z0)),
    maxZ: Math.max(...segs.map((s) => s.z1)),
    segs,
    hasMedian: a.id === 'park',
    isSecondary: MINOR_AVENUES.has(a.id),
    splitByCentralPark: CP_SPLIT.has(a.id)
  };
});
ALL_AVENUES.push(
  { id: 'westside', x: -2000, name: '12th Ave / West Coast Hwy', short: 'West Coast Hwy', dir: 0, width: 28, isHighway: true, minZ: CUT_Z, maxZ: 6200, followsShore: 'west' },
  { id: 'fdr', x: 1500, name: 'East Coast Drive', short: 'East Coast Dr', dir: 0, width: 26, isHighway: true, minZ: CUT_Z, maxZ: 6400, followsShore: 'east' }
);
const AVENUE_BY_ID = new Map(ALL_AVENUES.map((a) => [a.id, a]));
const avenueX = (id) => AVENUE_BY_ID.get(String(id)).x;

const coreAve = (id, name, extra = {}) => {
  const a = AVENUE_BY_ID.get(id);
  return { x: a.x, name: 罪恶都市路名(name), dir: a.dir, width: a.width, sidewalk: 5.2, ...extra };
};
const AVENUES = [
  coreAve('8', '8th Ave'),
  coreAve('7', '7th Ave / Broadway', { isTimesSquare: true }),
  coreAve('6', '6th Ave'),
  coreAve('5', '5th Ave'),
  coreAve('park', 'Park Ave', { dir: 0, hasMedian: true, width: 33 }), 
  coreAve('lex', 'Lexington Ave'),
  coreAve('3', '3rd Ave')
];
const coreSt = (n, name, extra = {}) => {
  const s = STREET_BY_NUMBER.get(n);
  const seg = s.segs.reduce((m, q) => (q[1] - q[0] > m[1] - m[0] ? q : m), s.segs[0]);
  return { z: s.z, name: 罪恶都市路名(name), dir: seg[2], width: seg[3], sidewalk: 4.6, number: n, ...extra };
};
const STREETS = [
  coreSt(58, '58th St'),
  coreSt(53, '53rd St'),
  coreSt(48, '48th St'),
  coreSt(45, '45th St'),
  coreSt(42, '42nd St', { isMajor: true }),
  coreSt(38, '38th St'),
  coreSt(34, '34th St', { isMajor: true }),
  coreSt(28, '28th St'),
  coreSt(23, '23rd St', { isMajor: true })
];

const CENTRAL_PARK_BOUNDS = { ...GEO.centralPark.bounds };

const MANHATTAN_COASTLINE = toPts(GEO.manhattan);
const SHORE = (() => {
  const step = 2;
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const p of MANHATTAN_COASTLINE) {
    z0 = Math.min(z0, p.z);
    z1 = Math.max(z1, p.z);
  }
  z0 = Math.ceil(z0 / step) * step;
  const n = Math.floor((z1 - z0) / step) + 1;
  const west = new Float32Array(n).fill(NaN);
  const east = new Float32Array(n).fill(NaN);
  const P = MANHATTAN_COASTLINE;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[j];
    const b = P[i];
    if (a.z === b.z) continue;
    const lo = Math.min(a.z, b.z);
    const hi = Math.max(a.z, b.z);
    for (let k = Math.max(0, Math.ceil((lo - z0) / step)); k < n && z0 + k * step < hi; k++) {
      const z = z0 + k * step + 1e-3;
      if (z < lo || z >= hi) continue;
      const x = a.x + ((z - a.z) * (b.x - a.x)) / (b.z - a.z);
      if (!(west[k] <= x)) west[k] = x;
      if (!(east[k] >= x)) east[k] = x;
    }
  }
  for (let k = 1; k < n; k++) if (Number.isNaN(west[k])) { west[k] = west[k - 1]; east[k] = east[k - 1]; }
  for (let k = n - 2; k >= 0; k--) if (Number.isNaN(west[k])) { west[k] = west[k + 1]; east[k] = east[k + 1]; }
  return { z0, step, n, west, east, z1 };
})();

function getIslandBoundsAtZ(z) {
  const f = (z - SHORE.z0) / SHORE.step;
  const k = Math.max(0, Math.min(SHORE.n - 2, Math.floor(f)));
  const t = Math.max(0, Math.min(1, f - k));
  return {
    westX: SHORE.west[k] + (SHORE.west[k + 1] - SHORE.west[k]) * t,
    eastX: SHORE.east[k] + (SHORE.east[k + 1] - SHORE.east[k]) * t
  };
}

const BROADWAY_LINE = toPts(GEO.broadway);
function getBroadwayX(z) {
  const L = BROADWAY_LINE;
  if (z <= L[0].z) return L[0].x;
  if (z >= L[L.length - 1].z) return L[L.length - 1].x;
  let lo = 0;
  let hi = L.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (L[mid].z <= z) lo = mid;
    else hi = mid;
  }
  const a = L[lo];
  const b = L[hi];
  return a.x + ((z - a.z) / Math.max(1e-6, b.z - a.z)) * (b.x - a.x);
}

const PIER_KINDS = [
  ['Pier 99', 'Pier 99', 'sanitation'],
  ['Pier 92', 'Pier 92 · Cruise Terminal', 'cruise'],
  ['Pier 90', 'Pier 90 · Cruise Terminal', 'cruise', { cruiseShip: true }],
  ['Pier 88', 'Pier 88 · Cruise Terminal', 'cruise'],
  ['Pier 86', 'Pier 86 · Intrepid Museum', 'intrepid', { isLandmarkPier: true }],
  ['Pier 84', 'Pier 84 · Hudson River Pk', 'park'],
  ['Pier 83', 'Pier 83 · Circle Line', 'ferryPier', { circleLine: true }],
  ['Pier 81', 'Pier 81 · World Yacht', 'ferryPier', { ferries: 2, ferryLen: 24 }],
  ['Pier 76', 'Pier 76 · Hudson Yards', 'shed', { roofParking: true }],
  ['Pier 66', 'Pier 66 · 26th St', 'park', { lightship: true }],
  ['Pier 64', 'Pier 64 · Hudson River Pk', 'park'],
  ['Pier 62', 'Pier 62 · Chelsea Piers', 'park'],
  ['Pier 61', 'Pier 61 · Chelsea Piers', 'chelsea'],
  ['Pier 60', 'Pier 60 · Chelsea Piers', 'chelsea', { sign: true }],
  ['Pier 59', 'Pier 59 · Chelsea Piers', 'chelsea', { golf: true }],
  ['Pier 57', 'Pier 57 · Rooftop Park', 'pier57'],
  ['Little Island', 'Little Island @ Pier 55', 'littleIsland'],
  ['Pier 45 at Hudson River Park', 'Pier 45 · Christopher St', 'park'],
  ['Pier 46', 'Pier 46 · Charles St', 'park'],
  ['Pier 40', 'Pier 40 · Houston St', 'pier40'],
  ['Pier 34', 'Pier 34 · Canal St', 'vent'],
  ['Pier 26', 'Pier 26 · Tribeca', 'park'],
  ['Pier 25', 'Pier 25 · Tribeca', 'fields'],
  ['Pier 15', 'Pier 15 · Seaport Esplanade', 'pier15'],
  ['Pier 11', 'Pier 11 · Wall St Ferry', 'ferryPier', { ferries: 2 }]
];
const WATERFRONT_PIERS = [];
for (const [osm, name, kind, extra] of PIER_KINDS) {
  const cands = GEO.piers.filter((p) => p.name === osm);
  if (!cands.length) continue;
  const p = cands.reduce((a, b) => (b.len * b.wid > a.len * a.wid ? b : a));
  const side = p.cx < getIslandBoundsAtZ(p.cz).westX + 200 ? 'west' : 'east';
  WATERFRONT_PIERS.push({ side, name, kind, cx: p.cx, cz: p.cz, z: p.cz, length: p.len, width: p.wid, angle: p.ang, ring: toPts(p.ring), ...(extra || {}) });
}

const islandPts = (k) => (GEO.islands[k] ? toPts(GEO.islands[k]) : []);
const ROOSEVELT_ISLAND_POLYGON = islandPts('roosevelt');
const GOVERNORS_ISLAND_POLYGON = islandPts('governors');
const RANDALLS_ISLAND_POLYGON = islandPts('randalls');
const LIBERTY_ISLAND_POLYGON = islandPts('liberty');
const ELLIS_ISLAND_POLYGON = islandPts('ellis');
const MILL_ROCK_POLYGON = islandPts('millRock');
const LIBERTY_STATUE_POS = { x: GEO.points.statueOfLiberty[0], z: GEO.points.statueOfLiberty[1] };
const biggestRing = (rings) => rings.reduce((a, r) => (r.length > a.length ? r : a), rings[0]);
const NJ_SHORELINE_POLYGON = toPts(GEO.boroughs.newJersey[0]);
const BROOKLYN_POLYGONS = GEO.boroughs.brooklyn.map(toPts);
const QUEENS_POLYGONS = GEO.boroughs.queens.map(toPts);
const BRONX_POLYGONS = GEO.boroughs.bronx.map(toPts);
const STATEN_ISLAND_POLYGON = toPts(biggestRing(GEO.boroughs.statenIsland));
const LONG_ISLAND_POLYGONS = [toPts(biggestRing(GEO.boroughs.brooklyn)), toPts(biggestRing(GEO.boroughs.queens))];
const BRONX_POLYGON = toPts(biggestRing(GEO.boroughs.bronx));
const UPPER_MANHATTAN_POLYGON = toPts(GEO.upperManhattan);
const WESTCHESTER_POLYGON = (() => {
  const B = BRONX_POLYGON;
  let minZ = Infinity;
  for (const p of B) minZ = Math.min(minZ, p.z);
  return [{ x: -3500, z: minZ + 400 }, { x: 9000, z: minZ + 900 }, { x: 9000, z: -60000 }, { x: -3500, z: -60000 }];
})();
const NASSAU_POLYGON = (() => {
  const Q = biggestRing(GEO.boroughs.queens);
  let maxX = -Infinity;
  for (let i = 0; i < Q.length; i += 2) maxX = Math.max(maxX, Q[i]);
  return [{ x: maxX - 300, z: -9000 }, { x: 60000, z: -9000 }, { x: 60000, z: 9000 }, { x: maxX - 300, z: 9000 }];
})();

function shoreCrossing(ax, az, ux, uz, fromT, toT, inside) {
  for (let t = fromT; t <= toT; t += 2) {
    const x = ax + ux * t;
    const z = az + uz * t;
    const b = getIslandBoundsAtZ(z);
    const on = x > b.westX && x < b.eastX;
    if (on !== inside) return t;
  }
  return toT;
}
function makeBridge(id, name, short, type, spec) {
  const g = GEO.bridges[id];
  const [ax, az] = g.a;
  const [ux, uz] = g.dir;
  const L = spec.length;
  const b = { x: ax + ux * L, z: az + uz * L };
  const tShore = shoreCrossing(ax, az, ux, uz, 0, L, true);
  const towers = spec.towers(tShore).map((t) => Math.round((t / L) * 10000) / 10000);
  return { id, name: 罪恶都市路名(name), short: 罪恶都市路名(short), type, a: { x: ax, z: az }, b, towers, ...spec.extra };
}
const EAST_RIVER_BRIDGES = [
  makeBridge('queensboro', 'Queensboro (59th St) Bridge', 'Queensboro Br', 'cantilever', {
    length: 1720,
    towers: (s) => [s - 60, s + 300, s + 480, s + 780],
    extra: { deckY: 41, towerH: 107, width: 27 }
  }),
  makeBridge('williamsburg', 'Williamsburg Bridge', 'Williamsburg Br', 'suspension', {
    length: 2040,
    towers: (s) => [s + 30, s + 30 + 488],
    extra: { deckY: 41, towerH: 102, width: 36, sideSpan: 182, anchorage: [34, 10] }
  }),
  makeBridge('manhattan', 'Manhattan Bridge', 'Manhattan Br', 'suspension', {
    length: 1700,
    towers: (s) => [s + 25, s + 25 + 448],
    extra: { deckY: 41, towerH: 98, width: 37, sideSpan: 220, anchorage: [34, 10] }
  }),
  makeBridge('brooklyn', 'Brooklyn Bridge', 'Brooklyn Br', 'brooklyn', {
    length: 1480,
    towers: (s) => [s + 20, s + 20 + 486],
    extra: { deckY: 38, towerH: 84, width: 26, sideSpan: 284, anchorage: [40, 14] }
  })
];

function outerBridge(id, name, short, type, tA, tB, backA, backB, extra) {
  const dx = tB[0] - tA[0];
  const dz = tB[1] - tA[1];
  const span = Math.hypot(dx, dz);
  const ux = dx / span;
  const uz = dz / span;
  const L = backA + span + backB;
  return {
    id, name: 罪恶都市路名(name), short: 罪恶都市路名(short), type,
    a: { x: tA[0] - ux * backA, z: tA[1] - uz * backA },
    b: { x: tB[0] + ux * backB, z: tB[1] + uz * backB },
    towers: [backA / L, (backA + span) / L],
    ...extra
  };
}
const GP = GEO.points;
const OUTER_BRIDGES = [
  outerBridge('gwb', 'George Washington Bridge', 'G. Washington Br', 'gwb', GP.gwbManhattanTower, GP.gwbNJTower, 600, 260,
    { deckY: 65, towerH: 184, width: 36, sideSpan: [186, 198], anchorage: [44, 14] }),
  outerBridge('verrazzano', 'Verrazzano-Narrows Bridge', 'Verrazzano Br', 'verrazzano', GP.verrazzanoStatenTower, GP.verrazzanoBrooklynTower, 450, 450,
    { deckY: 69, towerH: 211, width: 31, sideSpan: [370, 370], anchorage: [46, 12] })
];

const MAJOR_STREETS = new Set([125, 116, 110, 96, 86, 79, 72, 66, 59, 57, 42, 34, 23, 14]);
const CP_TRANSVERSES = new Set([97, 86, 79, 65]);
const STREET_SUFFIX = {
  125: ' (Vice City North)', 110: ' (Greenbelt N)', 59: ' (Greenbelt South)', 42: ' (Lumina Sq · Vice City Central)',
  34: ' (Vice City Tower)', 23: ' (Vice Beach Exchange)', 14: ' (Union Square)', 8: ' (St Marks Pl)', 4: ' (Greenbelt Square)'
};
const ALL_STREETS = [];
for (const s of GEO.streets) {
  if (s.n > 130) continue;
  const runs = s.segs.filter((g) => g[1] - g[0] > 30);
  if (!runs.length) continue;
  const westX = Math.min(...runs.map((g) => g[0]));
  const eastX = Math.max(...runs.map((g) => g[1]));
  const main = runs.reduce((m, g) => (g[1] - g[0] > m[1] - m[0] ? g : m), runs[0]);
  ALL_STREETS.push({
    number: s.n,
    name: 罪恶都市路名(`${ordinal(s.n)} St${STREET_SUFFIX[s.n] || ''}`),
    short: 罪恶都市路名(`${ordinal(s.n)} St`),
    z: s.z,
    isMajor: MAJOR_STREETS.has(s.n),
    isTransverse: CP_TRANSVERSES.has(s.n),
    dir: MAJOR_STREETS.has(s.n) ? 0 : main[2],
    width: main[3],
    westX,
    eastX,
    runs,
    splitByCentralPark: s.z > CENTRAL_PARK_BOUNDS.minZ && s.z < CENTRAL_PARK_BOUNDS.maxZ
  });
}
ALL_STREETS.sort((a, b) => a.z - b.z);

const ROADS = GEO.roads.map(([name, w, dir, lanes, hw, flat]) => ({ name: 道路名称映射(prettyName(name)), raw: name, w, dir, lanes, highway: !!hw, pts: toPts(flat) }));
const LOWER_MANHATTAN_NAMES = [
  ['E  HOUSTON ST', 'Houston St (SoHo / East Village)', 'Houston St', true], ['BLEECKER ST', 'Bleecker St (Greenwich Village)', 'Bleecker St'],
  ['PRINCE ST', 'Prince St (SoHo)', 'Prince St'], ['SPRING ST', 'Spring St (SoHo)', 'Spring St'], ['DELANCEY ST', 'Delancey St (Williamsburg Br)', 'Delancey St', true],
  ['BROOME ST', 'Broome St (SoHo / Lower East Side)', 'Broome St'], ['GRAND ST', 'Grand St (SoHo / Lower East Side)', 'Grand St', true],
  ['CANAL ST', 'Canal St (Chinatown / Tribeca)', 'Canal St', true], ['HESTER ST', 'Hester St (Chinatown / LES)', 'Hester St'],
  ['WORTH ST', 'Worth St (Civic Center)', 'Worth St', true], ['CHAMBERS ST', 'Chambers St (City Hall / Brooklyn Br)', 'Chambers St', true],
  ['VESEY ST', 'Vesey St (One World Trade Center)', 'Vesey St', true], ['FULTON ST', 'Fulton St (Fulton Center / Seaport)', 'Fulton St', true],
  ['JOHN ST', 'John St', 'John St'], ['MAIDEN LN', 'Maiden Ln', 'Maiden Ln'], ['LIBERTY ST', 'Liberty St (Brookfield / Fed Reserve)', 'Liberty St', true],
  ['PINE ST', 'Pine St (Financial District)', 'Pine St'], ['WALL ST', 'Wall St (New York Stock Exchange)', 'Wall St', true],
  ['RECTOR ST', 'Rector St', 'Rector St'], ['BEAVER ST', 'Beaver St (Bowling Green)', 'Beaver St'],
  ['BATTERY PL', 'Battery Pl (Battery Park)', 'Battery Pl', true], ['STATE ST', 'State St (Battery Park)', 'State St']
];
for (const [raw, name, short, isMajor] of LOWER_MANHATTAN_NAMES) {
  const rs = ROADS.filter((r) => r.raw === raw);
  if (!rs.length) continue;
  let n = 0, sz = 0, x0 = Infinity, x1 = -Infinity;
  for (const r of rs) for (const p of r.pts) { n++; sz += p.z; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); }
  ALL_STREETS.push({ number: null, name: 罪恶都市路名(name), short: 罪恶都市路名(short), z: Math.round(sz / n), isMajor: !!isMajor, dir: isMajor ? 0 : 1, westX: Math.round(x0), eastX: Math.round(x1), splitByCentralPark: false, roads: rs });
}

const ROAD_CELL = 64;
const ROAD_GRID = new Map();
for (const r of ROADS) {
  for (let i = 0; i + 1 < r.pts.length; i++) {
    const a = r.pts[i];
    const b = r.pts[i + 1];
    const seg = { r, ax: a.x, az: a.z, bx: b.x, bz: b.z };
    const ix0 = Math.floor(Math.min(a.x, b.x) / ROAD_CELL), ix1 = Math.floor(Math.max(a.x, b.x) / ROAD_CELL);
    const iz0 = Math.floor(Math.min(a.z, b.z) / ROAD_CELL), iz1 = Math.floor(Math.max(a.z, b.z) / ROAD_CELL);
    for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
      const k = ix * 100000 + iz;
      if (!ROAD_GRID.has(k)) ROAD_GRID.set(k, []);
      ROAD_GRID.get(k).push(seg);
    }
  }
}
function nearestRoads(x, z, radius = 60) {
  const best = new Map();
  const ix0 = Math.floor((x - radius) / ROAD_CELL), ix1 = Math.floor((x + radius) / ROAD_CELL);
  const iz0 = Math.floor((z - radius) / ROAD_CELL), iz1 = Math.floor((z + radius) / ROAD_CELL);
  for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
    const list = ROAD_GRID.get(ix * 100000 + iz);
    if (!list) continue;
    for (const s of list) {
      const dx = s.bx - s.ax, dz = s.bz - s.az;
      const L2 = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2));
      const d = Math.hypot(s.ax + t * dx - x, s.az + t * dz - z);
      if (d > radius) continue;
      const prev = best.get(s.r.name);
      if (!prev || d < prev.dist) best.set(s.r.name, { road: s.r, dist: d, horizontal: Math.abs(dx) > Math.abs(dz) });
    }
  }
  return [...best.values()].sort((a, b) => a.dist - b.dist);
}

const BLOCKS = GEO.blocks.map(([flat, rects, park, parkName, isRect, frames], id) => {
  const poly = toPts(flat);
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, a = 0, cx = 0, cz = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const p = poly[i], q = poly[j];
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
    const c = q.x * p.z - p.x * q.z;
    a += c; cx += (q.x + p.x) * c; cz += (q.z + p.z) * c;
  }
  a *= 0.5;
  const area = Math.abs(a);
  return {
    id, poly, rects, frames: frames || null, park, parkName, rect: !!isRect, area,
    minX, maxX, minZ, maxZ,
    cx: a ? cx / (6 * a) : (minX + maxX) / 2,
    cz: a ? cz / (6 * a) : (minZ + maxZ) / 2,
    median: /Malls?$/.test(parkName) || Math.min(maxX - minX, maxZ - minZ) < 9
  };
});
const BLOCK_CELL = 64;
const BLOCK_GRID = new Map();
for (const b of BLOCKS) {
  for (let ix = Math.floor(b.minX / BLOCK_CELL); ix <= Math.floor(b.maxX / BLOCK_CELL); ix++) {
    for (let iz = Math.floor(b.minZ / BLOCK_CELL); iz <= Math.floor(b.maxZ / BLOCK_CELL); iz++) {
      const k = ix * 100000 + iz;
      if (!BLOCK_GRID.has(k)) BLOCK_GRID.set(k, []);
      BLOCK_GRID.get(k).push(b);
    }
  }
}
function blockAt(x, z) {
  const list = BLOCK_GRID.get(Math.floor(x / BLOCK_CELL) * 100000 + Math.floor(z / BLOCK_CELL));
  if (!list) return null;
  for (const b of list) {
    if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
    if (b.rect || pointInPolygon(b.poly, x, z)) return b;
  }
  return null;
}

const Z = (n) => streetZ(n);
const XA = (id) => avenueX(id);
const HOUSTON_Z = 3376; 
const CANAL_Z = 4169;
const CHAMBERS_Z = 4859;
function districtAt(x, z) {
  const cp = CENTRAL_PARK_BOUNDS;
  if (x > cp.minX && x < cp.maxX && z > cp.minZ && z < cp.maxZ) return 'central_park';
  if (z < Z(110)) {
    if (x < XA('manhattan') - 30) return 'morningside';
    if (x > XA('5') + 10) return 'east_harlem';
    return 'harlem';
  }
  if (z < Z(96) && x > XA('5') + 10) return 'east_harlem';
  if (z < Z(59)) return x < cp.minX ? 'uws' : 'ues';
  if (z < Z(34)) {
    if (x < XA('8') - 20) return z > Z(42) && x < XA('10') - 20 ? 'hudson_yards' : 'hells_kitchen';
    if (x > XA('3') + 20) return 'turtle_bay';
    if (z < Z(56) && x < XA('lex')) return 'billionaires_row';
    if (z > Z(42) && x < XA('6')) return 'garment';
    if (z > Z(38) && x > XA('madison')) return 'murray_hill';
    return 'midtown';
  }
  if (z < Z(14)) {
    if (x < XA('10') - 20) return z < Z(28) ? 'hudson_yards' : 'west_chelsea';
    if (x < XA('6')) return 'chelsea';
    if (x < XA('park') + 20) return z < Z(26) ? 'nomad' : 'flatiron';
    if (x > XA('1') + 20) return 'stuy_town';
    return z < Z(23) ? 'murray_hill' : 'gramercy';
  }
  if (z < HOUSTON_Z) {
    if (x > XA('3') - 10) return 'east_village';
    if (x < XA('7') - 300) return 'west_village';
    if (x < XA('5') - 120) return 'west_village';
    return 'village';
  }
  if (z < CANAL_Z) {
    if (x > 760) return 'lower_east_side';
    if (x > 380) return 'little_italy';
    if (x < -420) return 'hudson_square';
    return 'soho';
  }
  if (x < -380 && z > CHAMBERS_Z - 200) return 'battery_park_city';
  if (z < CHAMBERS_Z) {
    if (x > 900) return 'lower_east_side';
    if (x > 300) return 'chinatown';
    return 'tribeca';
  }
  if (z < 5250 && x > 250 && x < 900) return 'civic_center';
  return 'fidi';
}
for (const b of BLOCKS) b.district = districtAt(b.cx, b.cz);

const LANDMARK_SITES = GEO.landmarks;
const owtc = LANDMARK_SITES['One World Trade Center'];
const TELEPORT_LOCATIONS = {
  empire: { x: avenueX('5') + 3.6, z: streetZ(36), heading: 0 },
  timessq: { x: avenueX('7') + 3.6, z: streetZ(46), heading: 0 },
  chrysler: { x: avenueX('lex') + 3.6, z: streetZ(40), heading: Math.PI },
  grandcentral: { x: avenueX('park') - 8.0, z: streetZ(40), heading: Math.PI },
  bryant: { x: avenueX('6') + 3.6, z: streetZ(41), heading: Math.PI * 0.5 },
  flatiron: { x: avenueX('5') + 3.6, z: streetZ(25), heading: 0 },
  centralpark: { x: avenueX('6') + 3.6, z: streetZ(57), heading: Math.PI },
  henge: { x: (avenueX('madison') + avenueX('park')) * 0.5, z: streetZ(34) - 3.6, heading: -Math.PI * 0.5 },
  owtc: { x: -305.7, z: 5210, heading: Math.atan2(owtc.x + 305.7, owtc.z - 5210) }
};
const site = (name, fallback) => LANDMARK_SITES[name] || fallback;
const NYC_LANDMARKS = [
  ['esb', 'Empire State Building', 'Empire State', 'Empire State Building', 'Midtown South'],
  ['chrysler', 'Chrysler Building', 'Chrysler Bldg', 'Chrysler Building', 'Midtown East'],
  ['gct', 'Grand Central & MetLife', 'Grand Central', 'Grand Central Terminal', 'Midtown East'],
  ['vanderbilt', 'One Vanderbilt', 'One Vanderbilt', 'One Vanderbilt', 'Midtown'],
  ['timessquare', 'One Times Square & Duffy Sq', 'Times Square', 'One Times Square', 'Theater District'],
  ['bryantpark', 'Bryant Park & NYPL', 'Bryant Park', 'Stephen A. Schwarzman Building', 'Midtown'],
  ['rockefeller', 'Rockefeller Center (30 Rock)', '30 Rock', '30 Rockefeller Plaza', 'Midtown'],
  ['citigroup', 'Citigroup Center', 'Citigroup Ctr', 'Citigroup Center', 'Midtown East'],
  ['seagram', 'Seagram Building & Plaza', 'Seagram Bldg', 'Seagram Building', 'Midtown East'],
  ['flatiron', 'Flatiron Building', 'Flatiron Bldg', 'Flatiron Building', 'Flatiron District'],
  ['owtc', 'One World Trade Center', 'One WTC', 'One World Trade Center', 'Financial District'],
  ['wallst', 'Wall Street & NYSE', 'Wall Street', 'New York Stock Exchange', 'Financial District']
].map(([id, name, short, osm, district]) => {
  const s = site(osm, { x: 0, z: 0 });
  return { id, name: 罪恶都市地名(name), short: 罪恶都市地名(short), x: s.x, z: s.z, district: 罪恶都市地名(district) };
});
NYC_LANDMARKS.push(
  { id: 'centralpark', name: 罪恶都市地名('Central Park & The Lake'), short: 罪恶都市地名('Central Park'), x: -560, z: -2630, district: 'North Vice City' },
  { id: 'brooklynbr', name: 罪恶都市地名('Brooklyn Bridge'), short: 罪恶都市地名('Brooklyn Bridge'), x: EAST_RIVER_BRIDGES[3].a.x + 700, z: EAST_RIVER_BRIDGES[3].a.z + 200, district: 'Vice City Bay' },
  { id: 'queensborobr', name: 罪恶都市地名('Queensboro 59th St Bridge'), short: 罪恶都市地名('59th St Bridge'), x: 1500, z: -1410, district: 'Leonida Keys' }
);

const ISLAND_BOUNDS = (() => {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of MANHATTAN_COASTLINE) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
  }
  return { minX, maxX, minZ, maxZ, sidewalkHeight: 0.22, waterLevel: -2.2 };
})();

function getBlockBounds(col, row) {
  const westAve = AVENUES[col];
  const eastAve = AVENUES[col + 1];
  const northSt = STREETS[row];
  const southSt = STREETS[row + 1];
  const minX = westAve.x + westAve.width * 0.5 + westAve.sidewalk;
  const maxX = eastAve.x - eastAve.width * 0.5 - eastAve.sidewalk;
  const minZ = northSt.z + northSt.width * 0.5 + northSt.sidewalk;
  const maxZ = southSt.z - southSt.width * 0.5 - southSt.sidewalk;
  return {
    col, row, minX, maxX, minZ, maxZ,
    cx: (minX + maxX) * 0.5,
    cz: (minZ + maxZ) * 0.5,
    width: maxX - minX,
    depth: maxZ - minZ,
    sidewalkMinX: westAve.x + westAve.width * 0.5,
    sidewalkMaxX: eastAve.x - eastAve.width * 0.5,
    sidewalkMinZ: northSt.z + northSt.width * 0.5,
    sidewalkMaxZ: southSt.z - southSt.width * 0.5
  };
}

function getLocationLabel(x, z) {
  for (const lm of NYC_LANDMARKS) {
    if (Math.hypot(x - lm.x, z - lm.z) < 80) {
      const near = nearestRoads(x, z, 120);
      const ave = near.find((r) => !r.horizontal);
      const st = near.find((r) => r.horizontal);
      return `${罪恶都市地名(lm.name)}${ave && st ? ` · ${ave.road.name} & ${st.road.name}` : ''}`;
    }
  }
  const cp = CENTRAL_PARK_BOUNDS;
  if (x > cp.minX && x < cp.maxX && z > cp.minZ && z < cp.maxZ) {
    const st = ALL_STREETS.reduce((a, s) => (s.number && Math.abs(s.z - z) < Math.abs(a.z - z) ? s : a), ALL_STREETS[0]);
    return 罪恶都市标签(`Central Park · ${取文本('位置.附近')} ${st.short}`);
  }
  const shore = getIslandBoundsAtZ(z);
  const near = nearestRoads(x, z, 160);
  const ave = near.find((r) => !r.horizontal);
  const st = near.find((r) => r.horizontal);
  if (z > CUT_Z && (x < shore.westX + 30 || x > shore.eastX - 30)) {
    return 罪恶都市标签(`${x < (shore.westX + shore.eastX) / 2 ? 'Hudson River' : 'East River'} Waterfront${st ? ` · ${取文本('位置.附近')} ${st.road.name}` : ''}`);
  }
  if (ave && st) return `${ave.road.name} & ${st.road.name}`;
  if (near.length) return near[0].road.name;
  return 罪恶都市地名('New York Harbor');
}

const OLD_AVE_X = [[-620, -1960], [-545, -1683], [-475, -1408], [-403, -1134], [-330, -860], [-220, -585], [-110, -310], [0, 0],
  [110, 311], [220, 467], [330, 622], [416, 838], [494, 1067], [560, 1284], [609, 1507], [648, 1734]];
const OLD_ST_Z = [[-1566, 125], [-1296, 110], [-1044, 96], [-864, 86], [-738, 79], [-612, 72], [-378, 59], [-360, 58], [-315, 56],
  [-270, 53], [-225, 50], [-180, 48], [-135, 46], [-90, 45], [-45, 43], [0, 42], [45, 40], [90, 38], [135, 36], [180, 34], [225, 31],
  [270, 28], [315, 26], [360, 23], [402, 20], [440, 18], [483, 16], [529, 14], [575, 11], [623, 8], [671, 4], [722, 1]]
  .map(([oz, n]) => [oz, streetZ(n)]).concat([[778, 3376], [974, 4169], [1148, 4859], [1252, 5291], [1356, 5703], [1432, 6119], [1480, 6510]]);
function oldAxis(table, v, keepWithin = 20, rowScale = 1) {
  let best = null;
  for (const [o, r] of table) if (!best || Math.abs(v - o) < Math.abs(v - best[0])) best = [o, r];
  if (Math.abs(v - best[0]) < keepWithin) return best[1] + (v - best[0]) * rowScale;
  for (let i = 0; i + 1 < table.length; i++) {
    const [a0, b0] = table[i];
    const [a1, b1] = table[i + 1];
    if (v >= a0 && v <= a1) return b0 + ((v - a0) / (a1 - a0)) * (b1 - b0);
  }
  const [a0, b0] = v < table[0][0] ? table[0] : table[table.length - 2];
  const [a1, b1] = v < table[0][0] ? table[1] : table[table.length - 1];
  return b0 + ((v - a0) / (a1 - a0)) * (b1 - b0);
}
const fromOldFrame = (x, z) => ({ x: oldAxis(OLD_AVE_X, x, 20, 0.6), z: oldAxis(OLD_ST_Z, z, 14, 0.68) });

function isTypingInField(e) {
  return e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT');
}

const SIGNAL_TIMING = { cycle: 60, avenueAmber: 26, avenueRed: 30, streetAmber: 56, walk: 7 };

function signalPhase(time, isAvenue) {
  const { cycle, avenueAmber, avenueRed, streetAmber } = SIGNAL_TIMING;
  const t = ((time % cycle) + cycle) % cycle;
  if (isAvenue) return t < avenueAmber ? 'green' : t < avenueRed ? 'amber' : 'red';
  return t < avenueRed ? 'red' : t < streetAmber ? 'green' : 'amber';
}

function walkSignal(time, isAvenue) {
  const { cycle, avenueRed, walk } = SIGNAL_TIMING;
  const t = (((time - (isAvenue ? 0 : avenueRed)) % cycle) + cycle) % cycle;
  return t < walk;
}

export {
  AVENUES,
  ALL_AVENUES,
  CENTRAL_PARK_BOUNDS,
  getIslandBoundsAtZ,
  MANHATTAN_COASTLINE,
  getBroadwayX,
  BROADWAY_LINE,
  WATERFRONT_PIERS,
  ROOSEVELT_ISLAND_POLYGON,
  GOVERNORS_ISLAND_POLYGON,
  NJ_SHORELINE_POLYGON,
  LONG_ISLAND_POLYGONS,
  BROOKLYN_POLYGONS,
  QUEENS_POLYGONS,
  BRONX_POLYGONS,
  WESTCHESTER_POLYGON,
  NASSAU_POLYGON,
  UPPER_MANHATTAN_POLYGON,
  BRONX_POLYGON,
  STATEN_ISLAND_POLYGON,
  RANDALLS_ISLAND_POLYGON,
  LIBERTY_ISLAND_POLYGON,
  LIBERTY_STATUE_POS,
  ELLIS_ISLAND_POLYGON,
  MILL_ROCK_POLYGON,
  EAST_RIVER_BRIDGES,
  OUTER_BRIDGES,
  STREETS,
  ALL_STREETS,
  ROADS,
  NYC_LANDMARKS,
  LANDMARK_SITES,
  TELEPORT_LOCATIONS,
  ISLAND_BOUNDS,
  BLOCKS,
  CUT_Z,
  SIGNAL_TIMING,
  streetZ,
  avenueX,
  districtAt,
  blockAt,
  nearestRoads,
  getBlockBounds,
  getLocationLabel,
  fromOldFrame,
  isTypingInField,
  signalPhase,
  walkSignal
};

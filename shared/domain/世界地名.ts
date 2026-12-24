export const 世界地名表: Readonly<Record<string, string>> = Object.freeze({
  'Vice City Tower': 'Vice City Tower',
  'Ocean Drive Tower': 'Ocean Drive Tower',
  'Empire State Building': 'Vice City Tower',
  'Empire State': 'Vice City Tower',
  'Chrysler Building': 'Ocean Drive Tower',
  'Chrysler': 'Ocean Drive Tower',
  'Chrysler Bldg': 'Ocean Drive Tower',
  'MetLife Building': 'Palms Tower',
  'MetLife Bldg': 'Palms Tower',
  'MetLife': 'Palms Tower',
  'Grand Central & MetLife': 'Vice City Central & Palms',
  'Grand Central': 'Vice City Central',
  'Grand Central Terminal': 'Vice City Central Terminal',
  'One Vanderbilt': 'One Vice City',
  'One Times Square & Duffy Sq': 'Ocean Drive & Lumina Square',
  'Times Square': 'Lumina Square',
  'Times Sq': 'Lumina Sq',
  'One Times Square': 'Lumina Plaza Tower',
  'Bryant Park & NYPL': 'Vice Beach Park & Library',
  'Bryant Park': 'Vice Beach Park',
  'Stephen A. Schwarzman Building': 'Vice City Public Library',
  'Rockefeller Center (30 Rock)': 'Palms Entertainment District',
  '30 Rock': 'Palms Tower',
  '30 Rockefeller Plaza': 'Palms Tower',
  'Citigroup Center': 'BuckMe Tower',
  'Citigroup Ctr': 'BuckMe Tower',
  'Seagram Building & Plaza': 'Ocean Drive Plaza',
  'Seagram Bldg': 'Ocean Drive Plaza',
  'Seagram Building': 'Ocean Drive Plaza',
  'Flatiron Building': 'Vice Beach Exchange',
  'Flatiron Bldg': 'Vice Beach Exchange',
  'One World Trade Center': 'Port Gellhorn Tower',
  'One WTC': 'Port Gellhorn Tower',
  'Wall Street & NYSE': 'Vice City Exchange',
  'Wall Street': 'Exchange Street',
  'New York Stock Exchange': 'Vice City Stock Exchange',
  'Central Park & The Lake': 'Vice City Greenbelt & Lake',
  'Central Park': 'Vice City Greenbelt',
  'Brooklyn Bridge': 'Vice City Causeway',
  'Queensboro 59th St Bridge': 'Leonida Keys Bridge',
  '59th St Bridge': 'Leonida Keys Bridge',
  'Hudson River': 'Vice City Bay',
  'East River': 'Atlantic Ocean',
  'New York Harbor': 'Vice City Harbor',
  'New York': 'Vice City',
  'Midtown South': 'Downtown South',
  'Midtown East': 'Downtown East',
  'Midtown': 'Downtown',
  'Midtown Skyline': 'Downtown Skyline',
  'Theater District': 'Lumina District',
  'Financial District': 'Port Gellhorn Financial District',
  'Civic Center': 'Vice City Civic Center',
  'Chinatown': 'Little Havana',
  'Greenwich Village': 'Vice Beach Village',
  'SoHo': 'South Vice Beach',
  'Lower East Side': 'South Leonida',
  'East Village': 'Vice Beach Village',
  'Harlem': 'North Vice City',
  'Tribeca': 'Vice Beach Marina',
  'Battery Park': 'Port Gellhorn Park',
  'Flatiron District': 'Vice Beach Exchange District',
  'Uptown': 'North Vice City',
  'East River Waterfront': 'Atlantic Ocean Waterfront',
  'Vice City Bay Waterfront': 'Vice City Bay Waterfront',
  'Staten Island': 'Port Gellhorn Isle',
  'Staten Island Ferry': 'Port Gellhorn Ferry',
  'Chelsea Piers': 'Vice Beach Piers',
  'Queens': 'Leonida Keys',
  'Bronx': 'North Leonida',
  'Brooklyn': 'Vice Beach',
  'Manhattan': 'Leonida',
  'NYC': 'VC',
  'NYPL': 'VC Library',
  'NY1': 'VC1',
  'NY Times': 'VC Times',
  'NASDAQ': 'Lumina Exchange',
  'NYSE': 'VC Exchange',
  'TKTS': 'Lumina Tickets',
  'Gotham': 'Vice',
  'Broadway': 'Lumina Drive'
});

const 序数 = (n: number): string => {
  const 尾 = ['th', 'st', 'nd', 'rd'];
  const 百 = n % 100;
  return n + (尾[(百 - 20) % 10] || 尾[百] || 尾[0]);
};

const 横街编号名表 = Object.freeze({
  4: 'Sunset St',
  8: 'Alton St',
  14: 'Lantana St',
  23: 'Palmetto St',
  28: 'Heron St',
  34: 'Coconut St',
  38: 'Sailfish St',
  42: 'Biscayne St',
  44: 'Calusa St',
  45: 'Dorado St',
  48: 'Snapper St',
  53: 'Grouper St',
  57: 'Sundown St',
  59: 'Marlin St',
  65: 'Tropic St',
  66: 'Tarpon St',
  72: 'Manatee St',
  79: 'Egret St',
  86: 'Osprey St',
  96: 'Pelican St',
  97: 'Sandpiper St',
  110: 'Hibiscus St',
  116: 'Banyan St',
  125: 'Northgate St'
});

const 大道编号名表 = Object.freeze({
  1: 'Coral Ave',
  2: 'Bayshore Ave',
  3: 'Marisol Ave',
  4: 'Keylime Ave',
  5: 'Ocean Drive',
  6: 'Sabal Ave',
  7: 'Banyan Ave',
  8: 'Calusa Ave',
  9: 'Marina Ave',
  10: 'Cruise Ave',
  11: 'Port Ave',
  12: 'Tidewater Ave'
});

const 命名道路表 = Object.freeze({
  'Lumina Drive': 'Lumina Drive',
  'Old Broadway': 'Old Lumina Drive',
  'East Broadway': 'East Lumina Drive',
  'West Broadway': 'West Lumina Drive',
  'Bowery': 'Havana Row',
  'Park Ave': 'Palms Ave',
  'Park Ave S': 'Palms Ave S',
  'Lexington Ave': 'Leonora Ave',
  'Lexington': 'Leonora',
  'Madison Ave': 'Magnolia Ave',
  'Madison': 'Magnolia',
  'Amsterdam Ave': 'Alhambra Ave',
  'Columbus Ave': 'Columbian Ave',
  'Manhattan Ave': 'Leonida Ave',
  'Lenox Ave': 'Leonarda Ave',
  'Malcolm X Blvd': 'Meridian Blvd',
  'Frederick Douglass Blvd': 'Freedom Blvd',
  'Adam Clayton Powell Jr Blvd': 'Powell Blvd',
  'St Nicholas Ave': 'St Lucia Ave',
  'Riverside Dr': 'Vice Bay Dr',
  'Riverside Dr E': 'Vice Bay Dr E',
  'West End Ave': 'Gellhorn Ave',
  'W  End Ave': 'Gellhorn Ave',
  'York Ave': 'Causeway Ave',
  'East End Ave': 'Eastpoint Ave',
  'Vanderbilt Ave': 'Vandalia Ave',
  'University Pl': 'Academy Pl',
  'Irving Pl': 'Fitzgerald Pl',
  'Pleasant Ave': 'Palmetto Ave',
  'Central Park W': 'Greenbelt W',
  'Central Park S': 'Greenbelt S',
  'Central Park E': 'Greenbelt E',
  'Central Park N': 'Greenbelt N',
  'FDR Drive': 'East Coast Drive',
  'Franklin D Roosevelt Dr': 'East Coast Drive',
  'West Side Hwy': 'West Coast Hwy',
  'Henry Hudson Pkwy': 'Bay Coast Pkwy',
  'Hudson': 'Bayfront',
  'Hudson St': 'Bayfront St',
  'Hudson Blvd W': 'Bayfront Blvd W',
  'Hudson Yards': 'Bay Terrace',
  'Wall St': 'Exchange St',
  'Battery Pl': 'Gellhorn Pl',
  'Battery Park Underpass': 'Port Gellhorn Underpass',
  'Battery Underpass': 'Port Gellhorn Pass',
  'Madison Square Park': 'Magnolia Square Park',
  'John V. Lindsay East River Park': 'Lindsay Atlantic Park',
  'Wall Street & NYSE': 'Vice City Exchange',
  '12th Ave / West Side Hwy (NY 9A)': 'Tidewater Ave / West Coast Hwy (Leonida 9A)'
});

const 桥梁表 = Object.freeze({
  'Queensboro (59th St) Bridge': 'Leonida Keys Bridge',
  'Queensboro Br': 'Leonida Keys Br',
  'Queensboro Bridge': 'Leonida Keys Bridge',
  'Williamsburg Bridge': 'Amber Sound Bridge',
  'Williamsburg Br': 'Amber Sound Br',
  'Manhattan Bridge': 'Lumina Bridge',
  'Manhattan Br': 'Lumina Br',
  'Brooklyn Bridge': 'Vice City Causeway',
  'Brooklyn Br': 'Causeway Br',
  'George Washington Bridge': 'Leonida Gate Bridge',
  'G. Washington Br': 'Leonida Gate Br',
  'Verrazzano-Narrows Bridge': 'Gellhorn Narrows Bridge',
  'Verrazzano Br': 'Gellhorn Narrows Br'
});

const 大道条目 = Object.freeze(Object.fromEntries(
  Object.entries(大道编号名表).flatMap(([编号, 名]) => [[`${序数(+编号)} Ave`, 名], [`${编号} Ave`, 名]])
));

const 横街条目 = Object.freeze(Object.fromEntries(
  Object.entries(横街编号名表).flatMap(([编号, 名]) => [[`${序数(+编号)} St`, 名], [`${编号} St`, 名]])
));

export const 世界道路表: Readonly<Record<string, string>> = Object.freeze({
  ...大道条目,
  ...横街条目,
  ...命名道路表,
  ...桥梁表,
  'Ave of the Americas': 'Sabal Ave'
});

const 街道池 = Object.freeze([
  'Coral', 'Biscayne', 'Palmetto', 'Hibiscus', 'Manatee', 'Pelican', 'Osprey', 'Egret',
  'Tarpon', 'Marlin', 'Grouper', 'Snapper', 'Dorado', 'Sailfish', 'Heron', 'Banyan',
  'Sabal', 'Marisol', 'Causeway', 'Tidewater', 'Lantana', 'Seagrape', 'Baywood', 'Oceanview',
  'Gulfstream', 'Lagoon', 'Sandpiper', 'Cypress', 'Alton', 'Calusa', 'Sundown', 'Coconut'
]);

const 大道池 = Object.freeze([
  'Coral', 'Bayshore', 'Marisol', 'Keylime', 'Sabal', 'Banyan', 'Calusa', 'Tidewater',
  'Mangrove', 'Causeway', 'Harborview', 'Lumina', 'Palmetto', 'Sandpiper', 'Gulfstream'
]);

function 编号横街名(n: number): string {
  return (横街编号名表 as Record<number, string>)[n] || `${街道池[((n % 街道池.length) + 街道池.length) % 街道池.length]} St`;
}

function 编号大道名(n: number): string {
  return (大道编号名表 as Record<number, string>)[n] || `${大道池[((n % 大道池.length) + 大道池.length) % 大道池.length]} Ave`;
}

function 编号替换(text: string): string {
  return text
    .replace(/(\d{1,3})\s*(?:ST|ND|RD|TH)\s+AVE(?:NUE)?\b/gi, (_, n) => 编号大道名(+n))
    .replace(/(\d{1,3})\s+AVE(?:NUE)?\b/gi, (_, n) => 编号大道名(+n))
    .replace(/(\d{1,3})\s*(?:ST|ND|RD|TH)\s+ST\b/gi, (_, n) => 编号横街名(+n))
    .replace(/(\d{1,3})\s+ST\b/gi, (_, n) => 编号横街名(+n));
}

const 转义 = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function 建映射(...表集: Readonly<Record<string, string>>[]) {
  const 映射 = new Map<string, string>();
  for (const 表 of 表集) {
    for (const [键, 值] of Object.entries(表)) {
      const 小写 = 键.toLowerCase();
      if (!映射.has(小写)) 映射.set(小写, 值);
    }
  }
  return 映射;
}

function 建正则(映射: Map<string, string>): RegExp {
  const 键 = [...映射.keys()].sort((a, b) => b.length - a.length);
  return new RegExp(`(?<![A-Za-z0-9])(?:${键.map(转义).join('|')})(?![A-Za-z0-9])`, 'gi');
}

const 地名映射 = 建映射(世界地名表);
const 地名正则 = 建正则(地名映射);
const 路名映射 = 建映射(世界地名表, 世界道路表);
const 路名正则 = 建正则(路名映射);

function 替换(映射: Map<string, string>, 正则: RegExp, label: string): string {
  return String(label).replace(正则, (命中) => 映射.get(命中.toLowerCase()) ?? 命中);
}

export function 世界地名(name: string): string {
  return 世界地名表[name] || name;
}

export function 世界标签(label: string): string {
  return 替换(地名映射, 地名正则, label);
}

export function 世界路名(name: string): string {
  return 编号替换(替换(路名映射, 路名正则, name));
}

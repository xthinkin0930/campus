/**
 * 建筑数据：将 JSON 中的扁平坐标规范化为触发器使用的 `zone` 结构。
 * 支持两种数据源：
 * 1) `{ worldWidth, worldHeight, buildings: [...] }`
 * 2) 纯数组（无世界尺寸时需另传宽高，此处仅处理对象格式）
 */

/**
 * @typedef {{ id: string; name: string; description: string; purpose?: string; x: number; y: number; width: number; height: number }} BuildingJsonFlat
 * @typedef {{ id: string; name: string; description: string; purpose?: string; zone: { x: number; y: number; width: number; height: number }}} BuildingRecord
 */

/**
 * @param {unknown} raw
 * @returns {{ worldWidth: number; worldHeight: number; buildings: BuildingRecord[] }}
 */
export function parseCampusData(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('BuildingData: 无效的校园数据');
  }

  /** @type {any} */
  const data = raw;

  if (Array.isArray(data)) {
    const buildings = data.map(normalizeOne);
    const worldWidth = inferSize(buildings, 'x', 'width');
    const worldHeight = inferSize(buildings, 'y', 'height');
    return { worldWidth, worldHeight, buildings };
  }

  const worldWidth = Number(data.worldWidth) || 1000;
  const worldHeight = Number(data.worldHeight) || 1100;
  const list = Array.isArray(data.buildings) ? data.buildings : [];
  const buildings = list.map(normalizeOne);
  return { worldWidth, worldHeight, buildings };
}

/**
 * @param {BuildingRecord[]} buildings
 * @param {'x'|'y'} posKey
 * @param {'width'|'height'} sizeKey
 */
function inferSize(buildings, posKey, sizeKey) {
  let max = 0;
  buildings.forEach((b) => {
    const edge = b.zone[posKey] + b.zone[sizeKey];
    if (edge > max) max = edge;
  });
  return Math.ceil(max) || 1000;
}

/**
 * @param {unknown} entry
 * @returns {BuildingRecord}
 */
function normalizeOne(entry) {
  if (!entry || typeof entry !== 'object') {
    throw new Error('BuildingData: 建筑条目格式错误');
  }
  /** @type {any} */
  const b = entry;
  if (b.zone && typeof b.zone.x === 'number') {
    return {
      id: String(b.id),
      name: String(b.name ?? ''),
      description: String(b.description ?? ''),
      purpose: b.purpose != null ? String(b.purpose) : undefined,
      zone: {
        x: b.zone.x,
        y: b.zone.y,
        width: b.zone.width,
        height: b.zone.height,
      },
    };
  }
  const width = Number(b.width);
  const height = Number(b.height);
  const centerX = Number(b.x);
  const centerY = Number(b.y);

  return {
    id: String(b.id),
    name: String(b.name ?? ''),
    description: String(b.description ?? ''),
    purpose: b.purpose != null ? String(b.purpose) : undefined,
    zone: {
      // JSON 提供的是中心点坐标，这里转换为左上角坐标
      x: centerX - width / 2,
      y: centerY - height / 2,
      width,
      height,
    },
  };
}

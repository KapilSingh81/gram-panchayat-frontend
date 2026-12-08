export interface GeoJsonGeometry {
  type: string;
  coordinates?: any;
  geometries?: GeoJsonGeometry[];
}

export interface ProjectedGeoFeature<T = any> {
  id: string;
  feature: T;
  pathData: string;
  points: Array<{ x: number; y: number }>;
  centroid: { x: number; y: number } | null;
  isLineOnly: boolean;
}

export interface GeoJsonBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface ProjectOptions {
  width?: number;
  height?: number;
  padding?: number;
}

export function parseGeoJsonObject(raw: unknown): any | null {
  if (!raw) return null;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (typeof raw === 'object') {
    return raw;
  }
  return null;
}

export function parseGeometry(raw: unknown): GeoJsonGeometry | null {
  const parsed = parseGeoJsonObject(raw);
  if (!parsed || typeof parsed !== 'object') return null;
  if (parsed.type === 'Feature' && parsed.geometry) {
    return parseGeometry(parsed.geometry);
  }
  if (parsed.type && (parsed.coordinates !== undefined || parsed.geometries !== undefined)) {
    return parsed as GeoJsonGeometry;
  }
  return null;
}

export function extractGeometriesFromAnyGeoJson(raw: unknown): GeoJsonGeometry[] {
  const parsed = parseGeoJsonObject(raw);
  if (!parsed || typeof parsed !== 'object') return [];

  if (parsed.type === 'FeatureCollection' && Array.isArray(parsed.features)) {
    return parsed.features
      .map((f: any) => parseGeometry(f?.geometry ?? f))
      .filter((g: GeoJsonGeometry | null): g is GeoJsonGeometry => g !== null);
  }

  if (parsed.type === 'Feature') {
    const g = parseGeometry(parsed.geometry);
    return g ? [g] : [];
  }

  const g = parseGeometry(parsed);
  return g ? [g] : [];
}

export function collectCoords(geom: GeoJsonGeometry, out: Array<[number, number]>): void {
  if (geom.type === 'GeometryCollection' && Array.isArray(geom.geometries)) {
    for (const child of geom.geometries) {
      collectCoords(child, out);
    }
    return;
  }

  const walk = (node: any): void => {
    if (!Array.isArray(node) || node.length === 0) return;
    if (typeof node[0] === 'number' && typeof node[1] === 'number') {
      if (Number.isFinite(node[0]) && Number.isFinite(node[1])) {
        out.push([node[0], node[1]]);
      }
      return;
    }
    for (const child of node) {
      walk(child);
    }
  };

  walk(geom.coordinates);
}

function ringToPath(ring: any[], project: (x: number, y: number) => { x: number; y: number }): string {
  if (!Array.isArray(ring) || ring.length === 0) return '';
  const cmds: string[] = [];
  for (let i = 0; i < ring.length; i++) {
    const coord = ring[i];
    if (!Array.isArray(coord) || coord.length < 2) continue;
    const pt = project(Number(coord[0]), Number(coord[1]));
    cmds.push(`${i === 0 ? 'M' : 'L'}${pt.x},${pt.y}`);
  }
  return cmds.length > 0 ? `${cmds.join(' ')} Z` : '';
}

function lineToPath(line: any[], project: (x: number, y: number) => { x: number; y: number }): string {
  if (!Array.isArray(line) || line.length === 0) return '';
  const cmds: string[] = [];
  for (let i = 0; i < line.length; i++) {
    const coord = line[i];
    if (!Array.isArray(coord) || coord.length < 2) continue;
    const pt = project(Number(coord[0]), Number(coord[1]));
    cmds.push(`${i === 0 ? 'M' : 'L'}${pt.x},${pt.y}`);
  }
  return cmds.join(' ');
}

export function geometryToSvg(
  geom: GeoJsonGeometry,
  project: (x: number, y: number) => { x: number; y: number },
): { pathData: string; points: Array<{ x: number; y: number }>; isLineOnly: boolean } {
  const paths: string[] = [];
  const points: Array<{ x: number; y: number }> = [];
  let isLineOnly = false;

  const handleGeom = (g: GeoJsonGeometry): void => {
    switch (g.type) {
      case 'Polygon': {
        const rings = Array.isArray(g.coordinates) ? g.coordinates : [];
        for (const ring of rings) {
          const p = ringToPath(ring, project);
          if (p) paths.push(p);
        }
        break;
      }
      case 'MultiPolygon': {
        const polys = Array.isArray(g.coordinates) ? g.coordinates : [];
        for (const poly of polys) {
          if (!Array.isArray(poly)) continue;
          for (const ring of poly) {
            const p = ringToPath(ring, project);
            if (p) paths.push(p);
          }
        }
        break;
      }
      case 'LineString': {
        isLineOnly = true;
        const p = lineToPath(g.coordinates, project);
        if (p) paths.push(p);
        break;
      }
      case 'MultiLineString': {
        isLineOnly = true;
        const lines = Array.isArray(g.coordinates) ? g.coordinates : [];
        for (const line of lines) {
          const p = lineToPath(line, project);
          if (p) paths.push(p);
        }
        break;
      }
      case 'Point': {
        if (Array.isArray(g.coordinates) && g.coordinates.length >= 2) {
          points.push(project(Number(g.coordinates[0]), Number(g.coordinates[1])));
        }
        break;
      }
      case 'MultiPoint': {
        const pts = Array.isArray(g.coordinates) ? g.coordinates : [];
        for (const coord of pts) {
          if (Array.isArray(coord) && coord.length >= 2) {
            points.push(project(Number(coord[0]), Number(coord[1])));
          }
        }
        break;
      }
      case 'GeometryCollection': {
        if (Array.isArray(g.geometries)) {
          for (const child of g.geometries) {
            handleGeom(child);
          }
        }
        break;
      }
    }
  };

  handleGeom(geom);
  return { pathData: paths.join(' '), points, isLineOnly };
}

export function computeBounds(geometries: GeoJsonGeometry[]): GeoJsonBounds | null {
  const allCoords: Array<[number, number]> = [];
  for (const geom of geometries) {
    collectCoords(geom, allCoords);
  }
  if (allCoords.length === 0) return null;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const [x, y] of allCoords) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  return { minX, minY, maxX, maxY };
}

export function createGeoProjector(
  bounds: GeoJsonBounds,
  options: ProjectOptions = {},
): (x: number, y: number) => { x: number; y: number } {
  const width = options.width ?? 800;
  const height = options.height ?? 480;
  const padding = options.padding ?? 28;

  const isLonLat =
    bounds.minX >= -180 && bounds.maxX <= 180 && bounds.minY >= -90 && bounds.maxY <= 90;
  const midLat = (bounds.minY + bounds.maxY) / 2;
  const xFactor = isLonLat ? Math.max(0.2, Math.cos((midLat * Math.PI) / 180)) : 1;

  const rawSpanX = Math.max(1e-6, (bounds.maxX - bounds.minX) * xFactor);
  const rawSpanY = Math.max(1e-6, bounds.maxY - bounds.minY);

  const drawWidth = width - padding * 2;
  const drawHeight = height - padding * 2;
  const scale = Math.min(drawWidth / rawSpanX, drawHeight / rawSpanY);

  const offsetX = padding + (drawWidth - rawSpanX * scale) / 2;
  const offsetY = padding + (drawHeight - rawSpanY * scale) / 2;

  return (x: number, y: number) => ({
    x: Number((offsetX + (x - bounds.minX) * xFactor * scale).toFixed(2)),
    y: Number((offsetY + (bounds.maxY - y) * scale).toFixed(2)),
  });
}

export function computeGeometryCentroid(
  points: Array<{ x: number; y: number }>,
  geom: GeoJsonGeometry,
  project: (x: number, y: number) => { x: number; y: number },
): { x: number; y: number } | null {
  if (points.length > 0) return points[0];
  const bounds = computeBounds([geom]);
  if (!bounds) return null;
  return project((bounds.minX + bounds.maxX) / 2, (bounds.minY + bounds.maxY) / 2);
}

export function createInverseGeoProjector(
  bounds: GeoJsonBounds,
  options: ProjectOptions = {},
): (svgX: number, svgY: number) => [number, number] {
  const width = options.width ?? 800;
  const height = options.height ?? 480;
  const padding = options.padding ?? 28;

  const isLonLat =
    bounds.minX >= -180 && bounds.maxX <= 180 && bounds.minY >= -90 && bounds.maxY <= 90;
  const midLat = (bounds.minY + bounds.maxY) / 2;
  const xFactor = isLonLat ? Math.max(0.2, Math.cos((midLat * Math.PI) / 180)) : 1;

  const rawSpanX = Math.max(1e-6, (bounds.maxX - bounds.minX) * xFactor);
  const rawSpanY = Math.max(1e-6, bounds.maxY - bounds.minY);

  const drawWidth = width - padding * 2;
  const drawHeight = height - padding * 2;
  const scale = Math.min(drawWidth / rawSpanX, drawHeight / rawSpanY);

  const offsetX = padding + (drawWidth - rawSpanX * scale) / 2;
  const offsetY = padding + (drawHeight - rawSpanY * scale) / 2;

  return (svgX: number, svgY: number): [number, number] => {
    const lon = bounds.minX + (svgX - offsetX) / (xFactor * scale);
    const lat = bounds.maxY - (svgY - offsetY) / scale;
    return [Number(lon.toFixed(6)), Number(lat.toFixed(6))];
  };
}

function ringAreaSqMeters(ring: Array<[number, number]>, isLonLat: boolean): number {
  if (!Array.isArray(ring) || ring.length < 3) return 0;

  let pts: Array<[number, number]> = ring;
  if (isLonLat) {
    const avgLat = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
    const latRad = (avgLat * Math.PI) / 180;
    const mPerDegLat =
      111132.92 - 559.82 * Math.cos(2 * latRad) + 1.175 * Math.cos(4 * latRad);
    const mPerDegLon =
      111412.84 * Math.cos(latRad) - 93.5 * Math.cos(3 * latRad);
    pts = ring.map(([lon, lat]) => [lon * mPerDegLon, lat * mPerDegLat]);
  }

  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area) / 2;
}

export function calculatePolygonAreaHectares(raw: unknown): number {
  const geom = parseGeometry(raw);
  if (!geom) return 0;

  const bounds = computeBounds([geom]);
  if (!bounds) return 0;

  const isLonLat =
    bounds.minX >= -180 && bounds.maxX <= 180 && bounds.minY >= -90 && bounds.maxY <= 90;

  const polyArea = (rings: any[]): number => {
    if (!Array.isArray(rings) || rings.length === 0) return 0;
    let total = ringAreaSqMeters(rings[0], isLonLat);
    for (let i = 1; i < rings.length; i++) {
      total -= ringAreaSqMeters(rings[i], isLonLat);
    }
    return Math.max(0, total);
  };

  let sqMeters = 0;
  if (geom.type === 'Polygon' && Array.isArray(geom.coordinates)) {
    sqMeters = polyArea(geom.coordinates);
  } else if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
    for (const poly of geom.coordinates) {
      sqMeters += polyArea(poly);
    }
  }

  return Number((sqMeters / 10000).toFixed(4));
}

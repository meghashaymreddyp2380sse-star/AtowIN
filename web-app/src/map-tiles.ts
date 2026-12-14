export type OpenStreetMapTile = { x: number; y: number; z: number };
export type Coordinates = { latitude: number; longitude: number };

export function coordinatesAtMapPoint(
  latitude: number,
  longitude: number,
  offsetX: number,
  offsetY: number,
  zoom = 14,
): Coordinates {
  const z = Math.min(18, Math.max(1, Math.floor(zoom)));
  const worldSize = 256 * 2 ** z;
  const boundedLatitude = Math.max(
    -85.05112878,
    Math.min(85.05112878, latitude),
  );
  const centerX = ((longitude + 180) / 360) * worldSize;
  const radians = (boundedLatitude * Math.PI) / 180;
  const centerY =
    ((1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2) * worldSize;
  const x = (centerX + offsetX + worldSize) % worldSize;
  const y = Math.max(0, Math.min(worldSize, centerY + offsetY));
  const nextLongitude = (x / worldSize) * 360 - 180;
  const mercator = Math.PI * (1 - (2 * y) / worldSize);
  const nextLatitude = (180 / Math.PI) * Math.atan(Math.sinh(mercator));
  return { latitude: nextLatitude, longitude: nextLongitude };
}

export function getOpenStreetMapTiles(
  latitude: number,
  longitude: number,
  zoom = 14,
): OpenStreetMapTile[] {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  )
    return [];

  const z = Math.min(18, Math.max(1, Math.floor(zoom)));
  const tileCount = 2 ** z;
  const boundedLatitude = Math.max(
    -85.05112878,
    Math.min(85.05112878, latitude),
  );
  const latitudeRadians = (boundedLatitude * Math.PI) / 180;
  const centerX = Math.floor(((longitude + 180) / 360) * tileCount);
  const centerY = Math.floor(
    ((1 - Math.asinh(Math.tan(latitudeRadians)) / Math.PI) / 2) * tileCount,
  );

  const tiles: OpenStreetMapTile[] = [];
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const y = centerY + dy;
      if (y < 0 || y >= tileCount) continue;
      const x = (((centerX + dx) % tileCount) + tileCount) % tileCount;
      tiles.push({ x, y, z });
    }
  }
  return tiles;
}

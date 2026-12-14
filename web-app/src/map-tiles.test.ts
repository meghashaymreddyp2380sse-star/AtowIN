import { describe, expect, it } from "vitest";
import { coordinatesAtMapPoint, getOpenStreetMapTiles } from "./map-tiles";

describe("OpenStreetMap tile selection", () => {
  it("moves the selected pin in the expected direction", () => {
    const center = coordinatesAtMapPoint(13.0827, 80.2707, 0, 0);
    const east = coordinatesAtMapPoint(13.0827, 80.2707, 100, 0);
    const south = coordinatesAtMapPoint(13.0827, 80.2707, 0, 100);
    expect(center.latitude).toBeCloseTo(13.0827, 3);
    expect(center.longitude).toBeCloseTo(80.2707, 3);
    expect(east.longitude).toBeGreaterThan(center.longitude);
    expect(south.latitude).toBeLessThan(center.latitude);
  });
  it("returns the 3×3 tile neighborhood around Chennai", () => {
    const tiles = getOpenStreetMapTiles(13.0827, 80.2707);
    expect(tiles).toHaveLength(9);
    expect(new Set(tiles.map((tile) => tile.z))).toEqual(new Set([14]));
    expect(new Set(tiles.map((tile) => `${tile.x}/${tile.y}`)).size).toBe(9);
  });

  it("keeps tiles in range at India’s northern and island edges", () => {
    for (const [latitude, longitude] of [
      [35.5, 77.5],
      [11.6, 92.7],
      [8.08, 77.5],
    ]) {
      const tiles = getOpenStreetMapTiles(latitude, longitude);
      expect(tiles.length).toBeGreaterThan(0);
      expect(
        tiles.every(
          ({ x, y, z }) => x >= 0 && y >= 0 && x < 2 ** z && y < 2 ** z,
        ),
      ).toBe(true);
    }
  });

  it("rejects invalid coordinates and clamps the zoom", () => {
    expect(getOpenStreetMapTiles(Number.NaN, 80)).toEqual([]);
    expect(getOpenStreetMapTiles(13, 181)).toEqual([]);
    expect(getOpenStreetMapTiles(0, 0, 50).every((tile) => tile.z === 18)).toBe(
      true,
    );
  });
});

import { ColliderCircle } from '../game/worldData';

/**
 * 16m × 16m Spatial Hash Grid for constant-time O(1) static collision queries.
 */
export class SpatialHashGrid {
  private readonly cellSize: number;
  private buckets = new Map<string, ColliderCircle[]>();

  constructor(cellSize = 16) {
    this.cellSize = cellSize;
  }

  public clear(): void {
    this.buckets.clear();
  }

  private key(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  public insert(c: ColliderCircle): void {
    const minX = Math.floor((c.x - c.radius) / this.cellSize);
    const maxX = Math.floor((c.x + c.radius) / this.cellSize);
    const minZ = Math.floor((c.z - c.radius) / this.cellSize);
    const maxZ = Math.floor((c.z + c.radius) / this.cellSize);
    for (let cx = minX; cx <= maxX; cx++) {
      for (let cz = minZ; cz <= maxZ; cz++) {
        const k = this.key(cx, cz);
        let arr = this.buckets.get(k);
        if (!arr) {
          arr = [];
          this.buckets.set(k, arr);
        }
        arr.push(c);
      }
    }
  }

  public query(x: number, z: number, radius: number): ColliderCircle[] {
    const out: ColliderCircle[] = [];
    const seen = new Set<ColliderCircle>();
    const minX = Math.floor((x - radius) / this.cellSize);
    const maxX = Math.floor((x + radius) / this.cellSize);
    const minZ = Math.floor((z - radius) / this.cellSize);
    const maxZ = Math.floor((z + radius) / this.cellSize);
    for (let cx = minX; cx <= maxX; cx++) {
      for (let cz = minZ; cz <= maxZ; cz++) {
        const arr = this.buckets.get(this.key(cx, cz));
        if (!arr) continue;
        for (const c of arr) {
          if (!seen.has(c)) {
            seen.add(c);
            out.push(c);
          }
        }
      }
    }
    return out;
  }
}

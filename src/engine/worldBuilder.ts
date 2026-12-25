import * as THREE from 'three';
import {
  CAIRN_SITES,
  CAMPFIRES,
  HUNTING_TOOLS,
  LANTERNS,
  LORE_NOTES,
  RELICS,
  RESONANCE_BELLS,
  ROCK_POSITIONS,
  TREE_POSITIONS,
  ToolKind,
  WATER_SPRINGS,
  WORLD_CONSTANTS,
  distanceToPath,
  sampleHeight,
  sampleWalkableHeight,
} from '../game/worldData';

/**
 * Helper to accumulate flat-shaded or smooth BufferGeometry with
 * [position, normal, aColor, aExtra] matching Veilhollow's custom SOLID shader.
 */
class GeoBuilder {
  private pos: number[] = [];
  private norm: number[] = [];
  private col: number[] = [];
  private ext: number[] = [];

  push(
    x: number, y: number, z: number,
    nx: number, ny: number, nz: number,
    r: number, g: number, b: number,
    extra = 0,
  ): void {
    this.pos.push(x, y, z);
    this.norm.push(nx, ny, nz);
    this.col.push(r, g, b);
    this.ext.push(extra);
  }

  triFlat(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    r: number, g: number, b: number,
    extraA = 0, extraB = 0, extraC = 0,
  ): void {
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.max(0.0001, Math.hypot(nx, ny, nz));
    nx /= len; ny /= len; nz /= len;
    this.push(ax, ay, az, nx, ny, nz, r, g, b, extraA);
    this.push(bx, by, bz, nx, ny, nz, r, g, b, extraB);
    this.push(cx, cy, cz, nx, ny, nz, r, g, b, extraC);
  }

  quadFlat(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    dx: number, dy: number, dz: number,
    r: number, g: number, b: number,
    extra = 0,
  ): void {
    this.triFlat(ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b, extra, extra, extra);
    this.triFlat(ax, ay, az, cx, cy, cz, dx, dy, dz, r, g, b, extra, extra, extra);
  }

  box(
    cx: number, cy: number, cz: number,
    sx: number, sy: number, sz: number,
    r: number, g: number, b: number,
    extra = 0,
    rotY = 0,
  ): void {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const c = Math.cos(rotY), s = Math.sin(rotY);
    const rx = (lx: number, lz: number) => cx + lx * c - lz * s;
    const rz = (lx: number, lz: number) => cz + lx * s + lz * c;
    const x0 = -hx, x1 = hx, z0 = -hz, z1 = hz;
    const y0 = cy - hy, y1 = cy + hy;
    this.quadFlat(rx(x0, z1), y0, rz(x0, z1), rx(x1, z1), y0, rz(x1, z1), rx(x1, z1), y1, rz(x1, z1), rx(x0, z1), y1, rz(x0, z1), r, g, b, extra);
    this.quadFlat(rx(x1, z0), y0, rz(x1, z0), rx(x0, z0), y0, rz(x0, z0), rx(x0, z0), y1, rz(x0, z0), rx(x1, z0), y1, rz(x1, z0), r, g, b, extra);
    this.quadFlat(rx(x0, z0), y0, rz(x0, z0), rx(x0, z1), y0, rz(x0, z1), rx(x0, z1), y1, rz(x0, z1), rx(x0, z0), y1, rz(x0, z0), r, g, b, extra);
    this.quadFlat(rx(x1, z1), y0, rz(x1, z1), rx(x1, z0), y0, rz(x1, z0), rx(x1, z0), y1, rz(x1, z0), rx(x1, z1), y1, rz(x1, z1), r, g, b, extra);
    this.quadFlat(rx(x0, z1), y1, rz(x0, z1), rx(x1, z1), y1, rz(x1, z1), rx(x1, z0), y1, rz(x1, z0), rx(x0, z0), y1, rz(x0, z0), Math.min(r * 1.12, 1), Math.min(g * 1.12, 1), Math.min(b * 1.12, 1), extra);
    this.quadFlat(rx(x0, z0), y0, rz(x0, z0), rx(x1, z0), y0, rz(x1, z0), rx(x1, z1), y0, rz(x1, z1), rx(x0, z1), y0, rz(x0, z1), r * 0.65, g * 0.65, b * 0.65, extra);
  }

  cylinder(
    cx: number, y0: number, cz: number,
    rBottom: number, rTop: number, height: number,
    segments: number,
    r: number, g: number, b: number,
    extraBottom = 0, extraTop = 0,
    capTop = true, tiltX = 0, tiltZ = 0,
  ): void {
    const y1 = y0 + height;
    for (let i = 0; i < segments; i++) {
      const a0 = (i * Math.PI * 2) / segments;
      const a1 = ((i + 1) * Math.PI * 2) / segments;
      const bx0 = cx + Math.cos(a0) * rBottom, bz0 = cz + Math.sin(a0) * rBottom;
      const bx1 = cx + Math.cos(a1) * rBottom, bz1 = cz + Math.sin(a1) * rBottom;
      const tx0 = cx + Math.cos(a0) * rTop + tiltX, tz0 = cz + Math.sin(a0) * rTop + tiltZ;
      const tx1 = cx + Math.cos(a1) * rTop + tiltX, tz1 = cz + Math.sin(a1) * rTop + tiltZ;
      this.triFlat(bx0, y0, bz0, tx0, y1, tz0, tx1, y1, tz1, r, g, b, extraBottom, extraTop, extraTop);
      this.triFlat(bx0, y0, bz0, tx1, y1, tz1, bx1, y0, bz1, r, g, b, extraBottom, extraTop, extraBottom);
      if (capTop && rTop > 0.01) {
        this.triFlat(cx + tiltX, y1, cz + tiltZ, tx1, y1, tz1, tx0, y1, tz0, Math.min(r * 1.12, 1), Math.min(g * 1.12, 1), Math.min(b * 1.12, 1), extraTop, extraTop, extraTop);
      }
    }
  }

  cone(
    cx: number, y0: number, cz: number,
    radius: number, height: number,
    segments: number,
    r: number, g: number, b: number,
    extraBase = 0, extraTip = 0,
  ): void {
    const tipY = y0 + height;
    for (let i = 0; i < segments; i++) {
      const a0 = (i * Math.PI * 2) / segments;
      const a1 = ((i + 1) * Math.PI * 2) / segments;
      const x0 = cx + Math.cos(a0) * radius, z0 = cz + Math.sin(a0) * radius;
      const x1 = cx + Math.cos(a1) * radius, z1 = cz + Math.sin(a1) * radius;
      const shade = 0.88 + 0.12 * Math.sin(a0);
      this.triFlat(x0, y0, z0, cx, tipY, cz, x1, y0, z1, r * shade, g * shade, b * shade, extraBase, extraTip, extraBase);
      this.triFlat(cx, y0, cz, x0, y0, z0, x1, y0, z1, r * 0.45, g * 0.45, b * 0.45, extraBase, extraBase, extraBase);
    }
  }

  arch(
    cx: number, baseY: number, cz: number,
    span: number, height: number,
    thickness: number, depth: number,
    rotY: number,
    r: number, g: number, b: number,
  ): void {
    const c = Math.cos(rotY), s = Math.sin(rotY);
    const wx = (lx: number, lz: number) => cx + lx * c - lz * s;
    const wz = (lx: number, lz: number) => cz + lx * s + lz * c;
    const pillarH = height * 0.56;
    const halfSpan = span * 0.5;
    const outerR = halfSpan + thickness * 0.5;
    const innerR = Math.max(halfSpan - thickness * 0.5, 0.5);
    const archCy = baseY + pillarH;

    this.box(wx(-halfSpan, 0), baseY + 0.25, wz(-halfSpan, 0), thickness * 1.45, 0.5, depth * 1.35, r * 0.85, g * 0.85, b * 0.88, 0, rotY);
    this.box(wx(halfSpan, 0), baseY + 0.25, wz(halfSpan, 0), thickness * 1.45, 0.5, depth * 1.35, r * 0.85, g * 0.85, b * 0.88, 0, rotY);
    this.box(wx(-halfSpan, 0), baseY + pillarH * 0.5, wz(-halfSpan, 0), thickness, pillarH, depth, r, g, b, 0, rotY);
    this.box(wx(halfSpan, 0), baseY + pillarH * 0.5, wz(halfSpan, 0), thickness, pillarH, depth, r, g, b, 0, rotY);
    this.box(wx(-halfSpan, 0), archCy, wz(-halfSpan, 0), thickness * 1.3, 0.35, depth * 1.25, r * 1.08, g * 1.08, b * 1.08, 0, rotY);
    this.box(wx(halfSpan, 0), archCy, wz(halfSpan, 0), thickness * 1.3, 0.35, depth * 1.25, r * 1.08, g * 1.08, b * 1.08, 0, rotY);

    const segs = 11;
    const hd = depth * 0.5;
    for (let i = 0; i < segs; i++) {
      const a0 = (Math.PI * i) / segs;
      const a1 = (Math.PI * (i + 1)) / segs;
      const ix0 = Math.cos(a0) * innerR, iy0 = archCy + Math.sin(a0) * innerR * 0.92;
      const ix1 = Math.cos(a1) * innerR, iy1 = archCy + Math.sin(a1) * innerR * 0.92;
      const ox0 = Math.cos(a0) * outerR, oy0 = archCy + Math.sin(a0) * outerR * 0.92;
      const ox1 = Math.cos(a1) * outerR, oy1 = archCy + Math.sin(a1) * outerR * 0.92;
      const shade = i % 2 === 0 ? 0.94 : 1.05;
      const sr = r * shade, sg = g * shade, sb = b * shade;
      this.quadFlat(wx(ox0, hd), oy0, wz(ox0, hd), wx(ox1, hd), oy1, wz(ox1, hd), wx(ix1, hd), iy1, wz(ix1, hd), wx(ix0, hd), iy0, wz(ix0, hd), sr, sg, sb);
      this.quadFlat(wx(ix0, -hd), iy0, wz(ix0, -hd), wx(ix1, -hd), iy1, wz(ix1, -hd), wx(ox1, -hd), oy1, wz(ox1, -hd), wx(ox0, -hd), oy0, wz(ox0, -hd), sr, sg, sb);
      this.quadFlat(wx(ox0, -hd), oy0, wz(ox0, -hd), wx(ox1, -hd), oy1, wz(ox1, -hd), wx(ox1, hd), oy1, wz(ox1, hd), wx(ox0, hd), oy0, wz(ox0, hd), sr * 1.1, sg * 1.1, sb * 1.1);
      this.quadFlat(wx(ix0, hd), iy0, wz(ix0, hd), wx(ix1, hd), iy1, wz(ix1, hd), wx(ix1, -hd), iy1, wz(ix1, -hd), wx(ix0, -hd), iy0, wz(ix0, -hd), sr * 0.72, sg * 0.72, sb * 0.72);
    }
    this.box(wx(0, 0), archCy + (innerR + outerR) * 0.46, wz(0, 0), thickness * 0.85, thickness * 1.35, depth * 1.18, r * 1.15, g * 1.12, b * 1.05, 0, rotY);
  }

  pineTree(x: number, baseY: number, z: number, scale: number, seed: number): void {
    const trunkH = 3.2 * scale;
    this.cylinder(x, baseY - 0.3, z, 0.34 * scale, 0.16 * scale, trunkH, 6, 0.17, 0.12, 0.09);
    const tierCount = 4;
    const gTint = 0.03 * Math.sin(seed * 5);
    for (let t = 0; t < tierCount; t++) {
      const frac = t / (tierCount - 1);
      const tierY = baseY + (1.6 + t * 1.55) * scale;
      const radius = (2.25 - frac * 1.25) * scale;
      const h = (2.5 - frac * 0.45) * scale;
      this.cone(
        x, tierY, z, radius, h, 7,
        0.055 + frac * 0.045,
        0.155 + frac * 0.09 + gTint,
        0.135 + frac * 0.07,
        0.1 + frac * 0.25,
        0.25 + frac * 0.55,
      );
    }
  }

  boulder(x: number, baseY: number, z: number, scale: number, seed: number): void {
    const sides = 7;
    const h = 1.1 * scale;
    const rBase = 1.15 * scale;
    const topY = baseY + h;
    const centerOffX = Math.cos(seed) * 0.2 * scale;
    const centerOffZ = Math.sin(seed) * 0.2 * scale;
    for (let i = 0; i < sides; i++) {
      const a0 = (i * Math.PI * 2) / sides + seed;
      const a1 = ((i + 1) * Math.PI * 2) / sides + seed;
      const rad0 = rBase * (0.78 + 0.34 * Math.abs(Math.sin(a0 * 2.1 + seed)));
      const rad1 = rBase * (0.78 + 0.34 * Math.abs(Math.sin(a1 * 2.1 + seed)));
      const mRad0 = rad0 * 0.68, mRad1 = rad1 * 0.68;
      const midY = baseY + h * (0.58 + 0.14 * Math.sin(a0 * 1.7));
      const bx0 = x + Math.cos(a0) * rad0, bz0 = z + Math.sin(a0) * rad0;
      const bx1 = x + Math.cos(a1) * rad1, bz1 = z + Math.sin(a1) * rad1;
      const mx0 = x + Math.cos(a0) * mRad0 + centerOffX, mz0 = z + Math.sin(a0) * mRad0 + centerOffZ;
      const mx1 = x + Math.cos(a1) * mRad1 + centerOffX, mz1 = z + Math.sin(a1) * mRad1 + centerOffZ;
      this.triFlat(bx0, baseY - 0.35, bz0, mx0, midY, mz0, mx1, midY, mz1, 0.17, 0.2, 0.22);
      this.triFlat(bx0, baseY - 0.35, bz0, mx1, midY, mz1, bx1, baseY - 0.35, bz1, 0.15, 0.18, 0.2);
      this.triFlat(mx0, midY, mz0, x + centerOffX, topY, z + centerOffZ, mx1, midY, mz1, 0.16, 0.24, 0.2);
    }
  }

  octahedron(cx: number, cy: number, cz: number, rx: number, ry: number, r: number, g: number, b: number, emissive: number): void {
    const ext = 1 + emissive;
    const topY = cy + ry, botY = cy - ry;
    const pts: Array<[number, number, number]> = [
      [cx + rx, cy, cz],
      [cx, cy, cz + rx],
      [cx - rx, cy, cz],
      [cx, cy, cz - rx],
    ];
    for (let i = 0; i < 4; i++) {
      const a = pts[i];
      const c = pts[(i + 1) % 4];
      const shade = i % 2 === 0 ? 1.0 : 0.85;
      this.triFlat(a[0], a[1], a[2], cx, topY, cz, c[0], c[1], c[2], r * shade, g * shade, b * shade, ext, ext, ext);
      this.triFlat(c[0], c[1], c[2], cx, botY, cz, a[0], a[1], a[2], r * shade * 0.78, g * shade * 0.78, b * shade * 0.78, ext, ext, ext);
    }
  }

  torusRing(
    cx: number, cy: number, cz: number,
    majorR: number, minorR: number,
    majorSegs: number, minorSegs: number,
    r: number, g: number, b: number,
    emissive: number,
    verticalPlane: boolean,
  ): void {
    const ext = emissive > 0 ? 1 + emissive : 0;
    for (let i = 0; i < majorSegs; i++) {
      const u0 = (i * Math.PI * 2) / majorSegs;
      const u1 = ((i + 1) * Math.PI * 2) / majorSegs;
      for (let j = 0; j < minorSegs; j++) {
        const v0 = (j * Math.PI * 2) / minorSegs;
        const v1 = ((j + 1) * Math.PI * 2) / minorSegs;
        const pt = (u: number, v: number): [number, number, number] => {
          const rad = majorR + minorR * Math.cos(v);
          return verticalPlane
            ? [cx + rad * Math.cos(u), cy + rad * Math.sin(u), cz + minorR * Math.sin(v)]
            : [cx + rad * Math.cos(u), cy + minorR * Math.sin(v), cz + rad * Math.sin(u)];
        };
        const p00 = pt(u0, v0), p10 = pt(u1, v0), p11 = pt(u1, v1), p01 = pt(u0, v1);
        this.quadFlat(p00[0], p00[1], p00[2], p10[0], p10[1], p10[2], p11[0], p11[1], p11[2], p01[0], p01[1], p01[2], r, g, b, ext);
      }
    }
  }

  build(): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.norm, 3));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(this.col, 3));
    geo.setAttribute('aExtra', new THREE.Float32BufferAttribute(this.ext, 1));
    return geo;
  }
}

export function buildSkyGeometry(radius = 185): THREE.BufferGeometry {
  const pos: number[] = [];
  const stacks = 14;
  const slices = 28;
  for (let i = 0; i < stacks; i++) {
    const phi0 = (-0.15 + (i / stacks) * 1.15) * (Math.PI * 0.5);
    const phi1 = (-0.15 + ((i + 1) / stacks) * 1.15) * (Math.PI * 0.5);
    const y0 = Math.sin(phi0) * radius, r0 = Math.cos(phi0) * radius;
    const y1 = Math.sin(phi1) * radius, r1 = Math.cos(phi1) * radius;
    for (let j = 0; j < slices; j++) {
      const th0 = (j * Math.PI * 2) / slices;
      const th1 = ((j + 1) * Math.PI * 2) / slices;
      pos.push(Math.cos(th0) * r0, y0, Math.sin(th0) * r0);
      pos.push(Math.cos(th0) * r1, y1, Math.sin(th0) * r1);
      pos.push(Math.cos(th1) * r1, y1, Math.sin(th1) * r1);
      pos.push(Math.cos(th0) * r0, y0, Math.sin(th0) * r0);
      pos.push(Math.cos(th1) * r1, y1, Math.sin(th1) * r1);
      pos.push(Math.cos(th1) * r0, y0, Math.sin(th1) * r0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return geo;
}

export function buildTerrainGeometry(gridSize = 72): THREE.BufferGeometry {
  const half = WORLD_CONSTANTS.WORLD_HALF_SIZE;
  const step = (half * 2) / gridSize;
  const stride = gridSize + 1;
  const heights = new Float32Array(stride * stride);
  const normals = new Float32Array(stride * stride * 3);
  const pathMask = new Float32Array(stride * stride);

  for (let iz = 0; iz <= gridSize; iz++) {
    const z = -half + iz * step;
    for (let ix = 0; ix <= gridSize; ix++) {
      const x = -half + ix * step;
      const idx = iz * stride + ix;
      heights[idx] = sampleHeight(x, z);
      const pd = distanceToPath(x, z);
      pathMask[idx] = Math.max(0, Math.min(1, 1 - pd / 3.4));
    }
  }

  const twoStep = 2 * step;
  for (let iz = 0; iz <= gridSize; iz++) {
    const zPrev = Math.max(0, iz - 1);
    const zNext = Math.min(gridSize, iz + 1);
    for (let ix = 0; ix <= gridSize; ix++) {
      const xPrev = Math.max(0, ix - 1);
      const xNext = Math.min(gridSize, ix + 1);
      const hL = heights[iz * stride + xPrev];
      const hR = heights[iz * stride + xNext];
      const hD = heights[zPrev * stride + ix];
      const hU = heights[zNext * stride + ix];
      const nx = hL - hR;
      const nz = hD - hU;
      const len = Math.max(0.0001, Math.hypot(nx, twoStep, nz));
      const o = (iz * stride + ix) * 3;
      normals[o] = nx / len;
      normals[o + 1] = twoStep / len;
      normals[o + 2] = nz / len;
    }
  }

  const pos: number[] = [];
  const norm: number[] = [];
  const ext: number[] = [];
  const pushV = (x: number, z: number, idx: number) => {
    const o = idx * 3;
    pos.push(x, heights[idx], z);
    norm.push(normals[o], normals[o + 1], normals[o + 2]);
    ext.push(pathMask[idx]);
  };

  for (let iz = 0; iz < gridSize; iz++) {
    const z0 = -half + iz * step;
    const z1 = z0 + step;
    for (let ix = 0; ix < gridSize; ix++) {
      const x0 = -half + ix * step;
      const x1 = x0 + step;
      const i00 = iz * stride + ix;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;
      pushV(x0, z0, i00); pushV(x0, z1, i01); pushV(x1, z1, i11);
      pushV(x0, z0, i00); pushV(x1, z1, i11); pushV(x1, z0, i10);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('aExtra', new THREE.Float32BufferAttribute(ext, 1));
  return geo;
}

export function buildWaterGeometry(gridSize = 32): THREE.BufferGeometry {
  const half = 108;
  const step = (half * 2) / gridSize;
  const pos: number[] = [];
  const depth: number[] = [];
  const pushVertex = (x: number, y: number, z: number) => {
    pos.push(x, y, z);
    depth.push(Math.max(0, y - sampleHeight(x, z)));
  };
  for (let iz = 0; iz < gridSize; iz++) {
    const z0 = -half + iz * step;
    const z1 = z0 + step;
    for (let ix = 0; ix < gridSize; ix++) {
      const x0 = -half + ix * step;
      const x1 = x0 + step;
      const minH = Math.min(
        sampleHeight(x0, z0),
        sampleHeight(x1, z0),
        sampleHeight(x0, z1),
        sampleHeight(x1, z1),
      );
      if (minH > WORLD_CONSTANTS.WATER_LEVEL + 1.2) continue;
      const y = WORLD_CONSTANTS.WATER_LEVEL;
      pushVertex(x0, y, z0);
      pushVertex(x0, y, z1);
      pushVertex(x1, y, z1);
      pushVertex(x0, y, z0);
      pushVertex(x1, y, z1);
      pushVertex(x1, y, z0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aDepth', new THREE.Float32BufferAttribute(depth, 1));
  return geo;
}

export function buildStaticWorldGeometry(): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  const stoneR = 0.34, stoneG = 0.36, stoneB = 0.38;
  const darkStoneR = 0.16, darkStoneG = 0.19, darkStoneB = 0.22;
  const woodR = 0.24, woodG = 0.17, woodB = 0.11;

  // 1. Central Sanctuary
  const sancY = 3.1;
  acc.cylinder(0, sancY - 1.2, 0, 9.2, 8.7, 1.4, 24, stoneR * 0.85, stoneG * 0.87, stoneB * 0.9);
  acc.cylinder(0, sancY + 0.2, 0, 6.4, 6.2, 0.22, 24, stoneR * 0.95, stoneG * 0.97, stoneB);
  acc.torusRing(0, sancY + 0.44, 0, 4.9, 0.11, 28, 6, 0.32, 0.84, 0.78, 0.55, false);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8 + Math.PI / 8;
    const px = Math.cos(a) * 7.8, pz = Math.sin(a) * 7.8;
    const broken = i === 2 || i === 6;
    const h = broken ? 3.4 : 6.1;
    acc.box(px, sancY + 0.35, pz, 1.35, 0.45, 1.35, stoneR * 0.8, stoneG * 0.82, stoneB * 0.85, 0, a);
    acc.cylinder(px, sancY + 0.5, pz, 0.52, 0.44, h, 8, stoneR, stoneG, stoneB);
    if (!broken) {
      acc.box(px, sancY + 0.5 + h, pz, 1.3, 0.4, 1.3, stoneR * 1.08, stoneG * 1.08, stoneB * 1.08, 0, a);
    }
  }
  acc.arch(0, sancY + 0.4, 0, 5.7, 8.6, 1.15, 1.35, 0, stoneR * 1.02, stoneG * 1.04, stoneB * 1.08);

  // 2. Lantern Pier
  const pierY = 1.05;
  for (let pz = 42; pz <= 51; pz++) {
    const shade = pz % 2 === 0 ? 0.94 : 1.06;
    acc.box(0, pierY, pz + 0.45, 4.9, 0.18, 0.88, woodR * shade, woodG * shade, woodB * shade);
  }
  for (const side of [-2.25, 2.25]) {
    for (const pz of [42.5, 46.5, 50.8]) {
      acc.cylinder(side, -1.6, pz, 0.22, 0.19, 3.65, 6, woodR * 0.72, woodG * 0.72, woodB * 0.72);
    }
  }
  acc.cylinder(-2, pierY + 0.08, 48, 0.75, 0.55, 1.05, 8, stoneR, stoneG, stoneB);

  // 3. Sunken Archway
  const archBaseY = sampleHeight(-41, 11) - 0.15;
  acc.cylinder(-41, archBaseY - 0.6, 11, 6.4, 6.1, 0.95, 16, stoneR * 0.84, stoneG * 0.86, stoneB * 0.88);
  acc.arch(-41, archBaseY + 0.2, 11, 7.2, 7.6, 1.05, 1.2, 0.28, stoneR * 0.94, stoneG * 0.98, stoneB * 1.02);
  acc.arch(-41, archBaseY - 0.1, 16.5, 7.2, 6.4, 0.95, 1.1, 0.28, stoneR * 0.82, stoneG * 0.88, stoneB * 0.92);
  acc.box(-35.2, archBaseY + 0.4, 13.5, 3.2, 0.75, 0.75, stoneR * 0.78, stoneG * 0.82, stoneB * 0.84, 0, 0.6);
  acc.cylinder(-41, archBaseY + 0.35, 11, 0.82, 0.58, 1.1, 8, stoneR, stoneG, stoneB);

  // 4. Whispering Monoliths
  const monoY = sampleHeight(40, 6);
  acc.cylinder(40, monoY - 0.6, 6, 8.2, 7.9, 0.85, 20, darkStoneR * 1.1, darkStoneG * 1.15, darkStoneB * 1.22);
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7;
    const mx = 40 + Math.cos(a) * 6.8, mz = 6 + Math.sin(a) * 6.8;
    const my = sampleHeight(mx, mz) - 0.35;
    const h = 4.6 + (i % 3) * 1.25;
    const tx = Math.cos(a) * 0.65, tz = Math.sin(a) * 0.65;
    acc.cylinder(mx, my, mz, 0.92, 0.46, h, 5, darkStoneR, darkStoneG, darkStoneB, 0, 0, true, tx, tz);
    acc.box(mx - Math.cos(a) * 0.55 + tx * 0.45, my + h * 0.5, mz - Math.sin(a) * 0.55 + tz * 0.45, 0.14, h * 0.52, 0.14, 0.35, 0.88, 0.8, 1.75, a);
  }
  acc.cylinder(40, monoY + 0.15, 6, 0.85, 0.6, 1.15, 8, darkStoneR * 1.3, darkStoneG * 1.35, darkStoneB * 1.4);

  // 5. North Ridge Watchtower
  const twX = 4, twZ = -46;
  const twY = sampleHeight(twX, twZ);
  acc.cylinder(twX, twY - 1.2, twZ, 6.2, 5.8, 1.55, 12, stoneR * 0.86, stoneG * 0.86, stoneB * 0.89);
  const pierCoords: Array<[number, number]> = [[-3.2, 3.0], [3.2, 3.0], [-3.2, -3.0], [3.2, -3.0]];
  for (const [ox, oz] of pierCoords) {
    const h = oz < 0 ? 11.2 : 8.6;
    acc.box(twX + ox, twY + h * 0.5, twZ + oz, 1.65, h, 1.65, stoneR * 0.92, stoneG * 0.92, stoneB * 0.95);
    acc.box(twX + ox, twY + h + 0.5, twZ + oz, 2.0, 0.8, 2.0, stoneR * 1.05, stoneG * 1.05, stoneB * 1.08);
  }
  acc.box(twX, twY + 5.2, twZ - 3.3, 5.8, 10.4, 1.15, stoneR * 0.82, stoneG * 0.84, stoneB * 0.86);
  acc.box(twX - 3.3, twY + 7.2, twZ, 1.0, 1.35, 5.6, stoneR * 0.95, stoneG * 0.95, stoneB * 0.95);
  acc.box(twX + 3.3, twY + 7.2, twZ, 1.0, 1.35, 5.6, stoneR * 0.95, stoneG * 0.95, stoneB * 0.95);
  acc.arch(twX, twY + 0.3, twZ + 3.0, 5.2, 7.6, 0.95, 1.25, 0, stoneR, stoneG, stoneB);
  acc.cylinder(twX, twY + 0.2, twZ, 0.85, 0.6, 1.25, 8, stoneR, stoneG, stoneB);

  // 6. Elder Grove Shrine
  const gX = -33, gZ = -35;
  const gY = sampleHeight(gX, gZ);
  acc.cylinder(gX, gY - 0.6, gZ, 5.4, 5.0, 0.85, 14, stoneR * 0.72, stoneG * 0.84, stoneB * 0.76);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    acc.pineTree(gX + Math.cos(a) * 4.3, gY - 0.1, gZ + Math.sin(a) * 4.3, 1.35, a);
  }
  acc.torusRing(gX, gY + 0.35, gZ, 3.1, 0.13, 22, 6, 0.45, 0.92, 0.56, 0.5, false);
  acc.cylinder(gX, gY + 0.25, gZ, 0.85, 0.58, 1.1, 8, stoneR * 0.76, stoneG * 0.88, stoneB * 0.8);

  // 7. Trail Lantern Posts
  for (const lp of LANTERNS) {
    const ly = sampleHeight(lp.x, lp.z);
    acc.cylinder(lp.x, ly - 0.25, lp.z, 0.12, 0.09, lp.height, 6, woodR * 0.8, woodG * 0.8, woodB * 0.8);
    acc.box(lp.x + 0.22, ly + lp.height - 0.2, lp.z, 0.52, 0.1, 0.12, woodR, woodG, woodB);
    acc.cone(lp.x + 0.42, ly + lp.height - 0.38, lp.z, 0.28, 0.18, 6, darkStoneR, darkStoneG, darkStoneB);
    acc.octahedron(lp.x + 0.42, ly + lp.height - 0.56, lp.z, 0.18, 0.24, 1.0, 0.78, 0.36, 1.65);
  }

  // 8. Lore Obelisk Stele Bases
  for (const note of LORE_NOTES) {
    const ny = sampleHeight(note.x, note.z);
    acc.box(note.x, ny + 0.15, note.z, 1.05, 0.45, 0.8, darkStoneR * 1.1, darkStoneG * 1.1, darkStoneB * 1.1);
    acc.box(note.x, ny + 1.25, note.z, 0.62, 1.9, 0.28, darkStoneR * 1.15, darkStoneG * 1.22, darkStoneB * 1.3);
    acc.cone(note.x, ny + 2.2, note.z, 0.38, 0.45, 4, darkStoneR * 1.15, darkStoneG * 1.22, darkStoneB * 1.3);
  }

  // 9. Ashen Ossuary (East Wing)
  const oX = WORLD_CONSTANTS.OSSUARY_X, oZ = WORLD_CONSTANTS.OSSUARY_Z;
  const oY = sampleHeight(oX, oZ);
  const ashR = 0.42, ashG = 0.43, ashB = 0.45;
  acc.cylinder(oX, oY - 0.8, oZ, 13.8, 13.2, 1.0, 20, ashR * 0.65, ashG * 0.66, ashB * 0.68);
  acc.torusRing(oX, oY + 0.24, oZ, 4.4, 0.14, 24, 6, 0.72, 0.76, 0.82, 0.35, false);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI * 2) / 10;
    if (Math.cos(a) < -0.78 && Math.abs(Math.sin(a)) < 0.45) continue;
    const px = oX + Math.cos(a) * 12.2, pz = oZ + Math.sin(a) * 12.2;
    const h = 6.2 + (i % 3) * 1.6;
    acc.cylinder(px, oY - 0.2, pz, 0.78, 0.45, h, 7, ashR, ashG, ashB, 0, 0, true, -Math.cos(a) * 1.35, -Math.sin(a) * 1.35);
    acc.box(px, oY + 0.25, pz, 1.65, 0.55, 1.65, ashR * 0.72, ashG * 0.72, ashB * 0.75, 0, a);
  }
  acc.arch(oX - 12.8, oY - 0.1, oZ, 6.2, 8.8, 1.15, 1.4, Math.PI * 0.5, ashR * 0.92, ashG * 0.93, ashB * 0.96);

  // 10. Mirror-Pool Sanctum (South Depths)
  const mX = WORLD_CONSTANTS.MIRROR_X, mZ = WORLD_CONSTANTS.MIRROR_Z;
  const mY = WORLD_CONSTANTS.WATER_LEVEL;
  acc.cylinder(mX, mY - 0.55, mZ + 6.5, 8.2, 7.8, 0.92, 16, 0.11, 0.16, 0.21);
  acc.arch(mX, mY + 0.15, mZ - 9.8, 8.2, 9.2, 1.35, 1.8, 0, 0.15, 0.2, 0.26);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    if (Math.sin(a) < -0.65) continue;
    const cx = mX + Math.cos(a) * 11.4, cz = mZ + Math.sin(a) * 11.4;
    const ch = 9.4 + (i % 2) * 2.2;
    acc.cylinder(cx, mY - 0.9, cz, 1.25, 0.72, ch, 7, 0.13, 0.18, 0.24, 0, 0, true, -Math.cos(a) * 2.2, -Math.sin(a) * 2.2);
    const mx = mX + Math.cos(a) * 9.5, mz = mZ + Math.sin(a) * 9.5;
    const mh = 0.55 + (i % 3) * 0.28;
    acc.cylinder(mx, mY + 0.1, mz, 0.09, 0.06, mh, 5, 0.24, 0.42, 0.46);
    acc.cone(mx, mY + 0.1 + mh, mz, 0.42 + (i % 2) * 0.16, 0.26, 7, 0.22, 0.95, 0.92, 1.65, 2.0);
    acc.cylinder(mx + 0.55, mY + 0.1, mz - 0.35, 0.07, 0.05, mh * 0.72, 5, 0.22, 0.4, 0.44);
    acc.cone(mx + 0.55, mY + 0.1 + mh * 0.72, mz - 0.35, 0.3, 0.2, 6, 0.28, 0.92, 0.98, 1.55, 1.95);
  }
  for (let ti = -1; ti <= 1; ti++) {
    acc.box(mX + ti * 2.9, mY + 0.08, mZ - 2.2, 2.2, 0.22, 2.2, 0.18, 0.26, 0.34);
    acc.box(mX + ti * 2.9, mY + 0.08, mZ + 2.6, 2.2, 0.22, 2.2, 0.18, 0.26, 0.34);
  }

  // 11. Clockwork Spire (North Summit)
  const sX = WORLD_CONSTANTS.SPIRE_X, sZ = WORLD_CONSTANTS.SPIRE_Z, sY = 14.35;
  const brassR = 0.72, brassG = 0.56, brassB = 0.28;
  acc.cylinder(sX, sY - 2.2, sZ, 12.6, 11.4, 2.2, 20, stoneR * 0.9, stoneG * 0.88, stoneB * 0.86);
  acc.torusRing(sX, sY + 0.05, sZ, 9.2, 0.16, 28, 6, brassR, brassG, brassB, 0.28, false);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6 + Math.PI / 6;
    if (Math.sin(a) > 0.72) continue;
    const px = sX + Math.cos(a) * 10.6, pz = sZ + Math.sin(a) * 10.6;
    acc.box(px, sY + 0.35, pz, 1.55, 0.7, 1.55, stoneR * 0.95, stoneG * 0.92, stoneB * 0.88, 0, a);
    acc.cylinder(px, sY + 0.5, pz, 0.62, 0.45, 8.8, 7, stoneR * 1.05, stoneG, stoneB * 0.92, 0, 0, true, -Math.cos(a) * 2.1, -Math.sin(a) * 2.1);
  }
  acc.torusRing(sX, sY + 9.2, sZ, 6.2, 0.16, 28, 6, brassR, brassG, brassB, 0.55, true);
  acc.torusRing(sX, sY + 9.2, sZ, 5.1, 0.12, 24, 6, brassR * 1.15, brassG * 1.05, brassB * 0.85, 0.65, false);

  // 12. Living Pine Forest
  TREE_POSITIONS.forEach(([tx, tz, sc], idx) => {
    acc.pineTree(tx, sampleHeight(tx, tz), tz, sc, idx * 1.37);
  });

  // 13. Moss-Topped Boulders
  ROCK_POSITIONS.forEach(([rx, rz, sc], idx) => {
    acc.boulder(rx, sampleHeight(rx, rz), rz, sc, idx * 2.13);
  });

  // 14. Fresh Drinking Spring Basins
  for (const sp of WATER_SPRINGS) {
    if (sp.id === 'spring_mirror') continue;
    const sy = sampleWalkableHeight(sp.x, sp.z);
    acc.cylinder(sp.x, sy - 0.15, sp.z, 1.38, 1.24, 0.45, 10, stoneR * 0.95, stoneG, stoneB * 1.05);
    acc.torusRing(sp.x, sy + 0.3, sp.z, 1.12, 0.14, 16, 6, stoneR * 1.08, stoneG * 1.12, stoneB * 1.16, 0, false);
    acc.cylinder(sp.x, sy + 0.18, sp.z, 1.02, 1.02, 0.1, 12, 0.24, 0.88, 0.98, 1.6, 1.9);
  }

  // 15. Campfire Stations
  for (const fire of CAMPFIRES) {
    const fy = sampleWalkableHeight(fire.x, fire.z);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      acc.box(fire.x + Math.cos(a) * 0.92, fy + 0.18, fire.z + Math.sin(a) * 0.92, 0.42, 0.36, 0.46, stoneR * 0.78, stoneG * 0.78, stoneB * 0.82, 0, a);
    }
    acc.box(fire.x, fy + 0.2, fire.z, 1.15, 0.18, 0.22, woodR * 0.9, woodG * 0.78, woodB * 0.6, 0, 0.45);
    acc.box(fire.x, fy + 0.26, fire.z, 1.12, 0.18, 0.22, woodR * 0.8, woodG * 0.72, woodB * 0.55, 0, -0.75);
    acc.cylinder(fire.x, fy + 0.05, fire.z, 0.68, 0.52, 0.12, 8, 1.0, 0.44, 0.12, 1.4, 1.9);
  }

  // 16. Brass Resonance Bells
  for (const bell of RESONANCE_BELLS) {
    const by = sampleWalkableHeight(bell.x, bell.z);
    acc.cylinder(bell.x - 0.85, by - 0.15, bell.z, 0.14, 0.11, 3.2, 6, woodR, woodG, woodB);
    acc.cylinder(bell.x + 0.85, by - 0.15, bell.z, 0.14, 0.11, 3.2, 6, woodR, woodG, woodB);
    acc.box(bell.x, by + 3.0, bell.z, 2.25, 0.24, 0.26, woodR * 1.1, woodG, woodB * 0.9);
    acc.cylinder(bell.x, by + 1.55, bell.z, 0.48, 0.22, 0.92, 10, 0.88, 0.68, 0.28, 1.15, 1.35);
    acc.octahedron(bell.x, by + 1.45, bell.z, 0.14, 0.18, 1.0, 0.86, 0.48, 1.2);
  }

  // 17. Cairn Base Stones
  for (const cairn of CAIRN_SITES) {
    const cy = sampleWalkableHeight(cairn.x, cairn.z);
    acc.cylinder(cairn.x, cy - 0.08, cairn.z, 0.92, 0.78, 0.22, 8, stoneR * 0.86, stoneG * 0.9, stoneB * 0.94);
    acc.box(cairn.x - 0.42, cy + 0.12, cairn.z + 0.35, 0.32, 0.18, 0.28, stoneR * 0.76, stoneG * 0.8, stoneB * 0.82, 0, 0.4);
    acc.box(cairn.x + 0.46, cy + 0.11, cairn.z - 0.28, 0.28, 0.16, 0.24, stoneR * 0.78, stoneG * 0.82, stoneB * 0.85, 0, 1.1);
  }

  // 18. Hunting Tool Supply Stumps
  for (const tool of HUNTING_TOOLS) {
    const ty = sampleWalkableHeight(tool.x, tool.z);
    acc.cylinder(tool.x, ty - 0.15, tool.z, 0.52, 0.46, 0.78, 7, woodR * 0.95, woodG * 0.9, woodB * 0.82);
    acc.torusRing(tool.x, ty + 0.64, tool.z, 0.48, 0.06, 14, 6, 0.92, 0.74, 0.36, 0.55, false);
  }

  return acc.build();
}

export function buildRelicCrystalGeometry(): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  acc.octahedron(0, 0, 0, 0.46, 0.85, 1, 1, 1, 1.9);
  acc.torusRing(0, 0, 0, 0.92, 0.045, 20, 6, 1, 0.95, 0.85, 1.3, false);
  return acc.build();
}

export function buildShardGeometry(): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  acc.octahedron(0, 0, 0, 0.24, 0.56, 0.52, 0.96, 1.0, 2.0);
  return acc.build();
}

export function buildLoreSigilGeometry(): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  acc.octahedron(0, 0, 0, 0.16, 0.28, 0.56, 0.92, 0.88, 1.6);
  return acc.build();
}

export function buildGateRingGeometry(majorR: number, minorR: number, r: number, g: number, b: number): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  acc.torusRing(0, 0, 0, majorR, minorR, 32, 6, r, g, b, 1.6, true);
  return acc.build();
}

export function buildGearGeometry(outerR: number, innerR: number, teeth: number, thickness: number, r: number, g: number, b: number): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  acc.cylinder(0, 0, 0, outerR, outerR, thickness, teeth, r, g, b);
  acc.torusRing(0, thickness + 0.04, 0, innerR, 0.14, 20, 6, r * 1.25, g * 1.15, b * 0.85, 0.25, false);
  for (let i = 0; i < teeth; i++) {
    const a = (i * Math.PI * 2) / teeth;
    acc.box(Math.cos(a) * (outerR + 0.34), thickness * 0.5, Math.sin(a) * (outerR + 0.34), 0.72, thickness * 1.05, 0.58, r * 1.08, g * 1.02, b * 0.92, 0, -a);
  }
  return acc.build();
}

export function buildSwitchPlateGeometry(): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  acc.cylinder(0, 0, 0, 1.35, 1.22, 0.22, 8, 1, 1, 1, 1.2, 1.75);
  return acc.build();
}

export function buildLockedMonolithGeometry(): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  acc.cylinder(0, 0, 0, 2.1, 1.55, 5.8, 6, 0.26, 0.28, 0.31);
  acc.cone(0, 5.8, 0, 1.55, 2.1, 6, 0.3, 0.32, 0.35);
  acc.torusRing(0, 2.6, 0, 2.02, 0.14, 18, 6, 0.95, 0.95, 1.0, 1.55, false);
  acc.torusRing(0, 4.2, 0, 1.82, 0.11, 18, 6, 0.72, 0.85, 0.96, 1.4, false);
  return acc.build();
}

export function buildIllusoryWallGeometry(width = 5.6, height = 5.8): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  acc.box(0, height * 0.5, 0, width, height, 0.65, 0.26, 0.74, 0.8, 1.65);
  return acc.build();
}

export function buildHollowWardenGeometry(): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  acc.cone(0, 0.35, 0, 1.08, 2.75, 7, 0.04, 0.04, 0.055);
  acc.box(0, 2.45, 0, 1.45, 1.15, 0.65, 0.05, 0.05, 0.07);
  acc.box(-0.92, 2.15, 0.48, 0.22, 1.45, 0.22, 0.06, 0.06, 0.08, 0, 0.25);
  acc.box(0.92, 2.15, 0.48, 0.22, 1.45, 0.22, 0.06, 0.06, 0.08, 0, -0.25);
  acc.octahedron(0, 3.38, 0.1, 0.38, 0.54, 0.72, 0.7, 0.68, 0.1);
  acc.cylinder(-0.34, 3.65, 0, 0.08, 0.02, 1.15, 5, 0.12, 0.1, 0.12, 0, 0, true, -0.45);
  acc.cylinder(0.34, 3.65, 0, 0.08, 0.02, 1.15, 5, 0.12, 0.1, 0.12, 0, 0, true, 0.45);
  acc.octahedron(-0.14, 3.44, 0.42, 0.075, 0.075, 1.0, 0.12, 0.1, 2.6);
  acc.octahedron(0.14, 3.44, 0.42, 0.075, 0.075, 1.0, 0.12, 0.1, 2.6);
  acc.torusRing(0, 3.48, -0.28, 0.96, 0.055, 18, 6, 1.0, 0.16, 0.14, 1.9, true);
  return acc.build();
}

export function buildPiranhaGeometry(): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  acc.box(0, 0.06, 0.04, 0.24, 0.28, 0.62, 0.2, 0.28, 0.34);
  acc.box(0, -0.07, 0.06, 0.22, 0.18, 0.54, 0.88, 0.18, 0.16, 1.25);
  acc.box(0, -0.02, 0.42, 0.2, 0.2, 0.24, 0.26, 0.3, 0.34);
  acc.box(0, 0, 0.54, 0.16, 0.055, 0.05, 0.96, 0.96, 0.92, 1.4);
  acc.octahedron(-0.11, 0.1, 0.36, 0.045, 0.045, 1.0, 0.22, 0.1, 2.4);
  acc.octahedron(0.11, 0.1, 0.36, 0.045, 0.045, 1.0, 0.22, 0.1, 2.4);
  acc.triFlat(0, 0.18, 0.24, 0, 0.56, -0.08, 0, 0.18, -0.26, 0.92, 0.22, 0.18, 1.2, 1.45, 1.1);
  acc.triFlat(0, 0.04, -0.26, 0, 0.3, -0.68, 0, -0.18, -0.68, 0.78, 0.2, 0.2, 1.1, 1.25, 1.25);
  return acc.build();
}

export function buildStagGeometry(): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  const cR = 0.62, cG = 0.44, cB = 0.28;
  const crR = 0.88, crG = 0.82, crB = 0.68;
  acc.box(0, 1.18, 0, 0.66, 0.62, 1.48, cR, cG, cB);
  acc.box(0, 0.88, -0.02, 0.54, 0.16, 1.24, crR, crG, crB);
  acc.box(-0.22, 0.46, 0.52, 0.14, 0.92, 0.14, cR * 0.82, cG * 0.82, cB * 0.82);
  acc.box(0.22, 0.46, 0.52, 0.14, 0.92, 0.14, cR * 0.82, cG * 0.82, cB * 0.82);
  acc.box(-0.22, 0.46, -0.52, 0.14, 0.92, 0.14, cR * 0.82, cG * 0.82, cB * 0.82);
  acc.box(0.22, 0.46, -0.52, 0.14, 0.92, 0.14, cR * 0.82, cG * 0.82, cB * 0.82);
  acc.box(0, 1.62, 0.68, 0.34, 0.72, 0.38, cR * 1.05, cG * 1.05, cB * 1.05);
  acc.box(0, 1.98, 0.88, 0.32, 0.3, 0.56, cR * 1.12, cG * 1.12, cB * 1.12);
  acc.box(0, 1.28, -0.78, 0.22, 0.2, 0.18, crR, crG, crB, 1.2);
  acc.cylinder(-0.14, 2.08, 0.78, 0.045, 0.02, 0.78, 5, 0.9, 0.86, 0.76, 1.1, 1.4, true, -0.34, -0.08);
  acc.cylinder(0.14, 2.08, 0.78, 0.045, 0.02, 0.78, 5, 0.9, 0.86, 0.76, 1.1, 1.4, true, 0.34, -0.08);
  acc.cylinder(-0.28, 2.42, 0.74, 0.03, 0.015, 0.42, 4, 0.92, 0.88, 0.78, 1.2, 1.5, true, -0.22, 0.18);
  acc.cylinder(0.28, 2.42, 0.74, 0.03, 0.015, 0.42, 4, 0.92, 0.88, 0.78, 1.2, 1.5, true, 0.22, 0.18);
  return acc.build();
}

export function buildRabbitGeometry(): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  const fR = 0.82, fG = 0.8, fB = 0.76;
  acc.box(0, 0.28, 0, 0.36, 0.32, 0.56, fR, fG, fB, 1.1);
  acc.box(0, 0.16, -0.14, 0.4, 0.22, 0.3, fR * 0.92, fG * 0.92, fB * 0.92);
  acc.box(0, 0.07, 0.24, 0.28, 0.12, 0.18, fR * 0.88, fG * 0.88, fB * 0.88);
  acc.box(0, 0.44, 0.28, 0.26, 0.24, 0.28, fR * 1.06, fG * 1.06, fB * 1.06, 1.15);
  acc.box(-0.08, 0.7, 0.24, 0.065, 0.32, 0.09, fR, fG * 0.94, fB * 0.92, 1.18);
  acc.box(0.08, 0.7, 0.24, 0.065, 0.32, 0.09, fR, fG * 0.94, fB * 0.92, 1.18);
  acc.octahedron(0, 0.28, -0.34, 0.1, 0.1, 1.0, 0.98, 0.95, 0.35);
  return acc.build();
}

export function buildFlameGeometry(): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  acc.cone(0, 0, 0, 0.42, 1.18, 6, 1.0, 0.52, 0.12, 1.65, 2.2);
  acc.cone(0.16, 0, 0.08, 0.26, 0.82, 5, 1.0, 0.82, 0.26, 1.85, 2.3);
  acc.cone(-0.14, 0, -0.1, 0.24, 0.74, 5, 1.0, 0.38, 0.08, 1.55, 2.0);
  return acc.build();
}

export function buildHerbGeometry(): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  acc.cylinder(0, 0, 0, 0.05, 0.04, 0.42, 5, 0.22, 0.56, 0.38);
  acc.cone(0, 0.28, 0, 0.36, 0.24, 6, 0.88, 1.0, 0.92, 1.4, 1.85);
  acc.octahedron(0, 0.58, 0, 0.14, 0.2, 1, 1, 1, 1.75);
  return acc.build();
}

export function buildCairnStackGeometry(): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  acc.cylinder(0, 0.2, 0, 0.54, 0.48, 0.28, 7, 0.44, 0.48, 0.52);
  acc.cylinder(0.04, 0.48, -0.02, 0.4, 0.35, 0.24, 7, 0.5, 0.54, 0.58);
  acc.cylinder(-0.03, 0.72, 0.03, 0.3, 0.25, 0.21, 7, 0.56, 0.6, 0.64);
  acc.cylinder(0.01, 0.93, 0, 0.2, 0.16, 0.18, 6, 0.62, 0.66, 0.7);
  acc.octahedron(0, 1.24, 0, 0.15, 0.16, 0.36, 0.94, 0.92, 1.85);
  return acc.build();
}

export function buildToolGeometry(kind: ToolKind): THREE.BufferGeometry {
  const acc = new GeoBuilder();
  switch (kind) {
    case ToolKind.KNIFE:
      acc.box(0, -0.22, 0, 0.12, 0.38, 0.1, 0.34, 0.2, 0.12);
      acc.box(0, -0.02, 0, 0.36, 0.07, 0.12, 0.88, 0.7, 0.3, 1.2);
      acc.box(0, 0.28, 0, 0.1, 0.56, 0.05, 0.88, 0.94, 0.98, 1.55);
      break;
    case ToolKind.BOW:
      acc.torusRing(0, 0, 0, 0.58, 0.055, 18, 5, 0.62, 0.42, 0.22, 0.25, true);
      acc.box(0, 0, 0, 0.04, 1.12, 0.04, 0.98, 0.94, 0.84, 1.4);
      break;
    case ToolKind.ROD:
      acc.cylinder(0, -0.45, 0, 0.055, 0.025, 1.45, 6, 0.56, 0.38, 0.18, 0, 0, true, 0.48);
      acc.octahedron(0.48, 0.22, 0, 0.11, 0.11, 0.34, 0.92, 1.0, 1.85);
      acc.box(0.48, 0.58, 0, 0.025, 0.72, 0.025, 0.88, 0.96, 1.0, 1.4);
      break;
    case ToolKind.SNARE:
      acc.torusRing(0, 0.05, 0, 0.44, 0.06, 14, 5, 0.84, 0.72, 0.4, 0.85, false);
      acc.octahedron(0, 0.12, 0, 0.14, 0.14, 1.0, 0.72, 0.32, 1.6);
      break;
  }
  return acc.build();
}

export function buildBeamGeometry(radius = 0.6, height = 42): THREE.BufferGeometry {
  const pos: number[] = [];
  const ext: number[] = [];
  const segs = 12;
  for (let i = 0; i < segs; i++) {
    const a0 = (i * Math.PI * 2) / segs;
    const a1 = ((i + 1) * Math.PI * 2) / segs;
    const x0 = Math.cos(a0) * radius, z0 = Math.sin(a0) * radius;
    const x1 = Math.cos(a1) * radius, z1 = Math.sin(a1) * radius;
    const rt = radius * 1.45;
    const tx0 = Math.cos(a0) * rt, tz0 = Math.sin(a0) * rt;
    const tx1 = Math.cos(a1) * rt, tz1 = Math.sin(a1) * rt;
    pos.push(x0, 0, z0, tx0, height, tz0, tx1, height, tz1, x0, 0, z0, tx1, height, tz1, x1, 0, z1);
    ext.push(0, 1, 1, 0, 1, 0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aExtra', new THREE.Float32BufferAttribute(ext, 1));
  return geo;
}

export function buildParticlesGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const ext: number[] = [];
  let s = 77312 >>> 0;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const push = (x: number, y: number, z: number, r: number, g: number, b: number, ph: number) => {
    pos.push(x, y, z);
    col.push(r, g, b);
    ext.push(ph);
  };

  for (let i = 0; i < 210; i++) {
    const angle = rnd() * Math.PI * 2;
    const dist = 3 + Math.sqrt(rnd()) * 78;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const y = Math.max(sampleHeight(x, z), WORLD_CONSTANTS.WATER_LEVEL) + 0.8 + rnd() * 5.2;
    const warm = rnd() > 0.45;
    push(x, y, z, warm ? 1.0 : 0.36, warm ? 0.8 : 0.96, warm ? 0.38 : 0.84, rnd() * 100);
  }
  for (const relic of RELICS) {
    const by = sampleWalkableHeight(relic.x, relic.z);
    for (let j = 0; j < 22; j++) {
      const a = rnd() * Math.PI * 2;
      const d = 0.8 + rnd() * 4.5;
      push(relic.x + Math.cos(a) * d, by + 0.9 + rnd() * 6.5, relic.z + Math.sin(a) * d, relic.r, relic.g, relic.b, rnd() * 100);
    }
  }
  for (let i = 0; i < 65; i++) {
    const a = rnd() * Math.PI * 2, d = rnd() * 17;
    push(WORLD_CONSTANTS.OSSUARY_X + Math.cos(a) * d, 4.2 + rnd() * 9.5, WORLD_CONSTANTS.OSSUARY_Z + Math.sin(a) * d, 0.84, 0.86, 0.89, rnd() * 100);
  }
  for (let i = 0; i < 55; i++) {
    const a = rnd() * Math.PI * 2, d = rnd() * 14;
    push(WORLD_CONSTANTS.MIRROR_X + Math.cos(a) * d, 0.7 + rnd() * 5.8, WORLD_CONSTANTS.MIRROR_Z + Math.sin(a) * d, 0.24, 0.96, 0.94, rnd() * 100);
  }
  for (let i = 0; i < 65; i++) {
    const a = rnd() * Math.PI * 2, d = rnd() * 13;
    push(WORLD_CONSTANTS.SPIRE_X + Math.cos(a) * d, 14.8 + rnd() * 10, WORLD_CONSTANTS.SPIRE_Z + Math.sin(a) * d, 1.0, 0.84, 0.44, rnd() * 100);
  }
  for (const fire of CAMPFIRES) {
    const fy = sampleWalkableHeight(fire.x, fire.z);
    for (let i = 0; i < 14; i++) {
      const a = rnd() * Math.PI * 2, d = rnd() * 0.85;
      push(fire.x + Math.cos(a) * d, fy + 0.5 + rnd() * 3.8, fire.z + Math.sin(a) * d, 1.0, 0.54, 0.18, rnd() * 100);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aExtra', new THREE.Float32BufferAttribute(ext, 1));
  return geo;
}

package com.example.engine

import android.opengl.GLES20
import com.example.game.WorldData
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * GPU vertex buffer storing interleaved [px, py, pz, nx, ny, nz, cr, cg, cb, extra] (10 floats/vert).
 */
class GpuMesh(
    val vboId: Int,
    val vertexCount: Int,
    val drawMode: Int = GLES20.GL_TRIANGLES,
) {
    companion object {
        const val FLOATS_PER_VERTEX = 10
        const val STRIDE_BYTES = FLOATS_PER_VERTEX * 4
    }

    fun bindAndDraw(aPos: Int, aNormal: Int, aColor: Int, aExtra: Int) {
        if (vertexCount <= 0 || vboId == 0) return
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, vboId)
        if (aPos >= 0) {
            GLES20.glEnableVertexAttribArray(aPos)
            GLES20.glVertexAttribPointer(aPos, 3, GLES20.GL_FLOAT, false, STRIDE_BYTES, 0)
        }
        if (aNormal >= 0) {
            GLES20.glEnableVertexAttribArray(aNormal)
            GLES20.glVertexAttribPointer(aNormal, 3, GLES20.GL_FLOAT, false, STRIDE_BYTES, 12)
        }
        if (aColor >= 0) {
            GLES20.glEnableVertexAttribArray(aColor)
            GLES20.glVertexAttribPointer(aColor, 3, GLES20.GL_FLOAT, false, STRIDE_BYTES, 24)
        }
        if (aExtra >= 0) {
            GLES20.glEnableVertexAttribArray(aExtra)
            GLES20.glVertexAttribPointer(aExtra, 1, GLES20.GL_FLOAT, false, STRIDE_BYTES, 36)
        }
        GLES20.glDrawArrays(drawMode, 0, vertexCount)
    }

    fun release() {
        if (vboId != 0) {
            GLES20.glDeleteBuffers(1, intArrayOf(vboId), 0)
        }
    }
}

private class VertexAccumulator(initialCapacityFloats: Int = 8192) {
    private var data = FloatArray(initialCapacityFloats)
    var floatCount = 0
        private set

    fun push(
        x: Float, y: Float, z: Float,
        nx: Float, ny: Float, nz: Float,
        r: Float, g: Float, b: Float,
        extra: Float = 0f,
    ) {
        if (floatCount + 10 > data.size) {
            data = data.copyOf(data.size * 2)
        }
        val i = floatCount
        data[i] = x; data[i + 1] = y; data[i + 2] = z
        data[i + 3] = nx; data[i + 4] = ny; data[i + 5] = nz
        data[i + 6] = r; data[i + 7] = g; data[i + 8] = b
        data[i + 9] = extra
        floatCount += 10
    }

    fun triFlat(
        ax: Float, ay: Float, az: Float,
        bx: Float, by: Float, bz: Float,
        cx: Float, cy: Float, cz: Float,
        r: Float, g: Float, b: Float,
        extraA: Float = 0f, extraB: Float = 0f, extraC: Float = 0f,
    ) {
        val ux = bx - ax; val uy = by - ay; val uz = bz - az
        val vx = cx - ax; val vy = cy - ay; val vz = cz - az
        var nx = uy * vz - uz * vy
        var ny = uz * vx - ux * vz
        var nz = ux * vy - uy * vx
        val len = sqrt(nx * nx + ny * ny + nz * nz).coerceAtLeast(0.0001f)
        nx /= len; ny /= len; nz /= len
        push(ax, ay, az, nx, ny, nz, r, g, b, extraA)
        push(bx, by, bz, nx, ny, nz, r, g, b, extraB)
        push(cx, cy, cz, nx, ny, nz, r, g, b, extraC)
    }

    fun quadFlat(
        ax: Float, ay: Float, az: Float,
        bx: Float, by: Float, bz: Float,
        cx: Float, cy: Float, cz: Float,
        dx: Float, dy: Float, dz: Float,
        r: Float, g: Float, b: Float,
        extra: Float = 0f,
    ) {
        triFlat(ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b, extra, extra, extra)
        triFlat(ax, ay, az, cx, cy, cz, dx, dy, dz, r, g, b, extra, extra, extra)
    }

    fun box(
        cx: Float, cy: Float, cz: Float,
        sx: Float, sy: Float, sz: Float,
        r: Float, g: Float, b: Float,
        extra: Float = 0f,
        rotY: Float = 0f,
    ) {
        val hx = sx * 0.5f; val hy = sy * 0.5f; val hz = sz * 0.5f
        val c = cos(rotY); val s = sin(rotY)
        fun rx(lx: Float, lz: Float) = cx + lx * c - lz * s
        fun rz(lx: Float, lz: Float) = cz + lx * s + lz * c

        val x0 = -hx; val x1 = hx; val z0 = -hz; val z1 = hz
        val y0 = cy - hy; val y1 = cy + hy

        // Front (+Z)
        quadFlat(rx(x0, z1), y0, rz(x0, z1), rx(x1, z1), y0, rz(x1, z1), rx(x1, z1), y1, rz(x1, z1), rx(x0, z1), y1, rz(x0, z1), r, g, b, extra)
        // Back (-Z)
        quadFlat(rx(x1, z0), y0, rz(x1, z0), rx(x0, z0), y0, rz(x0, z0), rx(x0, z0), y1, rz(x0, z0), rx(x1, z0), y1, rz(x1, z0), r, g, b, extra)
        // Left (-X)
        quadFlat(rx(x0, z0), y0, rz(x0, z0), rx(x0, z1), y0, rz(x0, z1), rx(x0, z1), y1, rz(x0, z1), rx(x0, z0), y1, rz(x0, z0), r, g, b, extra)
        // Right (+X)
        quadFlat(rx(x1, z1), y0, rz(x1, z1), rx(x1, z0), y0, rz(x1, z0), rx(x1, z0), y1, rz(x1, z0), rx(x1, z1), y1, rz(x1, z1), r, g, b, extra)
        // Top (+Y) - slightly brightened by sky bounce
        val tr = min(r * 1.12f, 1f); val tg = min(g * 1.12f, 1f); val tb = min(b * 1.12f, 1f)
        quadFlat(rx(x0, z1), y1, rz(x0, z1), rx(x1, z1), y1, rz(x1, z1), rx(x1, z0), y1, rz(x1, z0), rx(x0, z0), y1, rz(x0, z0), tr, tg, tb, extra)
        // Bottom (-Y)
        quadFlat(rx(x0, z0), y0, rz(x0, z0), rx(x1, z0), y0, rz(x1, z0), rx(x1, z1), y0, rz(x1, z1), rx(x0, z1), y0, rz(x0, z1), r * 0.65f, g * 0.65f, b * 0.65f, extra)
    }

    fun cylinder(
        cx: Float, y0: Float, cz: Float,
        rBottom: Float, rTop: Float, height: Float,
        segments: Int,
        r: Float, g: Float, b: Float,
        extraBottom: Float = 0f,
        extraTop: Float = 0f,
        capTop: Boolean = true,
        tiltX: Float = 0f,
        tiltZ: Float = 0f,
    ) {
        val y1 = y0 + height
        for (i in 0 until segments) {
            val a0 = i * (2f * PI.toFloat() / segments)
            val a1 = (i + 1) * (2f * PI.toFloat() / segments)
            val bx0 = cx + cos(a0) * rBottom; val bz0 = cz + sin(a0) * rBottom
            val bx1 = cx + cos(a1) * rBottom; val bz1 = cz + sin(a1) * rBottom
            val tx0 = cx + cos(a0) * rTop + tiltX; val tz0 = cz + sin(a0) * rTop + tiltZ
            val tx1 = cx + cos(a1) * rTop + tiltX; val tz1 = cz + sin(a1) * rTop + tiltZ

            triFlat(bx0, y0, bz0, tx0, y1, tz0, tx1, y1, tz1, r, g, b, extraBottom, extraTop, extraTop)
            triFlat(bx0, y0, bz0, tx1, y1, tz1, bx1, y0, bz1, r, g, b, extraBottom, extraTop, extraBottom)
            if (capTop && rTop > 0.01f) {
                triFlat(cx + tiltX, y1, cz + tiltZ, tx1, y1, tz1, tx0, y1, tz0, min(r * 1.12f, 1f), min(g * 1.12f, 1f), min(b * 1.12f, 1f), extraTop, extraTop, extraTop)
            }
        }
    }

    fun cone(
        cx: Float, y0: Float, cz: Float,
        radius: Float, height: Float,
        segments: Int,
        r: Float, g: Float, b: Float,
        extraBase: Float = 0f,
        extraTip: Float = 0f,
    ) {
        val tipY = y0 + height
        for (i in 0 until segments) {
            val a0 = i * (2f * PI.toFloat() / segments)
            val a1 = (i + 1) * (2f * PI.toFloat() / segments)
            val x0 = cx + cos(a0) * radius; val z0 = cz + sin(a0) * radius
            val x1 = cx + cos(a1) * radius; val z1 = cz + sin(a1) * radius
            val shade = 0.88f + 0.12f * sin(a0)
            triFlat(x0, y0, z0, cx, tipY, cz, x1, y0, z1, r * shade, g * shade, b * shade, extraBase, extraTip, extraBase)
            // underside slightly darker
            triFlat(cx, y0, cz, x0, y0, z0, x1, y0, z1, r * 0.45f, g * 0.45f, b * 0.45f, extraBase, extraBase, extraBase)
        }
    }

    fun arch(
        cx: Float, baseY: Float, cz: Float,
        span: Float, height: Float,
        thickness: Float, depth: Float,
        rotY: Float,
        r: Float, g: Float, b: Float,
    ) {
        val c = cos(rotY); val s = sin(rotY)
        fun wx(lx: Float, lz: Float) = cx + lx * c - lz * s
        fun wz(lx: Float, lz: Float) = cz + lx * s + lz * c

        val pillarH = height * 0.56f
        val halfSpan = span * 0.5f
        val outerR = halfSpan + thickness * 0.5f
        val innerR = max(halfSpan - thickness * 0.5f, 0.5f)
        val archCy = baseY + pillarH

        // Twin standing stone piers + plinths
        box(wx(-halfSpan, 0f), baseY + 0.25f, wz(-halfSpan, 0f), thickness * 1.45f, 0.5f, depth * 1.35f, r * 0.85f, g * 0.85f, b * 0.88f, rotY = rotY)
        box(wx(halfSpan, 0f), baseY + 0.25f, wz(halfSpan, 0f), thickness * 1.45f, 0.5f, depth * 1.35f, r * 0.85f, g * 0.85f, b * 0.88f, rotY = rotY)
        box(wx(-halfSpan, 0f), baseY + pillarH * 0.5f, wz(-halfSpan, 0f), thickness, pillarH, depth, r, g, b, rotY = rotY)
        box(wx(halfSpan, 0f), baseY + pillarH * 0.5f, wz(halfSpan, 0f), thickness, pillarH, depth, r, g, b, rotY = rotY)
        // Capitals
        box(wx(-halfSpan, 0f), archCy, wz(-halfSpan, 0f), thickness * 1.3f, 0.35f, depth * 1.25f, r * 1.08f, g * 1.08f, b * 1.08f, rotY = rotY)
        box(wx(halfSpan, 0f), archCy, wz(halfSpan, 0f), thickness * 1.3f, 0.35f, depth * 1.25f, r * 1.08f, g * 1.08f, b * 1.08f, rotY = rotY)

        // Voussoir curved stone arch segments
        val segs = 11
        val hd = depth * 0.5f
        for (i in 0 until segs) {
            val a0 = PI.toFloat() * i / segs
            val a1 = PI.toFloat() * (i + 1) / segs
            val ix0 = cos(a0) * innerR; val iy0 = archCy + sin(a0) * innerR * 0.92f
            val ix1 = cos(a1) * innerR; val iy1 = archCy + sin(a1) * innerR * 0.92f
            val ox0 = cos(a0) * outerR; val oy0 = archCy + sin(a0) * outerR * 0.92f
            val ox1 = cos(a1) * outerR; val oy1 = archCy + sin(a1) * outerR * 0.92f
            val shade = if (i % 2 == 0) 0.94f else 1.05f
            val sr = r * shade; val sg = g * shade; val sb = b * shade

            // Front face
            quadFlat(wx(ox0, hd), oy0, wz(ox0, hd), wx(ox1, hd), oy1, wz(ox1, hd), wx(ix1, hd), iy1, wz(ix1, hd), wx(ix0, hd), iy0, wz(ix0, hd), sr, sg, sb)
            // Back face
            quadFlat(wx(ix0, -hd), iy0, wz(ix0, -hd), wx(ix1, -hd), iy1, wz(ix1, -hd), wx(ox1, -hd), oy1, wz(ox1, -hd), wx(ox0, -hd), oy0, wz(ox0, -hd), sr, sg, sb)
            // Outer rim
            quadFlat(wx(ox0, -hd), oy0, wz(ox0, -hd), wx(ox1, -hd), oy1, wz(ox1, -hd), wx(ox1, hd), oy1, wz(ox1, hd), wx(ox0, hd), oy0, wz(ox0, hd), sr * 1.1f, sg * 1.1f, sb * 1.1f)
            // Inner soffit
            quadFlat(wx(ix0, hd), iy0, wz(ix0, hd), wx(ix1, hd), iy1, wz(ix1, hd), wx(ix1, -hd), iy1, wz(ix1, -hd), wx(ix0, -hd), iy0, wz(ix0, -hd), sr * 0.72f, sg * 0.72f, sb * 0.72f)
        }
        // Keystone accent at peak
        box(wx(0f, 0f), archCy + (innerR + outerR) * 0.46f, wz(0f, 0f), thickness * 0.85f, thickness * 1.35f, depth * 1.18f, r * 1.15f, g * 1.12f, b * 1.05f, rotY = rotY)
    }

    fun pineTree(x: Float, baseY: Float, z: Float, scale: Float, seed: Float) {
        val trunkH = 3.2f * scale
        // Trunk
        cylinder(x, baseY - 0.3f, z, 0.34f * scale, 0.16f * scale, trunkH, 6, 0.17f, 0.12f, 0.09f)
        // Layered jagged stylized pine canopy with gentle wind sway encoded in extra
        val tierCount = 4
        val gTint = 0.03f * sin(seed * 5f)
        for (t in 0 until tierCount) {
            val frac = t.toFloat() / (tierCount - 1)
            val tierY = baseY + (1.6f + t * 1.55f) * scale
            val radius = (2.25f - frac * 1.25f) * scale
            val h = (2.5f - frac * 0.45f) * scale
            val swayBase = 0.10f + frac * 0.25f
            val swayTip = 0.25f + frac * 0.55f
            val r = 0.055f + frac * 0.045f
            val g = 0.155f + frac * 0.09f + gTint
            val b = 0.135f + frac * 0.07f
            cone(x, tierY, z, radius, h, 7, r, g, b, swayBase, swayTip)
        }
    }

    fun boulder(x: Float, baseY: Float, z: Float, scale: Float, seed: Float) {
        val sides = 7
        val h = 1.1f * scale
        val rBase = 1.15f * scale
        val topY = baseY + h
        val centerOffX = cos(seed) * 0.2f * scale
        val centerOffZ = sin(seed) * 0.2f * scale
        for (i in 0 until sides) {
            val a0 = i * (2f * PI.toFloat() / sides) + seed
            val a1 = (i + 1) * (2f * PI.toFloat() / sides) + seed
            val rad0 = rBase * (0.78f + 0.34f * absSin(a0 * 2.1f + seed))
            val rad1 = rBase * (0.78f + 0.34f * absSin(a1 * 2.1f + seed))
            val mRad0 = rad0 * 0.68f
            val mRad1 = rad1 * 0.68f
            val midY = baseY + h * (0.58f + 0.14f * sin(a0 * 1.7f))

            val bx0 = x + cos(a0) * rad0; val bz0 = z + sin(a0) * rad0
            val bx1 = x + cos(a1) * rad1; val bz1 = z + sin(a1) * rad1
            val mx0 = x + cos(a0) * mRad0 + centerOffX; val mz0 = z + sin(a0) * mRad0 + centerOffZ
            val mx1 = x + cos(a1) * mRad1 + centerOffX; val mz1 = z + sin(a1) * mRad1 + centerOffZ

            triFlat(bx0, baseY - 0.35f, bz0, mx0, midY, mz0, mx1, midY, mz1, 0.17f, 0.20f, 0.22f)
            triFlat(bx0, baseY - 0.35f, bz0, mx1, midY, mz1, bx1, baseY - 0.35f, bz1, 0.15f, 0.18f, 0.20f)
            // Moss-kissed rock top
            triFlat(mx0, midY, mz0, x + centerOffX, topY, z + centerOffZ, mx1, midY, mz1, 0.16f, 0.24f, 0.20f)
        }
    }

    private fun absSin(v: Float): Float = kotlin.math.abs(sin(v))

    fun octahedron(cx: Float, cy: Float, cz: Float, rx: Float, ry: Float, r: Float, g: Float, b: Float, emissive: Float) {
        val ext = 1f + emissive
        val topY = cy + ry
        val botY = cy - ry
        val pts = arrayOf(
            floatArrayOf(cx + rx, cy, cz),
            floatArrayOf(cx, cy, cz + rx),
            floatArrayOf(cx - rx, cy, cz),
            floatArrayOf(cx, cy, cz - rx),
        )
        for (i in 0 until 4) {
            val a = pts[i]
            val c = pts[(i + 1) % 4]
            val shade = if (i % 2 == 0) 1.0f else 0.85f
            triFlat(a[0], a[1], a[2], cx, topY, cz, c[0], c[1], c[2], r * shade, g * shade, b * shade, ext, ext, ext)
            triFlat(c[0], c[1], c[2], cx, botY, cz, a[0], a[1], a[2], r * shade * 0.78f, g * shade * 0.78f, b * shade * 0.78f, ext, ext, ext)
        }
    }

    fun torusRing(
        cx: Float, cy: Float, cz: Float,
        majorR: Float, minorR: Float,
        majorSegs: Int, minorSegs: Int,
        r: Float, g: Float, b: Float,
        emissive: Float,
        verticalPlane: Boolean,
    ) {
        val ext = if (emissive > 0f) 1f + emissive else 0f
        for (i in 0 until majorSegs) {
            val u0 = i * (2f * PI.toFloat() / majorSegs)
            val u1 = (i + 1) * (2f * PI.toFloat() / majorSegs)
            for (j in 0 until minorSegs) {
                val v0 = j * (2f * PI.toFloat() / minorSegs)
                val v1 = (j + 1) * (2f * PI.toFloat() / minorSegs)

                fun pt(u: Float, v: Float): FloatArray {
                    val radial = majorR + minorR * cos(v)
                    return if (verticalPlane) {
                        floatArrayOf(cx + radial * cos(u), cy + radial * sin(u), cz + minorR * sin(v))
                    } else {
                        floatArrayOf(cx + radial * cos(u), cy + minorR * sin(v), cz + radial * sin(u))
                    }
                }
                val p00 = pt(u0, v0)
                val p10 = pt(u1, v0)
                val p11 = pt(u1, v1)
                val p01 = pt(u0, v1)
                quadFlat(
                    p00[0], p00[1], p00[2],
                    p10[0], p10[1], p10[2],
                    p11[0], p11[1], p11[2],
                    p01[0], p01[1], p01[2],
                    r, g, b, ext
                )
            }
        }
    }

    fun upload(drawMode: Int = GLES20.GL_TRIANGLES): GpuMesh {
        val buf = ByteBuffer.allocateDirect(floatCount * 4)
            .order(ByteOrder.nativeOrder())
            .asFloatBuffer()
        buf.put(data, 0, floatCount)
        buf.position(0)
        val ids = IntArray(1)
        GLES20.glGenBuffers(1, ids, 0)
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, ids[0])
        GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER, floatCount * 4, buf, GLES20.GL_STATIC_DRAW)
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, 0)
        return GpuMesh(ids[0], floatCount / GpuMesh.FLOATS_PER_VERTEX, drawMode)
    }
}

object MeshBuilder {

    fun buildSkyDome(radius: Float = 155f): GpuMesh {
        val acc = VertexAccumulator(16000)
        val stacks = 14
        val slices = 28
        for (i in 0 until stacks) {
            val phi0 = (-0.15f + (i.toFloat() / stacks) * 1.15f) * (PI.toFloat() * 0.5f)
            val phi1 = (-0.15f + ((i + 1).toFloat() / stacks) * 1.15f) * (PI.toFloat() * 0.5f)
            val y0 = sin(phi0) * radius; val r0 = cos(phi0) * radius
            val y1 = sin(phi1) * radius; val r1 = cos(phi1) * radius
            for (j in 0 until slices) {
                val th0 = j * (2f * PI.toFloat() / slices)
                val th1 = (j + 1) * (2f * PI.toFloat() / slices)
                acc.push(cos(th0) * r0, y0, sin(th0) * r0, 0f, 1f, 0f, 1f, 1f, 1f, 0f)
                acc.push(cos(th0) * r1, y1, sin(th0) * r1, 0f, 1f, 0f, 1f, 1f, 1f, 0f)
                acc.push(cos(th1) * r1, y1, sin(th1) * r1, 0f, 1f, 0f, 1f, 1f, 1f, 0f)
                acc.push(cos(th0) * r0, y0, sin(th0) * r0, 0f, 1f, 0f, 1f, 1f, 1f, 0f)
                acc.push(cos(th1) * r1, y1, sin(th1) * r1, 0f, 1f, 0f, 1f, 1f, 1f, 0f)
                acc.push(cos(th1) * r0, y0, sin(th1) * r0, 0f, 1f, 0f, 1f, 1f, 1f, 0f)
            }
        }
        return acc.upload()
    }

    fun buildTerrain(gridSize: Int = 64): GpuMesh {
        val half = WorldData.WORLD_HALF_SIZE
        val step = (half * 2f) / gridSize
        val stride = gridSize + 1
        val heights = FloatArray(stride * stride)
        val normals = Array(stride * stride) { com.example.game.Vec3(0f, 1f, 0f) }
        val pathMask = FloatArray(stride * stride)

        for (iz in 0..gridSize) {
            val z = -half + iz * step
            for (ix in 0..gridSize) {
                val x = -half + ix * step
                val idx = iz * stride + ix
                heights[idx] = WorldData.sampleHeight(x, z)
                val pd = WorldData.distanceToPath(x, z)
                pathMask[idx] = (1f - (pd / 3.4f)).coerceIn(0f, 1f)
            }
        }

        // Fast central-difference normals derived directly from cached heights
        val twoStep = 2f * step
        for (iz in 0..gridSize) {
            val zPrev = (iz - 1).coerceAtLeast(0)
            val zNext = (iz + 1).coerceAtMost(gridSize)
            for (ix in 0..gridSize) {
                val xPrev = (ix - 1).coerceAtLeast(0)
                val xNext = (ix + 1).coerceAtMost(gridSize)
                val hL = heights[iz * stride + xPrev]
                val hR = heights[iz * stride + xNext]
                val hD = heights[zPrev * stride + ix]
                val hU = heights[zNext * stride + ix]
                val nx = hL - hR
                val nz = hD - hU
                val len = sqrt(nx * nx + twoStep * twoStep + nz * nz).coerceAtLeast(0.0001f)
                normals[iz * stride + ix] = com.example.game.Vec3(nx / len, twoStep / len, nz / len)
            }
        }

        val acc = VertexAccumulator(gridSize * gridSize * 60)
        for (iz in 0 until gridSize) {
            val z0 = -half + iz * step
            val z1 = z0 + step
            for (ix in 0 until gridSize) {
                val x0 = -half + ix * step
                val x1 = x0 + step
                val i00 = iz * stride + ix
                val i10 = iz * stride + ix + 1
                val i01 = (iz + 1) * stride + ix
                val i11 = (iz + 1) * stride + ix + 1

                fun v(x: Float, z: Float, idx: Int) {
                    val n = normals[idx]
                    acc.push(x, heights[idx], z, n.x, n.y, n.z, 1f, 1f, 1f, pathMask[idx])
                }
                v(x0, z0, i00); v(x0, z1, i01); v(x1, z1, i11)
                v(x0, z0, i00); v(x1, z1, i11); v(x1, z0, i10)
            }
        }
        return acc.upload()
    }

    fun buildWaterPlane(gridSize: Int = 28): GpuMesh {
        val half = 108f
        val step = (half * 2f) / gridSize
        val acc = VertexAccumulator(gridSize * gridSize * 60)
        for (iz in 0 until gridSize) {
            val z0 = -half + iz * step
            val z1 = z0 + step
            for (ix in 0 until gridSize) {
                val x0 = -half + ix * step
                val x1 = x0 + step
                // Only emit water quads where terrain dips close to or below water level
                val minH = minOf(
                    WorldData.sampleHeight(x0, z0),
                    WorldData.sampleHeight(x1, z0),
                    WorldData.sampleHeight(x0, z1),
                    WorldData.sampleHeight(x1, z1),
                )
                if (minH > WorldData.WATER_LEVEL + 1.2f) continue
                val y = WorldData.WATER_LEVEL
                acc.push(x0, y, z0, 0f, 1f, 0f, 1f, 1f, 1f, 0f)
                acc.push(x0, y, z1, 0f, 1f, 0f, 1f, 1f, 1f, 0f)
                acc.push(x1, y, z1, 0f, 1f, 0f, 1f, 1f, 1f, 0f)
                acc.push(x0, y, z0, 0f, 1f, 0f, 1f, 1f, 1f, 0f)
                acc.push(x1, y, z1, 0f, 1f, 0f, 1f, 1f, 1f, 0f)
                acc.push(x1, y, z0, 0f, 1f, 0f, 1f, 1f, 1f, 0f)
            }
        }
        return acc.upload()
    }

    /**
     * Static architectural ruins, sanctuaries, pier, lanterns, forest trees, and boulders.
     */
    fun buildStaticWorld(): GpuMesh {
        val acc = VertexAccumulator(200000)

        val stoneR = 0.34f; val stoneG = 0.36f; val stoneB = 0.38f
        val darkStoneR = 0.16f; val darkStoneG = 0.19f; val darkStoneB = 0.22f
        val woodR = 0.24f; val woodG = 0.17f; val woodB = 0.11f

        // 1. CENTRAL SUN-DIAL SANCTUARY (0, 0)
        val sancY = 3.1f
        // Two-tiered circular stone dais
        acc.cylinder(0f, sancY - 1.2f, 0f, 9.2f, 8.7f, 1.4f, 24, stoneR * 0.85f, stoneG * 0.87f, stoneB * 0.90f)
        acc.cylinder(0f, sancY + 0.2f, 0f, 6.4f, 6.2f, 0.22f, 24, stoneR * 0.95f, stoneG * 0.97f, stoneB * 1.0f)
        // Carved glowing rune ring inlaid on sanctuary floor
        acc.torusRing(0f, sancY + 0.44f, 0f, 4.9f, 0.11f, 28, 6, 0.32f, 0.84f, 0.78f, 0.55f, verticalPlane = false)
        // 8 Fluted Sanctuary Pillars (2 poetically broken/shorter)
        for (i in 0 until 8) {
            val a = i * (2f * PI.toFloat() / 8f) + (PI.toFloat() / 8f)
            val px = cos(a) * 7.8f
            val pz = sin(a) * 7.8f
            val broken = (i == 2 || i == 6)
            val h = if (broken) 3.4f else 6.1f
            acc.box(px, sancY + 0.35f, pz, 1.35f, 0.45f, 1.35f, stoneR * 0.8f, stoneG * 0.82f, stoneB * 0.85f, rotY = a)
            acc.cylinder(px, sancY + 0.5f, pz, 0.52f, 0.44f, h, 8, stoneR, stoneG, stoneB)
            if (!broken) {
                acc.box(px, sancY + 0.5f + h, pz, 1.3f, 0.4f, 1.3f, stoneR * 1.08f, stoneG * 1.08f, stoneB * 1.08f, rotY = a)
            }
        }
        // Central Astral Gate stone arch pylons
        acc.arch(0f, sancY + 0.4f, 0f, 5.7f, 8.6f, 1.15f, 1.35f, 0f, stoneR * 1.02f, stoneG * 1.04f, stoneB * 1.08f)

        // 2. LANTERN PIER (South, leading into Mirror Lake)
        val pierY = 1.05f
        for (pz in 42..51) {
            // Weathered wooden planks
            val zf = pz.toFloat() + 0.45f
            val shade = if (pz % 2 == 0) 0.94f else 1.06f
            acc.box(0f, pierY, zf, 4.9f, 0.18f, 0.88f, woodR * shade, woodG * shade, woodB * shade)
        }
        // Wooden pier pilings plunging beneath water
        for (side in listOf(-2.25f, 2.25f)) {
            for (pz in listOf(42.5f, 46.5f, 50.8f)) {
                acc.cylinder(side, -1.6f, pz, 0.22f, 0.19f, 3.65f, 6, woodR * 0.72f, woodG * 0.72f, woodB * 0.72f)
            }
        }
        // Pier lantern altar pedestal
        val pierBaseY = pierY + 0.08f
        acc.cylinder(-2f, pierBaseY, 48f, 0.75f, 0.55f, 1.05f, 8, stoneR, stoneG, stoneB)

        // 3. SUNKEN ARCHWAY (West overlook)
        val archBaseY = WorldData.sampleHeight(-41f, 11f) - 0.15f
        acc.cylinder(-41f, archBaseY - 0.6f, 11f, 6.4f, 6.1f, 0.95f, 16, stoneR * 0.84f, stoneG * 0.86f, stoneB * 0.88f)
        acc.arch(-41f, archBaseY + 0.2f, 11f, 7.2f, 7.6f, 1.05f, 1.2f, 0.28f, stoneR * 0.94f, stoneG * 0.98f, stoneB * 1.02f)
        acc.arch(-41f, archBaseY - 0.1f, 16.5f, 7.2f, 6.4f, 0.95f, 1.1f, 0.28f, stoneR * 0.82f, stoneG * 0.88f, stoneB * 0.92f)
        // Fallen column lying poetically beside arch
        acc.box(-35.2f, archBaseY + 0.4f, 13.5f, 3.2f, 0.75f, 0.75f, stoneR * 0.78f, stoneG * 0.82f, stoneB * 0.84f, rotY = 0.6f)
        // Altar pedestal
        acc.cylinder(-41f, archBaseY + 0.35f, 11f, 0.82f, 0.58f, 1.1f, 8, stoneR, stoneG, stoneB)

        // 4. WHISPERING MONOLITHS (East ring of 7 tilted obsidian stones)
        val monoY = WorldData.sampleHeight(40f, 6f)
        acc.cylinder(40f, monoY - 0.6f, 6f, 8.2f, 7.9f, 0.85f, 20, darkStoneR * 1.1f, darkStoneG * 1.15f, darkStoneB * 1.22f)
        for (i in 0 until 7) {
            val a = i * (2f * PI.toFloat() / 7f)
            val mx = 40f + cos(a) * 6.8f
            val mz = 6f + sin(a) * 6.8f
            val my = WorldData.sampleHeight(mx, mz) - 0.35f
            val h = 4.6f + (i % 3) * 1.25f
            val tiltX = cos(a) * 0.65f
            val tiltZ = sin(a) * 0.65f
            acc.cylinder(mx, my, mz, 0.92f, 0.46f, h, 5, darkStoneR, darkStoneG, darkStoneB, tiltX = tiltX, tiltZ = tiltZ)
            // Glowing vertical rune vein facing center
            val rx = mx - cos(a) * 0.55f + tiltX * 0.45f
            val rz = mz - sin(a) * 0.55f + tiltZ * 0.45f
            acc.box(rx, my + h * 0.5f, rz, 0.14f, h * 0.52f, 0.14f, 0.35f, 0.88f, 0.80f, extra = 1.75f, rotY = a)
        }
        // Center monolith altar
        acc.cylinder(40f, monoY + 0.15f, 6f, 0.85f, 0.6f, 1.15f, 8, darkStoneR * 1.3f, darkStoneG * 1.35f, darkStoneB * 1.4f)

        // 5. NORTH RIDGE WATCHTOWER (North cliff summit)
        val twX = 4f; val twZ = -46f
        val twY = WorldData.sampleHeight(twX, twZ)
        acc.cylinder(twX, twY - 1.2f, twZ, 6.2f, 5.8f, 1.55f, 12, stoneR * 0.86f, stoneG * 0.86f, stoneB * 0.89f)
        // Four towering corner piers (open south entrance)
        val pierCoords = listOf(Pair(-3.2f, 3.0f), Pair(3.2f, 3.0f), Pair(-3.2f, -3.0f), Pair(3.2f, -3.0f))
        for ((ox, oz) in pierCoords) {
            val h = if (oz < 0f) 11.2f else 8.6f
            acc.box(twX + ox, twY + h * 0.5f, twZ + oz, 1.65f, h, 1.65f, stoneR * 0.92f, stoneG * 0.92f, stoneB * 0.95f)
            // Crenellation cap
            acc.box(twX + ox, twY + h + 0.5f, twZ + oz, 2.0f, 0.8f, 2.0f, stoneR * 1.05f, stoneG * 1.05f, stoneB * 1.08f)
        }
        // Back wall & ruined side lintels
        acc.box(twX, twY + 5.2f, twZ - 3.3f, 5.8f, 10.4f, 1.15f, stoneR * 0.82f, stoneG * 0.84f, stoneB * 0.86f)
        acc.box(twX - 3.3f, twY + 7.2f, twZ, 1.0f, 1.35f, 5.6f, stoneR * 0.95f, stoneG * 0.95f, stoneB * 0.95f)
        acc.box(twX + 3.3f, twY + 7.2f, twZ, 1.0f, 1.35f, 5.6f, stoneR * 0.95f, stoneG * 0.95f, stoneB * 0.95f)
        acc.arch(twX, twY + 0.3f, twZ + 3.0f, 5.2f, 7.6f, 0.95f, 1.25f, 0f, stoneR, stoneG, stoneB)
        // Watchtower relic brazier altar
        acc.cylinder(twX, twY + 0.2f, twZ, 0.85f, 0.6f, 1.25f, 8, stoneR, stoneG, stoneB)

        // 6. ELDER GROVE SHRINE (Northwest misty pine bowl)
        val gX = -33f; val gZ = -35f
        val gY = WorldData.sampleHeight(gX, gZ)
        acc.cylinder(gX, gY - 0.6f, gZ, 5.4f, 5.0f, 0.85f, 14, stoneR * 0.72f, stoneG * 0.84f, stoneB * 0.76f)
        for (i in 0 until 5) {
            val a = i * (2f * PI.toFloat() / 5f)
            val gx = gX + cos(a) * 4.3f
            val gz = gZ + sin(a) * 4.3f
            acc.pineTree(gx, gY - 0.1f, gz, 1.35f, a)
        }
        // Ancient curved altar cradle & glowing emerald moss ring
        acc.torusRing(gX, gY + 0.35f, gZ, 3.1f, 0.13f, 22, 6, 0.45f, 0.92f, 0.56f, 0.5f, verticalPlane = false)
        acc.cylinder(gX, gY + 0.25f, gZ, 0.85f, 0.58f, 1.1f, 8, stoneR * 0.76f, stoneG * 0.88f, stoneB * 0.8f)

        // 7. GUIDING TRAIL LANTERN POSTS (warm amber self-emissive glass cores)
        for (lp in WorldData.lanterns) {
            val ly = WorldData.sampleHeight(lp.x, lp.z)
            acc.cylinder(lp.x, ly - 0.25f, lp.z, 0.12f, 0.09f, lp.height, 6, woodR * 0.8f, woodG * 0.8f, woodB * 0.8f)
            // Small cross-arm & hood
            acc.box(lp.x + 0.22f, ly + lp.height - 0.2f, lp.z, 0.52f, 0.1f, 0.12f, woodR, woodG, woodB)
            acc.cone(lp.x + 0.42f, ly + lp.height - 0.38f, lp.z, 0.28f, 0.18f, 6, darkStoneR, darkStoneG, darkStoneB)
            // Glowing lantern glass core
            acc.octahedron(lp.x + 0.42f, ly + lp.height - 0.56f, lp.z, 0.18f, 0.24f, 1.0f, 0.78f, 0.36f, emissive = 1.65f)
        }

        // 8. LORE OBELISK STELE BASES (glowing inlay rendered dynamically so discovered ones dim/calm)
        for (note in WorldData.loreNotes) {
            val ny = WorldData.sampleHeight(note.x, note.z)
            acc.box(note.x, ny + 0.15f, note.z, 1.05f, 0.45f, 0.8f, darkStoneR * 1.1f, darkStoneG * 1.1f, darkStoneB * 1.1f)
            acc.box(note.x, ny + 1.25f, note.z, 0.62f, 1.9f, 0.28f, darkStoneR * 1.15f, darkStoneG * 1.22f, darkStoneB * 1.3f)
            acc.cone(note.x, ny + 2.2f, note.z, 0.38f, 0.45f, 4, darkStoneR * 1.15f, darkStoneG * 1.22f, darkStoneB * 1.3f)
        }

        // 8B. NEW AREA 1 — THE ASHEN OSSUARY (East Wing: monochromatic bone-yard)
        val oX = WorldData.OSSUARY_X; val oZ = WorldData.OSSUARY_Z
        val oY = WorldData.sampleHeight(oX, oZ)
        val ashR = 0.42f; val ashG = 0.43f; val ashB = 0.45f
        acc.cylinder(oX, oY - 0.8f, oZ, 13.8f, 13.2f, 1.0f, 20, ashR * 0.65f, ashG * 0.66f, ashB * 0.68f)
        acc.torusRing(oX, oY + 0.24f, oZ, 4.4f, 0.14f, 24, 6, 0.72f, 0.76f, 0.82f, emissive = 0.35f, verticalPlane = false)
        for (i in 0 until 10) {
            val a = i * (2f * PI.toFloat() / 10f)
            if (cos(a) < -0.78f && kotlin.math.abs(sin(a)) < 0.45f) continue // open west entrance
            val px = oX + cos(a) * 12.2f
            val pz = oZ + sin(a) * 12.2f
            val h = 6.2f + (i % 3) * 1.6f
            // Tall bleached bone-stone pillar curving slightly inward like an ossuary rib
            acc.cylinder(px, oY - 0.2f, pz, 0.78f, 0.45f, h, 7, ashR, ashG, ashB, tiltX = -cos(a) * 1.35f, tiltZ = -sin(a) * 1.35f)
            acc.box(px, oY + 0.25f, pz, 1.65f, 0.55f, 1.65f, ashR * 0.72f, ashG * 0.72f, ashB * 0.75f, rotY = a)
        }
        // Monumental western entrance arch leading into the Ossuary
        acc.arch(oX - 12.8f, oY - 0.1f, oZ, 6.2f, 8.8f, 1.15f, 1.4f, (PI * 0.5).toFloat(), ashR * 0.92f, ashG * 0.93f, ashB * 0.96f)

        // 8C. NEW AREA 2 — THE MIRROR-POOL SANCTUM (South Depths: cavern pool + glowing mushrooms)
        val mX = WorldData.MIRROR_X; val mZ = WorldData.MIRROR_Z
        val mY = WorldData.WATER_LEVEL
        // Dark polished mirror-stone perimeter rim & inner hidden alcove floor
        acc.cylinder(mX, mY - 0.55f, mZ + 6.5f, 8.2f, 7.8f, 0.92f, 16, 0.11f, 0.16f, 0.21f)
        acc.arch(mX, mY + 0.15f, mZ - 9.8f, 8.2f, 9.2f, 1.35f, 1.8f, 0f, 0.15f, 0.20f, 0.26f)
        // Curved cavern stone columns cradling the underground pool
        for (i in 0 until 8) {
            val a = i * (2f * PI.toFloat() / 8f)
            if (sin(a) < -0.65f) continue
            val cx = mX + cos(a) * 11.4f
            val cz = mZ + sin(a) * 11.4f
            val ch = 9.4f + (i % 2) * 2.2f
            acc.cylinder(cx, mY - 0.9f, cz, 1.25f, 0.72f, ch, 7, 0.13f, 0.18f, 0.24f, tiltX = -cos(a) * 2.2f, tiltZ = -sin(a) * 2.2f)
            // Bioluminescent cyan mushroom clusters tucked at each cavern base
            val mx = mX + cos(a) * 9.5f
            val mz = mZ + sin(a) * 9.5f
            val mh = 0.55f + (i % 3) * 0.28f
            acc.cylinder(mx, mY + 0.1f, mz, 0.09f, 0.06f, mh, 5, 0.24f, 0.42f, 0.46f)
            acc.cone(mx, mY + 0.1f + mh, mz, 0.42f + (i % 2) * 0.16f, 0.26f, 7, 0.22f, 0.95f, 0.92f, extraBase = 1.65f, extraTip = 2.0f)
            acc.cylinder(mx + 0.55f, mY + 0.1f, mz - 0.35f, 0.07f, 0.05f, mh * 0.72f, 5, 0.22f, 0.40f, 0.44f)
            acc.cone(mx + 0.55f, mY + 0.1f + mh * 0.72f, mz - 0.35f, 0.30f, 0.20f, 6, 0.28f, 0.92f, 0.98f, extraBase = 1.55f, extraTip = 1.95f)
        }
        // Subtle reflective stone stepping tiles across mirror pool
        for (ti in -1..1) {
            acc.box(mX + ti * 2.9f, mY + 0.08f, mZ - 2.2f, 2.2f, 0.22f, 2.2f, 0.18f, 0.26f, 0.34f)
            acc.box(mX + ti * 2.9f, mY + 0.08f, mZ + 2.6f, 2.2f, 0.22f, 2.2f, 0.18f, 0.26f, 0.34f)
        }

        // 8D. NEW AREA 3 — THE CLOCKWORK SPIRE (North Summit: astronomical observatory)
        val sX = WorldData.SPIRE_X; val sZ = WorldData.SPIRE_Z
        val sY = 14.35f
        val brassR = 0.72f; val brassG = 0.56f; val brassB = 0.28f
        acc.cylinder(sX, sY - 2.2f, sZ, 12.6f, 11.4f, 2.2f, 20, stoneR * 0.9f, stoneG * 0.88f, stoneB * 0.86f)
        acc.torusRing(sX, sY + 0.05f, sZ, 9.2f, 0.16f, 28, 6, brassR, brassG, brassB, emissive = 0.28f, verticalPlane = false)
        // Grand ruined observatory dome ribs arching skyward
        for (i in 0 until 6) {
            val a = i * (2f * PI.toFloat() / 6f) + (PI.toFloat() / 6f)
            if (sin(a) > 0.72f) continue // open south stair entrance
            val px = sX + cos(a) * 10.6f
            val pz = sZ + sin(a) * 10.6f
            acc.box(px, sY + 0.35f, pz, 1.55f, 0.7f, 1.55f, stoneR * 0.95f, stoneG * 0.92f, stoneB * 0.88f, rotY = a)
            acc.cylinder(px, sY + 0.5f, pz, 0.62f, 0.45f, 8.8f, 7, stoneR * 1.05f, stoneG * 1.0f, stoneB * 0.92f, tiltX = -cos(a) * 2.1f, tiltZ = -sin(a) * 2.1f)
        }
        // Overhead tilted brass astrolabe rings framing the night sky
        acc.torusRing(sX, sY + 9.2f, sZ, 6.2f, 0.16f, 28, 6, brassR, brassG, brassB, emissive = 0.55f, verticalPlane = true)
        acc.torusRing(sX, sY + 9.2f, sZ, 5.1f, 0.12f, 24, 6, brassR * 1.15f, brassG * 1.05f, brassB * 0.85f, emissive = 0.65f, verticalPlane = false)

        // 9. LIVING PINE FOREST
        for ((idx, t) in WorldData.treePositions.withIndex()) {
            val ty = WorldData.sampleHeight(t.first, t.second)
            acc.pineTree(t.first, ty, t.second, t.third, idx * 1.37f)
        }

        // 10. MOSS-TOPPED BOULDERS
        for ((idx, r) in WorldData.rockPositions.withIndex()) {
            val ry = WorldData.sampleHeight(r.first, r.second)
            acc.boulder(r.first, ry, r.second, r.third, idx * 2.13f)
        }

        // 11. FRESH DRINKING SPRING BASINS (glowing cyan water bowls at safe landmarks)
        for (sp in WorldData.waterSprings) {
            if (sp.id == "spring_mirror") continue // Mirror-Pool itself is the spring!
            val sy = WorldData.sampleWalkableHeight(sp.x, sp.z)
            acc.cylinder(sp.x, sy - 0.15f, sp.z, 1.38f, 1.24f, 0.45f, 10, stoneR * 0.95f, stoneG * 1.0f, stoneB * 1.05f)
            acc.torusRing(sp.x, sy + 0.30f, sp.z, 1.12f, 0.14f, 16, 6, stoneR * 1.08f, stoneG * 1.12f, stoneB * 1.16f, emissive = 0.0f, verticalPlane = false)
            // Glowing pure spring water surface
            acc.cylinder(sp.x, sy + 0.18f, sp.z, 1.02f, 1.02f, 0.10f, 12, 0.24f, 0.88f, 0.98f, extraBottom = 1.6f, extraTop = 1.9f)
        }

        // 12. CAMPFIRE COOKING STATIONS (stone ring + crossed logs)
        for (fire in WorldData.campfires) {
            val fy = WorldData.sampleWalkableHeight(fire.x, fire.z)
            for (i in 0 until 8) {
                val a = i * (2f * PI.toFloat() / 8f)
                acc.box(fire.x + cos(a) * 0.92f, fy + 0.18f, fire.z + sin(a) * 0.92f, 0.42f, 0.36f, 0.46f, stoneR * 0.78f, stoneG * 0.78f, stoneB * 0.82f, rotY = a)
            }
            // Crossed firewood logs
            acc.box(fire.x, fy + 0.20f, fire.z, 1.15f, 0.18f, 0.22f, woodR * 0.9f, woodG * 0.78f, woodB * 0.6f, rotY = 0.45f)
            acc.box(fire.x, fy + 0.26f, fire.z, 1.12f, 0.18f, 0.22f, woodR * 0.8f, woodG * 0.72f, woodB * 0.55f, rotY = -0.75f)
            // Glowing ember coal bed
            acc.cylinder(fire.x, fy + 0.05f, fire.z, 0.68f, 0.52f, 0.12f, 8, 1.0f, 0.44f, 0.12f, extraBottom = 1.4f, extraTop = 1.9f)
        }

        // 13. INTERACTIVE BRASS RESONANCE BELLS (timber frame + hanging bell)
        for (bell in WorldData.resonanceBells) {
            val by = WorldData.sampleWalkableHeight(bell.x, bell.z)
            acc.cylinder(bell.x - 0.85f, by - 0.15f, bell.z, 0.14f, 0.11f, 3.2f, 6, woodR, woodG, woodB)
            acc.cylinder(bell.x + 0.85f, by - 0.15f, bell.z, 0.14f, 0.11f, 3.2f, 6, woodR, woodG, woodB)
            acc.box(bell.x, by + 3.0f, bell.z, 2.25f, 0.24f, 0.26f, woodR * 1.1f, woodG * 1.0f, woodB * 0.9f)
            // Hanging gleaming brass wind bell
            acc.cylinder(bell.x, by + 1.55f, bell.z, 0.48f, 0.22f, 0.92f, 10, 0.88f, 0.68f, 0.28f, extraBottom = 1.15f, extraTop = 1.35f)
            acc.octahedron(bell.x, by + 1.45f, bell.z, 0.14f, 0.18f, 1.0f, 0.86f, 0.48f, emissive = 1.2f)
        }

        // 14. CAIRN BASE STONES (player stacks balanced glowing stone cairn atop)
        for (cairn in WorldData.cairnSites) {
            val cy = WorldData.sampleWalkableHeight(cairn.x, cairn.z)
            acc.cylinder(cairn.x, cy - 0.08f, cairn.z, 0.92f, 0.78f, 0.22f, 8, stoneR * 0.86f, stoneG * 0.90f, stoneB * 0.94f)
            acc.box(cairn.x - 0.42f, cy + 0.12f, cairn.z + 0.35f, 0.32f, 0.18f, 0.28f, stoneR * 0.76f, stoneG * 0.80f, stoneB * 0.82f, rotY = 0.4f)
            acc.box(cairn.x + 0.46f, cy + 0.11f, cairn.z - 0.28f, 0.28f, 0.16f, 0.24f, stoneR * 0.78f, stoneG * 0.82f, stoneB * 0.85f, rotY = 1.1f)
        }

        // 15. HUNTING TOOL SUPPLY STUMPS (where tools float until collected)
        for (tool in WorldData.huntingTools) {
            val ty = WorldData.sampleWalkableHeight(tool.x, tool.z)
            acc.cylinder(tool.x, ty - 0.15f, tool.z, 0.52f, 0.46f, 0.78f, 7, woodR * 0.95f, woodG * 0.9f, woodB * 0.82f)
            acc.torusRing(tool.x, ty + 0.64f, tool.z, 0.48f, 0.06f, 14, 6, 0.92f, 0.74f, 0.36f, emissive = 0.55f, verticalPlane = false)
        }

        return acc.upload()
    }

    /**
     * Reusable glowing crystal relic mesh drawn per undiscovered Echo Relic at runtime.
     */
    fun buildRelicCrystal(): GpuMesh {
        val acc = VertexAccumulator(3200)
        acc.octahedron(0f, 0f, 0f, 0.46f, 0.85f, 1f, 1f, 1f, emissive = 1.9f)
        acc.torusRing(0f, 0f, 0f, 0.92f, 0.045f, 20, 6, 1f, 0.95f, 0.85f, emissive = 1.3f, verticalPlane = false)
        return acc.upload()
    }

    /**
     * Reusable small floating rune sigil above each Lore Obelisk.
     */
    fun buildLoreSigil(): GpuMesh {
        val acc = VertexAccumulator(800)
        acc.octahedron(0f, 0f, 0f, 0.16f, 0.28f, 0.56f, 0.92f, 0.88f, emissive = 1.6f)
        return acc.upload()
    }

    /**
     * Central Sanctuary Astral Gate spinning concentric arcane rings + vertical unlock vortex.
     */
    fun buildGateRing(majorR: Float, minorR: Float, r: Float, g: Float, b: Float): GpuMesh {
        val acc = VertexAccumulator(6000)
        acc.torusRing(0f, 0f, 0f, majorR, minorR, 32, 6, r, g, b, emissive = 1.6f, verticalPlane = true)
        return acc.upload()
    }

    /**
     * Soft vertical translucent beacon cylinder shooting into the mist above relics & sanctuary.
     */
    fun buildBeaconBeam(radius: Float = 0.65f, height: Float = 38f): GpuMesh {
        val acc = VertexAccumulator(1800)
        val segs = 12
        for (i in 0 until segs) {
            val a0 = i * (2f * PI.toFloat() / segs)
            val a1 = (i + 1) * (2f * PI.toFloat() / segs)
            val x0 = cos(a0) * radius; val z0 = sin(a0) * radius
            val x1 = cos(a1) * radius; val z1 = sin(a1) * radius
            val rt = radius * 1.45f
            val tx0 = cos(a0) * rt; val tz0 = sin(a0) * rt
            val tx1 = cos(a1) * rt; val tz1 = sin(a1) * rt
            // Store V (0..1) in extra field for smooth vertical fade
            acc.push(x0, 0f, z0, 0f, 1f, 0f, 1f, 1f, 1f, 0f)
            acc.push(tx0, height, tz0, 0f, 1f, 0f, 1f, 1f, 1f, 1f)
            acc.push(tx1, height, tz1, 0f, 1f, 0f, 1f, 1f, 1f, 1f)
            acc.push(x0, 0f, z0, 0f, 1f, 0f, 1f, 1f, 1f, 0f)
            acc.push(tx1, height, tz1, 0f, 1f, 0f, 1f, 1f, 1f, 1f)
            acc.push(x1, 0f, z1, 0f, 1f, 0f, 1f, 1f, 1f, 0f)
        }
        return acc.upload()
    }

    /**
     * Slender faceted Echo Shard crystal (10 scattered across the expanded valley).
     */
    fun buildShardMesh(): GpuMesh {
        val acc = VertexAccumulator(1000)
        acc.octahedron(0f, 0f, 0f, 0.24f, 0.56f, 0.52f, 0.96f, 1.0f, emissive = 2.0f)
        return acc.upload()
    }

    /**
     * Rotating toothed stone gear embedded on the Clockwork Spire observatory floor.
     */
    fun buildGearMesh(outerR: Float, innerR: Float, teeth: Int, thickness: Float, r: Float, g: Float, b: Float): GpuMesh {
        val acc = VertexAccumulator(6000)
        acc.cylinder(0f, 0f, 0f, outerR, outerR, thickness, teeth, r, g, b)
        acc.torusRing(0f, thickness + 0.04f, 0f, innerR, 0.14f, 20, 6, r * 1.25f, g * 1.15f, b * 0.85f, emissive = 0.25f, verticalPlane = false)
        for (i in 0 until teeth) {
            val a = i * (2f * PI.toFloat() / teeth)
            val tx = cos(a) * (outerR + 0.34f)
            val tz = sin(a) * (outerR + 0.34f)
            acc.box(tx, thickness * 0.5f, tz, 0.72f, thickness * 1.05f, 0.58f, r * 1.08f, g * 1.02f, b * 0.92f, rotY = -a)
        }
        return acc.upload()
    }

    /**
     * Glowing Clockwork floor pressure switch plate.
     */
    fun buildSwitchPlate(): GpuMesh {
        val acc = VertexAccumulator(1200)
        acc.cylinder(0f, 0f, 0f, 1.35f, 1.22f, 0.22f, 8, 1f, 1f, 1f, extraBottom = 1.2f, extraTop = 1.75f)
        return acc.upload()
    }

    /**
     * Monumental Locked Monolith inside the Ashen Ossuary (slides downward once unsealed!).
     */
    fun buildLockedMonolith(): GpuMesh {
        val acc = VertexAccumulator(2800)
        acc.cylinder(0f, 0f, 0f, 2.1f, 1.55f, 5.8f, 6, 0.26f, 0.28f, 0.31f)
        acc.cone(0f, 5.8f, 0f, 1.55f, 2.1f, 6, 0.30f, 0.32f, 0.35f)
        // Etched seal bands glowing around the sealed monolith
        acc.torusRing(0f, 2.6f, 0f, 2.02f, 0.14f, 18, 6, 0.95f, 0.95f, 1.0f, emissive = 1.55f, verticalPlane = false)
        acc.torusRing(0f, 4.2f, 0f, 1.82f, 0.11f, 18, 6, 0.72f, 0.85f, 0.96f, emissive = 1.4f, verticalPlane = false)
        return acc.upload()
    }

    /**
     * Shimmering illusory stone barrier inside the Mirror-Pool Sanctum.
     */
    fun buildIllusoryWall(width: Float = 5.6f, height: Float = 5.8f): GpuMesh {
        val acc = VertexAccumulator(1400)
        acc.box(0f, height * 0.5f, 0f, width, height, 0.65f, 0.26f, 0.74f, 0.80f, extra = 1.65f)
        return acc.upload()
    }

    /**
     * End-game horror guardian: The Hollow Warden (towering shadowed stalker with glowing crimson embers).
     */
    fun buildHollowWardenMesh(): GpuMesh {
        val acc = VertexAccumulator(4800)
        // Tattered floating charcoal robe/cloak cone
        acc.cone(0f, 0.35f, 0f, 1.08f, 2.75f, 7, 0.04f, 0.04f, 0.055f)
        // Narrow dark torso & ragged hunched shoulders
        acc.box(0f, 2.45f, 0f, 1.45f, 1.15f, 0.65f, 0.05f, 0.05f, 0.07f)
        // Long spindly claw arms reaching forward
        acc.box(-0.92f, 2.15f, 0.48f, 0.22f, 1.45f, 0.22f, 0.06f, 0.06f, 0.08f, rotY = 0.25f)
        acc.box(0.92f, 2.15f, 0.48f, 0.22f, 1.45f, 0.22f, 0.06f, 0.06f, 0.08f, rotY = -0.25f)
        // Pale bone-masked head & jagged antler crown
        acc.octahedron(0f, 3.38f, 0.1f, 0.38f, 0.54f, 0.72f, 0.70f, 0.68f, emissive = 0.1f)
        acc.cylinder(-0.34f, 3.65f, 0.0f, 0.08f, 0.02f, 1.15f, 5, 0.12f, 0.10f, 0.12f, tiltX = -0.45f)
        acc.cylinder(0.34f, 3.65f, 0.0f, 0.08f, 0.02f, 1.15f, 5, 0.12f, 0.10f, 0.12f, tiltX = 0.45f)
        // Piercing crimson glowing eyes (burn brightly right through twilight mist!)
        acc.octahedron(-0.14f, 3.44f, 0.42f, 0.075f, 0.075f, 1.0f, 0.12f, 0.10f, emissive = 2.6f)
        acc.octahedron(0.14f, 3.44f, 0.42f, 0.075f, 0.075f, 1.0f, 0.12f, 0.10f, emissive = 2.6f)
        // Fractured crimson warning halo hovering behind crown
        acc.torusRing(0f, 3.48f, -0.28f, 0.96f, 0.055f, 18, 6, 1.0f, 0.16f, 0.14f, emissive = 1.9f, verticalPlane = true)
        return acc.upload()
    }

    /**
     * Ferocious water piranha facing +Z with crimson belly, silver back, dorsal fin, jaws & glowing red eyes.
     */
    fun buildPiranhaMesh(): GpuMesh {
        val acc = VertexAccumulator(1400)
        // Armored dorsal upper body & crimson belly
        acc.box(0f, 0.06f, 0.04f, 0.24f, 0.28f, 0.62f, 0.20f, 0.28f, 0.34f)
        acc.box(0f, -0.07f, 0.06f, 0.22f, 0.18f, 0.54f, 0.88f, 0.18f, 0.16f, extra = 1.25f)
        // Snout / blunt predatory jaw facing +Z
        acc.box(0f, -0.02f, 0.42f, 0.20f, 0.20f, 0.24f, 0.26f, 0.30f, 0.34f)
        // White razor teeth glint along lower underbite
        acc.box(0f, 0.0f, 0.54f, 0.16f, 0.055f, 0.05f, 0.96f, 0.96f, 0.92f, extra = 1.4f)
        // Glowing crimson eyes on both sides of head
        acc.octahedron(-0.11f, 0.10f, 0.36f, 0.045f, 0.045f, 1.0f, 0.22f, 0.10f, emissive = 2.4f)
        acc.octahedron(0.11f, 0.10f, 0.36f, 0.045f, 0.045f, 1.0f, 0.22f, 0.10f, emissive = 2.4f)
        // Sharp dorsal fin slicing above water surface
        acc.triFlat(0f, 0.18f, 0.24f, 0f, 0.56f, -0.08f, 0f, 0.18f, -0.26f, 0.92f, 0.22f, 0.18f, 1.2f, 1.45f, 1.1f)
        // Wide tail fin behind body
        acc.triFlat(0f, 0.04f, -0.26f, 0f, 0.30f, -0.68f, 0f, -0.18f, -0.68f, 0.78f, 0.20f, 0.20f, 1.1f, 1.25f, 1.25f)
        return acc.upload()
    }

    /**
     * Graceful wild Lantern Stag facing +Z with branching antlers and warm mist-rimmed coat.
     */
    fun buildStagMesh(): GpuMesh {
        val acc = VertexAccumulator(2800)
        val coatR = 0.62f; val coatG = 0.44f; val coatB = 0.28f
        val creamR = 0.88f; val creamG = 0.82f; val creamB = 0.68f
        // Torso & pale belly
        acc.box(0f, 1.18f, 0f, 0.66f, 0.62f, 1.48f, coatR, coatG, coatB)
        acc.box(0f, 0.88f, -0.02f, 0.54f, 0.16f, 1.24f, creamR, creamG, creamB)
        // Four slender legs
        acc.box(-0.22f, 0.46f, 0.52f, 0.14f, 0.92f, 0.14f, coatR * 0.82f, coatG * 0.82f, coatB * 0.82f)
        acc.box(0.22f, 0.46f, 0.52f, 0.14f, 0.92f, 0.14f, coatR * 0.82f, coatG * 0.82f, coatB * 0.82f)
        acc.box(-0.22f, 0.46f, -0.52f, 0.14f, 0.92f, 0.14f, coatR * 0.82f, coatG * 0.82f, coatB * 0.82f)
        acc.box(0.22f, 0.46f, -0.52f, 0.14f, 0.92f, 0.14f, coatR * 0.82f, coatG * 0.82f, coatB * 0.82f)
        // Neck & head angled proudly upward
        acc.box(0f, 1.62f, 0.68f, 0.34f, 0.72f, 0.38f, coatR * 1.05f, coatG * 1.05f, coatB * 1.05f)
        acc.box(0f, 1.98f, 0.88f, 0.32f, 0.30f, 0.56f, coatR * 1.12f, coatG * 1.12f, coatB * 1.12f)
        // Soft glowing amber nose/tail accents so prey stays readable in twilight mist
        acc.box(0f, 1.28f, -0.78f, 0.22f, 0.20f, 0.18f, creamR, creamG, creamB, extra = 1.2f)
        // Branching bone-ivory antlers catching starlight
        acc.cylinder(-0.14f, 2.08f, 0.78f, 0.045f, 0.02f, 0.78f, 5, 0.90f, 0.86f, 0.76f, extraBottom = 1.1f, extraTop = 1.4f, tiltX = -0.34f, tiltZ = -0.08f)
        acc.cylinder(0.14f, 2.08f, 0.78f, 0.045f, 0.02f, 0.78f, 5, 0.90f, 0.86f, 0.76f, extraBottom = 1.1f, extraTop = 1.4f, tiltX = 0.34f, tiltZ = -0.08f)
        acc.cylinder(-0.28f, 2.42f, 0.74f, 0.03f, 0.015f, 0.42f, 4, 0.92f, 0.88f, 0.78f, extraBottom = 1.2f, extraTop = 1.5f, tiltX = -0.22f, tiltZ = 0.18f)
        acc.cylinder(0.28f, 2.42f, 0.74f, 0.03f, 0.015f, 0.42f, 4, 0.92f, 0.88f, 0.78f, extraBottom = 1.2f, extraTop = 1.5f, tiltX = 0.22f, tiltZ = 0.18f)
        return acc.upload()
    }

    /**
     * Nimble Mist Rabbit facing +Z with long upright ears and glowing pale fur.
     */
    fun buildRabbitMesh(): GpuMesh {
        val acc = VertexAccumulator(1400)
        val furR = 0.82f; val furG = 0.80f; val furB = 0.76f
        // Rounded low-poly body
        acc.box(0f, 0.28f, 0f, 0.36f, 0.32f, 0.56f, furR, furG, furB, extra = 1.1f)
        // Haunches & tiny feet
        acc.box(0f, 0.16f, -0.14f, 0.40f, 0.22f, 0.30f, furR * 0.92f, furG * 0.92f, furB * 0.92f)
        acc.box(0f, 0.07f, 0.24f, 0.28f, 0.12f, 0.18f, furR * 0.88f, furG * 0.88f, furB * 0.88f)
        // Head & nose
        acc.box(0f, 0.44f, 0.28f, 0.26f, 0.24f, 0.28f, furR * 1.06f, furG * 1.06f, furB * 1.06f, extra = 1.15f)
        // Upright ears
        acc.box(-0.08f, 0.70f, 0.24f, 0.065f, 0.32f, 0.09f, furR, furG * 0.94f, furB * 0.92f, extra = 1.18f)
        acc.box(0.08f, 0.70f, 0.24f, 0.065f, 0.32f, 0.09f, furR, furG * 0.94f, furB * 0.92f, extra = 1.18f)
        // Fluffy cotton tail
        acc.octahedron(0f, 0.28f, -0.34f, 0.10f, 0.10f, 1.0f, 0.98f, 0.95f, emissive = 0.35f)
        return acc.upload()
    }

    /**
     * Animated campfire flame cone cluster.
     */
    fun buildFlameMesh(): GpuMesh {
        val acc = VertexAccumulator(900)
        acc.cone(0f, 0f, 0f, 0.42f, 1.18f, 6, 1.0f, 0.52f, 0.12f, extraBase = 1.65f, extraTip = 2.2f)
        acc.cone(0.16f, 0f, 0.08f, 0.26f, 0.82f, 5, 1.0f, 0.82f, 0.26f, extraBase = 1.85f, extraTip = 2.3f)
        acc.cone(-0.14f, 0f, -0.10f, 0.24f, 0.74f, 5, 1.0f, 0.38f, 0.08f, extraBase = 1.55f, extraTip = 2.0f)
        return acc.upload()
    }

    /**
     * Glowing medicinal herb cluster (Moonleaf Poultice / Amber Tonic / Glowspore Salve).
     */
    fun buildHerbMesh(): GpuMesh {
        val acc = VertexAccumulator(1000)
        acc.cylinder(0f, 0f, 0f, 0.05f, 0.04f, 0.42f, 5, 0.22f, 0.56f, 0.38f)
        acc.cone(0f, 0.28f, 0f, 0.36f, 0.24f, 6, 0.88f, 1.0f, 0.92f, extraBase = 1.4f, extraTip = 1.85f)
        acc.octahedron(0f, 0.58f, 0f, 0.14f, 0.20f, 1.0f, 1.0f, 1.0f, emissive = 1.75f)
        return acc.upload()
    }

    /**
     * Balanced stacked river-stone cairn crowned with a glowing teal memory stone.
     */
    fun buildCairnStackMesh(): GpuMesh {
        val acc = VertexAccumulator(1800)
        acc.cylinder(0f, 0.20f, 0f, 0.54f, 0.48f, 0.28f, 7, 0.44f, 0.48f, 0.52f)
        acc.cylinder(0.04f, 0.48f, -0.02f, 0.40f, 0.35f, 0.24f, 7, 0.50f, 0.54f, 0.58f)
        acc.cylinder(-0.03f, 0.72f, 0.03f, 0.30f, 0.25f, 0.21f, 7, 0.56f, 0.60f, 0.64f)
        acc.cylinder(0.01f, 0.93f, 0f, 0.20f, 0.16f, 0.18f, 6, 0.62f, 0.66f, 0.70f)
        acc.octahedron(0f, 1.24f, 0f, 0.15f, 0.16f, 0.36f, 0.94f, 0.92f, emissive = 1.85f)
        return acc.upload()
    }

    /**
     * Distinct collectible floating hunting tool emblem mesh (Knife, Bow, Fishing Rod, Snare).
     */
    fun buildToolMesh(kind: com.example.game.ToolKind): GpuMesh {
        val acc = VertexAccumulator(1400)
        when (kind) {
            com.example.game.ToolKind.KNIFE -> {
                acc.box(0f, -0.22f, 0f, 0.12f, 0.38f, 0.10f, 0.34f, 0.20f, 0.12f) // handle
                acc.box(0f, -0.02f, 0f, 0.36f, 0.07f, 0.12f, 0.88f, 0.70f, 0.30f, extra = 1.2f) // guard
                acc.box(0f, 0.28f, 0f, 0.10f, 0.56f, 0.05f, 0.88f, 0.94f, 0.98f, extra = 1.55f) // flint/steel blade
            }
            com.example.game.ToolKind.BOW -> {
                acc.torusRing(0f, 0.0f, 0f, 0.58f, 0.055f, 18, 5, 0.62f, 0.42f, 0.22f, emissive = 0.25f, verticalPlane = true)
                acc.box(0f, 0f, 0f, 0.04f, 1.12f, 0.04f, 0.98f, 0.94f, 0.84f, extra = 1.4f) // glowing bowstring/arrow
            }
            com.example.game.ToolKind.ROD -> {
                acc.cylinder(0f, -0.45f, 0f, 0.055f, 0.025f, 1.45f, 6, 0.56f, 0.38f, 0.18f, tiltX = 0.48f)
                acc.octahedron(0.48f, 0.22f, 0f, 0.11f, 0.11f, 0.34f, 0.92f, 1.0f, emissive = 1.85f) // glowing lure bobber
                acc.box(0.48f, 0.58f, 0f, 0.025f, 0.72f, 0.025f, 0.88f, 0.96f, 1.0f, extra = 1.4f) // fishing line
            }
            com.example.game.ToolKind.SNARE -> {
                acc.torusRing(0f, 0.05f, 0f, 0.44f, 0.06f, 14, 5, 0.84f, 0.72f, 0.40f, emissive = 0.85f, verticalPlane = false)
                acc.octahedron(0f, 0.12f, 0f, 0.14f, 0.14f, 1.0f, 0.72f, 0.32f, emissive = 1.6f)
            }
        }
        return acc.upload()
    }

    /**
     * Drifting fireflies, pale Ossuary ash, golden Spire dust motes, and bioluminescent Mirror-Pool spores.
     */
    fun buildParticles(): GpuMesh {
        val acc = VertexAccumulator(7200)
        var seed = 77312L
        fun rnd(): Float {
            seed = (seed * 6364136223846793005L + 1442695040888963407L)
            return ((seed ushr 16) and 0xFFFFL).toFloat() / 65535f
        }
        // Ambient valley fireflies
        for (i in 0 until 210) {
            val angle = rnd() * (2f * PI.toFloat())
            val dist = 3f + sqrt(rnd()) * 78f
            val x = cos(angle) * dist
            val z = sin(angle) * dist
            val y = max(WorldData.sampleHeight(x, z), WorldData.WATER_LEVEL) + 0.8f + rnd() * 5.2f
            val warm = rnd() > 0.45f
            acc.push(x, y, z, 0f, 1f, 0f, if (warm) 1.0f else 0.36f, if (warm) 0.80f else 0.96f, if (warm) 0.38f else 0.84f, rnd() * 100f)
        }
        // Relic spore clusters
        for (relic in WorldData.relics) {
            val baseY = WorldData.sampleWalkableHeight(relic.x, relic.z)
            for (j in 0 until 22) {
                val a = rnd() * (2f * PI.toFloat())
                val d = 0.8f + rnd() * 4.5f
                acc.push(relic.x + cos(a) * d, baseY + 0.9f + rnd() * 6.5f, relic.z + sin(a) * d, 0f, 1f, 0f, relic.r, relic.g, relic.b, rnd() * 100f)
            }
        }
        // Pale drifting Ash particles in Ashen Ossuary (East Wing)
        for (i in 0 until 65) {
            val a = rnd() * (2f * PI.toFloat())
            val d = rnd() * 17f
            acc.push(WorldData.OSSUARY_X + cos(a) * d, 4.2f + rnd() * 9.5f, WorldData.OSSUARY_Z + sin(a) * d, 0f, 1f, 0f, 0.84f, 0.86f, 0.89f, rnd() * 100f)
        }
        // Bioluminescent cyan wisps inside Mirror-Pool Sanctum (South Depths)
        for (i in 0 until 55) {
            val a = rnd() * (2f * PI.toFloat())
            val d = rnd() * 14f
            acc.push(WorldData.MIRROR_X + cos(a) * d, 0.7f + rnd() * 5.8f, WorldData.MIRROR_Z + sin(a) * d, 0f, 1f, 0f, 0.24f, 0.96f, 0.94f, rnd() * 100f)
        }
        // Golden astronomical dust motes rising above Clockwork Spire (North Summit)
        for (i in 0 until 65) {
            val a = rnd() * (2f * PI.toFloat())
            val d = rnd() * 13f
            acc.push(WorldData.SPIRE_X + cos(a) * d, 14.8f + rnd() * 10f, WorldData.SPIRE_Z + sin(a) * d, 0f, 1f, 0f, 1.0f, 0.84f, 0.44f, rnd() * 100f)
        }
        // Warm rising campfire sparks at each cooking station
        for (fire in WorldData.campfires) {
            val fy = WorldData.sampleWalkableHeight(fire.x, fire.z)
            for (i in 0 until 14) {
                val a = rnd() * (2f * PI.toFloat())
                val d = rnd() * 0.85f
                acc.push(fire.x + cos(a) * d, fy + 0.5f + rnd() * 3.8f, fire.z + sin(a) * d, 0f, 1f, 0f, 1.0f, 0.54f, 0.18f, rnd() * 100f)
            }
        }
        return acc.upload(drawMode = GLES20.GL_POINTS)
    }

    /**
     * Golden guide wisp particle buffer (re-uploaded dynamically when player taps Beacon flare).
     */
    fun createDynamicPointVbo(maxPoints: Int): Int {
        val ids = IntArray(1)
        GLES20.glGenBuffers(1, ids, 0)
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, ids[0])
        GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER, maxPoints * GpuMesh.STRIDE_BYTES, null, GLES20.GL_DYNAMIC_DRAW)
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, 0)
        return ids[0]
    }
}

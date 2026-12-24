package com.example.engine

import android.opengl.GLES20
import android.util.Log

/**
 * Compiled GLSL ES 2.0 shader program with safe uniform/attribute lookup helpers.
 */
class ShaderProgram(
    vertexSource: String,
    fragmentSource: String,
    val name: String,
) {
    val id: Int

    init {
        val vs = compile(GLES20.GL_VERTEX_SHADER, vertexSource, "$name.vert")
        val fs = compile(GLES20.GL_FRAGMENT_SHADER, fragmentSource, "$name.frag")
        id = GLES20.glCreateProgram()
        GLES20.glAttachShader(id, vs)
        GLES20.glAttachShader(id, fs)
        GLES20.glLinkProgram(id)
        val linkStatus = IntArray(1)
        GLES20.glGetProgramiv(id, GLES20.GL_LINK_STATUS, linkStatus, 0)
        if (linkStatus[0] == 0) {
            val log = GLES20.glGetProgramInfoLog(id)
            Log.e("VeilhollowGL", "Link error in $name: $log")
            GLES20.glDeleteProgram(id)
            throw RuntimeException("Failed to link shader $name: $log")
        }
        GLES20.glDeleteShader(vs)
        GLES20.glDeleteShader(fs)
    }

    fun use() = GLES20.glUseProgram(id)
    fun attr(name: String): Int = GLES20.glGetAttribLocation(id, name)
    fun uniform(name: String): Int = GLES20.glGetUniformLocation(id, name)

    fun release() {
        if (id != 0) GLES20.glDeleteProgram(id)
    }

    private fun compile(type: Int, src: String, label: String): Int {
        val shader = GLES20.glCreateShader(type)
        GLES20.glShaderSource(shader, src)
        GLES20.glCompileShader(shader)
        val status = IntArray(1)
        GLES20.glGetShaderiv(shader, GLES20.GL_COMPILE_STATUS, status, 0)
        if (status[0] == 0) {
            val log = GLES20.glGetShaderInfoLog(shader)
            Log.e("VeilhollowGL", "Compile error in $label: $log")
            GLES20.glDeleteShader(shader)
            throw RuntimeException("Failed to compile shader $label: $log")
        }
        return shader
    }
}

object Shaders {
    private const val PREC = """
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif
    """

    private const val COMMON_HELPERS = """
        vec3 acesToneMap(vec3 x) {
            const float a = 2.51;
            const float b = 0.03;
            const float c = 2.43;
            const float d = 0.59;
            const float e = 0.14;
            return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
        }

        float hash2(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float vnoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float a = hash2(i);
            float b = hash2(i + vec2(1.0, 0.0));
            float c = hash2(i + vec2(0.0, 1.0));
            float d = hash2(i + vec2(1.0, 1.0));
            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
    """

    // 1. Sky Dome: dynamic twilight-to-dawn sky gradient, moon halo, stars, undulating aurora
    const val SKY_VERT = """
        uniform mat4 uViewProj;
        attribute vec3 aPos;
        varying vec3 vDir;
        void main() {
            vDir = normalize(aPos);
            gl_Position = uViewProj * vec4(aPos, 1.0);
        }
    """

    const val SKY_FRAG = PREC + COMMON_HELPERS + """
        uniform float uTime;
        uniform float uProgress;
        uniform vec3 uMoonDir;
        uniform vec3 uFogColor;
        uniform vec3 uSkyZenith;
        uniform vec3 uSkyMid;
        varying vec3 vDir;

        void main() {
            vec3 d = normalize(vDir);
            float h = clamp(d.y, 0.0, 1.0);

            // Base twilight-to-dawn gradient
            vec3 col = mix(uFogColor, uSkyMid, smoothstep(0.0, 0.34, h));
            col = mix(col, uSkyZenith, smoothstep(0.22, 0.85, h));

            // Warm dusk glow near western horizon that intensifies toward dawn as relics awaken
            vec3 duskDir = normalize(vec3(-0.72, 0.08, -0.68));
            float duskBand = pow(max(dot(d, duskDir), 0.0), 4.0) * (1.0 - smoothstep(0.0, 0.48, h));
            col += mix(vec3(0.18, 0.10, 0.16), vec3(0.68, 0.36, 0.18), uProgress) * duskBand;

            // Subtle misty nebula/cloud wisps
            if (d.y > 0.02) {
                vec2 cloudUv = d.xz / (d.y + 0.25) * 1.35 + vec2(uTime * 0.008, -uTime * 0.005);
                float c1 = vnoise(cloudUv);
                float c2 = vnoise(cloudUv * 2.3 + vec2(3.4, -1.7));
                float cloud = smoothstep(0.42, 0.86, c1 * 0.65 + c2 * 0.35);
                vec3 cloudTint = mix(vec3(0.11, 0.21, 0.29), vec3(0.46, 0.41, 0.38), uProgress);
                col = mix(col, cloudTint, cloud * 0.32 * smoothstep(0.02, 0.25, h));

                // Undulating emerald-cyan Aurora ribbons
                float auroraMask = smoothstep(0.09, 0.36, h) * (1.0 - smoothstep(0.55, 0.92, h));
                vec2 aUv = d.xz / (d.y + 0.32);
                float wave1 = sin(aUv.x * 2.6 + uTime * 0.22 + sin(aUv.y * 1.8 - uTime * 0.14) * 1.4);
                float wave2 = sin(aUv.x * 4.4 - uTime * 0.17 + aUv.y * 2.4);
                float ribbon = smoothstep(0.25, 0.96, wave1 * 0.62 + wave2 * 0.38);
                float curtain = vnoise(vec2(aUv.x * 3.5 + uTime * 0.09, aUv.y * 1.4));
                float aurStr = ribbon * curtain * auroraMask * (0.68 - uProgress * 0.22);
                vec3 aurCol = mix(vec3(0.10, 0.82, 0.66), vec3(0.32, 0.72, 0.96), smoothstep(0.12, 0.55, h));
                col += aurCol * aurStr * 0.62;

                // Twinkling starfield (fades slightly as dawn progresses)
                vec2 starGrid = floor(d.xz / (d.y + 0.18) * 120.0);
                float st = hash2(starGrid);
                if (st > 0.992) {
                    float twinkle = 0.55 + 0.45 * sin(uTime * (2.0 + st * 4.0) + st * 90.0);
                    float starAlpha = smoothstep(0.10, 0.42, h) * (1.0 - uProgress * 0.55) * twinkle;
                    col += vec3(0.82, 0.92, 1.0) * starAlpha * 0.85;
                }
            }

            // Glowing Moon / Astral Sun Disc with soft atmospheric corona
            float moonDot = max(dot(d, normalize(uMoonDir)), 0.0001);
            float halo = pow(moonDot, 10.0) * 0.34 + pow(moonDot, 48.0) * 0.55;
            float disc = smoothstep(0.9984, 0.9993, moonDot);
            vec3 moonColor = mix(vec3(0.76, 0.90, 1.0), vec3(1.0, 0.89, 0.68), uProgress);
            col += moonColor * (halo + disc * 1.5);

            // Ground haze blend at very low horizon
            col = mix(uFogColor, col, smoothstep(-0.04, 0.12, d.y));
            col = acesToneMap(col);
            gl_FragColor = vec4(pow(max(col, vec3(0.0001)), vec3(0.4545)), 1.0);
        }
    """

    // 2. Terrain Shader: multi-biome procedural texturing, dynamic lantern + beacon point lights
    const val TERRAIN_VERT = """
        uniform mat4 uViewProj;
        attribute vec3 aPos;
        attribute vec3 aNormal;
        attribute vec3 aColor;
        attribute float aExtra; // path mask (0..1)
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying vec3 vColor;
        varying float vPath;
        void main() {
            vWorldPos = aPos;
            vNormal = normalize(aNormal);
            vColor = aColor;
            vPath = aExtra;
            gl_Position = uViewProj * vec4(aPos, 1.0);
        }
    """

    const val TERRAIN_FRAG = PREC + COMMON_HELPERS + """
        uniform vec3 uCamPos;
        uniform vec3 uLanternPos;
        uniform float uLanternIntensity;
        uniform vec3 uBeaconPos;
        uniform vec3 uBeaconColor;
        uniform float uBeaconIntensity;
        uniform vec3 uMoonDir;
        uniform vec3 uMoonColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform float uProgress;
        uniform float uTime;
        uniform float uHighQuality;
        uniform float uDesaturate;

        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying vec3 vColor;
        varying float vPath;

        void main() {
            vec3 N = normalize(vNormal);
            vec3 V = normalize(uCamPos - vWorldPos);
            float dist = length(uCamPos - vWorldPos);

            // Procedural multi-scale ground micro-detail
            float n1 = vnoise(vWorldPos.xz * 0.28);
            float n2 = vnoise(vWorldPos.xz * 1.15);
            float detail = mix(0.84, 1.16, n1 * 0.65 + n2 * 0.35);

            // Height & slope-based biome coloring
            float slope = 1.0 - clamp(N.y, 0.0, 1.0);
            vec3 shoreMud = vec3(0.06, 0.08, 0.085);
            vec3 mossGrass = vec3(0.075, 0.145, 0.115) * detail;
            vec3 deepForest = vec3(0.055, 0.11, 0.095) * detail;
            vec3 rockCliff = vec3(0.145, 0.165, 0.19) * mix(0.75, 1.25, n2);
            vec3 ridgeFrost = vec3(0.26, 0.30, 0.34) * detail;
            vec3 stonePath = vec3(0.22, 0.20, 0.17) * mix(0.85, 1.22, vnoise(vWorldPos.xz * 2.2));

            vec3 albedo = mix(deepForest, mossGrass, smoothstep(0.35, 0.72, n1));
            albedo = mix(shoreMud, albedo, smoothstep(-0.3, 1.35, vWorldPos.y));
            albedo = mix(albedo, rockCliff, smoothstep(0.19, 0.42, slope));
            albedo = mix(albedo, ridgeFrost, smoothstep(10.5, 19.0, vWorldPos.y) * smoothstep(0.0, 0.4, 1.0 - slope));

            // Carved weathered flagstone & dirt path
            float pathMix = smoothstep(0.12, 0.62, vPath) * smoothstep(0.42, 0.1, slope);
            albedo = mix(albedo, stonePath, pathMix);

            // Subtle shoreline wetness darken + sheen
            float wet = 1.0 - smoothstep(-0.15, 0.95, vWorldPos.y);
            albedo *= mix(1.0, 0.58, wet);

            // Hemispheric sky/ground ambient bounce
            float hemi = N.y * 0.5 + 0.5;
            vec3 ambientSky = mix(vec3(0.10, 0.18, 0.26), vec3(0.26, 0.27, 0.30), uProgress);
            vec3 ambientGround = vec3(0.03, 0.05, 0.06);
            vec3 lighting = albedo * mix(ambientGround, ambientSky, hemi);

            // Key directional moonlight / dawnlight
            vec3 L = normalize(uMoonDir);
            float diff = max(dot(N, L), 0.0);
            lighting += albedo * uMoonColor * diff * 0.95;

            // Subtle wet shore specular glint
            if (wet > 0.05) {
                vec3 H = normalize(L + V);
                float spec = pow(max(dot(N, H), 0.0001), 40.0) * wet * 0.55;
                lighting += uMoonColor * spec;
            }

            // Player's flickering warm Explorer Lantern dynamic point light
            vec3 toLantern = uLanternPos - vWorldPos;
            float dLantern = length(toLantern);
            if (dLantern < 34.0) {
                vec3 lDir = toLantern / max(dLantern, 0.001);
                float att = 1.0 / (1.0 + 0.06 * dLantern + 0.018 * dLantern * dLantern);
                float lDiff = max(dot(N, lDir), 0.15);
                lighting += albedo * vec3(1.0, 0.72, 0.34) * lDiff * att * uLanternIntensity * 2.2;
            }

            // Nearest active landmark / relic dynamic beacon light
            if (uBeaconIntensity > 0.01) {
                vec3 toB = uBeaconPos - vWorldPos;
                float dB = length(toB);
                if (dB < 38.0) {
                    vec3 bDir = toB / max(dB, 0.001);
                    float attB = 1.0 / (1.0 + 0.05 * dB + 0.012 * dB * dB);
                    float bDiff = max(dot(N, bDir), 0.12);
                    lighting += albedo * uBeaconColor * bDiff * attB * uBeaconIntensity * 2.5;
                }
            }

            // Atmospheric height-aware exponential squared fog
            float fogHeightFactor = mix(1.22, 0.62, smoothstep(0.0, 14.0, vWorldPos.y));
            if (uHighQuality > 0.5) {
                // Soft drifting ground mist layer
                float mistWave = 0.85 + 0.25 * sin(vWorldPos.x * 0.09 + uTime * 0.25) * cos(vWorldPos.z * 0.08 - uTime * 0.18);
                fogHeightFactor *= mix(1.0, mistWave, smoothstep(8.0, 0.0, vWorldPos.y));
            }
            // Subtle moonlight ridge rim for richer depth
            float rim = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 3.4) * smoothstep(0.0, 0.7, N.y);
            lighting += uMoonColor * rim * 0.18;

            float fArg = dist * uFogDensity * fogHeightFactor;
            float fogAmount = 1.0 - exp(-(fArg * fArg));
            fogAmount = clamp(fogAmount, 0.0, 0.96);

            vec3 finalCol = mix(lighting, uFogColor, fogAmount);
            float lum = dot(finalCol, vec3(0.299, 0.587, 0.114));
            finalCol = mix(finalCol, vec3(lum) * vec3(0.95, 0.97, 1.0), uDesaturate);
            finalCol = acesToneMap(finalCol * 1.18);
            gl_FragColor = vec4(pow(max(finalCol, vec3(0.0001)), vec3(0.4545)), 1.0);
        }
    """

    // 3. Solid World Mesh Shader: ruins, arches, monoliths, trees (vertex wind sway), rocks, lanterns, relics
    const val SOLID_VERT = """
        uniform mat4 uViewProj;
        uniform mat4 uModel;
        uniform float uTime;
        attribute vec3 aPos;
        attribute vec3 aNormal;
        attribute vec3 aColor;
        attribute float aExtra; // 0 = rigid, >0 = wind sway if <0.95, >=1.0 = emissive strength (extra - 1.0)
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying vec3 vColor;
        varying float vEmissive;

        void main() {
            vec3 localPos = aPos;
            float sway = (aExtra > 0.01 && aExtra < 0.95) ? aExtra : 0.0;
            vEmissive = (aExtra >= 1.0) ? (aExtra - 1.0) : 0.0;

            vec4 world = uModel * vec4(localPos, 1.0);
            if (sway > 0.0) {
                float phase = world.x * 0.35 + world.z * 0.28;
                world.x += sin(uTime * 1.25 + phase) * sway * 0.18;
                world.z += cos(uTime * 0.95 + phase * 1.3) * sway * 0.13;
            }
            vWorldPos = world.xyz;
            // Transform normal (handles rotation/uniform scale cleanly)
            vNormal = normalize(mat3(uModel) * aNormal);
            vColor = aColor;
            gl_Position = uViewProj * world;
        }
    """

    const val SOLID_FRAG = PREC + COMMON_HELPERS + """
        uniform vec3 uCamPos;
        uniform vec3 uLanternPos;
        uniform float uLanternIntensity;
        uniform vec3 uBeaconPos;
        uniform vec3 uBeaconColor;
        uniform float uBeaconIntensity;
        uniform vec3 uMoonDir;
        uniform vec3 uMoonColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform float uProgress;
        uniform float uTintEmissive;
        uniform vec3 uColorTint;
        uniform float uDesaturate;

        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying vec3 vColor;
        varying float vEmissive;

        void main() {
            vec3 N = normalize(vNormal);
            vec3 V = normalize(uCamPos - vWorldPos);
            float dist = length(uCamPos - vWorldPos);

            // Subtle procedural stone/bark variation
            float grain = mix(0.88, 1.12, vnoise(vWorldPos.xy * 1.6 + vWorldPos.z * 1.2));
            vec3 tinted = vColor * uColorTint;
            vec3 albedo = tinted * mix(grain, 1.0, step(0.15, vEmissive));

            float hemi = N.y * 0.5 + 0.5;
            vec3 ambientSky = mix(vec3(0.11, 0.20, 0.29), vec3(0.30, 0.30, 0.33), uProgress);
            vec3 ambientGround = vec3(0.035, 0.055, 0.065);
            vec3 lighting = albedo * mix(ambientGround, ambientSky, hemi);

            // Directional moonlight
            vec3 L = normalize(uMoonDir);
            float diff = max(dot(N, L), 0.0);
            lighting += albedo * uMoonColor * diff * 0.92;

            // Silhouette rim light so ruins & pines pop beautifully against twilight mist
            float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * (0.4 + 0.6 * hemi);
            vec3 rimColor = mix(vec3(0.24, 0.52, 0.62), vec3(0.75, 0.62, 0.44), uProgress);
            lighting += rimColor * rim * 0.36;

            // Player warm lantern dynamic light
            vec3 toLantern = uLanternPos - vWorldPos;
            float dLantern = length(toLantern);
            if (dLantern < 30.0) {
                vec3 lDir = toLantern / max(dLantern, 0.001);
                float att = 1.0 / (1.0 + 0.06 * dLantern + 0.02 * dLantern * dLantern);
                float lDiff = max(dot(N, lDir), 0.12);
                lighting += albedo * vec3(1.0, 0.72, 0.34) * lDiff * att * uLanternIntensity * 2.1;
            }

            // Active landmark / relic beacon glow
            if (uBeaconIntensity > 0.01) {
                vec3 toB = uBeaconPos - vWorldPos;
                float dB = length(toB);
                if (dB < 32.0) {
                    vec3 bDir = toB / max(dB, 0.001);
                    float attB = 1.0 / (1.0 + 0.05 * dB + 0.016 * dB * dB);
                    float bDiff = max(dot(N, bDir), 0.18);
                    lighting += albedo * uBeaconColor * bDiff * attB * uBeaconIntensity * 2.4;
                }
            }

            // Self-emissive runes, lanterns, braziers, relic crystals
            if (vEmissive > 0.01) {
                lighting += tinted * vEmissive * (1.2 + uTintEmissive);
            }

            float fArg = dist * uFogDensity;
            float fogAmount = 1.0 - exp(-(fArg * fArg));
            fogAmount = clamp(fogAmount, 0.0, 0.96);
            vec3 finalCol = mix(lighting, uFogColor, fogAmount);

            // Emissive objects glow softly slightly through thick mist
            if (vEmissive > 0.4) {
                finalCol = mix(finalCol, tinted * 1.4, (1.0 - fogAmount * 0.6) * 0.45);
            }

            float lum = dot(finalCol, vec3(0.299, 0.587, 0.114));
            finalCol = mix(finalCol, vec3(lum) * vec3(0.95, 0.97, 1.0), uDesaturate * (1.0 - step(0.45, vEmissive)));
            finalCol = acesToneMap(finalCol * 1.18);
            gl_FragColor = vec4(pow(max(finalCol, vec3(0.0001)), vec3(0.4545)), 1.0);
        }
    """

    // 4. Water Shader: animated dual-wave ripples, Fresnel sky reflection, moon glint, shoreline foam
    const val WATER_VERT = """
        uniform mat4 uViewProj;
        uniform float uTime;
        attribute vec3 aPos;
        varying vec3 vWorldPos;
        void main() {
            vec3 p = aPos;
            p.y += sin(p.x * 0.45 + uTime * 1.2) * 0.04 + cos(p.z * 0.52 - uTime * 0.95) * 0.035;
            vWorldPos = p;
            gl_Position = uViewProj * vec4(p, 1.0);
        }
    """

    const val WATER_FRAG = PREC + COMMON_HELPERS + """
        uniform vec3 uCamPos;
        uniform vec3 uMoonDir;
        uniform vec3 uMoonColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform float uTime;
        uniform float uProgress;
        uniform vec3 uLanternPos;
        uniform float uLanternIntensity;
        varying vec3 vWorldPos;

        void main() {
            vec2 p = vWorldPos.xz;
            // Dual-layer animated normal perturbation
            float w1 = vnoise(p * 0.55 + vec2(uTime * 0.18, -uTime * 0.12));
            float w2 = vnoise(p * 1.25 - vec2(uTime * 0.24, uTime * 0.16));
            float w3 = sin(p.x * 1.7 + uTime * 1.3) * 0.15 + cos(p.y * 1.4 - uTime * 1.1) * 0.15;
            vec3 N = normalize(vec3((w1 - w2) * 0.42 + w3 * 0.12, 1.0, (w2 - w1) * 0.36 - w3 * 0.12));

            vec3 V = normalize(uCamPos - vWorldPos);
            float dist = length(uCamPos - vWorldPos);

            float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 3.2);
            vec3 deepColor = mix(vec3(0.015, 0.055, 0.085), vec3(0.035, 0.095, 0.125), uProgress);
            vec3 skyRefl = mix(vec3(0.08, 0.22, 0.28), vec3(0.32, 0.36, 0.38), uProgress);
            vec3 col = mix(deepColor, skyRefl, clamp(fresnel * 1.15 + 0.08, 0.0, 1.0));

            // Moon/sun specular path shimmering across waves
            vec3 H = normalize(normalize(uMoonDir) + V);
            float nh = max(dot(N, H), 0.0001);
            float spec = pow(nh, 96.0) * 1.45;
            float sparkle = pow(nh, 18.0) * 0.18;
            col += uMoonColor * (spec + sparkle);

            // Warm lantern reflection on nearby ripples
            vec3 toL = uLanternPos - vWorldPos;
            float dL = length(toL);
            if (dL < 26.0) {
                vec3 hL = normalize(normalize(toL) + V);
                float att = 1.0 / (1.0 + 0.08 * dL + 0.025 * dL * dL);
                float lSpec = pow(max(dot(N, hL), 0.0001), 32.0) * uLanternIntensity * att * 2.2;
                col += vec3(1.0, 0.72, 0.35) * lSpec;
            }

            // Subtle shoreline ripple shimmer
            float rimWave = smoothstep(0.76, 0.96, w1 * 0.6 + w2 * 0.4);
            col += vec3(0.28, 0.56, 0.60) * rimWave * 0.08;

            float fArg = dist * uFogDensity;
            float fogAmount = 1.0 - exp(-(fArg * fArg));
            col = mix(col, uFogColor, clamp(fogAmount, 0.0, 0.96));
            col = acesToneMap(col * 1.12);
            gl_FragColor = vec4(pow(max(col, vec3(0.0001)), vec3(0.4545)), 0.86);
        }
    """

    // 5. Additive Glowing Particle Shader (fireflies, drifting spores, lantern wisps)
    const val PARTICLE_VERT = """
        uniform mat4 uViewProj;
        uniform float uTime;
        uniform float uPointScale;
        attribute vec3 aPos;
        attribute vec3 aColor;
        attribute float aExtra; // phase/size seed
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
            vec3 p = aPos;
            float ph = aExtra;
            p.x += sin(uTime * 0.65 + ph) * 0.85;
            p.y += sin(uTime * 0.95 + ph * 1.7) * 0.55;
            p.z += cos(uTime * 0.55 + ph * 1.2) * 0.85;
            vec4 clip = uViewProj * vec4(p, 1.0);
            gl_Position = clip;
            float dist = max(clip.w, 1.0);
            gl_PointSize = clamp((uPointScale * (0.7 + 0.5 * fract(ph * 0.37))) / dist, 3.0, 44.0);
            vColor = aColor;
            float pulse = 0.55 + 0.45 * sin(uTime * 2.4 + ph * 3.1);
            vAlpha = pulse * smoothstep(95.0, 22.0, dist);
        }
    """

    const val PARTICLE_FRAG = PREC + """
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
            vec2 c = gl_PointCoord - vec2(0.5);
            float d = length(c) * 2.0;
            if (d > 1.0) discard;
            float glow = pow(max(1.0 - d, 0.0001), 2.2);
            gl_FragColor = vec4(vColor * glow * 1.4, glow * vAlpha);
        }
    """

    // 6. Soft Vertical Sky Beam & Swirling Astral Gate Vortex Shader
    const val BEAM_VERT = """
        uniform mat4 uViewProj;
        uniform mat4 uModel;
        attribute vec3 aPos;
        attribute vec3 aColor;
        attribute float aExtra; // vertical UV 0 (bottom) -> 1 (top)
        varying vec3 vColor;
        varying float vV;
        void main() {
            vColor = aColor;
            vV = aExtra;
            gl_Position = uViewProj * uModel * vec4(aPos, 1.0);
        }
    """

    const val BEAM_FRAG = PREC + """
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uColorTint;
        varying vec3 vColor;
        varying float vV;
        void main() {
            float fade = (1.0 - smoothstep(0.0, 1.0, vV)) * smoothstep(0.0, 0.08, vV);
            float pulse = 0.72 + 0.28 * sin(uTime * 2.2 - vV * 6.0);
            gl_FragColor = vec4(vColor * uColorTint * (1.25 * pulse), fade * uAlpha * pulse);
        }
    """
}

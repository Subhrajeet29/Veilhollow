const COMMON_HELPERS = /* glsl */ `
  vec3 vhAces(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  float vhHash2(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float vhNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = vhHash2(i);
    float b = vhHash2(i + vec2(1.0, 0.0));
    float c = vhHash2(i + vec2(0.0, 1.0));
    float d = vhHash2(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float vhFbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      v += a * vhNoise(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  // Subtle screen-space dither to eliminate sky & fog banding
  vec3 vhDither(vec2 fragCoord) {
    float n = fract(sin(dot(fragCoord, vec2(12.9898, 78.233))) * 43758.5453);
    return vec3((n - 0.5) / 255.0);
  }

  // Single Gerstner wave accumulating exact tangent/binormal and Jacobian crest
  vec3 vhGerstner(
    vec2 dir,
    float steepness,
    float wavelength,
    float time,
    vec2 posXZ,
    inout vec3 tangent,
    inout vec3 binormal
  ) {
    float k = 6.2831853 / wavelength;
    float c = sqrt(9.8 / k);
    vec2 d = normalize(dir);
    float f = k * (dot(d, posXZ) - c * time);
    float a = steepness / k;
    float sf = sin(f);
    float cf = cos(f);

    tangent += vec3(
      -d.x * d.x * (steepness * sf),
      d.x * (steepness * cf),
      -d.x * d.y * (steepness * sf)
    );
    binormal += vec3(
      -d.x * d.y * (steepness * sf),
      d.y * (steepness * cf),
      -d.y * d.y * (steepness * sf)
    );

    return vec3(d.x * (a * cf), a * sf, d.y * (a * cf));
  }
`;

export const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SKY_FRAG = /* glsl */ `
  ${COMMON_HELPERS}
  uniform float uTime;
  uniform float uProgress;
  uniform vec3 uMoonDir;
  uniform vec3 uFogColor;
  uniform vec3 uSkyZenith;
  uniform vec3 uSkyMid;
  uniform vec3 uAuroraTint;
  uniform float uEclipse;
  uniform float uHighQuality;
  varying vec3 vDir;

  void main() {
    vec3 d = normalize(vDir);
    vec3 moonN = normalize(uMoonDir);
    float h = clamp(d.y, 0.0, 1.0);
    float moonDot = max(dot(d, moonN), 0.0001);

    vec3 col = mix(uFogColor, uSkyMid, smoothstep(0.0, 0.34, h));
    col = mix(col, uSkyZenith, smoothstep(0.22, 0.85, h));

    // Dusk/dawn horizon scattering band
    vec3 duskDir = normalize(vec3(-0.72, 0.08, -0.68));
    float duskBand = pow(max(dot(d, duskDir), 0.0), 4.0) * (1.0 - smoothstep(0.0, 0.48, h));
    col += mix(vec3(0.18, 0.10, 0.16), vec3(0.68, 0.36, 0.18), uProgress) * duskBand;

    // Subtle atmospheric forward scatter around moon horizon
    vec3 moonColor = mix(vec3(0.76, 0.90, 1.0), vec3(1.0, 0.89, 0.68), uProgress);
    float horizonMie = pow(moonDot, 5.0) * (1.0 - smoothstep(0.05, 0.65, h)) * 0.22;
    col += (uEclipse > 0.5 ? vec3(0.95, 0.48, 0.16) : moonColor) * horizonMie;

    if (d.y > 0.015) {
      // Stars behind clouds
      vec2 starGrid = floor(d.xz / (d.y + 0.18) * 124.0);
      float st = vhHash2(starGrid);
      if (st > 0.991) {
        float twinkle = 0.55 + 0.45 * sin(uTime * (2.0 + st * 4.0) + st * 90.0);
        float starAlpha = smoothstep(0.10, 0.42, h) * (1.0 - uProgress * 0.55) * twinkle;
        col += vec3(0.84, 0.93, 1.0) * starAlpha * 0.92;
      }

      // Aurora borealis curtains
      float auroraMask = smoothstep(0.09, 0.36, h) * (1.0 - smoothstep(0.55, 0.92, h));
      vec2 aUv = d.xz / (d.y + 0.32);
      float wave1 = sin(aUv.x * 2.6 + uTime * 0.22 + sin(aUv.y * 1.8 - uTime * 0.14) * 1.4);
      float wave2 = sin(aUv.x * 4.4 - uTime * 0.17 + aUv.y * 2.4);
      float ribbon = smoothstep(0.22, 0.96, wave1 * 0.62 + wave2 * 0.38);
      float curtain = vhFbm(vec2(aUv.x * 3.1 + uTime * 0.08, aUv.y * 1.35));
      float aurStr = ribbon * curtain * auroraMask * (0.76 - uProgress * 0.24);
      vec3 aurCol = mix(uAuroraTint, vec3(0.32, 0.72, 0.96), smoothstep(0.12, 0.55, h));
      col += aurCol * aurStr * 0.68;

      // Stepped volumetric clouds with moonlight self-shadowing
      float horizonFade = smoothstep(0.02, 0.24, h);
      vec2 baseUv = d.xz / (d.y + 0.22);
      vec2 wind = vec2(uTime * 0.011, -uTime * 0.006);
      float cloudAccum = 0.0;
      float lightAccum = 0.0;
      float transmittance = 1.0;
      float stepCount = uHighQuality > 0.5 ? 4.0 : 3.0;
      vec2 sunStep = moonN.xz * 0.11;

      for (int i = 0; i < 4; i++) {
        if (float(i) >= stepCount) break;
        float fi = float(i);
        float layerScale = 1.15 + fi * 0.38;
        vec2 uv = baseUv * layerScale + wind * (1.0 + fi * 0.35);
        float dens = smoothstep(0.41, 0.86, vhFbm(uv));
        if (dens > 0.01) {
          float shadowSample = smoothstep(0.40, 0.88, vhFbm(uv + sunStep * 1.6));
          float selfLight = mix(1.0, 0.30, shadowSample);
          float silverLining = pow(moonDot, 8.0) * (1.0 - shadowSample) * 0.95;
          float contrib = dens * (0.34 / stepCount) * transmittance * 2.1;
          cloudAccum += contrib;
          lightAccum += contrib * (selfLight * 0.78 + silverLining);
          transmittance *= (1.0 - dens * 0.32);
        }
      }

      vec3 cloudBase = mix(vec3(0.06, 0.11, 0.17), vec3(0.24, 0.22, 0.24), uProgress);
      vec3 cloudLit = mix(vec3(0.24, 0.38, 0.50), vec3(0.76, 0.63, 0.52), uProgress);
      if (uEclipse > 0.5) cloudLit = vec3(0.86, 0.44, 0.18);
      vec3 cloudCol = mix(cloudBase, cloudLit, clamp(lightAccum / max(cloudAccum, 0.001), 0.0, 1.0));
      float cloudAlpha = clamp(cloudAccum * horizonFade * 0.88, 0.0, 0.76);
      col = mix(col, cloudCol, cloudAlpha);

      // Crepuscular God rays radiating from the moon/eclipse disc through cloud gaps
      float rayCone = smoothstep(0.45, 0.98, moonDot);
      if (rayCone > 0.01) {
        vec2 rel = (d.xz - moonN.xz * (d.y / max(moonN.y, 0.15))) * 3.8;
        float ang = atan(rel.y, rel.x);
        float shafts = 0.5 + 0.5 * sin(ang * 9.0 + uTime * 0.18);
        shafts *= 0.55 + 0.45 * sin(ang * 17.0 - uTime * 0.11);
        float gapMod = 1.0 - cloudAlpha * 0.55;
        vec3 rayTint = uEclipse > 0.5 ? vec3(1.0, 0.54, 0.18) : moonColor;
        col += rayTint * rayCone * pow(max(shafts, 0.0001), 2.2) * gapMod * 0.16 * smoothstep(0.02, 0.22, h);
      }
    }

    // Moon disc & analytical bloom halo / Dark Sun eclipse corona
    float halo = pow(moonDot, 10.0) * 0.34 + pow(moonDot, 48.0) * 0.62 + pow(moonDot, 140.0) * 0.45;
    float disc = smoothstep(0.9984, 0.9993, moonDot);
    if (uEclipse > 0.5) {
      float corona = smoothstep(0.9960, 0.9986, moonDot) * (1.0 - disc);
      col += vec3(1.0, 0.66, 0.22) * (corona * 2.6 + halo * 0.42);
      col = mix(col, vec3(0.008, 0.008, 0.012), disc);
    } else {
      col += moonColor * (halo + disc * 1.65);
    }

    col = mix(uFogColor, col, smoothstep(-0.04, 0.12, d.y));
    col = vhAces(col);
    col = pow(max(col, vec3(0.0001)), vec3(0.4545)) + vhDither(gl_FragCoord.xy);
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export const TERRAIN_VERT = /* glsl */ `
  attribute float aExtra;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vPath;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vPath = aExtra;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const TERRAIN_FRAG = /* glsl */ `
  ${COMMON_HELPERS}
  uniform vec3 uCamPos;
  uniform vec3 uLanternPos;
  uniform vec3 uLanternColor;
  uniform float uLanternIntensity;
  uniform vec3 uBeaconPos;
  uniform vec3 uBeaconColor;
  uniform float uBeaconIntensity;
  uniform vec3 uExtraLightPos[4];
  uniform vec3 uExtraLightColor[4];
  uniform vec3 uMoonDir;
  uniform vec3 uMoonColor;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uProgress;
  uniform float uTime;
  uniform float uHighQuality;
  uniform float uDesaturate;
  uniform float uFrost;
  uniform float uHallucination;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vPath;

  void main() {
    vec3 geomN = normalize(vNormal);
    vec3 V = normalize(uCamPos - vWorldPos);
    float dist = length(uCamPos - vWorldPos);

    float n1 = vhNoise(vWorldPos.xz * 0.28);
    float n2 = vhNoise(vWorldPos.xz * 1.15);
    float n3 = vhFbm(vWorldPos.xz * 0.95);
    float detail = mix(0.82, 1.18, n1 * 0.62 + n2 * 0.38);

    float slope = 1.0 - clamp(geomN.y, 0.0, 1.0);
    vec3 shoreMud = vec3(0.06, 0.08, 0.085);
    vec3 mossGrass = vec3(0.075, 0.145, 0.115) * detail;
    vec3 deepForest = vec3(0.055, 0.11, 0.095) * detail;
    vec3 rockCliff = vec3(0.145, 0.165, 0.19) * mix(0.75, 1.25, n3);
    vec3 ridgeFrost = vec3(0.28, 0.33, 0.38) * detail;
    float stoneNoise = vhNoise(vWorldPos.xz * 2.4);
    float cobbleCrack = smoothstep(0.08, 0.35, abs(sin(vWorldPos.x * 3.1 + stoneNoise * 2.2) * sin(vWorldPos.z * 2.9 - stoneNoise * 1.9)));
    vec3 stonePath = vec3(0.22, 0.20, 0.17) * mix(0.70, 1.24, cobbleCrack * 0.65 + stoneNoise * 0.35);

    vec3 albedo = mix(deepForest, mossGrass, smoothstep(0.35, 0.72, n1));
    albedo = mix(shoreMud, albedo, smoothstep(-0.3, 1.35, vWorldPos.y));
    albedo = mix(albedo, rockCliff, smoothstep(0.19, 0.42, slope));
    albedo = mix(albedo, ridgeFrost, smoothstep(10.5, 19.0, vWorldPos.y) * smoothstep(0.0, 0.4, 1.0 - slope));
    albedo = mix(albedo, vec3(0.56, 0.66, 0.76) * detail, uFrost * 0.55 * smoothstep(0.2, 0.85, geomN.y));

    float slopeFlat = 1.0 - smoothstep(0.1, 0.42, slope);
    float pathMix = smoothstep(0.12, 0.62, vPath) * slopeFlat;
    albedo = mix(albedo, stonePath, pathMix);

    float wet = 1.0 - smoothstep(-0.15, 0.95, vWorldPos.y);
    albedo *= mix(1.0, 0.58, wet);

    // Procedural finite-difference normal mapping (strongest within 65 units)
    vec3 N = geomN;
    float bumpFade = 1.0 - smoothstep(22.0, 72.0, dist);
    if (bumpFade > 0.02) {
      float eps = 0.22;
      float freq = mix(0.85, 2.2, pathMix);
      float hC = vhFbm(vWorldPos.xz * freq);
      float hX = vhFbm((vWorldPos.xz + vec2(eps, 0.0)) * freq);
      float hZ = vhFbm((vWorldPos.xz + vec2(0.0, eps)) * freq);
      float bumpStrength = mix(0.26, 0.46, max(pathMix, smoothstep(0.18, 0.46, slope)));
      bumpStrength *= mix(1.0, 0.35, wet) * bumpFade * (uHighQuality > 0.5 ? 1.0 : 0.55);
      vec3 pert = vec3((hC - hX) * bumpStrength / eps, 1.0, (hC - hZ) * bumpStrength / eps);
      N = normalize(vec3(geomN.x + pert.x, max(geomN.y, 0.15), geomN.z + pert.z));
    }

    // Procedural roughness map: wet shore (smooth/glossy), frost/stone (satin), moss (matte)
    float roughness = mix(0.88, 0.52, max(pathMix, smoothstep(0.2, 0.45, slope)));
    roughness = mix(roughness, 0.34, uFrost * 0.65 * smoothstep(0.2, 0.85, geomN.y));
    roughness = mix(roughness, 0.14, wet);
    roughness = clamp(roughness + (n2 - 0.5) * 0.14, 0.10, 0.96);
    float specPow = mix(96.0, 12.0, roughness * roughness);
    float specStrength = mix(0.75, 0.06, roughness);

    // Ambient occlusion: crevice noise + valley/slope grounding
    float creviceAo = mix(0.72, 1.0, smoothstep(0.18, 0.78, n3));
    float valleyAo = mix(0.76, 1.0, smoothstep(-0.6, 5.5, vWorldPos.y));
    float ao = mix(creviceAo * valleyAo, mix(0.68, 1.0, cobbleCrack), pathMix * 0.65);

    // Hemisphere sky + indirect global illumination bounce
    float hemi = N.y * 0.5 + 0.5;
    vec3 ambientSky = mix(vec3(0.10, 0.18, 0.26), vec3(0.26, 0.27, 0.30), uProgress);
    vec3 ambientGround = vec3(0.032, 0.052, 0.064);
    vec3 giBounce = albedo * vec3(0.18, 0.26, 0.32) * (1.0 - slope) * 0.22;
    vec3 lighting = (albedo * mix(ambientGround, ambientSky, hemi) + giBounce) * ao;

    // Directional moon diffuse + PBR-inspired roughness specular
    vec3 L = normalize(uMoonDir);
    float diff = max(dot(N, L), 0.0);
    lighting += albedo * uMoonColor * diff * 0.96;

    vec3 H = normalize(L + V);
    float nh = max(dot(N, H), 0.0001);
    float fresnelSpec = 0.04 + 0.96 * pow(max(1.0 - max(dot(V, H), 0.0), 0.0001), 5.0);
    lighting += uMoonColor * pow(nh, specPow) * specStrength * (0.45 + fresnelSpec) * (0.35 + 0.65 * diff);

    // Player Lantern dynamic light + warm indirect bounce
    vec3 toLantern = uLanternPos - vWorldPos;
    float dLantern = length(toLantern);
    if (dLantern < 34.0 && uLanternIntensity > 0.01) {
      vec3 lDir = toLantern / max(dLantern, 0.001);
      float att = 1.0 / (1.0 + 0.06 * dLantern + 0.018 * dLantern * dLantern);
      float lDiff = max(dot(N, lDir), 0.12);
      vec3 lH = normalize(lDir + V);
      float lSpec = pow(max(dot(N, lH), 0.0001), specPow * 0.7) * specStrength * 0.75;
      lighting += (albedo * lDiff * 2.2 + uLanternColor * lSpec) * uLanternColor * att * uLanternIntensity;
      // Subtle lantern warm GI bounce in sheltered crevices
      lighting += albedo * uLanternColor * att * uLanternIntensity * 0.16 * (1.0 - diff);
    }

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

    // Multi-point dynamic lighting + campfire heat haze shimmer
    float heatGlow = 0.0;
    for (int i = 0; i < 4; i++) {
      vec3 toE = uExtraLightPos[i] - vWorldPos;
      float dE = length(toE);
      if (dE < 22.0) {
        vec3 eDir = toE / max(dE, 0.001);
        float attE = 1.0 / (1.0 + 0.1 * dE + 0.04 * dE * dE);
        float shimmer = 1.0 + 0.08 * sin(uTime * 11.0 + vWorldPos.x * 2.4 + float(i) * 1.9);
        lighting += albedo * uExtraLightColor[i] * max(dot(N, eDir), 0.15) * attE * 2.0 * shimmer;
        if (dE < 7.0) {
          heatGlow += (1.0 - smoothstep(0.0, 7.0, dE)) * 0.08 * (0.5 + 0.5 * sin(uTime * 14.0 + vWorldPos.y * 8.0));
        }
      }
    }
    lighting *= 1.0 + heatGlow;

    // Fresnel grazing rim highlight
    float rim = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 3.4) * smoothstep(0.0, 0.7, N.y);
    lighting += uMoonColor * rim * 0.20;

    // Volumetric height fog + forward scattering toward moon & lantern
    float fogHeightFactor = mix(1.26, 0.58, smoothstep(0.0, 14.0, vWorldPos.y));
    float mistWave = 0.85 + 0.25 * sin(vWorldPos.x * 0.09 + uTime * 0.25) * cos(vWorldPos.z * 0.08 - uTime * 0.18);
    float lowMask = 1.0 - smoothstep(0.0, 8.5, vWorldPos.y);
    fogHeightFactor *= mix(1.0, mistWave, lowMask * (uHighQuality > 0.5 ? 1.0 : 0.5));

    float fArg = dist * uFogDensity * fogHeightFactor;
    float fogAmount = clamp(1.0 - exp(-(fArg * fArg)), 0.0, 0.96);

    float viewMoon = max(dot(-V, L), 0.0);
    vec3 fogScat = uFogColor + uMoonColor * pow(max(viewMoon, 0.0001), 6.0) * 0.22;
    if (dLantern < 30.0 && uLanternIntensity > 0.01) {
      float lanScat = exp(-dLantern * 0.09) * uLanternIntensity * 0.14;
      fogScat += uLanternColor * lanScat * (1.0 - fogAmount * 0.5);
    }

    vec3 finalCol = mix(lighting, fogScat, fogAmount);
    float pulseDesat = clamp(uDesaturate + uHallucination * (0.28 + 0.2 * sin(uTime * 3.1)), 0.0, 0.92);
    float lum = dot(finalCol, vec3(0.299, 0.587, 0.114));
    finalCol = mix(finalCol, vec3(lum) * vec3(0.95, 0.97, 1.0), pulseDesat);
    finalCol = vhAces(finalCol * 1.18);
    finalCol = pow(max(finalCol, vec3(0.0001)), vec3(0.4545)) + vhDither(gl_FragCoord.xy);
    gl_FragColor = vec4(clamp(finalCol, 0.0, 1.0), 1.0);
  }
`;

export const SOLID_VERT = /* glsl */ `
  uniform float uTime;
  attribute vec3 aColor;
  attribute float aExtra;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec3 vColor;
  varying float vEmissive;
  varying float vSway;
  varying float vLocalY;

  void main() {
    float sway = (aExtra > 0.01 && aExtra < 0.95) ? aExtra : 0.0;
    vEmissive = (aExtra >= 1.0) ? (aExtra - 1.0) : 0.0;
    vSway = sway;
    vLocalY = position.y;

    vec4 world = modelMatrix * vec4(position, 1.0);
    if (sway > 0.0) {
      float phase = world.x * 0.35 + world.z * 0.28;
      world.x += sin(uTime * 1.25 + phase) * sway * 0.18;
      world.z += cos(uTime * 0.95 + phase * 1.3) * sway * 0.13;
    }
    vWorldPos = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vColor = aColor;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const SOLID_FRAG = /* glsl */ `
  ${COMMON_HELPERS}
  uniform vec3 uCamPos;
  uniform vec3 uLanternPos;
  uniform vec3 uLanternColor;
  uniform float uLanternIntensity;
  uniform vec3 uBeaconPos;
  uniform vec3 uBeaconColor;
  uniform float uBeaconIntensity;
  uniform vec3 uExtraLightPos[4];
  uniform vec3 uExtraLightColor[4];
  uniform vec3 uMoonDir;
  uniform vec3 uMoonColor;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uProgress;
  uniform float uTintEmissive;
  uniform vec3 uColorTint;
  uniform float uDesaturate;
  uniform float uOpacity;
  uniform float uHallucination;
  uniform float uTime;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec3 vColor;
  varying float vEmissive;
  varying float vSway;
  varying float vLocalY;

  void main() {
    vec3 geomN = normalize(vNormal);
    vec3 V = normalize(uCamPos - vWorldPos);
    float dist = length(uCamPos - vWorldPos);

    // Procedural grain & micro-normal bump for stone/wood surfaces
    vec2 gUv = vWorldPos.xy * 1.55 + vec2(vWorldPos.z * 1.15, vWorldPos.z * 0.42);
    float nC = vhNoise(gUv);
    float grain = mix(0.86, 1.14, nC);
    vec3 tinted = vColor * uColorTint;
    vec3 albedo = tinted * mix(grain, 1.0, step(0.15, vEmissive));

    vec3 N = geomN;
    float bumpFade = (1.0 - smoothstep(14.0, 48.0, dist)) * (1.0 - step(0.12, vEmissive));
    if (bumpFade > 0.02) {
      float nX = vhNoise(gUv + vec2(0.18, 0.0));
      float nY = vhNoise(gUv + vec2(0.0, 0.18));
      N = normalize(geomN + vec3((nC - nX) * 0.35, (nC - nY) * 0.35, 0.0) * bumpFade);
    }

    // Contact & cavity ambient occlusion (grounding undersides & recessed crevices)
    float hemi = N.y * 0.5 + 0.5;
    float baseAo = mix(0.68, 1.0, smoothstep(-0.2, 2.4, vLocalY));
    float ao = mix(0.76, 1.0, hemi) * mix(0.86, 1.0, nC) * mix(1.0, baseAo, 0.42);

    vec3 ambientSky = mix(vec3(0.11, 0.20, 0.29), vec3(0.30, 0.30, 0.33), uProgress);
    vec3 ambientGround = vec3(0.035, 0.055, 0.065);
    vec3 giBounce = albedo * ambientSky * 0.16;
    vec3 lighting = (albedo * mix(ambientGround, ambientSky, hemi) + giBounce) * ao;

    vec3 L = normalize(uMoonDir);
    float diff = max(dot(N, L), 0.0);
    lighting += albedo * uMoonColor * diff * 0.94;

    // Leaf translucency / subsurface scattering for swaying foliage
    if (vSway > 0.01) {
      float backMoon = pow(max(dot(V, -L), 0.0001), 3.0);
      float sssMask = vSway * (0.45 + 0.55 * clamp(N.y * 0.5 + 0.5, 0.0, 1.0));
      lighting += (albedo * 1.45 + uMoonColor * 0.25) * backMoon * sssMask * 0.65;
    }

    // Grazing Fresnel rim highlight separating silhouettes from fog
    float rim = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 3.0) * (0.4 + 0.6 * hemi);
    vec3 rimColor = mix(vec3(0.26, 0.54, 0.64), vec3(0.78, 0.64, 0.44), uProgress);
    lighting += rimColor * rim * 0.40;

    // Lantern light + foliage backlit glow
    vec3 toLantern = uLanternPos - vWorldPos;
    float dLantern = length(toLantern);
    if (dLantern < 30.0 && uLanternIntensity > 0.01) {
      vec3 lDir = toLantern / max(dLantern, 0.001);
      float att = 1.0 / (1.0 + 0.06 * dLantern + 0.02 * dLantern * dLantern);
      float lDiff = max(dot(N, lDir), 0.12);
      lighting += albedo * uLanternColor * lDiff * att * uLanternIntensity * 2.15;
      if (vSway > 0.01) {
        float backLantern = pow(max(dot(V, -lDir), 0.0001), 2.5);
        lighting += albedo * uLanternColor * backLantern * att * uLanternIntensity * vSway * 1.25;
      }
    }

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

    for (int i = 0; i < 4; i++) {
      vec3 toE = uExtraLightPos[i] - vWorldPos;
      float dE = length(toE);
      if (dE < 22.0) {
        vec3 eDir = toE / max(dE, 0.001);
        float attE = 1.0 / (1.0 + 0.1 * dE + 0.04 * dE * dE);
        lighting += albedo * uExtraLightColor[i] * max(dot(N, eDir), 0.15) * attE * 1.95;
      }
    }

    // Analytical emissive bloom halo for runes, lanterns, relics & beacons
    if (vEmissive > 0.01) {
      float coreHalo = 1.0 + 0.25 * pow(max(dot(N, V), 0.0), 2.0);
      lighting += tinted * vEmissive * (1.28 + uTintEmissive) * coreHalo;
    }

    float fArg = dist * uFogDensity;
    float fogAmount = clamp(1.0 - exp(-(fArg * fArg)), 0.0, 0.96);
    float viewMoon = max(dot(-V, L), 0.0);
    vec3 fogCol = uFogColor + uMoonColor * pow(max(viewMoon, 0.0001), 6.0) * 0.18;
    vec3 finalCol = mix(lighting, fogCol, fogAmount);

    if (vEmissive > 0.4) {
      finalCol = mix(finalCol, tinted * 1.48, (1.0 - fogAmount * 0.55) * 0.48);
    }

    float pulseDesat = clamp(uDesaturate + uHallucination * (0.28 + 0.2 * sin(uTime * 3.1)), 0.0, 0.92);
    float lum = dot(finalCol, vec3(0.299, 0.587, 0.114));
    finalCol = mix(finalCol, vec3(lum) * vec3(0.95, 0.97, 1.0), pulseDesat * (1.0 - step(0.45, vEmissive)));
    finalCol = vhAces(finalCol * 1.18);
    finalCol = pow(max(finalCol, vec3(0.0001)), vec3(0.4545)) + vhDither(gl_FragCoord.xy);
    gl_FragColor = vec4(clamp(finalCol, 0.0, 1.0), uOpacity);
  }
`;

export const WATER_VERT = /* glsl */ `
  ${COMMON_HELPERS}
  uniform float uTime;
  attribute float aDepth;
  varying vec3 vWorldPos;
  varying vec3 vGeoNormal;
  varying float vDepth;
  varying float vCrest;

  void main() {
    vec3 p = position;
    float shoreCalm = smoothstep(0.0, 0.85, aDepth);
    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);

    vec3 disp = vec3(0.0);
    disp += vhGerstner(vec2(0.84, 0.54), 0.13 * shoreCalm, 11.5, uTime * 0.85, p.xz, tangent, binormal);
    disp += vhGerstner(vec2(-0.42, 0.91), 0.09 * shoreCalm, 7.2, uTime * 1.05, p.xz, tangent, binormal);
    disp += vhGerstner(vec2(0.25, -0.97), 0.06 * shoreCalm, 4.1, uTime * 1.25, p.xz, tangent, binormal);

    p += disp * 0.55;
    vec3 gN = normalize(cross(binormal, tangent));
    if (gN.y < 0.0) gN = -gN;

    vec4 wp = modelMatrix * vec4(p, 1.0);
    vWorldPos = wp.xyz;
    vGeoNormal = gN;
    vDepth = aDepth;
    vCrest = clamp((disp.y * 2.4 + (1.0 - gN.y) * 3.0) * shoreCalm, 0.0, 1.0);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const WATER_FRAG = /* glsl */ `
  ${COMMON_HELPERS}
  uniform vec3 uCamPos;
  uniform vec3 uMoonDir;
  uniform vec3 uMoonColor;
  uniform vec3 uFogColor;
  uniform vec3 uWaterTint;
  uniform float uFogDensity;
  uniform float uTime;
  uniform float uProgress;
  uniform vec3 uLanternPos;
  uniform vec3 uLanternColor;
  uniform float uLanternIntensity;
  uniform float uFrost;
  uniform vec2 uRippleOrigin;
  uniform float uRippleTime;
  uniform float uHighQuality;
  varying vec3 vWorldPos;
  varying vec3 vGeoNormal;
  varying float vDepth;
  varying float vCrest;

  void main() {
    vec2 p = vWorldPos.xz;

    // Flow-map UV advection so ripples curl organically around the basin
    vec2 flowDir = vec2(
      vhNoise(p * 0.09 + vec2(0.0, uTime * 0.04)) - 0.5,
      vhNoise(p * 0.09 + vec2(5.2, -uTime * 0.04)) - 0.5
    ) * 1.35;
    float fPhase0 = fract(uTime * 0.12);
    float fPhase1 = fract(uTime * 0.12 + 0.5);
    float fBlend = abs((0.5 - fPhase0) / 0.5);

    float wA = vhNoise((p + flowDir * fPhase0) * 0.62 + vec2(uTime * 0.14, -uTime * 0.09));
    float wB = vhNoise((p + flowDir * fPhase1) * 0.62 - vec2(uTime * 0.14, uTime * 0.08));
    float w1 = mix(wB, wA, fBlend);
    float w2 = vhNoise(p * 1.42 - flowDir * 0.6 + vec2(-uTime * 0.22, uTime * 0.18));
    float w3 = sin(p.x * 1.9 + uTime * 1.45) * 0.12 + cos(p.y * 1.65 - uTime * 1.2) * 0.12;

    // Dynamic expanding footstep/splash ripple rings
    float rAge = uTime - uRippleTime;
    vec2 rSlope = vec2(0.0);
    float rFoam = 0.0;
    if (rAge > 0.0 && rAge < 3.6) {
      vec2 toR = p - uRippleOrigin;
      float rDist = length(toR);
      float front = rAge * 4.2;
      float rDelta = rDist - front;
      float ringEnv = exp(-(rDelta * rDelta) * 1.15) * exp(-rAge * 0.85);
      float wave = cos((rDist - front) * 5.2);
      vec2 dirR = toR / max(rDist, 0.001);
      rSlope = dirR * wave * ringEnv * 0.42;
      rFoam = clamp(max(wave, 0.0) * ringEnv * 0.65, 0.0, 1.0);
    }

    vec3 rippleN = normalize(vec3(
      vGeoNormal.x + (w1 - w2) * 0.34 + w3 * 0.10 + rSlope.x,
      1.0,
      vGeoNormal.z + (w2 - w1) * 0.30 - w3 * 0.10 + rSlope.y
    ));

    vec3 V = normalize(uCamPos - vWorldPos);
    float dist = length(uCamPos - vWorldPos);
    float fresnel = pow(max(1.0 - max(dot(rippleN, V), 0.0), 0.0001), 3.4);

    // Beer-Lambert depth absorption (clear shallow teal -> dark abyss)
    float depthFactor = clamp(vDepth / 2.2, 0.0, 1.0);
    vec3 shallowCol = mix(vec3(0.09, 0.28, 0.30), vec3(0.24, 0.34, 0.32), uProgress);
    vec3 deepColor = mix(uWaterTint, uWaterTint * 1.8, uProgress);
    vec3 bodyCol = mix(shallowCol, deepColor, smoothstep(0.0, 0.92, depthFactor));

    // Dual-layer animated water caustics visible in shallows
    float shallowMask = 1.0 - smoothstep(0.15, 1.65, vDepth);
    if (shallowMask > 0.02 && uHighQuality > 0.25) {
      vec2 cUv = p * 0.88 + rippleN.xz * 0.65;
      float c1 = abs(vhNoise(cUv + vec2(uTime * 0.24, -uTime * 0.18)) - 0.5);
      float c2 = abs(vhNoise(cUv * 1.35 + vec2(-uTime * 0.20, uTime * 0.22)) - 0.5);
      float caustic = pow(max(clamp(1.0 - (c1 + c2) * 1.65, 0.0, 1.0), 0.0001), 3.0);
      bodyCol += mix(vec3(0.28, 0.72, 0.76), uMoonColor, 0.4) * caustic * shallowMask * 0.42 * (1.0 - uFrost * 0.7);
    }

    vec3 skyRefl = mix(vec3(0.09, 0.23, 0.30), vec3(0.36, 0.40, 0.42), uProgress);
    vec3 col = mix(bodyCol, skyRefl, clamp(fresnel * 1.12 + 0.08, 0.0, 1.0));
    col = mix(col, vec3(0.60, 0.74, 0.86), uFrost * 0.58);

    // Moon specular streak
    vec3 L = normalize(uMoonDir);
    vec3 H = normalize(L + V);
    float nh = max(dot(rippleN, H), 0.0001);
    col += uMoonColor * (pow(nh, 110.0) * 1.65 + pow(nh, 20.0) * 0.22);

    // Lantern specular reflection streak
    vec3 toL = uLanternPos - vWorldPos;
    float dL = length(toL);
    if (dL < 26.0 && uLanternIntensity > 0.01) {
      vec3 hL = normalize(normalize(toL) + V);
      float att = 1.0 / (1.0 + 0.08 * dL + 0.025 * dL * dL);
      col += uLanternColor * pow(max(dot(rippleN, hL), 0.0001), 36.0) * uLanternIntensity * att * 2.4;
    }

    // Jacobian crest foam + shoreline lapping foam + ripple ring foam
    float crestFoam = smoothstep(0.46, 0.90, vCrest * 0.75 + (w1 * 0.55 + w2 * 0.45) * 0.45);
    float shoreLap = (1.0 - smoothstep(0.0, 0.48, vDepth + 0.06 * sin(uTime * 2.2 + p.x * 1.2 + p.y * 0.9)));
    float foamMask = clamp(crestFoam * 0.34 + shoreLap * 0.46 + rFoam * 0.42, 0.0, 0.78);
    vec3 foamCol = mix(vec3(0.44, 0.68, 0.74), vec3(0.76, 0.80, 0.82), uProgress);
    col = mix(col, foamCol, foamMask * (1.0 - uFrost * 0.45));

    // Distance fog with moon scatter
    float fArg = dist * uFogDensity;
    float fogAmount = clamp(1.0 - exp(-(fArg * fArg)), 0.0, 0.96);
    vec3 fogScat = uFogColor + uMoonColor * pow(max(dot(-V, L), 0.0001), 6.0) * 0.16;
    col = mix(col, fogScat, fogAmount);

    col = vhAces(col * 1.12);
    col = pow(max(col, vec3(0.0001)), vec3(0.4545)) + vhDither(gl_FragCoord.xy);
    float alpha = mix(0.68, 0.92, clamp(depthFactor + fresnel * 0.45 + foamMask * 0.4, 0.0, 1.0));
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), alpha);
  }
`;

export const PARTICLE_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPointScale;
  attribute vec3 aColor;
  attribute float aExtra;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float ph = aExtra;
    p.x += sin(uTime * 0.65 + ph) * 0.85;
    p.y += sin(uTime * 0.95 + ph * 1.7) * 0.55;
    p.z += cos(uTime * 0.55 + ph * 1.2) * 0.85;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float dist = max(-mvPosition.z, 1.0);
    gl_PointSize = clamp((uPointScale * (0.7 + 0.5 * fract(ph * 0.37))) / dist, 2.5, 42.0);
    vColor = aColor;
    float pulse = 0.55 + 0.45 * sin(uTime * 2.4 + ph * 3.1);
    float nearFade = smoothstep(1.2, 4.2, dist);
    float distFade = 1.0 - smoothstep(22.0, 95.0, dist);
    vAlpha = pulse * distFade * nearFade;
  }
`;

export const PARTICLE_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c) * 2.0;
    if (d > 1.0) discard;
    float halo = pow(max(1.0 - d, 0.0001), 2.3);
    float core = pow(max(1.0 - d, 0.0001), 6.0);
    vec3 bloomCol = vColor * halo * 1.15 + mix(vColor, vec3(1.0), 0.45) * core * 0.95;
    gl_FragColor = vec4(bloomCol, halo * vAlpha);
  }
`;

export const BEAM_VERT = /* glsl */ `
  attribute float aExtra;
  varying float vV;
  void main() {
    vV = aExtra;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const BEAM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uAlpha;
  uniform vec3 uColorTint;
  varying float vV;
  void main() {
    float fade = (1.0 - smoothstep(0.0, 1.0, vV)) * smoothstep(0.0, 0.08, vV);
    float pulse = 0.72 + 0.28 * sin(uTime * 2.2 - vV * 6.0);
    float shimmer = 0.88 + 0.12 * sin(uTime * 5.2 + vV * 18.0);
    gl_FragColor = vec4(uColorTint * (1.32 * pulse * shimmer), fade * uAlpha * pulse);
  }
`;

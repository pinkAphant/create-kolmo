import * as THREE from "three";
import type { WaveField } from "@pinkaphant/kolmo/water";

/** The colours of the scene: the sea fades into the horizon colour, and the sky is that colour at the horizon. */
export const PALETTE = {
    deep: "#0a3a5c",
    shallow: "#2f9fb3",
    horizon: "#b9dbea",
    zenith: "#4f93c9",
    foam: "#f2f8fb",
} as const;

/** Where the sun is: a unit vector toward it. */
export const SUN = new THREE.Vector3(-0.45, 0.62, -0.64).normalize();

/** The sea mesh: a square that follows the boat, with a vertex every `size / segments` metres. */
export const OCEAN = { size: 220, segments: 300, fogNear: 55, fogFar: 105 } as const;

const vertex = /* glsl */ `
uniform float uTime;
uniform vec2 uOrigin;
uniform float uLevel;
uniform vec4 uDirKW[WAVE_COUNT];
uniform vec4 uAmp[WAVE_COUNT];
varying vec3 vWorld;
varying vec3 vNormal;

// The same Gerstner sum as WaveField.displace in @pinkaphant/kolmo/water, on the arrays of WaveField.toUniforms():
// uDirKW is (Dx, Dz, k, omega) per wave and uAmp is (A, s, phase, q) per wave. The normal is the field's exact one.
void main() {
    vec2 rest = position.xz + uOrigin;
    vec3 p = vec3(rest.x, uLevel, rest.y);
    float a = 1.0;
    float b = 1.0;
    float c = 0.0;
    float gp = 0.0;
    float gq = 0.0;
    for (int i = 0; i < WAVE_COUNT; i++) {
        vec4 d = uDirKW[i];
        vec4 w = uAmp[i];
        float theta = d.z * (d.x * rest.x + d.y * rest.y) - d.w * uTime + w.z;
        float s = sin(theta);
        float co = cos(theta);
        p.x += w.w * d.x * co;
        p.z += w.w * d.y * co;
        p.y += w.x * s;
        float ss = w.y * s;
        a -= ss * d.x * d.x;
        b -= ss * d.y * d.y;
        c -= ss * d.x * d.y;
        float ak = w.x * d.z * co;
        gp += ak * d.x;
        gq += ak * d.y;
    }
    float det = a * b - c * c;
    vNormal = normalize(vec3(gq * c - b * gp, det, c * gp - gq * a));
    vWorld = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const fragment = /* glsl */ `
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uHorizon;
uniform vec3 uFoam;
uniform vec3 uSun;
uniform float uLevel;
uniform float uCrest;
uniform float uFoamAmount;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vWorld;
varying vec3 vNormal;

void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(cameraPosition - vWorld);
    float fresnel = pow(1.0 - max(dot(n, v), 0.0), 4.0);
    float lift = clamp((vWorld.y - uLevel) / max(uCrest, 0.05) * 0.5 + 0.5, 0.0, 1.0);
    float diffuse = max(dot(n, uSun), 0.0);
    vec3 col = mix(uDeep, uShallow, clamp(lift * 0.5 + diffuse * 0.45, 0.0, 1.0));
    col = mix(col, uHorizon, fresnel * 0.7);
    vec3 h = normalize(uSun + v);
    col += vec3(1.0, 0.95, 0.85) * pow(max(dot(n, h), 0.0), 140.0) * 0.7;
    col = mix(col, uFoam, smoothstep(0.78, 0.98, lift) * uFoamAmount);
    col = mix(col, uHorizon, smoothstep(uFogNear, uFogFar, distance(cameraPosition, vWorld)));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
}
`;

export interface OceanUniforms {
    [name: string]: THREE.IUniform;
    uTime: THREE.IUniform<number>;
    uOrigin: THREE.IUniform<THREE.Vector2>;
}

/** The sea's material for one wave field. `uTime` and `uOrigin` are the two things that change every frame. */
export function createOceanMaterial(field: WaveField, foam: number): THREE.ShaderMaterial & { uniforms: OceanUniforms } {
    const u = field.toUniforms();
    const uniforms: OceanUniforms = {
        uTime: { value: 0 },
        uOrigin: { value: new THREE.Vector2() },
        uLevel: { value: u.level },
        uDirKW: { value: u.dirKW },
        uAmp: { value: u.ampSteepPhase },
        uCrest: { value: field.maxCrest },
        uFoamAmount: { value: foam },
        uDeep: { value: new THREE.Color(PALETTE.deep) },
        uShallow: { value: new THREE.Color(PALETTE.shallow) },
        uHorizon: { value: new THREE.Color(PALETTE.horizon) },
        uFoam: { value: new THREE.Color(PALETTE.foam) },
        uSun: { value: SUN },
        uFogNear: { value: OCEAN.fogNear },
        uFogFar: { value: OCEAN.fogFar },
    };
    return new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms,
        defines: { WAVE_COUNT: u.count },
    }) as THREE.ShaderMaterial & { uniforms: OceanUniforms };
}

/** The sea mesh's geometry: a flat grid of rest positions in the XZ plane, centred on the origin. */
export function createOceanGeometry(): THREE.PlaneGeometry {
    const g = new THREE.PlaneGeometry(OCEAN.size, OCEAN.size, OCEAN.segments, OCEAN.segments);
    g.rotateX(-Math.PI / 2);
    return g;
}

const skyVertex = /* glsl */ `
varying vec3 vDir;
void main() {
    vDir = normalize(position);
    vec4 pos = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
    gl_Position = pos.xyww;
}
`;

const skyFragment = /* glsl */ `
uniform vec3 uHorizon;
uniform vec3 uZenith;
uniform vec3 uSun;
varying vec3 vDir;
void main() {
    vec3 d = normalize(vDir);
    vec3 col = mix(uHorizon, uZenith, pow(max(d.y, 0.0), 0.55));
    float s = max(dot(d, uSun), 0.0);
    col += vec3(1.0, 0.9, 0.7) * (pow(s, 600.0) * 2.0 + pow(s, 14.0) * 0.25);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
}
`;

export function createSkyMaterial(): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        uniforms: {
            uHorizon: { value: new THREE.Color(PALETTE.horizon) },
            uZenith: { value: new THREE.Color(PALETTE.zenith) },
            uSun: { value: SUN },
        },
        side: THREE.BackSide,
        depthWrite: false,
    });
}

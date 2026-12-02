import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import {
  ACTOR_GROUND_CLEARANCE,
  Actor,
  Game,
  Hud,
  Prop,
  Radar,
  Terrain,
  Toolgun,
  Vehicle,
  type EcctrlHandle,
} from "@pinkaphant/kolmo";
import { WaveField, createWaveSpectrum } from "@pinkaphant/kolmo/water";
import { usePhysicsClock } from "@pinkaphant/kolmo/water/react";
import { sampleRapierHeightfield } from "@khr3/core";

const VAULT = "https://khr3.optimuspi.workers.dev/assets";
const SEA_SIZE = 576;
const SEA_SEGMENTS = 96;
const SUN = new THREE.Vector3(40, 60, 24).normalize();

const SEA_VERT = /* glsl */ `
uniform float uTime;
uniform vec2 uOrigin;
uniform float uLevel;
uniform vec4 uDirKW[6];
uniform vec4 uAmp[6];
varying vec3 vWorld;

void main() {
  vec2 rest = position.xz + uOrigin;
  vec3 p = vec3(rest.x, uLevel, rest.y);
  for (int i = 0; i < 6; i++) {
    vec4 d = uDirKW[i];
    vec4 w = uAmp[i];
    float theta = d.z * (d.x * rest.x + d.y * rest.y) - d.w * uTime + w.z;
    p.x += w.w * d.x * cos(theta);
    p.z += w.w * d.y * cos(theta);
    p.y += w.x * sin(theta);
  }
  vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const SEA_FRAG = /* glsl */ `
uniform vec3 uSun;
uniform float uLevel;
uniform float uCrest;
varying vec3 vWorld;

void main() {
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (n.y < 0.0) n = -n;
  float lift = clamp((vWorld.y - uLevel) / max(uCrest, 0.05) * 0.5 + 0.5, 0.0, 1.0);
  float diffuse = max(dot(n, uSun), 0.0);
  float heightBand = floor(lift * 4.0) / 3.0;
  float lightBand = floor(diffuse * 3.0) / 2.0;
  vec3 col = mix(vec3(0.024, 0.184, 0.302), vec3(0.082, 0.592, 0.651), clamp(heightBand * 0.65 + lightBand * 0.25, 0.0, 1.0));
  float foam = step(0.88, lift) * step(0.35, diffuse);
  col = mix(col, vec3(0.949, 0.973, 0.984), foam);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

function islandHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const ridge = 14 - r * 0.14 + 1.6 * Math.sin(x * 0.045) * Math.cos(z * 0.04);
  return Math.max(-5, ridge);
}

function IslandSea() {
  const clock = usePhysicsClock();
  const { geometry, material } = useMemo(() => {
    const field = new WaveField({
      level: 0,
      waves: createWaveSpectrum({ seed: 11, count: 6, wavelength: 20, amplitude: 0.38, steepness: 0.75 }),
    });
    const u = field.toUniforms();
    const geo = new THREE.PlaneGeometry(SEA_SIZE, SEA_SIZE, SEA_SEGMENTS, SEA_SEGMENTS);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      vertexShader: SEA_VERT,
      fragmentShader: SEA_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uOrigin: { value: new THREE.Vector2(0, 0) },
        uLevel: { value: u.level },
        uDirKW: { value: u.dirKW },
        uAmp: { value: u.ampSteepPhase },
        uCrest: { value: field.maxCrest },
        uSun: { value: SUN },
      },
    });
    return { geometry: geo, material: mat };
  }, []);

  const mountsRef = useRef(0);
  useEffect(() => {
    mountsRef.current += 1;
    return () => {
      mountsRef.current -= 1;
      queueMicrotask(() => {
        if (mountsRef.current === 0) {
          geometry.dispose();
          material.dispose();
        }
      });
    };
  }, [geometry, material]);

  useFrame((state) => {
    const cell = SEA_SIZE / SEA_SEGMENTS;
    const cam = state.camera.position;
    (material.uniforms.uOrigin!.value as THREE.Vector2).set(
      Math.round(cam.x / cell) * cell,
      Math.round(cam.z / cell) * cell,
    );
    material.uniforms.uTime!.value = clock.time;
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}

export default function App() {
  const actorRef = useRef<EcctrlHandle>(null);
  const world = useMemo(() => {
    const heights = sampleRapierHeightfield(islandHeight, -192, -192, 384, 384, 128);
    const actor: [number, number, number] = [0, islandHeight(0, 9) + ACTOR_GROUND_CLEARANCE, 9];
    const car: [number, number, number] = [9, islandHeight(9, -6), -6];
    const outpost: [number, number, number] = [-12, islandHeight(-12, 6), 6];
    const pump: [number, number, number] = [-12, islandHeight(-12, 0), 0];
    const cache: [number, number, number] = [15, islandHeight(15, 18), 18];
    return { heights, actor, car, outpost, pump, cache };
  }, []);

  return (
    <>
      <Game skybox="day">
        <Terrain heights={world.heights} segments={128} size={[384, 384]} />
        <IslandSea />
        <Actor ref={actorRef} position={world.actor} />
        <Vehicle id="scrap" label="Scrap Hatchback" src={`${VAULT}/cars/kolmogorov_hatchback.glb`} position={world.car} />
        <Prop id="outpost" src={`${VAULT}/city/gas-canopy-roof.glb`} position={world.outpost} fixed />
        <Prop id="pump" src={`${VAULT}/city/gas-pump-twin.glb`} position={world.pump} fixed />
        <Prop id="cache" src={`${VAULT}/city/prop_arcade_cabinet.glb`} position={world.cache} fixed />
        <Toolgun
          src={`${VAULT}/weapons/kolmogorov_pistol.glb`}
          actorRef={actorRef}
          defaultArmedAsset={{
            id: "s15",
            name: "Silvia S15",
            src: `${VAULT}/cars/nissan_silvia_s15.glb`,
            kind: "vehicle",
          }}
        />
      </Game>
      <Hud />
      <Radar spec={{ range: 96, headingUp: true }} />
    </>
  );
}

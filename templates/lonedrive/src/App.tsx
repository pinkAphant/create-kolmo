import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  ACTOR_GROUND_CLEARANCE,
  Actor,
  Game,
  Hud,
  Prop,
  Radar,
  RoadRibbon,
  Terrain,
  Vehicle,
  radarRoadFromSpline,
  type EcctrlHandle,
} from "@pinkaphant/kolmo";
import {
  frontage,
  growRoad,
  makeTerrain,
  sampleRapierHeightfield,
  type Terrain as RoadTerrain,
} from "@khr3/roads";

const VAULT = "https://khr3.optimuspi.workers.dev/assets";
const CHUNK_SIZE = 288;
const CHUNK_SEGMENTS = 96;

function StreamedHighwayTerrain({ land, initialPos }: { land: RoadTerrain; initialPos: [number, number, number] }) {
  const cacheRef = useRef<Map<string, Float32Array>>(new Map());
  const camXZRef = useRef<[number, number]>([initialPos[0], initialPos[2]]);
  const [sector, setSector] = useState<[number, number]>(() => [
    Math.floor(initialPos[0] / CHUNK_SIZE),
    Math.floor(initialPos[2] / CHUNK_SIZE),
  ]);
  const sectorRef = useRef(sector);

  useFrame((state) => {
    camXZRef.current[0] = state.camera.position.x;
    camXZRef.current[1] = state.camera.position.z;
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      const cx = Math.floor(camXZRef.current[0] / CHUNK_SIZE);
      const cz = Math.floor(camXZRef.current[1] / CHUNK_SIZE);
      if (cx !== sectorRef.current[0] || cz !== sectorRef.current[1]) {
        sectorRef.current = [cx, cz];
        setSector([cx, cz]);
      }
    }, 150);
    return () => window.clearInterval(timer);
  }, []);

  const chunks = useMemo(() => {
    const list: Array<{ key: string; heights: Float32Array; position: [number, number, number] }> = [];
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cx = sector[0] + dx;
        const cz = sector[1] + dz;
        const key = `${cx},${cz}`;
        let heights = cacheRef.current.get(key);
        if (!heights) {
          heights = sampleRapierHeightfield(land, [cx * CHUNK_SIZE, 0, cz * CHUNK_SIZE], CHUNK_SIZE, CHUNK_SEGMENTS);
          cacheRef.current.set(key, heights);
        }
        list.push({
          key,
          heights,
          position: [(cx + 0.5) * CHUNK_SIZE, 0, (cz + 0.5) * CHUNK_SIZE],
        });
      }
    }
    return list;
  }, [land, sector]);

  return (
    <>
      {chunks.map((chunk) => (
        <Terrain
          key={chunk.key}
          heights={chunk.heights}
          segments={CHUNK_SEGMENTS}
          size={[CHUNK_SIZE, CHUNK_SIZE]}
          position={chunk.position}
          color="#6e5842"
        />
      ))}
    </>
  );
}

export default function App() {
  const actorRef = useRef<EcctrlHandle>(null);
  const world = useMemo(() => {
    const road = growRoad(14, {
      length: 8100,
      halfWidth: 4.5,
      controlSpacing: 78,
      maxTurn: 0.16,
      maxGrade: 0.05,
      hilliness: 21,
      start: [0, 3, 0],
    });
    const land = makeTerrain(14, road, {
      amplitude: 15,
      noise: { wavelength: 216, octaves: 4, gain: 0.5, lacunarity: 2 },
      maxSlope: 0.45,
      minShoulder: 9,
      verge: 3,
    });
    const at = road.at(36).pos;
    const stops = frontage(road, { spacing: 1080, setback: 9 }).slice(0, 6);
    const radarSpec = {
      range: 180,
      headingUp: true,
      roads: [radarRoadFromSpline(road, { id: "highway-14", maxStep: 18 })],
    };
    return {
      road,
      land,
      radarSpec,
      car: [at[0], at[1], at[2]] as [number, number, number],
      stops: stops.map((lot, idx) => ({
        key: `stop-${idx}`,
        canopy: [lot.front[0], lot.groundY, lot.front[2]] as [number, number, number],
        sign: [lot.front[0] + lot.facing[0] * 3, lot.groundY, lot.front[2] + lot.facing[2] * 3] as [number, number, number],
      })),
    };
  }, []);

  return (
    <>
      <Game skybox="dusk">
        <StreamedHighwayTerrain land={world.land} initialPos={world.car} />
        <RoadRibbon road={world.road} />
        {world.stops.map((stop) => (
          <Prop key={stop.key} id={stop.key} src={`${VAULT}/city/gas-canopy-roof.glb`} position={stop.canopy} fixed />
        ))}
        {world.stops.map((stop) => (
          <Prop key={`${stop.key}-sign`} id={`${stop.key}-sign`} src={`${VAULT}/city/neon-petro-sign.glb`} position={stop.sign} fixed />
        ))}
        <Vehicle id="gt" label="Long-Haul Coupe" src={`${VAULT}/cars/toyota_supra_a80.glb`} position={world.car} />
        <Actor ref={actorRef} position={[world.car[0] - 3, world.car[1] + ACTOR_GROUND_CLEARANCE, world.car[2]]} />
      </Game>
      <Hud />
      <Radar spec={world.radarSpec} />
    </>
  );
}

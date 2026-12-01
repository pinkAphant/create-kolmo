import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  ACTOR_GROUND_CLEARANCE,
  Actor,
  Game,
  Hud,
  Prop,
  Terrain,
  Vehicle,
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
const CHUNK_SIZE = 320;
const CHUNK_SEGMENTS = 96;

function StreamedHighwayTerrain({ land, initialPos }: { land: RoadTerrain; initialPos: [number, number, number] }) {
  const cacheRef = useRef<Map<string, Float32Array>>(new Map());
  const [sector, setSector] = useState<[number, number]>(() => [
    Math.floor(initialPos[0] / CHUNK_SIZE),
    Math.floor(initialPos[2] / CHUNK_SIZE),
  ]);
  const sectorRef = useRef(sector);

  useFrame((state) => {
    const cx = Math.floor(state.camera.position.x / CHUNK_SIZE);
    const cz = Math.floor(state.camera.position.z / CHUNK_SIZE);
    if (cx !== sectorRef.current[0] || cz !== sectorRef.current[1]) {
      sectorRef.current = [cx, cz];
      setSector([cx, cz]);
    }
  });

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
        />
      ))}
    </>
  );
}

export default function App() {
  const actorRef = useRef<EcctrlHandle>(null);
  const world = useMemo(() => {
    const road = growRoad(14, {
      length: 8000,
      halfWidth: 3.6,
      controlSpacing: 80,
      maxTurn: 0.16,
      maxGrade: 0.05,
      hilliness: 22,
      start: [0, 2, 0],
    });
    const land = makeTerrain(14, road, {
      amplitude: 16,
      noise: { wavelength: 220, octaves: 4, gain: 0.5, lacunarity: 2 },
      maxSlope: 0.45,
      minShoulder: 8,
      verge: 3,
    });
    const at = road.at(40).pos;
    const stops = frontage(road, { spacing: 1100, setback: 10 }).slice(0, 6);
    return {
      land,
      car: [at[0], at[1], at[2]] as [number, number, number],
      stops: stops.map((lot, idx) => ({
        key: `stop-${idx}`,
        canopy: [lot.front[0], lot.groundY, lot.front[2]] as [number, number, number],
        sign: [lot.front[0] + lot.facing[0] * 4, lot.groundY, lot.front[2] + lot.facing[2] * 4] as [number, number, number],
      })),
    };
  }, []);

  return (
    <>
      <Game skybox="dusk">
        <StreamedHighwayTerrain land={world.land} initialPos={world.car} />
        {world.stops.map((stop) => (
          <Prop key={stop.key} id={stop.key} src={`${VAULT}/city/gas-canopy-roof.glb`} position={stop.canopy} fixed />
        ))}
        {world.stops.map((stop) => (
          <Prop key={`${stop.key}-sign`} id={`${stop.key}-sign`} src={`${VAULT}/city/neon-petro-sign.glb`} position={stop.sign} fixed />
        ))}
        <Vehicle id="beater" label="Beater" src={`${VAULT}/cars/kolmogorov_hatchback.glb`} position={world.car} />
        <Actor ref={actorRef} position={[world.car[0] + 2.4, world.car[1] + ACTOR_GROUND_CLEARANCE, world.car[2]]} />
      </Game>
      <Hud />
    </>
  );
}

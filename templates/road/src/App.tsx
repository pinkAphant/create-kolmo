import { useMemo, useRef } from "react";
import {
  ACTOR_GROUND_CLEARANCE,
  Actor,
  Game,
  Hud,
  Prop,
  Terrain,
  Toolgun,
  Vehicle,
  type EcctrlHandle,
} from "@pinkaphant/kolmo";
import { frontage, growRoad, makeTerrain, sampleRapierHeightfield } from "@khr3/roads";

const VAULT = "https://khr3.optimuspi.workers.dev/assets";

export default function App() {
  const actorRef = useRef<EcctrlHandle>(null);

  const { heights, startPos, canopyPos, pumpPos } = useMemo(() => {
    const road = growRoad(42, {
      length: 600,
      halfWidth: 4.5,
      controlSpacing: 35,
      maxTurn: 0.28,
      maxGrade: 0.06,
      hilliness: 18,
      start: [0, 0, -140],
    });
    const land = makeTerrain(42, road, {
      amplitude: 12,
      noise: { wavelength: 140, octaves: 4, gain: 0.5, lacunarity: 2 },
      maxSlope: 0.55,
      minShoulder: 6,
      verge: 2,
    });
    const heights = sampleRapierHeightfield(land, [-160, 0, -160], 320, 128);
    const s0 = road.at(25).pos;
    const lots = frontage(road, { spacing: 24, setback: 6 });
    const lotA = lots[0];
    const lotB = lots[1];
    return {
      heights,
      startPos: [s0[0], s0[1], s0[2]] as [number, number, number],
      canopyPos: lotA
        ? ([lotA.front[0], lotA.groundY, lotA.front[2]] as [number, number, number])
        : ([10, 0, -110] as [number, number, number]),
      pumpPos: lotB
        ? ([lotB.front[0], lotB.groundY, lotB.front[2]] as [number, number, number])
        : ([10, 0, -86] as [number, number, number]),
    };
  }, []);

  return (
    <>
      <Game skybox="day">
        <Terrain heights={heights} segments={128} size={[320, 320]} />
        <Vehicle id="r34" label="Skyline R34" src={`${VAULT}/cars/nissan_skyline_r34.glb`} position={startPos} />
        <Prop id="canopy" src={`${VAULT}/city/gas-canopy-roof.glb`} position={canopyPos} fixed />
        <Prop id="pump" src={`${VAULT}/city/gas-pump-twin.glb`} position={pumpPos} fixed />
        <Actor ref={actorRef} position={[startPos[0] - 3.2, startPos[1] + ACTOR_GROUND_CLEARANCE, startPos[2]]} />
        <Toolgun
          src={`${VAULT}/weapons/kolmogorov_pistol.glb`}
          actorRef={actorRef}
          defaultArmedAsset={{
            id: "supra",
            name: "Supra A80",
            src: `${VAULT}/cars/toyota_supra_a80.glb`,
            kind: "vehicle",
          }}
        />
      </Game>
      <Hud />
    </>
  );
}

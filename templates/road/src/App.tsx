import { useMemo, useRef } from "react";
import {
  ACTOR_GROUND_CLEARANCE,
  Actor,
  Game,
  Hud,
  Prop,
  Radar,
  RoadRibbon,
  Settlement,
  Terrain,
  Toolgun,
  Vehicle,
  radarFootprintsFromBatches,
  radarRoadFromSpline,
  settlementShoulderWidth,
  type EcctrlHandle,
} from "@pinkaphant/kolmo";
import { instanceBatches, planSettlement } from "@khr3/c12";
import { frontage, growRoad, makeTerrain, sampleRapierHeightfield } from "@khr3/roads";

const VAULT = "https://khr3.optimuspi.workers.dev/assets";

export default function App() {
  const actorRef = useRef<EcctrlHandle>(null);

  const { road, heights, batches, radarSpec, startPos, canopyPos, pumpPos } = useMemo(() => {
    const builtRoad = growRoad(42, {
      length: 540,
      halfWidth: 4.5,
      controlSpacing: 36,
      maxTurn: 0.24,
      maxGrade: 0.05,
      hilliness: 14,
      start: [0, 0, -168],
    });
    const settlement = planSettlement(builtRoad, "village", 42, { centerS: 210, setback: 2 });
    const c12Batches = instanceBatches(settlement.pieces);
    const shoulder = settlementShoulderWidth("village", 2);
    const land = makeTerrain(42, builtRoad, {
      amplitude: 12,
      noise: { wavelength: 144, octaves: 4, gain: 0.5, lacunarity: 2 },
      maxSlope: 0.55,
      minShoulder: shoulder,
      verge: 4,
    });
    const hf = sampleRapierHeightfield(land, [-192, 0, -192], 384, 128);
    const s0 = builtRoad.at(36).pos;
    const lots = frontage(builtRoad, { spacing: 24, setback: 7 });
    const lotA = lots[0];
    const lotB = lots[1];
    const spec = {
      range: 108,
      headingUp: true,
      roads: [radarRoadFromSpline(builtRoad, { id: "main", maxStep: 6 })],
      footprints: radarFootprintsFromBatches(c12Batches),
    };
    return {
      road: builtRoad,
      heights: hf,
      batches: c12Batches,
      radarSpec: spec,
      startPos: [s0[0], s0[1], s0[2]] as [number, number, number],
      canopyPos: lotA
        ? ([lotA.front[0], lotA.groundY, lotA.front[2]] as [number, number, number])
        : ([12, 0, -120] as [number, number, number]),
      pumpPos: lotB
        ? ([lotB.front[0], lotB.groundY, lotB.front[2]] as [number, number, number])
        : ([12, 0, -96] as [number, number, number]),
    };
  }, []);

  return (
    <>
      <Game skybox="day">
        <Terrain heights={heights} segments={128} size={[384, 384]} />
        <RoadRibbon road={road} />
        <Settlement batches={batches} />
        <Vehicle id="r34" label="Skyline R34" src={`${VAULT}/cars/nissan_skyline_r34.glb`} position={startPos} />
        <Prop id="canopy" src={`${VAULT}/city/gas-canopy-roof.glb`} position={canopyPos} fixed />
        <Prop id="pump" src={`${VAULT}/city/gas-pump-twin.glb`} position={pumpPos} fixed />
        <Actor ref={actorRef} position={[startPos[0] - 3, startPos[1] + ACTOR_GROUND_CLEARANCE, startPos[2]]} />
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
      <Radar spec={radarSpec} />
    </>
  );
}

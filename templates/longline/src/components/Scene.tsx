import { usePhysicsClock } from "@pinkaphant/kolmo/water/react";
import { Physics } from "@react-three/rapier";
import { useMemo } from "react";
import { FIXED_DT, GRAVITY, type SeaStateId } from "../game/constants.js";
import type { Helm } from "../game/input.js";
import { Registry } from "../game/registry.js";
import { createSea } from "../game/sea.js";
import { Simulation } from "../game/simulation.js";
import type { Game } from "../game/store.js";
import { Boat } from "./Boat.js";
import { CameraRig } from "./CameraRig.js";
import { Crates } from "./Crates.js";
import { Longline } from "./Longline.js";
import { Ocean } from "./Ocean.js";
import { Referee } from "./Referee.js";
import { Sky } from "./Sky.js";
import { RoundContext, type Round } from "./round-context.js";

export interface SceneProps {
    sea: SeaStateId;
    /** Counts up with every round; it is the seed of the crates, so a round replays the same way. */
    runId: number;
    game: Game;
    helm: Helm;
}

function RoundScene({ sea: seaId, runId, game, helm }: SceneProps) {
    const clock = usePhysicsClock();
    const round = useMemo<Round>(() => {
        const sea = createSea(seaId);
        return { sea, clock, registry: new Registry(), simulation: new Simulation(game, sea.field, 1000 + runId), game, helm };
    }, [seaId, runId, clock, game, helm]);
    return (
        <RoundContext.Provider value={round}>
            <Sky />
            <Ocean />
            <Boat />
            <Longline />
            <Crates />
            <Referee />
            <CameraRig />
        </RoundContext.Provider>
    );
}

/**
 * One round's world: the sea, the boat, the line, the crates and the rules, in a <Physics> with a fixed step. Mount it
 * with a new `key` for a new round.
 */
export function Scene(props: SceneProps) {
    return (
        <Physics gravity={[0, -GRAVITY, 0]} timeStep={FIXED_DT}>
            <RoundScene {...props} />
        </Physics>
    );
}

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SEA_STATES, SEA_STATE_IDS, type SeaStateId } from "../game/constants.js";
import type { Helm } from "../game/input.js";
import type { Game, Snapshot } from "../game/store.js";
import { isMuted, playEnd, playHaul, setMuted, unlockAudio } from "../sfx.js";
import { Radar } from "./Radar.js";

export function formatClock(seconds: number): string {
    const s = Math.max(0, Math.ceil(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function useSnapshot(game: Game): Snapshot {
    return useSyncExternalStore(game.subscribe, game.getSnapshot);
}

/** Sounds for the round's events: a chime on each haul, a tone when time runs out. */
function useSounds(snap: Snapshot): void {
    const haul = useRef(snap.lastHaul?.id ?? 0);
    const phase = useRef(snap.phase);
    useEffect(() => {
        const id = snap.lastHaul?.id ?? 0;
        if (snap.lastHaul !== null && id !== haul.current) playHaul(snap.lastHaul.combo);
        haul.current = id;
        if (phase.current === "playing" && snap.phase === "over") playEnd();
        phase.current = snap.phase;
    }, [snap]);
}

function TouchControls({ helm }: { helm: Helm }) {
    const axes = useRef({ throttle: 0, steer: 0 });
    const set = (axis: "throttle" | "steer", value: number) => ({
        onPointerDown: (e: React.PointerEvent) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            axes.current[axis] = value;
            helm.setTouch(axes.current.throttle, axes.current.steer);
        },
        onPointerUp: () => {
            axes.current[axis] = 0;
            helm.setTouch(axes.current.throttle, axes.current.steer);
        },
        onPointerCancel: () => {
            axes.current[axis] = 0;
            helm.setTouch(axes.current.throttle, axes.current.steer);
        },
    });
    return (
        <div className="touch">
            <div className="touch-side">
                <button aria-label="Steer to port" {...set("steer", -1)}>
                    ◀
                </button>
                <button aria-label="Steer to starboard" {...set("steer", 1)}>
                    ▶
                </button>
            </div>
            <div className="touch-side">
                <button aria-label="Astern" {...set("throttle", -1)}>
                    ▼
                </button>
                <button aria-label="Ahead" {...set("throttle", 1)}>
                    ▲
                </button>
            </div>
        </div>
    );
}

function SeaPicker({ game, snap }: { game: Game; snap: Snapshot }) {
    return (
        <div className="seas" role="radiogroup" aria-label="Sea state">
            {SEA_STATE_IDS.map((id: SeaStateId) => (
                <button
                    key={id}
                    role="radio"
                    aria-checked={snap.sea === id}
                    className={snap.sea === id ? "sea selected" : "sea"}
                    onClick={() => game.selectSea(id)}
                >
                    <strong>{SEA_STATES[id].label}</strong>
                    <span>Current {SEA_STATES[id].current.toFixed(1)} m/s</span>
                </button>
            ))}
        </div>
    );
}

function Title({ game, snap }: { game: Game; snap: Snapshot }) {
    const start = (): void => {
        unlockAudio();
        game.start(snap.sea);
    };
    useEffect(() => {
        const onKey = (e: KeyboardEvent): void => {
            if (e.code === "Enter" || e.code === "Space") {
                e.preventDefault();
                start();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });
    return (
        <div className="panel title">
            <h1>Longline</h1>
            <p className="tag">Tow the line through the crates before time runs out.</p>
            <SeaPicker game={game} snap={snap} />
            <p className="best">{snap.best > 0 ? `Best at ${SEA_STATES[snap.sea].label.toLowerCase()} sea: ${snap.best}` : "No score at this sea yet"}</p>
            <button className="go" onClick={start}>
                Start
            </button>
            <p className="keys">
                <kbd>W</kbd> <kbd>S</kbd> throttle · <kbd>A</kbd> <kbd>D</kbd> steer · arrow keys work too · <kbd>Enter</kbd> starts
            </p>
            <p className="credit">Floated by the water module of @pinkaphant/kolmo</p>
        </div>
    );
}

function Result({ game, snap }: { game: Game; snap: Snapshot }) {
    const again = (): void => {
        unlockAudio();
        game.start(snap.sea);
    };
    useEffect(() => {
        const onKey = (e: KeyboardEvent): void => {
            if (e.code === "Enter") again();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });
    return (
        <div className="panel result">
            <h2>Time's up</h2>
            <div className="big">{snap.score}</div>
            {snap.newBest ? <p className="newbest">New best!</p> : <p className="best">Best: {snap.best}</p>}
            <p className="stats">
                {snap.hauled} hauled · {snap.lost} lost to the current
            </p>
            <div className="row">
                <button className="go" onClick={again}>
                    Sail again
                </button>
                <button onClick={() => game.toMenu()}>Change sea</button>
            </div>
        </div>
    );
}

/** The heads-up display: score, clock, combo, radar and, on the title and result screens, the panels. */
export function Hud({ game, helm }: { game: Game; helm: Helm }) {
    const snap = useSnapshot(game);
    useSounds(snap);
    const [muted, setMutedState] = useState(isMuted());
    const [coarse] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches === true);
    const playing = snap.phase === "playing";
    return (
        <div className="hud">
            {playing ? (
                <>
                    <div className="top">
                        <div className="score">
                            <span className="label">Score</span>
                            <span className="value">{snap.score}</span>
                            {snap.combo > 1 ? <span className="combo">×{snap.combo}</span> : null}
                        </div>
                        <div className={snap.secondsLeft <= 10 ? "clock low" : "clock"}>{formatClock(snap.secondsLeft)}</div>
                        <div className="tally">
                            <span>{snap.hauled} hauled</span>
                            <span>{snap.lost} lost</span>
                        </div>
                    </div>
                    {snap.lastHaul !== null ? (
                        <div className="toast" key={snap.lastHaul.id}>
                            +{snap.lastHaul.points}
                            {snap.lastHaul.combo > 1 ? ` ×${snap.lastHaul.combo}` : ""}
                        </div>
                    ) : null}
                    {coarse ? <TouchControls helm={helm} /> : null}
                </>
            ) : null}
            <Radar />
            <button
                className="mute"
                aria-label={muted ? "Unmute" : "Mute"}
                onClick={() => {
                    setMuted(!muted);
                    setMutedState(!muted);
                }}
            >
                {muted ? "🔇" : "🔊"}
            </button>
            {snap.phase === "menu" ? <Title game={game} snap={snap} /> : null}
            {snap.phase === "over" ? <Result game={game} snap={snap} /> : null}
        </div>
    );
}

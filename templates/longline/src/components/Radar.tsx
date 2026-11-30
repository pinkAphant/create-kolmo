import { useEffect, useRef } from "react";
import { ARENA, CRATE } from "../game/constants.js";
import { radar } from "../game/radar.js";

const SIZE = 156;
const RANGE = ARENA.radius + 12;

/**
 * A heading-up radar of the arena: the boat in the middle pointing up, the crates around it, the edge as a ring. It
 * reads `radar`, which the referee writes every physics step, in its own animation frame loop, so it costs React nothing.
 */
export function Radar() {
    const canvas = useRef<HTMLCanvasElement>(null);
    const warning = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = canvas.current;
        const ctx = el?.getContext("2d") ?? null;
        if (el === null || ctx === null) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        el.width = SIZE * dpr;
        el.height = SIZE * dpr;
        ctx.scale(dpr, dpr);
        const half = SIZE / 2;
        const scale = (half - 4) / RANGE;
        let frame = 0;
        let outside = false;

        const draw = (): void => {
            frame = requestAnimationFrame(draw);
            ctx.clearRect(0, 0, SIZE, SIZE);
            ctx.save();
            ctx.beginPath();
            ctx.arc(half, half, half - 1, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(6, 36, 56, 0.62)";
            ctx.fill();
            ctx.clip();
            if (radar.ready) {
                const sin = Math.sin(radar.heading);
                const cos = Math.cos(radar.heading);
                // world offset -> screen: right is (cos, sin), forward is (sin, -cos), forward is up
                const toScreen = (dx: number, dz: number): [number, number] => [half + (dx * cos + dz * sin) * scale, half - (dx * sin - dz * cos) * scale];
                const [ox, oy] = toScreen(-radar.boatX, -radar.boatZ);
                ctx.beginPath();
                ctx.arc(ox, oy, ARENA.radius * scale, 0, Math.PI * 2);
                ctx.strokeStyle = "rgba(255, 210, 61, 0.75)";
                ctx.lineWidth = 1.5;
                ctx.stroke();
                ctx.fillStyle = "#ff3d6e";
                for (let i = 0; i < CRATE.count; i++) {
                    const [cx, cy] = toScreen(radar.crates[i * 2]! - radar.boatX, radar.crates[i * 2 + 1]! - radar.boatZ);
                    ctx.fillRect(cx - 2.5, cy - 2.5, 5, 5);
                }
                const isOut = Math.hypot(radar.boatX, radar.boatZ) > ARENA.radius;
                if (isOut !== outside) {
                    outside = isOut;
                    if (warning.current !== null) warning.current.style.opacity = isOut ? "1" : "0";
                }
            }
            ctx.restore();
            // the boat: a small arrow pointing up
            ctx.beginPath();
            ctx.moveTo(half, half - 6);
            ctx.lineTo(half + 4.5, half + 5);
            ctx.lineTo(half, half + 2.5);
            ctx.lineTo(half - 4.5, half + 5);
            ctx.closePath();
            ctx.fillStyle = "#ffffff";
            ctx.fill();
            ctx.beginPath();
            ctx.arc(half, half, half - 1, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
            ctx.lineWidth = 1.5;
            ctx.stroke();
        };
        frame = requestAnimationFrame(draw);
        return () => cancelAnimationFrame(frame);
    }, []);

    return (
        <>
            <div className="warning" ref={warning} aria-live="polite">
                Out of bounds: turn back
            </div>
            <canvas className="radar" ref={canvas} style={{ width: SIZE, height: SIZE }} aria-label="Radar of the crates around the boat" />
        </>
    );
}

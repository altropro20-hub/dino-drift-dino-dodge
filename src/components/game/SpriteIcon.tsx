import { useEffect, useRef } from "react";

import type { ChaserId, VehicleId } from "@/game/config";
import { drawChaserIcon, drawVehicleIcon } from "@/game/sprites";

type Props =
  | { vehicle: VehicleId; chaser?: never; size: number; className?: string; label: string }
  | { chaser: ChaserId; vehicle?: never; size: number; className?: string; label: string };

/** Small canvas picture of a vehicle or chaser, drawn with the same art as the game. */
export function SpriteIcon(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { size } = props;
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(size * dpr);
    c.height = Math.round(size * dpr);
    if (props.vehicle) drawVehicleIcon(ctx, props.vehicle, size, size, dpr);
    else if (props.chaser) drawChaserIcon(ctx, props.chaser, size, size, dpr);
  }, [props.vehicle, props.chaser, size]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={props.label}
      className={props.className}
      style={{ width: size, height: size }}
    />
  );
}

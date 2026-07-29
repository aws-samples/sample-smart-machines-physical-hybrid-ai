import { useState, useEffect, useRef } from "react";
import { Machine, useStore } from "../store";

const TICK_MS = 100;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function interpolateObj(prev: any, next: any, t: number): any {
  if (!prev || !next) return next ?? prev;
  const result: any = {};
  for (const key of Object.keys(next)) {
    const p = prev[key], n = next[key];
    if (typeof n === "number" && typeof p === "number") {
      result[key] = lerp(p, n, t);
    } else if (typeof n === "object" && n !== null && !Array.isArray(n)) {
      result[key] = interpolateObj(p, n, t);
    } else {
      result[key] = n;
    }
  }
  return result;
}

export function useInterpolatedMachines(): Record<string, Machine> {
  const machines = useStore((s) => s.machines);
  const [interpolated, setInterpolated] = useState<Record<string, Machine>>(machines);
  const machinesRef = useRef(machines);
  machinesRef.current = machines;
  const trackingRef = useRef<{ intervals: Record<string, number>; lastReceived: Record<string, number> }>({ intervals: {}, lastReceived: {} });

  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const current = machinesRef.current;
      const result: Record<string, Machine> = {};
      for (const [name, m] of Object.entries(current)) {
        if (!m.previousMetrics || !m.metrics || !m.lastReceivedAt) {
          result[name] = m;
          continue;
        }

        // Track actual interval between data points
        const tracking = trackingRef.current;
        if (tracking.lastReceived[name] && m.lastReceivedAt !== tracking.lastReceived[name]) {
          tracking.intervals[name] = m.lastReceivedAt - tracking.lastReceived[name];
        }
        tracking.lastReceived[name] = m.lastReceivedAt;

        const interval = tracking.intervals[name] || 5000;
        const elapsed = now - m.lastReceivedAt;
        const t = Math.min(1, elapsed / interval);

        let gpsLocation = m.gpsLocation;
        if (m.previousGpsLocation && m.gpsLocation) {
          // Skip interpolation for large jumps (city change)
          const dLat = Math.abs(m.gpsLocation.lat - m.previousGpsLocation.lat);
          const dLng = Math.abs(m.gpsLocation.lng - m.previousGpsLocation.lng);
          if (dLat > 1 || dLng > 1) {
            gpsLocation = m.gpsLocation;
          } else {
            gpsLocation = {
              lat: lerp(m.previousGpsLocation.lat, m.gpsLocation.lat, t),
              lng: lerp(m.previousGpsLocation.lng, m.gpsLocation.lng, t),
            };
          }
        }

        result[name] = {
          ...m,
          gpsLocation,
          metrics: interpolateObj(m.previousMetrics, m.metrics, t),
        };
      }
      setInterpolated(result);
    };

    tick();
    const id = setInterval(tick, TICK_MS);
    return () => clearInterval(id);
  }, []);

  return interpolated;
}

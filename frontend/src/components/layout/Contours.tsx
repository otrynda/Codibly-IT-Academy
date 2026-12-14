import { useEffect, useMemo, useRef } from "react";
import { contours } from "d3-contour";
import type { DayMix } from "../../api";

const GW = 150;
const GH = 60;
const CELL = 10;
const THRESHOLDS = Array.from({ length: 14 }, (_, i) => 0.12 + i * 0.065);

function smooth(v: number): number {
  const x = Math.min(1, Math.max(0, v));
  return x * x * (3 - 2 * x);
}

function chaikin(ring: number[][]): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[i + 1];
    out.push([x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25], [x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75]);
  }
  return out;
}

function height(x: number, y: number, t: number, bias: number[]): number {
  const nx = x / GW;
  const ny = y / GH;
  const waves =
    Math.sin(nx * 7.1 + t * 0.35) * Math.cos(ny * 5.3 - t * 0.25) * 0.35 +
    Math.sin(nx * 13.7 - ny * 6.1 + t * 0.5) * 0.18 +
    Math.cos(nx * 3.3 + ny * 9.7 - t * 0.3) * 0.22 +
    Math.sin((nx + ny) * 21 + t * 0.6) * 0.06;
  const pos = Math.min(bias.length - 1, Math.max(0, nx * bias.length - 0.5));
  const i0 = Math.floor(pos);
  const i1 = Math.min(bias.length - 1, i0 + 1);
  const data = bias[i0] + (bias[i1] - bias[i0]) * smooth(pos - i0);
  const fade = smooth((ny - 0.3) / 0.45);
  const clear = smooth((nx - 0.58) / 0.16);
  return (0.55 + waves + data) * fade * clear;
}

function buildPaths(t: number, bias: number[]): string[] {
  const values = new Array<number>(GW * GH);
  for (let y = 0; y < GH; y++) {
    for (let x = 0; x < GW; x++) values[y * GW + x] = height(x, y, t, bias);
  }
  return contours()
    .size([GW, GH])
    .thresholds(THRESHOLDS)(values)
    .map((c) =>
      c.coordinates
        .flat()
        .map((ring) => chaikin(chaikin(ring)))
        .map((ring) => "M" + ring.map(([x, y]) => `${(x * CELL).toFixed(1)},${(y * CELL).toFixed(1)}`).join("L") + "Z")
        .join(""),
    );
}

export default function Contours({ days }: { days: DayMix[] | null }) {
  const key = days?.map((d) => d.cleanEnergyPercent ?? 50).join(",") ?? "60,70,65";
  const bias = useMemo(() => key.split(",").map((v) => (Number(v) - 60) / 60), [key]);

  const refs = useRef<(SVGPathElement | null)[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const draw = (t: number) => {
      buildPaths(t, bias).forEach((d, i) => refs.current[i]?.setAttribute("d", d));
    };
    draw(0);

    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let timer = 0;
    let visible = true;
    const t0 = performance.now();
    const start = () => {
      if (!timer) timer = window.setInterval(() => draw((performance.now() - t0) / 1000), 66);
    };
    const stop = () => {
      window.clearInterval(timer);
      timer = 0;
    };
    const observer = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !document.hidden) start();
      else stop();
    });
    if (svgRef.current) observer.observe(svgRef.current);
    const onVisibility = () => (document.hidden || !visible ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    start();
    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [bias]);

  return (
    <svg
      ref={svgRef}
      className="contours"
      viewBox={`0 0 ${(GW - 1) * CELL} ${(GH - 1) * CELL}`}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      {THRESHOLDS.map((_, i) => (
        <path
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
        />
      ))}
    </svg>
  );
}

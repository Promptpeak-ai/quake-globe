"use client";

import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";

const Globe = dynamic(() => import("react-globe.gl"), { ssr: false });

interface Earthquake {
  id: string;
  lat: number;
  lng: number;
  mag: number;
  place: string;
  time: number;
  depth: number;
}

function getColor(time: number): string {
  const now = Date.now();
  const hoursAgo = (now - time) / (1000 * 60 * 60);
  if (hoursAgo < 24) return "#ef4444"; // red — last 24h
  if (hoursAgo < 72) return "#f97316"; // orange — 1-3 days
  return "#eab308"; // yellow — older
}

function getSize(mag: number): number {
  if (mag < 0) return 0.1;
  return Math.max(0.15, Math.min(mag / 4, 2.5));
}

function getLabel(q: Earthquake): string {
  const date = new Date(q.time).toLocaleString();
  return `
    <div style="background:#1f2937;color:#f9fafb;padding:8px 12px;border-radius:8px;font-size:13px;max-width:260px;line-height:1.4;">
      <div style="font-weight:700;font-size:14px;">M${q.mag.toFixed(1)}</div>
      <div>${q.place}</div>
      <div style="color:#9ca3af;margin-top:4px;">Depth: ${q.depth.toFixed(1)} km</div>
      <div style="color:#9ca3af;">${date}</div>
    </div>
  `;
}

export default function QuakeGlobe() {
  const [quakes, setQuakes] = useState<Earthquake[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState("week");
  const [minMag, setMinMag] = useState("all");
  const globeRef = useRef<any>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/earthquakes?period=${period}&minMag=${minMag}`);
      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      const features = data.features || [];
      const parsed: Earthquake[] = features.map((f: any) => ({
        id: f.id,
        lat: f.geometry.coordinates[1],
        lng: f.geometry.coordinates[0],
        mag: f.properties.mag || 0,
        place: f.properties.place || "Unknown",
        time: f.properties.time,
        depth: f.geometry.coordinates[2] || 0,
      }));
      setQuakes(parsed);
    } catch {
      setError("Failed to load earthquake data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [period, minMag]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (globeRef.current) {
      const controls = globeRef.current.controls();
      if (controls) {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.5;
      }
    }
  }, [quakes]);

  const pointsData = useMemo(() => quakes, [quakes]);

  return (
    <div className="relative w-full h-screen bg-gray-950">
      {/* Controls */}
      <div className="absolute top-4 left-4 z-10 flex gap-2 flex-wrap">
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="bg-gray-800 text-gray-200 border border-gray-700 rounded-lg px-3 py-1.5 text-sm"
        >
          <option value="hour">Last Hour</option>
          <option value="day">Last 24h</option>
          <option value="week">Last 7 Days</option>
          <option value="month">Last 30 Days</option>
        </select>
        <select
          value={minMag}
          onChange={(e) => setMinMag(e.target.value)}
          className="bg-gray-800 text-gray-200 border border-gray-700 rounded-lg px-3 py-1.5 text-sm"
        >
          <option value="all">All Magnitudes</option>
          <option value="1.0">M 1.0+</option>
          <option value="2.5">M 2.5+</option>
          <option value="4.5">M 4.5+</option>
          <option value="significant">Significant</option>
        </select>
      </div>

      {/* Stats */}
      <div className="absolute top-4 right-4 z-10 bg-gray-800/80 backdrop-blur rounded-lg px-4 py-2 text-sm text-gray-300">
        <span className="font-bold text-white">{quakes.length.toLocaleString()}</span> earthquakes
      </div>

      {/* Legend */}
      <div className="absolute bottom-20 left-4 z-10 bg-gray-800/80 backdrop-blur rounded-lg px-4 py-3 text-xs text-gray-400">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-3 h-3 rounded-full bg-red-500 inline-block" /> Last 24h
        </div>
        <div className="flex items-center gap-2 mb-1">
          <span className="w-3 h-3 rounded-full bg-orange-500 inline-block" /> 1–3 days
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-yellow-500 inline-block" /> Older
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-gray-950/80">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-gray-400 text-sm">Loading earthquake data…</span>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-gray-950/80">
          <div className="bg-red-900/50 border border-red-700 rounded-lg px-6 py-4 text-red-300 text-center max-w-md">
            <p>{error}</p>
            <button onClick={fetchData} className="mt-3 px-4 py-1.5 bg-red-700 rounded-lg text-sm hover:bg-red-600">
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Globe */}
      {!loading && !error && (
        <Globe
          ref={globeRef}
          globeImageUrl="//unpkg.com/three-globe/example/img/earth-night.jpg"
          backgroundImageUrl="//unpkg.com/three-globe/example/img/night-sky.png"
          pointsData={pointsData}
          pointLat="lat"
          pointLng="lng"
          pointAltitude={() => 0.01}
          pointRadius={(d: any) => getSize(d.mag)}
          pointColor={(d: any) => getColor(d.time)}
          pointLabel={(d: any) => getLabel(d as Earthquake)}
          pointsMerge={false}
          animateIn={true}
          width={typeof window !== "undefined" ? window.innerWidth : 1200}
          height={typeof window !== "undefined" ? window.innerHeight : 800}
        />
      )}

      {/* Footer */}
      <div className="absolute bottom-0 left-0 right-0 z-10 text-center py-3 text-xs text-gray-500 bg-gradient-to-t from-gray-950 to-transparent">
        Data:{" "}
        <a href="https://earthquake.usgs.gov" target="_blank" rel="noopener" className="text-blue-400 hover:underline">
          U.S. Geological Survey (USGS)
        </a>{" "}
        · Built by{" "}
        <a href="https://promptpeak.ai" target="_blank" rel="noopener" className="text-blue-400 hover:underline">
          PromptPeak
        </a>
      </div>
    </div>
  );
}

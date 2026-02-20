import QuakeGlobe from "./components/QuakeGlobe";

export const metadata = {
  title: "Quake Globe — Real-Time Global Earthquakes",
  description:
    "Interactive 3D visualization of earthquakes worldwide using real-time USGS data. Open Data Project of the Week by PromptPeak.",
};

export default function Home() {
  return (
    <main>
      <QuakeGlobe />
    </main>
  );
}

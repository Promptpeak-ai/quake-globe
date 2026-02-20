import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const period = searchParams.get("period") || "week";
  const minMag = searchParams.get("minMag") || "all";

  const feedMap: Record<string, string> = {
    hour: `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/${minMag}_hour.geojson`,
    day: `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/${minMag}_day.geojson`,
    week: `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/${minMag}_week.geojson`,
    month: `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/${minMag}_month.geojson`,
  };

  const url = feedMap[period] || feedMap.week;

  try {
    const res = await fetch(url, { next: { revalidate: 300 } });
    if (!res.ok) throw new Error(`USGS API error: ${res.status}`);
    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch earthquake data" },
      { status: 500 }
    );
  }
}

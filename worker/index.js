/**
 * Cloudflare Worker: WAQI live AQI proxy.
 * Secret required: WAQI_TOKEN
 * GET /api/air?area=Penang
 *
 * Uses geo-feed queries centred on representative locations. WAQI returns
 * the nearest station available to those coordinates. This is not guaranteed
 * to be inside the selected state's boundary.
 */
const AREAS = {
  "Penang": [5.4141, 100.3288],
  "Kuala Lumpur": [3.1390, 101.6869],
  "Selangor": [3.0738, 101.5183],
  "Perak": [4.5975, 101.0901],
  "Kedah": [6.1184, 100.3685],
  "Johor": [1.4927, 103.7414],
  "Melaka": [2.1896, 102.2501],
  "Negeri Sembilan": [2.7258, 101.9424],
  "Pahang": [3.8077, 103.3260],
  "Terengganu": [5.3302, 103.1408],
  "Kelantan": [6.1254, 102.2381],
  "Perlis": [6.4449, 100.2048],
  "Sabah": [5.9804, 116.0735],
  "Sarawak": [1.5533, 110.3592],
  "Putrajaya": [2.9264, 101.6964],
  "Labuan": [5.2831, 115.2308]
};

function json(data, status=200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, max-age=0",
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "Content-Type"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return json({ok:true});
    // Proxy WAQI map tiles so the API token is not exposed in browser code.
    const tileMatch = url.pathname.match(/^\\/api\\/map-tiles\\/(\\d+)\\/(\\d+)\\/(\\d+)\\.png$/);
    if (tileMatch && request.method === "GET") {
      if (!env.WAQI_TOKEN) return new Response("WAQI_TOKEN is not configured", {status: 503});
      const [, z, x, y] = tileMatch;
      const tileUrl = `https://tiles.aqicn.org/tiles/usepa-aqi/${z}/${x}/${y}.png?token=${encodeURIComponent(env.WAQI_TOKEN || "")}`;
      try {
        const upstreamTile = await fetch(tileUrl, {headers: {"accept": "image/png"}});
        if (!upstreamTile.ok) return new Response("Map tile unavailable", {status: upstreamTile.status});
        return new Response(upstreamTile.body, {
          status: 200,
          headers: {
            "content-type": "image/png",
            "cache-control": "public, max-age=900",
            "access-control-allow-origin": "*"
          }
        });
      } catch (error) {
        return new Response("Map tile request failed", {status: 502});
      }
    }

    if (url.pathname !== "/api/air") return json({error:"Not found"},404);
    if (request.method !== "GET") return json({error:"Method not allowed"},405);
    if (!env.WAQI_TOKEN) return json({error:"Server setup incomplete: WAQI_TOKEN is not configured."},503);

    const area = url.searchParams.get("area") || "Penang";
    const coords = AREAS[area];
    if (!coords) return json({error:"Unsupported Malaysian state / area."},400);

    try {
      const [lat, lon] = coords;
      const feedUrl = `https://api.waqi.info/feed/geo:${lat};${lon}/?token=${encodeURIComponent(env.WAQI_TOKEN)}`;
      const upstream = await fetch(feedUrl, {headers:{"accept":"application/json"}});
      if (!upstream.ok) throw new Error(`WAQI returned HTTP ${upstream.status}.`);
      const body = await upstream.json();
      if (body.status !== "ok" || !body.data) {
        return json({error:typeof body.data === "string" ? body.data : "No current station reading was returned."},404);
      }
      const aqi = Number(body.data.aqi);
      if (!Number.isFinite(aqi) || aqi < 0) return json({error:"No valid AQI value is available for the nearest station."},404);

      const city = body.data.city || {};
      const attribution = Array.isArray(body.data.attributions) ? body.data.attributions : [];
      const provider = attribution.map(x => x.name).filter(Boolean).join(", ") || "Originating provider as credited by WAQI";
      return json({
        area,
        aqi,
        station: city.name || `Nearest station to ${area}`,
        updated: body.data.time?.s || body.data.time?.iso || null,
        provider,
        source: "World Air Quality Index (WAQI)",
        indexScale: "WAQI / US AQI"
      });
    } catch (error) {
      return json({error:error.message || "Air quality lookup failed."},502);
    }
  }
};

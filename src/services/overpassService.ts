
import type {
  OverpassResponse,
  DestinationPointOfInterest
} from "../types/api";

//@ts-ignore Property 'env' does not exist on type 'ImportMeta'. (it does)
const SERVER_URL = import.meta.env.VITE_OVERPASS_SERVER_URL || "http://localhost:3000/api/overpass";

export async function fetchPointsOfInterest(
  lat: number,
  lon: number,
  radiusMeters: number = 10000,
  signal?: AbortSignal,
  bypassCache: boolean = false
): Promise<DestinationPointOfInterest[]> {
  const overpassQL =
    `[out:json][timeout:10];` +
    `(node["tourism"="attraction"](around:${radiusMeters},${lat},${lon});` +
    `node["amenity"="restaurant"](around:${radiusMeters},${lat},${lon}););` +
    `out body 20;`;

    signal?.throwIfAborted();

    const controller = new AbortController();

    const cancelRequest = () => controller.abort();

    signal?.addEventListener("abort", cancelRequest, {
      once: true
    });

    const timeout = setTimeout(() => {
      controller.abort();
    }, 6500);

  try {
      let headers: { [key: string]: string } = {
        "Content-Type": "application/json",
      };
      if (bypassCache) {
        headers["Bypass-Cache"] = "true";
      }
      const response = await fetch(SERVER_URL, {
        method: "POST",
        headers: headers,
        body: JSON.stringify({ query: overpassQL }),
        signal: controller.signal,
      });


      const data: OverpassResponse = await response.json();
      signal?.throwIfAborted();

      return data.elements
        .filter(
          (place) =>
            place.tags?.name || place.tags?.["name:en"]
        )
        .map((place) => ({
          id: place.id,
          name:
            place.tags?.["name:en"] ||
            place.tags?.name ||
            "Unnamed Place",
          category:
            place.tags?.tourism === "attraction"
              ? "attraction"
              : "restaurant",
          lat: place.lat,
          lon: place.lon
        }));
    } catch (error) {
      if (signal?.aborted) {
        throw error;
      }

      console.warn(
        `Overpass endpoint failed (${SERVER_URL}):`,
        error
      );
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener(
        "abort",
        cancelRequest
      );
    }


  signal?.throwIfAborted();

  console.error("All Overpass endpoints failed.");
  return [];
}

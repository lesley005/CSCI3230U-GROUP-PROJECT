// AI-assisted - see AI-USAGE.md #8
import { destinations } from "../data/destinations.js";
import { getCityDetails } from "../services/destinationService.ts";
import {
  getGeoNamesDestination,
  getGeoNamesPlaces
} from "../services/geoNamesDetailService.js";
import { addCityArticles } from "../services/cityArticleService.js";

// cached details stay "fresh" for 5 minutes, so revisiting a city reuses them
const FIVE_MINUTES = 5 * 60 * 1000;

export function isGeoNamesId(id) {
  return /^geonames-\d+$/.test(id || "");
}

export function findFeatured(id) {
  return destinations.find((place) => place.id === id);
}

// turn Overpass points into the shape DestinationDetails expects
function toPlaces(points = []) {
  return {
    activities: points
      .filter((place) => place.category === "attraction")
      .map((place) => ({ id: place.id, name: place.name })),
    restaurants: points
      .filter((place) => place.category === "restaurant")
      .map((place) => ({
        id: place.id,
        name: place.name,
        cuisine: null,
        rating: null
      }))
  };
}

// basic city info (name, country, coordinates)
export function cityQuery(id) {
  return {
    queryKey: ["destination", id, "city"],
    queryFn: async ({ signal }) => {
      if (isGeoNamesId(id)) {
        return (await getGeoNamesDestination(id, signal)) ?? null;
      }
      return findFeatured(id) ?? null;
    },
    staleTime: FIVE_MINUTES
  };
}

// nearby attractions and restaurants - the slow Overpass request we most want cached
export function placesQuery(id, city) {
  return {
    queryKey: ["destination", id, "places"],
    queryFn: async ({ signal }) => {
      if (isGeoNamesId(id)) {
        return getGeoNamesPlaces(city, signal);
      }
      const details = await getCityDetails(city.name, signal);
      if (!details) throw new Error("Destination not found");
      return toPlaces(details.pointsOfInterest);
    },
    enabled: Boolean(city),
    staleTime: FIVE_MINUTES
  };
}

// photo + credit for direct links to GeoNames cities
export function photoQuery(id, city) {
  return {
    queryKey: ["destination", id, "photo"],
    queryFn: async ({ signal }) => {
      const [withPhoto] = await addCityArticles([city], signal);
      return withPhoto?.image && withPhoto.imageCredit
        ? { image: withPhoto.image, imageCredit: withPhoto.imageCredit }
        : null;
    },
    enabled: Boolean(city) && isGeoNamesId(id),
    staleTime: FIVE_MINUTES
  };
}

// load a city's details into the cache before the user opens it
export async function prefetchDestination(queryClient, id) {
  try {
    const city = await queryClient.fetchQuery(cityQuery(id));
    if (!city) return;
    await queryClient.prefetchQuery(placesQuery(id, city));
  } catch {
    // prefetching is only a speed-up; the details page loads normally if this fails
  }
}

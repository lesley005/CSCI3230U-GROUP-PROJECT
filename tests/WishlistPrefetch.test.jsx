// AI-assisted - see AI-USAGE.md #8
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Wishlist from "../src/components/Wishlist.jsx";
import DestinationDetailsRoute from "../src/components/DestinationDetailsRoute.jsx";
import {
  getGeoNamesDestination,
  getGeoNamesPlaces
} from "../src/services/geoNamesDetailService.js";
import { STORAGE_KEY } from "../src/utils/savedStorage.js";

vi.mock("../src/services/geoNamesDetailService.js", () => ({
  getGeoNamesDestination: vi.fn(),
  getGeoNamesPlaces: vi.fn()
}));

const paris = {
  id: "geonames-2988507",
  name: "Paris",
  country: "France",
  image: "paris.jpg",
  imageCredit: { author: "A", authorUrl: "https://a", license: "CC", licenseUrl: "https://c" }
};

// render the wishlist and details page with ONE shared cache, like the real app
function renderApp() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/saved"]}>
        <Routes>
          <Route path="/saved" element={<Wishlist />} />
          <Route path="/destinations/:id" element={<DestinationDetailsRoute />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
  return queryClient;
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY, JSON.stringify([paris]));
  getGeoNamesDestination.mockResolvedValue({
    id: paris.id,
    name: "Paris",
    country: "France",
    coordinates: { lat: 48.85, lon: 2.35 }
  });
  getGeoNamesPlaces.mockResolvedValue({
    activities: [{ id: 1, name: "Eiffel Tower" }],
    restaurants: []
  });
});

afterEach(() => {
  cleanup();
});

describe("Wishlist prefetching", () => {
  it("starts loading a city's details when View Details is hovered", async () => {
    const queryClient = renderApp();

    fireEvent.mouseEnter(screen.getByRole("link", { name: "View Details" }));

    await vi.waitFor(() => expect(getGeoNamesPlaces).toHaveBeenCalledTimes(1));
    expect(getGeoNamesDestination).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryData(["destination", paris.id, "places"])).toEqual({
      activities: [{ id: 1, name: "Eiffel Tower" }],
      restaurants: []
    });
  });

  it("also prefetches when the link gets keyboard focus", async () => {
    renderApp();
    fireEvent.focus(screen.getByRole("link", { name: "View Details" }));
    await vi.waitFor(() => expect(getGeoNamesPlaces).toHaveBeenCalledTimes(1));
  });

  it("opens the details page from the cache without fetching again", async () => {
    renderApp();
    const link = screen.getByRole("link", { name: "View Details" });

    fireEvent.mouseEnter(link);
    await vi.waitFor(() => expect(getGeoNamesPlaces).toHaveBeenCalledTimes(1));

    fireEvent.click(link);

    // shows straight away - no "Loading nearby attractions" step
    expect(await screen.findByText("About Paris")).toBeTruthy();
    expect(screen.getByText("Eiffel Tower")).toBeTruthy();
    expect(screen.queryByText("Loading nearby attractions and restaurants...")).toBeNull();

    // still only one request each - the page reused the prefetched data
    expect(getGeoNamesDestination).toHaveBeenCalledTimes(1);
    expect(getGeoNamesPlaces).toHaveBeenCalledTimes(1);
  });

  it("still loads normally when the city was never prefetched", async () => {
    renderApp();
    fireEvent.click(screen.getByRole("link", { name: "View Details" }));
    expect(await screen.findByText("About Paris")).toBeTruthy();
    expect(await screen.findByText("Eiffel Tower")).toBeTruthy();
  });
});
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import DestinationDetailsRoute from "../src/components/DestinationDetailsRoute.jsx";
import { getCityDetails } from "../src/services/destinationService.ts";

vi.mock("../src/services/destinationService.ts", () => ({
  getCityDetails: vi.fn()
}));

// the details page now uses TanStack Query, so each test needs a fresh query client
function renderDestination(id) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/destinations/${id}`]}>
        <Routes>
          <Route path="/destinations/:id" element={<DestinationDetailsRoute />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("DestinationDetailsRoute", () => {
  it("shows a loading message while fetching data", async () => {
    getCityDetails.mockImplementation(() => new Promise(() => {}));
    renderDestination("banff");
    expect(await screen.findByText("Loading places in Banff...")).toBeTruthy();
  });

  it("displays activities and restaurants from the API", async () => {
    getCityDetails.mockResolvedValue({
      pointsOfInterest: [
        { id: 1, name: "Banff Gondola", category: "attraction" },
        { id: 2, name: "Banff Restaurant", category: "restaurant" }
      ]
    });
    renderDestination("banff");
    expect(await screen.findByText("Banff Gondola")).toBeTruthy();
    expect(screen.getByText("Banff Restaurant")).toBeTruthy();
    expect(getCityDetails).toHaveBeenCalledWith("Banff", expect.any(AbortSignal));
  });

  it("shows an error when the API request fails", async () => {
    getCityDetails.mockRejectedValue(new Error("Network error"));
    renderDestination("banff");
    expect(
      await screen.findByText("Could not load live destination information.")
    ).toBeTruthy();
    expect(screen.getByText("Showing saved information instead.")).toBeTruthy();
    expect(screen.getByText("About Banff")).toBeTruthy();
  });

  it("shows a 404 page for an unknown destination", () => {
    renderDestination("unknown");
    expect(screen.getByText("Error 404")).toBeTruthy();
    expect(getCityDetails).not.toHaveBeenCalled();
  });

  it("cancels the request when leaving the page", async () => {
    getCityDetails.mockImplementation(() => new Promise(() => {}));
    const { unmount } = renderDestination("edmonton");
    await screen.findByText("Loading places in Edmonton...");
    await vi.waitFor(() => expect(getCityDetails).toHaveBeenCalled());
    const signal = getCityDetails.mock.calls[0][1];
    expect(signal.aborted).toBe(false);
    unmount();
    await vi.waitFor(() => expect(signal.aborted).toBe(true));
  });
});
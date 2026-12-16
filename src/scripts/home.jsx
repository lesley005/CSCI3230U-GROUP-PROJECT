import Wishlist from "../components/Wishlist.jsx";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import HomePage from "../components/HomePage.jsx";
import DestinationDetailsRoute from "../components/DestinationDetailsRoute.jsx";
import { ItineraryPage } from "./itinerary.js";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createDestinationCache } from "../queries/cachePersistence.js";
import CacheTestPage from "./cache_test.js";
// AI-assisted - see AI-USAGE.md #7
// create one query client so the app can reuse cached results across renders
const { queryClient, persistOptions } = createDestinationCache();

createRoot(document.getElementById("home-root")).render(
  <PersistQueryClientProvider
    client={queryClient}
    persistOptions={persistOptions}
  >
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/index.html" element={<HomePage />} />
        <Route
          path="/destinations/:id"
          element={<DestinationDetailsRoute />}
        />
        <Route path="/saved" element={<Wishlist />} />
        <Route path="/itinerary" element={<ItineraryPage />} />
        <Route path="/cache" element={<CacheTestPage/>} />
      </Routes>
    </BrowserRouter>
  </PersistQueryClientProvider>
);
import Wishlist from "../components/Wishlist.jsx";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import HomePage from "../components/HomePage.jsx";
import DestinationDetailsRoute from "../components/DestinationDetailsRoute.jsx";
import { ItineraryPage } from "./itinerary.js";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// AI-assisted - see AI-USAGE.md #7
// create one query client so the app can reuse cached results across renders
const queryClient = new QueryClient();
createRoot(document.getElementById("home-root")).render(
  <QueryClientProvider client={queryClient}>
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
      </Routes>
    </BrowserRouter>
  </QueryClientProvider>
);

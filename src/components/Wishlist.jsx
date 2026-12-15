// AI-assisted - see AI-USAGE.md #1 and #8
import { useQueryClient } from "@tanstack/react-query";
import DestinationCard from "./DestinationCard";
import { useSavedDestinations } from "../hooks/useSavedDestinations.js";
import { prefetchDestination } from "../queries/destinationQueries.js";
import "./Wishlist.css";

function Wishlist() {
  // Saved destinations come from localStorage, so they survive refreshes
  const { saved, removeSaved } = useSavedDestinations();
  const queryClient = useQueryClient();

  // load a saved city's details in the background so View Details opens instantly
  function handlePrefetch(destination) {
    prefetchDestination(queryClient, destination.id);
  }

  return (
    <main id="wishlist_body">
      <h1>My Wishlist</h1>

      {saved.length > 0 ? (
        <div className="wishlist">
          {saved.map((d) => (
            <DestinationCard
              key={d.id}
              destination={d}
              onRemove={removeSaved}
              onPrefetch={handlePrefetch}
            />
          ))}
        </div>
      ) : (
        <p className="wishlist-empty">
          No saved destinations yet.{" "}
          <a href="/index.html#home-destinations">Browse destinations</a>
        </p>
      )}
    </main>
  );
}

export default Wishlist;
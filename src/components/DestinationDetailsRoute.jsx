import { useLocation, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import DestinationDetails from "./DestinationDetails.jsx";
// AI-assisted - see AI-USAGE.md #8
import {
  cityQuery,
  placesQuery,
  photoQuery,
  findFeatured,
  isGeoNamesId
} from "../queries/destinationQueries.js";

function DestinationDetailsRoute() {
  const { id } = useParams();
  const location = useLocation();

  const featured = findFeatured(id);
  const isGeoNames = isGeoNamesId(id);
  const isKnownId = Boolean(featured) || isGeoNames;

  // each piece is cached separately, so a revisit (or a prefetch) skips the network
  const cityResult = useQuery({ ...cityQuery(id), enabled: isKnownId });
  const city = cityResult.data;

  const placesResult = useQuery(placesQuery(id, city));

  // cards from Home/Wishlist pass their photo, so we only fetch one for direct links
  const fromCard = location.state?.destination;
  const cardPhoto =
    fromCard?.id === id && fromCard.image && fromCard.imageCredit
      ? { image: fromCard.image, imageCredit: fromCard.imageCredit }
      : null;

  const photoResult = useQuery({
    ...photoQuery(id, city),
    enabled: isGeoNames && Boolean(city) && !cardPhoto
  });

  if (!isKnownId) {
    return <DestinationDetails destination={undefined} />;
  }

  if (cityResult.isPending) {
    return (
      <main className="destination-details">
        <section role="status">
          <p>Loading places in {featured?.name || "your destination"}...</p>
        </section>
      </main>
    );
  }

  if (cityResult.isError) {
    return (
      <main className="destination-details">
        <section role="alert">
          <h1>Could not load destination</h1>
          <p>Could not load live destination information.</p>
        </section>
      </main>
    );
  }

  if (!city) {
    return <DestinationDetails destination={undefined} />;
  }

  // featured cities wait for their places, then fall back to saved info on error
  if (!isGeoNames) {
    if (placesResult.isPending) {
      return (
        <main className="destination-details">
          <section role="status">
            <p>Loading places in {city.name}...</p>
          </section>
        </main>
      );
    }

    return (
      <>
        {placesResult.isError && (
          <div className="destination-details">
            <section role="alert">
              <p>Could not load live destination information.</p>
              <p>Showing saved information instead.</p>
            </section>
          </div>
        )}
        <DestinationDetails
          destination={
            placesResult.isSuccess ? { ...city, ...placesResult.data } : city
          }
        />
      </>
    );
  }

  // GeoNames cities show right away and fill in photo + places as they arrive
  const displayCity = {
    ...city,
    ...(photoResult.data || {}),
    ...(cardPhoto || {}),
    ...(placesResult.data || {})
  };

  return (
    <>
      <DestinationDetails destination={displayCity} />

      {placesResult.isPending && (
        <div className="destination-details" role="status">
          <p>Loading nearby attractions and restaurants...</p>
        </div>
      )}

      {placesResult.isError && (
        <div className="destination-details" role="alert">
          <p>Nearby places are unavailable right now.</p>
        </div>
      )}
    </>
  );
}

export default DestinationDetailsRoute;
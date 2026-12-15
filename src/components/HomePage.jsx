import { useSavedDestinations } from "../hooks/useSavedDestinations.js";
import { useEffect, useState } from "react";
import { fetchCities, fetchCountries } from "../services/cityCatalogService.js";
import HomeDestinationCard from "./HomeDestinationCard.jsx";
import "./HomePage.css";
import { useInfiniteQuery } from "@tanstack/react-query";

function HomePage() {
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("all");
  const [sortOrder, setSortOrder] = useState("population");
  // AI-assisted - see AI-USAGE.md #4
  const { saved, isSaved, toggleSaved } = useSavedDestinations();
  const [expandedIds, setExpandedIds] = useState([]);

  const [request, setRequest] = useState({
    search: "",
    country: "all",
    sortOrder: "population",
  });

  // AI-assisted - see AI-USAGE.md #7
  // cache results by submitted search, country, and sort order
  // load more adds another page to the same query
  const {
    data,
    isPending,
    isLoadingError,
    isFetchNextPageError,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ["home-cities", request.search, request.country, request.sortOrder],
    queryFn: ({ pageParam, signal }) =>
      fetchCities({
        search: request.search,
        country: request.country,
        sortOrder: request.sortOrder,
        offset: pageParam,
        signal,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset,
    staleTime: 2 * 60 * 1000,
  });

  const [countries, setCountries] = useState([]);

  // AI-assisted - see AI-USAGE.md #5
  useEffect(() => {
    const controller = new AbortController();

    fetchCountries(controller.signal)
      .then(setCountries)
      .catch((error) => {
        if (!controller.signal.aborted) console.error(error);
      });

    return () => controller.abort();
  }, []);

  // combine the loaded pages and show each city only once
  const cities = data?.pages.flatMap((page) => page.cities) ?? [];
  const visibleDestinations = [
    ...new Map(cities.map((city) => [city.id, city])).values(),
  ];

  function toggleDetails(id) {
    setExpandedIds((current) =>
      current.includes(id)
        ? current.filter((openId) => openId !== id)
        : [...current, id]
    );
  }

  function startCitySearch(query, selectedCountry, direction = sortOrder) {
    setExpandedIds([]);
    setRequest({
      search: query.trim(),
      country: selectedCountry,
      sortOrder: direction,
    });
  }

  function handleSortChange(event) {
    const direction = event.target.value;
    setSortOrder(direction);
    startCitySearch(request.search, country, direction);
  }

  function handleSearch(event) {
    event.preventDefault();
    startCitySearch(search, country);
  }

  // AI-assisted - see AI-USAGE.md #5
  function handleSearchChange(event) {
    const value = event.target.value;
    setSearch(value);

    // clearing a submitted search brings back the list for all countries
    if (!value.trim() && request.search) {
      setCountry("all");
      startCitySearch("", "all");
    }
  }

  function handleCountryChange(event) {
    const selectedCountry = event.target.value;
    setCountry(selectedCountry);
    startCitySearch(request.search, selectedCountry);
  }


  return (
    <main className="home-main">
      <section className="home-intro" aria-labelledby="home-title">
        <h1 id="home-title">Find your next destination!</h1>
        <p>
          Explore new places, discover things to do, and start planning your
          next adventure.
        </p>

        <form className="home-search" onSubmit={handleSearch}>
          <div className="home-field">
            <label htmlFor="searchbar">Search destinations</label>
            <input
              id="searchbar"
              type="search"
              placeholder="Enter a city or country"
              value={search}
              onChange={handleSearchChange}
            />
          </div>
          <button className="home-button" type="submit">
            Search
          </button>
        </form>

        <div className="home-filters">
          <div className="home-field">
            <label htmlFor="home-country">Country</label>
            <select
              id="home-country"
              value={country}
              onChange={handleCountryChange}
            >
              <option value="all">All countries</option>
              {countries.map((countryName) => (
                <option key={countryName} value={countryName}>
                  {countryName}
                </option>
              ))}
            </select>
          </div>

          <div className="home-field">
            <label htmlFor="home-sort">Sort destinations</label>
            <select
              id="home-sort"
              value={sortOrder}
              onChange={handleSortChange}
            >
              <option value="population">Most populated</option>
              <option value="asc">Name: A–Z</option>
              <option value="desc">Name: Z–A</option>
            </select>
          </div>
        </div>
      </section>

      <section
        className="home-explore"
        id="home-destinations"
        aria-labelledby="explore-title"
      >
        <h2 id="explore-title">Explore Destinations</h2>

        <p role="status">
          {isPending && "Loading cities…"}
          {isLoadingError && "Could not load cities."}
          {isFetchingNextPage && "Loading more cities…"}
          {isFetchNextPageError && "Could not load more cities. Click Load more to retry."}
        </p>

        {isLoadingError && (
          <button className="home-button" type="button" onClick={() => refetch()}>
            Retry
          </button>
        )}

        <p className="home-results-status" aria-live="polite">
          Showing {visibleDestinations.length}{" "}
          {visibleDestinations.length === 1 ? "destination" : "destinations"}
          {saved.length > 0 && ` · ${saved.length} saved`}
        </p>

        {visibleDestinations.length > 0 ? (
          <div className="home-grid">
            {visibleDestinations.map((destination) => (
              <HomeDestinationCard
                key={destination.id}
                destination={destination}
                isSaved={isSaved(destination.id)}
                isExpanded={expandedIds.includes(destination.id)}
                onToggleSaved={() => toggleSaved(destination)}
                onToggleDetails={() => toggleDetails(destination.id)}
              />
            ))}
          </div>
        ) : data ? (
          <p className="home-empty-state" role="status">
            No destinations match those filters. Try another search.
          </p>
        ) : null}

        {hasNextPage && (
          <button
            className="home-button home-load-more"
            type="button"
            onClick={() => fetchNextPage()}
            disabled={isFetching}
          >
            {isFetchingNextPage ? "Loading…" : "Load more"}
          </button>
        )}
      </section>
    </main>
  );
}

export default HomePage;
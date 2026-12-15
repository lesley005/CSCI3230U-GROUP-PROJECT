import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  persistQueryClientSave,
  persistQueryClientRestore
} from "@tanstack/react-query-persist-client";

import {
  createDestinationCache,
  CACHE_KEY,
  CACHE_MAX_AGE
} from "../src/queries/cachePersistence.js";

const clients = [];

function createCache() {
  const cache = createDestinationCache(sessionStorage);
  clients.push(cache.queryClient);
  return cache;
}

async function saveCache(cache) {
  await persistQueryClientSave({
    queryClient: cache.queryClient,
    ...cache.persistOptions
  });

  await vi.waitFor(() => {
    expect(sessionStorage.getItem(CACHE_KEY)).not.toBeNull();
  }, { timeout: 3000 });
}

beforeEach(() => sessionStorage.clear());

afterEach(() => {
  clients.forEach((client) => client.clear());
  clients.length = 0;
  sessionStorage.clear();
});

test("restores destination data after a reload", async () => {
  const original = createCache();
  const key = ["destination", "toronto", "places"];
  const places = { activities: ["CN Tower"] };

  original.queryClient.setQueryData(key, places);
  await saveCache(original);

  const restored = createCache();

  await persistQueryClientRestore({
    queryClient: restored.queryClient,
    ...restored.persistOptions
  });

  expect(restored.queryClient.getQueryData(key)).toEqual(places);

  const fetchPlaces = vi.fn();

  await restored.queryClient.fetchQuery({
    queryKey: key,
    queryFn: fetchPlaces,
    staleTime: 5 * 60 * 1000
  });

  expect(fetchPlaces).not.toHaveBeenCalled();
});

test("does not persist unrelated homepage queries", async () => {
  const original = createCache();

  original.queryClient.setQueryData(
    ["home-cities", "Toronto"],
    ["Toronto"]
  );

  await saveCache(original);

  const restored = createCache();

  await persistQueryClientRestore({
    queryClient: restored.queryClient,
    ...restored.persistOptions
  });

  expect(restored.queryClient.getQueryData(
    ["home-cities", "Toronto"]
  )).toBeUndefined();
});

test("discards an expired cache", async () => {
  const original = createCache();
  const key = ["destination", "toronto", "places"];

  original.queryClient.setQueryData(key, ["CN Tower"]);
  await saveCache(original);

  const saved = JSON.parse(sessionStorage.getItem(CACHE_KEY));
  saved.timestamp = Date.now() - CACHE_MAX_AGE - 1000;

  sessionStorage.setItem(CACHE_KEY, JSON.stringify(saved));

  const restored = createCache();

  await persistQueryClientRestore({
    queryClient: restored.queryClient,
    ...restored.persistOptions
  });

  expect(restored.queryClient.getQueryData(key)).toBeUndefined();
});
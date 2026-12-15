import { QueryClient } from "@tanstack/react-query";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";

export const CACHE_MAX_AGE = 15 * 60 * 1000;
export const CACHE_KEY = "journeys-destination-cache";

function getSessionStorage() {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}

export function createDestinationCache(storage = getSessionStorage()) {
  const queryClient = new QueryClient();

  queryClient.setQueryDefaults(["destination"], {
    gcTime: CACHE_MAX_AGE
  });

  const persister = createAsyncStoragePersister({
    storage,
    key: CACHE_KEY
  });

  const persistOptions = {
    persister,
    maxAge: CACHE_MAX_AGE,
    buster: "v1",
    dehydrateOptions: {
      shouldDehydrateQuery: (query) =>
        query.state.status === "success" &&
        query.queryKey[0] === "destination",
      shouldDehydrateMutation: () => false
    }
  };

  return { queryClient, persistOptions };
}
# AI-USAGE.md

Log of AI contributions to submitted code (M3 onward). Format: see `AI-USAGE-template.md`.
Markers in code: `// AI-assisted - see AI-USAGE.md #<n>`.

## Log

### #1 - Saved destinations hook + localStorage
- **Date:** 2026-11-15 · **Member:** Zainab Sohail · **Tool:** Claude (Anthropic)
- **Files:** `src/hooks/useSavedDestinations.js`, `src/utils/savedStorage.js`, `SaveButton.jsx`, `Wishlist.jsx`
- **Prompt:** `okay so what do i do rn for this prt` (follow-up after sharing soome of the M3 requirements and our package.json)
- **Kept/changed:** Kept the generated hook; fixed the file extension, wired SaveButton(built it myself used help but not generated code for button) into DestinationDetails, tested save/refresh/remove in the browser.

### #2 - Tests for saved destinations
- **Date:** 2026-11-22 · **Member:** Zainab Sohail · **Tls testsool:** Claude (Anthropic)
- **Files:** `tests/savedStorage.test.js`, `tests/Wishlist.test.jsx`
- **Prompt:** `Yeah, npm test runs Vitest now, and the config only picks up tests in src/components. You can convert yours after the merge so they all run together` (my teammate's message, pasted in to ask for the test conversion)
- **Kept/changed:** Kept the generated tests; updated vitest.config.js, added the /saved route, confirmed all 22 tests pass.

### #3 - Function to display itinerary event creation on other pages
- **Date:** 2026-11-23 · **Member:** Daniel Allen · **Tool:** Google Hydrogen 4 Thinking (Education Plan)
- **Files:** `src/scripts/itinerary.tsx`
- **Prompt:** `Can you create a function that another page can call that will display an add event form with default values passed to the function?` (followed by the content of `src/scripts/itinerary.tsx`)
- **Kept/changed:** Kept only `show_add_event_form`, removed callback function, replaced `React.FormEvent<HTMLFormElement>` with `React.SubmitEvent<HTMLFormElement>`, added check to prevent duplicate dialogs from appearing

### #4 -  Homepage API integration
- **Date:** 2026-11-24 · **Member:** Rameen Khan · **Tool:** ChatGPT / GPT-5.6 Luna
- **Files:** `src/services/cityCatalogService.js`, `src/services/cityArticleService.js`, `src/components/HomePage.jsx`, `src/components/HomeDestinationCard.jsx`
- **Prompt:** `Help me update the React homepage to load a worldwide list of cities when the search box is empty. Use GeoNames for the city catalog and Wikimedia for photos and Wikipedia summaries so Quick Info shows something about each place beyond its population. Show only cities with photos, keep the source credits, add Load more, and let users search the full catalog before loading more cards. Use the team's `useSavedDestinations` hook so users can save API cities to the Wishlist. I shared my `HomePage.jsx` code, the city-fetching function, and screenshots of the cards with missing photos.`
- **Kept/changed:** Integrated GeoNames for browsing and searching cities and Wikimedia for photos and Quick Info. Added source credits and connected the Home Save buttons to the team's shared Wishlist hook.

### #5 - Homepage bug fixes
- **Date:** 2026-11-24 · **Member:** Rameen Khan · **Tool:** ChatGPT / GPT-5.6 Luna
- **Files:** `src/components/HomePage.jsx`, `src/services/cityCatalogService.js`
- **Prompt:** `Help me debug why clicking Load more leaves the homepage blank or adds no cards. Keep the existing cards visible, append new results below them in the selected sort order, and automatically skip batches that have no usable city photos. Also fix the country dropdown so it lists countries from the catalog, and make clearing the search restore the default city list. I pasted my current `HomePage.jsx` and `cityCatalogService.js` and shared screenshots of the blank page and the country dropdown.`
- **Kept/changed:** Fixed the blank page, kept existing cards visible while loading more, and skipped API batches without usable photos. Also fixed the country dropdown and made clearing the search restore the default city list.

### #6 - Homepage tests
- **Date:** 2026-11-24 · **Member:** Rameen Khan · **Tool:** ChatGPT / GPT-5.6 Luna
- **Files:** `tests/HomePage.test.jsx`
- **Prompt:** `Help me write Vitest tests for my homepage and check whether the initial two tests cover the M3 requirements. Explain when mocked API responses are appropriate, and add coverage for search, country filtering, sorting, Load more, loading and empty states, error recovery, and cancellation when a new search starts. I shared the homepage code earlier and later verified the tests and production build locally.`
- **Kept/changed:** Used mocked catalog responses to test search, country filtering, sorting, Load more, loading and empty states, error recovery, and request cancellation. All five Home tests passed. The full suite reported 30 passed and one itinerary TODO, and the production build succeeded.

### #7 - M4 homepage search caching
- **Date:** 2026-12-14 · **Member:** Rameen Khan · **Tool:** ChatGPT / GPT-5.6 Luna
- **Files:** `src/scripts/home.jsx`, `src/components/HomePage.jsx`, `tests/HomePage.test.jsx`, `package.json`, `package-lock.json`
- **Prompt:** `help me understand how TanStack Query caches search results and walk me through adding it to our homepage. i want to keep Load more working and understand what I need to change in the homepage tests`
- **Kept/changed:** I used the suggested snippets to add a query provider and cache results from our existing city search while keeping Load more working. I updated the homepage tests to use a fresh query client. I checked that Toronto to London to Toronto reused the Toronto results in DevTools. All five homepage tests and the production build passed.

### #8 - Caching + prefetching for Details and Wishlist
- **Date:** 2026-12-14 · **Member:** Zainab Sohail · **Tool:** Claude (Anthropic)
- **Files:** `src/queries/destinationQueries.js`, `DestinationDetailsRoute.jsx`, `DestinationCard.jsx`, `Wishlist.jsx`, `tests/WishlistPrefetch.test.jsx`, `tests/Wishlist.test.jsx`, `tests/DestinationDetailsRoute.test.jsx`
- **Prompt:** Shared the M4 requirements, Rameen's TanStack Query PR and the current DestinationDetailsRoute.jsx, then asked for help building prefetching from the Wishlist.
- **Kept/changed:** I reviewed the updated tests individually to understand what each one was checking and how it related to the M4 requirements. I checked the expected behaviour for wishlist prefetching, caching, and destination details, then ran the tests to confirm they passed. Most tests were kept as provided, with only minor tweaks needed.

### #9 - Cache Demo Page
- **Date:** 2026-12-14 · **Member:** Daniel Allen · **Tool:** Inkling 2 Mini
- **Files:** `cache_test.tsx`
- **Prompt:** `Add two side-by-side text areas with a label underneath them to show the timing of an API call uncached vs cached, and a button to run the test` (followed by the content of `cache_test.tsx`)
- **Kept/changed:** Kept the general structure of the output and a status field, removed hardcoded values, restructured the layout (it generated everything in a row), made it match the styling of other pages, implemented API logic, added input fields and validation, added class names and ids, added state logic. (Basically the entire thing is different, outside of a status field and the basic structure `<div><textarea/></div>`)
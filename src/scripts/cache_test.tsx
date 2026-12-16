import { createRoot } from "react-dom/client";
import { useState } from "react";
import { fetchPointsOfInterest } from "../services/overpassService";
import "../style.css";
function parseLatLon(value: string) {
  try {
    return parseFloat(value);
  } catch (error) {
    return 0;
  }
}

function updateLatLonFields(value: string) {
  let numeric = value.replace(/[^0-9.-]/g, "");
  numeric = numeric.replace(/-/g, (match, offset) => (offset === 0 ? match : ""));
  let hasDecimal = false;
  numeric = numeric.replace(/\./g, (match, offset) => {
    if (hasDecimal) {
      return "";
    }
    hasDecimal = true;
    return match;
  });
  return numeric;
}
function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (!/^[0-9.\-]$/.test(event.key)) {
    event.preventDefault();
  }
}

export function CacheTestPage(): React.JSX.Element {
  const [latitude, set_latitude] = useState("43.65");
  const [longitude, set_longitude] = useState("-79.38");
  const [timing, set_timing] = useState<[number, number]>([0, 0]);
  const [cached_text, set_cached_text] = useState("");
  const [uncached_text, set_uncached_text] = useState("");
  const [running, set_running] = useState(false);
  const [status, set_status] = useState("Ready.");

  async function run_test(): Promise<void> {
    set_running(true);
    set_cached_text("");
    set_uncached_text("");
    set_timing([0, 0]);
    try {
      set_status("Running cached request...");
      const cached_start = performance.now();
      const cached_results = await fetchPointsOfInterest(
        parseLatLon(latitude),
        parseLatLon(longitude),
        10000,
        undefined,
        false,
      );
      const cached_time = Math.round(performance.now() - cached_start);
      set_timing((timings) => [cached_time, timings[1]]);
      set_cached_text(
        cached_results
          .map((item) => `${item.name} (${item.category})`)
          .join("\n"),
      );

      set_status("Running uncached request...");
      const uncached_start = performance.now();
      const uncached_results = await fetchPointsOfInterest(
        parseLatLon(latitude),
        parseLatLon(longitude),
        10000,
        undefined,
        true,
      );
      const uncached_time = Math.round(performance.now() - uncached_start);
      set_timing((timings) => [timings[0], uncached_time]);
      set_uncached_text(
        uncached_results
          .map((item) => `${item.name} (${item.category})`)
          .join("\n"),
      );

      set_status("Done.");
    } catch (error) {
      console.error("Cache test failed:", error);
      set_status("Test failed.");
    } finally {
      set_running(false);
    }
  }
  /* AI-Assisted: See AI-USAGE.MD # 9 */
  return (
    <main className="cache-test-main">
      <div className="cache-test-intro">
        <h1 id="cache-test-title">Cache Demo!</h1>
        <p>Timing comparisons of cached vs uncached requests</p>
      </div>
      <div className="cache-test-lat-lon">
        <label htmlFor="cache-test-latitude">Latitude</label>
        <label htmlFor="cache-test-longitude">Longitude</label>
        <input
          type="text"
          inputMode="decimal"
          id="cache-test-latitude"
          className="cache-test-coordinate-input"
          value={latitude}
          onChange={(event) => {
            set_latitude(updateLatLonFields(event.target.value));
          }}
        ></input>
        <input
          type="text"
          inputMode="decimal"
          id="cache-test-longitude"
          className="cache-test-coordinate-input"
          value={longitude}
          onChange={(event) => {
            set_longitude(updateLatLonFields(event.target.value));
          }}
        ></input>
      </div>
      <div className="cache-test-compare">
        <div className="cache-test-field">
          <label htmlFor="cached-overpass">Cached Request</label>
          <textarea
            id="cached-overpass"
            className="cache-test-textarea"
            readOnly
            value={cached_text}
          />
          <p className="cache-test-timing">Time: {`${timing[0]} ms`}</p>
        </div>
        <div className="cache-test-field">
          <label htmlFor="uncached-overpass">Uncached Request</label>
          <textarea
            id="uncached-overpass"
            className="cache-test-textarea"
            readOnly
            value={uncached_text}
          />
          <p className="cache-test-timing">Time: {`${timing[1]} ms`}</p>
        </div>
      </div>
      <p className="cache-test-status">{status}</p>
      <button
        type="button"
        className="cache-test-button"
        onClick={run_test}
        disabled={running}
      >
        {running ? "Running..." : "Run test"}
      </button>
    </main>
  );
  /* End AI-Assistance */
}

export default CacheTestPage;

const root_element = document.getElementById("cache-test-root");
if (root_element) {
  createRoot(root_element).render(<CacheTestPage />);
}

import express, { Request, Response } from "express";
import axios from "axios";
import cors from "cors";
import fs from "fs";
import path from "path";

const app = express();
app.use(cors());
app.use(express.json());

const PORT: number = parseInt(process.env.PORT) || 3000;

const overpass_cache = new Map<string, [number, string]>();
const OVERPASS_CACHE_FILE = path.join(
  process.env.CACHE_DIR || "cache",
  "overpass_cache.json",
);

// NEW: Wiki cache Map and file path
const wiki_cache = new Map<string, [number, any]>();
const WIKI_CACHE_FILE = path.join(
  process.env.CACHE_DIR || "cache",
  "wiki_cache.json",
);

/**
- Time added to the current date in milliseconds to set an expiry for cached data
 */
const CACHE_EXPIRATION = 1000 * 60 * 60 * 24 * 7; // 1 week

/**
- First index is API url, second is a referral link to tell the API we're on their website to bypass blocks
 */
const OVERPASS_ENDPOINTS: [string, string][] = [
  // DO NOT REMOVE THE SLASH AFTER OVERPASS-TURBO.EU, IT'S REQUIRED FOR THE WEBSITE NOT TO BLOCK US
  ["api.overpass-turbo.eu/interpreter", "overpass-turbo.eu/"],
  ["overpass.private.coffee/api/interpreter", "overpass.private.coffee"],
  ["overpass-api.de/api/interpreter", "overpass-api.de"],
];

async function on_overpass_request(req: Request, res: Response) {
  const { query } = req.body as { query: string };
  const skip_cache = Object.entries(req.headers).find((entry) => entry[0].toLowerCase() === "bypass-cache" && entry[1].toString().toLowerCase() === "true");
  if (!skip_cache) {
    if (overpass_cache.has(query)) {
      console.log(`Cache hit: ${query.substring(0, 100)}...`);
      const cached_data = overpass_cache.get(query);
      const current_date = Date.now();
      if (current_date <= cached_data[0]) {
        return res.json(cached_data[1]);
      }
      console.log("Cached data expired, refreshing...");
    } else {
      console.log(`Cache miss: ${query.substring(0, 100)}...`);
    }
  } else {
    console.log(`Cache skipped: ${query.substring(0, 100)}...`);
  }

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await axios.post(
        "https://" + endpoint[0],
        `data=${query}`,
        {
          headers: {
            Referer: "https://" + endpoint[1],
            Origin: "https://" + endpoint[1],
          },
          timeout: 10000,
        },
      );
      // console.log(response);
      if (response.data && response.data.elements) {
        if (!skip_cache) {
          const expiration_date = Date.now() + CACHE_EXPIRATION;
          overpass_cache.set(query, [expiration_date, response.data]);
        }
        return res.json(response.data);
      }
    } catch (error: any) {
      console.error(`Failed to fetch from ${endpoint[0]}:`, error.message);
    }
  }

  res.status(500).json({ error: "All Overpass endpoints failed." });
}

// NEW: Wiki proxy + cache handler matching `GET /api/wiki?domain=...&action=query...` from cityArticleService.js
const ALLOWED_WIKI_DOMAINS = new Set(["en.wikipedia.org", "commons.wikimedia.org"]);

async function on_wiki_request(req: Request, res: Response) {
  const skip_cache = Object.entries(req.headers).find((entry) => entry[0].toLowerCase() === "bypass-cache" && entry[1].toString().toLowerCase() === "true");
  const domain = String(req.query.domain || "").trim();
  if (!ALLOWED_WIKI_DOMAINS.has(domain)) {
    return res.status(400).json({ error: "Invalid Wikimedia domain." });
  }

  const { domain: _ignored, ...wikiParams } = req.query;
  const cache_key = `${domain}?${new URLSearchParams(wikiParams as Record<string, string>).toString()}`;
  if (!skip_cache) {
    if (wiki_cache.has(cache_key)) {
      console.log(`Cache hit: ${cache_key.substring(0, 100)}...`);
      const cached_data = wiki_cache.get(cache_key);
      const current_date = Date.now();
      if (current_date <= cached_data[0]) {
        return res.json(cached_data[1]);
      }
      console.log("Cached data expired, refreshing...");
    } else {
      console.log(`Cache miss: ${cache_key.substring(0, 100)}...`);
    }
  } else {
    console.log(`Cache skipped: ${cache_key.substring(0, 100)}...`);
  }

  try {
    const response = await axios.get(`https://${domain}/w/api.php`, {
      params: wikiParams,
      headers: {
        "User-Agent": "JourneysUncharted/1.0 (student-project@university.edu)",
      },
      timeout: 6000,
    });
    if (response.data && !response.data.error) {
      if (!skip_cache) {
        const expiration_date = Date.now() + CACHE_EXPIRATION;
        wiki_cache.set(cache_key, [expiration_date, response.data]);
      }
      return res.json(response.data);
    }
    return res.status(502).json({ error: response.data?.error?.info || "Wiki API error." });
  } catch (error: any) {
    console.error(`Failed to fetch from ${domain}:`, error.message);
    return res.status(500).json({ error: "Wikimedia request failed." });
  }
}

// CHANGED: Added `target_cache = cache` parameter so both `cache` and `wiki_cache` can be saved
let cache_file_write_lock = new Map<string, boolean>();
async function save_cache_to_file(
  filepath: string,
  target_cache: Map<string, [number, any]>,
) {
  if (cache_file_write_lock.get(filepath)) {
    console.log(
      `Refusing to write to ${filepath} since another write is already active`,
    );
    return;
  }
  cache_file_write_lock.set(filepath, true);
  try {
    await fs.promises.mkdir(path.dirname(filepath), { recursive: true });
    await fs.promises.writeFile(
      filepath,
      JSON.stringify(Array.from(target_cache.entries())),
      "utf-8",
    );
  } catch (error) {
    console.error(`Failed to write cache to file ${filepath}: ${error}`);
  } finally {
    cache_file_write_lock.delete(filepath)
  }
}

// CHANGED: Added `target_cache = cache` parameter so both `cache` and `wiki_cache` can be loaded
async function load_cache_from_file(
  filepath: string,
  target_cache: Map<string, [number, any]>,
) {
  try {
    let data = await fs.promises.readFile(filepath, "utf-8");
    console.log(`Reading cache from file ${filepath}`);
    let parsed: [string, [number, any]][] = JSON.parse(data);
    target_cache.clear();
    const now = Date.now();
    for (const [key, value] of parsed) {
      const [expiry, response] = value;
      if (now < expiry) {
        target_cache.set(key, value);
      }
    }
    console.log("Cache populated");
  } catch (error) {
    console.error(`Failed to read cache from file ${filepath}: ${error}`);
  }
}

async function start() {
  await load_cache_from_file(OVERPASS_CACHE_FILE, overpass_cache);
  await load_cache_from_file(WIKI_CACHE_FILE, wiki_cache); // NEW: Load wiki cache
  app.post("/api/overpass", async (req: Request, res: Response) => {
    on_overpass_request(req, res);
  });
  // NEW: Register GET /api/wiki route
  app.get("/api/wiki", async (req: Request, res: Response) => {
    on_wiki_request(req, res);
  });
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}
async function stop() {
  await save_cache_to_file(OVERPASS_CACHE_FILE, overpass_cache);
  await save_cache_to_file(WIKI_CACHE_FILE, wiki_cache); // NEW: Save wiki cache
  process.exit(0);
}
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
start();
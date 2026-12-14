import express, { Request, Response } from "express";
import axios from "axios";
import cors from "cors";
import fs from "fs";
import path from "path";

const app = express();
app.use(cors());
app.use(express.json());

const cache = new Map<string, [number, string]>();
const CACHE_FILE = path.join(
  process.env.CACHE_DIR || "cache",
  "overpass_cache.json",
);

/**
 * Time added to the current date in milliseconds to set an expiry for cached data
 */
const CACHE_EXPIRATION = 1000 * 60 * 60 * 24 * 7; // 1 week

/**
 * First index is API url, second is a referral link to tell the API we're on their website to bypass blocks
 */
const OVERPASS_ENDPOINTS: [string, string][] = [
  // DO NOT REMOVE THE SLASH AFTER OVERPASS-TURBO.EU, IT'S REQUIRED FOR THE WEBSITE NOT TO BLOCK US
  ["api.overpass-turbo.eu/interpreter", "overpass-turbo.eu/"],
  ["overpass.private.coffee/api/interpreter", "overpass.private.coffee"],
  ["overpass-api.de/api/interpreter", "overpass-api.de"],
];

async function on_api_request(req: Request, res: Response) {
  const { query } = req.body;

  if (cache.has(query)) {
    console.log(`Cache hit: ${query}`);
    const cached_data = cache.get(query);
    const current_date = Date.now();
    if (current_date <= cached_data[0]) {
      return res.json(cached_data[1]);
    }
    console.log("Cached data expired, refreshing...");
  } else {
    console.log(`Cache miss: ${query}...`);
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
        },
      );
      // console.log(response);
      if (response.data && response.data.elements) {
        const expiration_date = Date.now() + CACHE_EXPIRATION;
        cache.set(query, [expiration_date, response.data]);
        return res.json(response.data);
      }
    } catch (error: any) {
      console.error(`Failed to fetch from ${endpoint[0]}:`, error.message);
    }
  }

  res.status(500).json({ error: "All Overpass endpoints failed." });
}

const PORT: number = parseInt(process.env.PORT) || 3000;

let cache_file_write_lock = false;
async function save_cache_to_file(filepath: string) {
  if (cache_file_write_lock) {
    console.log(
      `Refusing to write to ${filepath} since another write is already active`,
    );
    return;
  }
  cache_file_write_lock = true;
  try {
    await fs.promises.mkdir(path.dirname(filepath), { recursive: true });
    await fs.promises.writeFile(
      filepath,
      JSON.stringify(Array.from(cache.entries())),
      "utf-8",
    );
  } catch (error) {
    console.error(`Failed to write cache to file ${filepath}: ${error}`);
  } finally {
    cache_file_write_lock = false;
  }
}

async function load_cache_from_file(filepath: string) {
  try {
    let data = await fs.promises.readFile(filepath, "utf-8");
    console.log(`Reading cache from file ${filepath}`);
    let parsed: [string, [number, string]][] = JSON.parse(data);
    cache.clear();
    const now = Date.now();
    for (const [key, value] of parsed) {
      const [expiry, response] = value;
      if (now < expiry) {
        cache.set(key, value);
      }
    }
    console.log("Cache populated");
  } catch (error) {
    console.error(`Failed to read cache from file ${filepath}: ${error}`);
  }
}

async function start() {
  await load_cache_from_file(CACHE_FILE);
  app.post("/api/overpass", async (req: Request, res: Response) => {
    on_api_request(req, res);
  });
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}
async function stop() {
  await save_cache_to_file(CACHE_FILE);
  process.exit(0);
}
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
start();

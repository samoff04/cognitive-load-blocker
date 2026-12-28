const fs = require("fs");
const path = require("path");

const SOURCE_URL = "https://easylist.to/easylist/easylist.txt";
const OUTPUT_PATH = path.join(__dirname, "..", "rules", "ad_rules.json");
const DEFAULT_MAX = 30000;
const DOMAIN_RULE = /^\|\|([a-z0-9][a-z0-9.-]*\.[a-z]{2,})\^(?:\$(.+))?$/i;

const CORE_DOMAINS = [
  "doubleclick.net", "googlesyndication.com", "googleadservices.com", "adservice.google.com",
  "google-analytics.com", "adnxs.com", "amazon-adsystem.com", "taboola.com", "outbrain.com",
  "criteo.com", "criteo.net", "pubmatic.com", "rubiconproject.com", "openx.net",
  "casalemedia.com", "indexww.com", "adsrvr.org", "advertising.com", "smartadserver.com",
  "sharethrough.com", "teads.tv", "mgid.com", "revcontent.com", "zedo.com", "serving-sys.com",
  "adform.net", "bidswitch.net", "contextweb.com", "lijit.com", "sovrn.com", "yieldmo.com",
  "33across.com", "moatads.com", "scorecardresearch.com", "quantserve.com", "bluekai.com",
  "demdex.net", "krxd.net", "everesttech.net", "media.net"
];

function fromEasyList(text) {
  const entries = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line[0] === "!" || line[0] === "[" || line.startsWith("@@")) continue;

    const match = line.match(DOMAIN_RULE);
    if (!match) continue;

    const options = match[2] ? match[2].split(",") : [];
    if (options.some((option) => option !== "third-party")) continue;

    entries.push({ domain: match[1].toLowerCase(), thirdParty: options.includes("third-party") });
  }
  return entries;
}

function buildRules(entries, max) {
  const seen = new Set();
  const rules = [];

  for (const { domain, thirdParty } of entries) {
    if (rules.length >= max) break;
    if (seen.has(domain)) continue;
    seen.add(domain);

    const condition = { urlFilter: `||${domain}^` };
    if (thirdParty) condition.domainType = "thirdParty";

    rules.push({ id: rules.length + 1, priority: 1, action: { type: "block" }, condition });
  }
  return rules;
}

async function main() {
  const args = process.argv.slice(2);
  const url = args.find((arg) => arg.startsWith("http")) || SOURCE_URL;
  const maxArg = args.find((arg) => arg.startsWith("--max="));
  const max = maxArg ? parseInt(maxArg.split("=")[1], 10) : DEFAULT_MAX;

  if (!Number.isInteger(max) || max < CORE_DOMAINS.length) {
    throw new Error(`--max must be a number of at least ${CORE_DOMAINS.length}`);
  }

  console.log(`Downloading ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: ${res.status} ${res.statusText}`);

  const listed = fromEasyList(await res.text());
  if (listed.length === 0) throw new Error("No usable rules found, existing file left untouched.");

  const core = CORE_DOMAINS.map((domain) => ({ domain, thirdParty: false }));
  const rules = buildRules([...core, ...listed], max);

  const body = "[\n" + rules.map((rule) => "  " + JSON.stringify(rule)).join(",\n") + "\n]\n";
  fs.writeFileSync(OUTPUT_PATH, body);
  console.log(`Wrote ${rules.length} rules (${core.length} core domains first) to ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
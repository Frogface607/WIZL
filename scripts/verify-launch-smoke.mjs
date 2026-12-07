const baseUrl = (process.env.LAUNCH_BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const timeoutMs = Number(process.env.LAUNCH_SMOKE_TIMEOUT_MS || 60000);

const pageChecks = [
  { path: "/en", mustInclude: ["What strain did you try?", "Try Gelato or OG Kush"], mustExclude: ["Find cannabis shops", "GB"] },
  { path: "/en/scan", mustInclude: ["Explore with WIZL", "flower photo alone cannot prove identity or potency"] },
  { path: "/en/strains", mustInclude: ["The Book"] },
  { path: "/en/map", mustInclude: ["My places"], mustExclude: ["Find cannabis shops nearby"] },
  { path: "/en/checkin", mustInclude: ["New check-in"] },
  { path: "/en/profile", mustInclude: ["Your field notes stay in this browser"] },
  { path: "/th/profile", mustInclude: ["WIZL"] },
  { path: "/en/about", mustInclude: ["Hello world.", "This time, WIZL is going into the world."] },
  { path: "/en/privacy", mustInclude: ["does not require an account"] },
  { path: "/robots.txt", mustInclude: ["sitemap"] },
  { path: "/sitemap.xml", mustInclude: ["/en/strains/"], mustExclude: ["/en/map", "/en/shop", "/en/pro</loc>", "/th/pro</loc>"] }
];

function withTimeout() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  return { signal: controller.signal, done: () => clearTimeout(timeout) };
}

async function fetchText(path, init = {}) {
  const { signal, done } = withTimeout();
  try {
    const response = await fetch(`${baseUrl}${path}`, { ...init, signal });
    const text = await response.text();
    return { response, text };
  } finally {
    done();
  }
}

async function followRedirects(path, maxHops = 5) {
  const chain = [];
  let url = `${baseUrl}${path}`;

  for (let hop = 0; hop < maxHops; hop++) {
    const { signal, done } = withTimeout();
    try {
      const response = await fetch(url, { redirect: "manual", signal });
      const location = response.headers.get("location") || "";
      chain.push({ status: response.status, url, location });

      if (![301, 302, 307, 308].includes(response.status)) {
        return { finalUrl: url, finalStatus: response.status, chain };
      }

      url = new URL(location, url).toString();
    } finally {
      done();
    }
  }

  return { finalUrl: url, finalStatus: 0, chain };
}

function fail(message) {
  console.error(message);
  process.exitCode = 1;
}

console.log(`Launch smoke target: ${baseUrl}`);

for (const check of pageChecks) {
  const { response, text } = await fetchText(check.path);
  const label = `${response.status} ${check.path}`;

  if (!response.ok) {
    fail(`BAD ${label}`);
    continue;
  }

  const missing = check.mustInclude.filter((needle) => !text.includes(needle));
  const forbidden = [...(check.mustExclude || []), "WIZL Club", "$4.20", ">CLUB<", "/api/checkout"].filter((needle) => text.includes(needle));
  const hasCyrillic = /[\u0400-\u04FF]/.test(text);

  if (missing.length > 0 || forbidden.length > 0 || hasCyrillic) {
    fail(
      `BAD ${label}` +
      (missing.length ? ` missing: ${missing.join(", ")}` : "") +
      (forbidden.length ? ` forbidden: ${forbidden.join(", ")}` : "") +
      (hasCyrillic ? " contains Cyrillic text" : "")
    );
    continue;
  }

  console.log(`OK ${label}`);
}

{
  const redirect = await followRedirects("/ru");
  const final = new URL(redirect.finalUrl);
  const chainLabel = redirect.chain
    .map((hop) => `${hop.status} ${new URL(hop.url).pathname}${hop.location ? ` -> ${hop.location}` : ""}`)
    .join(" | ");

  if (redirect.finalStatus !== 200 || final.pathname !== "/en") {
    fail(`BAD /ru redirect chain: ${chainLabel}`);
  } else {
    console.log(`OK /ru redirect chain: ${chainLabel}`);
  }
}

for (const locale of ["en", "th"]) {
  for (const page of ["pro", "pricing", "refund"]) {
    const from = `/${locale}/${page}`;
    const r = await followRedirects(from);
    if (r.chain.length < 2 || r.finalStatus !== 200 || new URL(r.finalUrl).pathname !== `/${locale}/strains`) {
      fail(`BAD retired link: ${from}`);
    } else console.log(`OK ${from} -> /${locale}/strains`);
  }
}

for (const method of ["GET", "POST"]) {
  const { response } = await fetchText("/api/checkout", { method, redirect: "manual" });
  if (![404, 405, 410].includes(response.status)) fail(`BAD retired checkout: ${method} ${response.status}`);
  else console.log(`OK no checkout: ${method} ${response.status}`);
}

async function scan(description) {
  const { response, text } = await fetchText("/api/scan", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ description, locale: "en" })
  });

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Scan returned non-JSON response: ${text.slice(0, 160)}`);
  }

  return { status: response.status, data };
}

async function checkLiveAi() {
  const firstScan = await scan("Cherry King");
  const secondScan = await scan("Gelato");

  const firstName = firstScan.data?.name || "";
  const secondName = secondScan.data?.name || "";
  const scanOk =
    firstScan.status === 200 &&
    secondScan.status === 200 &&
    firstName &&
    secondName &&
    firstName.toLowerCase().includes("cherry king") &&
    secondName.toLowerCase().includes("gelato") &&
    firstName !== secondName &&
    !firstScan.data?._demo &&
    !secondScan.data?._demo;

  if (!scanOk) {
    fail(
      `BAD scan smoke: first=${firstScan.status}/${firstName || "missing"} demo=${Boolean(firstScan.data?._demo)}; second=${secondScan.status}/${secondName || "missing"} demo=${Boolean(secondScan.data?._demo)}`
    );
  } else {
    console.log(`OK scan smoke: ${firstName} -> ${secondName}`);
  }
}

if (process.env.LAUNCH_SMOKE_LIVE_AI === "1") await checkLiveAi();
else console.log("SKIP live AI calls (not requested).");

if (process.exitCode) {
  console.error("Launch smoke failed.");
  process.exit(process.exitCode);
}

console.log("Launch smoke OK.");

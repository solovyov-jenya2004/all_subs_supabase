// Supabase Edge Function: all-subs
// Routes (effective path): /final_sorted, /final-sorted, /final_sorted_base64, /final-sorted-base64, /random

const CONFIG_URL = "https://raw.githubusercontent.com/solovyov-jenya2004/all_subs/main/final_sorted";
const BASE64_URL = "https://raw.githubusercontent.com/solovyov-jenya2004/all_subs/main/final_sorted_base64";

function shuffle(arr: string[]) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

async function fetchText(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GitHub error: ${res.status}`);
  return res.text();
}

function normalizePathname(pathname: string) {
  // remove optional /api prefix and function mount artifacts
  let p = pathname.replace(/^\/api/, "");
  // remove repeated slashes
  p = p.replace(/\/+/g, "/");
  // trim trailing slash (except root)
  if (p.length > 1) p = p.replace(/\/$/, "");
  return p;
}

function pickRoute(normalizedPath: string) {
  // normalizedPath examples that might come in:
  // /final_sorted
  // /final_sorted/
  // /all-subs/final_sorted
  // /all-subs/final_sorted?...
  const parts = normalizedPath.split("/").filter(Boolean);
  const last = parts[parts.length - 1] ?? "";
  const secondLast = parts[parts.length - 2] ?? "";

  // handle cases like /all-subs/final_sorted
  const candidate = last || secondLast;

  if (candidate === "final_sorted" || candidate === "final-sorted") return "final_sorted";
  if (candidate === "final_sorted_base64" || candidate === "final-sorted-base64") return "final_sorted_base64";
  if (candidate === "random") return "random";

  // fallback: sometimes entire last segment is joined with hyphen/underscore already handled above
  return null;
}

function withHeaders(body: string, extraHeaders: Record<string, string>) {
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
      ...extraHeaders,
    },
  });
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  const normalizedPath = normalizePathname(url.pathname);
  const route = pickRoute(normalizedPath);

  try {
    if (route === "final_sorted") {
      const body = await fetchText(CONFIG_URL);
      return withHeaders(body, { "Subscription-Userinfo": "upload=0; download=0; total=0" });
    }

    if (route === "final_sorted_base64") {
      const body = await fetchText(BASE64_URL);
      return withHeaders(body, { "Subscription-Userinfo": "upload=0; download=0; total=0" });
    }

    if (route === "random") {
      const text = await fetchText(CONFIG_URL);
      const lines = text.split("\n").map((l) => l.trim());
      const headers = lines.filter((l) => l.startsWith("#"));
      const proxies = lines.filter((l) => l.length > 0 && !l.startsWith("#"));

      if (proxies.length === 0) {
        return withHeaders(headers.join("\n") + "\n", { "Content-Disposition": 'inline; filename="random_sub.txt"' });
      }

      let n = parseInt(url.searchParams.get("n") || "100", 10);
      if (isNaN(n) || n < 1) n = 100;
      n = Math.min(n, proxies.length);

      const selected = shuffle([...proxies]).slice(0, n);
      const body = [...headers, "", ...selected].join("\n");

      return new Response(body, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-cache, no-store, must-revalidate",
          "Content-Disposition": 'inline; filename="random_sub.txt"',
          "profile-title": "all_subs (random)",
          "announce": "Random subscription from the pool",
          "profile-web-page-url": "https://github.com/solovyov-jenya2004/all_subs",
          "support-url": "https://github.com/solovyov-jenya2004/all_subs/issues",
          "profile-update-interval": "1",
          "subscription-userinfo": "upload=0; download=0; total=0",
        },
      });
    }

    return new Response("Not Found", { status: 404 });
  } catch (err) {
    console.error(err);
    return new Response("# Server error\n", { status: 500 });
  }
});

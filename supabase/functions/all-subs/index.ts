const CONFIG_URL = "https://raw.githubusercontent.com/solovyov-jenya2004/all_subs/main/final_sorted";
const BASE64_URL = "https://raw.githubusercontent.com/solovyov-jenya2004/all_subs/main/final_sorted_base64";

function shuffle(arr: string[]) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

async function fetchLines(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GitHub error: ${res.status}`);
  const text = await res.text();
  return text.split("\n").map(l => l.trim());
}

async function fetchText(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GitHub error: ${res.status}`);
  return res.text();
}

function normalizePathname(pathname: string) {
  let p = pathname.replace(/^\/api/, "");
  p = p.replace(/\/+/g, "/");
  if (p.length > 1) p = p.replace(/\/$/, "");
  return p;
}

function pickRoute(normalizedPath: string) {
  const parts = normalizedPath.split("/").filter(Boolean);
  const last = parts[parts.length - 1] ?? "";
  const secondLast = parts[parts.length - 2] ?? "";

  const candidate = last || secondLast;

  if (candidate === "final_sorted" || candidate === "final-sorted") return "final_sorted";
  if (candidate === "final_sorted_base64" || candidate === "final-sorted-base64") return "final_sorted_base64";
  if (candidate === "random") return "random";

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
      
      return withHeaders(body, {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        "Content-Disposition": "inline; filename=\"all_subs\"; filename*=UTF-8''%F0%9F%9A%80%20all_subs",
        "profile-title": "inline; \"all_subs\"; UTF-8''%F0%9F%9A%80%20all_subs",
        "announce": `UTF-8''%E2%9A%A1%20%D0%98%D1%81%D0%BF%D0%BE%D0%BB%D1%8C%D0%B7%D1%83%D0%B9%D1%82%D0%B5%20%D0%BA%D0%BE%D0%BD%D1%84%D0%B8%D0%B3%D1%83%D1%80%D0%B0%D1%86%D0%B8%D0%B8%20%D1%82%D0%BE%D0%BB%D1%8C%D0%BA%D0%BE%20%D0%B2%20%D1%83%D1%81%D0%BB%D0%BE%D0%B2%D0%B8%D1%8F%D1%85%20%C2%AB%D0%B1%D0%B5%D0%BB%D1%8B%D1%85%20%D1%81%D0%BF%D0%B8%D1%81%D0%BA%D0%BE%D0%B2%C2%BB`,
        "profile-web-page-url": "https://github.com/solovyov-jenya2004/all_subs",
        "support-url": "https://github.com/solovyov-jenya2004/all_subs/issues",
        "profile-update-interval": "1",
        "Subscription-Userinfo": "upload=0; download=0; total=0"
      });
    }

    if (route === "final_sorted_base64") {
      const body = await fetchText(BASE64_URL);
      // Свои изолированные заголовки для Base64
      return withHeaders(body, { 
        "Subscription-Userinfo": "upload=0; download=0; total=0",
        "Cache-Control": "no-cache, no-store, must-revalidate"
      });
    }

    if (route === "random") {
      const lines = await fetchLines(CONFIG_URL);
      const headers = lines.filter(l => l.startsWith("#"));
      const proxies = lines.filter(l => l.length > 0 && !l.startsWith("#"));

      const subscriptionHeaders = {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        "Content-Disposition": "inline; filename=\"all_subs\"; filename*=UTF-8''%F0%9F%9A%80%20all_subs",
        "profile-title": "inline; \"all_subs\"; UTF-8''%F0%9F%9A%80%20all_subs",
        "announce": `UTF-8''%E2%9A%A1%20%D0%98%D1%81%D0%BF%D0%BE%D0%BB%D1%8C%D0%B7%D1%83%D0%B9%D1%82%D0%B5%20%D0%BA%D0%BE%D0%BD%D1%84%D0%B8%D0%B3%D1%83%D1%80%D0%B0%D1%86%D0%B8%D0%B8%20%D1%82%D0%BE%D0%BB%D1%8C%D0%BA%D0%BE%20%D0%B2%20%D1%83%D1%81%D0%BB%D0%BE%D0%B2%D0%B8%D1%8F%D1%85%20%C2%AB%D0%B1%D0%B5%D0%BB%D1%8B%D1%85%20%D1%81%D0%BF%D0%B8%D1%81%D0%BA%D0%BE%D0%B2%C2%BB`,
        "profile-web-page-url": "https://github.com/solovyov-jenya2004/all_subs",
        "support-url": "https://github.com/solovyov-jenya2004/all_subs/issues",
        "profile-update-interval": "1",
        "Subscription-Userinfo": "upload=0; download=0; total=0"
      };

      if (proxies.length === 0) {
        return withHeaders(headers.join("\n") + "\n", subscriptionHeaders);
      }

      let n = parseInt(url.searchParams.get("n") || "100", 10);
      if (isNaN(n) || n < 1) n = 100;
      n = Math.min(n, proxies.length);

      const selected = shuffle([...proxies]).slice(0, n);
      const body = [...headers, "", ...selected].join("\n");

      return new Response(body, {
        headers: subscriptionHeaders,
      });
    }

    return new Response("Not Found", { status: 404 });
  } catch (err) {
    console.error(err);
    return new Response("# Server error\n", { status: 500 });
  }
});

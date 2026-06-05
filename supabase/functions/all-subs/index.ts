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

function notFound() {
  return new Response("Not Found", { status: 404 });
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);

  // Sometimes the gateway may include an extra prefix; tolerate it.
  const path = url.pathname.replace(/^\/api/, "");

  try {
    if (path === "/final_sorted" || path === "/final-sorted") {
      const body = await fetchText(CONFIG_URL);
      return new Response(body, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Subscription-Userinfo": "upload=0; download=0; total=0",
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      });
    }

    if (path === "/final_sorted_base64" || path === "/final-sorted-base64") {
      const body = await fetchText(BASE64_URL);
      return new Response(body, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Subscription-Userinfo": "upload=0; download=0; total=0",
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      });
    }

    if (path === "/random") {
      const text = await fetchText(CONFIG_URL);
      const lines = text.split("\n").map((l) => l.trim());
      const headers = lines.filter((l) => l.startsWith("#"));
      const proxies = lines.filter((l) => l.length > 0 && !l.startsWith("#"));

      if (proxies.length === 0) {
        return new Response(headers.join("\n") + "\n", {
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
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

    return notFound();
  } catch (err) {
    console.error(err);
    return new Response("# Server error\n", { status: 500 });
  }
});

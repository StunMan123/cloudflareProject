/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run `npm run deploy` to publish your worker
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Route: /secure/{COUNTRY} → serve flag image from R2
    const flagMatch = url.pathname.match(/^\/secure\/([A-Z]{2})$/i);
    if (flagMatch) {
      const country = flagMatch[1].toUpperCase();
      const object = await env.FLAGS_BUCKET.get(`${country}.png`);

      if (!object) {
        return new Response(`Flag not found for: ${country}`, { status: 404 });
      }

      return new Response(object.body, {
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "public, max-age=86400",
        },
      });
    }

    // Route: /secure → show identity info
    if (url.pathname === "/secure" || url.pathname === "/secure/") {
      // Cloudflare Access injects these headers after authentication
      const email     = request.headers.get("Cf-Access-Authenticated-User-Email") || "unknown";
      const country   = request.headers.get("CF-IPCountry") || "XX";
      const timestamp = new Date().toUTCString();

      const flagUrl   = `/secure/${country.toUpperCase()}`;

      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Secure</title>
  <style>
    body {
      font-family: 'Segoe UI', sans-serif;
      background: #f0f4f8;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100vh;
      margin: 0;
    }
    .card {
      background: white;
      border-radius: 12px;
      padding: 40px 48px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.08);
      text-align: center;
      max-width: 480px;
    }
    p {
      font-size: 1.1rem;
      color: #2d3748;
      line-height: 1.8;
    }
    a {
      color: #f6821f;
      font-weight: 600;
      text-decoration: none;
    }
    a:hover { text-decoration: underline; }
    .label {
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #a0aec0;
      margin-bottom: 16px;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="label">Cloudflare Zero Trust — Authenticated Session</div>
    <p>
      <strong>${email}</strong> authenticated at<br>
      ${timestamp}<br>
      from <a href="${flagUrl}">${country}</a>
    </p>
  </div>
</body>
</html>`;

      return new Response(html, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    return new Response("Not found", { status: 404 });
  },
};
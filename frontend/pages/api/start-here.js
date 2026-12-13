// Proxy fallback for /api/start-here when NEXT_PUBLIC_API_URL is not configured in the browser.
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Method not allowed" });
  }

  const rawBackendUrl = (process.env.BACKEND_URL || "http://127.0.0.1:5000").replace(/\/+$/, "");

  let targetUrl;
  try {
    const parsed = new URL(`${rawBackendUrl}/api/start-here`);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Invalid backend URL protocol");
    }
    targetUrl = parsed.toString();
  } catch {
    return res.status(500).json({ error: "Invalid backend server URL configuration." });
  }

  try {
    const response = await fetch(targetUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(req.body),
    });

    const data = await response.json().catch(() => ({}));
    return res.status(response.status).json(data);
  } catch {
    return res.status(503).json({
      error: "Unable to reach the backend email server. Please verify it is running and configured.",
    });
  }
}

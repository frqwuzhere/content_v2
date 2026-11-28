import { handler } from "../netlify/functions/api.mjs";

/**
 * Adapt the shared API handler to Vercel's Node.js request/response API.
 * Keeping the original handler preserves the existing API actions and auth.
 */
export default async function api(req, res) {
  const body =
    typeof req.body === "string"
      ? req.body
      : JSON.stringify(req.body ?? {});

  const result = await handler({
    httpMethod: req.method,
    headers: req.headers,
    body,
  });

  res.status(result.statusCode);
  for (const [name, value] of Object.entries(result.headers || {})) {
    res.setHeader(name, value);
  }
  res.send(result.body);
}

/**
 * A stub for the FastAPI contract, used by the end-to-end run.
 *
 * Preview auth has no Supabase session and the backend is developed elsewhere,
 * so this stands in for it: /auth/me plus an empty page for every collection.
 * That is enough for the dashboard and every index screen to render the states
 * a real first-run deployment shows.
 */
import { createServer } from "node:http"

const PORT = Number(process.env.STUB_API_PORT ?? 8099)
const HOST = "127.0.0.1"

const USER = {
  id: "00000000-0000-0000-0000-000000000000",
  name: "Preview Staff",
  email: "preview@leafclutch.co.uk",
  role: "Admin",
  mfa_enrolled_at: null,
  last_sign_in_at: null,
  last_seen_at: null,
}

const CSV = "id,status\n1,New\n"

function send(res, status, body, headers = {}) {
  const payload = typeof body === "string" ? body : JSON.stringify(body)

  res.writeHead(status, {
    "content-type": typeof body === "string" ? "text/plain; charset=utf-8" : "application/json",
    ...headers,
  })
  res.end(payload)
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://${HOST}:${PORT}`)
  const path = url.pathname

  if (path === "/health") return send(response, 200, { ok: true })

  if (path === "/api/v1/auth/me") return send(response, 200, USER)

  // The enquiries export is a file response, not the usual envelope.
  if (path === "/api/v1/admin/enquiries/export") {
    return send(response, 200, CSV, {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="enquiries.csv"',
    })
  }

  // Every other BFF call is a list or a write; an empty page satisfies both.
  if (path.startsWith("/api/v1/")) {
    return send(response, 200, { items: [], next_cursor: null })
  }

  return send(response, 404, {
    error: { code: "not_found", message: "The stub has no route for that path." },
  })
})

server.listen(PORT, HOST, () => {
  console.log(`stub api listening on http://${HOST}:${PORT}`)
})

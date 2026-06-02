export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  })
}

export function error(message, status = 400) {
  return json({ error: message }, status)
}

export async function parseBody(req) {
  try {
    return await req.json()
  } catch {
    return null
  }
}

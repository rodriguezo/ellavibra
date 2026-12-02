// Runs once a day (Vercel cron, see vercel.json) so the free Supabase project
// never pauses for inactivity. A read alone was not enough: Supabase sent a
// "scheduled to be paused" warning on 2026-12-01 while the daily read was
// running. So this also writes: it stamps the single row of public.keepalive
// (id = 1) with the current time, using the server-side secret key.
const SUPABASE_URL = 'https://aklyycfzcbrssqqccufv.supabase.co';
const PUBLIC_KEY = 'sb_publishable_yEOAU0owlWJ2g1He-2hKDw_7ksY5DL_';

export default async function handler(req, res) {
  const at = new Date().toISOString();
  const out = { at };
  try {
    const secret = process.env.SUPABASE_SECRET_KEY;
    const w = await fetch(`${SUPABASE_URL}/rest/v1/keepalive?id=eq.1`, {
      method: 'PATCH',
      headers: {
        apikey: secret,
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation'
      },
      body: JSON.stringify({ pinged_at: at })
    });
    const rows = w.ok ? await w.json() : [];
    out.write = { ok: w.ok && rows.length === 1, status: w.status };

    const r = await fetch(`${SUPABASE_URL}/rest/v1/events?select=id&limit=1`, {
      headers: { apikey: PUBLIC_KEY, Authorization: `Bearer ${PUBLIC_KEY}` }
    });
    out.read = { ok: r.ok, status: r.status };

    out.ok = out.write.ok && out.read.ok;
    res.status(out.ok ? 200 : 500).json(out);
  } catch (e) {
    res.status(500).json({ ok: false, at, error: e.message });
  }
}

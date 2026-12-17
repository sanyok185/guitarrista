/**
 * Cloudflare Worker: приймає заявку з сайту і пересилає її в Telegram.
 *
 * Змінні середовища (Settings → Variables and Secrets):
 *   BOT_TOKEN       — токен бота від @BotFather (секрет)
 *   CHAT_ID         — id чату або групи, куди надсилати заявки
 *   ALLOWED_ORIGIN  — адреса сайту, напр. https://guitarrista.com.ua (через кому, якщо кілька)
 */

const DIRECTIONS = ['Гітара', 'Барабани', 'Фортепіано', 'Укулеле', 'Вокал', 'Ще не визначилися'];

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

function cors(origin, env) {
  const allowed = (env.ALLOWED_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
  const ok = allowed.length === 0 || allowed.includes(origin);
  return {
    ok,
    headers: {
      'Access-Control-Allow-Origin': ok ? origin || '*' : 'null',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin',
    },
  };
}

const json = (data, status, headers) =>
  new Response(JSON.stringify(data), { status, headers: { ...headers, 'Content-Type': 'application/json' } });

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const { ok, headers } = cors(origin, env);

    if (request.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers });
    if (request.method !== 'POST') return json({ error: 'method' }, 405, headers);
    if (!ok) return json({ error: 'origin' }, 403, headers);

    let data;
    try { data = await request.json(); } catch { return json({ error: 'json' }, 400, headers); }

    const name = String(data.name || '').trim().slice(0, 80);
    const phone = String(data.phone || '').trim().slice(0, 20);
    const direction = DIRECTIONS.includes(data.direction) ? data.direction : '';
    const source = String(data.source || '').slice(0, 40);
    const digits = phone.replace(/\D/g, '');

    if (name.length < 2 || digits.length < 10 || digits.length > 13 || !direction) {
      return json({ error: 'validation' }, 422, headers);
    }

    const text = [
      '<b>Нова заявка на безкоштовний урок</b>',
      `Ім’я: ${esc(name)}`,
      `Телефон: ${esc(phone)}`,
      `Напрям: ${esc(direction)}`,
      source && `Звідки: ${esc(source)}`,
    ].filter(Boolean).join('\n');

    const tg = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env.CHAT_ID, text, parse_mode: 'HTML' }),
    });

    if (!tg.ok) return json({ error: 'telegram' }, 502, headers);
    return json({ ok: true }, 200, headers);
  },
};

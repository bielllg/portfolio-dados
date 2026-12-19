const site = 'https://portfolio-dados-livid.vercel.app';
const deliveryUrl = 'https://formsubmit.co/ajax/g.leonardo2008@gmail.com';

function reply(body, status) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function submitContact(request) {
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  }
  const origin = request.headers.get('origin');
  if (origin !== site && origin !== new URL(request.url).origin) {
    return reply({ error: 'origin' }, 403);
  }
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return reply({ error: 'content-type' }, 415);
  }

  let input;
  try {
    const raw = await request.text();
    if (raw.length > 1024) return reply({ error: 'invalid' }, 400);
    input = JSON.parse(raw);
  } catch {
    return reply({ error: 'invalid' }, 400);
  }

  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const phone = typeof input?.phone === 'string' ? input.phone.trim() : '';
  const digits = phone.replace(/[^0-9]/g, '');
  if (!name || name.length > 100 || /[\r\n]/.test(name) ||
      phone.length > 28 || !/^\+?[0-9 ().-]+$/.test(phone) ||
      digits.length < 8 || digits.length > 15 || input?.website) {
    return reply({ error: 'invalid' }, 400);
  }

  try {
    const upstream = await fetch(deliveryUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Origin: site,
        Referer: site + '/',
      },
      body: new URLSearchParams({
        Nome: name,
        WhatsApp: phone,
        _subject: 'Novo contato pelo portfólio',
        _captcha: 'false',
      }),
      signal: AbortSignal.timeout(10000),
      redirect: 'error',
    });
    const result = await upstream.json().catch(() => null);
    if (upstream.ok && [true, 'true'].includes(result?.success)) {
      return reply({ success: true }, 200);
    }
    const activationRequired = /needs activation/i.test(result?.message ?? '');
    if (activationRequired) return reply({ error: 'activation' }, 503);
    if (upstream.status === 429) return reply({ error: 'rate-limit' }, 429);
    const rejected = /fail|error|invalid|forbidden|blocked|limit|spam/i.test(result?.message ?? '');
    console.warn('Contact provider rejection', upstream.status, { json: result !== null, rejected });
    return reply({ error: 'delivery' }, 502);
  } catch {
    return reply({ error: 'unavailable' }, 503);
  }
}

export default { fetch: submitContact };

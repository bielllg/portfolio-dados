// Avisa no WhatsApp (CallMeBot) quando chega um contato. O e-mail é enviado pelo navegador.
// A apikey fica só nas variáveis de ambiente da Vercel; o destino é sempre o número do dono.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end()
  let origin = ''
  try { origin = new URL(req.headers.origin).host } catch {}
  if (origin !== req.headers.host) return res.status(403).end()

  const { CALLMEBOT_APIKEY: apikey, CALLMEBOT_PHONE: phone } = process.env
  if (!apikey || !phone) return res.status(204).end()

  const field = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : ''
  const body = req.body || {}
  const name = field(body.name, 100), whatsapp = field(body.whatsapp, 30), message = field(body.message, 500)
  if (!name || !whatsapp) return res.status(400).end()

  const text = `Novo contato pelo portfólio\nNome: ${name}\nWhatsApp: ${whatsapp}${message ? `\nMensagem: ${message}` : ''}`
  try {
    const reply = await fetch('https://api.callmebot.com/whatsapp.php?' + new URLSearchParams({ phone, text, apikey }),
      { signal: AbortSignal.timeout(8000) })
    return res.status(reply.ok ? 200 : 502).end()
  } catch {
    return res.status(502).end()
  }
}

// Proxy da IA: guarda a chave no servidor (variável de ambiente) e nunca a envia ao navegador.
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return res.status(200).json({ ok: true, chave: !!process.env.GEMINI_API_KEY, modelo: process.env.GEMINI_MODEL || "(padrão)", codigoDeAcesso: !!process.env.ACCESS_CODE });
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido" });
  const origin = req.headers.origin || "", host = req.headers.host || "";
  if (origin && !origin.endsWith("//" + host)) return res.status(403).json({ error: "Origem não permitida" });
  const code = process.env.ACCESS_CODE;
  if (code && req.headers["x-access"] !== code) return res.status(401).json({ error: "Código de acesso inválido" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "GEMINI_API_KEY não configurada no servidor" });
  const prompt = req.body && req.body.prompt;
  if (typeof prompt !== "string" || !prompt || prompt.length > 4000) return res.status(400).json({ error: "Pedido inválido" });
  const model = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
  try {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 1 } })
    });
    const txt = await r.text();
    res.status(r.status).setHeader("Content-Type", "application/json").send(txt);
  } catch (e) {
    res.status(502).json({ error: "Falha ao contactar a IA" });
  }
};

// api/consulta-cnpj.js
// Consulta CNPJ — 3 APIs RedeBE em paralelo

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') { res.status(200).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ erro: 'Use POST.' }); return; }

  const { documento } = req.body;
  if (!documento) { res.status(400).json({ erro: 'Documento não informado.' }); return; }

  const cnpj = documento.replace(/\D/g, '');
  if (cnpj.length !== 14) { res.status(400).json({ erro: 'CNPJ inválido.' }); return; }

  try {
    const [creditoResp, scrResp, cnpjResp] = await Promise.all([
      fetch('https://consultas.redebe.com.br/api/v1/credito/credito-essencial-positivo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.TOKEN_CREDITO_ESSENCIAL}` },
        body: JSON.stringify({ documento: cnpj, include_pdf: false }),
      }),
      fetch('https://consultas.redebe.com.br/api/v1/credito/scr-bacen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.TOKEN_SCR_BACEN}` },
        body: JSON.stringify({ documento: cnpj, include_pdf: false }),
      }),
      fetch('https://consultas.redebe.com.br/api/v1/cadastrais/cnpj', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.TOKEN_CNPJ}` },
        body: JSON.stringify({ documento: cnpj, include_pdf: false }),
      }),
    ]);

    if (!creditoResp.ok) throw new Error(`Crédito Essencial: ${creditoResp.status}`);
    if (!scrResp.ok) throw new Error(`SCR BACEN: ${scrResp.status}`);
    if (!cnpjResp.ok) throw new Error(`CNPJ: ${cnpjResp.status}`);

    const [credito, scr, cadastral] = await Promise.all([
      creditoResp.json(),
      scrResp.json(),
      cnpjResp.json(),
    ]);

    res.status(200).json({ credito, scr, cadastral });

  } catch (erro) {
    console.error('Erro consulta CNPJ:', erro);
    res.status(500).json({ erro: erro.message });
  }
};

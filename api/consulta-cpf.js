// api/consulta-cpf.js
// Consulta CPF — 3 APIs RedeBE em paralelo
// Tokens ficam aqui no servidor, nunca no front-end

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') { res.status(200).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ erro: 'Use POST.' }); return; }

  const { documento } = req.body;
  if (!documento) { res.status(400).json({ erro: 'Documento não informado.' }); return; }

  const cpf = documento.replace(/\D/g, '');
  if (cpf.length !== 11) { res.status(400).json({ erro: 'CPF inválido.' }); return; }

  try {
    // Chamar as 3 APIs em paralelo
    const [creditoResp, scrResp, cpfResp] = await Promise.all([
      fetch('https://consultas.redebe.com.br/api/v1/credito/credito-essencial-positivo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.TOKEN_CREDITO_ESSENCIAL}` },
        body: JSON.stringify({ documento: cpf, include_pdf: false }),
      }),
      fetch('https://consultas.redebe.com.br/api/v1/credito/scr-bacen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.TOKEN_SCR_BACEN}` },
        body: JSON.stringify({ documento: cpf, include_pdf: false }),
      }),
      fetch('https://consultas.redebe.com.br/api/v1/cadastrais/cpf-completo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.TOKEN_CPF_COMPLETO}` },
        body: JSON.stringify({ documento: cpf, include_pdf: false }),
      }),
    ]);

    if (!creditoResp.ok) throw new Error(`Crédito Essencial: ${creditoResp.status}`);
    if (!scrResp.ok) throw new Error(`SCR BACEN: ${scrResp.status}`);
    if (!cpfResp.ok) throw new Error(`CPF Completo: ${cpfResp.status}`);

    const [credito, scr, cadastral] = await Promise.all([
      creditoResp.json(),
      scrResp.json(),
      cpfResp.json(),
    ]);

    res.status(200).json({ credito, scr, cadastral });

  } catch (erro) {
    console.error('Erro consulta CPF:', erro);
    res.status(500).json({ erro: erro.message });
  }
};

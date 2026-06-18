const htmlPdf = require('html-pdf-node');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ erro: 'Use POST.' });
    return;
  }
  try {
    const { html, codigo_relatorio } = req.body;
    if (!html) {
      res.status(400).json({ erro: 'HTML não fornecido.' });
      return;
    }
    const options = {
      format: 'A4',
      printBackground: true,
      margin: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' },
      preferCSSPageSize: true,
      displayHeaderFooter: false
    };
    const pdfBuffer = await htmlPdf.generatePdf({ content: html }, options);
    const nome = codigo_relatorio
      ? `Diagnostico-${codigo_relatorio}.pdf`
      : `Diagnostico-Inteligente-Credito.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${nome}"`);
    res.status(200).send(pdfBuffer);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: erro.message });
  }
};

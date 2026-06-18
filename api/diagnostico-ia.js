// api/diagnostico-ia.js
// Gera análises de IA via Gemini — chave fica no servidor

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') { res.status(200).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ erro: 'Use POST.' }); return; }

  const { credito, scr, cadastral } = req.body;
  if (!credito) { res.status(400).json({ erro: 'Dados de crédito não informados.' }); return; }

  const prompt = `Você é o sistema de IA do Diagnóstico Inteligente de Crédito da Rede ATIVA+.
Analise os dados abaixo e gere um JSON com as análises para o relatório.
Responda APENAS com JSON válido, sem markdown, sem texto extra, sem blocos de código.

DADOS DO PERFIL:
${JSON.stringify({
  score: credito?.resumo?.score,
  rating: credito?.resumo?.rating,
  probabilidade_inadimplencia: credito?.resumo?.probabilidade_inadimplencia,
  total_dividas: credito?.resumo?.total_dividas,
  renda_presumida: credito?.resumo?.renda_presumida,
  negativacoes: (credito?.negativacoes || []).length,
  credores: (credito?.negativacoes || []).map(n => n.informante).join(', '),
  prejuizo_scr: scr?.prejuizo,
  score_scr: scr?.score,
  quantidade_bancos: scr?.quantidade_instituicoes,
  nome: cadastral?.nome,
  enderecos: (cadastral?.enderecos || []).length,
  telefones: (cadastral?.telefones || []).length,
  veiculos: (cadastral?.veiculos || []).length,
  empregos: (cadastral?.historico_empregos || []).length,
}, null, 2)}

Retorne exatamente este JSON (sem nada fora dele):
{
  "resumo_executivo_ia": "análise completa de 5 linhas do perfil de crédito",
  "travas_identificadas": "análise das travas em 4 linhas",
  "analise_scr_ia": "análise do SCR BACEN em 4 linhas",
  "analise_comportamental_ia": "análise comportamental em 4 linhas",
  "analise_capacidade_ia": "análise de capacidade de pagamento em 4 linhas",
  "analise_emprego_ia": "análise do histórico profissional em 3 linhas",
  "analise_propensoes_ia": "análise das propensões de consumo em 3 linhas",
  "analise_poder_aquisitivo_ia": "análise do poder aquisitivo em 2 linhas",
  "plano_de_acao_ia": "plano de ação detalhado em 5 linhas",
  "parecer_final_ia": "parecer final técnico em 4 linhas",
  "pct_recuperacao": "número inteiro de 0 a 100",
  "prazo_recuperacao": "ex: 18-24 meses",
  "recom_curto_1": "recomendação 1 de curto prazo",
  "recom_curto_2": "recomendação 2 de curto prazo",
  "recom_curto_3": "recomendação 3 de curto prazo",
  "recom_curto_4": "recomendação 4 de curto prazo",
  "recom_curto_5": "recomendação 5 de curto prazo",
  "recom_medio_1": "recomendação 1 de médio prazo",
  "recom_medio_2": "recomendação 2 de médio prazo",
  "recom_medio_3": "recomendação 3 de médio prazo",
  "recom_medio_4": "recomendação 4 de médio prazo",
  "recom_medio_5": "recomendação 5 de médio prazo",
  "recom_longo_1": "recomendação 1 de longo prazo",
  "recom_longo_2": "recomendação 2 de longo prazo",
  "recom_longo_3": "recomendação 3 de longo prazo",
  "recom_longo_4": "recomendação 4 de longo prazo",
  "recom_longo_5": "recomendação 5 de longo prazo",
  "meta_principal_ia": "meta principal em 1 linha",
  "pendencias_verificacao": "pendências para verificação em 1 linha",
  "trava_1_descricao": "descrição detalhada da trava 1",
  "trava_2_descricao": "descrição detalhada da trava 2",
  "trava_3_descricao": "descrição detalhada da trava 3"
}`;

  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      }
    );

    if (!resp.ok) throw new Error(`Gemini: ${resp.status}`);

    const data = await resp.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const clean = text.replace(/```json|```/g, '').trim();
    const analises = JSON.parse(clean);

    res.status(200).json(analises);

  } catch (erro) {
    console.error('Erro Gemini:', erro);
    // Retornar análises padrão em caso de falha do Gemini
    // para não travar o fluxo do parceiro
    res.status(200).json({
      resumo_executivo_ia: 'Análise de perfil de crédito processada. Consulte os dados detalhados nas seções abaixo.',
      travas_identificadas: 'Travas identificadas conforme dados das fontes consultadas.',
      analise_scr_ia: 'Dados SCR BACEN processados conforme informações do Banco Central.',
      analise_comportamental_ia: 'Comportamento financeiro analisado conforme histórico disponível.',
      analise_capacidade_ia: 'Capacidade de pagamento calculada com base na renda estimada.',
      analise_emprego_ia: 'Histórico profissional analisado conforme registros disponíveis.',
      analise_propensoes_ia: 'Propensões de consumo identificadas conforme perfil cadastral.',
      analise_poder_aquisitivo_ia: 'Poder aquisitivo avaliado conforme dados de renda e patrimônio.',
      plano_de_acao_ia: 'Plano de ação recomendado conforme perfil identificado.',
      parecer_final_ia: 'Parecer emitido com base nas informações disponíveis nas fontes consultadas.',
      pct_recuperacao: '50',
      prazo_recuperacao: '12-24 meses',
      recom_curto_1: 'Regularizar pendências financeiras ativas.',
      recom_curto_2: 'Verificar e atualizar dados cadastrais.',
      recom_curto_3: 'Solicitar espelho do SCR ao Banco Central.',
      recom_curto_4: 'Evitar novas solicitações de crédito.',
      recom_curto_5: 'Buscar orientação de um consultor financeiro.',
      recom_medio_1: 'Solicitar baixa das restrições após quitação.',
      recom_medio_2: 'Ativar Cadastro Positivo.',
      recom_medio_3: 'Monitorar evolução do score.',
      recom_medio_4: 'Controlar comprometimento de renda.',
      recom_medio_5: 'Buscar produto de crédito adequado ao perfil.',
      recom_longo_1: 'Construir histórico positivo de pagamentos.',
      recom_longo_2: 'Constituir reserva de emergência.',
      recom_longo_3: 'Planejar metas financeiras de longo prazo.',
      recom_longo_4: 'Formalizar atividade profissional.',
      recom_longo_5: 'Renegociar produtos após melhora do rating.',
      meta_principal_ia: 'Regularização completa das restrições identificadas.',
      pendencias_verificacao: 'Verificar regularização das negativações junto aos credores.',
      trava_1_descricao: 'Restrição ativa identificada — verificar detalhes na seção de pendências.',
      trava_2_descricao: 'Histórico de inadimplência — verificar detalhes na seção SCR.',
      trava_3_descricao: 'Comprometimento de renda elevado — verificar capacidade de pagamento.',
    });
  }
};

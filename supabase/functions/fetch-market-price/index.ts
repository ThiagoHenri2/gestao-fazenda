// Edge Function: fetch-market-price
// Ver specs/04-lancamentos-pesagem-estoque.md — busca "melhor esforço" do preço de referência da arroba
// por categoria de peso, NUNCA bloqueante (o cadastro manual sempre funciona independente desta função).
//
// Pesquisa feita antes de implementar (ver memory/OPEN_QUESTIONS.md): não existe hoje uma API pública,
// gratuita e estável para o indicador Cepea/Esalq ou Datagro de boi gordo por categoria/faixa de peso.
// O indicador Cepea é publicado só em página HTML (licença CC BY-NC 4.0, uso não comercial) e os provedores
// de API encontrados (ex. "brasilindicadores.com.br/servicos-api", marketplaces como Zylalabs) são pagos ou
// não confirmam cobertura da série "boi gordo" no plano gratuito. Não há endpoint JSON oficial e documentado.
//
// Por isso esta função NÃO inventa um valor nem faz scraping best-effort de uma página HTML instável:
// ela retorna sempre um erro tratado e explícito, para a UI cair no fallback manual (que é a fonte de
// verdade do produto, não uma exceção). Próxima opção a investigar, se o usuário quiser evoluir isso:
// contratar uma API paga (ex. brasilindicadores.com.br) ou negociar acesso de dados com a Cepea/Esalq.

interface RequestBody {
  label?: string
  minKg?: number
  maxKg?: number | null
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS })
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Método não suportado.' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
    })
  }

  let body: RequestBody = {}
  try {
    body = await req.json()
  } catch {
    // corpo vazio/inválido não é um erro fatal aqui — a resposta abaixo cobre os dois casos.
  }

  console.log('fetch-market-price: sem fonte automática disponível para', body.label ?? '(sem label)')

  return new Response(
    JSON.stringify({
      error: 'Nenhuma fonte de preço automática confiável está disponível no momento. Edite o preço manualmente.',
    }),
    { status: 503, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } },
  )
})

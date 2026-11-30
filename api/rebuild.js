/**
 * Refaz o deploy de produção todo dia 1º, às 00h de Brasília (cron em
 * vercel.json). É o que faz a home trocar de ano em 1º de janeiro, e o mês em
 * destaque e o sitemap acompanharem o calendário, sem precisar de commit — o
 * conteúdo que depende da data é gerado no build (scripts/build-context.mjs).
 *
 * Variáveis de ambiente na Vercel (só Production):
 * - DEPLOY_HOOK_URL: URL de um Deploy Hook do projeto para a branch main
 *   (Settings → Git → Deploy Hooks).
 * - CRON_SECRET: um segredo qualquer; a Vercel o envia no cabeçalho
 *   Authorization quando chama o cron, e só essas chamadas são aceitas.
 */
export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ ok: false });
  }

  const hook = process.env.DEPLOY_HOOK_URL;
  if (!hook) {
    console.error('Rebuild: DEPLOY_HOOK_URL não definida — o site não foi refeito.');
    return res.status(500).json({ ok: false, error: 'DEPLOY_HOOK_URL ausente' });
  }

  const response = await fetch(hook, { method: 'POST' });
  if (!response.ok) {
    console.error(`Rebuild: o Deploy Hook respondeu ${response.status}.`);
    return res.status(502).json({ ok: false });
  }
  return res.status(200).json({ ok: true });
}

// Configuração única dos anúncios. Daqui saem:
// - a meta de verificação `google-adsense-account` da home (scripts/home-content.mjs)
//   e das páginas mensais e jurídicas (scripts/generate-pages.mjs);
// - o /ads.txt, gerado no build (scripts/generate-pages.mjs);
// - os blocos da home (src/ads.js) e das páginas mensais (carregador inline).
//
// Passo 1 (já no cadastro do AdSense): troque publisherId pelo ID real
// (ca-pub-...). Isso basta para o Google verificar o site e ler o ads.txt.
// Passo 2 (depois da aprovação): preencha os dois slots e vire enabled: true.
// Com enabled: false nenhum script do Google é carregado, nenhum espaço é
// reservado e o aviso de cookies não aparece. Passo a passo em ADS_SETUP.md.

export const ADSENSE_PLACEHOLDER_ID = 'ca-pub-0000000000000000';

export const ADSENSE = {
  enabled: false,
  publisherId: ADSENSE_PLACEHOLDER_ID,
  slots: {
    inContent: '0000000000',
    afterInfo: '0000000000',
  },
};

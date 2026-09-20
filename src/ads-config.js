// Configuração única dos anúncios, compartilhada pela home (src/ads.js) e pelas
// páginas mensais geradas em scripts/generate-pages.mjs — as duas nunca divergem.
//
// enabled: mantenha false enquanto a conta do AdSense estiver em análise. Com
// false nenhum script é carregado e nenhum espaço é reservado na página.
// Depois da aprovação, preencha publisherId e os dois data-ad-slot e vire true.
// Passo a passo em ADS_SETUP.md.

export const ADSENSE = {
  enabled: false,
  publisherId: 'ca-pub-0000000000000000',
  slots: {
    inContent: '0000000000',
    afterInfo: '0000000000',
  },
};

/**
 * Carrega os blocos do AdSense sem pesar no carregamento inicial e sem deixar
 * buraco branco quando o anúncio não é preenchido. Também mostra o aviso de
 * cookies de publicidade (LGPD).
 *
 * Consentimento: o Google não oferece mensagem de consentimento para o Brasil
 * no painel "Privacidade e mensagens" (só para Europa e EUA), então o aviso é
 * nosso. Nenhum anúncio é pedido antes da escolha. "Aceitar" libera anúncios
 * personalizados; "Recusar" pede anúncios não personalizados
 * (requestNonPersonalizedAds = 1), como o Google orienta para a LGPD. A escolha
 * fica no navegador e pode ser revista pelo link "Opções de cookies" do rodapé.
 * Visitantes da Europa veem também a mensagem do próprio Google (ADS_SETUP.md).
 *
 * O espaço do bloco é reservado na hora da escolha (ou ao abrir a página, se a
 * escolha já existe), para o anúncio não empurrar o conteúdo quando chegar
 * (CLS). Já o adsbygoogle.js só é baixado quando o primeiro bloco se aproxima
 * da tela — mesmo padrão do lazy-load do Turnstile em src/contact-form.js.
 *
 * Este arquivo é injetado inline nas páginas mensais e jurídicas por
 * scripts/generate-pages.mjs, portanto não pode importar nada.
 */
export function initAds(config) {
  if (!config || !config.enabled || !config.publisherId) return;
  // ID de exemplo: não há conta para servir anúncios.
  if (/^ca-pub-0+$/.test(config.publisherId)) return;

  const CONSENT_KEY = '5diautil_anuncios'; // 'aceito' | 'recusado'
  // Sem preenchimento em até 4s (bloqueador de anúncios, inventário vazio), o
  // espaço reservado é devolvido ao conteúdo.
  const COLLAPSE_AFTER = 4000;

  const slots = Array.prototype.slice.call(document.querySelectorAll('.ad-slot'));
  const usable = slots.filter(function (slot) {
    return Boolean(config.slots && config.slots[slot.dataset.adSlot]);
  });

  let started = false;
  let activeChoice = null;

  function readChoice() {
    try {
      const value = window.localStorage.getItem(CONSENT_KEY);
      return value === 'aceito' || value === 'recusado' ? value : null;
    } catch (e) {
      return null;
    }
  }

  function saveChoice(value) {
    try {
      window.localStorage.setItem(CONSENT_KEY, value);
    } catch (e) {
      // sem storage: a escolha vale só para esta página
    }
  }

  function collapse(slot) {
    slot.classList.add('ad-slot--empty');
  }

  function mount(slot) {
    const ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.display = 'block';
    ins.dataset.adClient = config.publisherId;
    ins.dataset.adSlot = config.slots[slot.dataset.adSlot];
    ins.dataset.adFormat = 'auto';
    ins.dataset.fullWidthResponsive = 'true';
    slot.appendChild(ins);

    if ('MutationObserver' in window) {
      const watcher = new MutationObserver(function () {
        const status = ins.dataset.adStatus;
        if (!status) return;
        if (status === 'unfilled') collapse(slot);
        watcher.disconnect();
      });
      watcher.observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
    }

    window.setTimeout(function () {
      if (!ins.dataset.adStatus || ins.offsetHeight === 0) collapse(slot);
    }, COLLAPSE_AFTER);

    (window.adsbygoogle = window.adsbygoogle || []).push({});
  }

  function start() {
    if (started) return;
    started = true;
    const script = document.createElement('script');
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + config.publisherId;
    script.async = true;
    script.crossOrigin = 'anonymous';
    document.head.appendChild(script);
    usable.forEach(mount);
  }

  function enableAds(choice) {
    activeChoice = choice;
    if (!usable.length) return;
    window.adsbygoogle = window.adsbygoogle || [];
    // Tem de vir antes do primeiro push({}).
    window.adsbygoogle.requestNonPersonalizedAds = choice === 'aceito' ? 0 : 1;

    usable.forEach(function (slot) {
      slot.classList.add('ad-slot--on');
    });

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        function (entries) {
          if (entries.some(function (entry) { return entry.isIntersecting; })) {
            start();
            observer.disconnect();
          }
        },
        { rootMargin: '600px 0px' }
      );
      usable.forEach(function (slot) { observer.observe(slot); });
    } else {
      start();
    }
  }

  // ===== Aviso de cookies =====

  function addStyles() {
    const style = document.createElement('style');
    style.textContent =
      '.cookie-notice{position:fixed;left:0;right:0;bottom:0;z-index:50;background:#fff;border-top:3px solid var(--verde-800,#0b5d3f);box-shadow:0 -4px 16px rgba(15,40,30,.12);padding:1rem}' +
      '.cookie-notice-inner{max-width:34rem;margin:0 auto}' +
      '.cookie-notice p{margin:0 0 .8rem;font-size:.98rem;line-height:1.45;color:var(--tinta,#1e2a24)}' +
      '.cookie-notice a{color:var(--verde-700,#0e6e4b);font-weight:700}' +
      '.cookie-actions{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}' +
      '.cookie-actions button{min-height:52px;border-radius:12px;border:1.5px solid var(--verde-800,#0b5d3f);background:#fff;color:var(--verde-800,#0b5d3f);font:inherit;font-size:1.05rem;font-weight:700;cursor:pointer}' +
      '.cookie-actions button:hover{background:var(--verde-claro,#eaf3ee)}' +
      '.footer-cookies{background:none;border:0;padding:0;font:inherit;color:var(--verde-700,#0e6e4b);font-weight:700;cursor:pointer}' +
      '.footer-cookies:hover{text-decoration:underline}';
    document.head.appendChild(style);
  }

  let notice = null;

  function hideNotice() {
    if (!notice) return;
    notice.remove();
    notice = null;
    document.body.style.paddingBottom = '';
  }

  function showNotice() {
    if (notice) return;
    notice = document.createElement('section');
    notice.className = 'cookie-notice';
    notice.setAttribute('aria-label', 'Aviso de cookies');
    // "Aceitar" e "Recusar" com o mesmo peso visual, como a ANPD orienta.
    notice.innerHTML =
      '<div class="cookie-notice-inner">' +
      '<p>Este site mostra anúncios do Google. Você aceita o uso de cookies para que os anúncios sigam os seus interesses? ' +
      'Se recusar, os anúncios continuam aparecendo, mas sem personalização. <a href="/privacidade/">Política de privacidade</a></p>' +
      '<div class="cookie-actions">' +
      '<button type="button" data-escolha="aceito">Aceitar</button>' +
      '<button type="button" data-escolha="recusado">Recusar</button>' +
      '</div></div>';
    notice.addEventListener('click', function (event) {
      const button = event.target.closest('button[data-escolha]');
      if (button) choose(button.dataset.escolha);
    });
    document.body.appendChild(notice);
    // O aviso fica por cima do fim da página: abre espaço para o rodapé.
    document.body.style.paddingBottom = notice.offsetHeight + 'px';
  }

  function choose(choice) {
    saveChoice(choice);
    hideNotice();
    if (!activeChoice) {
      enableAds(choice);
    } else if (activeChoice !== choice) {
      // Anúncios já pedidos com a escolha anterior: recarrega para valer a nova.
      if (started) window.location.reload();
      else enableAds(choice);
    }
  }

  function addFooterLink() {
    const footer = document.querySelector('.footer');
    if (!footer) return;
    const link = document.createElement('button');
    link.type = 'button';
    link.className = 'footer-cookies';
    link.textContent = 'Opções de cookies';
    link.addEventListener('click', showNotice);
    footer.appendChild(document.createTextNode(' · '));
    footer.appendChild(link);
  }

  addStyles();
  addFooterLink();
  const saved = readChoice();
  if (saved) enableAds(saved);
  else if (usable.length) showNotice();
}

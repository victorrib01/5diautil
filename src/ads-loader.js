/**
 * Carrega os blocos do AdSense sem pesar no carregamento inicial e sem deixar
 * buraco branco quando o anúncio não é preenchido.
 *
 * O espaço é reservado assim que o script roda, para o anúncio não empurrar o
 * conteúdo quando chegar (CLS). Já o adsbygoogle.js só é baixado quando o
 * primeiro bloco se aproxima da tela — mesmo padrão do lazy-load do Turnstile
 * em src/contact-form.js.
 *
 * Este arquivo é injetado inline nas páginas mensais por
 * scripts/generate-pages.mjs, portanto não pode importar nada.
 */
export function initAds(config) {
  if (!config || !config.enabled || !config.publisherId) return;

  const slots = Array.prototype.slice.call(document.querySelectorAll('.ad-slot'));
  const usable = slots.filter(function (slot) {
    return Boolean(config.slots && config.slots[slot.dataset.adSlot]);
  });
  if (!usable.length) return;

  // Sem preenchimento em até 4s (bloqueador de anúncios, inventário vazio), o
  // espaço reservado é devolvido ao conteúdo.
  const COLLAPSE_AFTER = 4000;
  let started = false;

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

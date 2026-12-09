// Standalone pages do not load the catalogue's conversion tracker.
// Capture only fixed placement metadata, never link text, URLs or order details.
(() => {
  const pages = {
    '/dearly': 'dearly', '/dearly/': 'dearly', '/dearly.html': 'dearly',
    '/blog': 'blog', '/blog/': 'blog', '/blog/index.html': 'blog',
    '/privacy-policy': 'privacy_policy', '/privacy-policy.html': 'privacy_policy',
    '/terms': 'terms', '/terms.html': 'terms',
    '/refund-and-editing-policy': 'refund_policy', '/refund-and-editing-policy.html': 'refund_policy',
    '/thank-you': 'thank_you', '/thank-you.html': 'thank_you',
    '/designs': 'designs', '/designs.html': 'designs'
  };
  // Ad landing pages share one alias each, with or without the .html suffix.
  for (const slug of ['nikah-invitation', 'nri-wedding-invitation', 'south-indian-wedding-invitation',
    'whatsapp-wedding-invitation', 'wedding-invitation-website']) {
    pages['/' + slug] = pages['/' + slug + '.html'] = slug.replace(/-/g, '_');
  }
  // Blog posts report one fixed alias, never their own path.
  const pageFor = pathname => pages[pathname] || (/^\/blog\/[a-z0-9-]+(?:\.html)?$/.test(pathname) ? 'blog_post' : undefined);
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    try {
      if (new URL(link.href).hostname !== 'wa.me') return;
      if (['localhost', '127.0.0.1', '::1', '[::1]'].includes(window.location.hostname)) return;
      const page = pageFor(window.location.pathname);
      if (!page) return;
      const isPostPayment = link.id === 'ty-wa-btn';
      const placement = isPostPayment ? 'order_summary'
        : link.closest('header') ? 'header'
        : link.closest('footer') ? 'footer'
        : link.classList.contains('floating-wa') ? 'floating_button' : 'page_link';
      if (!isPostPayment) {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event: 'whatsapp_click' });
        // Same Meta event the catalogue sends for a pre-sales WhatsApp enquiry.
        if (typeof window.fbq === 'function') window.fbq('track', 'Contact', { content_name: 'WhatsApp Enquiry' });
      }
      window.posthog?.capture(isPostPayment ? 'post_payment_whatsapp' : 'whatsapp_cta_clicked', {
        source_event: isPostPayment ? 'post_payment_whatsapp' : 'whatsapp_click', destination: 'whatsapp',
        cta_location: `${page}_${placement}`
      });
    } catch (_) {
      // Analytics must never prevent WhatsApp navigation.
    }
  }, { passive: true });
})();

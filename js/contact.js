(() => {
  const page = document.querySelector('link[rel="canonical"]').href;
  const source = page.split('/').pop().replace('.html', '') || 'home';

  // Use fixed labels only. Never copy fields, URL parameters or server messages.
  function track(event, position, route, extra = {}) {
    try {
      window.gtag?.('event', event, {
        page_location: page,
        contact_page: source,
        contact_position: position,
        contact_route: route,
        ...extra
      });
    } catch {
      // Analytics must never interrupt navigation or submission.
    }
  }

  document.querySelectorAll('a[href="#contact"], a[href="/#contact"]').forEach(link => {
    link.addEventListener('click', () => {
      const position = link.closest('.introduction') ? 'introduction'
        : link.closest('.service') ? 'service'
        : source === 'price' ? 'price' : 'work_detail';
      track('contact_click', position, source === 'home' ? 'anchor' : 'cross_page');
    });
  });

  const form = document.querySelector('form.contact-form');
  if (!form) return;
  const button = form.querySelector('button[type="submit"]');
  let started = false;
  let pending = false;
  const report = (event, extra) => track(event, 'contact', 'form', extra);

  // Distinguish actual input from GA4's automatic form_start interaction.
  form.addEventListener('input', event => {
    if (started || !event.target.matches('input,textarea') || !event.target.value.trim()) return;
    started = true;
    report('contact_input_start');
  });

  // Leave the native POST intact when the browser cannot read the response.
  if (!window.fetch || !window.FormData || !window.AbortController) return;
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.hidden = true;
  form.append(status);

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending) return;
    pending = true;
    button.disabled = true;
    const fields = form.querySelectorAll('input, textarea');
    fields.forEach(field => { field.readOnly = true; });
    status.hidden = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    let reason = 'network';
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form),
        signal: controller.signal,
        redirect: 'error'
      });
      if (!response.ok) {
        reason = response.status === 429 ? 'rate_limit' : 'http_error';
        throw new Error();
      }
      reason = 'unconfirmed';
      if (!response.headers.get('content-type')?.includes('application/json')) throw new Error();
      const result = await response.json();
      if (result?.ok !== true || (result.errors && result.errors.length !== 0) || result.error) throw new Error();
      report('generate_lead');
      form.reset();
      started = false;
      status.textContent = 'お問い合わせを受け付けました。ありがとうございます。';
    } catch {
      if (controller.signal.aborted) reason = 'timeout';
      report('contact_submit_error', { error_type: reason });
      status.textContent = reason === 'rate_limit'
        ? '時間をおいてから再度お試しください。'
        : '送信を確認できませんでした。入力内容と通信状況をご確認ください。';
    } finally {
      clearTimeout(timer);
      pending = false;
      fields.forEach(field => { field.readOnly = false; });
      button.disabled = false;
      status.hidden = false;
    }
  });
})();

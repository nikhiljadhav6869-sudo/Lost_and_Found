const button = document.querySelector('[data-topic]');
const statusLine = document.querySelector('#contact-status');
button.addEventListener('click', async () => {
  button.disabled = true;
  statusLine.textContent = 'Sending your request…';
  try {
    const response = await fetch('/api/operator-contact', {
      method: 'POST', credentials: 'same-origin', cache: 'no-store', redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: button.dataset.topic })
    });
    if (response.ok && (await response.json()).ok) {
      statusLine.textContent = 'Request sent. Look for a reply at your verified email address.';
      return;
    }
    if (response.status === 401 || response.status === 403) {
      statusLine.textContent = 'Sign in with your verified account in the app, then return here.';
    } else if (response.status === 429) {
      statusLine.textContent = 'Request limit reached. Please try again later.';
    } else throw new Error();
  } catch {
    statusLine.textContent = 'We could not confirm delivery. Please try again later.';
  }
  button.disabled = false;
});

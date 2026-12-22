const address = ['nagarjun.sathyanarayana', 'proton.me'].join('@');
const form = document.getElementById('call');
const copy = document.getElementById('copy');

form.addEventListener('submit', event => {
  event.preventDefault();
  const lines = [...form.querySelectorAll('[name]')]
    .filter(field => field.value.trim())
    .map(field => `${field.dataset.label}: ${field.value.trim()}`);
  const subject = `${form.dataset.subject}: ${form.elements.role.value.trim()}, ${form.elements.company.value.trim()}`;
  location.href = `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\r\n'))}`;
  document.getElementById('sent').textContent = `${form.dataset.sent} ${address}`;
});

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(address);
    copy.textContent = copy.dataset.done;
  } catch {
    copy.textContent = address;
  }
});

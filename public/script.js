let guestCount = 1;

function cpfMask(input) {
  let v = input.value.replace(/\D/g, '').slice(0, 11);
  if (v.length > 9) v = v.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4');
  else if (v.length > 6) v = v.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
  else if (v.length > 3) v = v.replace(/(\d{3})(\d{1,3})/, '$1.$2');
  input.value = v;
}

function createGuestBlock(index) {
  const div = document.createElement('div');
  div.className = 'guest-block';
  div.dataset.index = index;
  div.innerHTML = `
    <div class="guest-header">
      <span class="guest-icon">🌻</span>
      <span class="guest-label">Acompanhante ${index}</span>
      <button type="button" class="remove-guest" onclick="removeGuest(this)" title="Remover">✕</button>
    </div>
    <div class="field-group">
      <label for="nome-${index}">Nome completo <span class="required">*</span></label>
      <input type="text" id="nome-${index}" name="nome-${index}" placeholder="Digite o nome completo" required />
    </div>
    <div class="field-group">
      <label for="cpf-${index}">CPF <span class="required">*</span></label>
      <input type="text" id="cpf-${index}" name="cpf-${index}" placeholder="000.000.000-00" maxlength="14" inputmode="numeric" required />
    </div>
  `;
  div.querySelector(`#cpf-${index}`).addEventListener('input', function () { cpfMask(this); });
  return div;
}

document.getElementById('cpf-0').addEventListener('input', function () { cpfMask(this); });

document.getElementById('add-guest-btn').addEventListener('click', () => {
  guestCount++;
  const container = document.getElementById('guests-container');
  container.appendChild(createGuestBlock(guestCount));
});

function removeGuest(btn) {
  btn.closest('.guest-block').remove();
}

function validateCPF(cpf) {
  const digits = cpf.replace(/\D/g, '');
  if (digits.length !== 11) return false;
  if (/^(\d)\1+$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(digits[i]) * (10 - i);
  let r = (sum * 10) % 11;
  if (r === 10 || r === 11) r = 0;
  if (r !== parseInt(digits[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(digits[i]) * (11 - i);
  r = (sum * 10) % 11;
  if (r === 10 || r === 11) r = 0;
  return r === parseInt(digits[10]);
}

function clearErrors(block) {
  block.querySelectorAll('.error-msg').forEach(e => e.remove());
  block.querySelectorAll('.error').forEach(e => e.classList.remove('error'));
}

function showError(input, msg) {
  input.classList.add('error');
  const p = document.createElement('p');
  p.className = 'error-msg';
  p.textContent = msg;
  input.parentNode.appendChild(p);
}

document.getElementById('rsvp-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const blocks = document.querySelectorAll('.guest-block');
  let valid = true;
  const convidados = [];

  blocks.forEach(block => {
    clearErrors(block);
    const idx = block.dataset.index;
    const nomeInput = block.querySelector(`[id^="nome-"]`);
    const cpfInput = block.querySelector(`[id^="cpf-"]`);

    const nome = nomeInput.value.trim();
    const cpf = cpfInput.value.trim();

    if (!nome) {
      showError(nomeInput, 'Por favor, informe o nome completo.');
      valid = false;
    }
    if (!cpf) {
      showError(cpfInput, 'Por favor, informe o CPF.');
      valid = false;
    } else if (!validateCPF(cpf)) {
      showError(cpfInput, 'CPF inválido. Verifique os dados.');
      valid = false;
    }

    if (nome && cpf && validateCPF(cpf)) {
      convidados.push({ nome, cpf });
    }
  });

  if (!valid) return;

  const btn = document.getElementById('submit-btn');
  btn.disabled = true;
  btn.textContent = '⏳ Enviando...';

  try {
    const res = await fetch('/api/confirmar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ convidados }),
    });

    const data = await res.json();

    if (data.success) {
      document.querySelector('header.hero').classList.add('hidden');
      document.getElementById('rsvp-form').closest('.card').classList.add('hidden');
      const successCard = document.getElementById('success-card');
      document.getElementById('success-name').textContent = convidados[0].nome.split(' ')[0];
      successCard.classList.remove('hidden');
      successCard.scrollIntoView({ behavior: 'smooth' });
    } else {
      alert('Erro: ' + (data.error || 'Tente novamente.'));
      btn.disabled = false;
      btn.textContent = '🎉 Confirmar presença';
    }
  } catch {
    alert('Erro de conexão. Verifique sua internet e tente novamente.');
    btn.disabled = false;
    btn.textContent = '🎉 Confirmar presença';
  }
});

function resetForm() {
  document.getElementById('success-card').classList.add('hidden');
  document.querySelector('header.hero').classList.remove('hidden');
  document.getElementById('rsvp-form').closest('.card').classList.remove('hidden');
  document.getElementById('rsvp-form').reset();
  document.querySelectorAll('.guest-block:not([data-index="0"])').forEach(b => b.remove());
  guestCount = 1;
  document.getElementById('submit-btn').disabled = false;
  document.getElementById('submit-btn').textContent = '🎉 Confirmar presença';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

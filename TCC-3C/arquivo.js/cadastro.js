// ============================================================================
// CADASTRO DA ESSÊNCIA BALI
// 1. Valida nome, e-mail e tamanho mínimo da senha.
// 2. Gera um "salt" aleatório e cria um hash PBKDF2 da senha.
// 3. Cria o perfil no armazenamento local e inicia uma sessão.
// O texto original da senha não é armazenado.
// Em produção, esta etapa deve usar Supabase Auth ou outro backend seguro.
// ============================================================================

async function hashPassword(password, salt) {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations: 100000, hash: 'SHA-256' }, keyMaterial, 256);
    return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('');
}

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('registerForm');
    const status = document.getElementById('registerStatus');

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();
        const name = form.registerName.value.trim();
        const email = form.registerEmail.value.trim().toLowerCase();
        const password = form.registerPassword.value;
        if (name.length < 2 || password.length < 6) {
            status.textContent = 'Use um nome válido e uma senha com pelo menos 6 caracteres.';
            status.dataset.error = 'true';
            return;
        }

        const users = JSON.parse(localStorage.getItem('aurora_users') || '[]');
        if (users.some((user) => user.email === email)) {
            status.textContent = 'Este e-mail já possui cadastro.';
            status.dataset.error = 'true';
            return;
        }

        const salt = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
        const passwordHash = await hashPassword(password, salt);
        const user = {
            id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
            name,
            email,
            passwordSalt: salt,
            passwordHash,
            createdAt: new Date().toISOString()
        };
        users.push(user);
        localStorage.setItem('aurora_users', JSON.stringify(users));
        localStorage.setItem('aurora_session', JSON.stringify({ id: user.id, name, email }));
        window.location.href = 'dashboard.html';
    });
});

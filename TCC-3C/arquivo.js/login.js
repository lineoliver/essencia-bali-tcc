/* ===================================================
   LOGIN.JS - Essência Bali
   Controle do formulário de login e redirecionamento para cadastro
   =================================================== */

// ============================================================================
// LOGIN DA ESSÊNCIA BALI
// loginForm recebe nome/e-mail e senha.
// registerLink envia o usuário para cadastro.
// forgotPassword inicia o fluxo visual de recuperação.
// loginStatus mostra mensagens sem recarregar a página.
// A senha digitada recebe o mesmo processo criptográfico do cadastro.
// ============================================================================

async function hashPassword(password, salt) {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations: 100000, hash: 'SHA-256' }, keyMaterial, 256);
    return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('');
}

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const registerLink = document.getElementById('registerLink');
    const forgotPassword = document.getElementById('forgotPassword');
    const status = document.getElementById('loginStatus');

    const showStatus = (message, error = false) => {
        if (status) {
            status.textContent = message;
            status.dataset.error = error ? 'true' : 'false';
        }
    };

    if (loginForm) loginForm.onsubmit = async (event) => {
        event.preventDefault();
        const username = loginForm.username.value.trim();
        const password = loginForm.password.value;
        if (!username || !password) {
            showStatus('Preencha todos os campos para continuar.', true);
            return;
        }

        const users = JSON.parse(localStorage.getItem('aurora_users') || '[]');
        const user = users.find((item) => item.email === username.toLowerCase() || item.name === username);
        if (!user) {
            showStatus('Usuário não encontrado. Crie seu cadastro primeiro.', true);
            return;
        }

        const passwordMatches = user.passwordSalt
            ? await hashPassword(password, user.passwordSalt) === user.passwordHash
            : btoa(password) === user.passwordHash;
        if (!passwordMatches) {
            showStatus('A senha informada não confere.', true);
            return;
        }

        localStorage.setItem('aurora_session', JSON.stringify({ id: user.id, name: user.name, email: user.email }));
        window.location.href = 'dashboard.html';
    };

    registerLink?.addEventListener('click', (event) => {
        event.preventDefault();
        window.location.href = 'cadastro.html';
    });

    forgotPassword?.addEventListener('click', () => {
        const email = prompt('Informe seu e-mail para solicitar a recuperação:');
        if (email?.includes('@')) showStatus('Solicitação registrada. Configure o provedor de e-mail para envio seguro.');
        else if (email) showStatus('Informe um e-mail válido.', true);
    });
});

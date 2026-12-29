/* ===================================================
   LOADER.JS - Essência Bali
   Controle da animação de carregamento
   e redirecionamento para a próxima tela
   =================================================== */

/* ============================================================================
CARREGAMENTO DA ESSÊNCIA BALI
ANIMATION_DURATION define o tempo antes da transição.
.loader-container recebe "leaving" para executar o desvanecimento.
Após o fade, o navegador abre o destino salvo ou login.html.
A tecla Enter permite encerrar o carregamento antecipadamente.
============================================================================ */

document.addEventListener('DOMContentLoaded', () => {
    const ANIMATION_DURATION = 9000;
    let redirectTimer;
    let isLeaving = false;

    const redirectToLogin = () => {
        if (isLeaving) return;
        isLeaving = true;
        const loader = document.querySelector('.loader-container');
        if (loader) loader.classList.add('leaving');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 700);
    };

    redirectTimer = setTimeout(redirectToLogin, ANIMATION_DURATION);
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && !event.repeat) {
            clearTimeout(redirectTimer);
            redirectToLogin();
        }
    });
});

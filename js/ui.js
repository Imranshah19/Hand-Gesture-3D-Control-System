import { resetCube } from './scene.js';

export function setupUI() {
    const btn = document.getElementById('resetBtn');
    if (!btn) return;

    btn.addEventListener('click', () => {
        resetCube();

        const status = document.getElementById('status');
        if (status) {
            status.classList.remove('hidden');
            status.textContent = 'Reset!';
            setTimeout(() => status.classList.add('hidden'), 1500);
        }

        btn.textContent = 'Done';
        setTimeout(() => { btn.textContent = '↺ Reset'; }, 800);
    });
}

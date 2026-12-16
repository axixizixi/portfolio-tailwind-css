// Menu HP
const hamburger = document.querySelector('#hamburger');
const navMenu = document.querySelector('#nav-menu');

const setMenu = (open) => {
    navMenu.classList.toggle('hidden', !open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
};

hamburger.addEventListener('click', () => setMenu(navMenu.classList.contains('hidden')));
navMenu.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && hamburger.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        hamburger.focus();
    }
});

// Form kontak: buka aplikasi email dengan pesan yang sudah terisi
document.querySelector('#contact-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const subject = encodeURIComponent(`Pesan dari ${data.get('name')}`);
    const body = encodeURIComponent(data.get('message'));
    window.location.href = `mailto:bhanuazizi0407@gmail.com?subject=${subject}&body=${body}`;
});

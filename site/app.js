const menu = document.getElementById('menu');
const menuButton = document.querySelector('.menu-button');
const menuClose = document.querySelector('[data-menu-close]');

menuButton?.addEventListener('click', () => menu?.showModal());
menuClose?.addEventListener('click', () => menu?.close());
menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => menu.close()));
menu?.addEventListener('click', (event) => {
  if (event.target === menu) menu.close();
});

const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCaption = document.getElementById('lightbox-caption');
const lightboxClose = document.querySelector('[data-lightbox-close]');
let lastShot = null;

document.querySelectorAll('[data-full]').forEach((button) => {
  button.addEventListener('click', () => {
    lastShot = button;
    lightboxImg.src = button.dataset.full;
    lightboxImg.alt = button.querySelector('img')?.alt ?? '';
    lightboxCaption.textContent = button.dataset.caption ?? '';
    lightbox.showModal();
  });
});

const closeLightbox = () => lightbox.close();
lightboxClose?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox) closeLightbox();
});
lightbox?.addEventListener('close', () => {
  lastShot?.focus();
  lastShot = null;
});

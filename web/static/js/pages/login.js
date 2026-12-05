const toggle = document.querySelector('#toggle-password');
const password = document.querySelector('#password');
if (toggle && password) {
  toggle.addEventListener('click', () => {
    const visible = password.type === 'text';
    password.type = visible ? 'password' : 'text';
    toggle.textContent = visible ? 'Tampilkan' : 'Sembunyikan';
    toggle.setAttribute('aria-pressed', String(!visible));
  });
}

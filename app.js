/* =========================
   EcoMarket - app.js
   Carrito avanzado + Auth local + WhatsApp
   ========================= */

/* ---------- UTILIDADES ---------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

/* ---------- ESTADO ---------- */
let cart = JSON.parse(localStorage.getItem('ecom_cart')) || [];
let users = JSON.parse(localStorage.getItem('ecom_users')) || []; // array de {name,email,pass}
let currentUser = JSON.parse(localStorage.getItem('ecom_user')) || null;

/* ---------- SELECTORES ---------- */
const cartCountEl = $('#cart-count');
const cartItemsEl = $('#cart-items');
const cartTotalEl = $('#cart-total');
const clearCartBtn = $('#clear-cart');
const checkoutWhatsappBtn = $('#checkout-whatsapp');

const authModal = new bootstrap.Modal($('#authModal'));

/* ---------- RENDER / HELPER ---------- */
function saveCart(){
  localStorage.setItem('ecom_cart', JSON.stringify(cart));
  renderCart();
  updateCartCount();
}

function updateCartCount(){
  cartCountEl.textContent = cart.reduce((s,item)=> s + item.qty, 0);
}

function renderCart(){
  cartItemsEl.innerHTML = '';
  if(cart.length === 0){
    cartItemsEl.innerHTML = `<p class="text-center text-muted">Tu carrito está vacío.</p>`;
    cartTotalEl.textContent = '0.00';
    return;
  }

  let total = 0;
  cart.forEach((p, index) => {
    total += p.price * p.qty;

    const item = document.createElement('div');
    item.className = 'd-flex justify-content-between align-items-center border p-2 mb-2';
    item.innerHTML = `
      <div class="d-flex align-items-center">
        <img src="${p.img}" alt="${p.name}" class="me-3">
        <div>
          <h6 class="mb-0">${p.name}</h6>
          <small>S/ ${p.price.toFixed(2)}</small>
        </div>
      </div>

      <div class="d-flex align-items-center gap-2">
        <div class="input-group input-group-sm" style="width:110px;">
          <button class="btn btn-outline-secondary btn-decrease" data-index="${index}">-</button>
          <input type="text" class="form-control text-center qty-field" value="${p.qty}" data-index="${index}">
          <button class="btn btn-outline-secondary btn-increase" data-index="${index}">+</button>
        </div>

        <button class="btn btn-danger btn-sm remove-item" data-index="${index}">
          <i class="bi bi-trash"></i>
        </button>
      </div>
    `;

    cartItemsEl.appendChild(item);
  });

  cartTotalEl.textContent = total.toFixed(2);

  // attach events
  $$( '.btn-increase' ).forEach(btn => btn.onclick = () => changeQty(btn.dataset.index, 1));
  $$( '.btn-decrease' ).forEach(btn => btn.onclick = () => changeQty(btn.dataset.index, -1));
  $$( '.remove-item' ).forEach(btn => btn.onclick = () => removeItem(btn.dataset.index));
  $$( '.qty-field' ).forEach(input => {
    input.onchange = () => {
      const idx = input.dataset.index;
      let v = parseInt(input.value) || 1;
      if(v < 1) v = 1;
      cart[idx].qty = v;
      saveCart();
    };
  });
}

/* ---------- CART ACTIONS ---------- */
function addToCart(product){
  // product = {id,name,price,img}
  const existing = cart.find(p => p.id === product.id);
  if(existing){
    existing.qty += 1;
  } else {
    cart.push({...product, qty:1});
  }
  saveCart();
  // toast
  showToast(`${product.name} agregado al carrito`);
}

function changeQty(index, delta){
  index = parseInt(index);
  if(cart[index]){
    cart[index].qty += delta;
    if(cart[index].qty < 1) cart[index].qty = 1;
    saveCart();
  }
}

function removeItem(index){
  cart.splice(index,1);
  saveCart();
}

clearCartBtn?.addEventListener('click', ()=>{
  if(confirm('¿Vaciar carrito?')){
    cart = [];
    saveCart();
  }
});

/* ---------- WHATSAPP CHECKOUT ---------- */
checkoutWhatsappBtn?.addEventListener('click', () => {
  if(cart.length === 0){
    alert('El carrito está vacío.');
    return;
  }
  // Pedir datos básicos
  const nombre = currentUser?.name || prompt('Nombre para el pedido:');
  if(!nombre) return;
  const direccion = prompt('Dirección de entrega (breve):');
  if(!direccion) return;

  let message = `Hola EcoMarket, soy *${nombre}*.\nQuiero hacer el siguiente pedido:\n\n`;
  cart.forEach(p => {
    message += `- ${p.name} x ${p.qty}  S/ ${(p.price * p.qty).toFixed(2)}\n`;
  });
  message += `\nTotal: S/ ${cart.reduce((s,p)=> s + p.price * p.qty, 0).toFixed(2)}\nDirección: ${direccion}\nGracias.`;

  // Cambia el número por el de la tienda (ejemplo Perú)
  const phone = '51999999999'; // <<< reemplaza por tu número con código país (ej: 51...)
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank');
});

/* ---------- PRODUCT ADD BUTTONS ---------- */
$$('.add-to-cart').forEach(btn => {
  btn.addEventListener('click', () => {
    const prod = {
      id: btn.dataset.id,
      name: btn.dataset.name,
      price: parseFloat(btn.dataset.price),
      img: btn.dataset.img
    };
    addToCart(prod);
  });
});

/* ---------- BOTONES WHATSAPP POR PRODUCTO (envío rápido de 1 unidad) ---------- */
$$('.btn-whatsapp').forEach(btn => {
  btn.addEventListener('click', () => {
    const name = btn.dataset.name;
    const price = btn.dataset.price;
    const phone = '51999999999'; // Reemplaza
    const msg = `Hola EcoMarket, quiero 1 unidad de ${name} - S/ ${price}.`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
  });
});

/* ---------- AUTH (LOCAL STORAGE SIMPLE) ---------- */
const loginForm = $('#login-form');
const registerForm = $('#register-form');
const showRegisterBtn = $('#show-register');
const showLoginBtn = $('#show-login');
const authTitle = $('#authTitle');
const userNameBtn = $('#user-name');

function updateUIAuth(){
  if(currentUser){
    userNameBtn.textContent = currentUser.name;
    $('#btn-login').classList.remove('btn-outline-success');
    $('#btn-login').classList.add('btn-success');
  } else {
    userNameBtn.textContent = 'Iniciar';
    $('#btn-login').classList.remove('btn-success');
    $('#btn-login').classList.add('btn-outline-success');
  }
}
updateUIAuth();

// show register
showRegisterBtn?.addEventListener('click', ()=> {
  loginForm.classList.add('d-none');
  registerForm.classList.remove('d-none');
  authTitle.textContent = 'Crear Cuenta';
});

// show login
showLoginBtn?.addEventListener('click', ()=> {
  registerForm.classList.add('d-none');
  loginForm.classList.remove('d-none');
  authTitle.textContent = 'Iniciar Sesión';
});

// register submit
registerForm?.addEventListener('submit', (e)=>{
  e.preventDefault();
  const name = $('#reg-name').value.trim();
  const email = $('#reg-email').value.trim().toLowerCase();
  const pass = $('#reg-pass').value;

  if(users.find(u => u.email === email)){
    alert('Ya existe una cuenta con ese correo.');
    return;
  }
  const user = { name, email, pass };
  users.push(user);
  localStorage.setItem('ecom_users', JSON.stringify(users));
  currentUser = { name, email };
  localStorage.setItem('ecom_user', JSON.stringify(currentUser));
  updateUIAuth();
  authModal.hide();
  alert('Cuenta creada ✅');
});

// login submit
loginForm?.addEventListener('submit', (e)=>{
  e.preventDefault();
  const email = $('#login-email').value.trim().toLowerCase();
  const pass = $('#login-pass').value;

  const user = users.find(u => u.email === email && u.pass === pass);
  if(!user){
    alert('Credenciales incorrectas.');
    return;
  }
  currentUser = { name: user.name, email: user.email };
  localStorage.setItem('ecom_user', JSON.stringify(currentUser));
  updateUIAuth();
  authModal.hide();
  alert('Bienvenido/a ' + user.name);
});

/* ---------- TOAST SIMPLE ---------- */
function showToast(text){
  // pequeño toast usando alert por compatibilidad mínima
  // Si quieres, puedo añadir un toast Bootstrap más elegante.
  const toastDiv = document.createElement('div');
  toastDiv.className = 'position-fixed bottom-0 end-0 p-3';
  toastDiv.style.zIndex = 9999;
  toastDiv.innerHTML = `<div class="toast show"><div class="toast-body">${text}</div></div>`;
  document.body.appendChild(toastDiv);
  setTimeout(()=> toastDiv.remove(), 1800);
}

/* ---------- INICIALIZACION ---------- */
saveCart();
updateCartCount();
renderCart();

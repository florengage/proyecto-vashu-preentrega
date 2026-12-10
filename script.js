const CLAVE = "carrito";
const dinero = n => "$" + Number(n).toLocaleString("es-AR");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let productos = [];
let carrito = leerCarrito();


function leerCarrito() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE));
    if (!Array.isArray(datos)) return [];
    return datos
      .map(p => ({
        id: String(p.id),
        nombre: String(p.nombre),
        precio: Number(p.precio),
        cantidad: Math.floor(Number(p.cantidad)) || 1
      }))
      .filter(p => p.precio >= 0 && p.cantidad > 0);
  } catch {
    return [];
  }
}

function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(carrito)); } catch {}
  render();
}

const total = () => carrito.reduce((suma, p) => suma + p.precio * p.cantidad, 0);
const unidades = () => carrito.reduce((suma, p) => suma + p.cantidad, 0);

function agregar(id) {
  const prod = productos.find(p => p.id === id);
  if (!prod) return;
  const item = carrito.find(p => p.id === id);
  if (item) item.cantidad++;
  else carrito.push({ id: prod.id, nombre: prod.nombre, precio: prod.precio, cantidad: 1 });
  guardar();
}

function cambiarCantidad(id, delta) {
  const item = carrito.find(p => p.id === id);
  if (!item) return;
  item.cantidad += delta;
  if (item.cantidad <= 0) carrito = carrito.filter(p => p.id !== id);
  guardar();
}

function eliminar(id) {
  carrito = carrito.filter(p => p.id !== id);
  guardar();
}

function vaciar() {
  carrito = [];
  guardar();
}

function render() {
  const contador = document.getElementById("contador-carrito");
  if (contador) {
    const n = unidades();
    contador.textContent = n;
    contador.hidden = n === 0;
  }

  const lista = document.getElementById("lista-carrito");
  if (!lista) return;

  lista.innerHTML = carrito.map(p => `
    <li class="item-carrito">
      <div class="item-info">
        <h3 class="item-nombre">${esc(p.nombre)}</h3>
        <span class="item-precio">${dinero(p.precio)} c/u</span>
      </div>
      <div class="item-cantidad">
        <button type="button" class="cant-btn" data-accion="restar" data-id="${esc(p.id)}" aria-label="Quitar una unidad de ${esc(p.nombre)}">−</button>
        <span>${p.cantidad}</span>
        <button type="button" class="cant-btn" data-accion="sumar" data-id="${esc(p.id)}" aria-label="Agregar una unidad de ${esc(p.nombre)}">+</button>
      </div>
      <span class="item-subtotal">${dinero(p.precio * p.cantidad)}</span>
      <button type="button" class="item-eliminar" data-accion="eliminar" data-id="${esc(p.id)}">Eliminar</button>
    </li>`).join("");

  document.getElementById("carrito-vacio").hidden = carrito.length > 0;
  document.getElementById("carrito-resumen").hidden = carrito.length === 0;
  document.getElementById("total-carrito").textContent = dinero(total());
}


async function cargarProductos() {
  const cont = document.getElementById("productos-container");
  try {
    const respuesta = await fetch("productos.json");
    if (!respuesta.ok) throw new Error(respuesta.status);
    productos = await respuesta.json();
    mostrarProductos("Todo");
  } catch (error) {
    cont.innerHTML = '<p class="catalogo-estado">No pudimos cargar los productos. </p>';
  }
}

function mostrarProductos(categoria) {
  const cont = document.getElementById("productos-container");
  const lista = categoria === "Todo" ? productos : productos.filter(p => p.categoria === categoria);
  cont.innerHTML = lista.map(p => `
    <article class="producto-card">
      <div class="producto-imagen">
        <img src="${esc(p.imagen)}" alt="${esc(p.alt || p.nombre)}" loading="lazy">
      </div>
      <div class="producto-info">
        <p class="producto-categoria">${esc(p.categoria)}</p>
        <h3 class="producto-nombre">${esc(p.nombre)}</h3>
        <div class="producto-pie">
          <span class="producto-precio">${dinero(p.precio)}</span>
          <button type="button" class="producto-boton btn-agregar" data-id="${esc(p.id)}">Agregar</button>
        </div>
      </div>
    </article>`).join("");
}


document.addEventListener("click", e => {
  const btn = e.target.closest("button");
  if (!btn) return;

  if (btn.classList.contains("btn-agregar")) {
    agregar(btn.dataset.id);
    btn.textContent = "¡Agregado!";
    setTimeout(() => { btn.textContent = "Agregar"; }, 900);
  } else if (btn.classList.contains("filtro")) {
    document.querySelectorAll(".filtro").forEach(f => f.classList.toggle("activo", f === btn));
    mostrarProductos(btn.textContent.trim());
  } else if (btn.dataset.accion === "sumar") {
    cambiarCantidad(btn.dataset.id, 1);
  } else if (btn.dataset.accion === "restar") {
    cambiarCantidad(btn.dataset.id, -1);
  } else if (btn.dataset.accion === "eliminar") {
    eliminar(btn.dataset.id);
  } else if (btn.id === "vaciar-carrito" && confirm("¿Vaciar el carrito?")) {
    vaciar();
  }
});

window.addEventListener("storage", e => {
  if (e.key === CLAVE) {
    carrito = leerCarrito();
    render();
  }
});


render();
if (document.getElementById("productos-container")) cargarProductos();

const botonArriba = document.getElementById("volver-arriba");

if (botonArriba) {
  const actualizarBoton = () => { botonArriba.hidden = window.scrollY < 300; };
  window.addEventListener("scroll", actualizarBoton, { passive: true });
  actualizarBoton();

  botonArriba.addEventListener("click", e => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "auto" });
  });
}
// API REST pública que devuelve un arreglo de productos en formato JSON.
const api = 'https://dummyjson.com/products?limit=12&select=id,title,price,stock,category';

// Obtener y guardar productos con localStorage.
function obtenerProductos() {
    return JSON.parse(localStorage.getItem('miniProductos')) || [];
}

function guardarProductos(productos) {
    localStorage.setItem('miniProductos', JSON.stringify(productos));
}

function precioTexto(precio) {
    return 'USD ' + Number(precio).toFixed(2);
}

// Consultar la API al entrar por primera vez.
function cargarProductos() {
    mostrarProductos();
    if (localStorage.getItem('miniProductos') === null) {
        consultarAPI(true);
    } else {
        document.getElementById('estadoAPI').textContent = 'Catálogo guardado en localStorage.';
    }
}

async function consultarAPI(primeraVez = false) {
    if (!obtenerSesion()) return;
    if (!tieneRol('Administrador') &&
        !(primeraVez && localStorage.getItem('miniProductos') === null)) return;
    const boton = document.getElementById('btnAPI');
    if (boton && boton.disabled) return;
    if (boton) boton.disabled = true;
    const estado = document.getElementById('estadoAPI');
    estado.textContent = 'Consultando API...';
    try {
        const respuesta = await fetch(api, { signal: AbortSignal.timeout(10000) });
        if (!respuesta.ok) throw new Error('Error de conexión');
        const datos = await respuesta.json();
        if (!Array.isArray(datos.products)) throw new Error('Respuesta inválida');
        if (!obtenerSesion()) return;
        const productos = obtenerProductos();

        // Agregar únicamente los productos que todavía no existen.
        datos.products.forEach(p => {
            if (!productos.some(producto => producto.id === 'api-' + p.id)) {
                productos.push({
                    id: 'api-' + p.id,
                    nombre: p.title,
                    categoria: p.category,
                    precio: p.price,
                    stock: p.stock
                });
            }
        });
        guardarProductos(productos);
        estado.textContent = 'Consulta realizada correctamente.';
    } catch (error) {
        // Datos de ejemplo para practicar si la API no responde.
        if (localStorage.getItem('miniProductos') === null) {
            guardarProductos([
                { id: 'ejemplo-1', nombre: 'Mochila', categoria: 'Accesorios', precio: 25, stock: 5 },
                { id: 'ejemplo-2', nombre: 'Libreta', categoria: 'Papelería', precio: 3.5, stock: 12 }
            ]);
        }
        estado.textContent = 'No se pudo consultar la API. Se muestran los datos locales.';
        console.log(error);
    } finally {
        if (boton) boton.disabled = false;
        mostrarProductos();
    }
}

// Insertar o modificar un producto.
function agregarProducto(e) {
    e.preventDefault();
    if (!tieneRol('Administrador')) return;
    const id = document.getElementById('productoId').value;
    const nombre = document.getElementById('nombre').value.trim();
    const categoria = document.getElementById('categoria').value.trim();
    const precio = Number(document.getElementById('precio').value);
    const stock = Number(document.getElementById('stock').value);

    if (!nombre || !categoria || !Number.isFinite(precio) || precio <= 0 ||
        !Number.isInteger(stock) || stock < 0) {
        return alert('Completa los datos correctamente.');
    }

    const productos = obtenerProductos();
    if (id) {
        const index = productos.findIndex(p => p.id === id);
        if (index === -1) return alert('El producto ya no existe.');
        productos[index] = { id, nombre, categoria, precio, stock };
    } else {
        productos.push({ id: 'local-' + Date.now(), nombre, categoria, precio, stock });
    }
    guardarProductos(productos);
    limpiarFormulario();
    mostrarProductos();
}

function editarProducto(index) {
    if (!tieneRol('Administrador')) return;
    const producto = obtenerProductos()[index];
    if (!producto) return;
    document.getElementById('productoId').value = producto.id;
    document.getElementById('nombre').value = producto.nombre;
    document.getElementById('categoria').value = producto.categoria;
    document.getElementById('precio').value = producto.precio;
    document.getElementById('stock').value = producto.stock;
    document.getElementById('tituloFormulario').textContent = 'Modificar producto';
    document.getElementById('btnGuardar').textContent = 'Guardar cambios';
    document.getElementById('nombre').focus();
}

function limpiarFormulario() {
    document.getElementById('formProducto').reset();
    document.getElementById('productoId').value = '';
    document.getElementById('tituloFormulario').textContent = 'Agregar producto';
    document.getElementById('btnGuardar').textContent = 'Agregar';
}

// Eliminar del arreglo usando splice, como en la práctica de LocalStorage.
function eliminarProducto(index) {
    if (!tieneRol('Administrador')) return;
    const productos = obtenerProductos();
    if (!productos[index] || !confirm('¿Eliminar este producto?')) return;
    productos.splice(index, 1);
    guardarProductos(productos);
    limpiarFormulario();
    mostrarProductos();
}

// Crear elementos con el DOM.
function crearCelda(fila, texto) {
    const td = document.createElement('td');
    td.textContent = texto;
    fila.appendChild(td);
}

function crearBoton(texto, clase, accion) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.textContent = texto;
    boton.className = clase;
    boton.addEventListener('click', accion);
    return boton;
}

// Consultar y mostrar el catálogo según el rol.
function mostrarProductos() {
    const sesion = obtenerSesion();
    if (!sesion) return;
    const lista = document.getElementById('listaProductos');
    const buscar = document.getElementById('buscar').value.toLowerCase();
    lista.innerHTML = '';

    obtenerProductos().forEach((producto, index) => {
        if (!(producto.nombre + ' ' + producto.categoria).toLowerCase().includes(buscar)) return;
        const fila = document.createElement('tr');
        crearCelda(fila, producto.nombre);
        crearCelda(fila, producto.categoria);
        crearCelda(fila, precioTexto(producto.precio));
        crearCelda(fila, producto.stock);
        const acciones = document.createElement('td');

        if (sesion.rol === 'Administrador') {
            acciones.appendChild(crearBoton('Editar', 'btn btn-warning btn-sm me-1 mb-1', () => editarProducto(index)));
            acciones.appendChild(crearBoton('Eliminar', 'btn btn-danger btn-sm mb-1', () => eliminarProducto(index)));
        } else {
            const boton = crearBoton('Agregar', 'btn btn-success btn-sm', () => agregarCarrito(producto.id));
            boton.disabled = producto.stock === 0;
            acciones.appendChild(boton);
        }
        fila.appendChild(acciones);
        lista.appendChild(fila);
    });

    if (!lista.children.length) {
        const fila = document.createElement('tr');
        crearCelda(fila, 'No hay productos');
        fila.firstChild.colSpan = 5;
        lista.appendChild(fila);
    }
    if (sesion.rol === 'Administrador') mostrarVentas();
    else {
        mostrarCarrito();
        mostrarCompras();
    }
}

// Funciones del usuario para el carrito.
function obtenerCarrito() {
    return JSON.parse(localStorage.getItem('miniCarrito')) || [];
}

function guardarCarrito(carrito) {
    localStorage.setItem('miniCarrito', JSON.stringify(carrito));
}

function agregarCarrito(id) {
    if (!tieneRol('Usuario')) return;
    const producto = obtenerProductos().find(p => p.id === id);
    if (!producto) return;
    const carrito = obtenerCarrito();
    const articulo = carrito.find(a => a.id === id);
    const cantidad = articulo ? articulo.cantidad : 0;
    if (cantidad >= producto.stock) return alert('No hay suficientes existencias.');
    if (articulo) articulo.cantidad++;
    else carrito.push({ id, cantidad: 1 });
    guardarCarrito(carrito);
    mostrarCarrito();
}

function quitarCarrito(index) {
    if (!tieneRol('Usuario')) return;
    const carrito = obtenerCarrito();
    if (!carrito[index]) return;
    carrito.splice(index, 1);
    guardarCarrito(carrito);
    mostrarCarrito();
}

function mostrarCarrito() {
    const lista = document.getElementById('listaCarrito');
    const productos = obtenerProductos();
    const carrito = obtenerCarrito().filter(a => productos.some(p => p.id === a.id));
    guardarCarrito(carrito);
    let total = 0;
    lista.innerHTML = '';

    carrito.forEach((articulo, index) => {
        const producto = productos.find(p => p.id === articulo.id);
        const li = document.createElement('li');
        li.className = 'list-group-item d-flex flex-wrap justify-content-between align-items-center';
        li.textContent = producto.nombre + ' x' + articulo.cantidad + ' - ' + precioTexto(producto.precio * articulo.cantidad) + ' ';
        li.appendChild(crearBoton('Quitar', 'btn btn-danger btn-sm', () => quitarCarrito(index)));
        lista.appendChild(li);
        total += producto.precio * articulo.cantidad;
    });
    if (!carrito.length) {
        const li = document.createElement('li');
        li.className = 'list-group-item';
        li.textContent = 'Carrito vacío';
        lista.appendChild(li);
    }
    document.getElementById('total').textContent = precioTexto(total);
    document.getElementById('btnComprar').disabled = carrito.length === 0;
}

// Registrar una compra en localStorage y disminuir el stock.
function comprar() {
    if (!tieneRol('Usuario')) return;
    const carrito = obtenerCarrito();
    const productos = obtenerProductos();
    if (!carrito.length) return alert('Agrega un producto primero.');

    const disponibles = carrito.every(a => {
        const producto = productos.find(p => p.id === a.id);
        return producto && producto.stock >= a.cantidad;
    });
    if (!disponibles) return alert('Revisa las existencias del carrito.');
    if (!confirm('¿Deseas realizar la compra?')) return;

    let total = 0;
    carrito.forEach(articulo => {
        const producto = productos.find(p => p.id === articulo.id);
        producto.stock -= articulo.cantidad;
        total += producto.precio * articulo.cantidad;
    });
    const ventas = obtenerVentas();
    ventas.push({
        folio: 'V-' + Date.now(),
        usuario: obtenerSesion().user,
        fecha: new Date().toLocaleString(),
        total: Number(total.toFixed(2))
    });
    localStorage.setItem('miniVentas', JSON.stringify(ventas));
    guardarProductos(productos);
    guardarCarrito([]);
    mostrarProductos();
    alert('Compra realizada. Total: ' + precioTexto(total));
}

function obtenerVentas() {
    return JSON.parse(localStorage.getItem('miniVentas')) || [];
}

function mostrarVentas() {
    const lista = document.getElementById('listaVentas');
    lista.innerHTML = '';
    obtenerVentas().forEach(venta => {
        const fila = document.createElement('tr');
        crearCelda(fila, venta.folio);
        crearCelda(fila, venta.usuario);
        crearCelda(fila, venta.fecha);
        crearCelda(fila, precioTexto(venta.total));
        lista.appendChild(fila);
    });
    if (!lista.children.length) {
        const fila = document.createElement('tr');
        crearCelda(fila, 'Sin ventas registradas');
        fila.firstChild.colSpan = 4;
        lista.appendChild(fila);
    }
}

function mostrarCompras() {
    const lista = document.getElementById('misCompras');
    lista.innerHTML = '';
    const ventas = obtenerVentas().filter(v => v.usuario === obtenerSesion().user);
    ventas.forEach(venta => {
        const li = document.createElement('li');
        li.className = 'list-group-item';
        li.textContent = venta.folio + ' | ' + precioTexto(venta.total);
        lista.appendChild(li);
    });
    if (!ventas.length) {
        const li = document.createElement('li');
        li.className = 'list-group-item';
        li.textContent = 'No tienes compras registradas';
        lista.appendChild(li);
    }
}

// Base de usuarios local (cuentas de demostración).
const base = [
    { user: 'admin', pass: '123', rol: 'Administrador', url: 'admin.html' },
    { user: 'usua', pass: '098', rol: 'Usuario', url: 'usua.html' }
];

// Iniciar la sesión.
function iniciarSesion(e) {
    e.preventDefault();
    const inputUser = document.getElementById('inputUser').value.trim();
    const inputPass = document.getElementById('inputPass').value.trim();
    const usuarioAutenticado = base.find(
        u => u.user === inputUser && u.pass === inputPass
    );

    if (usuarioAutenticado) {
        // Almacenar la sesión sin guardar la contraseña.
        const sesion = {
            user: usuarioAutenticado.user,
            rol: usuarioAutenticado.rol,
            url: usuarioAutenticado.url
        };
        sessionStorage.setItem('sesionActiva', JSON.stringify(sesion));
        registrarAcceso();
        window.location.href = sesion.url;
    } else {
        document.getElementById('errorMsg').classList.remove('d-none');
    }
}

function obtenerSesion() {
    const sesion = JSON.parse(sessionStorage.getItem('sesionActiva'));
    if (!sesion) return null;
    const usuario = base.find(u => u.user === sesion.user && u.rol === sesion.rol);
    if (!usuario) return null;
    return { user: usuario.user, rol: usuario.rol, url: usuario.url };
}

//Alerta que evita que el usuario vuelva a la página de login si ya tiene una sesión iniciada.
function saltarLoginSiAutenticado() {
    const sesion = obtenerSesion();

    if (sesion) {
        alert("Ya tienes una sesión iniciada como " + sesion.rol);
        window.location.href = sesion.url;
    }
}

// Proteger cada vista de acuerdo a su rol.
function verificarAcceso(rolPermitido) {
    const sesion = obtenerSesion();
    if (!sesion) {
        alert('Debes iniciar sesión primero.');
        window.location.href = 'index.html';
        return false;
    }
    if (sesion.rol !== rolPermitido) {
        alert('No tienes permiso para entrar aquí.');
        window.location.href = sesion.url;
        return false;
    }
    document.getElementById('infoUsuario').textContent = sesion.user;
    document.getElementById('contenido').hidden = false;
    return true;
}

function tieneRol(rol) {
    const sesion = obtenerSesion();
    return sesion !== null && sesion.rol === rol;
}

function salir() {
    if (confirm('¿Seguro que quieres cerrar sesión?')) {
        sessionStorage.removeItem('sesionActiva');
        window.location.href = 'index.html';
    }
}

function registrarAcceso() {
    const accesos = JSON.parse(sessionStorage.getItem('accesos')) || [];
    accesos.push('Acceso ' + (accesos.length + 1) + ': ' + new Date().toLocaleString());
    sessionStorage.setItem('accesos', JSON.stringify(accesos));
}

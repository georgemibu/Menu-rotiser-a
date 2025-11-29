document.addEventListener('DOMContentLoaded', () => {
    const productosDestacadosContainer = document.querySelector('#productos-destacados .productos-container');
    const promocionesContainer = document.querySelector('#promociones .productos-container');
    const todosLosProductosContainer = document.querySelector('#todos-los-productos .productos-container');
    const carritoLista = document.getElementById('carrito-lista');
    const carritoTotalSpan = document.getElementById('carrito-total');
    const finalizarCompraButton = document.getElementById('finalizar-compra');
    const nombreInput = document.getElementById('nombre');
    const direccionInput = document.getElementById('direccion');
    const telefonoWhatsappInput = document.getElementById('telefono-whatsapp');

    // Modal elements
    const modal = document.getElementById('modal');
    const modalTitle = document.getElementById('modal-title');
    const modalMessage = document.getElementById('modal-message');
    const modalButtons = document.getElementById('modal-buttons');

    let carrito = [];
    let productos = [];
    const numeroWhatsappDueno = '5492246586766'; 

    // --- Modal Functions ---
    function showModal(title, message, buttons) {
        modalTitle.textContent = title;
        modalMessage.innerHTML = message.replace(/\n/g, '<br>'); // Replace newlines with <br> for HTML
        modalButtons.innerHTML = ''; // Clear existing buttons

        buttons.forEach(btn => {
            const button = document.createElement('button');
            button.textContent = btn.text;
            button.className = btn.class;
            button.addEventListener('click', () => {
                modal.style.display = 'none';
                if (btn.onClick) {
                    btn.onClick();
                }
            });
            modalButtons.appendChild(button);
        });

        modal.style.display = 'flex';
    }

    function showAlert(message) {
        showModal('Aviso', message, [
            { text: 'OK', class: 'modal-button-ok', onClick: () => {} }
        ]);
    }

    function showConfirm(title, message) {
        return new Promise((resolve) => {
            showModal(title, message, [
                {
                    text: 'Confirmar',
                    class: 'modal-button-confirm',
                    onClick: () => resolve(true)
                },
                {
                    text: 'Cancelar',
                    class: 'modal-button-cancel',
                    onClick: () => resolve(false)
                }
            ]);
        });
    }

    // Cargar productos desde el JSON
    fetch('productos.json')
        .then(response => response.json())
        .then(data => {
            productos = data;
            mostrarProductos();
        });

    function mostrarProductos() {
        // Clear containers before adding new products
        productosDestacadosContainer.innerHTML = '';
        promocionesContainer.innerHTML = '';
        todosLosProductosContainer.innerHTML = '';
        
        productos.forEach(producto => {
            const productoCard = crearProductoCard(producto);
            todosLosProductosContainer.appendChild(productoCard);

            if (producto.destacado) {
                const clone = productoCard.cloneNode(true);
                clone.querySelector('.agregar-carrito').addEventListener('click', agregarAlCarrito);
                productosDestacadosContainer.appendChild(clone);
            }

            if (producto.promocion) {
                const clone = productoCard.cloneNode(true);
                clone.querySelector('.agregar-carrito').addEventListener('click', agregarAlCarrito);
                promocionesContainer.appendChild(clone);
            }
        });
    }

    function crearProductoCard(producto) {
        const div = document.createElement('div');
        div.classList.add('producto');
        div.innerHTML = `
            <img src="${producto.imagen}" alt="${producto.nombre}">
            <h3>${producto.nombre}</h3>
            <p class="precio">${producto.promocion ? `<del>$${producto.precio.toFixed(2)}</del> <span class="descuento">($${(producto.precio * (1 - producto.descuento / 100)).toFixed(2)})</span>` : `$${producto.precio.toFixed(2)}`}</p>
            ${producto.promocion ? `<p class="descuento-info">${producto.descuento}% de descuento</p>` : ''}
            <div class="cantidad-container">
                <input type="number" min="1" value="1" class="cantidad-input" data-id="${producto.id}">
                <button class="agregar-carrito" data-id="${producto.id}">Agregar</button>
            </div>
        `;
        div.querySelector('.agregar-carrito').addEventListener('click', agregarAlCarrito);
        return div;
    }

    function agregarAlCarrito(event) {
        const id = parseInt(event.target.dataset.id);
        const producto = productos.find(p => p.id === id);
        const cantidadInput = event.target.closest('.cantidad-container').querySelector('.cantidad-input');
        const cantidad = parseInt(cantidadInput.value);

        if (cantidad <= 0) {
            showAlert("La cantidad debe ser mayor a cero.");
            return;
        }
        
        const productoEnCarrito = carrito.find(p => p.id === id);
        if (productoEnCarrito) {
            productoEnCarrito.cantidad += cantidad;
        } else {
            carrito.push({ ...producto, cantidad: cantidad });
        }
        actualizarCarrito();
        cantidadInput.value = 1;
    }

    function actualizarCarrito() {
        carritoLista.innerHTML = '';
        let total = 0;

        carrito.forEach(producto => {
            const precioFinal = producto.promocion ? producto.precio * (1 - producto.descuento / 100) : producto.precio;
            total += precioFinal * producto.cantidad;

            const li = document.createElement('li');
            li.innerHTML = `
                <span>${producto.nombre} (x${producto.cantidad})</span>
                <span>$${(precioFinal * producto.cantidad).toFixed(2)}</span>
                <button class="remover-producto" data-id="${producto.id}">X</button>
            `;
            li.querySelector('.remover-producto').addEventListener('click', removerDelCarrito);
            carritoLista.appendChild(li);
        });

        carritoTotalSpan.textContent = total.toFixed(2);
    }

    function removerDelCarrito(event) {
        const id = parseInt(event.target.dataset.id);
        carrito = carrito.filter(p => p.id !== id);
        actualizarCarrito();
    }

    finalizarCompraButton.addEventListener('click', async () => {
        const nombre = nombreInput.value.trim();
        const direccion = direccionInput.value.trim();
        const telefono = telefonoWhatsappInput.value.trim();

        if (!nombre || !direccion || !telefono) {
            showAlert('Por favor, completa todos tus datos.');
            return;
        }

        if (carrito.length === 0) {
            showAlert('Tu carrito está vacío.');
            return;
        }

        let productosTexto = carrito.map(p => `${p.nombre} (x${p.cantidad})`).join('\n');
        
        const confirmacion = await showConfirm(
            'Confirmar Pedido', 
            `Tu pedido es:\n${productosTexto}\n\nTotal: $${carritoTotalSpan.textContent}\n\n¿Desea confirmar la compra?`
        );

        if (confirmacion) {
            let mensajeWhatsapp = `Hola, me gustaría hacer un pedido:\n\n${productosTexto}\n\nA nombre de: ${nombre}\nDirección: ${direccion}\nMi WhatsApp es: ${telefono}\n\n*Total: $${carritoTotalSpan.textContent}*`;
            const urlWhatsapp = `https://api.whatsapp.com/send?phone=${numeroWhatsappDueno}&text=${encodeURIComponent(mensajeWhatsapp)}`;
            window.open(urlWhatsapp, '_blank');
        }
    });
});
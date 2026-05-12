document.addEventListener('DOMContentLoaded', () => {

    // --- 1. LOCAL STORAGE INITIALIZATION ---
    const defaultInventory = [
        { id: 'ACT-001', category: 'Canchas', name: 'Fútbol 5 - Sintética A', status: 'Disponible', price: 50000, img: '../assets/soccer.png', location: 'Bloque Central' },
        { id: 'ACT-002', category: 'Canchas', name: 'Fútbol 8 - Sintética B', status: 'Mantenimiento', price: 80000, img: '../assets/soccer.png', location: 'Bloque Norte' },
        { id: 'ACT-003', category: 'Canchas', name: 'Cancha de Tenis 1', status: 'Disponible', price: 45000, img: '../assets/tennis.png', location: 'Bloque Este' },
        { id: 'ACT-004', category: 'Canchas', name: 'Coliseo Principal - Baloncesto', status: 'Disponible', price: 60000, img: '../assets/basketball.png', location: 'Pabellón Cubierto' },
        { id: 'ACT-005', category: 'Canchas', name: 'Voleibol Playa - Arena Fina', status: 'Disponible', price: 30000, img: '../assets/volleyball.png', location: 'Zona Sur' },
        { id: 'ACT-006', category: 'Canchas', name: 'Cancha de Pádel Frontal', status: 'Disponible', price: 40000, img: '../assets/tennis.png', location: 'Bloque Oeste' }
    ];

    const defaultTickets = [
        { id: 'RES-8942', user: 'Juan Doe', assetName: 'Fútbol 5 - Sintética A', date: '12 Oct 2023, 18:00', status: 'Confirmada', total: 50000 },
        { id: 'RES-8901', user: 'Juan Doe', assetName: 'Cancha de Tenis 1', date: '05 Oct 2023, 09:00', status: 'Jugada', total: 45000 },
        { id: 'RES-8855', user: 'Juan Doe', assetName: 'Coliseo Principal - Baloncesto', date: '15 Sep 2023, 20:00', status: 'Pendiente', total: 60000 }
    ];

    let currentInv = JSON.parse(localStorage.getItem('cancha_inventory'));
    if (!currentInv || currentInv.length < 6) {
        localStorage.setItem('cancha_inventory', JSON.stringify(defaultInventory));
    }
    let currentTck = JSON.parse(localStorage.getItem('cancha_tickets'));
    if (!currentTck || currentTck.length < 3) {
        localStorage.setItem('cancha_tickets', JSON.stringify(defaultTickets));
    }

    const getInventory = () => JSON.parse(localStorage.getItem('cancha_inventory'));
    const saveInventory = (data) => localStorage.setItem('cancha_inventory', JSON.stringify(data));
    
    const getTickets = () => JSON.parse(localStorage.getItem('cancha_tickets'));
    const saveTickets = (data) => localStorage.setItem('cancha_tickets', JSON.stringify(data));


    // --- 2. GLOBAL UTILS (TOASTS & FORMATS) ---
    window.showToast = function(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = 'toast';
        let icon = 'ph-info';
        if (type === 'success') icon = 'ph-check-circle';
        if (type === 'error') icon = 'ph-warning-circle';

        toast.innerHTML = `<i class="ph ${icon}"></i> <span>${message}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('hiding');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(amount);
    };

    const getStatusBadge = (status) => {
        if (status === 'Disponible' || status === 'Activo' || status === 'Confirmada') return `<span class="badge-status confirmed">${status}</span>`;
        if (status === 'Mantenimiento' || status === 'Pendiente') return `<span class="badge-status pending">${status}</span>`;
        return `<span class="badge-status">${status}</span>`;
    };

    // --- 2.5 USER INFO SYNC ---
    window.updateSidebarUserInfo = async function() {
        try {
            // Determine path based on current location
            const isSubfolder = window.location.pathname.includes('/usuario/') || window.location.pathname.includes('/admin/');
            const profileUrl = isSubfolder ? '../backend/profile.php' : 'backend/profile.php';
            
            const response = await fetch(profileUrl);
            const result = await response.json();
            
            if (result.success && result.data) {
                const data = result.data;
                const sidebarName = document.querySelector('.sidebar .user-name');
                const sidebarAvatar = document.querySelector('.sidebar .avatar');
                const sidebarRole = document.querySelector('.sidebar .user-role');

                if (sidebarName) sidebarName.textContent = data.nombre;
                if (sidebarRole) sidebarRole.textContent = data.rol === 'admin' ? 'Administrador' : 'Jugador Habitual';
                
                if (sidebarAvatar) {
                    if (data.imagen) {
                        const imgUrl = isSubfolder ? '../' + data.imagen : data.imagen;
                        sidebarAvatar.innerHTML = `<img src="${imgUrl}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">`;
                        sidebarAvatar.classList.add('has-image');
                    } else {
                        const initials = data.nombre ? data.nombre.split(' ').map(n => n[0]).join('').toUpperCase() : 'U';
                        sidebarAvatar.textContent = initials.substring(0, 2);
                        sidebarAvatar.classList.remove('has-image');
                    }
                }
            }
        } catch (error) {
            console.error('Error updating sidebar user info:', error);
        }
    };

    // Call it immediately if not on login page
    if (!document.getElementById('login-user-btn')) {
        window.updateSidebarUserInfo();
    }


    // --- 3. PAGE LOGIC: LOGIN ---
    const loginUserBtn = document.getElementById('login-user-btn');
    const loginAdminBtn = document.getElementById('login-admin-btn');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');

    if (loginUserBtn && loginAdminBtn) {
        const handleLogin = async (role, btn) => {
            const email = emailInput.value;
            const password = passwordInput.value;

            if (!email || !password) {
                window.showToast('Por favor, completa todos los campos', 'error');
                return;
            }

            const originalContent = btn.innerHTML;
            btn.innerHTML = '<i class="ph ph-spinner-gap ph-spin"></i> Ingresando...';
            btn.disabled = true;

            try {
                const response = await fetch('backend/login.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password, rol: role })
                });

                const result = await response.json();

                if (result.success) {
                    window.showToast('¡Bienvenido de nuevo!', 'success');
                    setTimeout(() => {
                        window.location.href = result.user.rol === 'admin' 
                            ? 'admin/dashboard.html' 
                            : 'usuario/dashboard.html';
                    }, 1000);
                } else {
                    window.showToast(result.message || 'Error al iniciar sesión', 'error');
                    btn.innerHTML = originalContent;
                    btn.disabled = false;
                }
            } catch (error) {
                console.error('Login error:', error);
                window.showToast('Error de conexión con el servidor', 'error');
                btn.innerHTML = originalContent;
                btn.disabled = false;
            }
        };

        loginUserBtn.addEventListener('click', (e) => {
            e.preventDefault();
            handleLogin('usuario', loginUserBtn);
        });

        loginAdminBtn.addEventListener('click', (e) => {
            e.preventDefault();
            handleLogin('admin', loginAdminBtn);
        });
    }

    // --- 4. PAGE LOGIC: USER DASHBOARD ---
    const userCourtsGrid = document.getElementById('user-courts-grid');
    const userSearchInput = document.getElementById('user-search-input');

    if (userCourtsGrid) {
        const renderUserDashboard = async (searchTerm = '') => {
            try {
                const response = await fetch('../backend/inventory.php');
                const result = await response.json();
                if (!result.success) throw new Error(result.message);

                let inventory = result.data;
                
                // Filter by search term
                if (searchTerm) {
                    const term = searchTerm.toLowerCase();
                    inventory = inventory.filter(item => 
                        item.nombre.toLowerCase().includes(term) || 
                        item.categoria.toLowerCase().includes(term)
                    );
                }

                userCourtsGrid.innerHTML = '';
                
                if (inventory.length === 0) {
                    userCourtsGrid.innerHTML = `<div class="no-results" style="grid-column: 1/-1; text-align: center; padding: 40px; color: #94a3b8;">
                        <i class="ph ph-magnifying-glass" style="font-size: 3rem; margin-bottom: 12px; display: block;"></i>
                        <p>No se encontraron canchas o artículos que coincidan con "${searchTerm}"</p>
                    </div>`;
                    return;
                }

                inventory.forEach(court => {
                    const isAvailable = court.estado === 'Disponible';
                    const badgeHtml = isAvailable 
                        ? `<div class="status-badge available"><div class="dot"></div> Disponible hoy</div>`
                        : `<div class="status-badge pending"><div class="dot" style="background:#f59f00"></div> ${court.estado}</div>`;
                        
                    let imgRenderUrl = court.imagen ? (court.imagen.startsWith('assets') ? '../' + court.imagen : '../' + court.imagen) : '../assets/soccer.png';
                    
                    // Fixed pathing if image starts with uploads
                    if (court.imagen && court.imagen.startsWith('uploads/')) {
                        imgRenderUrl = '../' + court.imagen;
                    }

                    const card = document.createElement('div');
                    card.className = 'court-card fade-in';
                    card.innerHTML = `
                        <div class="court-image">
                            ${badgeHtml}
                            <img src="${imgRenderUrl}" alt="${court.nombre}" onerror="this.src='../assets/soccer.png';">
                        </div>
                        <div class="court-info">
                            <h4>${court.nombre}</h4>
                            <p class="location"><i class="ph ph-map-pin"></i> ${court.ubicacion}</p>
                            <p class="price"><i class="ph ph-clock"></i> <span>${formatCurrency(court.precio)}</span> / hora</p>
                            <button class="btn btn-primary reserve-btn" data-id="${court.id}" ${!isAvailable ? 'disabled' : ''}>
                                <i class="ph ph-calendar-plus"></i> Reservar
                            </button>
                        </div>
                    `;
                    userCourtsGrid.appendChild(card);
                });

                // Modal Elements
                const reserveModal = document.getElementById('reserve-modal');
                const confirmForm = document.getElementById('confirm-reserve-form');
                
                // Re-bind Reserve Action
                document.querySelectorAll('.reserve-btn').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const courtId = e.currentTarget.getAttribute('data-id');
                        const court = inventory.find(i => i.id == courtId);
                        if (!court) return;

                        // Fill modal
                        document.getElementById('modal-court-id').value = court.id;
                        document.getElementById('modal-court-name').textContent = court.nombre;
                        document.getElementById('modal-court-price').textContent = formatCurrency(court.precio) + ' / hora';
                        
                        // Set default date to today
                        document.getElementById('reserve-date').valueAsDate = new Date();
                        
                        reserveModal.classList.add('active');
                    });
                });

                // Close Modal
                document.getElementById('close-reserve-modal').addEventListener('click', () => reserveModal.classList.remove('active'));
                document.getElementById('cancel-reserve-btn').addEventListener('click', () => reserveModal.classList.remove('active'));

                // Handle Confirmation
                if (confirmForm) {
                    confirmForm.onsubmit = async (e) => {
                        e.preventDefault();
                        const courtId = document.getElementById('modal-court-id').value;
                        const date = document.getElementById('reserve-date').value;
                        const time = document.getElementById('reserve-time').value;
                        const court = inventory.find(i => i.id == courtId);

                        const submitBtn = confirmForm.querySelector('button[type="submit"]');
                        const originalText = submitBtn.innerHTML;
                        submitBtn.disabled = true;
                        submitBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Reservando...';

                        try {
                            const response = await fetch('../backend/tickets.php', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    cancha_id: courtId,
                                    fecha: `${date} ${time}`,
                                    total: court.precio,
                                    estado: 'Pendiente'
                                })
                            });
                            
                            const result = await response.json();
                            if (result.success) {
                                window.showToast('¡Reserva confirmada!', 'success');
                                reserveModal.classList.remove('active');
                                setTimeout(() => window.location.href = 'alquileres.html', 1000);
                            } else {
                                window.showToast(result.message || 'Error al reservar', 'error');
                            }
                        } catch (err) {
                            window.showToast('Error de conexión', 'error');
                        } finally {
                            submitBtn.disabled = false;
                            submitBtn.innerHTML = originalText;
                        }
                    };
                }
            } catch (err) {
                console.error('Error loading dashboard:', err);
            }
        };

        if (userSearchInput) {
            userSearchInput.addEventListener('input', (e) => {
                renderUserDashboard(e.target.value);
            });
        }

        renderUserDashboard();
    }

    const userRecentRentalsBody = document.getElementById('user-recent-rentals-tbody');
    if (userRecentRentalsBody) {
        const tickets = getTickets().filter(t => t.user.includes('Juan'));
        userRecentRentalsBody.innerHTML = '';
        tickets.forEach(t => {
            userRecentRentalsBody.innerHTML += `
                <tr>
                    <td>${t.id}</td>
                    <td>${t.assetName}</td>
                    <td>${t.date}</td>
                    <td>${getStatusBadge(t.status)}</td>
                    <td><a href="#" class="action-link"><i class="ph ph-info"></i> Detalles</a></td>
                </tr>
            `;
        });
    }

    // --- 5. PAGE LOGIC: USER RENTALS ---
    const userAllRentalsBody = document.getElementById('user-all-rentals-tbody');
    const rentalTabs = document.querySelectorAll('.features-tabs .tab-btn');

    if (userAllRentalsBody) {
        let allUserTickets = [];
        let currentTab = 'Próximos';

        const renderUserRentals = () => {
            let filtered = allUserTickets;
            
            if (currentTab === 'Próximos') {
                filtered = allUserTickets.filter(t => t.estado === 'Pendiente' || t.estado === 'Confirmada');
            } else if (currentTab === 'Historial Pasado') {
                filtered = allUserTickets.filter(t => t.estado === 'Jugada' || t.estado === 'Completada');
            } else if (currentTab === 'Cancelados') {
                filtered = allUserTickets.filter(t => t.estado === 'Cancelada');
            }

            userAllRentalsBody.innerHTML = '';
            
            if (filtered.length === 0) {
                userAllRentalsBody.innerHTML = `<tr><td colspan="6" class="text-center p-4">No hay registros en esta categoría</td></tr>`;
                return;
            }

            filtered.forEach(t => {
                const tr = document.createElement('tr');
                tr.className = 'fade-in';
                
                let actions = '';
                if (t.estado === 'Pendiente') {
                    actions = `
                        <button class="btn btn-sm btn-primary btn-pay" data-id="${t.id}">Pagar</button>
                        <button class="btn btn-sm btn-outline btn-cancel" data-id="${t.id}" style="border-color: #ef4444; color: #ef4444;">Cancelar</button>
                    `;
                } else if (t.estado === 'Confirmada') {
                    actions = `<button class="btn btn-sm btn-outline btn-cancel" data-id="${t.id}" style="border-color: #ef4444; color: #ef4444;">Cancelar</button>`;
                } else {
                    actions = `<span style="font-size: 0.8rem; color: #94a3b8;">Sin acciones</span>`;
                }

                tr.innerHTML = `
                    <td>${getStatusBadge(t.estado)}</td>
                    <td>${t.fecha}</td>
                    <td><strong>${t.assetName}</strong></td>
                    <td>1 Hora</td>
                    <td>${formatCurrency(t.total)}</td>
                    <td>
                        <div style="display: flex; gap: 8px;">
                            ${actions}
                        </div>
                    </td>
                `;
                userAllRentalsBody.appendChild(tr);
            });
        };

        const fetchUserRentals = async () => {
            try {
                const response = await fetch('../backend/tickets.php');
                const result = await response.json();
                if (result.success) {
                    allUserTickets = result.data;
                    renderUserRentals();
                }
            } catch (err) {
                console.error('Error fetching rentals:', err);
            }
        };

        // Tab Switching
        rentalTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                rentalTabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                currentTab = tab.textContent;
                renderUserRentals();
            });
        });

        // Action Handlers
        userAllRentalsBody.addEventListener('click', async (e) => {
            const payBtn = e.target.closest('.btn-pay');
            const cancelBtn = e.target.closest('.btn-cancel');

            if (payBtn) {
                const id = payBtn.dataset.id;
                if (confirm('¿Deseas proceder al pago de esta reserva?')) {
                    const resp = await fetch('../backend/tickets.php', {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id, estado: 'Confirmada' }) // Or 'Pagada' if you prefer
                    });
                    const res = await resp.json();
                    if (res.success) {
                        window.showToast('¡Pago realizado con éxito!', 'success');
                        fetchUserRentals();
                    }
                }
            }

            if (cancelBtn) {
                const id = cancelBtn.dataset.id;
                if (confirm('¿Estás seguro de que deseas cancelar esta reserva?')) {
                    const resp = await fetch('../backend/tickets.php', {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id, estado: 'Cancelada' })
                    });
                    const res = await resp.json();
                    if (res.success) {
                        window.showToast('Reserva cancelada', 'success');
                        fetchUserRentals();
                    }
                }
            }
        });

        fetchUserRentals();
    }

    // --- 6. PAGE LOGIC: ADMIN INVENTORY (CRUD) ---
    const inventoryTbody = document.getElementById('inventory-tbody');
    if (inventoryTbody) {
        let currentInventoryData = [];

        // --- Upload Zone UI Enhancement ---
        document.querySelectorAll('.upload-zone').forEach(zone => {
            const fileInput = zone.querySelector('input[type="file"]');
            const content = zone.querySelector('.upload-zone-content');
            if (!fileInput || !content) return;

            fileInput.addEventListener('change', () => {
                if (fileInput.files[0]) {
                    const fname = fileInput.files[0].name;
                    zone.classList.add('has-file');
                    content.innerHTML = `
                        <i class="ph ph-check-circle"></i>
                        <p class="file-name">${fname}</p>
                        <p class="upload-hint">Clic para cambiar imagen</p>
                    `;
                } else {
                    zone.classList.remove('has-file');
                    content.innerHTML = `
                        <i class="ph ph-cloud-arrow-up"></i>
                        <p>Haz clic o arrastra una imagen aquí</p>
                        <p class="upload-hint">PNG, JPG o WEBP · Máx. 5MB</p>
                    `;
                }
            });
        });

        // --- Render Table (optimized with DocumentFragment) ---
        const renderInventory = async (searchTerm = '') => {
            try {
                const response = await fetch('../backend/inventory.php');
                const result = await response.json();
                if (!result.success) throw new Error(result.message);

                currentInventoryData = result.data;
                
                // Filter by search term
                let filteredData = currentInventoryData;
                if (searchTerm) {
                    const term = searchTerm.toLowerCase();
                    filteredData = currentInventoryData.filter(item => 
                        item.nombre.toLowerCase().includes(term) || 
                        item.categoria.toLowerCase().includes(term) ||
                        item.codigo.toLowerCase().includes(term)
                    );
                }

                const fragment = document.createDocumentFragment();

                filteredData.forEach(item => {
                    const tr = document.createElement('tr');
                    tr.className = 'fade-in';
                    tr.innerHTML = `
                        <td>${item.codigo}</td>
                        <td><span class="badge-outline">${item.categoria}</span></td>
                        <td><strong>${item.nombre}</strong></td>
                        <td>${getStatusBadge(item.estado)}</td>
                        <td>${formatCurrency(item.precio)}</td>
                        <td>
                            <button class="btn-icon btn-edit" data-id="${item.id}" title="Editar"><i class="ph ph-pencil-simple"></i></button>
                            <button class="btn-icon btn-delete" data-id="${item.id}" title="Eliminar"><i class="ph ph-trash"></i></button>
                        </td>
                    `;
                    fragment.appendChild(tr);
                });

                if (filteredData.length === 0) {
                    inventoryTbody.innerHTML = `<tr><td colspan="6" class="text-center p-4" style="color: #94a3b8;">No se encontraron resultados</td></tr>`;
                    return;
                }

                inventoryTbody.innerHTML = '';
                inventoryTbody.appendChild(fragment);
            } catch (error) {
                console.error('Inventory error:', error);
                showToast('Error al cargar inventario', 'error');
            }
        };

        const adminSearchInput = document.getElementById('admin-inventory-search');
        if (adminSearchInput) {
            adminSearchInput.addEventListener('input', (e) => {
                renderInventory(e.target.value);
            });
        }

        // --- Delete Confirmation Modal ---
        const deleteModal = document.getElementById('delete-confirm-modal');
        const deleteTargetId = document.getElementById('delete-target-id');
        const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
        const cancelDeleteBtn = document.getElementById('cancel-delete-btn');

        const openDeleteModal = (id) => {
            deleteTargetId.value = id;
            deleteModal.classList.add('active');
        };
        const closeDeleteModal = () => {
            deleteModal.classList.remove('active');
            deleteTargetId.value = '';
        };

        cancelDeleteBtn.addEventListener('click', closeDeleteModal);
        deleteModal.addEventListener('click', (e) => {
            if (e.target === deleteModal) closeDeleteModal();
        });

        confirmDeleteBtn.addEventListener('click', async () => {
            const id = deleteTargetId.value;
            if (!id) return;
            confirmDeleteBtn.disabled = true;
            confirmDeleteBtn.textContent = 'Eliminando...';
            try {
                const resp = await fetch(`../backend/inventory.php?id=${id}`, { method: 'DELETE' });
                const res = await resp.json();
                if (res.success) {
                    showToast('Activo eliminado correctamente', 'success');
                    renderInventory();
                } else {
                    showToast(res.message, 'error');
                }
            } catch (err) {
                showToast('Error al eliminar', 'error');
            }
            confirmDeleteBtn.disabled = false;
            confirmDeleteBtn.textContent = 'Sí, Eliminar';
            closeDeleteModal();
        });

        // --- Event Delegation (single listener, fast) ---
        inventoryTbody.addEventListener('click', (e) => {
            const deleteBtn = e.target.closest('.btn-delete');
            const editBtn = e.target.closest('.btn-edit');

            if (deleteBtn) {
                openDeleteModal(deleteBtn.dataset.id);
                return;
            }

            if (editBtn) {
                const item = currentInventoryData.find(i => i.id == editBtn.dataset.id);
                if (!item) return;
                document.getElementById('edit-inv-id').value = item.id;
                document.getElementById('edit-inv-name').value = item.nombre;
                document.getElementById('edit-inv-category').value = item.categoria;
                document.getElementById('edit-inv-price').value = item.precio;
                document.getElementById('edit-inv-status').value = item.estado;
                document.getElementById('edit-inv-location').value = item.ubicacion;
                document.getElementById('edit-inv-current-image').value = item.imagen;
                // Reset edit upload zone
                const editZone = document.getElementById('edit-upload-zone');
                const editContent = editZone.querySelector('.upload-zone-content');
                editZone.classList.remove('has-file');
                editContent.innerHTML = `
                    <i class="ph ph-cloud-arrow-up"></i>
                    <p>Haz clic o arrastra una nueva imagen</p>
                    <p class="upload-hint">Deja vacío para mantener la imagen actual</p>
                `;
                document.getElementById('edit-inv-image').value = '';
                document.getElementById('edit-inventory-modal').classList.add('active');
            }
        });

        renderInventory();

        // --- ADD MODAL LOGIC ---
        const addModal = document.getElementById('add-inventory-modal');
        const openModalBtn = document.getElementById('open-add-modal');
        const closeModalBtn = document.getElementById('close-modal-btn');
        const cancelModalBtn = document.getElementById('cancel-modal-btn');
        const addForm = document.getElementById('add-inventory-form');

        const openAddModal = () => addModal.classList.add('active');
        const closeAddModal = () => {
            addModal.classList.remove('active');
            addForm.reset();
            const addZone = document.getElementById('add-upload-zone');
            const addContent = addZone.querySelector('.upload-zone-content');
            addZone.classList.remove('has-file');
            addContent.innerHTML = `
                <i class="ph ph-cloud-arrow-up"></i>
                <p>Haz clic o arrastra una imagen aquí</p>
                <p class="upload-hint">PNG, JPG o WEBP · Máx. 5MB</p>
            `;
        };

        openModalBtn.addEventListener('click', openAddModal);
        closeModalBtn.addEventListener('click', closeAddModal);
        cancelModalBtn.addEventListener('click', closeAddModal);
        addModal.addEventListener('click', (e) => { if (e.target === addModal) closeAddModal(); });

        addForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = addForm.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Guardando...';

            const formData = new FormData();
            formData.append('codigo', 'ACT-' + Math.floor(Math.random() * 9000 + 1000));
            formData.append('nombre', document.getElementById('inv-name').value);
            formData.append('categoria', document.getElementById('inv-category').value);
            formData.append('precio', document.getElementById('inv-price').value);
            formData.append('estado', document.getElementById('inv-status').value);
            formData.append('ubicacion', document.getElementById('inv-location').value);

            const fileInput = document.getElementById('inv-image');
            if (fileInput.files[0]) formData.append('imagen', fileInput.files[0]);

            try {
                const response = await fetch('../backend/inventory.php', { method: 'POST', body: formData });
                const result = await response.json();
                if (result.success) {
                    showToast('Activo guardado correctamente', 'success');
                    closeAddModal();
                    renderInventory();
                } else {
                    showToast(result.message, 'error');
                }
            } catch (error) {
                showToast('Error al guardar', 'error');
            }
            submitBtn.disabled = false;
            submitBtn.textContent = 'Guardar Activo';
        });

        // --- EDIT MODAL LOGIC ---
        const editModal = document.getElementById('edit-inventory-modal');
        const closeEditModalBtn = document.getElementById('close-edit-modal-btn');
        const cancelEditModalBtn = document.getElementById('cancel-edit-modal-btn');
        const editForm = document.getElementById('edit-inventory-form');

        const closeEditModal = () => editModal.classList.remove('active');
        closeEditModalBtn.addEventListener('click', closeEditModal);
        cancelEditModalBtn.addEventListener('click', closeEditModal);
        editModal.addEventListener('click', (e) => { if (e.target === editModal) closeEditModal(); });

        editForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = editForm.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Actualizando...';

            const formData = new FormData();
            formData.append('id', document.getElementById('edit-inv-id').value);
            formData.append('nombre', document.getElementById('edit-inv-name').value);
            formData.append('categoria', document.getElementById('edit-inv-category').value);
            formData.append('precio', document.getElementById('edit-inv-price').value);
            formData.append('estado', document.getElementById('edit-inv-status').value);
            formData.append('ubicacion', document.getElementById('edit-inv-location').value);
            formData.append('current_image', document.getElementById('edit-inv-current-image').value);

            const fileInput = document.getElementById('edit-inv-image');
            if (fileInput.files[0]) formData.append('imagen', fileInput.files[0]);

            try {
                const response = await fetch('../backend/inventory.php', { method: 'POST', body: formData });
                const result = await response.json();
                if (result.success) {
                    showToast('Activo actualizado correctamente', 'success');
                    closeEditModal();
                    renderInventory();
                } else {
                    showToast(result.message, 'error');
                }
            } catch (error) {
                showToast('Error al actualizar', 'error');
            }
            submitBtn.disabled = false;
            submitBtn.textContent = 'Actualizar Activo';
        });
    }

    // --- 7. PAGE LOGIC: ADMIN TICKETS (RESERVAS) ---
    const adminAllTicketsBody = document.getElementById('admin-all-tickets-tbody');
    if (adminAllTicketsBody) {
        let currentFilter = 'Todos';
        let allTicketsData = [];

        // --- Helper: render action buttons based on status ---
        const getActionButtons = (t) => {
            let html = '<div class="actions-cell">';
            if (t.estado === 'Pendiente') {
                html += `<button class="btn-confirm-ticket" data-id="${t.id}"><i class="ph ph-check"></i> Confirmar</button>`;
                html += `<button class="btn-cancel-ticket" data-id="${t.id}" title="Cancelar"><i class="ph ph-x"></i></button>`;
            } else if (t.estado === 'Confirmada') {
                html += `<button class="btn-invoice" data-id="${t.id}"><i class="ph ph-file-text"></i> Factura</button>`;
                html += `<button class="btn-cancel-ticket" data-id="${t.id}" title="Cancelar"><i class="ph ph-x"></i></button>`;
            } else if (t.estado === 'Jugada') {
                html += `<button class="btn-invoice" data-id="${t.id}"><i class="ph ph-file-text"></i> Factura</button>`;
            } else {
                html += `<span style="color:#94a3b8;font-size:0.8rem">Sin acciones</span>`;
            }
            html += '</div>';
            return html;
        };

        // --- Fetch & Render ---
        const fetchTickets = async (filter = 'Todos') => {
            try {
                const url = filter && filter !== 'Todos'
                    ? `../backend/tickets.php?estado=${encodeURIComponent(filter)}`
                    : '../backend/tickets.php';
                const response = await fetch(url);
                const result = await response.json();
                if (!result.success) throw new Error(result.message);

                allTicketsData = result.data;
                const counts = result.counts || {};
                document.getElementById('stat-total').textContent = result.total || 0;
                document.getElementById('stat-pendiente').textContent = counts['Pendiente'] || 0;
                document.getElementById('stat-confirmada').textContent = counts['Confirmada'] || 0;
                document.getElementById('stat-jugada').textContent = counts['Jugada'] || 0;

                const fragment = document.createDocumentFragment();
                allTicketsData.forEach(t => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td><strong>${t.codigo_reserva}</strong></td>
                        <td><div class="flex-align"><span class="avatar-sm">${t.user.charAt(0)}</span> ${t.user}</div></td>
                        <td>${t.assetName}</td>
                        <td>${t.fecha}</td>
                        <td><strong>${formatCurrency(t.total)}</strong></td>
                        <td>${getStatusBadge(t.estado)}</td>
                        <td>${getActionButtons(t)}</td>
                    `;
                    fragment.appendChild(tr);
                });
                adminAllTicketsBody.innerHTML = '';
                adminAllTicketsBody.appendChild(fragment);
            } catch (err) {
                console.error('Tickets error:', err);
                showToast('Error al cargar reservas', 'error');
            }
        };

        // --- Filter pills ---
        const filterContainer = document.getElementById('ticket-filters');
        if (filterContainer) {
            filterContainer.addEventListener('click', (e) => {
                const pill = e.target.closest('.filter-pill');
                if (!pill) return;
                filterContainer.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                currentFilter = pill.dataset.filter;
                fetchTickets(currentFilter);
            });
        }

        // --- Invoice modal logic ---
        const invoiceModal = document.getElementById('invoice-modal');
        const closeInvoiceBtn = document.getElementById('close-invoice-btn');
        const closeInvoiceDoneBtn = document.getElementById('close-invoice-done-btn');
        const printInvoiceBtn = document.getElementById('print-invoice-btn');

        const closeInvoice = () => invoiceModal.classList.remove('active');
        closeInvoiceBtn.addEventListener('click', closeInvoice);
        closeInvoiceDoneBtn.addEventListener('click', closeInvoice);
        invoiceModal.addEventListener('click', (e) => { if (e.target === invoiceModal) closeInvoice(); });
        printInvoiceBtn.addEventListener('click', () => window.print());

        const showInvoice = (ticket) => {
            const subtotal = parseFloat(ticket.total);
            const iva = subtotal * 0.19;
            const grandTotal = subtotal + iva;
            const today = new Date().toLocaleDateString('es-CO');
            const factCode = 'FACT-' + ticket.codigo_reserva.replace('RES-', '');

            document.getElementById('inv-code').textContent = factCode;
            document.getElementById('inv-date').textContent = today;

            // Status badge
            const badge = document.getElementById('inv-status-badge');
            badge.textContent = ticket.estado;
            badge.className = 'invoice-status-badge';
            if (ticket.estado === 'Confirmada') badge.classList.add('confirmed');
            else if (ticket.estado === 'Pendiente') badge.classList.add('pending');
            else badge.classList.add('played');

            document.getElementById('inv-client-name').innerHTML = `<strong>${ticket.user}</strong>`;
            document.getElementById('inv-client-email').textContent = ticket.user_email || '';
            document.getElementById('inv-reserva-code').textContent = ticket.codigo_reserva;
            document.getElementById('inv-reserva-fecha').textContent = ticket.fecha;

            document.getElementById('inv-items-body').innerHTML = `
                <tr>
                    <td>Alquiler de cancha (1 hora)</td>
                    <td>${ticket.assetName}</td>
                    <td class="text-right">1</td>
                    <td class="text-right"><strong>${formatCurrency(subtotal)}</strong></td>
                </tr>
            `;

            document.getElementById('inv-subtotal').textContent = formatCurrency(subtotal);
            document.getElementById('inv-iva').textContent = formatCurrency(iva);
            document.getElementById('inv-grand-total').textContent = formatCurrency(grandTotal);

            invoiceModal.classList.add('active');
        };

        // --- Event Delegation for all table actions ---
        adminAllTicketsBody.addEventListener('click', async (e) => {
            // CONFIRM button
            const confirmBtn = e.target.closest('.btn-confirm-ticket');
            if (confirmBtn) {
                const id = confirmBtn.dataset.id;
                confirmBtn.disabled = true;
                confirmBtn.innerHTML = '<i class="ph ph-spinner"></i> Confirmando...';
                try {
                    const resp = await fetch('../backend/tickets.php', {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id, estado: 'Confirmada' })
                    });
                    const res = await resp.json();
                    if (res.success) {
                        showToast('Reserva confirmada ✓', 'success');
                        await fetchTickets(currentFilter);
                        // Show invoice for the confirmed ticket
                        const ticket = allTicketsData.find(t => t.id == id);
                        if (ticket) showInvoice(ticket);
                    } else {
                        showToast(res.message, 'error');
                    }
                } catch (err) {
                    showToast('Error al confirmar', 'error');
                }
                return;
            }

            // INVOICE button
            const invoiceBtn = e.target.closest('.btn-invoice');
            if (invoiceBtn) {
                const ticket = allTicketsData.find(t => t.id == invoiceBtn.dataset.id);
                if (ticket) showInvoice(ticket);
                return;
            }

            // CANCEL button
            const cancelBtn = e.target.closest('.btn-cancel-ticket');
            if (cancelBtn) {
                document.getElementById('delete-ticket-id').value = cancelBtn.dataset.id;
                document.getElementById('delete-ticket-modal').classList.add('active');
                return;
            }
        });

        // --- Cancel/Delete ticket modal ---
        const deleteTicketModal = document.getElementById('delete-ticket-modal');
        const deleteTicketId = document.getElementById('delete-ticket-id');
        const confirmDeleteTicketBtn = document.getElementById('confirm-delete-ticket-btn');
        const cancelDeleteTicketBtn = document.getElementById('cancel-delete-ticket-btn');

        const closeDeleteTicketModal = () => {
            deleteTicketModal.classList.remove('active');
            deleteTicketId.value = '';
        };
        cancelDeleteTicketBtn.addEventListener('click', closeDeleteTicketModal);
        deleteTicketModal.addEventListener('click', (e) => { if (e.target === deleteTicketModal) closeDeleteTicketModal(); });

        confirmDeleteTicketBtn.addEventListener('click', async () => {
            const id = deleteTicketId.value;
            if (!id) return;
            confirmDeleteTicketBtn.disabled = true;
            confirmDeleteTicketBtn.textContent = 'Cancelando...';
            try {
                const resp = await fetch('../backend/tickets.php', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id, estado: 'Cancelada' })
                });
                const res = await resp.json();
                if (res.success) {
                    showToast('Reserva cancelada', 'success');
                    fetchTickets(currentFilter);
                } else {
                    showToast(res.message, 'error');
                }
            } catch (err) {
                showToast('Error al cancelar', 'error');
            }
            confirmDeleteTicketBtn.disabled = false;
            confirmDeleteTicketBtn.textContent = 'Sí, Cancelar Reserva';
            closeDeleteTicketModal();
        });

        // --- Add ticket modal ---
        const addTicketModal = document.getElementById('add-ticket-modal');
        const openAddTicketBtn = document.getElementById('open-add-ticket-modal');
        const closeTicketModalBtn = document.getElementById('close-ticket-modal-btn');
        const cancelTicketModalBtn = document.getElementById('cancel-ticket-modal-btn');
        const addTicketForm = document.getElementById('add-ticket-form');

        if (addTicketModal && openAddTicketBtn) {
            const openTicketModal = async () => {
                try {
                    const [usersResp, canchasResp] = await Promise.all([
                        fetch('../backend/get_users.php'),
                        fetch('../backend/inventory.php')
                    ]);
                    const usersData = await usersResp.json();
                    const canchasData = await canchasResp.json();

                    const userSelect = document.getElementById('ticket-user');
                    const canchaSelect = document.getElementById('ticket-cancha');

                    userSelect.innerHTML = '';
                    if (usersData.success) {
                        usersData.data.forEach(u => {
                            userSelect.innerHTML += `<option value="${u.id}">${u.nombre} (${u.email})</option>`;
                        });
                    }
                    canchaSelect.innerHTML = '';
                    if (canchasData.success) {
                        canchasData.data.forEach(c => {
                            canchaSelect.innerHTML += `<option value="${c.id}" data-precio="${c.precio}">${c.nombre} - ${formatCurrency(c.precio)}/h</option>`;
                        });
                        const firstOption = canchaSelect.querySelector('option');
                        if (firstOption) document.getElementById('ticket-total').value = firstOption.dataset.precio;
                    }
                    canchaSelect.addEventListener('change', () => {
                        const selected = canchaSelect.options[canchaSelect.selectedIndex];
                        if (selected?.dataset?.precio) document.getElementById('ticket-total').value = selected.dataset.precio;
                    });
                } catch (err) {
                    console.error('Error loading modal data:', err);
                }
                addTicketModal.classList.add('active');
            };

            const closeTicketModal = () => { addTicketModal.classList.remove('active'); addTicketForm.reset(); };
            openAddTicketBtn.addEventListener('click', openTicketModal);
            closeTicketModalBtn.addEventListener('click', closeTicketModal);
            cancelTicketModalBtn.addEventListener('click', closeTicketModal);
            addTicketModal.addEventListener('click', (e) => { if (e.target === addTicketModal) closeTicketModal(); });

            addTicketForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const submitBtn = addTicketForm.querySelector('button[type="submit"]');
                submitBtn.disabled = true;
                submitBtn.textContent = 'Creando...';

                const payload = {
                    usuario_id: document.getElementById('ticket-user').value,
                    cancha_id: document.getElementById('ticket-cancha').value,
                    fecha: document.getElementById('ticket-fecha').value,
                    total: parseFloat(document.getElementById('ticket-total').value),
                    estado: 'Pendiente'
                };

                try {
                    const response = await fetch('../backend/tickets.php', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload)
                    });
                    const result = await response.json();
                    if (result.success) {
                        showToast(`Reserva ${result.codigo} creada`, 'success');
                        closeTicketModal();
                        fetchTickets(currentFilter);
                    } else {
                        showToast(result.message, 'error');
                    }
                } catch (error) {
                    showToast('Error al crear reserva', 'error');
                }
                submitBtn.disabled = false;
                submitBtn.textContent = 'Crear Reserva';
            });
        }

        fetchTickets();
    }

    // --- 8. PAGE LOGIC: ADMIN DASHBOARD ---
    const adminRecentTicketsTbody = document.getElementById('admin-recent-tickets-tbody');
    if (adminRecentTicketsTbody) {
        const fetchStats = async () => {
            try {
                const response = await fetch('../backend/get_dashboard_stats.php');
                const result = await response.json();
                if (result.success) {
                    document.getElementById('kpi-courts').textContent = result.stats.total_courts;
                    document.getElementById('kpi-tickets').textContent = result.stats.total_tickets;
                    document.getElementById('kpi-income').textContent = formatCurrency(result.stats.total_income);

                    adminRecentTicketsTbody.innerHTML = '';
                    result.recent_tickets.forEach(t => {
                        adminRecentTicketsTbody.innerHTML += `
                            <tr>
                                <td>${t.id}</td>
                                <td>${t.user}</td>
                                <td>${t.assetName}</td>
                                <td>${getStatusBadge(t.estado)}</td>
                            </tr>
                        `;
                    });

                    // Update Weekly Chart
                    const chartArea = document.querySelector('.chart-area');
                    if (chartArea && result.stats.weekly_data) {
                        chartArea.innerHTML = '';
                        const maxCount = Math.max(...result.stats.weekly_data.map(d => d.count), 5); // at least 5 for scale
                        result.stats.weekly_data.forEach(d => {
                            const height = (d.count / maxCount) * 100;
                            chartArea.innerHTML += `
                                <div class="bar-wrapper">
                                    <div class="bar" style="height: ${height}%;" title="${d.count} reservas"></div>
                                    <span>${d.day}</span>
                                </div>
                            `;
                        });
                    }
                }
            } catch (err) {
                console.error('Stats error:', err);
            }
        };
        fetchStats();
    }

    // --- ADMIN SETTINGS LOGIC ---
    if (window.location.pathname.includes('admin/configuracion.html')) {
        const fetchSettings = async () => {
            try {
                const response = await fetch('../backend/settings.php');
                const result = await response.json();
                if (result.success) {
                    const data = result.data;
                    const inputs = document.querySelectorAll('#admin-settings-form input');
                    if (inputs[0]) inputs[0].value = data.complex_name;
                    if (inputs[1]) inputs[1].value = data.opening_time;
                    if (inputs[2]) inputs[2].value = data.closing_time;
                    if (inputs[3]) inputs[3].checked = data.auto_accept === '1';
                }
            } catch (err) {
                console.error('Settings fetch error:', err);
            }
        };
        fetchSettings();

        const saveSettingsBtn = document.querySelector('#admin-settings-form button.btn-primary');
        if (saveSettingsBtn) {
            saveSettingsBtn.addEventListener('click', async (e) => {
                e.preventDefault();
                const inputs = document.querySelectorAll('#admin-settings-form input');
                const payload = {
                    complex_name: inputs[0].value,
                    opening_time: inputs[1].value,
                    closing_time: inputs[2].value,
                    auto_accept: inputs[3].checked ? '1' : '0'
                };

                try {
                    const response = await fetch('../backend/settings.php', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload)
                    });
                    const result = await response.json();
                    if (result.success) {
                        showToast('Configuraciones guardadas', 'success');
                    } else {
                        showToast(result.message, 'error');
                    }
                } catch (err) {
                    showToast('Error al guardar', 'error');
                }
            });
        }
    }

    // --- USER PROFILE LOGIC ---
    if (window.location.pathname.includes('usuario/perfil.html')) {
        const fetchProfile = async () => {
            try {
                const response = await fetch('../backend/profile.php');
                const result = await response.json();
                if (result.success) {
                    const data = result.data;
                    const nameParts = data.nombre.split(' ');
                    const nameInput = document.querySelectorAll('input[type="text"]')[0];
                    const lastNameInput = document.querySelectorAll('input[type="text"]')[1];
                    const emailInput = document.querySelector('input[type="email"]');
                    
                    if (nameInput) nameInput.value = nameParts[0] || '';
                    if (lastNameInput) lastNameInput.value = nameParts.slice(1).join(' ') || '';
                    if (emailInput) emailInput.value = data.email;

                    // Update Sidebar/Header
                    const sidebarName = document.querySelector('.user-name');
                    if (sidebarName) sidebarName.textContent = data.nombre;
                }
            } catch (err) {
                console.error('Profile fetch error:', err);
            }
        };
        fetchProfile();

        const saveProfileBtn = document.getElementById('save-profile-btn');
        if (saveProfileBtn) {
            saveProfileBtn.addEventListener('click', async (e) => {
                e.preventDefault();
                const nameInput = document.querySelectorAll('input[type="text"]')[0].value;
                const lastNameInput = document.querySelectorAll('input[type="text"]')[1].value;
                const emailInput = document.querySelector('input[type="email"]').value;

                try {
                    const response = await fetch('../backend/profile.php', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ nombre: `${nameInput} ${lastNameInput}`.trim(), email: emailInput })
                    });
                    const result = await response.json();
                    if (result.success) {
                        showToast('Perfil actualizado correctamente', 'success');
                        const sidebarName = document.querySelector('.user-name');
                        if (sidebarName) sidebarName.textContent = `${nameInput} ${lastNameInput}`;
                    } else {
                        showToast(result.message, 'error');
                    }
                } catch (err) {
                    showToast('Error al guardar', 'error');
                }
            });
        }
    }

    // --- LOGOUT LOGIC ---
    const logoutBtn = document.getElementById('admin-logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            // Optional: call a logout backend if you want to destroy session on server
            window.location.href = '../login.html';
        });
    }

    // --- 9. NOTIFICATIONS LOGIC ---
    const notifBell = document.getElementById('notification-bell');
    const notifDropdown = document.getElementById('notif-dropdown');
    const notifBadge = document.getElementById('notif-badge');
    const markReadBtn = document.getElementById('mark-all-read');

    if (notifBell && notifDropdown) {
        notifBell.addEventListener('click', (e) => {
            e.stopPropagation();
            notifDropdown.classList.toggle('active');
        });

        document.addEventListener('click', () => {
            notifDropdown.classList.remove('active');
        });

        notifDropdown.addEventListener('click', (e) => e.stopPropagation());

        if (markReadBtn) {
            markReadBtn.addEventListener('click', () => {
                document.querySelectorAll('.notif-item.unread').forEach(item => {
                    item.classList.remove('unread');
                });
                if (notifBadge) notifBadge.style.display = 'none';
                window.showToast('Notificaciones marcadas como leídas', 'info');
            });
        }
    }
});

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const authSection = document.getElementById('auth-section');
    const dashboardSection = document.getElementById('dashboard-section');
    const authForm = document.getElementById('auth-form');
    const toggleAuthBtn = document.getElementById('toggle-auth');
    const authTitle = document.getElementById('auth-title');
    const authSubtitle = document.getElementById('auth-subtitle');
    const authBtnText = document.getElementById('auth-btn-text');
    const nameField = document.getElementById('name-field');
    const authToggleText = document.getElementById('auth-toggle-text');
    const alertContainer = document.getElementById('alert-container');
    const logoutBtn = document.getElementById('logout-btn');
    const welcomeMessage = document.getElementById('welcome-message');
    const usersTableBody = document.getElementById('users-table-body');
    const editModal = document.getElementById('edit-modal');
    const editForm = document.getElementById('edit-form');
    const cancelEditBtn = document.getElementById('cancel-edit');
    const closeModalIcon = document.getElementById('close-modal-icon');

    // State
    let isLoginMode = true;
    let currentUser = null;

    // Toggle Login/Register
    toggleAuthBtn.addEventListener('click', () => {
        isLoginMode = !isLoginMode;
        if (isLoginMode) {
            authTitle.textContent = 'Bienvenido';
            authSubtitle.textContent = 'Inicia sesión en tu cuenta';
            authBtnText.textContent = 'Ingresar';
            authToggleText.textContent = '¿No tienes cuenta?';
            toggleAuthBtn.textContent = 'Regístrate ahora';
            nameField.classList.add('hidden');
            document.getElementById('name').removeAttribute('required');
        } else {
            authTitle.textContent = 'Crear Cuenta';
            authSubtitle.textContent = 'Únete a SmartSchedule';
            authBtnText.textContent = 'Registrarse';
            authToggleText.textContent = '¿Ya tienes cuenta?';
            toggleAuthBtn.textContent = 'Inicia Sesión';
            nameField.classList.remove('hidden');
            document.getElementById('name').setAttribute('required', 'true');
        }
    });

    // Show Alert
    const showAlert = (message, isError = false) => {
        alertContainer.textContent = message;
        if (isError) {
            alertContainer.className = `mb-6 p-4 rounded-xl text-sm font-medium block animate-fade-in-up bg-red-50 text-red-600 border border-red-100`;
        } else {
            alertContainer.className = `mb-6 p-4 rounded-xl text-sm font-medium block animate-fade-in-up bg-green-50 text-green-600 border border-green-100`;
        }
        setTimeout(() => {
            alertContainer.classList.add('hidden');
            alertContainer.classList.remove('block');
        }, 3000);
    };

    // Auth Submit
    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const name = document.getElementById('name').value;

        const endpoint = isLoginMode ? '/api/login' : '/api/register';
        const payload = isLoginMode ? { email, password } : { name, email, password };

        // Disable button while fetching
        const btn = authForm.querySelector('button[type="submit"]');
        const originalText = authBtnText.textContent;
        authBtnText.textContent = 'Procesando...';
        btn.disabled = true;

        try {
            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();

            if (res.ok) {
                if (isLoginMode) {
                    currentUser = data.user;
                    showDashboard();
                } else {
                    showAlert('Registro exitoso. Ahora puedes iniciar sesión.');
                    toggleAuthBtn.click(); // Switch to login mode
                    authForm.reset();
                }
            } else {
                showAlert(data.error || 'Ocurrió un error', true);
            }
        } catch (error) {
            showAlert('Error de conexión con el servidor', true);
        } finally {
            authBtnText.textContent = originalText;
            btn.disabled = false;
        }
    });

    // Show Dashboard
    const showDashboard = () => {
        authSection.classList.add('hidden');
        dashboardSection.classList.remove('hidden');
        logoutBtn.classList.remove('hidden');
        welcomeMessage.innerHTML = `👤 Hola, <strong>${currentUser.name}</strong>`;
        fetchUsers();
    };

    // Logout
    logoutBtn.addEventListener('click', () => {
        currentUser = null;
        dashboardSection.classList.add('hidden');
        logoutBtn.classList.add('hidden');
        authSection.classList.remove('hidden');
        authForm.reset();
    });

    // Fetch Users
    const fetchUsers = async () => {
        try {
            const res = await fetch('/api/users');
            const users = await res.json();
            renderUsers(users);
        } catch (error) {
            showAlert('Error al cargar usuarios', true);
        }
    };

    // Render Users Table
    const renderUsers = (users) => {
        usersTableBody.innerHTML = '';
        users.forEach(user => {
            const tr = document.createElement('tr');
            tr.className = 'hover:bg-slate-50 transition-colors group';
            tr.innerHTML = `
                <td class="p-4 text-slate-500 font-mono text-sm border-b border-slate-50">#${user.id}</td>
                <td class="p-4 font-medium text-slate-800 border-b border-slate-50 flex items-center gap-3">
                    <div class="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-xs uppercase">
                        ${user.name.charAt(0)}
                    </div>
                    ${user.name}
                </td>
                <td class="p-4 text-slate-500 border-b border-slate-50">${user.email}</td>
                <td class="p-4 text-right border-b border-slate-50">
                    <div class="opacity-0 group-hover:opacity-100 transition-opacity flex justify-end gap-2">
                        <button class="edit-btn px-3 py-1.5 text-sm bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 font-medium transition" data-id="${user.id}" data-name="${user.name}" data-email="${user.email}">Editar</button>
                        <button class="delete-btn px-3 py-1.5 text-sm bg-red-50 text-red-600 rounded-lg hover:bg-red-100 font-medium transition" data-id="${user.id}">Eliminar</button>
                    </div>
                </td>
            `;
            usersTableBody.appendChild(tr);
        });

        // Attach event listeners to buttons
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', openEditModal);
        });
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', deleteUser);
        });
    };

    // Delete User
    const deleteUser = async (e) => {
        const id = e.target.getAttribute('data-id');
        if (confirm('¿Estás seguro de que deseas eliminar permanentemente este usuario?')) {
            try {
                const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
                if (res.ok) {
                    showAlert('Usuario eliminado correctamente');
                    fetchUsers();
                } else {
                    showAlert('Error al eliminar', true);
                }
            } catch (error) {
                showAlert('Error de conexión', true);
            }
        }
    };

    // Open Edit Modal
    const openEditModal = (e) => {
        const id = e.target.getAttribute('data-id');
        const name = e.target.getAttribute('data-name');
        const email = e.target.getAttribute('data-email');
        
        document.getElementById('edit-id').value = id;
        document.getElementById('edit-name').value = name;
        document.getElementById('edit-email').value = email;
        
        editModal.classList.remove('hidden');
    };

    // Close Edit Modal
    const closeModal = () => {
        editModal.classList.add('hidden');
    };
    
    cancelEditBtn.addEventListener('click', closeModal);
    closeModalIcon.addEventListener('click', closeModal);

    // Submit Edit Form
    editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('edit-id').value;
        const name = document.getElementById('edit-name').value;
        const email = document.getElementById('edit-email').value;

        // Disable button while fetching
        const btn = editForm.querySelector('button[type="submit"]');
        const originalText = btn.textContent;
        btn.textContent = 'Guardando...';
        btn.disabled = true;

        try {
            const res = await fetch(`/api/users/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email })
            });
            
            if (res.ok) {
                showAlert('Usuario actualizado exitosamente');
                closeModal();
                fetchUsers();
                
                // Update current user name in header if we edited ourselves
                if (currentUser && currentUser.id == id) {
                    currentUser.name = name;
                    welcomeMessage.innerHTML = `👤 Hola, <strong>${currentUser.name}</strong>`;
                }
            } else {
                const data = await res.json();
                showAlert(data.error || 'Error al actualizar', true);
            }
        } catch (error) {
            showAlert('Error de conexión', true);
        } finally {
            btn.textContent = originalText;
            btn.disabled = false;
        }
    });
});

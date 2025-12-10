const API_BASE_URL = window.location.hostname === 'localhost' 
    ? 'http://localhost:3000' 
    : 'http://api:3000';

const statusContainer = document.getElementById('status-container');
const itemsContainer = document.getElementById('items-container');
const checkStatusBtn = document.getElementById('check-status-btn');
const loadItemsBtn = document.getElementById('load-items-btn');
const addItemForm = document.getElementById('add-item-form');

async function apiRequest(url, options = {}) {
    try {
        const response = await fetch(url, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('Erreur API:', error);
        throw error;
    }
}

function showMessage(container, message, type = 'info') {
    const messageDiv = document.createElement('div');
    messageDiv.className = type;
    messageDiv.innerHTML = `
        <i class="fas fa-${type === 'error' ? 'exclamation-triangle' : type === 'success' ? 'check-circle' : 'info-circle'}"></i>
        ${message}
    `;
    
    const existingMessages = container.querySelectorAll('.error, .success');
    existingMessages.forEach(msg => msg.remove());
    
    container.insertBefore(messageDiv, container.firstChild);
    
    setTimeout(() => {
        if (messageDiv.parentNode) {
            messageDiv.remove();
        }
    }, 5000);
}

async function checkApiStatus() {
    try {
        checkStatusBtn.disabled = true;
        checkStatusBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Vérification...';
        
        const data = await apiRequest(`${API_BASE_URL}/status`);
        
        statusContainer.innerHTML = `
            <div class="status-indicator status-ok">
                <i class="fas fa-check-circle"></i>
                API Opérationnelle
            </div>
            <div class="status-info">
                <strong>Service:</strong> ${data.service}<br>
                <strong>Version:</strong> ${data.version}<br>
                <strong>Dernière vérification:</strong> ${new Date(data.timestamp).toLocaleString('fr-FR')}
            </div>
        `;
        
    } catch (error) {
        statusContainer.innerHTML = `
            <div class="status-indicator status-error">
                <i class="fas fa-times-circle"></i>
                API Indisponible
            </div>
            <div class="error">
                <strong>Erreur:</strong> ${error.message}
            </div>
        `;
    } finally {
        checkStatusBtn.disabled = false;
        checkStatusBtn.innerHTML = '<i class="fas fa-refresh"></i> Vérifier le statut';
    }
}

async function loadItems() {
    try {
        loadItemsBtn.disabled = true;
        loadItemsBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Chargement...';
        
        const data = await apiRequest(`${API_BASE_URL}/items`);
        
        if (data.success && data.data.length > 0) {
            const itemsHtml = data.data.map(item => `
                <div class="item">
                    <div class="item-title">${escapeHtml(item.title)}</div>
                    ${item.description ? `<div class="item-description">${escapeHtml(item.description)}</div>` : ''}
                    <div class="item-meta">
                        <span>ID: ${item.id}</span>
                        <span>Créé: ${new Date(item.created_at).toLocaleString('fr-FR')}</span>
                    </div>
                </div>
            `).join('');
            
            itemsContainer.innerHTML = `
                <div class="items-list">
                    ${itemsHtml}
                </div>
                <div class="status-info">
                    <i class="fas fa-info-circle"></i>
                    ${data.count} item(s) trouvé(s)
                </div>
            `;
        } else {
            itemsContainer.innerHTML = `
                <div class="status-info">
                    <i class="fas fa-info-circle"></i>
                    Aucun item trouvé. Ajoutez-en un nouveau !
                </div>
            `;
        }
        
    } catch (error) {
        itemsContainer.innerHTML = `
            <div class="error">
                <i class="fas fa-exclamation-triangle"></i>
                <strong>Erreur lors du chargement:</strong> ${error.message}
            </div>
        `;
    } finally {
        loadItemsBtn.disabled = false;
        loadItemsBtn.innerHTML = '<i class="fas fa-refresh"></i> Actualiser';
    }
}

async function addItem(title, description) {
    try {
        const data = await apiRequest(`${API_BASE_URL}/items`, {
            method: 'POST',
            body: JSON.stringify({
                title: title,
                description: description
            })
        });
        
        if (data.success) {
            showMessage(itemsContainer, 'Item ajouté avec succès !', 'success');
            setTimeout(loadItems, 1000);
        } else {
            throw new Error(data.error || 'Erreur lors de l\'ajout');
        }
        
    } catch (error) {
        showMessage(itemsContainer, `Erreur: ${error.message}`, 'error');
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

addItemForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const title = document.getElementById('item-title').value.trim();
    const description = document.getElementById('item-description').value.trim();
    
    if (!title) {
        showMessage(itemsContainer, 'Le titre est requis !', 'error');
        return;
    }
    
    const submitBtn = addItemForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Ajout...';
        
        await addItem(title, description);
        
        addItemForm.reset();
        
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
});

checkStatusBtn.addEventListener('click', checkApiStatus);
loadItemsBtn.addEventListener('click', loadItems);

document.addEventListener('DOMContentLoaded', () => {
    console.log('Frontend initialisé');
    console.log('API URL:', API_BASE_URL);
    
    checkApiStatus();
    loadItems();
    
    setInterval(() => {
        checkApiStatus();
        loadItems();
    }, 30000);
});

window.addEventListener('error', (e) => {
    console.error('Erreur JavaScript:', e.error);
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('Promesse rejetée:', e.reason);
});

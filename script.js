// Configuración y datos
const API_ENDPOINT = 'https://qtechtecnology.sytes.net/webhook/asistente-consulta';

// Datos de aseguradoras y planes basados en la tabla
const segurosData = {
    'RIMAC': {
        nameAseguradora: 'RIMAC',
        aseguradoraId: 'aseguradora1', // Identificador para envío a API
        planes: [
            { id: 'PLATINUM', namePlan: 'PLATINUM', planId: 'plan1' },
            { id: 'PREMIUM', namePlan: 'PREMIUM', planId: 'plan2' },
            { id: 'PLUS', namePlan: 'PLUS', planId: 'plan3' }
        ]
    }
};

// Variables globales
let selectedAseguradora = '';
let selectedPlan = '';
let userId = '';

// Elementos del DOM
const aseguradoraSelect = document.getElementById('aseguradora');
const planSelect = document.getElementById('plan');
const messageInput = document.getElementById('messageInput');
const sendButton = document.getElementById('sendButton');
const chatMessages = document.getElementById('chatMessages');
const loading = document.getElementById('loading');

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
});

function initializeApp() {
    // Generar ID único para el usuario
    userId = generateUniqueUserId();
    console.log('Usuario asignado con ID:', userId);
    
    // Mostrar hora inicial
    document.getElementById('initialTime').textContent = getCurrentTime();
    
    // Cargar aseguradoras
    loadAseguradoras();
}

// Función para generar un ID único de usuario
function generateUniqueUserId() {
    // Generar ID basado en timestamp + número aleatorio
    const timestamp = Date.now();
    const randomNum = Math.floor(Math.random() * 10000);
    return `user_${timestamp}_${randomNum}`;
}

function setupEventListeners() {
    // Evento para cambio de aseguradora
    aseguradoraSelect.addEventListener('change', function() {
        selectedAseguradora = this.value;
        loadPlanes();
        checkFormCompletion();
    });

    // Evento para cambio de plan
    planSelect.addEventListener('change', function() {
        selectedPlan = this.value;
        checkFormCompletion();
    });

    // Evento para enviar mensaje
    sendButton.addEventListener('click', sendMessage);
    
    // Evento para Enter en el input
    messageInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && !sendButton.disabled) {
            sendMessage();
        }
    });
}

function loadAseguradoras() {
    // Limpiar opciones existentes
    aseguradoraSelect.innerHTML = '<option value="">Selecciona una aseguradora</option>';
    
    // Agregar aseguradoras
    for (const aseguradora in segurosData) {
        const option = document.createElement('option');
        option.value = aseguradora;
        option.textContent = segurosData[aseguradora].nameAseguradora;
        aseguradoraSelect.appendChild(option);
    }
}

function loadPlanes() {
    // Limpiar planes
    planSelect.innerHTML = '<option value="">Selecciona un plan</option>';
    planSelect.disabled = true;
    selectedPlan = '';

    if (selectedAseguradora && segurosData[selectedAseguradora]) {
        // Habilitar selector de planes
        planSelect.disabled = false;
        
        // Agregar planes
        const planes = segurosData[selectedAseguradora].planes;
        planes.forEach(plan => {
            const option = document.createElement('option');
            option.value = plan.id;
            option.textContent = plan.namePlan;
            planSelect.appendChild(option);
        });
    }
}

function checkFormCompletion() {
    const isComplete = selectedAseguradora && selectedPlan;
    
    // Solo habilitar si no hay un indicador de escritura activo
    const isTyping = document.getElementById('typingIndicator');
    
    messageInput.disabled = !isComplete || isTyping;
    sendButton.disabled = !isComplete || isTyping;
    
    if (isComplete && !isTyping) {
        messageInput.placeholder = "Escribe tu consulta aquí...";
        messageInput.focus();
        
        // Agregar mensaje de confirmación
        if (!document.querySelector('.config-confirmation')) {
            addBotMessage(`Perfecto! Has seleccionado ${selectedAseguradora} - Plan ${selectedPlan}. Ahora puedes hacer tu consulta. 😊\n\n<small>Tu ID de sesión: ${userId}</small>`, 'config-confirmation');
        }
    } else if (!isComplete) {
        messageInput.placeholder = "Primero selecciona aseguradora y plan";
    } else if (isTyping) {
        messageInput.placeholder = "Esperando respuesta...";
    }
}

async function sendMessage() {
    const message = messageInput.value.trim();
    
    if (!message || !selectedAseguradora || !selectedPlan) {
        return;
    }

    // Agregar mensaje del usuario
    addUserMessage(message);
    
    // Limpiar input
    messageInput.value = '';
    
    // Mostrar indicador de escritura del bot
    showTypingIndicator();
    
    try {
        // Obtener los identificadores correctos para envío a API
        const aseguradoraData = segurosData[selectedAseguradora];
        const planData = aseguradoraData.planes.find(p => p.id === selectedPlan);
        
        // Preparar datos para la API con los identificadores de la primera columna
        const requestData = {
            user_id: userId, // ID único del usuario
            aseguradora: aseguradoraData.aseguradoraId, // Envía "aseguradora1"
            plan: planData.planId, // Envía "plan1", "plan2", o "plan3"
            consulta: message
        };

        console.log('Enviando datos a API:', requestData); // Para debugging

        // Hacer la consulta a la API
        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestData)
        });

        if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        
        // Mostrar respuesta del bot
        hideTypingIndicator();
        addBotMessage(data.respuesta || data.response || 'Respuesta recibida del servidor');
        
    } catch (error) {
        console.error('Error al consultar la API:', error);
        hideTypingIndicator();
        
        let errorMessage = 'Lo siento, hubo un problema al procesar tu consulta. ';
        
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            errorMessage += 'Por favor, verifica tu conexión a internet.';
        } else if (error.message.includes('404')) {
            errorMessage += 'El servicio no está disponible en este momento.';
        } else if (error.message.includes('500')) {
            errorMessage += 'Error interno del servidor. Intenta nuevamente en unos minutos.';
        } else {
            errorMessage += 'Intenta nuevamente en unos momentos.';
        }
        
        addBotMessage(errorMessage, 'error-message');
    }
}

function addUserMessage(message) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message user-message';
    
    messageDiv.innerHTML = `
        <div class="message-content">
            <p>${escapeHtml(message)}</p>
        </div>
        <div class="message-time">${getCurrentTime()}</div>
    `;
    
    chatMessages.appendChild(messageDiv);
    scrollToBottom();
}

function addBotMessage(message, extraClass = '') {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message bot-message ${extraClass}`;
    
    // Verificar si el mensaje contiene HTML simple o formato Markdown
    const hasHTML = message.includes('<small>')  || message.includes('<br>') || message.includes('\n');
    const hasMarkdown = message.includes('**') || message.includes('*') || message.includes('_');
    
    if (hasHTML || hasMarkdown) {
        // Procesar formato Markdown
        let processedMessage = message;
        
        // Convertir **texto** a <strong>texto</strong> (negritas)
        processedMessage = processedMessage.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        
        // Convertir *texto* a <em>texto</em> (cursiva) - solo si no está dentro de **
        processedMessage = processedMessage.replace(/(?<!\*)\*([^*]+?)\*(?!\*)/g, '<em>$1</em>');
        
        // Procesar saltos de línea y HTML simple
        processedMessage = processedMessage
            .replace(/\n/g, '<br>')
            .replace(/<small>/g, '<small style="color: #6c757d; font-size: 0.8rem;">')
            .replace(/<\/small>/g, '</small>');
        
        messageDiv.innerHTML = `
            <div class="message-content">
                <div>${processedMessage}</div>
            </div>
            <div class="message-time">${getCurrentTime()}</div>
        `;
    } else {
        messageDiv.innerHTML = `
            <div class="message-content">
                <p>${escapeHtml(message)}</p>
            </div>
            <div class="message-time">${getCurrentTime()}</div>
        `;
    }
    
    chatMessages.appendChild(messageDiv);
    scrollToBottom();
}

function showLoading() {
    loading.style.display = 'block';
    sendButton.disabled = true;
    messageInput.disabled = true;
}

function hideLoading() {
    loading.style.display = 'none';
    sendButton.disabled = false;
    messageInput.disabled = false;
    messageInput.focus();
}

function showTypingIndicator() {
    // Remover indicador previo si existe
    const existingIndicator = document.querySelector('.typing-indicator');
    if (existingIndicator) {
        existingIndicator.remove();
    }

    const typingDiv = document.createElement('div');
    typingDiv.className = 'message typing-indicator';
    typingDiv.id = 'typingIndicator';
    
    typingDiv.innerHTML = `
        <div class="message-content">
            <span class="typing-text">ChatBot está escribiendo</span>
            <div class="typing-dots">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;
    
    chatMessages.appendChild(typingDiv);
    scrollToBottom();
    
    // Desactivar entrada de chat
    messageInput.disabled = true;
    sendButton.disabled = true;
    messageInput.placeholder = "Esperando respuesta...";
}

function hideTypingIndicator() {
    const typingIndicator = document.getElementById('typingIndicator');
    if (typingIndicator) {
        typingIndicator.remove();
    }
    
    // Reactivar entrada de chat
    messageInput.disabled = false;
    sendButton.disabled = false;
    messageInput.placeholder = "Escribe tu consulta aquí...";
    messageInput.focus();
}

function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function getCurrentTime() {
    const now = new Date();
    return now.toLocaleTimeString('es-ES', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Función para agregar más aseguradoras dinámicamente
function addAseguradora(name, nameAseguradora, aseguradoraId, planes) {
    segurosData[name] = {
        nameAseguradora: nameAseguradora,
        aseguradoraId: aseguradoraId,
        planes: planes
    };
    loadAseguradoras();
}

// Función para expandir datos (puede ser útil para cargar desde API)
async function loadDataFromAPI() {
    try {
        // Aquí podrías cargar los datos desde una API
        // const response = await fetch('/api/seguros-data');
        // const data = await response.json();
        // segurosData = data;
        // loadAseguradoras();
        
        console.log('Datos cargados correctamente');
    } catch (error) {
        console.error('Error al cargar datos:', error);
    }
}

// Función para obtener el ID del usuario actual
function getUserId() {
    return userId;
}

// Función para regenerar ID de usuario (útil para nueva sesión)
function regenerateUserId() {
    userId = generateUniqueUserId();
    console.log('Nuevo ID de usuario generado:', userId);
    return userId;
}

// Exportar funciones para uso externo si es necesario
window.ChatBot = {
    addAseguradora,
    loadDataFromAPI,
    getUserId,
    regenerateUserId,
    segurosData
};

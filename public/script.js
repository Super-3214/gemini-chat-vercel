document.addEventListener('DOMContentLoaded', () => {
    // --- Referencias a elementos del DOM ---
    const pageLoader = document.getElementById('page-loader');
    const appLayout = document.querySelector('.app-layout');
    const toggleSidebarBtn = document.getElementById('toggle-sidebar-btn');
    const chatForm = document.getElementById('chat-form');
    const promptInput = document.getElementById('prompt-input');
    const submitBtn = document.getElementById('submit-btn');
    const stopBtn = document.getElementById('stop-btn');
    const inputContainer = document.getElementById('input-container');
    const chatHistory = document.getElementById('chat-history');
    const newChatBtn = document.getElementById('new-chat-btn');
    const historyList = document.getElementById('history-list');
    const confirmModal = document.getElementById('custom-confirm-modal');
    const confirmMessage = document.getElementById('confirm-message');
    const confirmYesBtn = document.getElementById('confirm-yes-btn');
    const confirmNoBtn = document.getElementById('confirm-no-btn');

    let chats = [], currentChatId = null, streamingInterval = null;

    // --- Lógica del Chat ---
    const saveChats = () => localStorage.setItem('gemini-chat-history', JSON.stringify(chats));
    const loadChats = () => {
        const savedChats = localStorage.getItem('gemini-chat-history');
        if (savedChats) chats = JSON.parse(savedChats);
    };

    const renderHistorySidebar = () => {
        historyList.innerHTML = '';
        chats.forEach(chat => {
            const li = document.createElement('li');
            li.classList.add('history-item');
            if (chat.id === currentChatId) li.classList.add('active-chat');
            li.dataset.chatId = chat.id;
            const p = document.createElement('p');
            p.textContent = chat.title;
            const deleteBtn = document.createElement('button');
            deleteBtn.classList.add('delete-chat-btn');
            deleteBtn.innerHTML = '&times;';
            deleteBtn.title = 'Eliminar chat';
            li.appendChild(p);
            li.appendChild(deleteBtn);
            historyList.appendChild(li);
        });
    };
    
    const renderChatMessages = () => {
        chatHistory.innerHTML = '';
        const currentChat = chats.find(chat => chat.id === currentChatId);
        if (currentChat && currentChat.messages.length > 0) {
            currentChat.messages.forEach(addMessageToDOM);
        } else {
            chatHistory.innerHTML = '<div class="welcome-message"><h1>Gemini AI</h1><p>¿Cómo puedo ayudarte hoy?</p></div>';
        }
        chatHistory.scrollTop = chatHistory.scrollHeight;
    };

    const addMessageToDOM = (msg) => {
        const welcome = chatHistory.querySelector('.welcome-message');
        if (welcome) welcome.remove();

        const wrapper = document.createElement('div');
        wrapper.classList.add('message-wrapper', `${msg.role}-message-wrapper`);
        wrapper.dataset.messageId = msg.id;

        const messageDiv = document.createElement('div');
        messageDiv.classList.add('message', `${msg.role}-message`);
        
        const contentDiv = document.createElement('div');
        contentDiv.classList.add('message-content');
        contentDiv.textContent = msg.content;
        
        const actionsDiv = document.createElement('div');
        actionsDiv.classList.add('message-actions');

        if (msg.role === 'ai') {
            actionsDiv.innerHTML = `<button class="action-btn copy-btn" title="Copiar"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>`;
        } else {
            actionsDiv.innerHTML = `<button class="action-btn edit-btn" title="Editar"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg></button><button class="action-btn delete-btn" title="Borrar"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>`;
        }

        messageDiv.appendChild(contentDiv);
        wrapper.appendChild(messageDiv);
        wrapper.appendChild(actionsDiv);
        chatHistory.appendChild(wrapper);
        return wrapper;
    };
    
    // --- Lógica de Acciones de Mensaje ---
    chatHistory.addEventListener('click', (e) => {
        const target = e.target.closest('.action-btn');
        if (!target) return;
        const wrapper = e.target.closest('.message-wrapper');
        const messageId = wrapper.dataset.messageId;

        if (target.classList.contains('copy-btn')) handleCopy(wrapper);
        if (target.classList.contains('delete-btn')) handleDeleteMessage(messageId);
        if (target.classList.contains('edit-btn')) handleEditMessage(wrapper, messageId);
    });

    const handleCopy = (wrapper) => {
        const content = wrapper.querySelector('.message-content').textContent;
        navigator.clipboard.writeText(content).then(() => {
            const btn = wrapper.querySelector('.copy-btn');
            btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
            setTimeout(() => {
                btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;
            }, 2000);
        });
    };

    const handleDeleteMessage = async (messageId) => {
        const currentChat = chats.find(c => c.id === currentChatId);
        if (!currentChat) return;
        const messageIndex = currentChat.messages.findIndex(m => m.id == messageId);
        if (messageIndex !== -1) {
            currentChat.messages.splice(messageIndex, 1);
            saveChats();
            renderChatMessages();
        }
    };
    
    const handleEditMessage = (wrapper, messageId) => {
        wrapper.classList.add('editing');
        const contentDiv = wrapper.querySelector('.message-content');
        const originalText = contentDiv.textContent;
        contentDiv.classList.add('hidden');

        const editArea = document.createElement('textarea');
        editArea.className = 'edit-textarea';
        editArea.value = originalText;
        editArea.rows = Math.min(10, originalText.split('\n').length);
        
        const controlsDiv = document.createElement('div');
        controlsDiv.className = 'edit-controls';
        const saveBtn = document.createElement('button');
        saveBtn.className = 'edit-btn save-edit-btn';
        saveBtn.textContent = 'Guardar';
        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'edit-btn cancel-edit-btn';
        cancelBtn.textContent = 'Cancelar';
        controlsDiv.append(saveBtn, cancelBtn);
        
        wrapper.querySelector('.message').append(editArea, controlsDiv);
        editArea.focus();

        const closeEdit = () => renderChatMessages();
        
        saveBtn.onclick = () => {
            const newText = editArea.value.trim();
            if (newText) {
                const currentChat = chats.find(c => c.id === currentChatId);
                if (currentChat) {
                    const message = currentChat.messages.find(m => m.id == messageId);
                    if (message) {
                        message.content = newText;
                        saveChats();
                    }
                }
            }
            closeEdit();
        };
        cancelBtn.onclick = closeEdit;
    };

    // --- Lógica de Stream y Detener ---
    const streamText = (element, text) => {
        let index = 0;
        element.textContent = '';
        stopStreaming();
        streamingInterval = setInterval(() => {
            if (index < text.length) {
                element.textContent += text.charAt(index);
                index++;
                chatHistory.scrollTop = chatHistory.scrollHeight;
            } else {
                stopStreaming();
            }
        }, 20);
    };

    const stopStreaming = () => {
        if (streamingInterval) {
            clearInterval(streamingInterval);
            streamingInterval = null;
        }
        inputContainer.classList.remove('hidden');
        stopBtn.classList.add('hidden');
    };

    // --- Lógica Principal (Envío, Modal, etc.) ---
    const showCustomConfirm = (message) => {
        return new Promise((resolve) => {
            confirmMessage.textContent = message;
            confirmModal.classList.remove('hidden');
            const handleYes = () => { confirmModal.classList.add('hidden'); resolve(true); cleanup(); };
            const handleNo = () => { confirmModal.classList.add('hidden'); resolve(false); cleanup(); };
            const cleanup = () => {
                confirmYesBtn.removeEventListener('click', handleYes);
                confirmNoBtn.removeEventListener('click', handleNo);
            };
            confirmYesBtn.addEventListener('click', handleYes);
            confirmNoBtn.addEventListener('click', handleNo);
        });
    };

    const deleteChat = async (chatId) => {
        const confirmed = await showCustomConfirm('¿Estás seguro de que quieres eliminar este chat? Esta acción no se puede deshacer.');
        if (confirmed) {
            chats = chats.filter(chat => chat.id !== chatId);
            if (currentChatId === chatId) startNewChat();
            saveChats();
            renderHistorySidebar();
        }
    };

    const handleChatSubmit = async (e) => {
        e.preventDefault();
        const prompt = promptInput.value.trim();
        if (!prompt) return;

        promptInput.value = '';
        promptInput.style.height = 'auto';
        submitBtn.disabled = true;

        if (currentChatId === null) {
            currentChatId = Date.now().toString();
            chats.unshift({ id: currentChatId, title: prompt.substring(0, 30) + (prompt.length > 30 ? '...' : ''), messages: [] });
            chatHistory.innerHTML = ''; 
        }
        
        const currentChat = chats.find(chat => chat.id === currentChatId);
        
        const userMessage = { role: 'user', content: prompt, id: Date.now() };
        currentChat.messages.push(userMessage);
        addMessageToDOM(userMessage);
        
        const aiMessagePlaceholder = { role: 'ai', content: '...', id: Date.now() };
        const aiMessageWrapper = addMessageToDOM(aiMessagePlaceholder);
        
        const aiMessageDiv = aiMessageWrapper.querySelector('.message');
        const aiContentDiv = aiMessageWrapper.querySelector('.message-content');
        aiMessageDiv.classList.add('loading-animation');
        chatHistory.scrollTop = chatHistory.scrollHeight;
        
        inputContainer.classList.add('hidden');
        stopBtn.classList.remove('hidden');

        try {
            const response = await fetch('/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt }) });
            if (!response.ok) throw new Error((await response.json()).error || 'Error del servidor');
            
            const data = await response.json();
            
            aiMessagePlaceholder.content = data.text;
            currentChat.messages.push(aiMessagePlaceholder);
            
            aiMessageDiv.classList.remove('loading-animation');
            streamText(aiContentDiv, data.text);

        } catch (error) {
            aiMessagePlaceholder.content = `Error: ${error.message}`;
            currentChat.messages.push(aiMessagePlaceholder);

            stopStreaming();
            aiMessageDiv.classList.remove('loading-animation');
            aiContentDiv.textContent = `Error: ${error.message}`;
        } finally {
            const placeholderIndex = currentChat.messages.findIndex(m => m.content === '...');
            if (placeholderIndex > -1) {
                currentChat.messages.splice(placeholderIndex, 1);
            }
            saveChats();
            renderHistorySidebar();
            promptInput.focus();
        }
    };

    const startNewChat = () => { currentChatId = null; renderChatMessages(); renderHistorySidebar(); promptInput.focus(); };
    const switchChat = (chatId) => { currentChatId = chatId; renderChatMessages(); renderHistorySidebar(); };
    
    // --- Event Listeners ---
    chatForm.addEventListener('submit', handleChatSubmit);
    newChatBtn.addEventListener('click', startNewChat);
    stopBtn.addEventListener('click', stopStreaming);
    toggleSidebarBtn.addEventListener('click', () => appLayout.classList.toggle('sidebar-hidden'));
    historyList.addEventListener('click', (e) => {
        const historyItem = e.target.closest('.history-item');
        if (!historyItem) return;
        const chatId = historyItem.dataset.chatId;
        if (e.target.classList.contains('delete-chat-btn')) {
            deleteChat(chatId);
        } else {
            switchChat(chatId);
        }
    });
    promptInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            chatForm.dispatchEvent(new Event('submit', { cancelable: true }));
        }
    });
    promptInput.addEventListener('input', () => {
        promptInput.style.height = 'auto';
        promptInput.style.height = `${promptInput.scrollHeight}px`;
        submitBtn.disabled = promptInput.value.trim() === '';
    });

    // --- Inicialización ---
    loadChats();
    renderHistorySidebar();
    renderChatMessages();
    submitBtn.disabled = true;
    pageLoader.classList.add('hidden');
});
document.addEventListener('DOMContentLoaded', () => {
    // Selectors
    const chatbotTrigger = document.getElementById('chatbot-trigger');
    const chatbotPopup = document.getElementById('chatbot-popup');
    const closeBtn = document.getElementById('chatbot-close');
    const sendBtn = document.getElementById('chatbot-send-btn');
    const input = document.getElementById('chatbot-input');
    const messagesContainer = document.getElementById('chatbot-messages');

    if (!chatbotPopup) return;

    // 1. Open Toggle via Floating Button
    if (chatbotTrigger) {
        chatbotTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            if (chatbotPopup.classList.contains('open')) {
                chatbotPopup.classList.remove('open');
            } else {
                chatbotPopup.classList.add('open');
                if (input) input.focus();
            }
        });
    }

    // 2. Close Button inside popup
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            chatbotPopup.classList.remove('open');
        });
    }

    // 3. Close on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && chatbotPopup.classList.contains('open')) {
            chatbotPopup.classList.remove('open');
        }
    });

    // 4. Send Message Logic
    async function sendMessage() {
        if (!input) return;
        const text = input.value.trim();
        if (!text) return;

        // User Message
        appendMessage(text, 'user');
        input.value = '';
        input.disabled = true;
        if (sendBtn) sendBtn.disabled = true;

        // Typing Indicator
        const typingId = showTypingIndicator();

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text })
            });

            removeTypingIndicator(typingId);

            if (!response.ok) {
                let errorMsg = "Sorry, something went wrong.";
                try {
                    const errData = await response.json();
                    errorMsg = errData.error || errorMsg;
                } catch (e) { }
                appendMessage(errorMsg, 'bot');
                return;
            }

            // Stream response
            if (!response.body) {
                appendMessage("No response from server.", 'bot');
                return;
            }
            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            // Create a bot message container to stream into
            const botMessageDiv = document.createElement('div');
            botMessageDiv.className = 'message bot-message';
            if (messagesContainer) {
                messagesContainer.appendChild(botMessageDiv);
                messagesContainer.scrollTop = messagesContainer.scrollHeight;
            }

            let fullReply = "";

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                if (chunk) {
                    fullReply += chunk;
                    botMessageDiv.textContent = fullReply;
                    if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight;
                }
            }

        } catch (error) {
            removeTypingIndicator(typingId);
            appendMessage("Error: " + error.message, 'bot');
        } finally {
            if (input) {
                input.disabled = false;
                input.focus();
            }
            if (sendBtn) sendBtn.disabled = false;
        }
    }

    // Attach Send Listeners
    if (sendBtn) {
        sendBtn.addEventListener('click', sendMessage);
    }

    if (input) {
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') sendMessage();
        });
    }

    // Helper Functions
    function appendMessage(text, sender) {
        if (!messagesContainer) return;
        const div = document.createElement('div');
        div.className = `message ${sender}-message`;
        div.textContent = text;
        messagesContainer.appendChild(div);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    function showTypingIndicator() {
        if (!messagesContainer) return null;
        const div = document.createElement('div');
        div.className = 'typing-indicator';
        div.id = 'typing-indicator-' + Date.now();
        div.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
        messagesContainer.appendChild(div);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        return div.id;
    }

    function removeTypingIndicator(id) {
        if (!id) return;
        const el = document.getElementById(id);
        if (el) el.remove();
    }
});

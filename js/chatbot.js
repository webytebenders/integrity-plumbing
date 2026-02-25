/* ============================================
   INTEGRITY PLUMBING — AI Chatbot Widget
   ============================================ */

(function() {
    'use strict';

    /* --- Build Chat Widget DOM --- */
    var widget = document.createElement('div');
    widget.id = 'chatbot-widget';
    widget.innerHTML =
        '<button id="chatbot-bubble" class="chatbot-bubble" aria-label="Open chat">' +
            '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>' +
            '<span class="bubble-tooltip">Chat with us!</span>' +
        '</button>' +
        '<div id="chatbot-window" class="chatbot-window" role="dialog" aria-modal="true" aria-label="Chat with Integrity Plumbing" style="display:none;">' +
            '<div class="chatbot-header">' +
                '<div class="chatbot-header-info">' +
                    '<span class="chatbot-title">Integrity Plumbing</span>' +
                    '<span class="chatbot-status">Online</span>' +
                '</div>' +
                '<button id="chatbot-close" class="chatbot-close" aria-label="Close chat">' +
                    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
                '</button>' +
            '</div>' +
            '<div id="chatbot-messages" class="chatbot-messages" role="log" aria-live="polite" aria-label="Chat messages"></div>' +
            '<div id="chatbot-quick-replies" class="chatbot-quick-replies">' +
                '<button class="quick-reply" data-message="I need a quote">Get a Quote</button>' +
                '<button class="quick-reply" data-message="What services do you offer?">Our Services</button>' +
                '<button class="quick-reply" data-message="What areas do you serve?">Service Area</button>' +
                '<button class="quick-reply" data-message="I have an emergency">Emergency</button>' +
            '</div>' +
            '<div class="chatbot-input-area">' +
                '<input type="text" id="chatbot-input" class="chatbot-input" placeholder="Type your message..." aria-label="Chat message">' +
                '<button id="chatbot-send" class="chatbot-send" aria-label="Send message">' +
                    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>' +
                '</button>' +
            '</div>' +
        '</div>';

    document.body.appendChild(widget);

    /* --- Elements --- */
    var bubble = document.getElementById('chatbot-bubble');
    var chatWindow = document.getElementById('chatbot-window');
    var closeBtn = document.getElementById('chatbot-close');
    var messagesContainer = document.getElementById('chatbot-messages');
    var input = document.getElementById('chatbot-input');
    var sendBtn = document.getElementById('chatbot-send');
    var quickReplies = document.getElementById('chatbot-quick-replies');

    /* --- Demo Mode Responses --- */
    var demoResponses = {
        'quote': "Every job is different, so I can't give an exact price. But here's the good news — we offer FREE estimates! Just give Don a call at (918) 955-4160, or fill out the contact form on this page and he'll get back to you quickly.",
        'services': "We handle pretty much everything plumbing! That includes:\n\n- Drain & sewer cleaning\n- Water heater repair & replacement\n- Slab leak detection\n- Gas line service\n- Kitchen & bath remodeling\n- Emergency plumbing\n- And 20+ more services!\n\nCheck out the Services section above for the full list.",
        'area': "We serve Owasso, Tulsa, Broken Arrow, Jenks, Bixby, Sand Springs, Sapulpa, Claremore, Collinsville, Skiatook, Catoosa, and surrounding areas. If you're not sure, just give us a call at (918) 955-4160!",
        'emergency': "If you have a plumbing emergency, please call us right away at (918) 955-4160. Don will do his best to get to you as quickly as possible. If you smell gas, leave the area immediately and call 911.",
        'hours': "Our regular hours are:\nMon-Fri: 7:00 AM - 6:00 PM\nSat: 8:00 AM - 2:00 PM\n\nFor emergencies, call (918) 955-4160 anytime.",
        'default': "Great question! I'd want to make sure I give you the right info. For the best answer, give Don a call at (918) 955-4160 or fill out the contact form below. He's happy to help!"
    };

    function getDemoResponse(message) {
        var lower = message.toLowerCase();
        if (lower.indexOf('quote') !== -1 || lower.indexOf('price') !== -1 || lower.indexOf('cost') !== -1 || lower.indexOf('estimate') !== -1) return demoResponses.quote;
        if (lower.indexOf('service') !== -1 || lower.indexOf('offer') !== -1 || lower.indexOf('do you do') !== -1) return demoResponses.services;
        if (lower.indexOf('area') !== -1 || lower.indexOf('serve') !== -1 || lower.indexOf('location') !== -1 || lower.indexOf('where') !== -1) return demoResponses.area;
        if (lower.indexOf('emergency') !== -1 || lower.indexOf('urgent') !== -1 || lower.indexOf('leak') !== -1 || lower.indexOf('flood') !== -1) return demoResponses.emergency;
        if (lower.indexOf('hour') !== -1 || lower.indexOf('open') !== -1 || lower.indexOf('when') !== -1 || lower.indexOf('time') !== -1) return demoResponses.hours;
        return demoResponses.default;
    }

    /* --- Chat Functions --- */
    function addMessage(text, isUser) {
        var msg = document.createElement('div');
        msg.className = 'chat-message ' + (isUser ? 'user-message' : 'bot-message');
        msg.textContent = text;
        messagesContainer.appendChild(msg);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    function addTypingIndicator() {
        var typing = document.createElement('div');
        typing.className = 'chat-message bot-message typing-indicator';
        typing.id = 'typing-indicator';
        typing.innerHTML = '<span></span><span></span><span></span>';
        messagesContainer.appendChild(typing);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    function removeTypingIndicator() {
        var typing = document.getElementById('typing-indicator');
        if (typing) typing.remove();
    }

    function sendMessage(text) {
        if (!text.trim()) return;
        addMessage(text, true);
        input.value = '';
        quickReplies.style.display = 'none';

        addTypingIndicator();

        // Try API first, fall back to demo
        var xhr = new XMLHttpRequest();
        xhr.open('POST', '/php/chatbot-proxy.php', true);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.timeout = 10000;

        xhr.onload = function() {
            removeTypingIndicator();
            try {
                var data = JSON.parse(xhr.responseText);
                if (data.success && data.response) {
                    addMessage(data.response, false);
                } else {
                    addMessage(getDemoResponse(text), false);
                }
            } catch (e) {
                addMessage(getDemoResponse(text), false);
            }
        };

        xhr.onerror = function() {
            removeTypingIndicator();
            addMessage(getDemoResponse(text), false);
        };

        xhr.ontimeout = function() {
            removeTypingIndicator();
            addMessage(getDemoResponse(text), false);
        };

        try {
            xhr.send(JSON.stringify({ message: text }));
        } catch (e) {
            // If no server, use demo mode
            setTimeout(function() {
                removeTypingIndicator();
                addMessage(getDemoResponse(text), false);
            }, 1000);
        }
    }

    /* --- Open / Close --- */
    function openChat() {
        chatWindow.style.display = 'flex';
        bubble.style.display = 'none';
        input.focus();

        // Welcome message on first open
        if (messagesContainer.children.length === 0) {
            addMessage("Hey there! I'm Integrity Plumbing's virtual assistant. How can I help you today?", false);
        }
    }

    function closeChat() {
        chatWindow.style.display = 'none';
        bubble.style.display = 'flex';
        bubble.focus();
    }

    /* --- Event Listeners --- */
    bubble.addEventListener('click', openChat);
    closeBtn.addEventListener('click', closeChat);

    sendBtn.addEventListener('click', function() {
        sendMessage(input.value);
    });

    input.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') sendMessage(input.value);
    });

    quickReplies.addEventListener('click', function(e) {
        var btn = e.target.closest('.quick-reply');
        if (btn) sendMessage(btn.dataset.message);
    });

    // Escape key closes the chat window
    chatWindow.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeChat();
            return;
        }

        // Focus trap: Tab cycles within the chat window
        if (e.key === 'Tab') {
            var focusable = chatWindow.querySelectorAll('button, input, [tabindex]:not([tabindex="-1"])');
            if (focusable.length === 0) return;
            var first = focusable[0];
            var last = focusable[focusable.length - 1];

            if (e.shiftKey) {
                if (document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                }
            } else {
                if (document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        }
    });
})();

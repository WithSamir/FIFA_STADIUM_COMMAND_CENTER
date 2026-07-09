/**
 * @fileoverview Fan Assistant Chat UI Module v2.0
 *
 * Manages the multilingual AI chat interface with chat avatars,
 * typing indicators, and quick prompt buttons.
 *
 * ACCESSIBILITY:
 * - Chat messages container uses role="log" + aria-live="polite"
 *   so screen readers announce new messages automatically.
 * - Enter key sends messages, Escape key clears input.
 * - Loading indicator uses aria-label for screen reader context.
 * - All dynamic content is escaped before DOM insertion.
 */

/* eslint-disable no-unused-vars */

/**
 * Initialises the fan assistant chat module.
 *
 * Binds event listeners for the chat form, FAQ buttons, and
 * loads the frequently asked questions sidebar.
 */
function initFanAssistant() {
  var chatForm = document.getElementById('chat-form');
  if (chatForm) {
    chatForm.addEventListener('submit', handleChatSubmit);
  }

  /* Load FAQ list */
  loadFAQs();

  /* Set up keyboard shortcuts for chat input */
  var chatInput = document.getElementById('chat-input');
  if (chatInput) {
    chatInput.addEventListener('keydown', function (event) {
      /* Escape clears the input field */
      if (event.key === 'Escape') {
        chatInput.value = '';
        event.preventDefault();
      }
    });
  }
}

/**
 * Handles the chat form submission.
 *
 * 1. Renders the user's message in the chat log.
 * 2. Shows a loading indicator.
 * 3. Sends the query to the backend fan assistant API.
 * 4. Renders the AI response.
 *
 * @param {Event} event — The form submit event.
 */
async function handleChatSubmit(event) {
  event.preventDefault();

  var chatInput = document.getElementById('chat-input');
  var query = chatInput.value.trim();

  if (!query) return;

  /* Disable inputs to prevent spamming while AI responds */
  var sendBtn = document.getElementById('btn-send-chat');
  if (chatInput) chatInput.disabled = true;
  if (sendBtn) sendBtn.disabled = true;

  /* Render user message */
  addChatMessage(query, 'user');
  chatInput.value = '';
  chatInput.blur(); // Dismiss mobile keyboard

  /* Show loading indicator */
  var loadingId = addLoadingMessage();

  var stadiumSelect = document.getElementById('stadium-select');
  var stadiumId = stadiumSelect ? stadiumSelect.value : undefined;

  try {
    var data = await apiRequest('/api/assistant/query', {
      method: 'POST',
      body: JSON.stringify({
        query: query,
        stadiumId: stadiumId,
      }),
    });

    /* Remove loading indicator */
    removeMessage(loadingId);

    var response = data.data;
    var extras = [];

    if (response.detectedLanguage) {
      extras.push(response.detectedLanguage.toUpperCase());
    }
    if (response.cached) {
      extras.push('cached');
    }

    var suffix = extras.length > 0 ? '\n\n*[' + extras.join(' · ') + ']*' : '';
    addChatMessage(response.response + suffix, 'bot');
  } catch (error) {
    removeMessage(loadingId);
    addChatMessage('Sorry, I encountered an error. Please try again.', 'bot');
  } finally {
    /* Re-enable inputs */
    if (chatInput) chatInput.disabled = false;
    if (sendBtn) sendBtn.disabled = false;
    if (chatInput && window.innerWidth > 768) {
      chatInput.focus(); // Only refocus on non-mobile to avoid keyboard popping up
    }
  }
}

/**
 * Adds a message to the chat log.
 *
 * Messages are appended to the chat container which has
 * aria-live="polite", so screen readers will announce the
 * new message content after the current speech finishes.
 *
 * @param {string} text — Message text.
 * @param {string} type — 'user', 'bot', or 'system'.
 * @returns {string} The generated message element ID.
 */
function addChatMessage(text, type) {
  var container = document.getElementById('chat-messages');
  if (!container) return '';

  var messageId = 'msg-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
  var cssClass = 'chat-message chat-message-' + type;

  var messageEl = document.createElement('div');
  messageEl.className = cssClass;
  messageEl.id = messageId;
  messageEl.setAttribute('role', type === 'bot' ? 'status' : 'none');

  /* Avatar */
  var avatarEl = document.createElement('div');
  avatarEl.className = 'chat-avatar';
  avatarEl.setAttribute('aria-hidden', 'true');
  avatarEl.textContent = type === 'user' ? '👤' : '🤖';

  /* Bubble */
  var bubbleEl = document.createElement('div');
  bubbleEl.className = 'chat-bubble';
  
  if (type === 'bot') {
    // Parse markdown for AI responses
    bubbleEl.innerHTML = parseMarkdown(text);
  } else {
    var pEl = document.createElement('p');
    pEl.textContent = text;
    bubbleEl.appendChild(pEl);
  }

  messageEl.appendChild(avatarEl);
  messageEl.appendChild(bubbleEl);
  container.appendChild(messageEl);

  /* Auto-scroll to the latest message */
  container.scrollTop = container.scrollHeight;

  return messageId;
}

/**
 * Adds a loading indicator message to the chat.
 *
 * Uses three animated dots to show the AI is "thinking".
 *
 * @returns {string} The loading message element ID.
 */
function addLoadingMessage() {
  var container = document.getElementById('chat-messages');
  if (!container) return '';

  var loadingId = 'loading-' + Date.now();

  var messageEl = document.createElement('div');
  messageEl.className = 'chat-message chat-message-loading';
  messageEl.id = loadingId;
  messageEl.setAttribute('aria-label', 'AI assistant is thinking');
  messageEl.setAttribute('role', 'status');

  var avatarEl = document.createElement('div');
  avatarEl.className = 'chat-avatar';
  avatarEl.setAttribute('aria-hidden', 'true');
  avatarEl.textContent = '🤖';

  var bubbleEl = document.createElement('div');
  bubbleEl.className = 'chat-bubble';
  var pEl = document.createElement('p');

  for (var i = 0; i < 3; i++) {
    var dot = document.createElement('span');
    dot.className = 'loading-dot';
    dot.setAttribute('aria-hidden', 'true');
    pEl.appendChild(dot);
  }

  bubbleEl.appendChild(pEl);
  messageEl.appendChild(avatarEl);
  messageEl.appendChild(bubbleEl);
  container.appendChild(messageEl);
  container.scrollTop = container.scrollHeight;

  return loadingId;
}

/**
 * Removes a message from the chat log by ID.
 *
 * @param {string} messageId — The element ID to remove.
 */
function removeMessage(messageId) {
  var el = document.getElementById(messageId);
  if (el) el.remove();
}

/**
 * Loads and renders the FAQ sidebar.
 *
 * Each FAQ is rendered as a button that, when clicked, sends
 * the question to the chat as if the user typed it.
 */
async function loadFAQs() {
  var faqList = document.getElementById('faq-list');
  if (!faqList) return;

  try {
    var data = await apiRequest('/api/assistant/faq');
    var faqs = data.data;

    faqList.innerHTML = faqs
      .map(function (faq) {
        return (
          '<li class="faq-item">' +
          '<button class="faq-btn" type="button" ' +
          'aria-label="Ask: ' + escapeHtml(faq.question) + '">' +
          '❓ ' + escapeHtml(faq.question) +
          '</button>' +
          '</li>'
        );
      })
      .join('');

    /* Bind click handlers to FAQ buttons */
    var faqButtons = faqList.querySelectorAll('.faq-btn');
    faqButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var chatInput = document.getElementById('chat-input');
        if (chatInput) {
          /* Remove the leading emoji from the button text */
          chatInput.value = btn.textContent.replace(/^❓\s*/, '');
          /* Trigger form submission */
          var chatForm = document.getElementById('chat-form');
          if (chatForm) {
            chatForm.dispatchEvent(new Event('submit', { cancelable: true }));
          }
        }
      });
    });
  } catch (error) {
    faqList.innerHTML =
      '<li class="placeholder-text">Unable to load FAQs at this time.</li>';
  }
}

/**
 * Parses simple Markdown (bold, italic, links, lists, paragraphs) into HTML.
 * Ensures basic formatting from Gemini responses renders nicely.
 * 
 * @param {string} text - The markdown text
 * @returns {string} Safe HTML string
 */
function parseMarkdown(text) {
  if (!text) return '';
  
  var html = escapeHtml(text);
  
  // Bold: **text**
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  
  // Italic: *text*
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  
  // Links: [text](url)
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  
  // Lists: * item or - item
  html = html.replace(/^[ \t]*[-*][ \t]+(.+)/gm, '<li>$1</li>');
  // Wrap consecutive <li> tags in <ul>
  html = html.replace(/(<li>.*<\/li>(?:\n<li>.*<\/li>)*)/g, '<ul>$1</ul>');
  
  // Paragraphs (split by double newlines)
  var paragraphs = html.split(/\n\n+/);
  html = paragraphs.map(function(p) {
    if (p.trim().startsWith('<ul')) return p; // Don't wrap lists in p
    return '<p>' + p + '</p>';
  }).join('');
  
  // Fix single newlines to <br> for non-list content
  html = html.replace(/([^>])\n([^<])/g, '$1<br>$2');

  return html;
}

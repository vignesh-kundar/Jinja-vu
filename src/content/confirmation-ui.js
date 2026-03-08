/**
 * Jinja-vu Confirmation UI
 * Injected overlay for human-in-the-loop form fill confirmation
 */

let confirmationContainer = null;

/**
 * Show the confirmation overlay with all proposed field values
 * @param {Object} filledFields - AI-mapped field values
 * @param {Array} missingFields - Fields that couldn't be filled
 * @param {Array} formFields - Original form field data with DOM references
 * @param {Function} onConfirm - Callback when user confirms (receives finalValues)
 * @param {Function} onCancel - Callback when user cancels
 */
export function createConfirmationUI(filledFields, missingFields, formFields, onConfirm, onCancel) {
    removeConfirmationUI();

    // Create shadow DOM to isolate styles
    confirmationContainer = document.createElement('div');
    confirmationContainer.id = 'jinja-vu-confirmation';
    const shadow = confirmationContainer.attachShadow({ mode: 'open' });

    // Build the data for rendering
    const editableFields = [];

    for (const field of formFields) {
        const identifier = field.name || field.id;
        if (!identifier) continue;

        const filled = filledFields[identifier];
        const label = field.label || field.placeholder || identifier;

        editableFields.push({
            identifier,
            label,
            value: filled?.value || '',
            confidence: filled?.confidence || 0,
            source: filled?.source || 'N/A',
            isMissing: !filled?.value,
            type: field.type || 'text',
        });
    }

    // Also add any missing fields flagged by AI
    for (const missing of missingFields) {
        const exists = editableFields.find((f) => f.identifier === missing.fieldIdentifier);
        if (exists) {
            exists.isMissing = true;
            exists.reason = missing.reason;
        }
    }

    const filledCount = editableFields.filter((f) => !f.isMissing).length;
    const missingCount = editableFields.filter((f) => f.isMissing).length;

    shadow.innerHTML = `
    <style>${getConfirmationStyles()}</style>
    <div class="jv-overlay" id="jv-overlay">
      <div class="jv-modal">
        <div class="jv-modal-header">
          <div class="jv-header-info">
            <div class="jv-header-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M2 17L12 22L22 17" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M2 12L12 17L22 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </div>
            <div>
              <h2>Review Auto-Fill</h2>
              <p>${filledCount} fields filled${missingCount > 0 ? `, ${missingCount} need attention` : ''}</p>
            </div>
          </div>
          <button class="jv-close-modal" id="jv-close-modal">✕</button>
        </div>

        <div class="jv-modal-body">
          ${editableFields.map((field, i) => `
            <div class="jv-field-row ${field.isMissing ? 'missing' : ''}">
              <div class="jv-field-label">
                <span class="jv-label-text">${escapeHtml(field.label)}</span>
                ${field.isMissing
            ? '<span class="jv-badge-missing">Needs Input</span>'
            : `<span class="jv-badge-confidence" style="opacity:${Math.max(0.5, field.confidence)}">${Math.round(field.confidence * 100)}%</span>`}
              </div>
              <input
                class="jv-field-input"
                type="${field.type === 'password' ? 'text' : field.type}"
                value="${escapeHtml(field.value)}"
                placeholder="Enter value..."
                data-field-id="${escapeHtml(field.identifier)}"
                data-index="${i}"
              />
              ${field.source && field.source !== 'N/A' ? `<span class="jv-field-source">from: ${escapeHtml(field.source)}</span>` : ''}
              ${field.reason ? `<span class="jv-field-reason">⚠ ${escapeHtml(field.reason)}</span>` : ''}
            </div>
          `).join('')}
        </div>

        <div class="jv-modal-footer">
          <span class="jv-footer-note">🔒 Jinja-vu will NOT submit the form — only fill fields.</span>
          <div class="jv-footer-actions">
            <button class="jv-btn jv-btn-cancel" id="jv-btn-cancel">Cancel</button>
            <button class="jv-btn jv-btn-confirm" id="jv-btn-confirm">
              ✓ Fill ${filledCount + missingCount} Fields
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

    document.body.appendChild(confirmationContainer);

    // Animate in
    requestAnimationFrame(() => {
        const overlay = shadow.getElementById('jv-overlay');
        if (overlay) overlay.classList.add('visible');
    });

    // Event listeners
    shadow.getElementById('jv-btn-confirm').addEventListener('click', () => {
        const inputs = shadow.querySelectorAll('.jv-field-input');
        const values = {};
        inputs.forEach((input) => {
            const fieldId = input.getAttribute('data-field-id');
            if (fieldId && input.value) {
                values[fieldId] = input.value;
            }
        });
        removeConfirmationUI();
        onConfirm(values);
    });

    shadow.getElementById('jv-btn-cancel').addEventListener('click', () => {
        removeConfirmationUI();
        onCancel();
    });

    shadow.getElementById('jv-close-modal').addEventListener('click', () => {
        removeConfirmationUI();
        onCancel();
    });

    // Close on overlay click
    shadow.getElementById('jv-overlay').addEventListener('click', (e) => {
        if (e.target.id === 'jv-overlay') {
            removeConfirmationUI();
            onCancel();
        }
    });
}

export function removeConfirmationUI() {
    if (confirmationContainer) {
        const shadow = confirmationContainer.shadowRoot;
        if (shadow) {
            const overlay = shadow.getElementById('jv-overlay');
            if (overlay) {
                overlay.classList.remove('visible');
                setTimeout(() => {
                    confirmationContainer?.remove();
                    confirmationContainer = null;
                }, 300);
                return;
            }
        }
        confirmationContainer.remove();
        confirmationContainer = null;
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function getConfirmationStyles() {
    return `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    .jv-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 2147483647;
      opacity: 0;
      transition: opacity 0.3s ease;
    }

    .jv-overlay.visible {
      opacity: 1;
    }

    .jv-modal {
      width: 500px;
      max-width: 90vw;
      max-height: 80vh;
      background: #12121e;
      border-radius: 16px;
      border: 1px solid rgba(255, 255, 255, 0.08);
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.5), 0 0 40px rgba(124, 92, 255, 0.15);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transform: translateY(20px) scale(0.97);
      transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      font-family: 'Inter', -apple-system, sans-serif;
    }

    .jv-overlay.visible .jv-modal {
      transform: translateY(0) scale(1);
    }

    .jv-modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 20px 24px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      background: linear-gradient(135deg, #1a1a2e, #24243a);
    }

    .jv-header-info {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .jv-header-icon {
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #7c5cff, #9f7aea);
      border-radius: 10px;
      color: white;
      box-shadow: 0 4px 12px rgba(124, 92, 255, 0.3);
    }

    .jv-header-icon svg {
      width: 20px;
      height: 20px;
    }

    .jv-header-info h2 {
      font-size: 16px;
      font-weight: 700;
      color: #f0f0f5;
    }

    .jv-header-info p {
      font-size: 12px;
      color: #a0a0b8;
      margin-top: 1px;
    }

    .jv-close-modal {
      background: transparent;
      border: none;
      color: #6b6b85;
      font-size: 18px;
      cursor: pointer;
      padding: 4px 8px;
      border-radius: 6px;
      transition: 0.2s;
    }

    .jv-close-modal:hover {
      color: #f0f0f5;
      background: rgba(255, 255, 255, 0.05);
    }

    .jv-modal-body {
      flex: 1;
      overflow-y: auto;
      padding: 16px 24px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .jv-modal-body::-webkit-scrollbar {
      width: 6px;
    }

    .jv-modal-body::-webkit-scrollbar-track {
      background: transparent;
    }

    .jv-modal-body::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.1);
      border-radius: 3px;
    }

    .jv-field-row {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 12px 14px;
      background: #1a1a2e;
      border: 1px solid rgba(255, 255, 255, 0.04);
      border-radius: 10px;
      transition: 0.2s;
    }

    .jv-field-row:hover {
      border-color: rgba(124, 92, 255, 0.2);
    }

    .jv-field-row.missing {
      border-color: rgba(251, 191, 36, 0.3);
      background: rgba(251, 191, 36, 0.03);
    }

    .jv-field-label {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .jv-label-text {
      font-size: 12px;
      font-weight: 600;
      color: #a0a0b8;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }

    .jv-badge-confidence {
      font-size: 10px;
      font-weight: 600;
      padding: 2px 8px;
      background: rgba(52, 211, 153, 0.15);
      color: #34d399;
      border-radius: 12px;
    }

    .jv-badge-missing {
      font-size: 10px;
      font-weight: 600;
      padding: 2px 8px;
      background: rgba(251, 191, 36, 0.15);
      color: #fbbf24;
      border-radius: 12px;
    }

    .jv-field-input {
      padding: 8px 12px;
      background: #24243a;
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 8px;
      color: #f0f0f5;
      font-family: 'Inter', sans-serif;
      font-size: 14px;
      outline: none;
      transition: 0.2s;
    }

    .jv-field-input::placeholder {
      color: #6b6b85;
    }

    .jv-field-input:focus {
      border-color: rgba(124, 92, 255, 0.5);
      box-shadow: 0 0 0 3px rgba(124, 92, 255, 0.15);
    }

    .jv-field-source {
      font-size: 10px;
      color: #6b6b85;
    }

    .jv-field-reason {
      font-size: 11px;
      color: #fbbf24;
    }

    .jv-modal-footer {
      padding: 16px 24px;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      background: #0f0f1a;
    }

    .jv-footer-note {
      font-size: 11px;
      color: #6b6b85;
      flex: 1;
    }

    .jv-footer-actions {
      display: flex;
      gap: 8px;
    }

    .jv-btn {
      padding: 8px 20px;
      border: none;
      border-radius: 8px;
      font-family: 'Inter', sans-serif;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: 0.2s;
    }

    .jv-btn-cancel {
      background: rgba(255, 255, 255, 0.05);
      color: #a0a0b8;
      border: 1px solid rgba(255, 255, 255, 0.06);
    }

    .jv-btn-cancel:hover {
      background: rgba(255, 255, 255, 0.08);
      color: #f0f0f5;
    }

    .jv-btn-confirm {
      background: linear-gradient(135deg, #7c5cff, #9f7aea);
      color: white;
      box-shadow: 0 4px 16px rgba(124, 92, 255, 0.3);
    }

    .jv-btn-confirm:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 24px rgba(124, 92, 255, 0.4);
    }

    .jv-btn-confirm:active {
      transform: translateY(0);
    }
  `;
}

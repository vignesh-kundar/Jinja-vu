/**
 * Jinja-vu Content Script
 * Detects forms on web pages and orchestrates the autofill workflow
 */

import { MESSAGES, STORAGE_KEYS } from '../utils/constants.js';
import { extractFieldInfo, analyzeField } from '../utils/field-analyzer.js';
import { createConfirmationUI, removeConfirmationUI } from './confirmation-ui.js';

let isExtensionEnabled = false;
let detectedForms = [];
let badgeElement = null;

// ============================
// Initialization
// ============================

async function init() {
    // Check if extension is enabled
    const result = await chrome.storage.local.get(STORAGE_KEYS.EXTENSION_ENABLED);
    isExtensionEnabled = result[STORAGE_KEYS.EXTENSION_ENABLED] ?? false;

    if (isExtensionEnabled) {
        startFormDetection();
    }

    // Listen for toggle messages from popup
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.type === MESSAGES.TOGGLE_EXTENSION) {
            isExtensionEnabled = message.enabled;
            if (isExtensionEnabled) {
                startFormDetection();
            } else {
                stopFormDetection();
            }
            sendResponse({ success: true });
        }
        return true;
    });
}

// ============================
// Form Detection
// ============================

function startFormDetection() {
    scanForForms();

    // Observe DOM for dynamically added forms
    const observer = new MutationObserver(() => {
        scanForForms();
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true,
    });

    // Store observer for cleanup
    window.__jinjaVuObserver = observer;
}

function stopFormDetection() {
    if (window.__jinjaVuObserver) {
        window.__jinjaVuObserver.disconnect();
        window.__jinjaVuObserver = null;
    }
    removeBadge();
    removeConfirmationUI();
    detectedForms = [];
}

function scanForForms() {
    const forms = findForms();

    if (forms.length > 0 && detectedForms.length === 0) {
        detectedForms = forms;
        showBadge(forms.length);
    } else if (forms.length === 0 && detectedForms.length > 0) {
        detectedForms = [];
        removeBadge();
    }
}

function findForms() {
    const forms = [];

    // Find explicit <form> elements
    document.querySelectorAll('form').forEach((form) => {
        const fields = getFormFields(form);
        if (fields.length >= 2) {
            forms.push({ element: form, fields });
        }
    });

    // If no explicit forms, look for clusters of inputs
    if (forms.length === 0) {
        const allInputs = document.querySelectorAll(
            'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]), select, textarea'
        );

        if (allInputs.length >= 2) {
            const fields = Array.from(allInputs).map((el) => ({
                element: el,
                ...extractFieldInfo(el),
                matchedField: analyzeField(extractFieldInfo(el)),
            }));
            forms.push({ element: document.body, fields });
        }
    }

    return forms;
}

function getFormFields(formElement) {
    const elements = formElement.querySelectorAll(
        'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]), select, textarea'
    );

    return Array.from(elements).map((el) => {
        const info = extractFieldInfo(el);
        return {
            element: el,
            ...info,
            matchedField: analyzeField(info),
        };
    });
}

// ============================
// Badge UI
// ============================

function showBadge(formCount) {
    if (badgeElement) return;

    badgeElement = document.createElement('div');
    badgeElement.id = 'jinja-vu-badge';
    badgeElement.innerHTML = `
    <div class="jv-badge-inner">
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="jv-badge-icon">
        <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M2 17L12 22L22 17" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M2 12L12 17L22 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <span class="jv-badge-text">Jinja-vu: ${formCount} form${formCount > 1 ? 's' : ''} detected</span>
      <button class="jv-badge-btn" id="jv-fill-btn">Fill Now</button>
      <button class="jv-badge-close" id="jv-close-btn">✕</button>
    </div>
  `;

    document.body.appendChild(badgeElement);

    // Trigger animation
    requestAnimationFrame(() => {
        badgeElement.classList.add('jv-visible');
    });

    // Event listeners
    document.getElementById('jv-fill-btn').addEventListener('click', () => {
        triggerFill();
    });

    document.getElementById('jv-close-btn').addEventListener('click', () => {
        removeBadge();
    });
}

function removeBadge() {
    if (badgeElement) {
        badgeElement.classList.remove('jv-visible');
        setTimeout(() => {
            badgeElement?.remove();
            badgeElement = null;
        }, 300);
    }
}

// ============================
// Fill Workflow
// ============================

async function triggerFill() {
    if (detectedForms.length === 0) return;

    const form = detectedForms[0]; // Fill the first detected form
    const fieldData = form.fields.map(({ element, ...info }) => info); // Remove DOM elements for messaging

    // Show loading state on badge
    const fillBtn = document.getElementById('jv-fill-btn');
    if (fillBtn) {
        fillBtn.textContent = 'Analyzing...';
        fillBtn.disabled = true;
    }

    try {
        // Send to background for AI processing
        const response = await chrome.runtime.sendMessage({
            type: MESSAGES.REQUEST_FILL,
            formFields: fieldData,
        });

        if (response.error) {
            showError(response.error);
            return;
        }

        // Show confirmation UI
        createConfirmationUI(
            response.filledFields,
            response.missingFields || [],
            form.fields,
            (confirmedValues) => {
                // User confirmed — fill the form
                applyFill(form.fields, confirmedValues);
                removeBadge();
            },
            () => {
                // User cancelled
                if (fillBtn) {
                    fillBtn.textContent = 'Fill Now';
                    fillBtn.disabled = false;
                }
            }
        );
    } catch (error) {
        console.error('[Jinja-vu] Fill error:', error);
        showError(error.message);
    }
}

function applyFill(fields, confirmedValues) {
    for (const field of fields) {
        const identifier = field.name || field.id;
        if (identifier && confirmedValues[identifier]) {
            const element = field.element;
            const value = confirmedValues[identifier];

            // Set value and trigger events so page JS recognizes the change
            const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
                window.HTMLInputElement.prototype, 'value'
            )?.set || Object.getOwnPropertyDescriptor(
                window.HTMLTextAreaElement.prototype, 'value'
            )?.set;

            if (nativeInputValueSetter) {
                nativeInputValueSetter.call(element, value);
            } else {
                element.value = value;
            }

            // Dispatch events
            element.dispatchEvent(new Event('input', { bubbles: true }));
            element.dispatchEvent(new Event('change', { bubbles: true }));
            element.dispatchEvent(new Event('blur', { bubbles: true }));

            // Visual feedback
            element.style.transition = 'box-shadow 0.3s ease';
            element.style.boxShadow = '0 0 0 2px rgba(124, 92, 255, 0.5)';
            setTimeout(() => {
                element.style.boxShadow = '';
            }, 2000);
        }
    }
}

function showError(message) {
    const fillBtn = document.getElementById('jv-fill-btn');
    if (fillBtn) {
        fillBtn.textContent = 'Fill Now';
        fillBtn.disabled = false;
    }

    // Show a brief error notification
    const errorEl = document.createElement('div');
    errorEl.id = 'jinja-vu-error';
    errorEl.innerHTML = `
    <div class="jv-error-inner">
      <span>⚠️ ${message}</span>
      <button onclick="this.parentElement.parentElement.remove()">✕</button>
    </div>
  `;
    document.body.appendChild(errorEl);
    requestAnimationFrame(() => errorEl.classList.add('jv-visible'));
    setTimeout(() => errorEl?.remove(), 5000);
}

// ============================
// Start
// ============================
init();

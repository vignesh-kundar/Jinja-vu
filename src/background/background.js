import { MESSAGES, STORAGE_KEYS, DEFAULT_AI_CONFIG, DEFAULT_USER_PROFILE } from '../utils/constants.js';

/**
 * Background Service Worker
 * Central orchestrator for the Jinja-vu Chrome Extension
 */

// Initialize default values on install
chrome.runtime.onInstalled.addListener(async () => {
    const result = await chrome.storage.local.get([
        STORAGE_KEYS.EXTENSION_ENABLED,
        STORAGE_KEYS.USER_PROFILE,
        STORAGE_KEYS.AI_CONFIG,
    ]);

    if (result[STORAGE_KEYS.EXTENSION_ENABLED] === undefined) {
        await chrome.storage.local.set({ [STORAGE_KEYS.EXTENSION_ENABLED]: false });
    }
    if (!result[STORAGE_KEYS.USER_PROFILE]) {
        await chrome.storage.local.set({ [STORAGE_KEYS.USER_PROFILE]: { ...DEFAULT_USER_PROFILE } });
    }
    if (!result[STORAGE_KEYS.AI_CONFIG]) {
        await chrome.storage.local.set({ [STORAGE_KEYS.AI_CONFIG]: { ...DEFAULT_AI_CONFIG } });
    }

    console.log('[Jinja-vu] Extension installed and defaults initialized.');
});

// Listen for messages from popup, settings, and content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handleMessage(message, sender)
        .then(sendResponse)
        .catch((error) => {
            console.error('[Jinja-vu] Error handling message:', error);
            sendResponse({ error: error.message });
        });
    return true; // Keep message channel open for async response
});

async function handleMessage(message, sender) {
    switch (message.type) {
        case MESSAGES.GET_STATE:
            return getExtensionState();

        case MESSAGES.TOGGLE_EXTENSION:
            return toggleExtension(message.enabled);

        case MESSAGES.REQUEST_FILL:
            return handleFillRequest(message.formFields);

        case MESSAGES.SAVE_NEW_DATA:
            return saveNewUserData(message.newData);

        default:
            console.warn('[Jinja-vu] Unknown message type:', message.type);
            return { error: 'Unknown message type' };
    }
}

async function getExtensionState() {
    const result = await chrome.storage.local.get(STORAGE_KEYS.EXTENSION_ENABLED);
    return { enabled: result[STORAGE_KEYS.EXTENSION_ENABLED] ?? false };
}

async function toggleExtension(enabled) {
    await chrome.storage.local.set({ [STORAGE_KEYS.EXTENSION_ENABLED]: enabled });
    console.log(`[Jinja-vu] Extension ${enabled ? 'enabled' : 'disabled'}.`);
    return { enabled };
}

async function handleFillRequest(formFields) {
    const result = await chrome.storage.local.get([
        STORAGE_KEYS.USER_PROFILE,
        STORAGE_KEYS.AI_CONFIG,
    ]);

    const profile = result[STORAGE_KEYS.USER_PROFILE] || { ...DEFAULT_USER_PROFILE };
    const aiConfig = result[STORAGE_KEYS.AI_CONFIG] || { ...DEFAULT_AI_CONFIG };

    // Dynamically import the AI service
    const { default: AIService } = await import('../services/ai-service.js');

    try {
        const fillResult = await AIService.mapFieldsToProfile(formFields, profile, aiConfig);
        return fillResult;
    } catch (error) {
        console.error('[Jinja-vu] AI fill error:', error);
        return { error: error.message, filledFields: {} };
    }
}

async function saveNewUserData(newData) {
    const result = await chrome.storage.local.get(STORAGE_KEYS.USER_PROFILE);
    const profile = result[STORAGE_KEYS.USER_PROFILE] || { ...DEFAULT_USER_PROFILE };

    // Merge new data into profile
    const updatedProfile = { ...profile };
    for (const [key, value] of Object.entries(newData)) {
        if (key in updatedProfile) {
            updatedProfile[key] = value;
        } else {
            // Store as custom field
            updatedProfile.customFields = updatedProfile.customFields || {};
            updatedProfile.customFields[key] = value;
        }
    }

    await chrome.storage.local.set({ [STORAGE_KEYS.USER_PROFILE]: updatedProfile });
    console.log('[Jinja-vu] User profile updated with new data.');
    return { success: true };
}

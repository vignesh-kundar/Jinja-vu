import { STORAGE_KEYS, DEFAULT_AI_CONFIG, DEFAULT_USER_PROFILE } from '../utils/constants.js';

/**
 * Storage service — abstraction over chrome.storage.local
 */
const StorageService = {
    /**
     * Get a value from storage
     */
    async get(key) {
        return new Promise((resolve) => {
            chrome.storage.local.get(key, (result) => {
                resolve(result[key]);
            });
        });
    },

    /**
     * Set a value in storage
     */
    async set(key, value) {
        return new Promise((resolve) => {
            chrome.storage.local.set({ [key]: value }, resolve);
        });
    },

    // --- Extension State ---

    async getExtensionEnabled() {
        const enabled = await this.get(STORAGE_KEYS.EXTENSION_ENABLED);
        return enabled ?? false;
    },

    async setExtensionEnabled(enabled) {
        return this.set(STORAGE_KEYS.EXTENSION_ENABLED, enabled);
    },

    // --- User Profile ---

    async getUserProfile() {
        const profile = await this.get(STORAGE_KEYS.USER_PROFILE);
        return profile ?? { ...DEFAULT_USER_PROFILE };
    },

    async saveUserProfile(profileData) {
        return this.set(STORAGE_KEYS.USER_PROFILE, profileData);
    },

    // --- AI Configuration ---

    async getAIConfig() {
        const config = await this.get(STORAGE_KEYS.AI_CONFIG);
        return config ?? { ...DEFAULT_AI_CONFIG };
    },

    async saveAIConfig(config) {
        return this.set(STORAGE_KEYS.AI_CONFIG, config);
    },
};

export default StorageService;

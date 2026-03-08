// Message types for communication between extension components
export const MESSAGES = {
    TOGGLE_EXTENSION: 'TOGGLE_EXTENSION',
    GET_STATE: 'GET_STATE',
    FORM_DETECTED: 'FORM_DETECTED',
    REQUEST_FILL: 'REQUEST_FILL',
    FILL_RESPONSE: 'FILL_RESPONSE',
    REQUEST_MISSING_DATA: 'REQUEST_MISSING_DATA',
    SAVE_NEW_DATA: 'SAVE_NEW_DATA',
};

// Storage keys
export const STORAGE_KEYS = {
    EXTENSION_ENABLED: 'extensionEnabled',
    USER_PROFILE: 'userProfile',
    AI_CONFIG: 'aiConfig',
};

// AI Providers
export const AI_PROVIDERS = {
    GEMINI: 'gemini',
    OPENAI: 'openai',
    OLLAMA: 'ollama',
};

// Default AI configuration
export const DEFAULT_AI_CONFIG = {
    provider: AI_PROVIDERS.GEMINI,
    apiKey: '',
    modelName: 'gemini-2.0-flash',
    ollamaEndpoint: 'http://localhost:11434',
};

// Default user profile template
export const DEFAULT_USER_PROFILE = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
    linkedIn: '',
    github: '',
    website: '',
    company: '',
    jobTitle: '',
    customFields: {},
};

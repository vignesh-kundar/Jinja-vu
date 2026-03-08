import React, { useState, useEffect } from 'react';
import { AI_PROVIDERS, DEFAULT_AI_CONFIG, DEFAULT_USER_PROFILE, STORAGE_KEYS } from '../utils/constants.js';

function Settings() {
    const [activeTab, setActiveTab] = useState('profile');
    const [profile, setProfile] = useState({ ...DEFAULT_USER_PROFILE });
    const [aiConfig, setAiConfig] = useState({ ...DEFAULT_AI_CONFIG });
    const [saveStatus, setSaveStatus] = useState('');
    const [showApiKey, setShowApiKey] = useState(false);

    useEffect(() => {
        chrome.storage.local.get([STORAGE_KEYS.USER_PROFILE, STORAGE_KEYS.AI_CONFIG], (result) => {
            if (result[STORAGE_KEYS.USER_PROFILE]) {
                setProfile(result[STORAGE_KEYS.USER_PROFILE]);
            }
            if (result[STORAGE_KEYS.AI_CONFIG]) {
                setAiConfig(result[STORAGE_KEYS.AI_CONFIG]);
            }
        });
    }, []);

    const showSaveNotification = (message) => {
        setSaveStatus(message);
        setTimeout(() => setSaveStatus(''), 2500);
    };

    const handleProfileSave = () => {
        chrome.storage.local.set({ [STORAGE_KEYS.USER_PROFILE]: profile }, () => {
            showSaveNotification('Profile saved successfully!');
        });
    };

    const handleAiConfigSave = () => {
        chrome.storage.local.set({ [STORAGE_KEYS.AI_CONFIG]: aiConfig }, () => {
            showSaveNotification('AI configuration saved!');
        });
    };

    const handleProfileChange = (field, value) => {
        setProfile((prev) => ({ ...prev, [field]: value }));
    };

    const handleAiConfigChange = (field, value) => {
        setAiConfig((prev) => ({ ...prev, [field]: value }));
    };

    const handleCustomFieldAdd = () => {
        const key = prompt('Enter field name (e.g., "Expected Salary"):');
        if (key) {
            const value = prompt(`Enter value for "${key}":`);
            if (value !== null) {
                setProfile((prev) => ({
                    ...prev,
                    customFields: { ...prev.customFields, [key]: value },
                }));
            }
        }
    };

    const handleCustomFieldRemove = (key) => {
        setProfile((prev) => {
            const updated = { ...prev.customFields };
            delete updated[key];
            return { ...prev, customFields: updated };
        });
    };

    const tabs = [
        { id: 'profile', label: 'Profile', icon: '👤' },
        { id: 'ai', label: 'AI Config', icon: '🤖' },
        { id: 'about', label: 'About', icon: 'ℹ️' },
    ];

    const profileFields = [
        { key: 'firstName', label: 'First Name', type: 'text', placeholder: 'John' },
        { key: 'lastName', label: 'Last Name', type: 'text', placeholder: 'Doe' },
        { key: 'email', label: 'Email', type: 'email', placeholder: 'john@example.com' },
        { key: 'phone', label: 'Phone', type: 'tel', placeholder: '+1 234 567 890' },
        { key: 'address', label: 'Address', type: 'text', placeholder: '123 Main Street' },
        { key: 'city', label: 'City', type: 'text', placeholder: 'San Francisco' },
        { key: 'state', label: 'State / Province', type: 'text', placeholder: 'California' },
        { key: 'zipCode', label: 'ZIP / Postal Code', type: 'text', placeholder: '94102' },
        { key: 'country', label: 'Country', type: 'text', placeholder: 'United States' },
        { key: 'linkedIn', label: 'LinkedIn URL', type: 'url', placeholder: 'https://linkedin.com/in/johndoe' },
        { key: 'github', label: 'GitHub URL', type: 'url', placeholder: 'https://github.com/johndoe' },
        { key: 'website', label: 'Website', type: 'url', placeholder: 'https://johndoe.com' },
        { key: 'company', label: 'Current Company', type: 'text', placeholder: 'Acme Corp' },
        { key: 'jobTitle', label: 'Job Title', type: 'text', placeholder: 'Software Engineer' },
    ];

    const providerOptions = [
        { value: AI_PROVIDERS.GEMINI, label: 'Google Gemini', desc: 'Fast, versatile AI from Google' },
        { value: AI_PROVIDERS.OPENAI, label: 'OpenAI', desc: 'GPT-4o, GPT-4o-mini, and more' },
        { value: AI_PROVIDERS.OLLAMA, label: 'Ollama (Local)', desc: 'Run models locally, no API key needed' },
    ];

    const modelSuggestions = {
        [AI_PROVIDERS.GEMINI]: ['gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-2.5-pro-preview-05-06'],
        [AI_PROVIDERS.OPENAI]: ['gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo'],
        [AI_PROVIDERS.OLLAMA]: ['llama3', 'mistral', 'gemma2'],
    };

    return (
        <div className="settings-container">
            {/* Page Header */}
            <header className="settings-header">
                <div className="header-content">
                    <div className="header-icon">
                        <svg viewBox="0 0 24 24" fill="none">
                            <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </div>
                    <div>
                        <h1>Jinja-vu Settings</h1>
                        <p>Configure your profile and AI preferences</p>
                    </div>
                </div>
            </header>

            {/* Save Notification */}
            {saveStatus && (
                <div className="save-toast">
                    <svg viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                        <path d="M8 12L11 15L16 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {saveStatus}
                </div>
            )}

            {/* Tab Navigation */}
            <nav className="tab-nav">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                        onClick={() => setActiveTab(tab.id)}
                    >
                        <span className="tab-icon">{tab.icon}</span>
                        {tab.label}
                    </button>
                ))}
            </nav>

            {/* Tab Content */}
            <div className="tab-content">
                {/* Profile Tab */}
                {activeTab === 'profile' && (
                    <div className="tab-panel">
                        <div className="panel-header">
                            <h2>Personal Information</h2>
                            <p>This data will be used to fill forms automatically.</p>
                        </div>

                        <div className="fields-grid">
                            {profileFields.map((field) => (
                                <div key={field.key} className={`field-group ${field.key === 'address' ? 'full-width' : ''}`}>
                                    <label htmlFor={field.key}>{field.label}</label>
                                    <input
                                        id={field.key}
                                        type={field.type}
                                        value={profile[field.key] || ''}
                                        placeholder={field.placeholder}
                                        onChange={(e) => handleProfileChange(field.key, e.target.value)}
                                    />
                                </div>
                            ))}
                        </div>

                        {/* Custom Fields */}
                        <div className="custom-fields-section">
                            <div className="section-header">
                                <h3>Custom Fields</h3>
                                <button className="add-field-btn" onClick={handleCustomFieldAdd}>
                                    <svg viewBox="0 0 24 24" fill="none">
                                        <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                    </svg>
                                    Add Field
                                </button>
                            </div>
                            {profile.customFields && Object.keys(profile.customFields).length > 0 ? (
                                <div className="custom-fields-list">
                                    {Object.entries(profile.customFields).map(([key, value]) => (
                                        <div key={key} className="custom-field-item">
                                            <div className="custom-field-info">
                                                <span className="custom-field-key">{key}</span>
                                                <span className="custom-field-value">{value}</span>
                                            </div>
                                            <button className="remove-btn" onClick={() => handleCustomFieldRemove(key)}>
                                                <svg viewBox="0 0 24 24" fill="none">
                                                    <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                                </svg>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="empty-note">No custom fields yet. Add fields for data not covered above (e.g., "Expected Salary", "Visa Status").</p>
                            )}
                        </div>

                        <div className="action-bar">
                            <button className="save-btn" onClick={handleProfileSave}>
                                Save Profile
                            </button>
                        </div>
                    </div>
                )}

                {/* AI Config Tab */}
                {activeTab === 'ai' && (
                    <div className="tab-panel">
                        <div className="panel-header">
                            <h2>AI Configuration</h2>
                            <p>Choose your AI provider and configure the model settings.</p>
                        </div>

                        {/* Provider Selection */}
                        <div className="provider-selection">
                            <label className="section-label">AI Provider</label>
                            <div className="provider-cards">
                                {providerOptions.map((provider) => (
                                    <button
                                        key={provider.value}
                                        className={`provider-card ${aiConfig.provider === provider.value ? 'selected' : ''}`}
                                        onClick={() => handleAiConfigChange('provider', provider.value)}
                                    >
                                        <span className="provider-name">{provider.label}</span>
                                        <span className="provider-desc">{provider.desc}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* API Key (not for Ollama) */}
                        {aiConfig.provider !== AI_PROVIDERS.OLLAMA && (
                            <div className="field-group full-width">
                                <label htmlFor="apiKey">API Key</label>
                                <div className="api-key-input">
                                    <input
                                        id="apiKey"
                                        type={showApiKey ? 'text' : 'password'}
                                        value={aiConfig.apiKey || ''}
                                        placeholder="Enter your API key..."
                                        onChange={(e) => handleAiConfigChange('apiKey', e.target.value)}
                                    />
                                    <button
                                        className="key-toggle-btn"
                                        onClick={() => setShowApiKey(!showApiKey)}
                                        title={showApiKey ? 'Hide' : 'Show'}
                                    >
                                        {showApiKey ? '🙈' : '👁️'}
                                    </button>
                                </div>
                                <span className="field-hint">
                                    {aiConfig.provider === AI_PROVIDERS.GEMINI
                                        ? 'Get your API key from Google AI Studio'
                                        : 'Get your API key from OpenAI dashboard'}
                                </span>
                            </div>
                        )}

                        {/* Ollama Endpoint */}
                        {aiConfig.provider === AI_PROVIDERS.OLLAMA && (
                            <div className="field-group full-width">
                                <label htmlFor="ollamaEndpoint">Ollama Endpoint</label>
                                <input
                                    id="ollamaEndpoint"
                                    type="url"
                                    value={aiConfig.ollamaEndpoint || ''}
                                    placeholder="http://localhost:11434"
                                    onChange={(e) => handleAiConfigChange('ollamaEndpoint', e.target.value)}
                                />
                                <span className="field-hint">URL where your Ollama instance is running</span>
                            </div>
                        )}

                        {/* Model Name */}
                        <div className="field-group full-width">
                            <label htmlFor="modelName">Model Name</label>
                            <input
                                id="modelName"
                                type="text"
                                value={aiConfig.modelName || ''}
                                placeholder="Enter model name..."
                                onChange={(e) => handleAiConfigChange('modelName', e.target.value)}
                            />
                            <div className="model-suggestions">
                                <span className="suggestion-label">Suggestions:</span>
                                {(modelSuggestions[aiConfig.provider] || []).map((model) => (
                                    <button
                                        key={model}
                                        className="suggestion-chip"
                                        onClick={() => handleAiConfigChange('modelName', model)}
                                    >
                                        {model}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="action-bar">
                            <button className="save-btn" onClick={handleAiConfigSave}>
                                Save AI Config
                            </button>
                        </div>
                    </div>
                )}

                {/* About Tab */}
                {activeTab === 'about' && (
                    <div className="tab-panel">
                        <div className="about-content">
                            <div className="about-logo">
                                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </div>
                            <h2>Jinja-vu</h2>
                            <p className="about-version">Version 1.0.0</p>
                            <p className="about-desc">
                                AI-powered Chrome Extension that detects forms, intelligently maps your data to form fields,
                                and gives you full control before anything is submitted.
                            </p>
                            <div className="about-features">
                                <div className="feature-item">
                                    <span className="feature-icon">🔍</span>
                                    <span>Auto-detects forms on any page</span>
                                </div>
                                <div className="feature-item">
                                    <span className="feature-icon">🧠</span>
                                    <span>AI-powered intelligent field mapping</span>
                                </div>
                                <div className="feature-item">
                                    <span className="feature-icon">✅</span>
                                    <span>Human-in-the-loop confirmation</span>
                                </div>
                                <div className="feature-item">
                                    <span className="feature-icon">🔒</span>
                                    <span>Data stays on your machine</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Settings;

import { AI_PROVIDERS } from '../utils/constants.js';

/**
 * AI Service — Provider-agnostic abstraction layer
 * Supports Gemini, OpenAI, and Ollama
 */

class GeminiProvider {
    constructor(apiKey, modelName) {
        this.apiKey = apiKey;
        this.modelName = modelName || 'gemini-2.0-flash';
        this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models';
    }

    async generateContent(prompt) {
        const url = `${this.baseUrl}/${this.modelName}:generateContent?key=${this.apiKey}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.1,
                    responseMimeType: 'application/json',
                },
            }),
        });

        if (!response.ok) {
            throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) throw new Error('Empty response from Gemini');
        return JSON.parse(text);
    }
}

class OpenAIProvider {
    constructor(apiKey, modelName) {
        this.apiKey = apiKey;
        this.modelName = modelName || 'gpt-4o-mini';
        this.baseUrl = 'https://api.openai.com/v1/chat/completions';
    }

    async generateContent(prompt) {
        const response = await fetch(this.baseUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${this.apiKey}`,
            },
            body: JSON.stringify({
                model: this.modelName,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.1,
                response_format: { type: 'json_object' },
            }),
        });

        if (!response.ok) {
            throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        const text = data.choices?.[0]?.message?.content;
        if (!text) throw new Error('Empty response from OpenAI');
        return JSON.parse(text);
    }
}

class OllamaProvider {
    constructor(endpoint, modelName) {
        this.endpoint = endpoint || 'http://localhost:11434';
        this.modelName = modelName || 'llama3';
    }

    async generateContent(prompt) {
        const response = await fetch(`${this.endpoint}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: this.modelName,
                prompt: prompt,
                stream: false,
                format: 'json',
            }),
        });

        if (!response.ok) {
            throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        if (!data.response) throw new Error('Empty response from Ollama');
        return JSON.parse(data.response);
    }
}

/**
 * Build the prompt for AI field mapping
 */
function buildMappingPrompt(formFields, userProfile) {
    return `You are a form-filling assistant. Your job is to map user profile data to form fields.

USER PROFILE DATA:
${JSON.stringify(userProfile, null, 2)}

FORM FIELDS TO FILL:
${JSON.stringify(formFields, null, 2)}

INSTRUCTIONS:
1. For each form field, determine the best matching value from the user profile.
2. Consider the field's name, id, label, placeholder, type, and autocomplete attributes.
3. For SELECT fields, choose the best matching option from the provided options list.
4. If a field cannot be filled from the available profile data, mark it as needing user input.
5. Do NOT make up or hallucinate information. Only use data from the user profile.

Respond in this exact JSON format:
{
  "filledFields": {
    "<field_identifier>": {
      "value": "<the value to fill>",
      "confidence": <0.0 to 1.0>,
      "source": "<which profile field this came from>"
    }
  },
  "missingFields": [
    {
      "fieldIdentifier": "<field_identifier>",
      "fieldLabel": "<human readable label>",
      "reason": "<why this couldn't be filled>"
    }
  ]
}

Use the field's "name" or "id" as the field_identifier (prefer "name" if available, fall back to "id").`;
}

/**
 * Get the appropriate AI provider
 */
function getProvider(aiConfig) {
    switch (aiConfig.provider) {
        case AI_PROVIDERS.GEMINI:
            if (!aiConfig.apiKey) throw new Error('Gemini API key is not configured. Go to Settings to add it.');
            return new GeminiProvider(aiConfig.apiKey, aiConfig.modelName);

        case AI_PROVIDERS.OPENAI:
            if (!aiConfig.apiKey) throw new Error('OpenAI API key is not configured. Go to Settings to add it.');
            return new OpenAIProvider(aiConfig.apiKey, aiConfig.modelName);

        case AI_PROVIDERS.OLLAMA:
            return new OllamaProvider(aiConfig.ollamaEndpoint, aiConfig.modelName);

        default:
            throw new Error(`Unknown AI provider: ${aiConfig.provider}`);
    }
}

const AIService = {
    async mapFieldsToProfile(formFields, userProfile, aiConfig) {
        const provider = getProvider(aiConfig);
        const prompt = buildMappingPrompt(formFields, userProfile);

        try {
            const result = await provider.generateContent(prompt);
            return {
                filledFields: result.filledFields || {},
                missingFields: result.missingFields || [],
            };
        } catch (error) {
            console.error('[Jinja-vu] AI mapping error:', error);
            throw error;
        }
    },
};

export default AIService;

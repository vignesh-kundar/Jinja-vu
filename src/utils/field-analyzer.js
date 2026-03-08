/**
 * Field Analyzer — Heuristic analysis to determine form field purpose
 * from name, id, label, placeholder, type, and ARIA attributes.
 */

const FIELD_PATTERNS = {
    firstName: [/first.?name/i, /fname/i, /given.?name/i, /^name$/i],
    lastName: [/last.?name/i, /lname/i, /surname/i, /family.?name/i],
    email: [/e.?mail/i, /email.?address/i],
    phone: [/phone/i, /tel/i, /mobile/i, /cell/i, /contact.?number/i],
    address: [/address/i, /street/i, /addr/i],
    city: [/city/i, /town/i, /locality/i],
    state: [/state/i, /province/i, /region/i],
    zipCode: [/zip/i, /postal/i, /postcode/i, /pin.?code/i],
    country: [/country/i, /nation/i],
    linkedIn: [/linkedin/i, /linked.?in/i],
    github: [/github/i, /git.?hub/i],
    website: [/website/i, /url/i, /homepage/i, /portfolio/i],
    company: [/company/i, /organization/i, /employer/i, /org/i],
    jobTitle: [/title/i, /position/i, /role/i, /designation/i, /job.?title/i],
};

/**
 * Analyze a form field and determine its likely purpose
 */
export function analyzeField(field) {
    const hints = [
        field.name,
        field.id,
        field.placeholder,
        field.ariaLabel,
        field.label,
        field.autocomplete,
    ]
        .filter(Boolean)
        .join(' ');

    for (const [fieldType, patterns] of Object.entries(FIELD_PATTERNS)) {
        for (const pattern of patterns) {
            if (pattern.test(hints)) {
                return fieldType;
            }
        }
    }

    return null; // Unknown field — AI will handle this
}

/**
 * Extract all analyzable info from a DOM form field
 */
export function extractFieldInfo(element) {
    const label = findLabelForElement(element);

    return {
        tagName: element.tagName.toLowerCase(),
        type: element.type || 'text',
        name: element.name || '',
        id: element.id || '',
        placeholder: element.placeholder || '',
        ariaLabel: element.getAttribute('aria-label') || '',
        autocomplete: element.getAttribute('autocomplete') || '',
        label: label ? label.textContent.trim() : '',
        required: element.required || false,
        value: element.value || '',
        options: element.tagName === 'SELECT'
            ? Array.from(element.options).map((o) => ({ value: o.value, text: o.textContent.trim() }))
            : [],
    };
}

/**
 * Find the <label> element associated with a form field
 */
function findLabelForElement(element) {
    // Check for explicit label via "for" attribute
    if (element.id) {
        const label = document.querySelector(`label[for="${element.id}"]`);
        if (label) return label;
    }

    // Check for implicit label (element inside <label>)
    const parentLabel = element.closest('label');
    if (parentLabel) return parentLabel;

    // Check for adjacent label (sibling)
    const prev = element.previousElementSibling;
    if (prev && prev.tagName === 'LABEL') return prev;

    return null;
}

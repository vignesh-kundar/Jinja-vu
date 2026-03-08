// Generate simple PNG icons for the Chrome Extension
import { writeFileSync } from 'fs';

// Create a simple 1-pixel PNG header + solid color icon
// This creates minimalistic purple icons
function createPNG(size) {
    // We'll create an SVG and note that Chrome can use SVGs too,
    // but for maximum compatibility, let's create simple canvas-based PNGs
    // Since we don't have canvas in Node, create SVG icons instead
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#7c5cff;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#9f7aea;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${size * 0.2}" fill="url(#grad)"/>
  <g transform="translate(${size * 0.2}, ${size * 0.15}) scale(${size / 40})">
    <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M2 17L12 22L22 17" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M2 12L12 17L22 12" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`;
    return svg;
}

// Write SVG icons (Chrome supports SVG icons in manifest)
[16, 48, 128].forEach((size) => {
    writeFileSync(`icons/icon${size}.svg`, createPNG(size));
    console.log(`Created icon${size}.svg`);
});

console.log('Icons generated! Note: Using SVG format.');

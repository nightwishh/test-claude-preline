// tailwind.config.ts - Tailwind v4 Configuration
// In v4, most configuration is done in CSS using @theme directive
// This file is optional and mainly used for content paths and plugins

export default {
  // Specify where Tailwind should look for classes
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  
  // Dark mode is configured via CSS in index.css using @theme
  darkMode: 'class',
  
  // All theme customization is now in CSS using @theme directive
  // See src/index.css for color definitions, font families, and other theme config
  
  plugins: [],
};

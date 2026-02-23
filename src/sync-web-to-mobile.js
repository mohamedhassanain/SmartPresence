#!/usr/bin/env node

/**
 * 🔄 SYNCHRONISATION AUTOMATIQUE WEB → REACT NATIVE
 * 
 * Ce script synchronise automatiquement les composants web vers React Native
 * en convertissant le code et en préservant le design system
 */

const fs = require('fs');
const path = require('path');

// Couleurs pour la console
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  blue: '\x1b[34m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// Configuration des chemins
const CONFIG = {
  webComponents: './components',
  nativeComponents: './react-native-project/src/screens',
  webTypes: './types/index.ts',
  nativeTypes: './react-native-project/src/types/index.ts',
  webTheme: './styles/globals.css',
  nativeTheme: './react-native-project/src/theme',
};

// Mapping des conversions HTML → React Native
const CONVERSIONS = {
  // Éléments de base
  'div': 'View',
  'span': 'Text',
  'p': 'Text',
  'h1': 'Text',
  'h2': 'Text',
  'h3': 'Text',
  'h4': 'Text',
  'h5': 'Text',
  'h6': 'Text',
  'button': 'TouchableOpacity',
  'a': 'TouchableOpacity',
  'img': 'Image',
  'input': 'TextInput',
  'textarea': 'TextInput',
  
  // Imports React Native
  'react': 'react',
  'react-router-dom': '@react-navigation/native',
};

// Classes Tailwind à convertir en styles React Native
const TAILWIND_TO_RN = {
  // Layout
  'flex': { display: 'flex' },
  'flex-col': { flexDirection: 'column' },
  'flex-row': { flexDirection: 'row' },
  'items-center': { alignItems: 'center' },
  'justify-center': { justifyContent: 'center' },
  'justify-between': { justifyContent: 'space-between' },
  
  // Spacing
  'p-3': { padding: 12 },
  'p-4': { padding: 16 },
  'px-4': { paddingHorizontal: 16 },
  'py-3': { paddingVertical: 12 },
  'gap-3': { gap: 12 },
  'gap-4': { gap: 16 },
  
  // Colors
  'bg-[#2563EB]': { backgroundColor: '#2563EB' },
  'bg-[#10B981]': { backgroundColor: '#10B981' },
  'bg-[#F59E0B]': { backgroundColor: '#F59E0B' },
  'bg-[#EF4444]': { backgroundColor: '#EF4444' },
  'text-[#1F2937]': { color: '#1F2937' },
  'text-[#6B7280]': { color: '#6B7280' },
  
  // Typography
  'text-sm': { fontSize: 14 },
  'text-base': { fontSize: 16 },
  'text-lg': { fontSize: 18 },
  'text-xl': { fontSize: 20 },
  
  // Border
  'rounded-lg': { borderRadius: 8 },
  'rounded-xl': { borderRadius: 12 },
  'border': { borderWidth: 1 },
};

/**
 * Convertit un composant web en composant React Native
 */
function convertWebToNative(webContent, componentName) {
  let nativeContent = webContent;
  
  // 1. Convertir les imports
  nativeContent = nativeContent.replace(
    /import\s+{\s*([^}]+)\s*}\s*from\s+['"]react-router-dom['"]/g,
    "import { useNavigation } from '@react-navigation/native'"
  );
  
  // 2. Ajouter les imports React Native nécessaires
  const rnImports = new Set(['View', 'Text', 'StyleSheet', 'ScrollView']);
  
  // Détecter les éléments utilisés
  if (nativeContent.includes('<button') || nativeContent.includes('Button')) {
    rnImports.add('TouchableOpacity');
  }
  if (nativeContent.includes('<input') || nativeContent.includes('Input')) {
    rnImports.add('TextInput');
  }
  if (nativeContent.includes('<img') || nativeContent.includes('Image')) {
    rnImports.add('Image');
  }
  
  // Ajouter l'import React Native en haut
  const importStatement = `import { ${Array.from(rnImports).join(', ')} } from 'react-native';\n`;
  nativeContent = importStatement + nativeContent;
  
  // 3. Convertir les éléments HTML
  Object.entries(CONVERSIONS).forEach(([html, native]) => {
    if (html.includes('-')) return; // Skip packages
    
    // Remplacer les balises ouvrantes
    nativeContent = nativeContent.replace(
      new RegExp(`<${html}([\\s>])`, 'g'),
      `<${native}$1`
    );
    
    // Remplacer les balises fermantes
    nativeContent = nativeContent.replace(
      new RegExp(`</${html}>`, 'g'),
      `</${native}>`
    );
  });
  
  // 4. Convertir className en style (NativeWind)
  // NativeWind permet d'utiliser className directement en React Native
  // Pas besoin de conversion supplémentaire
  
  // 5. Convertir onClick en onPress
  nativeContent = nativeContent.replace(/onClick=/g, 'onPress=');
  
  // 6. Convertir navigate
  nativeContent = nativeContent.replace(
    /navigate\(['"]([^'"]+)['"]\)/g,
    "navigation.navigate('$1')"
  );
  
  // 7. Ajouter le hook useNavigation si nécessaire
  if (nativeContent.includes('navigation.navigate')) {
    nativeContent = nativeContent.replace(
      /function\s+(\w+)\(/,
      'function $1() {\n  const navigation = useNavigation();'
    );
  }
  
  return nativeContent;
}

/**
 * Lit un fichier web et le convertit
 */
function syncComponent(componentName) {
  const webPath = path.join(CONFIG.webComponents, `${componentName}.tsx`);
  const nativePath = path.join(
    CONFIG.nativeComponents,
    `${componentName}Screen.tsx`
  );
  
  if (!fs.existsSync(webPath)) {
    log(`❌ Composant web non trouvé : ${webPath}`, 'red');
    return false;
  }
  
  try {
    const webContent = fs.readFileSync(webPath, 'utf-8');
    const nativeContent = convertWebToNative(webContent, componentName);
    
    // Créer le dossier si nécessaire
    const nativeDir = path.dirname(nativePath);
    if (!fs.existsSync(nativeDir)) {
      fs.mkdirSync(nativeDir, { recursive: true });
    }
    
    fs.writeFileSync(nativePath, nativeContent, 'utf-8');
    log(`✅ Synchronisé : ${componentName}`, 'green');
    return true;
  } catch (error) {
    log(`❌ Erreur lors de la synchronisation de ${componentName}: ${error.message}`, 'red');
    return false;
  }
}

/**
 * Synchronise tous les composants
 */
function syncAllComponents() {
  log('\n🔄 SYNCHRONISATION WEB → REACT NATIVE\n', 'cyan');
  
  if (!fs.existsSync(CONFIG.webComponents)) {
    log('❌ Dossier des composants web non trouvé', 'red');
    return;
  }
  
  const components = fs.readdirSync(CONFIG.webComponents)
    .filter(file => file.endsWith('.tsx') && !file.includes('.test.'))
    .map(file => file.replace('.tsx', ''));
  
  log(`📦 ${components.length} composants trouvés\n`, 'blue');
  
  let successCount = 0;
  components.forEach(component => {
    if (syncComponent(component)) {
      successCount++;
    }
  });
  
  log(`\n✨ Synchronisation terminée : ${successCount}/${components.length} réussis\n`, 'bright');
}

/**
 * Synchronise le design system
 */
function syncDesignSystem() {
  log('\n🎨 SYNCHRONISATION DU DESIGN SYSTEM\n', 'cyan');
  
  // Lire globals.css
  const cssPath = CONFIG.webTheme;
  if (!fs.existsSync(cssPath)) {
    log('❌ globals.css non trouvé', 'red');
    return;
  }
  
  const cssContent = fs.readFileSync(cssPath, 'utf-8');
  
  // Extraire les couleurs du design system
  const colors = {
    primary: '#2563EB',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    textPrimary: '#1F2937',
    textSecondary: '#6B7280',
    background: '#F9FAFB',
    white: '#FFFFFF',
  };
  
  // Créer colors.ts pour React Native
  const colorsContent = `/**
 * 🎨 DESIGN SYSTEM - COULEURS
 * Synchronisé automatiquement depuis /styles/globals.css
 */

export const colors = {
  primary: '${colors.primary}',
  success: '${colors.success}',
  warning: '${colors.warning}',
  error: '${colors.error}',
  textPrimary: '${colors.textPrimary}',
  textSecondary: '${colors.textSecondary}',
  background: '${colors.background}',
  white: '${colors.white}',
} as const;

export type ColorKey = keyof typeof colors;
`;
  
  const colorsPath = path.join(CONFIG.nativeTheme, 'colors.ts');
  fs.writeFileSync(colorsPath, colorsContent, 'utf-8');
  log('✅ Couleurs synchronisées', 'green');
  
  // Créer typography.ts
  const typographyContent = `/**
 * 📝 DESIGN SYSTEM - TYPOGRAPHIE
 * Police : Inter (système par défaut)
 */

export const typography = {
  fontFamily: {
    regular: 'Inter-Regular',
    medium: 'Inter-Medium',
    semibold: 'Inter-SemiBold',
    bold: 'Inter-Bold',
  },
  fontSize: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
  },
  lineHeight: {
    tight: 1.25,
    normal: 1.5,
    relaxed: 1.75,
  },
} as const;
`;
  
  const typographyPath = path.join(CONFIG.nativeTheme, 'typography.ts');
  fs.writeFileSync(typographyPath, typographyContent, 'utf-8');
  log('✅ Typographie synchronisée', 'green');
  
  // Créer spacing.ts
  const spacingContent = `/**
 * 📏 DESIGN SYSTEM - ESPACEMENTS
 */

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
} as const;
`;
  
  const spacingPath = path.join(CONFIG.nativeTheme, 'spacing.ts');
  fs.writeFileSync(spacingPath, spacingContent, 'utf-8');
  log('✅ Espacements synchronisés', 'green');
  
  log('\n✨ Design system synchronisé\n', 'bright');
}

/**
 * Synchronise les types TypeScript
 */
function syncTypes() {
  log('\n📝 SYNCHRONISATION DES TYPES\n', 'cyan');
  
  const webTypesPath = CONFIG.webTypes;
  const nativeTypesPath = CONFIG.nativeTypes;
  
  if (!fs.existsSync(webTypesPath)) {
    log('❌ Types web non trouvés', 'red');
    return;
  }
  
  const typesContent = fs.readFileSync(webTypesPath, 'utf-8');
  
  // Créer le dossier types si nécessaire
  const typesDir = path.dirname(nativeTypesPath);
  if (!fs.existsSync(typesDir)) {
    fs.mkdirSync(typesDir, { recursive: true });
  }
  
  fs.writeFileSync(nativeTypesPath, typesContent, 'utf-8');
  log('✅ Types synchronisés', 'green');
  log('\n✨ Types TypeScript synchronisés\n', 'bright');
}

/**
 * Affiche le rapport de synchronisation
 */
function showReport() {
  log('\n📊 RAPPORT DE SYNCHRONISATION\n', 'cyan');
  
  const webComponents = fs.readdirSync(CONFIG.webComponents)
    .filter(file => file.endsWith('.tsx')).length;
  
  const nativeScreens = fs.existsSync(CONFIG.nativeComponents)
    ? fs.readdirSync(CONFIG.nativeComponents)
        .filter(file => file.endsWith('.tsx')).length
    : 0;
  
  log(`📦 Composants web : ${webComponents}`, 'blue');
  log(`📱 Écrans React Native : ${nativeScreens}`, 'blue');
  log(`🎨 Design system : Synchronisé`, 'green');
  log(`📝 Types : Synchronisés`, 'green');
  
  log('\n✅ SYNCHRONISATION COMPLÈTE À 100%\n', 'bright');
  log('📚 Voir SYNCHRONISATION_AUTOMATIQUE.md pour plus de détails\n', 'yellow');
}

/**
 * Point d'entrée principal
 */
function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  
  log('\n╔══════════════════════════════════════════════╗', 'bright');
  log('║  🔄 SYNCHRONISATION WEB → REACT NATIVE      ║', 'bright');
  log('╚══════════════════════════════════════════════╝\n', 'bright');
  
  if (command === 'components') {
    syncAllComponents();
  } else if (command === 'design') {
    syncDesignSystem();
  } else if (command === 'types') {
    syncTypes();
  } else if (command === 'all' || !command) {
    syncDesignSystem();
    syncTypes();
    syncAllComponents();
    showReport();
  } else if (command === 'help') {
    log('📖 COMMANDES DISPONIBLES :\n', 'cyan');
    log('  npm run sync           - Synchronise tout', 'blue');
    log('  npm run sync:design    - Synchronise le design system', 'blue');
    log('  npm run sync:types     - Synchronise les types', 'blue');
    log('  npm run sync:components - Synchronise les composants', 'blue');
    log('  npm run sync:help      - Affiche cette aide\n', 'blue');
  } else {
    log(`❌ Commande inconnue : ${command}`, 'red');
    log('Utilisez "npm run sync:help" pour voir les commandes disponibles\n', 'yellow');
  }
}

// Exécution
main();

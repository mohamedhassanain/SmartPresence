/**
 * Détection de la plateforme (Web vs Native)
 * Utilisé pour adapter le code selon l'environnement d'exécution
 */

import { Capacitor } from '@capacitor/core';

/**
 * Vérifie si l'app tourne sur une plateforme native (Android/iOS)
 */
export const isNative = (): boolean => {
  return Capacitor.isNativePlatform();
};

/**
 * Vérifie si l'app tourne sur Android
 */
export const isAndroid = (): boolean => {
  return Capacitor.getPlatform() === 'android';
};

/**
 * Vérifie si l'app tourne sur iOS
 */
export const isIOS = (): boolean => {
  return Capacitor.getPlatform() === 'ios';
};

/**
 * Vérifie si l'app tourne dans un navigateur web
 */
export const isWeb = (): boolean => {
  return Capacitor.getPlatform() === 'web';
};

/**
 * Retourne le nom de la plateforme actuelle
 * @returns 'web' | 'android' | 'ios'
 */
export const getPlatform = (): string => {
  return Capacitor.getPlatform();
};

/**
 * Informations détaillées sur la plateforme
 */
export const getPlatformInfo = () => {
  return {
    platform: getPlatform(),
    isNative: isNative(),
    isAndroid: isAndroid(),
    isIOS: isIOS(),
    isWeb: isWeb(),
  };
};

/**
 * Affiche les informations de la plateforme (debug)
 */
export const logPlatformInfo = () => {
  const info = getPlatformInfo();
  console.log('🔍 Platform Info:', info);
  return info;
};

/**
 * Tests unitaires pour le service de validation de présence
 * Vérifie que la logique GPS 20m + reconnaissance faciale fonctionne correctement
 */

import {
  calculateGpsDistance,
  validateGpsProximity,
  validateFacialRecognition,
  validateAttendanceComplete,
} from "./attendanceValidation";

// 📍 Coordonnées Casablanca (école hypothétique)
const PROFESSOR_LOCATION = {
  lat: 33.5731,
  lng: -7.5898,
};

describe("AttendanceValidation Service", () => {
  describe("calculateGpsDistance", () => {
    it("devrait calculer 0m quand les deux points sont identiques", () => {
      const distance = calculateGpsDistance(
        PROFESSOR_LOCATION.lat,
        PROFESSOR_LOCATION.lng,
        PROFESSOR_LOCATION.lat,
        PROFESSOR_LOCATION.lng
      );
      expect(Math.round(distance)).toBe(0);
    });

    it("devrait calculer environ 111km pour 1 degré de latitude", () => {
      const distance = calculateGpsDistance(
        PROFESSOR_LOCATION.lat,
        PROFESSOR_LOCATION.lng,
        PROFESSOR_LOCATION.lat + 1,
        PROFESSOR_LOCATION.lng
      );
      // ~111km ±2%
      expect(distance).toBeGreaterThan(108000);
      expect(distance).toBeLessThan(114000);
    });
  });

  describe("validateGpsProximity", () => {
    it("devrait valider un étudiant à 5m du professeur", () => {
      // Étudiant très proche (5m ≈ 0.00005 degrés)
      const result = validateGpsProximity(
        PROFESSOR_LOCATION.lat + 0.00005,
        PROFESSOR_LOCATION.lng,
        PROFESSOR_LOCATION.lat,
        PROFESSOR_LOCATION.lng,
        20
      );

      expect(result.isValid).toBe(true);
      expect(result.distanceMeters).toBeLessThan(20);
    });

    it("devrait refuser un étudiant à 50m du professeur", () => {
      // Étudiant à ~50m (0.0005 degrés)
      const result = validateGpsProximity(
        PROFESSOR_LOCATION.lat + 0.0005,
        PROFESSOR_LOCATION.lng,
        PROFESSOR_LOCATION.lat,
        PROFESSOR_LOCATION.lng,
        20
      );

      expect(result.isValid).toBe(false);
      expect(result.distanceMeters).toBeGreaterThan(20);
    });

    it("devrait accepter exactement 20m", () => {
      // Étudiant à ~20m (0.0002 degrés)
      const result = validateGpsProximity(
        PROFESSOR_LOCATION.lat + 0.0002,
        PROFESSOR_LOCATION.lng,
        PROFESSOR_LOCATION.lat,
        PROFESSOR_LOCATION.lng,
        20
      );

      expect(result.isValid).toBe(true);
    });
  });

  describe("validateFacialRecognition", () => {
    it("devrait refuser si pas de clignements", () => {
      const result = validateFacialRecognition("data:image/jpeg;...", 0, 3);
      expect(result.isValid).toBe(false);
      expect(result.reason).toContain("Vivacité insuffisante");
    });

    it("devrait refuser si moins de 3 clignements", () => {
      const result = validateFacialRecognition("data:image/jpeg;...", 2, 3);
      expect(result.isValid).toBe(false);
    });

    it("devrait accepter avec 3 clignements et photo", () => {
      const result = validateFacialRecognition("data:image/jpeg;...", 3, 3);
      expect(result.isValid).toBe(true);
    });

    it("devrait refuser si pas de photo", () => {
      const result = validateFacialRecognition("", 3, 3);
      expect(result.isValid).toBe(false);
      expect(result.reason).toContain("Aucune photo");
    });

    it("devrait accepter avec plus de 3 clignements", () => {
      const result = validateFacialRecognition("data:image/jpeg;...", 5, 3);
      expect(result.isValid).toBe(true);
    });
  });

  describe("validateAttendanceComplete", () => {
    it("✅ devrait accepter avec GPS valide + reconnaissance faciale valide", () => {
      const result = validateAttendanceComplete(
        PROFESSOR_LOCATION.lat + 0.00005, // ~5m
        PROFESSOR_LOCATION.lng,
        PROFESSOR_LOCATION.lat,
        PROFESSOR_LOCATION.lng,
        "data:image/jpeg;...",
        3,
        20
      );

      expect(result.isValid).toBe(true);
      expect(result.gpsValid).toBe(true);
      expect(result.facialRecognitionValid).toBe(true);
      expect(result.distanceMeters).toBeLessThan(20);
    });

    it("❌ devrait refuser si distance > 20m", () => {
      const result = validateAttendanceComplete(
        PROFESSOR_LOCATION.lat + 0.0005, // ~50m
        PROFESSOR_LOCATION.lng,
        PROFESSOR_LOCATION.lat,
        PROFESSOR_LOCATION.lng,
        "data:image/jpeg;...",
        3,
        20
      );

      expect(result.isValid).toBe(false);
      expect(result.gpsValid).toBe(false);
      expect(result.facialRecognitionValid).toBe(false);
      expect(result.errorMessage).toContain("trop loin");
    });

    it("❌ devrait refuser si pas assez de clignements", () => {
      const result = validateAttendanceComplete(
        PROFESSOR_LOCATION.lat + 0.00005, // ~5m - GPS OK
        PROFESSOR_LOCATION.lng,
        PROFESSOR_LOCATION.lat,
        PROFESSOR_LOCATION.lng,
        "data:image/jpeg;...",
        2, // Seulement 2 clignements
        20
      );

      expect(result.isValid).toBe(false);
      expect(result.gpsValid).toBe(true); // GPS OK
      expect(result.facialRecognitionValid).toBe(false); // Facial échoue
      expect(result.errorMessage).toContain("Vivacité");
    });

    it("❌ devrait refuser si pas de photo", () => {
      const result = validateAttendanceComplete(
        PROFESSOR_LOCATION.lat + 0.00005, // ~5m - GPS OK
        PROFESSOR_LOCATION.lng,
        PROFESSOR_LOCATION.lat,
        PROFESSOR_LOCATION.lng,
        "", // Pas de photo
        3, // 3 clignements OK
        20
      );

      expect(result.isValid).toBe(false);
      expect(result.gpsValid).toBe(true);
      expect(result.facialRecognitionValid).toBe(false);
      expect(result.errorMessage).toContain("photo");
    });

    it("🎯 Scénario complet SUCCÈS", () => {
      // Étudiant: Latitude 33.57315, Longitude -7.5898 (5m du professeur)
      // Distance calculée: ~5-10m ✅
      const result = validateAttendanceComplete(
        33.57315,
        -7.5898,
        PROFESSOR_LOCATION.lat,
        PROFESSOR_LOCATION.lng,
        "data:image/jpeg;base64,/9j/4AAQSkZJRg...", // Photo valide
        3, // 3 clignements ✅
        20 // Limite 20m
      );

      console.log("📊 Résultat de validation:", {
        isValid: result.isValid,
        gpsValid: result.gpsValid,
        facialRecognitionValid: result.facialRecognitionValid,
        distanceMeters: result.distanceMeters,
        errorMessage: result.errorMessage,
      });

      expect(result.isValid).toBe(true);
      expect(result.distanceMeters).toBeLessThan(20);
    });

    it("🎯 Scénario complet ÉCHEC - Trop loin", () => {
      // Étudiant à 100m ❌
      const result = validateAttendanceComplete(
        33.5731 + 0.001, // ~100m
        -7.5898,
        PROFESSOR_LOCATION.lat,
        PROFESSOR_LOCATION.lng,
        "data:image/jpeg;...",
        3,
        20
      );

      expect(result.isValid).toBe(false);
      expect(result.gpsValid).toBe(false);
      expect(result.distanceMeters).toBeGreaterThan(20);
    });

    it("🎯 Scénario complet ÉCHEC - Pas de reconnaissance", () => {
      // Pas de vivacité (0 clignements)
      const result = validateAttendanceComplete(
        33.57315, // 5m - GPS OK
        -7.5898,
        PROFESSOR_LOCATION.lat,
        PROFESSOR_LOCATION.lng,
        "", // Pas de photo
        0, // 0 clignements ❌
        20
      );

      expect(result.isValid).toBe(false);
      expect(result.facialRecognitionValid).toBe(false);
    });
  });

  describe("Cas limites", () => {
    it("devrait gérer les coordonnées polaires", () => {
      // Pôle Nord
      const result = calculateGpsDistance(90, 0, 90, 180);
      expect(result).toBe(0); // Les deux points sont le même pôle
    });

    it("devrait gérer l'antidiamétral", () => {
      // Pôles opposés
      const distance = calculateGpsDistance(90, 0, -90, 0);
      // ~20037 km (demi-circonférence)
      expect(distance).toBeGreaterThan(19000000);
      expect(distance).toBeLessThan(21000000);
    });
  });
});

// Script de test manual
if (import.meta.hot) {
  console.log("🧪 Tests de validation de présence chargés");
  console.log("Distance Casablanca (33.57°, -7.59°) → (33.57°, -7.59°): 0m");

  const result = validateGpsProximity(
    33.57315,
    -7.5898,
    33.5731,
    -7.5898,
    20
  );
  console.log("Test GPS proche:", result);

  const complete = validateAttendanceComplete(
    33.57315,
    -7.5898,
    33.5731,
    -7.5898,
    "data:image/jpeg;...",
    3,
    20
  );
  console.log("Test validation complète:", complete);
}

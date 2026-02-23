/**
 * Fonctions utilitaires pour la géolocalisation
 */

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/**
 * Calcule la distance entre deux points géographiques en utilisant la formule de Haversine.
 * @param lat1 Latitude du premier point
 * @param lon1 Longitude du premier point
 * @param lat2 Latitude du deuxième point
 * @param lon2 Longitude du deuxième point
 * @returns Distance en mètres
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Rayon de la Terre en mètres
  const φ1 = (lat1 * Math.PI) / 180; // φ, λ en radians
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const distance = R * c; // Distance en mètres
  return distance;
}

/**
 * Vérifie si un point est à l'intérieur d'un rayon donné d'un autre point.
 * @param center Lat/Lon du point central (e.g., position du professeur)
 * @param point Lat/Lon du point à vérifier (e.g., position de l'étudiant)
 * @param radius Rayon en mètres
 * @returns true si le point est à l'intérieur du rayon, false sinon
 */
export function isWithinRadius(
  center: Coordinates,
  point: Coordinates,
  radius: number
): boolean {
  const distance = calculateDistance(
    center.latitude,
    center.longitude,
    point.latitude,
    point.longitude
  );
  return distance <= radius;
}

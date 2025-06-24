export function calculatePolygonCenter(coordinates: number[][][]): [number, number] {
  if (!coordinates || coordinates.length === 0 || coordinates[0].length === 0) {
    return [0, 0];
  }

  const ring = coordinates[0];
  let totalLat = 0;
  let totalLng = 0;
  let count = 0;

  for (const point of ring) {
    if (point.length >= 2) {
      totalLng += point[0];
      totalLat += point[1];
      count++;
    }
  }

  if (count === 0) return [0, 0];

  return [totalLat / count, totalLng / count];
}

export function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  
  return `${Math.abs(lat).toFixed(4)}°${latDir}, ${Math.abs(lng).toFixed(4)}°${lngDir}`;
}

export function isValidPolygon(coordinates: number[][][]): boolean {
  if (!coordinates || coordinates.length === 0) return false;
  
  const ring = coordinates[0];
  if (ring.length < 4) return false;
  
  // Check if first and last points are the same (closed polygon)
  const first = ring[0];
  const last = ring[ring.length - 1];
  
  return first[0] === last[0] && first[1] === last[1];
}

export function createCircularPolygon(center: [number, number], radiusKm: number, points: number = 16): number[][][] {
  const [lat, lng] = center;
  const coordinates: number[][] = [];
  
  for (let i = 0; i <= points; i++) {
    const angle = (i * 360) / points;
    const radians = (angle * Math.PI) / 180;
    
    // Approximate km to degrees conversion
    const latOffset = (radiusKm / 111.32) * Math.cos(radians);
    const lngOffset = (radiusKm / (111.32 * Math.cos(lat * Math.PI / 180))) * Math.sin(radians);
    
    coordinates.push([lng + lngOffset, lat + latOffset]);
  }
  
  return [coordinates];
}
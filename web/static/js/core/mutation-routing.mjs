export const ROUTING = Object.freeze({
  MK1: ['MK2'], MK3: ['MK2'], MKM4: ['MK2'], MKM6: ['MK5'],
  MK7: ['MK5'], MKM1: ['MK5'], MKM2: ['MK5'],
});

export function resolveDestinations(originOutlet) {
  return [...(ROUTING[originOutlet] || [])];
}

export function isValidRoute(originOutlet, destinationOutlet) {
  return resolveDestinations(originOutlet).includes(destinationOutlet);
}

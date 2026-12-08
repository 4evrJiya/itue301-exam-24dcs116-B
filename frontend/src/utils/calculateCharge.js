// Same rule as the server: 50 + 20 x weightKg, x1.5 for express, rounded to the nearest rupee.
// Used only for the live "Estimated charge"; the server always computes the real charge.
export function calculateCharge(weightKg, serviceType) {
  let charge = 50 + 20 * weightKg;
  if (serviceType === 'express') {
    charge = charge * 1.5;
  }
  return Math.round(charge);
}

// charge = 50 + 20 x weightKg, x1.5 for express, rounded to the nearest rupee
// Example: 2 kg express -> (50 + 40) x 1.5 = 135
function calculateCharge(weightKg, serviceType) {
  let charge = 50 + 20 * weightKg;
  if (serviceType === 'express') {
    charge = charge * 1.5;
  }
  return Math.round(charge);
}

module.exports = calculateCharge;

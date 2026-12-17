// 2026 car figures. "FIA" = 2026 Technical Regulations Section C issue 21. "fit" = tuned so our lap matches
// OpenF1 telemetry from 2026 qualifying. "est" = engineering estimate, no public figure exists.
export const CAR = {
  mass: 768,            // kg with driver and tyres, no fuel (FIA minimum 724 kg plus nominal tyre mass)
  fuel: 8,              // kg in qualifying trim
  wheelbase: 3.4,       // m (FIA maximum)
  width: 1.9,           // m (FIA maximum)
  frontWeight: 0.455,   // FIA: at least 0.44 front and 0.54 rear
  cgHeight: 0.27,       // est
  yawInertia: 1050,     // kg m2, est
  trackFront: 1.62, trackRear: 1.525, wheelRadius: 0.355,
  wheelInertiaF: 1.0, wheelInertiaR: 1.35, engineInertia: 0.022, // est
  noseX: 2.75, tailX: -2.45, // body ends relative to the centre of mass, for wall contact
  aero: {
    rho: 1.17,          // 25 C at sea level
    corner: { cla: 5.2, cda: 1.18 }, // m2, fit
    straight: { cla: 4.1, cda: 0.93 }, // wings open: about -28% downforce and -20% drag, then fit
    frontShare: 0.436, frontShareStraight: 0.425, // est
    moveTime: 0.4,      // s for the flaps to travel (FIA maximum)
  },
  tyre: {
    mu: 1.935, muLong: 1.70, loadSens: 0.055, refLoad: 4000, // fit
    rearGrip: 1.06,     // wider rears
    shape: 1.5, shapeR: 1.58, // how quickly grip falls past the peak: to 71% in front and 62% at the rear when fully sliding
    peakAngleF: 0.118, peakAngleR: 0.104, peakSlip: 0.095, // radians, ratio
    optTemp: 100, tempWidth: 75, heat: 0.6, heatMax: 110, wearRate: 0.00004, rolling: 0.012,
  },
  rollFront: 0.56,      // share of sideways load transfer taken by the front axle, est
  steerMax: 0.33,       // rad at the road wheels
  brake: { maxForce: 47000, bias: 0.57 }, // N at the contact patches with full pedal; share on the front axle
  ice: { efficiency: 0.48, idle: 4500, limit: 12800 }, // thermal efficiency est
  fuelFlow: (rpm) => Math.min(3000, 0.27 * rpm + 165), // MJ per hour (FIA C5.2)
  ers: { power: 350, torque: 500, store: 4, minSpeedFromStart: 50, offThrottle: 60, partLoad: 200, lapRecharge: 8.5 }, // kW, Nm at the crank, MJ, km/h, kW, kW the motor may take from the engine at part throttle (est), MJ a lap
  driveline: 0.96,
  // engine rpm per km/h in each gear: 3 to 8 measured from telemetry, 1 and 2 extended to match
  rpmPerKmh: [0, 112, 86, 70.5, 61.0, 52.2, 45.2, 39.8, 35.5],
  shiftUp: 11750, shiftTime: 0.035,
};
// Electric power allowed at a given speed, kW (FIA C5.2.8)
export function ersCap(kmh, overtake) {
  if (overtake) return Math.max(0, Math.min(350, 7100 - 20 * kmh));
  return Math.max(0, Math.min(350, kmh < 340 ? 1800 - 5 * kmh : 6900 - 20 * kmh));
}
// grip multiplier, drag as a fraction of weight, roughness
export const SURFACE = {
  asphalt: { mu: 1, drag: 0, rough: 0 }, paint: { mu: 0.94, drag: 0, rough: 0.02 }, kerb: { mu: 0.94, drag: 0.004, rough: 0.3 },
  grass: { mu: 0.42, drag: 0.07, rough: 0.35 }, gravel: { mu: 0.5, drag: 0.42, rough: 0.7 }, concrete: { mu: 0.88, drag: 0.004, rough: 0.06 },
};
export const SURFACE_BY_ID = ['asphalt', 'paint', 'grass', 'gravel', 'concrete'];
// dry tyres: grip relative to soft and how fast they wear, est
export const COMPOUNDS = { S: { name: 'Soft', color: '#e8202a', grip: 1.0, wear: 1.7 }, M: { name: 'Medium', color: '#f5c518', grip: 0.988, wear: 1.0 }, H: { name: 'Hard', color: '#f2f2f2', grip: 0.977, wear: 0.62 } };

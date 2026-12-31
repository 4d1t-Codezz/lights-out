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
    shutAt: 14, // m/s2 sideways: in a bend harder than this the wings go back to Corner Mode, even inside a zone
    nudge: 0.45, // s a car may pull sideways harder than that on a straight road before it counts as a bend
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
  ers: { power: 350, torque: 500, store: 4, minSpeedFromStart: 50, offThrottle: 60, partLoad: 350 }, // kW, Nm at the crank, MJ, km/h, kW (est), kW the motor may take from the engine at part throttle
  driveline: 0.96,
  // engine rpm per km/h in each gear: 3 to 8 measured from telemetry, 1 and 2 extended to match
  rpmPerKmh: [0, 112, 86, 70.5, 61.0, 52.2, 45.2, 39.8, 35.5],
  shiftUp: 11750, shiftTime: 0.035,
};
// Electric power allowed at a given speed, kW (FIA C5.2.8, and the power unit sheet the FIA publishes for each race). street: the lower curve set for Monaco and Singapore
export function ersCap(kmh, overtake = false, street = false) {
  const kw = street ? (overtake ? Math.min(750 - 2 * kmh, 4650 - 15 * kmh) : 1050 - 3.5 * kmh) : overtake ? 7100 - 20 * kmh : kmh < 340 ? 1800 - 5 * kmh : 6900 - 20 * kmh;
  return Math.max(0, Math.min(350, kw));
}
// A circuit's own electric rules. T.ers: { race, quali: MJ a lap that may be put back, street, low: [[from, to], ...] metres held to 250 kW in a race, overtake: [detection line, activation line] }
const USUAL = { race: 8.5, quali: 8.5, low: [], overtake: null };
// MJ that may be put back into the battery in one lap (FIA C5.2.10)
export const lapRecharge = (T, { quali = false, overtake = false } = {}) => { const e = T.ers || USUAL; return quali ? e.quali : e.race + (overtake ? 0.5 : 0); };
// The most the motor may give at this place and speed. quali: practice and qualifying, where the overtake curve applies all lap; overtake: Overtake Mode is active in a race
export function ersMost(T, s, kmh, { quali = false, overtake = false } = {}) {
  const e = T.ers || USUAL; if (!quali) for (const [a, b] of e.low) if (s >= a && s <= b) return Math.min(250, ersCap(kmh, false, e.street));
  return ersCap(kmh, quali || overtake, e.street);
}
// How the electric power may be eased off while the driver stays flat out (FIA C5.12.4 to C5.12.7): by 150 kW at once, a second later by `fade` kW per second, freely below 100 kW, and not up again until the driver has lifted.
// T.ers: fade; drop: [[from, to], ...] where it may go at once; again: where it may come back; slow: [[from, to, km/h], ...] where it may also go at once below that speed, elsewhere 210. dropQ and againQ hold in qualifying only. Without drop there is no limit.
const within = (list, s) => list.some(([a, b]) => (a <= b ? s >= a && s <= b : s >= a || s <= b));
export function fading(T, quali = false) {
  const e = T.ers || USUAL, zones = (k) => [...(e[k] || []), ...((quali && e[`${k}Q`]) || [])], drop = zones('drop'), slow = e.slow || [];
  return { rate: e.fade || 100, again: zones('again'), free: (s, kmh) => !e.drop || within(drop, s) || kmh < 210 || slow.some((z) => kmh < z[2] && within([z], s)) };
}
// grip multiplier, drag as a fraction of weight, roughness, and what rain leaves of that grip compared with wet asphalt: smooth paint is the slipperiest
export const SURFACE = {
  asphalt: { mu: 1, drag: 0, rough: 0, wet: 1 }, paint: { mu: 0.94, drag: 0, rough: 0.02, wet: 0.8 }, kerb: { mu: 0.94, drag: 0.004, rough: 0.3, wet: 0.82 },
  grass: { mu: 0.42, drag: 0.07, rough: 0.35, wet: 0.8 }, gravel: { mu: 0.5, drag: 0.42, rough: 0.7, wet: 1 }, concrete: { mu: 0.88, drag: 0.004, rough: 0.06, wet: 0.92 },
};
export const SURFACE_BY_ID = ['asphalt', 'paint', 'grass', 'gravel', 'concrete'];
export const LAID = { STEP: 0.1, MAP: 0, HARD: 1 }; // what src/world/cover.js notes beside the road, every STEP metres outwards: nothing laid over the map there, paint or paving, or else the number of a loose surface
// dry tyres: grip relative to soft and how fast they wear, est
export const WET_GRIP = 0.82; // of the dry grip, for a wet road on intermediate tyres: a lap takes about an eighth longer, close to real wet sessions
export const COMPOUNDS = { S: { name: 'Soft', color: '#e8202a', grip: 1.0, wear: 1.7 }, M: { name: 'Medium', color: '#f5c518', grip: 0.988, wear: 1.0 }, H: { name: 'Hard', color: '#f2f2f2', grip: 0.977, wear: 0.62 }, I: { name: 'Intermediate', color: '#3fae3a', grip: 1, wear: 0.8, rain: true } };
export const tyresFor = (wet) => Object.keys(COMPOUNDS).filter((k) => !!COMPOUNDS[k].rain === !!wet); // nobody runs slicks in the rain

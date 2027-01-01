// What changed, newest first. The first entry is shown once when the game opens after an update.
import pkg from '../../package.json';
export const VERSION = pkg.version;
export const NEWS = [
  {
    version: '0.20.0', title: 'Fun for everybody',
    items: [
      ['Fun Mode is easy to drive', 'Much more grip, full driving help and hardly any damage. Brake late, cut a corner, get hit: you stay in the race.'],
      ['Honest records', 'Laps with a rocket no longer count as your best lap, and Fun Mode no longer makes the AI harder in other races.'],
      ['One view less', 'The helmet view is gone. The cockpit shows the same seat without the visor.'],
    ],
  },
  {
    version: '0.19.2', title: 'Room for your music',
    items: [
      ['Fullscreen', 'The music card keeps its place beside the tyres in fullscreen. It used to slide on top of them.'],
      ['Clean corners', 'The glass panels keep smooth corners when the window changes its size.'],
    ],
  },
  {
    version: '0.19.1', title: 'Smooth at night',
    items: [
      ['Even light', 'No more hard lines across road and walls after dark, and none at all in the tunnels of Madrid and Monaco.'],
      ['Fewer stutters', 'Night races run smoother on battery. The game notices small stutters sooner and puts them right.'],
      ['Run-off you can trust', 'Green paint and concrete grip like what they are, and the gravel at Shanghai and Suzuka slows you down.'],
      ['Closer to the real thing', 'The hills with palms at Sepang, open sky at Monza, and lower woods at Suzuka.'],
    ],
  },
  {
    version: '0.19.0', title: 'See everything',
    items: [
      ['Easy drive camera', 'High, steady and well back. It turns into every corner before you do, so you always see where the road goes. Press C or Y to find it.'],
      ['New light, day and night', 'Shade is no longer black, floodlights bounce off road and walls, and lamps stopped fogging the picture.'],
      ['Honest grass', 'The tyres feel the grass you see. With driving help on, two wheels over the line are forgiven. On Real they are not.'],
      ['Slides you can catch', 'Slide control now brings the car back from much bigger slides, and works with you when you steer against one yourself.'],
      ['Put right', 'Trees, stands, the stars at COTA, Madrid\'s dark tunnels, names on the boards, and rivals wrecked in the pit lane.'],
    ],
  },
  {
    version: '0.18.0', title: 'Light where it falls',
    items: [
      ['Lamps that light the road', 'At night every lamp lights the road, walls and cars beneath it. Monaco and Madrid have lit tunnels.'],
      ['Tracks like on television', 'Skies, walls, kerbs and painted run-off matched to pictures from real cars, circuit by circuit.'],
      ['The camera above the driver', 'Framed as in a broadcast, with a helmet for each of the 22 drivers and their number on top.'],
    ],
  },
  {
    version: '0.17.2', title: 'No loose ends',
    items: [
      ['Walls that meet', 'By the pits, walls join the next barrier or end in tyres, and none stands in the lane.'],
      ['Interlagos', 'A proper wall now runs between the pit entry and the track beside it. You can hit it.'],
      ['Cockpit details', 'Clean edges on the sleeves, darker stickers down by your elbow, and pads in the right colour.'],
    ],
  },
  {
    version: '0.17.1', title: 'A real driver\'s seat',
    items: [
      ['Thumbs on the wheel', 'The hands hold the grips where they really are, in every team\'s car.'],
      ['Inside the cockpit', 'Stitched padding beside your head and bare carbon ahead of it, in place of painted sheets.'],
      ['Race suits', 'Matte cloth that creases at the wrist, and hands you can see at dusk and in the rain.'],
    ],
  },
  {
    version: '0.17.0', title: 'Hands on the wheel',
    items: [
      ['Real hands', 'Gloved fingers close round the grips, sleeves crease and fold, and light falls across the wheel.'],
      ['A truer view', 'The cockpit camera sees what a driver sees, with the whole wheel in the picture.'],
      ['Damage at a glance', 'Your car from above, redrawn: wings, floor and tyres each show their own wear and hurt.'],
      ['Clear pit lanes', 'Nothing stands in the way in or out any more, and the walls run all the way through.'],
      ['Every circuit gone over', 'All 23 laps were checked and put right, from the pit wall at Las Vegas to the bridge at Suzuka.'],
    ],
  },
  {
    version: '0.16.1', title: 'Out of the fog',
    items: [
      ['Fuller trees', 'Woods are thick and green, without white holes where the sky showed through.'],
      ['Cleaner run-off', 'Asphalt beside painted lines looks like asphalt again, not a pale smear.'],
      ['Steadier', 'When a scene gets heavy, the picture adapts twice as fast to stay smooth.'],
    ],
  },
  {
    version: '0.16.0', title: 'Under investigation',
    items: [
      ['Penalties', 'Three warnings for track limits, then 5 seconds each time. Cutting a corner or driving into someone costs time too.'],
      ['Pit lanes rebuilt', 'Every way in and out now joins the road cleanly, and nobody stands in the lane.'],
      ['Feet on the ground', 'Off the road, your car follows the ground instead of floating above it.'],
      ['A cockpit that has been raced', 'The suit has folds, seams and knitted cuffs, and the bodywork picks up dust and rubber.'],
      ['Tidier circuits', 'Stands step down slopes instead of standing on stilts, and walls, asphalt and grass lost their glitches.'],
    ],
  },
  {
    version: '0.15.0', title: 'Clear as glass',
    items: [
      ['Your car from above', 'See the wear of every tyre and which parts are hurt, down to the left or right end of the front wing.'],
      ['Fuller menus', 'Your circuit, your driver and your race stand beside the menu, on clearer glass.'],
      ['A picture of every circuit', 'Loading fills the screen with the place you are going to.'],
      ['Better light', 'Daylight reaches into the cockpit, sunsets have a real sky again, and thin shadows no longer break into dots.'],
    ],
  },
  {
    version: '0.14.1', title: 'Putting things right',
    items: [
      ['Suits and dials', 'Every team has its own race suit, and the bright pie on the Red Bull wheel is gone.'],
      ['No more shortcuts', 'Walls stand between roads that run side by side at Baku, Miami, Montréal and Silverstone.'],
      ['Real trees', 'Umbrella pines at Barcelona, thick jungle at Sepang, and fuller woods everywhere else.'],
      ['Stands and landmarks', 'Grandstands in their real places at Miami, Baku and Melbourne, La Ronde at Montréal and a new pit building at Madrid.'],
      ['Gravel that bites', 'The traps at Sepang slow you down now.'],
    ],
  },
  {
    version: '0.14.0', title: 'Every circuit, rebuilt',
    items: [
      ['Thirteen more circuits', 'Baku, Barcelona, Hungaroring, Lusail, Madrid, Melbourne, Mexico City, Miami, Montréal, Red Bull Ring, Sepang, Shanghai and Zandvoort.'],
      ['Low sun, long shade', 'Sunset has a pale golden sky, haze at the end of the straight and deep shadows.'],
      ['A cockpit that glows', 'The car goes dark around you, and the dials and shift lights on the wheel light up.'],
      ['Real rain', 'Dark, blue and misty, with drops on the bodywork.'],
      ['Truer ground', 'Grass, sand, gravel and paint keep the colours they have from above.'],
    ],
  },
  {
    version: '0.13.0', title: 'Six more circuits',
    items: [
      ['Monaco, rebuilt', 'The casino, the hotels, the chapel, the pool and the yacht club, eighteen grandstands and a harbour full of boats. The bank inside the hairpin is solid now.'],
      ['Singapore, switched on', 'The big wheel, Marina Bay Sands, the domes of the Esplanade and the old city hall, with the race lit from trusses beside the road.'],
      ['Silverstone, rebuilt', 'The Wing, the hotel on the straight, the old pits, thirty grandstands and the campsites.'],
      ['Suzuka, rebuilt', 'The big wheel and the amusement park, every grandstand, the woods, and the lake by Spoon.'],
      ['Interlagos, rebuilt', 'The white pit building, the stands on the climb, the lake, and the houses of São Paulo right behind the wall.'],
      ['Yas Marina, rebuilt', 'Grandstands under their tent roofs, a harbour full of yachts, the tower at Turn 1 and the red roof of the theme park.'],
      ['Cleaner menus, better night light', 'Glass without outlines, simpler type and real switches. After dark, light falls in pools under the lamps.'],
    ],
  },
  {
    version: '0.12.0', title: 'A world tour',
    items: [
      ['Pick your circuit on the globe', 'Turn the Earth, lit as it is right now, and choose from 23 circuits. Each card tells you its length, its history and the time there.'],
      ['Liquid glass', 'Every menu and readout is now a pane of glass that bends and frosts the picture behind it.'],
      ['Your music', 'Control Spotify or Apple Music from the Mac app, or play your own songs anywhere. J, K and L go back, pause and skip.'],
      ['New light', 'Everything round the circuit casts a shadow, the camera adapts to shade and glare, and the paint shines like lacquer.'],
      ['Austin, rebuilt', 'The real pit building, stands and tower, real people and trees, and rain that wets the road and takes away grip.'],
      ['Spa, rebuilt', 'Fifty thousand trees of the Ardennes, the real pits and grandstands, and the grass as green as it is there.'],
      ['Las Vegas, switched on', 'The hotels of the Strip in their own light, neon, screens, the big wheel, the fountains, sixteen grandstands and a new Sphere.'],
      ['Monza, rebuilt', 'Forty thousand trees of the royal park, the old stands, the podium over the pit lane, the banked oval and a sea of red.'],
      ['Fences and pit lanes', 'Chain-link fences stand round every circuit and on the pit wall, and the pit lanes have worn concrete, deeper garages and proper stands for the teams.'],
      ['Smoother on laptops', 'Only what is in view gets drawn, so a full grid runs far smoother on battery, and the picture is sharpened.'],
      ['Sharper rivals', 'The AI keeps its pace in traffic, passes slower cars and matches its level to yours.'],
    ],
  },
  {
    version: '0.11.0', title: 'Fun Mode',
    items: [
      ['Fun Mode', 'The same cars with the rules thrown out. Swap places with the leader, turn the order upside down, break the front wing off the car ahead, become a wrecking ball, fire a rocket or drop oil. Race the AI, or open a room for your friends.'],
      ['New menus', 'Change the circuit or driver from any page, settings are in groups with a line about each, and there is a Back button for the mouse.'],
      ['Better light on the cars', 'Shade is now really in the shade: cars sit on the road with a proper shadow, and wings and wheels no longer glow under trees, stands and tunnels.'],
      ['Smoother on laptops', 'The picture starts at a sharpness your computer can keep up with, and a full grid takes less work to draw.'],
      ['Straight Mode stays open', 'Tapping the steering to stay on the racing line no longer shuts the wings. Braking, lifting off and real bends still do.'],
      ['Calmer keyboard steering', 'A quick tap at high speed is now a nudge. Holding the key still gives full lock.'],
      ['Melbourne', 'Turns 9 and 10 are taken at the speed of the real cars, which charge the battery on the way in.'],
    ],
  },
  {
    version: '0.10.0', title: 'The whole 2026 season',
    items: [
      ['17 new circuits', 'Every circuit of the 2026 season is here, 23 in all. Each road is traced from satellite photos, with its real hills, pit lane and grandstands, and its lap is fitted to the real 2026 cars.'],
      ['Pick from a grid', 'Circuits now sit side by side in the menu, each with a picture of its layout.'],
      ['Over, under and through', 'Suzuka crosses over itself, Monaco has its tunnel, and the banked corners at Zandvoort and Madrid hold the car the way real banking does.'],
      ['Real surroundings', 'Mountains, harbours, lakes and city blocks around the circuit come from maps, height data and the photo.'],
      ['By the rule book', 'Straight Mode opens only in the FIA\'s zones for each circuit. Pass the detection line within a second of the car ahead and you get Overtake Mode for a lap: more electric power at high speed. Hot laps and qualifying start with a full battery.'],
      ['Fixes', 'The dark bands across the road are gone. AI cars no longer get stuck in tight pit boxes, and grandstands follow their real curve.'],
    ],
  },
  {
    version: '0.9.0', title: 'Wheel to wheel',
    items: [
      ['More room at Silverstone', 'New barrier lines open up grass, gravel and paved escapes. Runoff surfaces have changed at all six tracks.'],
      ['Closer racing', 'Rivals commit to a passing side and hold their lane when you draw alongside.'],
      ['Watch your wings', 'The car diagram tracks both wings and sidepods. Front damage makes the car run wide. Pit for repairs.'],
      ['Know your tyres', 'Each wheel shows life and temperature. Sidewall colours follow the fitted compound.'],
      ['Make it yours', 'Open Controls to test a controller or change bindings. Toggle the mirror with V or D-pad left by default.'],
    ],
  },
  {
    version: '0.8.0',
    title: 'Silverstone, and Las Vegas revised',
    items: [
      ['New circuit: Silverstone', 'The British Grand Prix circuit in the afternoon sun: flat out through Copse, the Maggotts and Becketts swerves, Stowe and Club, with the Wing pit building and its garages. The lap is 88.5 s against the real 88.1 s pole from 2026 qualifying.'],
      ['Las Vegas revised', 'The slow street corners are no longer taken too fast: the Strip now has a little less grip, as the real cold, smooth street surface does, and a smaller wing. The lap is within 0.1 s of the real pole.'],
      ['Battery like the real cars', 'At Las Vegas the battery is now spent where the real cars spend it, down Koval Lane and the pit straight, so the top speeds match.'],
    ],
  },
  {
    version: '0.7.1',
    title: 'Las Vegas fixes',
    items: [
      ['Turn 1 is clear', 'The corner of the pit building no longer sticks out onto the track at Turn 1 in Las Vegas. It now ends at an angle behind the wall, and the same check trimmed the one at Spa.'],
      ['Lit footbridges', 'The footbridges over the Strip glow from inside at night.'],
      ['Real race times', 'Each circuit opens at the time its real race is run: Las Vegas at night, Abu Dhabi at dusk, the rest in daylight. A time you pick yourself still sticks for that circuit.'],
    ],
  },
  {
    version: '0.7.0',
    title: 'Las Vegas',
    items: [
      ['New circuit: Las Vegas', 'The Strip Circuit, raced at night as in the real Grand Prix: down Koval Lane, round the Sphere, along Sands Avenue and flat out down the Las Vegas Strip under the footbridges.'],
      ['Checked against the real lap', 'The simulated lap is 93.5 s against the real 93.9 s pole from 2026 qualifying, with the slow street corners within a few km/h of the real cars.'],
      ['TV cameras', 'Cameras next to a footbridge now stand below it instead of looking into it.'],
    ],
  },
  {
    version: '0.6.0',
    title: 'Faster and smoother',
    items: [
      ['Loads faster', 'The game is ready about a third sooner and downloads much less. The skies went from 20 MB to 2 MB and look the same.'],
      ['No more freezes', 'Starting a race, switching to the cockpit view and your first pit stop no longer stall for a moment. Everything is ready before you need it.'],
      ['Time of day in a moment', 'Changing to sunset or night takes a fraction of a second instead of several.'],
      ['Even frames in the app', 'The desktop app now keeps in step with your screen, so pictures arrive evenly instead of in bursts.'],
      ['Online fix', 'If you lose the host for a few seconds, the AI cars no longer crash out on your screen and stay greyed out after the race.'],
      ['Smarter on slower computers', 'The game only lowers its sharpness when that really helps, and if it switches to Fast graphics, that lasts until you close the game.'],
      ['This page', 'It shows once after each update. You can open it again from Settings.'],
    ],
  },
];
const KEY = 'lights-out-seen';
export const unseen = () => { try { return localStorage.getItem(KEY) !== VERSION; } catch { return false; } };
export const seen = () => { try { localStorage.setItem(KEY, VERSION); } catch { /* private mode */ } };

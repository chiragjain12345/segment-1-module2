/* Segment 1 · centralised asset manifest, scene hotspots and sign catalogue.
   All rectangles are [x, y, w, h] in the image's natural pixels, measured from the supplied art. */
(function () {
  const A = (file, w, h, alt, extra) => Object.assign({ file, w, h, alt }, extra || {});

  const ASSETS = {
    A00: A('Bright Industrial Safety Reception.png', 1672, 941, 'Workplace entrance with an open glass door, a No Smoking sign on the door and an Assembly Point sign outside.'),
    A01: A('Bright Pantry Safety Breakroom.png', 1672, 941, 'Pantry with a sink, Wash Your Hands sign, lunch menu, water dispenser with a Hot Water sticker, First Aid box and a Wet Floor stand.'),
    A02: A('Bright Teal Factory Pantry.png', 1671, 941, 'Pantry counter with a yellow Caution Wet Floor stand on a dry-looking floor.'),
    A03: A('Cousin’s Train Station Invitation.png', 1672, 941, 'Railway platform. Your cousin, wearing a backpack, points at a door with a No Entry, Staff Only sign.'),
    A04: A('Factory Front Area Floor Plan.png', 1672, 941, 'Floor plan showing the Entrance, Corridor, Pantry and Meeting Room.'),
    A05: A('Factory Packing Station with Sign Boards.png', 1671, 941, 'A cardboard box with three blank sign boards on a workbench in the workshop.'),
    A06: A('Friendly Industrial Office Reception.png', 1672, 941, 'The person in charge stands behind the reception desk and smiles.'),
    A07: A('Friendly Reception ID Handoff.png', 1671, 941, 'The person in charge hands you a staff badge on a green lanyard.'),
    A08: A('Friendly Receptionist Welcoming Visitors.png', 1672, 941, 'The person in charge stands by the reception desk and gestures towards the corridor.'),
    A09: A('Friendly Traveler in Mustard Kurta.png', 941, 1672, 'Your cousin, smiling, in a mustard kurta with a backpack.'),
    A10: A('Green Lanyard with Blank ID Badge.png', 1254, 1254, 'A staff badge on a green lanyard with a photo and two blank fields.'),
    A11: A('Industrial Chemical Storage Lab.png', 1670, 942, 'Storage area with paint tins and bottles on shelves, a yellow Flammable sign and a No Smoking sign.'),
    A12: A('Industrial Factory Safety Workshop.png', 1672, 941, 'Workshop with a forklift, pipes, a workshop entrance door and a fire alarm on the wall.'),
    A13: A('Industrial PVC Pipe Haul-Off Machine.png', 1671, 941, 'A machine with two large moving rollers and a yellow triangle sign showing a hand near rollers.'),
    A14: A('Railway Safety_ Stand Behind the Line.png', 1671, 941, 'Railway platform. Your cousin leans past the yellow line as a train approaches. A sign says Caution, Stand Behind the Yellow Line.'),
    A15: A('Safety Corridor_ Staff Recognition and Gear.png', 1671, 941, 'Corridor with a Staff of the Month poster, a fuse box with an Electrical Hazard sign, a Fire Extinguisher sign, and a store-room door with No Entry Staff Only and Wear Gloves signs.'),
    A16: A('Signs_overview.png', 1540, 1120, 'Sheet of workplace safety signs.'),
    A17: A('Symmetrical Industrial Exit Corridor.png', 1670, 941, 'Corridor with two doors: one marked EXIT and one marked NO EXIT, with a FIRE ALARM sign between them.'),
    A18: A('Warehouse Store Room_ Store Area and Keep Clear Zone.png', 1670, 942, 'Store room seen while holding a box. A green STORE AREA zone on the left and a striped KEEP CLEAR zone on the right.'),
    A19: A('Welcoming Teal Factory Reception.png', 1672, 941, 'Walking in through the glass doors. The person in charge stands behind the reception desk.'),
    A20: A('Welcoming Wave at the Railway Platform.png', 1672, 941, 'Your cousin waves goodbye on the platform, standing well behind the yellow line.'),
    // Fallback art built for this lesson (no supplied meeting-room image).
    MEET: { file: 'fallback/meeting-room.svg', w: 1672, h: 941, alt: 'Meeting room with a table, chairs and a back door.', fallback: true }
  };
  Object.keys(ASSETS).forEach(k => {
    ASSETS[k].key = k;
    ASSETS[k].src = 'assets/' + ASSETS[k].file.split('/').map(encodeURIComponent).join('/');
  });

  // A16 sign sheet: cards on a 220 x 280 px grid starting at (5, 5); each card is 202 x 268.
  const a16Cell = (col, row, h) => [5 + 220 * col, 5 + 280 * row, 202, h || 268];

  // Sign groups and the five-row code table (1.3.4c mappings).
  const GROUPS = {
    prohibition: { name: 'Prohibition', short: 'Not allowed', colour: 'red', shape: 'circle-bar', meaning: 'Not allowed', ask: 'what is not allowed' },
    caution:     { name: 'Caution', short: 'Possible danger', colour: 'yellow', shape: 'triangle', meaning: 'Possible danger', ask: 'about a possible danger' },
    mandatory:   { name: 'Mandatory', short: 'You must do it', colour: 'blue', shape: 'circle', meaning: 'You must do it', ask: 'what you must do' },
    emergency:   { name: 'Emergency', short: 'Safety or help', colour: 'green', shape: 'square', meaning: 'Safety or help', ask: 'where to find safety or help' },
    fire:        { name: 'Fire Safety', short: 'Fire equipment', colour: 'red', shape: 'square', meaning: 'Fire equipment', ask: 'where fire equipment is' }
  };
  const GROUP_ORDER = ['prohibition', 'caution', 'mandatory', 'emergency', 'fire'];

  const COLOURS = {
    red:    { name: 'Red', hex: '#C92232' },
    yellow: { name: 'Yellow', hex: '#FFD401' },
    blue:   { name: 'Blue', hex: '#0A6FB8' },
    green:  { name: 'Green', hex: '#027A63' }
  };
  const SHAPES = {
    'circle':     { name: 'Circle' },
    'circle-bar': { name: 'Circle with diagonal bar' },
    'triangle':   { name: 'Triangle' },
    'square':     { name: 'Square or rectangle' }
  };

  // The real walk: 12 catalogue signs (stable keys) used for capture, classification and report.
  const SIGNS = {
    E1: { label: 'No Smoking', group: 'prohibition', place: 'entrance', rect: [307, 305, 120, 177], a16: a16Cell(0, 0), picto: 'cigarette', explain: 'Smoking is not allowed here.' },
    E2: { label: 'Assembly Point', group: 'emergency', place: 'entrance', rect: [118, 345, 104, 105], a16: a16Cell(1, 0), picto: 'assembly', explain: 'This is the safe place to meet in an emergency.' },
    C1: { label: 'No Entry — Staff Only', group: 'prohibition', place: 'corridor', rect: [1112, 277, 198, 91], a16: a16Cell(2, 0), picto: 'person', explain: 'Only staff are allowed in.' },
    C2: { label: 'Wear Gloves', group: 'mandatory', place: 'corridor', rect: [1112, 396, 193, 86], a16: a16Cell(3, 0), picto: 'gloves', explain: 'You must wear gloves here.' },
    C3: { label: 'Caution — Electrical Hazard', group: 'caution', place: 'corridor', rect: [724, 308, 123, 132], a16: a16Cell(4, 0), picto: 'electrical', explain: 'Electricity here could be dangerous.' },
    C4: { label: 'Fire Extinguisher', group: 'fire', place: 'corridor', rect: [900, 206, 120, 124], a16: a16Cell(5, 0), picto: 'extinguisher', explain: 'A fire extinguisher is here.' },
    P1: { label: 'Wash Your Hands', group: 'mandatory', place: 'pantry', rect: [432, 166, 238, 124], a16: a16Cell(6, 0), picto: 'washhands', explain: 'You must wash your hands.' },
    P2: { label: 'Caution — Hot Water', group: 'caution', place: 'pantry', rect: [928, 314, 105, 54], a16: a16Cell(0, 1), picto: 'hotwater', explain: 'The water is hot and could burn you.' },
    P3: { label: 'Wet Floor', group: 'caution', place: 'pantry', rect: [700, 470, 257, 315], a16: a16Cell(1, 1), picto: 'wetfloor', explain: 'The floor may be slippery.' },
    P4: { label: 'First Aid', group: 'emergency', place: 'pantry', rect: [1055, 168, 117, 135], a16: a16Cell(2, 1), picto: 'firstaid', explain: 'Help for injuries is here.' },
    M1: { label: 'Fire Exit', group: 'emergency', place: 'meeting', rect: [1065, 140, 130, 172], a16: a16Cell(3, 1), picto: 'exit', explain: 'This is the way out in an emergency.' },
    M2: { label: 'Keep Fire Door Shut', group: 'mandatory', place: 'meeting', rect: [1075, 420, 110, 146], a16: a16Cell(4, 1), picto: 'door', explain: 'You must keep this door shut.' }
  };
  const SIGN_ORDER = ['E1', 'E2', 'C1', 'C2', 'C3', 'C4', 'P1', 'P2', 'P3', 'P4', 'M1', 'M2'];

  // Distractors: stored under Other Photos only.
  const OTHERS = {
    poster: { label: 'Staff of the Month poster', place: 'corridor', rect: [68, 160, 179, 400] },
    menu:   { label: 'Lunch menu', place: 'pantry', rect: [708, 152, 190, 138] }
  };

  const PLACES = {
    entrance: { name: 'Entrance', asset: 'A00', screen: '1.2.2', finder: 230, plan: [40, 415, 460, 475] },
    corridor: { name: 'Corridor', asset: 'A15', screen: '1.2.3', finder: 250, plan: [505, 450, 1125, 215] },
    pantry:   { name: 'Pantry', asset: 'A01', screen: '1.2.4', finder: 340, plan: [505, 45, 500, 385] },
    meeting:  { name: 'Meeting room', asset: 'MEET', screen: '1.2.5', finder: 220, plan: [1015, 45, 615, 385] }
  };
  const PLACE_ORDER = ['entrance', 'corridor', 'pantry', 'meeting'];

  // Sign layers drawn on top of the meeting-room fallback (cropped from A16).
  const SCENE_LAYERS = {
    MEET: [
      { sign: 'M1', src: 'A16', crop: a16Cell(3, 1), rect: SIGNS.M1.rect },
      { sign: 'M2', src: 'A16', crop: a16Cell(4, 1), rect: SIGNS.M2.rect }
    ]
  };

  // Other measured regions.
  const REGIONS = {
    A12: { glasses: [200, 250, 118, 242], forklift: [582, 240, 136, 210], alarm: [1522, 178, 135, 212] },
    A17: { exit: [447, 160, 241, 85], noexit: [1000, 160, 240, 85], alarm: [780, 240, 125, 178], exitDoor: [420, 258, 298, 482], noexitDoor: [970, 258, 296, 482] },
    A18: { store: [205, 500, 610, 160], keep: [960, 488, 700, 167] },
    A02: { wet: [140, 605, 252, 305] },
    A13: { sign: [1048, 220, 477, 435] },
    A11: { flammable: [638, 48, 300, 334], nosmoking: [1098, 48, 237, 324] },
    A14: { sign: [1328, 55, 243, 365], cousin: [415, 200, 250, 600] },
    A03: { sign: [1285, 112, 200, 245], door: [1210, 40, 325, 760] },
    A10: { name: [450, 1018, 353, 52], job: [450, 1093, 353, 52], photo: [507, 747, 240, 238], card: [395, 540, 465, 690] },
    A09: { face: [330, 20, 290, 290] }
  };

  // Extra A16 cards used by other games.
  const A16_CARDS = {
    ear: a16Cell(5, 1, 210),
    glassesWrong: a16Cell(6, 1), glassesRight: a16Cell(0, 2),
    forkliftWrong: a16Cell(1, 2), forkliftRight: a16Cell(2, 2),
    alarm: a16Cell(3, 2), exit: [885, 565, 208, 103], noexit: [1105, 565, 208, 103],
    keepclear: [5, 845, 208, 103], store: [225, 845, 208, 103],
    rollers: a16Cell(2, 3, 208), flammable: a16Cell(3, 3), staffonly: a16Cell(4, 3), yellowline: a16Cell(5, 3)
  };

  window.SEG1_MANIFEST = {
    ASSETS, GROUPS, GROUP_ORDER, COLOURS, SHAPES, SIGNS, SIGN_ORDER, OTHERS, PLACES, PLACE_ORDER,
    SCENE_LAYERS, REGIONS, A16_CARDS,
    PICTO: name => ({ white: `assets/derived/picto/${name}-white.png`, dark: `assets/derived/picto/${name}-dark.png` })
  };
})();

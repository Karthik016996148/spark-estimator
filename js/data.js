/*
 * data.js — Spark Estimator
 * Single source of truth for default pricing (from the official price list, 108 items),
 * the repair-group taxonomy, and the configurable room templates.
 *
 * Selection state is keyed per room instance, so the same catalog item id can appear
 * in multiple room types (e.g. Flooring in Interior, Bedroom and Living) without collisions.
 */

// ---- Default catalog: exact ids / names / costs / units from repair-items.csv ----
const DEFAULT_ITEMS = [
  // Interior / General  (ig-01 .. ig-28)
  { id: 'ig-01', name: 'Refinish Hardwood Floor', cost: 2.35, unit: 'sqft' },
  { id: 'ig-02', name: 'New Hardwoods 1.5"', cost: 10, unit: 'sqft' },
  { id: 'ig-03', name: 'New Hardwoods 2"', cost: 4.75, unit: 'sqft' },
  { id: 'ig-04', name: 'Hardwood Splicing', cost: 8.4, unit: 'sqft' },
  { id: 'ig-05', name: 'Vinyl Plank', cost: 2.5, unit: 'sqft' },
  { id: 'ig-06', name: 'Carpet', cost: 1.9, unit: 'sqft' },
  { id: 'ig-07', name: 'Interior Paint — 2 Tone', cost: 2.95, unit: 'sqft' },
  { id: 'ig-08', name: 'Drywall Repair', cost: 900, unit: '1,000 sqft' },
  { id: 'ig-09', name: 'Wallpaper Removal', cost: 250, unit: 'room' },
  { id: 'ig-10', name: 'Interior Door — Hollow Slab', cost: 125, unit: 'ea.' },
  { id: 'ig-11', name: 'Interior Door Hardware (Knob + Hinges + Labor)', cost: 25, unit: 'ea.' },
  { id: 'ig-12', name: 'Bifold Door with Framing', cost: 400, unit: 'ea.' },
  { id: 'ig-13', name: 'Interior Door — Pre-hung', cost: 200, unit: 'ea.' },
  { id: 'ig-14', name: 'Front Entry Door', cost: 475, unit: 'ea.' },
  { id: 'ig-15', name: 'Front Entry Door Hardware', cost: 80, unit: 'ea.' },
  { id: 'ig-16', name: 'Exterior Door Hardware', cost: 75, unit: 'handle' },
  { id: 'ig-17', name: 'Exterior Insulated Side Door (Installed)', cost: 500, unit: 'ea.' },
  { id: 'ig-18', name: 'Sliding Glass Door', cost: 1025, unit: 'ea.' },
  { id: 'ig-19', name: 'Trim Out (Casing, Crown, Baseboard)', cost: 3.75, unit: 'LF' },
  { id: 'ig-20', name: 'MISC / Punch List', cost: 2650, unit: 'flat' },
  { id: 'ig-21', name: 'Finish Out Labor', cost: 1350, unit: 'flat' },
  { id: 'ig-22', name: 'Light Fixtures', cost: 70, unit: '100 sqft' },
  { id: 'ig-23', name: 'Bedbug Spray / Heat Treat', cost: 475, unit: 'ea.' },
  { id: 'ig-24', name: 'Termite Treatment', cost: 650, unit: 'ea.' },
  { id: 'ig-25', name: 'Demo', cost: 1375, unit: 'variable' },
  { id: 'ig-26', name: 'Haul Off', cost: 725, unit: 'load' },
  { id: 'ig-27', name: 'Final Cleaning', cost: 325, unit: 'flat' },
  { id: 'ig-28', name: 'Staging', cost: 0.9, unit: 'sqft' },

  // Kitchen  (kt-01 .. kt-17)
  { id: 'kt-01', name: 'Hinges and Pulls', cost: 275, unit: 'kitchen' },
  { id: 'kt-02', name: 'Cabinets Uppers', cost: 125, unit: 'LF' },
  { id: 'kt-03', name: 'Cabinets Lowers', cost: 150, unit: 'LF' },
  { id: 'kt-04', name: 'Cabinet Door Faces Only', cost: 80, unit: 'door' },
  { id: 'kt-05', name: 'Cabinets (Labor & Paint)', cost: 1100, unit: 'kitchen' },
  { id: 'kt-06', name: 'Granite + 4" Splash Guard', cost: 40, unit: 'LF' },
  { id: 'kt-07', name: 'Backsplash', cost: 725, unit: 'house' },
  { id: 'kt-08', name: 'Misc Woodwork', cost: 500, unit: 'variable' },
  { id: 'kt-09', name: 'Tile — Large Areas', cost: 6.45, unit: 'sqft' },
  { id: 'kt-10', name: 'Tile — Small Areas', cost: 10, unit: 'sqft' },
  { id: 'kt-11', name: 'Undermount Kitchen Sink', cost: 325, unit: 'ea.' },
  { id: 'kt-12', name: 'Microwave / Hood', cost: 500, unit: 'ea.', equip: true },
  { id: 'kt-13', name: 'Range', cost: 725, unit: 'ea.', equip: true },
  { id: 'kt-14', name: 'Wall Oven', cost: 1075, unit: 'ea.', equip: true },
  { id: 'kt-15', name: 'Cooktop', cost: 550, unit: 'ea.', equip: true },
  { id: 'kt-16', name: 'Dishwasher', cost: 575, unit: 'ea.', equip: true },
  { id: 'kt-17', name: 'Fridge', cost: 1175, unit: 'ea.', equip: true },

  // Bathroom  (ba-01 .. ba-16)
  { id: 'ba-01', name: 'Granite ($/LF)', cost: 35, unit: 'LF' },
  { id: 'ba-02', name: 'New Bottom Vanity', cost: 125, unit: 'LF' },
  { id: 'ba-03', name: 'Home Depot Vanity w/ Sink (18")', cost: 225, unit: 'ea.' },
  { id: 'ba-04', name: 'Toilet', cost: 150, unit: 'ea.' },
  { id: 'ba-05', name: 'Tile — Large Areas', cost: 5.8, unit: 'sqft' },
  { id: 'ba-06', name: 'Tile — Small Areas', cost: 10, unit: 'sqft' },
  { id: 'ba-07', name: 'Reglaze Tub or Chemical Clean', cost: 350, unit: 'ea.' },
  { id: 'ba-08', name: 'Reglaze Tub + Surround', cost: 750, unit: 'ea.' },
  { id: 'ba-09', name: 'Reglaze Shower', cost: 1325, unit: 'ea.' },
  { id: 'ba-10', name: 'Tiled Shower Tear Out + Tile Install', cost: 3100, unit: 'ea.' },
  { id: 'ba-11', name: 'Tub Tile Surround Tear Out + Tile Install (incl. tub)', cost: 2250, unit: 'ea.' },
  { id: 'ba-12', name: 'Shower Plastic Insert Tear Out + New Insert', cost: 825, unit: 'ea.' },
  { id: 'ba-13', name: 'Tub Tear Out + New Insert & Tub', cost: 1575, unit: 'ea.' },
  { id: 'ba-14', name: 'Undermount Sink', cost: 150, unit: 'ea.' },
  { id: 'ba-15', name: 'Mirror', cost: 200, unit: 'ea.' },
  { id: 'ba-16', name: 'HVL (needed if no window)', cost: 275, unit: 'ea.' },

  // Systems & Structure  (as-01 .. as-24)
  { id: 'as-01', name: 'Furnace', cost: 3350, unit: 'ea.', equip: true },
  { id: 'as-02', name: 'Condensing Unit', cost: 3300, unit: 'ea.', equip: true },
  { id: 'as-03', name: 'Package Unit', cost: 4700, unit: 'ea.', equip: true },
  { id: 'as-04', name: 'A-Coil (if no condensing unit)', cost: 1625, unit: 'ea.' },
  { id: 'as-05', name: 'Ducting (if NO HVAC)', cost: 3200, unit: 'ea.' },
  { id: 'as-06', name: 'Duct Cleaning — Floor Vents', cost: 550, unit: 'ea.' },
  { id: 'as-07', name: 'Window Unit Replacement 220', cost: 575, unit: 'ea.' },
  { id: 'as-08', name: 'Hot Water Heater w/ Expansion Tank', cost: 1425, unit: 'ea.', equip: true },
  { id: 'as-09', name: 'Hot Water Heater Expansion Tank Only', cost: 200, unit: 'ea.' },
  { id: 'as-10', name: 'Switches / Outlets', cost: 1400, unit: 'house' },
  { id: 'as-11', name: 'Standard Electrical', cost: 1650, unit: 'house' },
  { id: 'as-12', name: 'Subfloor', cost: 8.2, unit: 'sqft' },
  { id: 'as-13', name: 'Framing', cost: 950, unit: 'variable' },
  { id: 'as-14', name: 'Structural (Pier)', cost: 375, unit: 'pier' },
  { id: 'as-15', name: 'Structural Foam Injection', cost: 5.85, unit: 'sqft of affected area' },
  { id: 'as-16', name: 'Roof', cost: 1100, unit: '225 sqft L&M' },
  { id: 'as-17', name: 'Plumbing', cost: 1000, unit: 'variable' },
  { id: 'as-18', name: 'Electrical Panel Swap to 200A', cost: 2350, unit: 'ea.' },
  { id: 'as-19', name: 'Full Electrical Rewire (to Studs)', cost: 5.65, unit: 'sqft' },
  { id: 'as-20', name: 'Full Electrical Rewire (leaving Drywall)', cost: 9.15, unit: 'sqft' },
  { id: 'as-21', name: 'Wall Insulation (to Studs)', cost: 1.2, unit: 'sqft' },
  { id: 'as-22', name: 'Attic Insulation', cost: 1225, unit: '1,600 sqft house' },
  { id: 'as-23', name: 'New Drywall to Studs (L&M)', cost: 5.2, unit: 'sqft' },
  { id: 'as-24', name: 'Aluminum Wiring', cost: 2450, unit: 'variable' },

  // Exterior  (ex-01 .. ex-23)
  { id: 'ex-01', name: 'Fence Repair — Chain Link / Wood Gate', cost: 225, unit: 'variable' },
  { id: 'ex-02', name: 'Fence Repair — Chain Link', cost: 275, unit: 'LF' },
  { id: 'ex-03', name: 'Fence Repair — Privacy 6ft', cost: 30, unit: 'LF' },
  { id: 'ex-04', name: 'Landscaping', cost: 450, unit: 'variable' },
  { id: 'ex-05', name: "Vinyl Siding (10'x10')", cost: 300, unit: 'square' },
  { id: 'ex-06', name: 'Tuck Pointing', cost: 225, unit: 'variable' },
  { id: 'ex-07', name: 'Exterior Paint', cost: 2.6, unit: 'sqft' },
  { id: 'ex-08', name: 'Exterior Wood Repair', cost: 525, unit: 'variable' },
  { id: 'ex-09', name: "Siding Repair (10'x10')", cost: 975, unit: 'section' },
  { id: 'ex-10', name: 'Tree Trimming', cost: 450, unit: 'variable' },
  { id: 'ex-11', name: 'Tree Removal (w/o stump)', cost: 1450, unit: 'tree' },
  { id: 'ex-12', name: 'Stump Grinding', cost: 250, unit: 'stump' },
  { id: 'ex-13', name: 'Aluminum Window Paint (Int/Ext)', cost: 700, unit: 'house' },
  { id: 'ex-14', name: 'Windows (3x5 sash)', cost: 425, unit: 'ea.' },
  { id: 'ex-15', name: 'Window Repair — Non-Insulated (6x6+)', cost: 35, unit: 'sf' },
  { id: 'ex-16', name: 'Window Repair — Insulated (6x6+)', cost: 40, unit: 'sf' },
  { id: 'ex-17', name: 'Aluminum Framed Window Pane', cost: 100, unit: 'pane' },
  { id: 'ex-18', name: 'Guttering', cost: 4.15, unit: 'LF' },
  { id: 'ex-19', name: 'Concrete w/ Demo', cost: 200, unit: 'sqft' },
  { id: 'ex-20', name: 'Mowing (summer, every 2 weeks)', cost: 45, unit: 'mowing' },
  { id: 'ex-21', name: 'Garage Door — 1 Car', cost: 975, unit: 'ea.' },
  { id: 'ex-22', name: 'Garage Door — 2 Car (Installed)', cost: 1225, unit: 'ea.' },
  { id: 'ex-23', name: 'Garage Conversion', cost: 8850, unit: 'ea.' },
];

/*
 * Room templates. Each room type owns a set of repair groups; each group lists the
 * default catalog item ids it contains. The 19 brief-required groups are present
 * (Flooring, Paint & Wall Repair, Doors, Pest Control, Cabinets, Countertops & Tile,
 * Appliances, Vanity & Countertop, Tub & Shower, Tile, HVAC, Electrical, Structural,
 * Insulation & Drywall, Fence, Siding, Windows, Garage, Trees). A few extra groups
 * organize the remaining whole-house line items so every item lives in a collapsible,
 * progress-tracked group.
 */
const ROOM_TYPES = {
  exterior: {
    label: 'Exterior', icon: 'home', multi: false, hint: 'Evaluate curb appeal first',
    groups: [
      { key: 'fence', label: 'Fence', items: ['ex-01', 'ex-02', 'ex-03'] },
      { key: 'siding', label: 'Siding', items: ['ex-05', 'ex-09'] },
      { key: 'windows', label: 'Windows', items: ['ex-13', 'ex-14', 'ex-15', 'ex-16', 'ex-17'] },
      { key: 'garage', label: 'Garage', items: ['ex-21', 'ex-22', 'ex-23'] },
      { key: 'trees', label: 'Trees', items: ['ex-10', 'ex-11', 'ex-12'] },
      { key: 'paintmasonry', label: 'Paint & Masonry', items: ['ex-06', 'ex-07', 'ex-08'] },
      { key: 'yard', label: 'Yard & Concrete', items: ['ex-04', 'ex-18', 'ex-19', 'ex-20'] },
    ],
  },
  interior: {
    label: 'Interior / General', icon: 'layers', multi: false, hint: 'Whole-house interior items',
    groups: [
      { key: 'flooring', label: 'Flooring', items: ['ig-01', 'ig-02', 'ig-03', 'ig-04', 'ig-05', 'ig-06'] },
      { key: 'paint', label: 'Paint & Wall Repair', items: ['ig-07', 'ig-08', 'ig-09'] },
      { key: 'doors', label: 'Doors', items: ['ig-10', 'ig-11', 'ig-12', 'ig-13', 'ig-14', 'ig-15', 'ig-16', 'ig-17', 'ig-18'] },
      { key: 'pest', label: 'Pest Control', items: ['ig-23', 'ig-24'] },
      { key: 'trim', label: 'Trim & Finish', items: ['ig-19', 'ig-20', 'ig-21', 'ig-22'] },
      { key: 'cleanup', label: 'Demo & Cleanup', items: ['ig-25', 'ig-26', 'ig-27', 'ig-28'] },
    ],
  },
  kitchen: {
    label: 'Kitchen', icon: 'chef', multi: false, hint: 'Cabinets & appliances drive cost',
    groups: [
      { key: 'cabinets', label: 'Cabinets', items: ['kt-01', 'kt-02', 'kt-03', 'kt-04', 'kt-05'] },
      { key: 'counters', label: 'Countertops & Tile', items: ['kt-06', 'kt-07', 'kt-08', 'kt-09', 'kt-10'] },
      { key: 'appliances', label: 'Appliances', items: ['kt-11', 'kt-12', 'kt-13', 'kt-14', 'kt-15', 'kt-16', 'kt-17'] },
    ],
  },
  living: {
    label: 'Living / Common', icon: 'sofa', multi: true, hint: 'Living, dining, hallways',
    groups: [
      { key: 'flooring', label: 'Flooring', items: ['ig-01', 'ig-02', 'ig-03', 'ig-04', 'ig-05', 'ig-06'] },
      { key: 'paint', label: 'Paint', items: ['ig-07', 'ig-08', 'ig-09'] },
      { key: 'doors', label: 'Doors', items: ['ig-10', 'ig-11', 'ig-12', 'ig-13', 'ig-18'] },
      { key: 'lighting', label: 'Lighting', items: ['ig-22'] },
    ],
  },
  bedroom: {
    label: 'Bedroom', icon: 'bed', multi: true, hint: 'Usually cosmetic',
    groups: [
      { key: 'flooring', label: 'Flooring', items: ['ig-01', 'ig-02', 'ig-03', 'ig-04', 'ig-05', 'ig-06'] },
      { key: 'paint', label: 'Paint', items: ['ig-07', 'ig-08', 'ig-09'] },
      { key: 'doors', label: 'Doors', items: ['ig-10', 'ig-11', 'ig-13'] },
      { key: 'closet', label: 'Closet', items: ['ig-12'] },
    ],
  },
  bathroom: {
    label: 'Bathroom', icon: 'bath', multi: true, hint: 'Tile & tub tearouts add up fast',
    groups: [
      { key: 'vanity', label: 'Vanity & Countertop', items: ['ba-01', 'ba-02', 'ba-03', 'ba-14'] },
      { key: 'tub', label: 'Tub & Shower', items: ['ba-07', 'ba-08', 'ba-09', 'ba-10', 'ba-11', 'ba-12', 'ba-13'] },
      { key: 'tile', label: 'Tile', items: ['ba-05', 'ba-06'] },
      { key: 'fixtures', label: 'Fixtures', items: ['ba-04', 'ba-15', 'ba-16'] },
    ],
  },
  systems: {
    label: 'Systems & Structure', icon: 'bolt', multi: false, hint: 'Big-ticket hidden costs — never miss these',
    groups: [
      { key: 'hvac', label: 'HVAC', items: ['as-01', 'as-02', 'as-03', 'as-04', 'as-05', 'as-06', 'as-07'] },
      { key: 'electrical', label: 'Electrical', items: ['as-10', 'as-11', 'as-18', 'as-19', 'as-20', 'as-24'] },
      { key: 'structural', label: 'Structural', items: ['as-12', 'as-13', 'as-14', 'as-15'] },
      { key: 'insulation', label: 'Insulation & Drywall', items: ['as-21', 'as-22', 'as-23'] },
      { key: 'plumbing', label: 'Plumbing & Water Heater', items: ['as-08', 'as-09', 'as-17'] },
      { key: 'roof', label: 'Roof', items: ['as-16'] },
    ],
  },
};

// Rooms a fresh project starts with (walkthrough order: exterior first).
const DEFAULT_ROOMS = ['exterior', 'interior', 'kitchen', 'living', 'bedroom', 'bathroom', 'systems'];

// The 19 canonical groups the brief requires (used for the "complete coverage" badge).
const REQUIRED_GROUP_LABELS = [
  'Flooring', 'Paint & Wall Repair', 'Doors', 'Pest Control',
  'Cabinets', 'Countertops & Tile', 'Appliances',
  'Vanity & Countertop', 'Tub & Shower', 'Tile',
  'HVAC', 'Electrical', 'Structural', 'Insulation & Drywall',
  'Fence', 'Siding', 'Windows', 'Garage', 'Trees',
];

window.SparkData = { DEFAULT_ITEMS, ROOM_TYPES, DEFAULT_ROOMS, REQUIRED_GROUP_LABELS };

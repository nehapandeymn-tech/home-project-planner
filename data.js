/* Sample projects. Every number here is an editable starting estimate, not a quote. */
const P = (role, name, count, rate, days) => ({ role, name, count, rate, days });
const M = (item, brand, cat, qty, unit, rate) => ({ item, brand, cat, qty, unit, rate });

window.TEMPLATES = {
  kitchen: {
    name: 'Kitchen renovation',
    client: 'Pandey residence',
    note: '10 × 10 ft kitchen, modular cabinets, new tiles and countertop',
    contingency: 10,
    steps: [
      { name: 'Plan and measure', days: 2, status: 'done', paid: 5000,
        people: [P('Interior designer', 'Ritu', 1, 2500, 2)],
        materials: [] },
      { name: 'Demolition and debris removal', days: 2, status: 'done', paid: 5700,
        people: [P('Helper', '', 2, 800, 2)],
        materials: [M('Debris removal truck', 'Local', 'Services', 1, 'trip', 2500)] },
      { name: 'Plumbing and electrical', days: 2, status: 'doing', paid: 10000,
        people: [P('Plumber', 'Imran', 1, 1200, 2), P('Electrician', 'Suresh', 1, 1200, 2)],
        materials: [
          M('CPVC pipes and fittings', 'Astral', 'Plumbing', 1, 'lot', 6000),
          M('Wires and switches', 'Havells', 'Electrical', 1, 'lot', 8000),
          M('Kitchen sink', 'Nirali', 'Fittings', 1, 'pc', 6500),
          M('Sink tap', 'Jaquar', 'Fittings', 1, 'pc', 4500)] },
      { name: 'Tiling and countertop', days: 5, status: 'todo', paid: 0,
        people: [P('Mason', 'Ramesh', 1, 1000, 5), P('Helper', '', 1, 700, 5)],
        materials: [
          M('Wall tiles', 'Kajaria', 'Tiles', 80, 'sq ft', 70),
          M('Floor tiles', 'Kajaria', 'Tiles', 100, 'sq ft', 90),
          M('Tile adhesive and grout', 'MYK Laticrete', 'Tiles', 1, 'lot', 3500),
          M('Cement and sand', 'UltraTech', 'Civil', 1, 'lot', 4000),
          M('Granite countertop, cut and polished', 'Local', 'Countertop', 30, 'sq ft', 320)] },
      { name: 'Cabinets and carpentry', days: 8, status: 'todo', paid: 0,
        people: [P('Carpenter', 'Mohan', 2, 1200, 8)],
        materials: [
          M('BWP plywood 19 mm', 'CenturyPly', 'Plywood', 12, 'sheet', 3200),
          M('Laminate 1 mm', 'Merino', 'Laminate', 14, 'sheet', 1400),
          M('Hinges and drawer channels', 'Hettich', 'Hardware', 1, 'lot', 18000),
          M('Steel baskets', 'Local', 'Hardware', 1, 'lot', 12000)] },
      { name: 'Putty and painting', days: 3, status: 'todo', paid: 0,
        people: [P('Painter', 'Salim', 2, 900, 3)],
        materials: [
          M('TruCare wall putty 20 kg', 'Asian Paints', 'Putty', 2, 'bag', 900),
          M('Interior primer', 'Asian Paints', 'Primer', 4, 'litre', 250),
          M('Royale emulsion', 'Asian Paints', 'Paint', 8, 'litre', 560),
          M('Brushes, rollers, sandpaper', 'Local', 'Sundries', 1, 'lot', 800)] },
      { name: 'Appliances and fittings', days: 1, status: 'todo', paid: 0,
        people: [P('Electrician', 'Suresh', 1, 1200, 1)],
        materials: [
          M('Chimney 60 cm', 'Faber', 'Appliances', 1, 'pc', 14000),
          M('Three-burner hob', 'Faber', 'Appliances', 1, 'pc', 9000)] },
      { name: 'Deep clean and handover', days: 1, status: 'todo', paid: 0,
        people: [P('Cleaning crew', '', 2, 900, 1)],
        materials: [M('Cleaning supplies', 'Local', 'Sundries', 1, 'lot', 700)] }
    ]
  },

  painting: {
    name: 'House painting',
    client: 'Pandey residence',
    note: '2 BHK, about 2,800 sq ft of wall, putty and two coats',
    contingency: 8,
    steps: [
      { name: 'Site visit and colour selection', days: 1, status: 'done', paid: 0,
        people: [P('Paint contractor', 'Salim', 1, 0, 1)],
        materials: [M('Shade cards and sample pots', 'Asian Paints', 'Paint', 4, 'pot', 150)] },
      { name: 'Scraping and crack filling', days: 2, status: 'doing', paid: 4000,
        people: [P('Painter', '', 3, 900, 2)],
        materials: [
          M('Crack filler', 'Dr. Fixit', 'Repair', 3, 'kg', 220),
          M('Sandpaper and masking', 'Local', 'Sundries', 1, 'lot', 1200),
          M('Floor covering sheets', 'Local', 'Sundries', 1, 'lot', 900)] },
      { name: 'Putty, two coats', days: 3, status: 'todo', paid: 0,
        people: [P('Painter', '', 3, 900, 3)],
        materials: [M('TruCare wall putty 40 kg', 'Asian Paints', 'Putty', 6, 'bag', 1050)] },
      { name: 'Primer', days: 1, status: 'todo', paid: 0,
        people: [P('Painter', '', 3, 900, 1)],
        materials: [M('Interior wall primer 20 L', 'Asian Paints', 'Primer', 1, 'bucket', 3600)] },
      { name: 'Paint, two coats', days: 4, status: 'todo', paid: 0,
        people: [P('Painter', '', 3, 900, 4)],
        materials: [
          M('Apcolite Premium emulsion 20 L', 'Asian Paints', 'Paint', 2, 'bucket', 7200),
          M('Royale for the living room 10 L', 'Asian Paints', 'Paint', 1, 'bucket', 5600),
          M('Ceiling white 10 L', 'Asian Paints', 'Paint', 1, 'bucket', 2400)] },
      { name: 'Doors, windows and grills', days: 2, status: 'todo', paid: 0,
        people: [P('Painter', '', 2, 900, 2)],
        materials: [
          M('Apcolite enamel', 'Asian Paints', 'Enamel', 6, 'litre', 380),
          M('Thinner and wood primer', 'Local', 'Sundries', 1, 'lot', 1100)] },
      { name: 'Clean up and touch-ups', days: 1, status: 'todo', paid: 0,
        people: [P('Painter', '', 1, 900, 1), P('Helper', '', 1, 700, 1)],
        materials: [] }
    ]
  },

  bathroom: {
    name: 'Bathroom renovation',
    client: 'Pandey residence',
    note: '5 × 8 ft bathroom, new tiles, fittings and waterproofing',
    contingency: 10,
    steps: [
      { name: 'Demolition', days: 2, status: 'todo', paid: 0,
        people: [P('Helper', '', 2, 800, 2)],
        materials: [M('Debris removal truck', 'Local', 'Services', 1, 'trip', 2500)] },
      { name: 'Plumbing lines', days: 2, status: 'todo', paid: 0,
        people: [P('Plumber', '', 1, 1200, 2)],
        materials: [M('CPVC and drain pipes', 'Astral', 'Plumbing', 1, 'lot', 9000)] },
      { name: 'Waterproofing', days: 2, status: 'todo', paid: 0,
        people: [P('Waterproofing applicator', '', 1, 1100, 2)],
        materials: [M('Waterproofing coat', 'Dr. Fixit', 'Waterproofing', 1, 'lot', 6500)] },
      { name: 'Tiling', days: 4, status: 'todo', paid: 0,
        people: [P('Mason', '', 1, 1000, 4), P('Helper', '', 1, 700, 4)],
        materials: [
          M('Wall tiles', 'Somany', 'Tiles', 180, 'sq ft', 65),
          M('Anti-skid floor tiles', 'Somany', 'Tiles', 40, 'sq ft', 85),
          M('Adhesive, grout, cement', 'MYK Laticrete', 'Tiles', 1, 'lot', 5500)] },
      { name: 'Fittings and electrical', days: 2, status: 'todo', paid: 0,
        people: [P('Plumber', '', 1, 1200, 1), P('Electrician', '', 1, 1200, 1)],
        materials: [
          M('WC and basin', 'Hindware', 'Fittings', 1, 'set', 16000),
          M('Shower, taps and diverter', 'Jaquar', 'Fittings', 1, 'set', 14000),
          M('Geyser 15 L', 'Racold', 'Appliances', 1, 'pc', 8500)] },
      { name: 'Painting and handover', days: 1, status: 'todo', paid: 0,
        people: [P('Painter', '', 1, 900, 1)],
        materials: [M('Bathroom-safe emulsion', 'Asian Paints', 'Paint', 2, 'litre', 480)] }
    ]
  },

  blank: {
    name: 'New project', client: '', note: '', contingency: 10,
    steps: [{ name: 'First step', days: 1, status: 'todo', paid: 0, people: [P('Worker', '', 1, 800, 1)], materials: [] }]
  }
};

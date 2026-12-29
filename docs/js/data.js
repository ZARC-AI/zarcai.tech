// Everything the site shows, in one place.
//   Add a project: add an entry to PROJECTS and its images to media/work/<slug>/
//   Add a tool:    add an entry to TOOLS.
// Images are media/work/<slug>/<nn>-<width>.webp; landscape 640/1280/2200, portrait 480/960/1600.

export const TYPES = ['Culture', 'Urban', 'Homes', 'Interiors'];
const L = (alt, w = 5504, h = 3072) => ({ alt, w, h });          // landscape 16:9
const P = (alt) => ({ alt, w: 3712, h: 4608 });                  // portrait 4:5
const T = (alt) => ({ alt, w: 3072, h: 5504 });                  // tall 9:16

// `place` is where the concept is set. It is written in ZARC Datum, which has no accents.
export const PROJECTS = [
  { slug: 'miraj-sanctuary', name: 'Miraj Sanctuary', type: 'Culture', date: 'May 2026', place: 'Doha, Qatar', note: 'Twin spires and perforated shells, doubled in still water.',
    images: [L('White sanctuary with two slender spires, reflected in a still lagoon'), L('Vaults of perforated white tracery framing the two spires'), L('Arch over the water, its tracery casting patterned light on the floor')] },
  { slug: 'nautilus', name: 'Nautilus', type: 'Culture', date: 'Oct 2026', place: 'Algarve, Portugal', note: 'A shell spiral, scaled up to a building on a sand spit.',
    images: [T('Aerial of a white spiral building on a sand spit between lagoon and sea'), T('Spiral stair under a gridshell roof, a dark gown spread over the steps'), T('Figure in a dark gown seen through a tall slit, terraces curling behind'), T('Hands holding a nautilus shell over the surf')] },
  { slug: 'bay-towers', name: 'Bay towers', type: 'Urban', date: 'Nov 2026', place: 'Miami, USA', note: 'Three blades of glass and steel on a folded plinth.',
    images: [P('Cluster of three twisting towers at the edge of a bay at dusk'), P('The towers and their folded plinth from directly above, a boat passing'), P('Man standing in a brushed metal lift with a faceted light ceiling'), P('Man reading in a leather chair beside a leaning ribbed window'), P('Man at a dressing-room mirror, wardrobes lit from within')] },
  { slug: 'lumina-petra', name: 'Lumina Petra', type: 'Homes', date: 'May 2026', place: 'Amalfi Coast, Italy', note: 'A travertine house on a cliff, with a pool that falls into the sea.',
    images: [L('Travertine house on a cliff, its pool spilling over the edge into the sea'), L('Double-height living room with green velvet sofas and a stone fireplace'), L('Woman resting at the edge of the infinity pool above the sea'), L('Curved travertine stair around an indoor garden'), L('Woman reading on a green sofa by the fire'), L('Kitchen with an island cut from lit onyx'), L('Sauna and plunge pool between walls of dark rock'), L('Bedroom opening to a terrace over the sea'), L('Bedroom with a rough stone wall and a backlit seam'), L('Terrace seating beside a fire bowl at sunset'), L('Material board: travertine, walnut, bronze, linen')] },
  { slug: 'wave-hall', name: 'Wave hall', type: 'Culture', date: 'Jul 2026', place: 'Bodrum, Turkey', note: 'Concrete that folds from facade to roof to stair.',
    images: [T('Flowing concrete facade over a glazed entrance, a woman in rust red below'), T('Spiral concrete stair rising to a round skylight'), T('Terrace bar under a curved concrete canopy, sea behind')] },
  { slug: 'penthouse-dubai', name: 'Penthouse', type: 'Interiors', date: 'Oct 2026', place: 'Dubai, UAE', note: 'Travertine, alabaster and arched windows over the skyline.',
    images: [L('Double-height living room with arched windows and a travertine fireplace'), T('Woman playing a grand piano beneath an arched window'), L('Curved marble bar with a bronze back wall'), T('Bedroom looking through an arched window to the city'), L('Round steam room with a stone slab under a starred ceiling'), T('Woman in a silk gown at the bar, the city behind'), L('Alabaster lamp on a bronze bedside table')] },
  { slug: 'marina-island', name: 'Marina island', type: 'Urban', date: 'Apr 2026', place: 'Singapore', note: 'White shells and bronze lattice around a working marina.',
    images: [L('Aerial of a white and bronze waterfront complex with glass domes and yachts'), L('The same complex from directly above, docks along its edge')] },
  { slug: 'circle-villa', name: 'Circle villa', type: 'Homes', date: 'Sep 2026', place: 'French Riviera', note: 'A white ring on a cliff, with steps fanning away from it.',
    images: [P('White circular villa on a cliff above a bright sea'), P('Woman with a petal parasol in a curved lounge over the sea'), P('Bedroom with curved glazing and a pleated gown catching the light'), P('Portrait of a woman in draped cream cloth against the sea')] },
  { slug: 'diagrid-tower', name: 'Diagrid tower', type: 'Urban', date: 'Feb 2026', place: 'New York, USA', note: 'A dark faceted tower, held up by its own frame.',
    images: [{ alt: 'Dark faceted tower with exposed diagonal frame at golden hour', w: 3392, h: 5056 }, { alt: 'Base of the tower meeting a busy crossing at golden hour', w: 3392, h: 5056 }, L('Isometric drawing of the tower among its neighbours', 4800, 3584), { alt: 'Physical model of the tower on a white base', w: 4096, h: 4096 }, L('The tower from above at dusk, city lights on', 4416, 3904), L('The tower from street level on a wet evening', 4416, 3904)] },
  { slug: 'green-marble-hotel', name: 'Green marble hotel', type: 'Interiors', date: 'May 2026', place: 'Milan, Italy', note: 'Walnut, brass and green marble, from restaurant to suite.',
    images: [P('Vaulted restaurant with green banquettes and a glowing arch'), P('Lobby with a brass reception desk and polished dark stone floor'), P('Lounge with a green marble table and gold branch lights'), P('Lounge with gold leaf panels and a lace-metal table'), P('Bedroom with a green marble headboard wall'), P('Bedroom with an arched marble mirror and walnut panelling'), P('Still life: candles, dried grasses and a bird of paradise on green marble'), P('Round green marble table on three raw stone blocks')] },
  { slug: 'rock-villa', name: 'Rock villa', type: 'Homes', date: 'May 2026', place: 'Mallorca, Spain', note: 'White concrete, folded into a rock face above the bay.',
    images: [L('Angular white concrete villa among rocks beside a pool'), L('The villa in its valley, the sea and a town beyond'), L('Kitchen with a glass-brick island lit from inside')] },
  { slug: 'workplace-london', name: 'Workplace', type: 'Interiors', date: 'Jun 2026', place: 'London, UK', note: 'An office floor in terracotta, felt and planting, facing the Shard.', film: { src: 'workplace-london', secs: 14, w: 1280, h: 716 },
    images: [L('Open office with felt ceiling clouds and planters, the London skyline behind'), L('Woman walking past planted booths, the Shard in the window'), L('Row of phone booths with rounded frames'), L('Glazed meeting room with patterned film'), L('Terracotta chairs at a terrazzo table'), L('Desks behind a bank of palms', 4845, 2726), L('Material board: felt, oak, terracotta, terrazzo'), L('Four coloured elevations of the office floor', 4961, 3508)] },
  { slug: 'checkerboard-apartment', name: 'Checkerboard apartment', type: 'Interiors', date: 'Oct 2026', place: 'Paris, France', note: 'Four rooms, one palette: burgundy, walnut, chequered stone.',
    images: [T('Pink dining room with a lacquered table and paper lantern'), T('Living room with a walnut wall and chequered hearth'), T('Kitchen with green tiles and a chequered floor'), T('Study with a walnut desk and burgundy rug')] },
  { slug: 'sea-suite', name: 'Sea suite', type: 'Interiors', date: 'Jan 2026', place: 'Capri, Italy', note: 'Plaster, boucle and one long view of the sea.',
    images: [L('Plaster lounge with curved sofas, a woman at the window facing a sea stack'), L('Bedroom with a woman sitting at the edge of the bed, looking out to sea')] },
  { slug: 'harbour-tower', name: 'Harbour tower', type: 'Urban', date: 'Apr 2026', place: 'Busan, South Korea', note: 'A ribbed tower rising out of a faceted passenger terminal.',
    images: [L('Ribbed tower and faceted terminal on a harbour at dusk'), L('White clay model of the tower, terminal and marina'), L('Site plan in white line on black'), L('Exploded drawings of the plan, shell and floors in white line on black'), L('Terminal hall with tree-like columns and long skylights'), L('Bar inside the terminal, marble counter and timber screens'), L('Woman in linen walking in front of the tower')] },
  { slug: 'lake-pavilion', name: 'Lake pavilion', type: 'Culture', date: 'Nov 2026', place: 'Guizhou, China', note: 'Copper-scaled sails on a mountain lake.',
    images: [L('Pavilion with dark sail-like roofs reflected in a mountain lake at dusk'), P('The pavilion on its lake, seen from the hillside'), P('The pavilion from above, lit from within, mist in the trees'), P('The pavilion beyond a bank of white hydrangeas'), P('Close view of the copper scales on the roof')] }
];

// Cinematics: one film per project, in the order of the tabs. secs is the real running time of each file.
export const CINEMATICS = [
  { src: 'circle-villa-film', name: 'Circle villa', secs: 25, w: 720, h: 1280, project: 'circle-villa' },
  { src: 'lumina-petra-open', poster: 'lumina-petra-a', name: 'Lumina Petra', secs: 13, w: 1600, h: 894, project: 'lumina-petra' },
  { src: 'nautilus', name: 'Nautilus', secs: 8, w: 720, h: 1280, project: 'nautilus' },
  { src: 'miraj-sanctuary', name: 'Miraj Sanctuary', secs: 8, w: 1600, h: 896, project: 'miraj-sanctuary' },
  { src: 'bay-towers', name: 'Bay towers', secs: 8, w: 720, h: 1280, project: 'bay-towers' },
  { src: 'penthouse-03', name: 'Penthouse', secs: 6, w: 1280, h: 720, project: 'penthouse-dubai' }
];

// Instagram: the newest posts, first to last. The image is media/ig/<id>.webp; `p` marks a post, the rest are reels.
export const POSTS = [
  { id: 'DfxQRKMMfRF', alt: 'White pod standing on a salt flat' },
  { id: 'Dfj7dfHhTKE', alt: 'Bay towers' },
  { id: 'DfIZ50PM9ce', alt: 'Nautilus' },
  { id: 'DeU8JfSsKK6', alt: 'Penthouse in Dubai' },
  { id: 'DdW0PyMsbXX', alt: 'Circle villa' },
  { id: 'DdRHQWxBiEy', alt: 'Building on a cliff' },
  { id: 'Da8Tz19DBPR', alt: 'Pleated costume', p: true },
  { id: 'DaFVFzhMqvE', alt: 'Workplace in London' },
  { id: 'DYnJuS6DLfb', alt: 'Green marble restaurant', p: true },
  { id: 'DYe9bVms1IP', alt: 'Miraj Sanctuary' },
  { id: 'DYZcWCeMKWv', alt: 'Pool at Lumina Petra' },
  { id: 'DXxCbIkM13A', alt: 'Marina island' }
];

// The applications ZARC AI Bridge works with, and its real tools in each.
export const APPS = [
  { id: 'revit', name: 'Revit', versions: '2025, 2026, 2027', lang: 'C#, Revit API', ask: 'Find every door narrower than 900 mm.',
    steps: [['revit_model_summary', 'reads levels, grids, phases and warnings'], ['revit_query_elements', 'finds the doors'], ['revit_get_elements', 'reads the width of each one'], ['revit_snapshot_view', 'shows you where they are']],
    tools: ['status', 'model_summary', 'list_views', 'query_elements', 'get_elements', 'family_types', 'snapshot_view', 'run_script', 'ping'] },
  { id: 'rhino', name: 'Rhino', versions: '8', lang: 'C#, RhinoCommon', ask: 'Make me an aperture facade, 48 by 28 metres.',
    steps: [['zarc_skills', 'loads the facade procedure'], ['rhino_run_script', 'dry run: builds it, reports it, rolls it back'], ['rhino_run_script', 'writes it, as one undo step'], ['rhino_snapshot_view', 'checks the result in the viewport']],
    tools: ['status', 'model_summary', 'doc_tables', 'query_objects', 'get_objects', 'snapshot_view', 'run_script', 'run_command', 'ping'] },
  { id: 'gh', name: 'Grasshopper', versions: 'in Rhino 8', lang: 'Live definitions', ask: 'Rebuild that facade as a definition I can edit.',
    steps: [['gh_find_components', 'looks up exact component names and inputs'], ['gh_edit', 'dry run of the whole definition'], ['gh_edit', 'places and wires it, as one undo step'], ['gh_snapshot_canvas', 'draws the canvas to check it']],
    tools: ['status', 'find_components', 'get_definition', 'snapshot_canvas', 'edit', 'bake'] },
  { id: 'acad', name: 'AutoCAD', versions: '2027', lang: 'C#, AutoCAD .NET', ask: 'Move that wall by 600 and measure the rooms again.',
    steps: [['acad_query_entities', 'finds the wall and its neighbours'], ['acad_run_script', 'dry run of the move'], ['acad_run_script', 'commits it in one transaction'], ['acad_get_entities', 'reads the new areas from the drawing']],
    tools: ['status', 'drawing_summary', 'tables', 'query_entities', 'get_entities', 'snapshot_view', 'run_script', 'run_command', 'ping'] },
  { id: 'skp', name: 'SketchUp', versions: '2024 and later', lang: 'Ruby, SketchUp API', ask: 'Place the furniture from this schedule in the lounge.',
    steps: [['skp_tables', 'reads the exact component and material names'], ['skp_run_script', 'dry run: places each item at its scheduled size'], ['skp_run_script', 'commits it, as one undo step'], ['skp_snapshot_view', 'shows the room']],
    tools: ['status', 'model_summary', 'tables', 'query_entities', 'get_entities', 'snapshot_view', 'run_script', 'ping'] },
  { id: 'navis', name: 'Navisworks', versions: '2027', lang: 'C#, Navisworks .NET', ask: 'Group the clashes on level 3 and show me the worst.',
    steps: [['navis_clash_results', 'reads each test and the two elements in every clash'], ['navis_find_items', 'finds what is on the level'], ['navis_run_script', 'dry run, then groups the results'], ['navis_snapshot_view', 'pictures each clash']],
    tools: ['status', 'model_summary', 'tables', 'find_items', 'get_items', 'clash_results', 'snapshot_view', 'run_script', 'ping'] }
];

// The Bridge download. tools/set-bridge.ps1 fills these in from the package.
export const BRIDGE = {
  version: '0.1.0', bytes: 46578033,
  url: 'https://github.com/ZARC-AI/bridge/releases/download/v0.1.0/ZARC-AI-Bridge-0.1.0.mcpb',
  sha256: '7bddc114dcdfbd781326b83f75f9feff2d065074e23c78eb8ae04a7409db0c59'
};

// More tools, listed under the Bridge. `href` turns the status into a link.
export const TOOLS = [
  { name: 'ZARC Studio', note: 'Generative image tools inside Rhino and Grasshopper, so a view becomes a render without leaving the model.', status: 'In development', mail: 'ZARC Studio' },
  { name: 'Still to motion', note: 'Finished renders turned into short cinematics with Veo.', status: 'In development', mail: 'Still to motion' }
];
export const EMAIL = 'info@zarcai.tech';

import type { Control, Preset } from './model';
import { withPrintPalettes } from './printPalettes';
import { collectionStudies, sceneMotionVersion } from './collections';
import { thirdGrand } from './thirdGrand';
import { thirdIntimate } from './thirdIntimate';
import { thirdCraft } from './thirdCraft';
import { fourthPortraits } from './fourthPortraits';
import { fourthObjects } from './fourthObjects';
import { fourthGardens } from './fourthGardens';
import { fifthPresets } from './fifthLook';
import { marblePresets } from './livingMarble';
import { secondLookLandscapes } from './secondLookLandscapes';
import { secondLookFigures } from './secondLookFigures';
import { secondLookMaterials } from './secondLookMaterials';
const c = (key: string, label: string, min: number, max: number, step: number, initial: number, unit = ''): Control => ({ key, label, min, max, step, default: initial, unit });
const palette = (name: string, ...colors: string[]) => ({ name, colors });
const originalPresets: Preset[] = [
    {
        id: 'capybara', name: 'Yuzu Bath', category: 'Character', description: 'A capybara yawns in its bath. The citrus tilts with its head, and a drop from its chin breaks the reflection.', columns: 120,
        palettes: [
            palette('Yuzu', '#765234', '#e5b94f', '#e59039', '#627d52', '#ebca8b'),
            palette('Moon bath', '#565969', '#c3cda8', '#c39980', '#637a96', '#d9c7ac'),
            palette('Amber', '#935b43', '#e2a34a', '#e87533', '#81945f', '#f3d2a3')
        ],
        controls: [c('stack', 'Fruit stack', 1, 5, 1, 4), c('bob', 'Body bob', 0, 10, .5, 3, 'px'), c('waterline', 'Waterline', 35, 85, 1, 65, '%'), c('ripple', 'Ripples', 0, 100, 1, 45, '%')],
        variation: 'Moon Bath', variationValues: { stack: 2, bob: 1.5, ripple: 23 }
    }, {
        id: 'jellyfish', name: 'Jelly Drift', category: 'Marine life', description: 'Luminous bands cross the bell with each contraction. Long oral arms twist and catch up in the dark water.', columns: 90,
        palettes: [
            palette('Iridescent', '#667feb', '#9a65e8', '#ee75c3', '#48d6df', '#d5f6f7'),
            palette('Deep blue', '#47799d', '#5b7fa7', '#8ca6ce', '#87bbd7', '#def7ef'),
            palette('Citrus', '#d99935', '#b46e47', '#de83bd', '#e6d769', '#fff3c7')
        ],
        controls: [c('rate', 'Contraction', .12, 1.4, .01, .60, 'Hz'), c('thrust', 'Bell thrust', 15, 100, 1, 60, '%'), c('length', 'Tentacle length', 25, 110, 1, 72, '%'), c('curl', 'Ribbon curl', 0, 100, 1, 55, '%'), c('glow', 'Rim glow', 15, 100, 1, 65, '%')],
        variation: 'Deep Blue', variationValues: { rate: .38, length: 90, curl: 36 }
    }, {
        id: 'aurora', name: 'Polar Lake', category: 'Landscape', description: 'Curtains of light fold above a shore shelter. Ice fractures break their reflections into bright slivers.', columns: 132,
        palettes: [
            palette('Borealis', '#36558e', '#28edcf', '#83a9de', '#f35caf', '#e0fffc'),
            palette('Polar dusk', '#42407e', '#a999f5', '#7b8abd', '#ecaccc', '#f5e7ff'),
            palette('Arctic', '#335f78', '#79e6f4', '#73a7ac', '#d2fcd1', '#fcfffb')
        ],
        controls: [c('fold', 'Fold amplitude', 10, 100, 1, 55, '%'), c('height', 'Curtain height', 20, 105, 1, 62, '%'), c('horizon', 'Horizon', 35, 70, 1, 54, '%'), c('ripples', 'Water distortion', 0, 100, 1, 55, '%')],
        variation: 'Polar Dusk', variationValues: { fold: 43, height: 48, ripples: 33 }
    }, {
        id: 'rose', name: 'Rose Letter', category: 'Botanical', description: 'An outer rose opens around a tight spiral of petals. Paper folds and ribbon frame the dedication.', columns: 104,
        palettes: [
            palette('Carmine', '#b52f57', '#e2586d', '#f6b5bf', '#60956e', '#e8cf8b'),
            palette('Blush', '#cb748a', '#d69f9f', '#ffe5d5', '#668674', '#eedbc8'),
            palette('Violet', '#8e64a7', '#b784d1', '#e8c2eb', '#76908c', '#e5d5ae')
        ],
        controls: [c('blooms', 'Flower count', 5, 23, 1, 19), c('stagger', 'Opening time', 2, 12, .5, 5, 's'), c('drift', 'Petal drift', 0, 100, 1, 46, '%')],
        variation: 'Blush', variationValues: { blooms: 12, stagger: 7, drift: 31 }
    }, {
        id: 'eclipse', name: 'Totality', category: 'Celestial', description: 'Above a ridge observatory, a chain of beads opens into a brief diamond of sunlight.', columns: 108,
        palettes: [
            palette('Solar gold', '#9c673e', '#ee8847', '#ffd094', '#e3ad76', '#fff2d4'),
            palette('Copper ring', '#8c4a35', '#df653e', '#f3a774', '#c17c59', '#ffe3b6'),
            palette('White dwarf', '#67799d', '#c5c2e5', '#d1daf3', '#a1b4d3', '#f8fcff')
        ],
        controls: [c('coverage', 'Disk coverage', 35, 95, 1, 70, '%'), c('corona', 'Corona reach', 20, 120, 1, 70, '%'), c('bead', 'Contact angle', -180, 180, 1, -42, '°')],
        variation: 'Copper Ring', variationValues: { coverage: 80, corona: 44, bead: -66 }
    }, {
        id: 'koi', name: 'Koi Garden', category: 'Marine life', description: 'Two koi circle the lily pads. A blossom falls between them and sends rings across their wakes.', columns: 102,
        palettes: [
            palette('Vermilion', '#b5482f', '#ffa04c', '#ddd1ae', '#55858b', '#fff0ca'),
            palette('Moon pond', '#6c8a94', '#b6cecd', '#e6d69d', '#45857f', '#f9eedb'),
            palette('Ochre', '#865921', '#f4b04f', '#c3ad7c', '#587d97', '#f6e8ae')
        ],
        controls: [c('speed', 'Orbit speed', 12, 110, 1, 55, '%'), c('separate', 'Orbit separation', 10, 95, 1, 62, '%'), c('tail', 'Tail sweep', 0, 100, 1, 65, '%'), c('wake', 'Wake width', 0, 100, 1, 60, '%')],
        variation: 'Moon Pond', variationValues: { speed: 30, tail: 43, wake: 38 }
    }, {
        id: 'moth', name: 'Lamp Moth', category: 'Nocturne', description: 'A silk moth banks toward a brass lamp. The near wing catches the light as the far wing folds away.', columns: 102,
        palettes: [
            palette('Lichen', '#486d68', '#a46354', '#eabb78', '#b6d6a1', '#fff0bf'),
            palette('Parchment', '#8c795e', '#bc9869', '#c3b293', '#a78c71', '#f1dbb1'),
            palette('Lunar', '#738f9f', '#b09ec1', '#bbc0df', '#81a6ba', '#eaf1ff')
        ],
        controls: [c('spread', 'Wing spread', 32, 115, 1, 75, '%'), c('rate', 'Wingbeat', .12, 1.5, .01, .58, 'Hz'), c('lamp', 'Lamp intensity', 10, 100, 1, 60, '%'), c('dust', 'Airborne dust', 0, 100, 1, 42, '%')],
        variation: 'Parchment', variationValues: { spread: 88, rate: .29, dust: 25 }
    }, {
        id: 'tram', name: 'Last Tram', category: 'Cityscape', description: 'The last tram slows under a station clock. A passenger crosses the open doorway while its headlamps tremble in the rails.', columns: 110,
        palettes: [
            palette('Night service', '#365e72', '#f39950', '#f5ca7c', '#82b7b8', '#ffedc4'),
            palette('Last service', '#405268', '#d17a51', '#bfa87b', '#69909d', '#f2cb96'),
            palette('Blue hour', '#466a8f', '#bf99ae', '#b7c8ed', '#7098b5', '#f3e4ce')
        ],
        controls: [c('speed', 'Travel speed', 10, 100, 1, 55, '%'), c('rain', 'Rainfall', 0, 100, 1, 60, '%'), c('warmth', 'Cabin warmth', 10, 100, 1, 65, '%'), c('wet', 'Rail reflections', 0, 100, 1, 65, '%')],
        variation: 'Last Service', variationValues: { speed: 27, rain: 80, warmth: 42, wet: 94 }
    }, {
        id: 'castle', name: 'Blackthorn', category: 'Dark fantasy', columns: 148,
        description: 'Lantern bearers cross a fogbound ravine toward a lit gate under the slate roofs of Blackthorn Keep.',
        palettes: [
            palette('Ash moon', '#4b556e', '#98a5bc', '#f5af5c', '#73889c', '#f3e7ca'),
            palette('Blood moon', '#514358', '#ab92a6', '#fa994f', '#91697e', '#f5c4a6'),
            palette('Winter watch', '#425771', '#adc7d6', '#ead193', '#799cb5', '#f2f4df')
        ],
        controls: [c('mist', 'Valley mist', 0, 100, 1, 58, '%'), c('windows', 'Window light', 15, 100, 1, 72, '%'), c('wind', 'Banner wind', 0, 100, 1, 52, '%'), c('moon', 'Moonlight', 20, 100, 1, 76, '%')],
        variation: 'Blood moon', variationValues: { mist: 76, windows: 85, wind: 68, moon: 66 }
    }, {
        id: 'knight', name: 'Ash Vigil', category: 'Dark fantasy', columns: 148,
        description: 'A knight turns toward a cinder moth. Light from the chapel glass moves across the steel visor.',
        palettes: [
            palette('Oxblood', '#535b73', '#a4b8cb', '#be4354', '#d5a25e', '#e8edf0'),
            palette('Funeral violet', '#514b61', '#aa9db8', '#895b9c', '#c19b79', '#f3deea'),
            palette('Order of the lake', '#435763', '#98b5b9', '#387e82', '#c9aa6b', '#e8efe1')
        ],
        controls: [c('gleam', 'Steel gleam', 20, 100, 1, 72, '%'), c('wind', 'Mantle wind', 0, 100, 1, 58, '%'), c('embers', 'Rising embers', 0, 100, 1, 42, '%'), c('breath', 'Breathing', 0, 100, 1, 40, '%')],
        variation: 'Funeral violet', variationValues: { gleam: 87, wind: 27, embers: 22, breath: 51 }
    }, {
        id: 'whale', name: 'Sounding', category: 'Marine life', columns: 132,
        description: 'A calf pitches above its mother as water overhead breaks the sunlight across their backs.',
        palettes: [
            palette('Pelagic blue', '#244659', '#427d89', '#87b6bc', '#d1cbb5', '#eff2db'),
            palette('Southern ice', '#324c68', '#668a9f', '#a2c5d0', '#e8dde0', '#f1fbff'),
            palette('Sargasso', '#344d4d', '#60877a', '#aac9a1', '#ddbc88', '#f6ecc4')
        ],
        controls: [c('glide', 'Glide speed', 20, 100, 1, 52, '%'), c('fins', 'Fin sweep', 10, 100, 1, 64, '%'), c('rays', 'Surface light', 0, 100, 1, 55, '%')],
        variation: 'Southern ice', variationValues: { glide: 36, fins: 48, rays: 77 }
    }, {
        id: 'orrery', name: 'Orrery', category: 'Scientific instrument', columns: 138,
        description: 'A swinging pendulum advances the gear train. An enamel planet carries its silver moon around a brass sun.',
        palettes: [
            palette('Clockmaker’s brass', '#73553d', '#ae764d', '#e4b361', '#76aca9', '#ffebbf'),
            palette('Verdigris', '#4d6051', '#a17c53', '#d5b771', '#79c5ae', '#eae6be'),
            palette('Silver instrument', '#4e526a', '#9e7e83', '#b7bccb', '#7dacc3', '#f3ede3')
        ],
        controls: [c('period', 'Drive speed', 20, 100, 1, 52, '%'), c('tilt', 'Orbital tilt', 12, 40, 1, 24, '°'), c('polish', 'Brass polish', 20, 100, 1, 70, '%')],
        variation: 'Verdigris', variationValues: { period: 36, tilt: 34, polish: 54 }
    }, {
        id: 'heron', name: 'Reed Heron', category: 'Field study', columns: 128,
        description: 'A heron coils its neck and strikes. A minnow darts through the rings left by the bill.',
        palettes: [
            palette('Salt marsh', '#344e52', '#97adb5', '#d1a763', '#65988d', '#eee8cd'),
            palette('Winter reed', '#414c5d', '#acbbcf', '#c8a786', '#7f9da7', '#f6f2df'),
            palette('Red marsh', '#55434a', '#b89ca3', '#dea362', '#8a8779', '#f3dec2')
        ],
        controls: [c('breeze', 'Reed sway', 0, 100, 1, 42, '%'), c('poise', 'Neck movement', 0, 100, 1, 48, '%'), c('water', 'Water ripples', 0, 100, 1, 58, '%')],
        variation: 'Winter reed', variationValues: { breeze: 23, poise: 32, water: 38 }
    }, {
        id: 'kiln', name: 'Moon Jar', category: 'Ceramic study', columns: 130,
        description: 'Painted plum branches turn across a moon jar. The swallows on its shoulder catch a pulse of kiln light.',
        palettes: [
            palette('Celadon', '#534039', '#9bbcaf', '#b75535', '#e9a657', '#f6e8cc'),
            palette('Shino', '#554039', '#d5a78a', '#b94930', '#f4ba73', '#ffe7cb'),
            palette('Cobalt wash', '#373b4b', '#80a5c9', '#ad6359', '#dfaa7a', '#e5eef0')
        ],
        controls: [c('wheel', 'Wheel speed', 0, 100, 1, 46, '%'), c('glaze', 'Glaze detail', 0, 100, 1, 65, '%'), c('fire', 'Furnace light', 0, 100, 1, 68, '%')],
        variation: 'Shino', variationValues: { wheel: 31, glaze: 84, fire: 82 }
    }, {
        id: 'nautilus', name: 'Nautilus', category: 'Natural history', columns: 136,
        description: 'Nacre shines across the chamber walls while a striped nautilus tests the current with its palps.',
        palettes: [
            palette('Mother of pearl', '#674d47', '#b16e51', '#dfae70', '#84bdb7', '#f4e6c7'),
            palette('Fossil bed', '#514744', '#987458', '#cfad85', '#a6ad93', '#efe0be'),
            palette('Abalone', '#51455e', '#a27691', '#c7aa9b', '#75c9be', '#efe5ed')
        ],
        controls: [c('chambers', 'Shell chambers', 14, 28, 1, 22), c('sheen', 'Nacre sheen', 15, 100, 1, 68, '%'), c('tide', 'Light travel', 15, 100, 1, 46, '%')],
        variation: 'Fossil bed', variationValues: { chambers: 26, sheen: 37, tide: 29 }
    }, {
        id: 'sail', name: 'Lightship', category: 'Maritime nocturne', columns: 132,
        description: 'A wave lifts the bow beneath a deckhand. The rotating lamp lays a broken amber streak beyond the red hull.',
        palettes: [
            palette('North Sea', '#42596a', '#8998a2', '#bf594b', '#edb769', '#e6ebdf'),
            palette('Fog signal', '#495560', '#97a4a6', '#ad7164', '#dec79c', '#edf0e9'),
            palette('Copper dusk', '#51455b', '#9b899e', '#cd6854', '#edab64', '#f3ddc8')
        ],
        controls: [c('swell', 'Sea swell', 0, 100, 1, 47, '%'), c('beacon', 'Beacon light', 0, 100, 1, 66, '%'), c('wind', 'Wind', 0, 100, 1, 51, '%')],
        variation: 'Fog signal', variationValues: { swell: 65, beacon: 85, wind: 28 }
    }, {
        id: 'image', name: 'Custom image', category: 'Imported still', description: 'Your image opens in the closest canvas format. Adjust contrast and exposure to bring out its detail.', columns: 110,
        palettes: [
            palette('Original', '#545964', '#82939a', '#a7aeb4', '#c3c9cf', '#f2f4f2'),
            palette('Silver', '#323748', '#63677a', '#a1a5bc', '#c7c8d1', '#f2f1ea'),
            palette('Amber', '#4a3133', '#985e3c', '#c88d55', '#e2b579', '#ffdfab')
        ],
        controls: [c('contrast', 'Contrast', 25, 130, 1, 60, '%'), c('exposure', 'Exposure', 10, 90, 1, 50, '%'), c('zoom', 'Image zoom', 50, 180, 1, 100, '%'), c('drift', 'Camera drift', 0, 100, 1, 28, '%')],
        variation: 'Silver Print', variationValues: { contrast: 78, drift: 15 }
    }
];
const descriptions: Record<string, string> = {
    capybara: 'A chin dips into the bath. The ring reaches each floating orange in turn.',
    jellyfish: 'The bell contracts and carries the jelly across a distant shoal. Its long arms trail through the turn.',
    aurora: 'A bright fold slips behind a nearer curtain, then shows again in the broken light on the lake.',
    rose: 'One outer petal loosens, turns in the air and catches in the paper beneath the bouquet.',
    eclipse: 'The last bead of sunlight closes along the lunar edge. Light returns on the opposite side.',
    koi: 'Two koi alternate strokes and coasts. Their wakes follow the tails and reach the lily pads a beat later.',
    moth: 'A moth overshoots the lamp, banks into shadow and opens its near wing to brake.',
    tram: 'A passenger waits at the platform, boards at the stop and leaves behind the carriage glass.',
    castle: 'A traveller crosses the causeway. The lantern disappears into the gate and warm light climbs the stairs.',
    knight: 'A moth settles on the knight’s glove. The hand lifts towards the visor as the mantle settles.',
    whale: 'A fluke stroke carries the mother past the kelp. Two shorter strokes bring the calf alongside.',
    orrery: 'The pendulum releases a tooth. A pulse passes through the brass train to the planet arm.',
    heron: 'The minnow escapes the bill. The heron plants one foot and a second ring opens over the shallows.',
    kiln: 'A cobalt blossom travels around the jar, slows in the workshop light and narrows around the shoulder.',
    nautilus: 'The mantle closes. The shell coasts past a reef ledge while the trailing arms unfold.',
    sail: 'A crest lifts the buoy, then the bow. The keeper braces as the mooring takes the strain.',
};
const classicPresets = originalPresets.map(withPrintPalettes);
const firstCollection = classicPresets.filter(p => p.id !== 'image');
const additions = new Map([
    ...secondLookLandscapes, ...secondLookFigures, ...secondLookMaterials,
    ...thirdGrand, ...thirdIntimate, ...thirdCraft,
    ...fourthPortraits, ...fourthObjects, ...fourthGardens,
    ...fifthPresets, ...marblePresets,
].map(p => [p.id, p]));
export const presets = [
    ...firstCollection.map(p => ({ ...p, description: descriptions[p.id] })),
    ...collectionStudies.map(study => {
        const preset = additions.get(study.id);
        if (!preset) throw new Error('Missing collection preset ' + study.id);
        return withPrintPalettes(preset);
    }),
    classicPresets.find(p => p.id === 'image')!,
];
const classicJelly = { ...classicPresets[1], controls: classicPresets[1].controls.filter(control => control.key !== 'thrust') };
export function getPreset(id: string, motionVersion: 1 | 2 = 2): Preset {
    const collection = sceneMotionVersion(id, motionVersion) === 1 ? classicPresets : presets;
    const preset = collection.find(item => item.id === id) ?? collection[1];
    return motionVersion === 1 && preset.id === 'jellyfish' ? classicJelly : preset;
}

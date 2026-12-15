import type { IconPackOption } from '@merfolk-js/astro-mermaid-kit';

// The fixtures' icon packs: `kit` inline, `kitremote` fetched from public/icons/kitremote.json.
// Each icon is one flat, loud colour, so the browser and feed tests can find it in a drawing.
export const KIT_ICON_COLOUR = '#ff00ff';
export const KITREMOTE_ICON_COLOUR = '#00c800';

export const kitIcons = {
  prefix: 'kit',
  width: 24,
  height: 24,
  icons: {
    square: { body: `<rect x="2" y="2" width="20" height="20" rx="3" fill="${KIT_ICON_COLOUR}"/>` },
  },
};

/** The packs, with the URL pack under the site's `base`. */
export function fixtureIconPacks(base = '/'): IconPackOption[] {
  return [
    { name: 'kit', icons: kitIcons },
    { name: 'kitremote', url: `${base.replace(/\/?$/, '/')}icons/kitremote.json` },
  ];
}

// Looks of a project's tile. claude.ai sends an icon and a colour by name (`CoffeeCup`, `magenta`); the
// drawings are our own, 24×24 outlines. Add a name here when the « Diagnostic » export shows a new one.
export const ICONS: Record<string, string> = {
  Atom: 'M12 12h.01M4 12a8 3.5 0 1 0 16 0a8 3.5 0 1 0-16 0M8 5.07a3.5 8 -30 1 0 8 13.86a3.5 8 -30 1 0-8-13.86M16 5.07a3.5 8 30 1 0-8 13.86a3.5 8 30 1 0 8-13.86',
  Bookmark: 'M7 4h10v16l-5-4l-5 4z',
  Chart: 'M4 20h16M5 20v-7h4v7M10 20V5h4v15M15 20v-10h4v10',
  Clipboard: 'M6 6h12v15H6zM9 3.5h6V8H9z',
  Code: 'M8 7l-5 5l5 5M16 7l5 5l-5 5M13.5 5l-3 14',
  CoffeeCup: 'M5 10h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 11.500h1.500a2.5 2.5 0 0 1 0 5H16M9 3.500v3M12.5 3.500v3',
  EyeDropper: 'M4 20l1-4l8-8l3 3l-8 8zM12 7l5 5M14 9l3.5-4.500a2.1 2.1 0 0 1 3 3L16 11',
  Mailbox: 'M8 6h9a4 4 0 0 1 4 4v7H3v-7a4 4 0 0 1 8 0v7M8 6a4 4 0 0 1 3 4M14 21v-4M15 10h3',
  Team: 'M9 11a3 3 0 1 0 0-6a3 3 0 0 0 0 6M3 19a6 6 0 0 1 12 0M16 5.200a3 3 0 0 1 0 5.600M18 14a6 6 0 0 1 3 5',
};

/** What claude.ai shows for a project without an icon of its own. */
export const DEFAULT_ICON = 'M4 11h16v9H4zM6 7.500h12M8 4h8M9 14.500h6';

/** Dark enough for a white drawing on top. */
export const COLORS: Record<string, string> = {
  blue: '#2f6fb0',
  cyan: '#1f7a8c',
  gray: '#6b6555',
  green: '#3f7a3a',
  magenta: '#b03a6b',
  orange: '#b0561a',
  pink: '#b03a6b',
  purple: '#7a4fb0',
  red: '#b23a34',
  teal: '#1f7a78',
  violet: '#7a4fb0',
  yellow: '#7a6a14',
};

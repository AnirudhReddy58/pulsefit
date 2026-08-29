import * as fs from 'fs';
import * as path from 'path';
import { lightColors, darkColors } from '../src/theme/palettes';

/**
 * Static integrity checks over the source tree.
 *
 * These cover the failure modes that neither the type checker nor the unit
 * tests can see. Screens receive `{ navigation, route }: any`, so a typo in a
 * route name compiles cleanly and only blows up when a user taps the button;
 * likewise an undefined palette key silently renders as a transparent or
 * black element, and an unknown Ionicons glyph renders an empty box. Reading
 * the source and asserting on it is the cheapest way to catch all three.
 */

const SRC = path.join(__dirname, '..', 'src');
const IONICONS: Record<string, number> = require('@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json');

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out;
}

const FILES = walk(SRC);
const rel = (f: string) => path.relative(path.join(__dirname, '..'), f);
const read = (f: string) => fs.readFileSync(f, 'utf8');

// ---------------------------------------------------------------- navigation

/** Every `<Stack.Screen name="X"` / `<Tab.Screen name="X"` in the tree. */
function registeredRouteNames(): Set<string> {
  const names = new Set<string>();
  for (const file of FILES) {
    for (const m of read(file).matchAll(/<(?:Stack|Tab)\.Screen\s+name=["']([^"']+)["']/g)) {
      names.add(m[1]);
    }
  }
  return names;
}

/** Route names registered inside one specific navigator file. */
function routeNamesIn(navigatorFile: string): Set<string> {
  const names = new Set<string>();
  const full = path.join(SRC, 'navigation', navigatorFile);
  for (const m of read(full).matchAll(/<(?:Stack|Tab)\.Screen\s+name=["']([^"']+)["']/g)) {
    names.add(m[1]);
  }
  return names;
}

interface NavCall {
  file: string;
  target: string;
  nestedScreen?: string;
}

/** Every navigation.navigate/replace/push target in the tree. */
function navigationCalls(): NavCall[] {
  const calls: NavCall[] = [];
  for (const file of FILES) {
    const src = read(file);
    const pattern = /navigation\.(?:navigate|replace|push)\(\s*["']([^"']+)["']\s*(?:,\s*\{([^}]*(?:\{[^}]*\}[^}]*)*)\})?/g;
    for (const m of src.matchAll(pattern)) {
      const nested = m[2]?.match(/screen:\s*["']([^"']+)["']/);
      calls.push({ file: rel(file), target: m[1], nestedScreen: nested?.[1] });
    }
  }
  return calls;
}

describe('navigation route integrity', () => {
  const registered = registeredRouteNames();
  const calls = navigationCalls();

  it('finds the navigators and the navigation calls to check', () => {
    expect(registered.size).toBeGreaterThan(10);
    expect(calls.length).toBeGreaterThan(10);
  });

  it('only navigates to route names that are actually registered', () => {
    const broken = calls.filter((c) => !registered.has(c.target));
    expect(broken.map((c) => `${c.file} -> navigate('${c.target}')`)).toEqual([]);
  });

  it('only targets nested screens that exist', () => {
    const broken = calls.filter((c) => c.nestedScreen && !registered.has(c.nestedScreen));
    expect(broken.map((c) => `${c.file} -> navigate('${c.target}', { screen: '${c.nestedScreen}' })`)).toEqual([]);
  });

  it('routes each cross-tab jump to a screen that lives in that tab', () => {
    const tabToNavigator: Record<string, string> = {
      HomeTab: 'HomeNavigator.tsx',
      DiaryTab: 'DiaryNavigator.tsx',
      ActivityTab: 'ActivityNavigator.tsx',
      ExerciseTab: 'ExerciseNavigator.tsx',
      WorkoutsTab: 'WorkoutNavigator.tsx',
      ProfileTab: 'ProfileNavigator.tsx',
    };
    const broken: string[] = [];
    for (const call of calls) {
      if (!call.nestedScreen) continue;
      const navigatorFile = tabToNavigator[call.target];
      if (!navigatorFile) continue;
      if (!routeNamesIn(navigatorFile).has(call.nestedScreen)) {
        broken.push(`${call.file}: '${call.nestedScreen}' is not in ${navigatorFile}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it('registers every tab named in the root tab navigator', () => {
    const tabs = routeNamesIn('RootTabs.tsx');
    expect([...tabs].sort()).toEqual(
      ['ActivityTab', 'DiaryTab', 'ExerciseTab', 'HomeTab', 'ProfileTab', 'WorkoutsTab'].sort()
    );
  });

  it('has no duplicate route names inside any single navigator', () => {
    const navDir = path.join(SRC, 'navigation');
    for (const file of fs.readdirSync(navDir).filter((f) => f.endsWith('.tsx'))) {
      const found = [...read(path.join(navDir, file)).matchAll(/<(?:Stack|Tab)\.Screen\s+name=["']([^"']+)["']/g)].map(
        (m) => m[1]
      );
      expect({ file, unique: new Set(found).size }).toEqual({ file, unique: found.length });
    }
  });

  it('imports a screen component for every registered route', () => {
    const navDir = path.join(SRC, 'navigation');
    const broken: string[] = [];
    for (const file of fs.readdirSync(navDir).filter((f) => f.endsWith('.tsx'))) {
      const src = read(path.join(navDir, file));
      for (const m of src.matchAll(/<(?:Stack|Tab)\.Screen\s+name=["'][^"']+["']\s+component=\{(\w+)\}/g)) {
        const component = m[1];
        if (!new RegExp(`import\\s*\\{[^}]*\\b${component}\\b[^}]*\\}`).test(src)) {
          broken.push(`${file}: <Screen component={${component}}> is not imported`);
        }
      }
    }
    expect(broken).toEqual([]);
  });
});

// -------------------------------------------------------------------- colors

describe('theme palette integrity', () => {
  it('defines exactly the same keys in light and dark', () => {
    expect(Object.keys(lightColors).sort()).toEqual(Object.keys(darkColors).sort());
  });

  it('gives every colour a real value in both themes', () => {
    for (const [key, value] of Object.entries(lightColors)) {
      expect(typeof value === 'string' && value.length > 0).toBe(true);
      expect(typeof (darkColors as any)[key]).toBe('string');
    }
  });

  it('actually differs between light and dark for the core surfaces', () => {
    for (const key of ['background', 'surface', 'textPrimary'] as const) {
      expect(lightColors[key]).not.toBe(darkColors[key]);
    }
  });

  it('only references palette keys that exist', () => {
    const known = new Set(Object.keys(lightColors));
    const broken: string[] = [];
    for (const file of FILES) {
      if (file.includes(path.join('src', 'theme'))) continue;
      for (const m of read(file).matchAll(/\bcolors\.([A-Za-z_$][\w$]*)/g)) {
        if (!known.has(m[1])) broken.push(`${rel(file)}: colors.${m[1]}`);
      }
    }
    expect([...new Set(broken)]).toEqual([]);
  });
});

// --------------------------------------------------------------------- icons

describe('icon integrity', () => {
  it('only uses Ionicons glyphs that exist in the installed font', () => {
    const broken: string[] = [];
    for (const file of FILES) {
      const src = read(file);
      // <Ionicons name="..."> with a literal name.
      for (const m of src.matchAll(/<Ionicons[^>]*?\sname=["']([^"']+)["']/g)) {
        if (!(m[1] in IONICONS)) broken.push(`${rel(file)}: <Ionicons name="${m[1]}">`);
      }
      // Icon names held in data/config objects, e.g. `icon: 'flame-outline'`.
      for (const m of src.matchAll(/\bicon:\s*["']([a-z0-9-]+)["']/g)) {
        if (!(m[1] in IONICONS)) broken.push(`${rel(file)}: icon: '${m[1]}'`);
      }
      for (const m of src.matchAll(/\bicon=["']([a-z0-9-]+)["']/g)) {
        if (!(m[1] in IONICONS)) broken.push(`${rel(file)}: icon="${m[1]}"`);
      }
    }
    expect([...new Set(broken)]).toEqual([]);
  });
});

// ---------------------------------------------------------- theming patterns

describe('dark mode wiring', () => {
  it('never freezes theme colours in a module-level StyleSheet', () => {
    // StyleSheet.create runs once at import time, so a module-scope
    // stylesheet that closes over `colors` would keep light-mode values
    // forever. Every themed stylesheet must be built inside getStyles(colors).
    const offenders: string[] = [];
    for (const file of FILES) {
      const src = read(file);
      if (!/\bcolors\./.test(src)) continue;
      for (const m of src.matchAll(/^const\s+\w+\s*=\s*StyleSheet\.create\(([\s\S]*?)^\);/gm)) {
        if (/\bcolors\./.test(m[1])) offenders.push(rel(file));
      }
    }
    expect([...new Set(offenders)]).toEqual([]);
  });

  it('has every component that reads colours obtain them from the theme hook', () => {
    const offenders: string[] = [];
    for (const file of FILES) {
      if (file.includes(path.join('src', 'theme'))) continue;
      const src = read(file);
      // Files that reference `colors.x` outside of a getStyles(colors)
      // helper must pull them from useTheme() (or receive them as a prop).
      if (!/\bcolors\.[A-Za-z]/.test(src)) continue;
      const usesHook = /useTheme\(\)/.test(src);
      const takesProp = /colors[?]?:\s*any/.test(src) || /\{\s*colors\s*\}/.test(src);
      if (!usesHook && !takesProp) offenders.push(rel(file));
    }
    expect(offenders).toEqual([]);
  });
});

// Minimal stand-in for the parts of react-native that non-UI modules touch.
//
// The real package ships Flow-typed ESM that Jest can't parse, and these
// tests only exercise services and storage -- no rendering -- so a few
// primitives are all that's needed. Anything a test genuinely depends on
// (AppState listeners, Platform checks) behaves predictably here rather than
// pulling in the native runtime.

export const Platform = {
  OS: 'android' as 'android' | 'ios' | 'web',
  select<T>(spec: { android?: T; ios?: T; default?: T }): T | undefined {
    return spec.android ?? spec.default;
  },
};

export const AppState = {
  currentState: 'active',
  addEventListener(_type: string, _handler: (state: string) => void) {
    return { remove() {} };
  },
};

export const Alert = {
  alert(..._args: any[]) {},
};

export const Linking = {
  openSettings: async () => {},
  openURL: async (_url: string) => {},
};

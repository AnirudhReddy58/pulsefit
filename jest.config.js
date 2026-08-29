/**
 * Test setup covers the pure logic and the storage layer -- the parts that
 * hold the app's actual correctness (calorie/pace/PR/streak math, the
 * AsyncStorage repositories, backup round-tripping) and that can be verified
 * without a device or simulator.
 *
 * Screen components are deliberately out of scope here: rendering them would
 * need a full React Native test renderer plus native module shims for video,
 * GPS, sensors and the camera, which buys little over the type checker and
 * the Metro bundle check that already run against them.
 */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  moduleNameMapper: {
    // Native/Expo modules have no Node implementation -- swap in the local
    // fakes so the modules under test can be exercised for real.
    '^@react-native-async-storage/async-storage$': '<rootDir>/tests/mocks/asyncStorage.ts',
    '^expo-file-system/legacy$': '<rootDir>/tests/mocks/expoFileSystem.ts',
    '^expo-sharing$': '<rootDir>/tests/mocks/expoSharing.ts',
    '^expo-document-picker$': '<rootDir>/tests/mocks/expoDocumentPicker.ts',
    '^expo-notifications$': '<rootDir>/tests/mocks/expoNotifications.ts',
    '^react-native$': '<rootDir>/tests/mocks/reactNative.ts',
  },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: '<rootDir>/tests/tsconfig.json' }],
  },
  clearMocks: true,
};

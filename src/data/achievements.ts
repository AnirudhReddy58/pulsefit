// Static catalog of achievement definitions. The unlocked/locked state for
// each one lives separately in storage/achievementsRepo.ts -- this file is
// just the fixed list of "what counts", so it doubles as documentation for
// what actually gets checked.

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string; // Ionicons glyph name
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-food-log',
    title: 'First bite logged',
    description: 'Log your first food entry.',
    icon: 'restaurant-outline',
  },
  {
    id: 'first-workout',
    title: 'First workout',
    description: 'Complete your first workout.',
    icon: 'barbell-outline',
  },
  {
    id: 'first-gps-activity',
    title: 'Off the couch',
    description: 'Track your first GPS run, walk, or ride.',
    icon: 'walk-outline',
  },
  {
    id: 'streak-3-food',
    title: '3-day streak',
    description: 'Log food three days in a row.',
    icon: 'flame-outline',
  },
  {
    id: 'streak-7-food',
    title: 'Week of logging',
    description: 'Log food seven days in a row.',
    icon: 'flame',
  },
  {
    id: 'streak-30-food',
    title: 'Habit formed',
    description: 'Log food thirty days in a row.',
    icon: 'trophy-outline',
  },
  {
    id: 'first-pr',
    title: 'New personal best',
    description: 'Set your first personal record in a workout.',
    icon: 'trending-up-outline',
  },
  {
    id: 'workouts-5',
    title: 'Getting consistent',
    description: 'Complete 5 workouts.',
    icon: 'checkmark-done-outline',
  },
  {
    id: 'workouts-10',
    title: 'Regular',
    description: 'Complete 10 workouts.',
    icon: 'ribbon-outline',
  },
  {
    id: 'first-5k',
    title: 'First 5K',
    description: 'Cover 5 kilometers in a single tracked activity.',
    icon: 'speedometer-outline',
  },
  {
    id: 'water-week',
    title: 'Hydrated week',
    description: 'Hit your water goal every day for a full week.',
    icon: 'water-outline',
  },
  {
    id: 'weight-10',
    title: 'Tracking it',
    description: 'Log your weight 10 times.',
    icon: 'scale-outline',
  },
  {
    id: 'steps-goal-first',
    title: 'Target hit',
    description: 'Reach your daily step goal for the first time.',
    icon: 'footsteps-outline',
  },
  {
    id: 'steps-streak-7',
    title: 'Seven straight',
    description: 'Hit your step goal seven days in a row.',
    icon: 'footsteps',
  },
  {
    id: 'steps-20k',
    title: 'Twenty thousand',
    description: 'Walk 20,000 steps in a single day.',
    icon: 'medal-outline',
  },
];

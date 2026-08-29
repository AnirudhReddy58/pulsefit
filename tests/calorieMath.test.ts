import {
  calculateBMR,
  calculateTDEE,
  calorieAdjustmentForGoal,
  calculateCalorieGoal,
  calculateMacroGoals,
  calculateWaterGoalMl,
  caloriesBurned,
  kgToLb,
  lbToKg,
  cmToFtIn,
  ftInToCm,
  ACTIVITY_MULTIPLIERS,
  ACTIVITY_LABELS,
} from '../src/utils/calorieMath';

describe('calculateBMR (Mifflin-St Jeor)', () => {
  it('matches the published formula for a male reference case', () => {
    // 10*80 + 6.25*180 - 5*30 + 5 = 800 + 1125 - 150 + 5
    expect(calculateBMR('male', 80, 180, 30)).toBe(1780);
  });

  it('matches the published formula for a female reference case', () => {
    // 10*65 + 6.25*165 - 5*30 - 161 = 650 + 1031.25 - 150 - 161
    expect(calculateBMR('female', 65, 165, 30)).toBeCloseTo(1370.25, 2);
  });

  it('differs by exactly 166 between genders at identical stats', () => {
    const male = calculateBMR('male', 70, 175, 25);
    const female = calculateBMR('female', 70, 175, 25);
    expect(male - female).toBe(166);
  });

  it('decreases with age and increases with weight', () => {
    expect(calculateBMR('male', 80, 180, 40)).toBeLessThan(calculateBMR('male', 80, 180, 30));
    expect(calculateBMR('male', 90, 180, 30)).toBeGreaterThan(calculateBMR('male', 80, 180, 30));
  });
});

describe('activity level tables', () => {
  it('defines a multiplier and a label for every level, in ascending order', () => {
    const levels = Object.keys(ACTIVITY_MULTIPLIERS);
    expect(levels).toEqual(['sedentary', 'light', 'moderate', 'active', 'very_active']);
    levels.forEach((l) => expect(ACTIVITY_LABELS[l as keyof typeof ACTIVITY_LABELS]).toBeTruthy());

    const values = levels.map((l) => ACTIVITY_MULTIPLIERS[l as keyof typeof ACTIVITY_MULTIPLIERS]);
    const sorted = [...values].sort((a, b) => a - b);
    expect(values).toEqual(sorted);
  });

  it('scales BMR by the chosen multiplier', () => {
    expect(calculateTDEE(2000, 'sedentary')).toBe(2400);
    expect(calculateTDEE(2000, 'very_active')).toBe(3800);
  });
});

describe('calorieAdjustmentForGoal', () => {
  it('is zero for maintain regardless of rate', () => {
    expect(calorieAdjustmentForGoal('maintain', 0.5)).toBe(0);
    expect(calorieAdjustmentForGoal('maintain', 0)).toBe(0);
  });

  it('uses 7700 kcal per kg spread across the week', () => {
    // 0.5 kg/week -> 3850 kcal/week -> 550 kcal/day
    expect(calorieAdjustmentForGoal('lose', 0.5)).toBe(-550);
    expect(calorieAdjustmentForGoal('gain', 0.5)).toBe(550);
  });

  it('is signed correctly: deficit to lose, surplus to gain', () => {
    expect(calorieAdjustmentForGoal('lose', 0.25)).toBeLessThan(0);
    expect(calorieAdjustmentForGoal('gain', 0.25)).toBeGreaterThan(0);
  });
});

describe('calculateCalorieGoal', () => {
  it('applies the deficit on top of TDEE and rounds to a whole number', () => {
    const goal = calculateCalorieGoal('male', 80, 180, 30, 'moderate', 'lose', 0.5);
    // BMR 1780 * 1.55 = 2759 ; minus 550 = 2209
    expect(goal).toBe(2209);
    expect(Number.isInteger(goal)).toBe(true);
  });

  it('never recommends below the safety floor even at an aggressive rate', () => {
    // A small, older, sedentary person losing 1.5 kg/week would otherwise
    // compute a dangerously low target.
    const female = calculateCalorieGoal('female', 45, 150, 65, 'sedentary', 'lose', 1.5);
    expect(female).toBe(1200);

    const male = calculateCalorieGoal('male', 50, 155, 70, 'sedentary', 'lose', 1.5);
    expect(male).toBe(1500);
  });

  it('is higher for gain than maintain, and maintain than lose', () => {
    const args = ['male', 80, 180, 30, 'moderate'] as const;
    const lose = calculateCalorieGoal(...args, 'lose', 0.5);
    const maintain = calculateCalorieGoal(...args, 'maintain', 0);
    const gain = calculateCalorieGoal(...args, 'gain', 0.5);
    expect(lose).toBeLessThan(maintain);
    expect(maintain).toBeLessThan(gain);
  });
});

describe('calculateMacroGoals', () => {
  it('sets protein per kg according to the goal', () => {
    expect(calculateMacroGoals(2200, 80, 'lose').proteinG).toBe(160); // 2.0/kg
    expect(calculateMacroGoals(2200, 80, 'gain').proteinG).toBe(144); // 1.8/kg
    expect(calculateMacroGoals(2200, 80, 'maintain').proteinG).toBe(128); // 1.6/kg
  });

  it('allocates 28% of calories to fat', () => {
    const { fatG } = calculateMacroGoals(2000, 70, 'maintain');
    expect(fatG).toBe(Math.round((2000 * 0.28) / 9)); // 62
  });

  it('produces macros that add back up to roughly the calorie goal', () => {
    const calorieGoal = 2200;
    const { proteinG, carbG, fatG } = calculateMacroGoals(calorieGoal, 80, 'maintain');
    const reconstructed = proteinG * 4 + carbG * 4 + fatG * 9;
    // Only rounding to whole grams should separate these.
    expect(Math.abs(reconstructed - calorieGoal)).toBeLessThanOrEqual(10);
  });

  it('never returns negative carbs when protein and fat already exceed the budget', () => {
    // Very low calorie target with a heavy person: protein alone outruns it.
    const { carbG } = calculateMacroGoals(1200, 120, 'lose');
    expect(carbG).toBeGreaterThanOrEqual(0);
  });
});

describe('calculateWaterGoalMl', () => {
  it('uses ~35 ml/kg rounded to the nearest 50 ml', () => {
    expect(calculateWaterGoalMl(70)).toBe(2450); // 2450 exactly
    expect(calculateWaterGoalMl(80)).toBe(2800);
  });

  it('always lands on a 50 ml boundary', () => {
    for (let kg = 40; kg <= 140; kg += 1) {
      expect(calculateWaterGoalMl(kg) % 50).toBe(0);
    }
  });
});

describe('caloriesBurned', () => {
  it('is MET x kg x hours, rounded', () => {
    // 8 MET, 70 kg, 30 min -> 8 * 70 * 0.5 = 280
    expect(caloriesBurned(8, 70, 30)).toBe(280);
  });

  it('scales linearly with duration', () => {
    expect(caloriesBurned(6, 80, 60)).toBe(caloriesBurned(6, 80, 30) * 2);
  });

  it('returns 0 for a zero-length session rather than NaN', () => {
    expect(caloriesBurned(8, 70, 0)).toBe(0);
  });
});

describe('unit conversions', () => {
  it('round-trips kg <-> lb', () => {
    expect(lbToKg(kgToLb(72.5))).toBeCloseTo(72.5, 6);
  });

  it('converts known reference values', () => {
    expect(kgToLb(100)).toBeCloseTo(220.462, 3);
    expect(ftInToCm(5, 10)).toBeCloseTo(177.8, 1);
  });

  it('round-trips cm <-> ft/in within rounding tolerance', () => {
    const { ft, inch } = cmToFtIn(180);
    expect(ft).toBe(5);
    expect(inch).toBe(11);
    expect(ftInToCm(ft, inch)).toBeCloseTo(180, 0);
  });
});

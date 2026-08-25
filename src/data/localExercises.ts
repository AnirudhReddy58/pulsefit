import { Exercise } from '../types';

// Guaranteed offline fallback library: a curated set of beginner-friendly
// exercises with clear step-by-step instructions, used instantly on first
// launch and whenever the live wger sync hasn't completed / has no network.
// These are merged with (and superseded by) live wger data when available.
function ex(
  id: string,
  name: string,
  categoryName: string,
  muscleNames: string[],
  equipmentNames: string[],
  met: number,
  steps: string[]
): Exercise {
  return {
    id: `local:${id}`,
    name,
    categoryId: null,
    categoryName,
    muscleNames,
    secondaryMuscleNames: [],
    equipmentNames,
    description: steps.map((s, i) => `${i + 1}. ${s}`).join('\n'),
    images: [],
    videos: [],
    met,
    source: 'local',
  };
}

export const LOCAL_EXERCISES: Exercise[] = [
  ex('bodyweight-squat', 'Bodyweight Squat', 'Legs', ['Quadriceps', 'Glutes'], ['None (bodyweight)'], 5, [
    'Stand with feet shoulder-width apart, toes slightly turned out.',
    'Keep your chest up and brace your core.',
    'Bend your knees and push your hips back as if sitting into a chair.',
    'Lower until thighs are roughly parallel to the floor.',
    'Push through your heels to stand back up.',
  ]),
  ex('push-up', 'Push-Up', 'Chest', ['Chest', 'Triceps', 'Shoulders'], ['None (bodyweight)'], 4, [
    'Start in a plank position, hands slightly wider than shoulders.',
    'Keep your body in a straight line from head to heels.',
    'Lower your chest toward the floor by bending your elbows.',
    'Push back up to the starting position without sagging your hips.',
    "Beginner tip: drop to your knees if a full push-up is too hard.",
  ]),
  ex('plank', 'Plank', 'Abs', ['Core', 'Abs'], ['None (bodyweight)'], 3, [
    'Rest on forearms and toes, elbows under shoulders.',
    'Keep your body in a straight line — don’t let hips sag or pike up.',
    'Squeeze your core and glutes.',
    'Hold, breathing steadily, for the target time.',
  ]),
  ex('glute-bridge', 'Glute Bridge', 'Legs', ['Glutes', 'Hamstrings'], ['None (bodyweight)'], 3.5, [
    'Lie on your back, knees bent, feet flat on the floor hip-width apart.',
    'Press through your heels and squeeze your glutes to lift your hips.',
    'Form a straight line from shoulders to knees at the top.',
    'Lower with control and repeat.',
  ]),
  ex('lunge', 'Forward Lunge', 'Legs', ['Quadriceps', 'Glutes'], ['None (bodyweight)'], 5, [
    'Stand tall, then step forward with one leg.',
    'Lower your hips until both knees are bent about 90 degrees.',
    'Keep your front knee above your ankle, not past your toes.',
    'Push through your front heel to return to standing.',
    'Alternate legs.',
  ]),
  ex('mountain-climber', 'Mountain Climbers', 'Cardio', ['Core', 'Legs'], ['None (bodyweight)'], 8, [
    'Start in a high plank position.',
    'Drive one knee toward your chest, then quickly switch legs.',
    'Keep your hips low and core braced throughout.',
    'Continue at a brisk, controlled pace.',
  ]),
  ex('jumping-jacks', 'Jumping Jacks', 'Cardio', ['Full Body'], ['None (bodyweight)'], 8, [
    'Stand with feet together, arms at your sides.',
    'Jump while spreading your legs and raising your arms overhead.',
    'Jump back to the starting position.',
    'Repeat at a steady rhythm.',
  ]),
  ex('burpee', 'Burpee', 'Cardio', ['Full Body'], ['None (bodyweight)'], 10, [
    'Start standing, then squat down and place your hands on the floor.',
    'Kick your feet back into a plank position.',
    'Perform a push-up (optional for beginners).',
    'Jump your feet back to your hands.',
    'Explosively jump up with arms overhead.',
  ]),
  ex('dumbbell-goblet-squat', 'Dumbbell Goblet Squat', 'Legs', ['Quadriceps', 'Glutes'], ['Dumbbell'], 5.5, [
    'Hold a dumbbell vertically against your chest with both hands.',
    'Stand with feet shoulder-width apart.',
    'Squat down, keeping your chest up and elbows inside your knees.',
    'Drive through your heels to stand back up.',
  ]),
  ex('dumbbell-row', 'Dumbbell Row', 'Back', ['Lats', 'Upper Back'], ['Dumbbell', 'Bench'], 4.5, [
    'Place one knee and hand on a bench, other foot on the floor.',
    'Hold a dumbbell in your free hand, arm extended.',
    'Pull the dumbbell up toward your hip, squeezing your shoulder blade.',
    'Lower with control and repeat, then switch sides.',
  ]),
  ex('dumbbell-shoulder-press', 'Dumbbell Shoulder Press', 'Shoulders', ['Shoulders', 'Triceps'], ['Dumbbell'], 4.5, [
    'Sit or stand holding a dumbbell in each hand at shoulder height.',
    'Press the dumbbells overhead until arms are extended.',
    'Lower back to shoulder height with control.',
    'Keep your core braced and avoid arching your lower back.',
  ]),
  ex('dumbbell-bicep-curl', 'Dumbbell Bicep Curl', 'Arms', ['Biceps'], ['Dumbbell'], 3.5, [
    'Stand holding a dumbbell in each hand, arms extended, palms forward.',
    'Curl the weights up toward your shoulders.',
    'Squeeze your biceps at the top.',
    'Lower slowly back to the start.',
  ]),
  ex('dumbbell-tricep-extension', 'Overhead Dumbbell Triceps Extension', 'Arms', ['Triceps'], ['Dumbbell'], 3.5, [
    'Hold one dumbbell with both hands overhead, arms extended.',
    'Lower the dumbbell behind your head by bending your elbows.',
    'Keep your upper arms still, close to your ears.',
    'Extend back up to the starting position.',
  ]),
  ex('deadlift', 'Dumbbell Romanian Deadlift', 'Legs', ['Hamstrings', 'Glutes'], ['Dumbbell'], 5, [
    'Hold dumbbells in front of your thighs, feet hip-width apart.',
    'Hinge at your hips, pushing them back, keeping a slight knee bend.',
    'Lower the weights along your legs until you feel a hamstring stretch.',
    'Drive your hips forward to return to standing.',
  ]),
  ex('bench-press', 'Barbell Bench Press', 'Chest', ['Chest', 'Triceps', 'Shoulders'], ['Barbell', 'Bench'], 5, [
    'Lie on a bench, feet flat on the floor, grip the bar slightly wider than shoulders.',
    'Unrack the bar and lower it to your mid-chest with control.',
    'Press the bar back up until your arms are extended.',
    'Keep your shoulder blades pulled back throughout.',
  ]),
  ex('barbell-squat', 'Barbell Back Squat', 'Legs', ['Quadriceps', 'Glutes'], ['Barbell', 'Squat Rack'], 6, [
    'Rest the bar on your upper back, feet shoulder-width apart.',
    'Brace your core and unrack the bar.',
    'Squat down until thighs are at least parallel to the floor.',
    'Drive through your heels to stand back up.',
  ]),
  ex('barbell-deadlift', 'Barbell Deadlift', 'Back', ['Hamstrings', 'Glutes', 'Lower Back'], ['Barbell'], 6, [
    'Stand with feet hip-width apart, bar over mid-foot.',
    'Hinge down and grip the bar just outside your knees.',
    'Keep your back flat, chest up, and drive through your legs to lift.',
    'Stand tall, then lower the bar back down with control.',
  ]),
  ex('lat-pulldown', 'Lat Pulldown', 'Back', ['Lats'], ['Cable Machine'], 4.5, [
    'Sit at the machine and grip the bar wider than shoulder-width.',
    'Pull the bar down to your upper chest, squeezing your shoulder blades.',
    'Control the bar back up to full arm extension.',
  ]),
  ex('leg-press', 'Leg Press', 'Legs', ['Quadriceps', 'Glutes'], ['Machine'], 5, [
    'Sit in the machine with feet shoulder-width on the platform.',
    'Release the safety and lower the platform until knees are ~90 degrees.',
    'Press through your heels to extend your legs without locking your knees.',
  ]),
  ex('plank-side', 'Side Plank', 'Abs', ['Obliques', 'Core'], ['None (bodyweight)'], 3, [
    'Lie on your side, prop yourself up on one forearm.',
    'Stack your feet and lift your hips so your body forms a straight line.',
    'Hold, keeping your hips lifted, then switch sides.',
  ]),
  ex('russian-twist', 'Russian Twist', 'Abs', ['Obliques', 'Core'], ['None (bodyweight)'], 4, [
    'Sit with knees bent, lean back slightly, lift feet off the floor if able.',
    'Clasp your hands together in front of your chest.',
    'Rotate your torso to tap the floor on each side alternately.',
  ]),
  ex('calf-raise', 'Standing Calf Raise', 'Calves', ['Calves'], ['None (bodyweight)'], 3, [
    'Stand tall, feet hip-width apart, near a wall for balance if needed.',
    'Rise up onto the balls of your feet as high as possible.',
    'Pause briefly, then lower your heels back down slowly.',
  ]),
  ex('jump-rope', 'Jump Rope', 'Cardio', ['Full Body', 'Calves'], ['Jump Rope'], 10, [
    'Hold the rope handles with a relaxed grip, elbows close to your body.',
    'Swing the rope using your wrists, not your whole arms.',
    'Jump just high enough to clear the rope, landing softly on the balls of your feet.',
  ]),
  ex('bicycle-crunch', 'Bicycle Crunch', 'Abs', ['Abs', 'Obliques'], ['None (bodyweight)'], 4, [
    'Lie on your back, hands behind your head, knees bent to 90 degrees.',
    'Bring one elbow toward the opposite knee while extending the other leg.',
    'Alternate sides in a smooth pedaling motion.',
  ]),
  ex('walking', 'Brisk Walking', 'Cardio', ['Full Body'], ['None (bodyweight)'], 4, [
    'Walk at a pace that raises your heart rate but still lets you talk.',
    'Keep a tall posture and swing your arms naturally.',
    'Great low-impact cardio option for beginners and recovery days.',
  ]),
  ex('running', 'Running (moderate pace)', 'Cardio', ['Legs', 'Full Body'], ['None (bodyweight)'], 9.8, [
    'Warm up with a 5 minute walk or light jog.',
    'Run at a steady, conversational pace.',
    'Land midfoot and keep your posture upright.',
    'Cool down by slowing to a walk for the last few minutes.',
  ]),
  ex('cycling', 'Cycling (moderate)', 'Cardio', ['Legs'], ['Bicycle'], 7.5, [
    'Adjust seat height so your knee has a slight bend at full extension.',
    'Maintain a steady cadence at a moderate resistance.',
    'Keep your core engaged and back relaxed.',
  ]),
  ex('cat-cow-stretch', 'Cat-Cow Stretch', 'Stretching / Mobility', ['Spine', 'Core'], ['None (bodyweight)'], 2.5, [
    'Start on hands and knees, wrists under shoulders, knees under hips.',
    'Inhale, drop your belly, lift your chest and tailbone (cow).',
    'Exhale, round your spine, tuck your chin and pelvis (cat).',
    'Flow slowly between the two positions.',
  ]),
  ex('hamstring-stretch', 'Standing Hamstring Stretch', 'Stretching / Mobility', ['Hamstrings'], ['None (bodyweight)'], 2.3, [
    'Stand tall, extend one leg forward with heel on the floor, toes up.',
    'Hinge at your hips and lean forward slightly, keeping your back flat.',
    'Hold the stretch, feeling it in the back of your thigh, then switch legs.',
  ]),
];

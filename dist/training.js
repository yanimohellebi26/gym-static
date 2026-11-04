// Training presentation and preferences, shared by the web and native shells.
export function exerciseRestSeconds(exerciseId, settings) {
  return settings.exerciseRest?.[exerciseId] ?? (settings.autoRest ? settings.restSeconds : 0);
}

export function workoutRecap(session, history) {
  const exercises = session.exercises.map(e => ({...e, sets: e.sets.filter(s => s.completed)})).filter(e => e.sets.length);
  const sets = exercises.flatMap(e => e.sets);
  const earlier = history.filter(s => s.id !== session.id && s.startedAt < session.startedAt);
  const records = [];
  for (const entry of exercises) {
    const previous = earlier.flatMap(s => s.exercises.filter(e => e.exerciseId === entry.exerciseId).flatMap(e => e.sets.filter(v => v.completed)));
    if (!previous.length) continue; // A first performance is a reference, not an improvement.
    const weight = Math.max(...entry.sets.map(s => s.weight));
    const previousWeight = Math.max(...previous.map(s => s.weight));
    if (weight > previousWeight) records.push({exerciseId: entry.exerciseId, kind: 'weight', value: weight, previous: previousWeight});
    else if (weight === 0 && previousWeight === 0) {
      const reps = Math.max(...entry.sets.map(s => s.reps));
      const previousReps = Math.max(...previous.map(s => s.reps));
      if (reps > previousReps) records.push({exerciseId: entry.exerciseId, kind: 'reps', value: reps, previous: previousReps});
    }
  }
  return {exercises: exercises.length, sets: sets.length, reps: sets.reduce((n,s) => n + s.reps, 0), records,
    seconds: Math.max(0, Math.floor((Date.parse(session.endedAt) - Date.parse(session.startedAt)) / 1000))};
}

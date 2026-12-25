import {L} from './i18n.js';
// Presentation data derived from the notebook; no additional persisted state.
export function weekActivity(sessions, date) {
  const current = new Date(`${date}T12:00:00`);
  const monday = new Date(current);
  monday.setDate(current.getDate() - (current.getDay() + 6) % 7);
  return Array.from({length: 7}, (_, index) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + index);
    const key = `${day.getFullYear()}-${String(day.getMonth()+1).padStart(2,'0')}-${String(day.getDate()).padStart(2,'0')}`;
    return {date: key, day: day.getDate(), label: L('LMMJVSD','MTWTFSS')[index], today: key === date, sessions: sessions.filter(s => s.date === key)};
  });
}

export function nextRoutine(program, sessions) {
  if (!program?.routines?.length) return null;
  const recent = [...sessions].sort((a,b) => b.date.localeCompare(a.date) || b.startedAt.localeCompare(a.startedAt));
  const last = recent.find(s => program.routines.some(r => r.name === s.name));
  const index = last ? program.routines.findIndex(r => r.name === last.name) : -1;
  return program.routines[(index + 1) % program.routines.length];
}

export function sessionCompletion(session) {
  const sets = session.exercises.flatMap(e => e.sets);
  const done = sets.filter(s => s.completed).length;
  return {done, total: sets.length, percent: sets.length ? Math.round(done / sets.length * 100) : 0};
}

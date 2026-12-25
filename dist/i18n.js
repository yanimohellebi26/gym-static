// Langue de l'interface : français ou anglais, d'après le navigateur, puis le choix gardé sur l'appareil.
// L('français', 'English') se lit à l'endroit où le texte s'affiche. tr() traduit les valeurs
// enregistrées en français dans le carnet et le catalogue (groupes, matériel, programmes intégrés) :
// les données restent les mêmes dans les deux langues.
const LANGUAGE_KEY='serie.langue';
function initialLanguage(){
  if(typeof document==='undefined'||typeof location==='undefined')return 'fr';
  try{
    const url=new URL(location.href),asked=url.searchParams.get('lang');
    if(asked==='fr'||asked==='en'){
      localStorage.setItem(LANGUAGE_KEY,asked);
      url.searchParams.delete('lang');history.replaceState(history.state,'',url);
      return asked;
    }
    const saved=localStorage.getItem(LANGUAGE_KEY);
    if(saved==='fr'||saved==='en')return saved;
  }catch{}
  return /^fr\b/i.test(globalThis.navigator?.languages?.[0]||globalThis.navigator?.language||'')?'fr':'en';
}
export const lang=initialLanguage();
export const L=(fr,en)=>lang==='en'?en:fr;
export const locale=lang==='fr'?'fr-FR':/^en\b/i.test(globalThis.navigator?.language||'')?navigator.language:'en-GB';
export function setLanguage(next){
  if(next===lang||!['fr','en'].includes(next))return;
  try{localStorage.setItem(LANGUAGE_KEY,next);}catch{}
  location.reload();
}
export const languageSwitch=()=>`<span class="langues" role="group" aria-label="${L('Langue','Language')}">${[['fr','Français'],['en','English']].map(([id,name])=>`<button type="button" data-action="language" data-language="${id}" lang="${id}" aria-pressed="${id===lang}" aria-label="${id.toUpperCase()}, ${name}">${id.toUpperCase()}</button>`).join('')}</span>`;

const TERMS={
  // Groupes, matériel, muscles
  Tous:'All',Pectoraux:'Chest',Dos:'Back',Jambes:'Legs','Épaules':'Shoulders',Bras:'Arms','Compléments':'Core & other',
  Barre:'Barbell','Haltères':'Dumbbells',Poulie:'Cable','Poids du corps':'Bodyweight',
  'Grand dorsal':'Lats','Haut du dos':'Upper back','Fessiers':'Glutes','Ischio-jambiers':'Hamstrings','Arrière des épaules':'Rear delts',
  'Avant-bras':'Forearms','Bas du dos':'Lower back',Mollets:'Calves',Abdominaux:'Abs','Fléchisseurs de hanche':'Hip flexors','Trapèzes':'Traps',
  Adducteurs:'Adductors',Abducteurs:'Abductors',Cou:'Neck',
  // Légendes des photos
  'Bras tendus':'Arms straight','Barre vers la poitrine':'Bar at the chest','Position basse':'Bottom position','Bras réunis':'Arms together',
  'Bras écartés':'Arms apart','Poitrine près du sol':'Chest near the floor','Bras allongés':'Arms extended','Barre devant la poitrine':'Bar in front of the chest',
  'Poignée vers le ventre':'Handle at the stomach','Barre vers le buste':'Bar at the torso','Bras allongé':'Arm extended','Coude vers l’arrière':'Elbow back',
  'Position suspendue':'Hanging','Position haute':'Top position','Position debout':'Standing','Jambes allongées':'Legs extended','Jambes fléchies':'Legs bent',
  'Pas vers l’avant':'Step forward','Genoux fléchis':'Knees bent','Genoux fléchies':'Knees bent','Haltères aux épaules':'Dumbbells at the shoulders',
  'Barre aux épaules':'Bar at the shoulders','Barre au-dessus de la tête':'Bar overhead','Bras près du corps':'Arms by your sides',
  'Bras levés sur les côtés':'Arms raised to the sides','Bras près des cuisses':'Arms by the thighs','Un bras levé devant soi':'One arm raised in front',
  'Bras sous le buste':'Arms under the torso','Bras ouverts sur les côtés':'Arms open to the sides','Coudes fléchis':'Elbows bent',
  'Bras droit fléchi':'Right arm bent','Bras gauche fléchi':'Left arm bent','Hanches en arrière':'Hips back','Bassin abaissé':'Hips down','Bassin relevé':'Hips up',
  'Talons abaissés':'Heels down','Talons relevés':'Heels up','Dos en appui':'Back flat','Épaules décollées':'Shoulders off the floor',
  'Jambes abaissées':'Legs down','Jambes relevées':'Legs up','Position de départ':'Start position',Mouvement:'Movement','Départ':'Start','Arrivée':'End',
  // Programmes intégrés
  'Ma séance':'My workout','Séance partagée':'Shared workout','Programme partagé':'Shared program','Partagé':'Shared','Personnalisé':'Custom','Mon programme personnalisé':'My own program','Mon programme':'My program','Séance importée via code de partage.':'Workout imported with a share code.',
  'Séance 1 — Haut du corps':'Workout 1 — Upper body','Séance 2 — Bas du corps':'Workout 2 — Lower body',
  '3 à 6 séances / sem.':'3 to 6 workouts a week','3 séances / sem.':'3 workouts a week','4 séances / sem.':'4 workouts a week',
  'Tous niveaux':'All levels','Débutant & Intermédiaire':'Beginner to intermediate','Intermédiaire':'Intermediate','Intermédiaire & Avancé':'Intermediate to advanced',
  'Le grand classique : une séance poussée (Pectoraux, Épaules, Triceps), une séance tirage (Dos, Biceps) et une séance Bas du corps.':'The classic split: a push workout (chest, shoulders, triceps), a pull workout (back, biceps) and a leg workout.',
  'Push — Pectoraux, Épaules & Triceps':'Push — Chest, shoulders & triceps','Pull — Dos & Biceps':'Pull — Back & biceps','Legs — Jambes, Fessiers & Mollets':'Legs — Quads, glutes & calves',
  'Full Body — Corps Complet':'Full Body','Travaille l’ensemble du corps à chaque séance avec les mouvements polyarticulaires fondamentaux. Idéal sur 3 jours (ex: Lundi, Mercredi, Vendredi).':'Trains the whole body in every workout with the basic compound lifts. Works well over 3 days, for example Monday, Wednesday and Friday.',
  'Full Body — Séance A':'Full Body — Workout A','Full Body — Séance B':'Full Body — Workout B','Full Body — Séance C':'Full Body — Workout C',
  'Upper / Lower — Haut & Bas du corps':'Upper / Lower','Deux séances Haut du corps et deux séances Bas du corps par semaine pour un équilibre optimal entre fréquence et récupération.':'Two upper-body and two lower-body workouts a week, with rest days in between.',
  'Haut du corps A (Force & Base)':'Upper body A (strength)','Bas du corps A (Dominante Quadriceps)':'Lower body A (quads)','Haut du corps B (Volume & Hypertrophie)':'Upper body B (volume)','Bas du corps B (Ischios & Fessiers)':'Lower body B (hamstrings & glutes)',
  'Split 4 Jours — Musculation Classique':'4-Day Split','Chaque séance cible un groupe musculaire précis avec un volume dédié pour travailler chaque muscle sous tous les angles.':'Each workout focuses on one or two muscle groups.',
  'Jour 1 — Pectoraux & Triceps':'Day 1 — Chest & triceps','Jour 2 — Dos & Biceps':'Day 2 — Back & biceps','Jour 3 — Jambes & Mollets':'Day 3 — Legs & calves','Jour 4 — Épaules & Abdominaux':'Day 4 — Shoulders & abs',
  'Focus Fessiers & Bas du Corps':'Glutes & Lower Body','Programme orienté galbe du bas du corps (Fessiers, Ischio-jambiers, Quadriceps) avec une séance dédiée à la tonicité du haut du corps.':'Focuses on glutes, hamstrings and quads, with one upper-body workout.',
  'Séance 1 — Fessiers & Ischio-jambiers':'Workout 1 — Glutes & hamstrings','Séance 2 — Haut du corps & Posture':'Workout 2 — Upper body & posture','Séance 3 — Quadriceps & Fessiers':'Workout 3 — Quads & glutes',
  // Salles
  'Machines convergentes à disques Hammer Strength, postes guidés Gym80 / Life Fitness, poulies vis-à-vis et zone poids libres complète.':'Hammer Strength plate-loaded machines, Gym80 and Life Fitness stations, cable crossover and a full free-weight area.',
  'Parc complet Technogym Pure Strength (à disques) et Selection Pro (guidé), stations poulies Technogym et racks olympiques.':'Technogym Pure Strength (plate-loaded) and Selection Pro machines, Technogym cable stations and Olympic racks.',
  'Parc Matrix · Smith Machine · Poulies':'Matrix · Smith machine · Cables','Machines guidées Matrix (gammes Ultra & Versa), tours multipoulies Matrix, barres guidées Smith Machine et zone haltères.':'Matrix machines (Ultra and Versa), Matrix cable towers, Smith machines and a dumbbell area.',
  'À la maison (Haltères & Banc)':'At home (dumbbells & bench)','Haltères & Poids du corps · Sans machine':'Dumbbells & bodyweight · No machines','Entraînement à domicile avec haltères et poids du corps : toutes les machines et poulies des programmes sont remplacées par leurs équivalents libres.':'Home training with dumbbells and bodyweight: every machine and cable exercise in the programs is swapped for a free-weight one.',
  'À la maison (Sans matériel)':'At home (no equipment)','100 % Poids du corps':'Bodyweight only','Séances à la maison sans machines ni haltères : exercices adaptés uniquement au poids du corps.':'Home workouts with no machines or dumbbells: bodyweight exercises only.',
  'Presse à cuisses 45° Hammer Strength':'Hammer Strength 45° Leg Press','Leg Curl assis Life Fitness':'Life Fitness Seated Leg Curl','Leg Curl couché Hammer Strength':'Hammer Strength Lying Leg Curl',
  'Rear Delt / Oiseau machine Life Fitness':'Life Fitness Rear Delt','Tirage vertical poulie Life Fitness':'Life Fitness Lat Pulldown','Rowing poulie basse Life Fitness':'Life Fitness Low Row','Poulie vis-à-vis Life Fitness':'Life Fitness Cable Crossover',
  'Extension triceps poulie haute':'High-pulley Triceps Pushdown','Pupitre à biceps Hammer Strength':'Hammer Strength Preacher Curl','Machine Dips convergente Hammer Strength':'Hammer Strength Dip Machine','Machine Abducteurs fessiers Gym80':'Gym80 Hip Abductor','Machine Mollets debout Gym80':'Gym80 Standing Calf Raise',
  'Presse à cuisses Technogym Pure Strength':'Technogym Pure Strength Leg Press','Double Poulie Technogym Cable Station':'Technogym Cable Station','Face Pull poulie Technogym':'Technogym Cable Face Pull','Poulie haute Technogym — Triceps corde':'Technogym High Pulley, rope','Matrix Seated Row poulie':'Matrix Seated Cable Row',
  'Matrix Rear Delt inversé':'Matrix Rear Delt','Smith Machine Matrix — Squat guidé':'Matrix Smith Machine, squat','Smith Machine Matrix — Développé guidé':'Matrix Smith Machine, bench press','Smith Machine Matrix — Hip Thrust':'Matrix Smith Machine, hip thrust',
  'Tour multipoulies Matrix Cable Crossover':'Matrix Cable Crossover','Poulie Matrix — Extension triceps corde':'Matrix Cable, rope pushdown','Mollets sur Matrix Leg Press':'Calf press on the Matrix Leg Press',
  // Sources
  'Exercice personnalisé (IA)':'Custom exercise (AI)','Exercice personnalisé':'Custom exercise'
};
export const tr=text=>lang==='en'?TERMS[text]??text:text;

// Nom et consignes d'un exercice en anglais. Le nom français reste cherchable ; groupe, matériel et
// muscles gardent leur valeur française, traduite à l'affichage par tr().
export function localizeCatalog(catalog,english){
  if(lang!=='en')return catalog;
  return catalog.map(ex=>({...ex,name:ex.englishName||ex.name,frenchName:ex.name,steps:english?.steps?.[ex.id]||ex.steps,tip:english?.tips?.[ex.tip]||ex.tip}));
}

// Textes déjà présents dans index.html.
export function translatePage(){
  document.documentElement.lang=lang;
  document.querySelectorAll('[data-en]').forEach(el=>{if(lang==='en')el.textContent=el.dataset.en;});
  document.querySelectorAll('[data-en-label]').forEach(el=>{if(lang==='en')el.setAttribute('aria-label',el.dataset.enLabel);});
  document.querySelectorAll('[data-language-switch]').forEach(el=>{el.innerHTML=languageSwitch();});
  if(lang==='en'){
    const title=document.documentElement.dataset.enTitle;if(title)document.title=title;
    document.querySelector('link[rel=manifest]')?.setAttribute('href','./manifest.en.webmanifest');
  }
}

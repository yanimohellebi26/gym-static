// Consignes anglaises du catalogue : texte d'origine de Free Exercise DB (The Unlicense), conseils traduits ici.
//   node scripts/prepare-english.mjs [chemin de exercises.json déjà téléchargé]
import fs from 'node:fs/promises';
const SOURCE='https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
const read=async()=>process.argv[2]?JSON.parse(await fs.readFile(process.argv[2],'utf8')):(await fetch(SOURCE,{signal:AbortSignal.timeout(45000)})).json();

const TIPS={
  'Garde les épaules en appui sur le banc et les poignets dans le prolongement des avant-bras.':'Keep your shoulders on the bench and your wrists in line with your forearms.',
  'Saisis la charge d’un seul haltère ; conserve la même convention à chaque séance.':'Log the weight of one dumbbell, and do it the same way every time.',
  'Garde l’inclinaison du banc identique pour comparer tes séances.':'Keep the bench at the same angle so you can compare workouts.',
  'Garde l’angle des coudes presque constant et arrête la descente dans une amplitude confortable.':'Keep your elbow angle almost constant and stop lowering while it still feels comfortable.',
  'Fais monter et descendre le buste et le bassin ensemble.':'Move your chest and hips up and down together.',
  'La barre passe devant le visage ; évite de transformer le mouvement en balancement du buste.':'The bar passes in front of your face. Don’t turn it into a swing of the torso.',
  'Garde les épaules loin des oreilles et limite les allers-retours du torse.':'Keep your shoulders away from your ears and your torso still.',
  'Conserve la même inclinaison du buste pendant toute la série.':'Keep your torso at the same angle for the whole set.',
  'Note les répétitions par côté et garde le bassin face au sol.':'Log reps per side and keep your hips square to the floor.',
  'Évite de prendre de l’élan avec les jambes ; conserve une descente maîtrisée.':'Don’t swing your legs, and lower yourself under control.',
  'Les genoux suivent la direction des pieds ; choisis une profondeur que tu contrôles.':'Your knees follow the direction of your feet. Go only as deep as you can control.',
  'Conserve toute la plante des pieds sur le plateau.':'Keep your whole foot on the platform.',
  'Compte les répétitions par jambe et garde un écart latéral suffisant pour l’équilibre.':'Count reps per leg and keep your feet far enough apart to stay balanced.',
  'Utilise les poignées pour stabiliser le buste, sans soulever les hanches.':'Use the handles to steady your torso, without lifting your hips.',
  'Garde le bassin sur le coussin pendant toute la répétition.':'Keep your hips on the pad for the whole rep.',
  'Garde le dos en appui et évite d’accentuer la cambrure pour finir la répétition.':'Keep your back supported and don’t arch more to finish the rep.',
  'Garde les jambes stables et ne donne pas d’impulsion avec les genoux.':'Keep your legs still and don’t push off with your knees.',
  'Garde le buste immobile et évite de hausser les épaules.':'Keep your torso still and don’t shrug.',
  'Note les répétitions par bras et garde le bassin immobile.':'Log reps per arm and keep your hips still.',
  'Garde le cou dans le prolongement du dos et évite de balancer le torse.':'Keep your neck in line with your back and don’t swing your torso.',
  'Garde les coudes près du buste sans donner d’élan avec le dos.':'Keep your elbows close to your body and don’t use your back for momentum.',
  'Compte les répétitions par bras et conserve les coudes près du buste.':'Count reps per arm and keep your elbows close to your body.',
  'Les pouces restent dirigés vers le haut ; garde les poignets droits.':'Thumbs stay up. Keep your wrists straight.',
  'Garde les épaules stables et évite de pousser avec tout le poids du corps.':'Keep your shoulders steady and don’t push with your whole body weight.',
  'Garde le haut des bras stable et choisis une charge que tu maîtrises à la descente.':'Keep your upper arms still and pick a weight you can control on the way down.',
  'Descends seulement tant que tu gardes le contrôle du dos ; le mouvement vient des hanches.':'Go down only as far as you can control your back. The movement comes from the hips.',
  'Termine en contractant les fessiers, sans chercher à cambrer davantage.':'Finish by squeezing your glutes, without arching further.',
  'Marque le haut du mouvement et évite de rebondir en bas.':'Pause at the top and don’t bounce at the bottom.',
  'Le mouvement reste court : les mains accompagnent la tête sans tirer sur la nuque.':'It’s a short movement: your hands support your head without pulling on your neck.',
  'Évite de lancer les jambes et limite la descente si le dos se creuse.':'Don’t swing your legs, and stop lowering if your back starts to arch.',
  'Inscris 0 kg pour un exercice au poids du corps, ou indique uniquement le lest ajouté si tu utilises une ceinture ou un gilet.':'Log 0 kg for a bodyweight exercise, or only the added weight if you use a belt or a vest.',
  'Garde le dos ou le buste bien calé contre le support de la machine et note le numéro de réglage du siège dans tes notes de séance.':'Keep your back or chest against the pad, and write the seat setting in your workout notes.',
  'Indique la charge d’un seul haltère dans ton carnet et privilégie l’amplitude complète plutôt qu’une charge excessive.':'Log the weight of one dumbbell. A full range of motion matters more than a heavy weight.',
  'Conserve une tension continue dans le câble tout au long de la série sans donner d’à-coups avec le buste.':'Keep the cable under tension for the whole set, without jerking your torso.',
  'Vérifie l’équilibre de la barre et garde tes poignets et ton dos solidement gainés sur chaque répétition.':'Check that the bar is balanced, and keep your wrists and back braced on every rep.'
};
// Aucune consigne dans la source pour ces exercices, ou une seule ligne : on garde alors trois étapes générales.
const GENERAL=['Set up in a stable position before you start.','Do the movement under control, through the full range you can manage.','Go back slowly to the start position, then repeat.'];

const source=new Map((await read()).map(e=>[e.id,e]));
const catalog=JSON.parse(await fs.readFile('dist/data/exercises.json','utf8')),steps={},missing=[];
for(const ex of catalog){
  const lines=(source.get(ex.sourceId)?.instructions||[]).map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean);
  if(!lines.length)missing.push(ex.id);
  steps[ex.id]=lines.length?lines:GENERAL;
  if(!TIPS[ex.tip])throw new Error('Conseil sans traduction : '+ex.tip);
}
await fs.writeFile('dist/data/exercises-en.json',JSON.stringify({source:SOURCE,license:'The Unlicense',tips:TIPS,steps})+'\n');
console.log(`${catalog.length} exercices, sans consigne dans la source : ${missing.join(', ')||'aucun'}`);

// Read-only public configuration checks. No account creation or email is sent.
const projectUrl=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY;
if(!projectUrl||!key)throw new Error('SUPABASE_URL et SUPABASE_PUBLISHABLE_KEY sont requis.');
const args=process.argv.slice(2),requireGoogle=args.includes('--require-google');
const siteUrl=new URL(args.find(arg=>!arg.startsWith('--'))||'https://gym-static-kohl.vercel.app/');
if(siteUrl.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(siteUrl.hostname))throw new Error('Le site doit utiliser HTTPS.');
const fetchOptions={signal:AbortSignal.timeout(15_000)};
const settingsResponse=await fetch(new URL('/auth/v1/settings',projectUrl),{...fetchOptions,headers:{apikey:key}});
if(!settingsResponse.ok)throw new Error(`Configuration Auth inaccessible : HTTP ${settingsResponse.status}.`);
const settings=await settingsResponse.json();
let ok=settings.external?.email===true&&settings.disable_signup===false;
console.log(`Connexion par email : ${settings.external?.email?'active':'inactive'}`);
console.log(`Inscriptions : ${settings.disable_signup?'fermées':'autorisées'}`);
console.log(`Confirmation d’email : ${settings.mailer_autoconfirm?'non requise':'requise'}`);
console.log(`Connexion Google : ${settings.external?.google?'active':'inactive — configurer le fournisseur Google dans Supabase'}`);
if(requireGoogle&&!settings.external?.google)ok=false;
for(const type of ['signup','recovery']){
  // An intentionally invalid link reveals the configured return URL without
  // consuming a real confirmation token or triggering an email.
  const query=new URLSearchParams({token:'invalid-config-diagnostic',type,redirect_to:siteUrl.href});
  const response=await fetch(new URL('/auth/v1/verify?'+query,projectUrl),{redirect:'manual',signal:AbortSignal.timeout(15_000)});
  const location=response.headers.get('location');
  const target=location?new URL(location):null;
  const matches=target?.origin===siteUrl.origin&&target?.pathname===siteUrl.pathname;
  ok&&=matches;
  console.log(`Retour ${type} : ${matches?'OK':'ERREUR'} (${target?target.origin+target.pathname:'aucune redirection'})`);
}
console.log('Livraison des emails : non vérifiée par ce contrôle public ; un test SMTP distinct est nécessaire.');
if(!ok)process.exitCode=1;

# Le scanner en production

`POST /api/recognize-machine` reçoit une photo, interroge Gemini sur Vertex AI et renvoie la machine et les exercices. L'évaluation du modèle est dans [SCANNER-EVALUATION.md](SCANNER-EVALUATION.md).

## Variables Vercel

| Variable | Rôle | Sans elle |
| --- | --- | --- |
| `VERTEX_API_KEY` | clé Vertex AI, envoyée dans l'en-tête `x-goog-api-key` | le scanner répond « indisponible » |
| `VERTEX_PROJECT` | projet Google Cloud | adresse Vertex express, sans projet |
| `VERTEX_LOCATION` | région | `global` |
| `GEMINI_MODEL` | modèle | `gemini-3.5-flash`, celui de l'évaluation |
| `SCANNER_PER_HOUR` | scans par heure et par adresse IP | 10 |
| `SCANNER_PER_DAY` | scans par jour, tous visiteurs confondus (jour UTC) | 100 |
| `SCANNER_ORIGINS` | autres adresses du site autorisées, séparées par des virgules | l'adresse de production et celles que Vercel donne au déploiement |

`SCANNER_PER_DAY=0` coupe le scanner partagé. Une variable modifiée n'est prise en compte qu'au déploiement suivant.

## Ce que fait le serveur

- Il refuse les requêtes qui ne viennent pas d'une page du site et n'envoie aucun en-tête CORS.
- Il construit lui-même la liste d'exercices donnée au modèle.
- Il accepte une seule image JPEG de 1,2 Mo au plus. Le navigateur réduit la photo avant l'envoi, ce qui enlève aussi la position GPS.
- Il réessaie une fois si le modèle est saturé, puis abandonne au bout de 40 secondes.
- En cas d'erreur, il note le code, la raison et la durée. Ni la photo, ni l'adresse IP, ni la clé ne vont dans les journaux.

## Ce que les limites garantissent, et ce qu'elles ne garantissent pas

Les compteurs sont en mémoire, dans l'instance Vercel qui traite la requête.

- Ils freinent un visiteur qui insiste et un petit pic de visites, qui tombent le plus souvent sur la même instance.
- Ils repartent de zéro quand l'instance s'arrête ou qu'une nouvelle version est publiée.
- Si Vercel ouvre plusieurs instances, chacune a son propre compteur : `SCANNER_PER_DAY` peut alors être dépassé.
- L'en-tête `Origin` arrête les autres sites web, pas un script qui l'imite.

Ce n'est donc pas un plafond de dépense. Pour un plafond ferme, il faut un quota sur l'API dans Google Cloud, une règle de débit dans le pare-feu Vercel sur ce chemin, ou un compteur partagé (Redis, base de données). Une alerte de budget Google prévient, elle ne coupe rien.

## Coût

D'après les appels enregistrés pendant l'évaluation (environ 20 400 jetons en entrée et 2 900 en sortie, réflexion comprise), un scan coûte autour de 0,06 $. Cent scans par jour font environ 6 $ par jour. Vérifier le tarif en cours avant de relever les limites.

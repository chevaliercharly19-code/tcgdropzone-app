# TCG DropZone — appli Google Play / App Store

Appli hybride (Capacitor 9) : elle ouvre l'espace client de tcgdropzone.fr (plugin « DropZone App »)
et ajoute les fonctions du téléphone : notifications (Firebase), pass borne hors réseau, luminosité
maximale sur le pass, vibrations, position pour les bornes.

- Identifiant : `fr.cnedistrib.tcgdropzone` · Nom : « TCG DropZone »
- Les écrans viennent du site : une modification du site apparaît dans l'appli sans mise à jour.
- `www/offline.html` : écran affiché sans réseau (pass QR gardé sur le téléphone).
- `resources/` : icône et écran de démarrage (`npm run assets` pour régénérer).
- Compilation : GitHub Actions (`.github/workflows/build.yml`), APK de test et AAB signé pour Android,
  contrôle de compilation puis envoi TestFlight pour l'iPhone.

## Secrets GitHub attendus
| Secret | Rôle |
| --- | --- |
| `GOOGLE_SERVICES_JSON` | fichier Firebase Android |
| `GOOGLE_SERVICE_INFO_PLIST` | fichier Firebase iPhone |
| `ANDROID_UPLOAD_KEYSTORE_B64`, `ANDROID_UPLOAD_KEYSTORE_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS` | signature Google Play |
| `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`, `APPLE_TEAM_ID` | signature + envoi TestFlight |

# Compiler AI Marketing Pro en APK Android

AI Marketing Pro peut être testé sous forme de **PWA installable sur Android** ou compilé en **fichier APK installable** de deux façons.

## Méthode 1 : Générer l’APK automatiquement dans le cloud (sans installer Android Studio)
1. **Publiez** l’application depuis AI Studio et copiez son URL publique (`https://...`).
2. **Exportez** le projet vers GitHub depuis le bouton **GitHub**.
3. Dans votre dépôt GitHub, ouvrez l’onglet **Actions** → **Build Android APK** → **Run workflow**.
4. Collez votre URL publique HTTPS dans le champ `app_url`, puis lancez la compilation (environ 3 à 5 minutes).
5. Une fois terminé, téléchargez l’artefact **`ai-marketing-pro-debug-apk`**, dézippez-le et installez **`app-debug.apk`** sur votre téléphone Android.

## Méthode 2 : Compiler localement avec Android Studio
Prérequis : Node.js 20+, Java JDK 17 et Android Studio (SDK 34+).

```bash
npm install
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```

L’APK de test se trouve dans : `android/app/build/outputs/apk/debug/app-debug.apk`.
Pour la publication Google Play, ouvrez `npx cap open android` puis utilisez **Build → Generate Signed Bundle / APK**.

> Note : pour que l’application Android communique avec le backend Express et Gemini AI, déployez le serveur (`npm run build && NODE_ENV=production npm start` avec `GEMINI_API_KEY`) et renseignez son URL HTTPS dans `capacitor.config.json` (`server.url`).

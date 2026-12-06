// Correctifs des plugins après « npm install » : Android Gradle Plugin 9 refuse
// l'ancien fichier « proguard-android.txt » encore utilisé par certains plugins.
const fs = require('fs');
const path = require('path');
const roots = ['node_modules/@capacitor', 'node_modules/@capacitor-community', 'node_modules/@capacitor-firebase'];
for (const r of roots) {
  if (!fs.existsSync(r)) continue;
  for (const p of fs.readdirSync(r)) {
    const f = path.join(r, p, 'android', 'build.gradle');
    if (!fs.existsSync(f)) continue;
    const s = fs.readFileSync(f, 'utf8');
    const t = s.replace(/getDefaultProguardFile\((['"])proguard-android\.txt\1\)/g, "getDefaultProguardFile('proguard-android-optimize.txt')");
    if (t !== s) { fs.writeFileSync(f, t); console.log('corrigé :', f); }
  }
}

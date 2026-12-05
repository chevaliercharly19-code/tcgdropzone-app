// Numéro de build = numéro du passage GitHub (toujours croissant, exigé par les stores).
const fs = require('fs');
const [platform, run] = process.argv.slice(2);
const build = String(parseInt(run, 10) || 1);
const version = require('../package.json').version;
if (platform === 'android') {
  const f = 'android/app/build.gradle';
  let s = fs.readFileSync(f, 'utf8');
  s = s.replace(/versionCode \d+/, 'versionCode ' + build).replace(/versionName "[^"]*"/, 'versionName "' + version + '"');
  fs.writeFileSync(f, s);
} else {
  const f = 'ios/App/App.xcodeproj/project.pbxproj';
  let s = fs.readFileSync(f, 'utf8');
  s = s.replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, 'CURRENT_PROJECT_VERSION = ' + build + ';')
       .replace(/MARKETING_VERSION = [^;]+;/g, 'MARKETING_VERSION = ' + version + ';');
  fs.writeFileSync(f, s);
}
console.log(platform, 'version', version, 'build', build);

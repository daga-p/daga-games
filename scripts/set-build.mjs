// Sets the iOS build number in the Xcode project.
// Apple wants a higher number for every upload:  npm run build-number 2

import { readFileSync, writeFileSync } from 'node:fs';

const number = process.argv[2] || '';
if (!/^[1-9]\d*$/.test(number)) {
  console.error('Give the new build number, for example: npm run build-number 2');
  process.exit(1);
}

const file = new URL('../ios/App/App.xcodeproj/project.pbxproj', import.meta.url);
const project = readFileSync(file, 'utf8');
const setting = /CURRENT_PROJECT_VERSION = \d+;/g;

if (!setting.test(project)) {
  console.error('Could not find the build number in the Xcode project.');
  process.exit(1);
}

writeFileSync(file, project.replace(setting, `CURRENT_PROJECT_VERSION = ${number};`));
console.log(`Build number is now ${number}. Archive in Xcode to upload it.`);

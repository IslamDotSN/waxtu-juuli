const fs = require('fs');
const path = require('path');
const { withDangerousMod, withEntitlementsPlist, withPodfile, withSettingsGradle } = require('expo/config-plugins');
const withAppleTargets = require('@bacons/apple-targets/app.plugin');

/** Hors de `apps/mobile/modules` : sans ce plugin, Expo ne trouve pas le module natif. */
const MODULES = 'experimental/prayer-focus/modules';
const TARGETS = 'experimental/prayer-focus/targets';
const SHARED = `${MODULES}/aflaha-focus/ios/FocusShared.swift`;

function replaceOnce(contents, before, after) {
  if (contents.includes(after)) return contents;
  if (!contents.includes(before)) throw new Error(`Mode Rendez-vous : « ${before} » introuvable, le modèle d'Expo a changé.`);
  return contents.replace(before, after);
}

const withIosModule = (config) =>
  withPodfile(config, (mod) => {
    mod.modResults.contents = replaceOnce(
      mod.modResults.contents,
      'use_expo_modules!\n',
      `use_expo_modules!(searchPaths: [File.join(__dir__, '../${MODULES}')])\n`,
    );
    return mod;
  });

const withAndroidModule = (config) =>
  withSettingsGradle(config, (mod) => {
    mod.modResults.contents = replaceOnce(
      mod.modResults.contents,
      'expoAutolinking.useExpoModules()',
      `expoAutolinking.searchPaths = [new File(rootDir, '../${MODULES}').canonicalPath]\nexpoAutolinking.useExpoModules()`,
    );
    return mod;
  });

const withFamilyControls = (config) =>
  withEntitlementsPlist(config, (mod) => {
    mod.modResults['com.apple.developer.family-controls'] = true;
    return mod;
  });

/** Les extensions tournent sans l'app : chacune reçoit une copie du moteur Swift. */
const withSharedSwift = (config) =>
  withDangerousMod(config, [
    'ios',
    (mod) => {
      const root = mod.modRequest.projectRoot;
      for (const entry of fs.readdirSync(path.join(root, TARGETS), { withFileTypes: true })) {
        if (entry.isDirectory()) {
          fs.copyFileSync(path.join(root, SHARED), path.join(root, TARGETS, entry.name, 'FocusShared.swift'));
        }
      }
      return mod;
    },
  ]);

module.exports = (config) =>
  [
    withIosModule,
    withAndroidModule,
    withFamilyControls,
    withSharedSwift,
    (c) => withAppleTargets(c, { root: `./${TARGETS}` }),
  ].reduce((result, plugin) => plugin(result), config);

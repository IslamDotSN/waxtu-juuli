/// <reference types="node" />

import { afterEach, describe, expect, it } from '@jest/globals';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const root = path.join(__dirname, '..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
const json = (file: string) => JSON.parse(read(file));
const MODULE = 'experimental/prayer-focus/modules/aflaha-focus';

const loadConfig = (): { plugins: unknown[]; extra: Record<string, unknown> } =>
  require('../app.config.js')({ config: json('app.json').expo }); // eslint-disable-line @typescript-eslint/no-require-imports

const linked = (platform: string) =>
  execFileSync('node', ['node_modules/expo-modules-autolinking/bin/expo-modules-autolinking.js', 'resolve', '--platform', platform, '--json'], {
    cwd: root,
    encoding: 'utf8',
  });

describe('l’app publiée ne contient rien du Mode Rendez-vous', () => {
  afterEach(() => {
    delete process.env.PRAYER_FOCUS;
    delete process.env.EAS_BUILD_PROFILE;
  });

  it('garde la configuration de app.json telle quelle', () => {
    expect(loadConfig()).toEqual(json('app.json').expo);
    expect(read('app.json')).not.toMatch(/family-controls|USAGE_STATS|SYSTEM_ALERT|SPECIAL_USE|prayerFocus/);
  });

  it('ne lie aucun module natif du mode', () => {
    for (const platform of ['android', 'ios']) {
      const modules = linked(platform);
      expect(modules).toContain('expo-notifications');
      expect(modules).not.toMatch(/aflaha-focus|AflahaFocus|apple-targets/);
    }
  }, 60_000);

  it('n’importe ni écran ni texte du mode', () => {
    const imports = [...read('src/focus/entry.tsx').matchAll(/from '(.+)'/g)].map((m) => m[1]);
    expect(imports.sort()).toEqual(['expo-router', 'react']);
    const outside = execFileSync('grep', ['-rhoE', "@/focus/[a-zA-Z.]+", 'src'], { cwd: root, encoding: 'utf8' });
    expect(new Set(outside.trim().split('\n'))).toEqual(new Set(['@/focus/entry']));
  });

  it('n’active le mode que dans son profil, jamais en production', () => {
    const { build } = json('eas.json');
    const withMode = Object.keys(build).filter((name) => build[name].env?.PRAYER_FOCUS);
    expect(withMode).toEqual(['prayer-focus']);
    expect(build['prayer-focus'].distribution).toBe('internal');
    process.env.PRAYER_FOCUS = '1';
    expect(loadConfig().extra.prayerFocus).toBe(true);
    process.env.EAS_BUILD_PROFILE = 'production';
    expect(loadConfig).toThrow('production');
  });
});

describe('données du mode', () => {
  const files = (dir: string): string[] =>
    fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
      const file = `${dir}/${entry.name}`;
      if (entry.isDirectory()) return entry.name === 'build' ? [] : files(file);
      return /\.(tsx?|swift|kt|xml)$/.test(entry.name) ? [file] : [];
    });

  it('ne passent ni par le réseau, ni par les outils de mesure, ni par la synchronisation', () => {
    const forbidden =
      /lib\/analytics|lib\/api|state\/sync|lib\/supabase|\btrack\(|\bfetch\(|XMLHttpRequest|URLSession|HttpURLConnection|okhttp|NSLog|console\.|\bprint\(/;
    const sources = [...files('src/focus'), ...files('experimental')];
    expect(sources.length).toBeGreaterThan(20);
    expect(sources.filter((file) => forbidden.test(read(file)))).toEqual([]);
  });

  it('se limitent à la même liste courte d’applis partout', () => {
    const manifest = read(`${MODULE}/android/src/main/AndroidManifest.xml`);
    const kotlin = read(`${MODULE}/android/src/main/java/app/aflaha/focus/ChoosableApps.kt`);
    const visible = [...manifest.matchAll(/<package android:name="(.+)" \/>/g)].map((m) => m[1]);
    const list = kotlin.slice(kotlin.indexOf('listOf('), kotlin.indexOf('  )\n'));
    expect([...list.matchAll(/"(.+)"/g)].map((m) => m[1])).toEqual(visible);
    expect(visible.length).toBeLessThanOrEqual(20);
    expect(manifest).not.toMatch(/QUERY_ALL_PACKAGES|<intent>|BIND_ACCESSIBILITY|DEVICE_ADMIN|android.permission.INTERNET/);
  });
});

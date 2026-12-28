/**
 * `app.json` décrit l'app publiée. Avec `PRAYER_FOCUS=1`, on y ajoute le Mode Rendez-vous :
 * module natif, permissions, extensions iPhone (voir `docs/prayer-focus/`). Sans, rien ne change.
 */
module.exports = ({ config }) => {
  if (process.env.PRAYER_FOCUS !== '1') return config;
  if (process.env.EAS_BUILD_PROFILE === 'production') {
    throw new Error('Le Mode Rendez-vous est expérimental : PRAYER_FOCUS ne va pas avec le profil production.');
  }
  return {
    ...config,
    plugins: [...config.plugins, './experimental/prayer-focus/plugin'],
    extra: { ...config.extra, prayerFocus: true },
  };
};

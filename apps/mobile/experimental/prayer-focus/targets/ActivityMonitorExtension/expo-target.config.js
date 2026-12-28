/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
  type: 'device-activity-monitor',
  name: 'ActivityMonitorExtension',
  bundleIdentifier: '.ActivityMonitorExtension',
  deploymentTarget: '16.4',
  frameworks: ['FamilyControls', 'ManagedSettings', 'DeviceActivity'],
  entitlements: {
    'com.apple.developer.family-controls': true,
    'com.apple.security.application-groups': ['group.app.aflaha'],
  },
};

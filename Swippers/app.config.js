/* global __dirname */
// Extends app.json with settings that depend on files kept out of git.
const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const hasFirebaseConfig = fs.existsSync(path.join(__dirname, 'google-services.json'));

  return {
    ...config,
    plugins: [...(config.plugins ?? []), 'expo-notifications'],
    android: {
      ...config.android,
      // Android push needs this file; the app still builds without it.
      ...(hasFirebaseConfig ? { googleServicesFile: './google-services.json' } : {}),
    },
  };
};

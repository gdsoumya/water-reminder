const { withProjectBuildGradle, createRunOncePlugin } = require("@expo/config-plugins");

function withNotifeeMaven(config) {
  return withProjectBuildGradle(config, (config) => {
    const contents = config.modResults.contents;

    // Add Notifee Maven repo to allprojects.repositories
    if (!contents.includes("notifee")) {
      config.modResults.contents = contents.replace(
        "maven { url 'https://www.jitpack.io' }",
        `maven { url 'https://www.jitpack.io' }\n        maven { url "$rootDir/../node_modules/@notifee/react-native/android/libs" }`
      );
    }

    return config;
  });
}

module.exports = createRunOncePlugin(withNotifeeMaven, "notifee-maven-plugin", "1.0.0");

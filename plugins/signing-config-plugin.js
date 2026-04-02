const { withAppBuildGradle, createRunOncePlugin } = require("@expo/config-plugins");
const path = require("path");
const fs = require("fs");

/**
 * Injects release signing config into android/app/build.gradle during prebuild.
 * Reads keystore path from project root. Credentials are passed via Makefile env.
 */
function withSigningConfig(config) {
  return withAppBuildGradle(config, (config) => {
    const projectRoot = config.modRequest.projectRoot;
    const keystorePath = path.join(projectRoot, "release.keystore");

    // Only inject if keystore exists
    if (!fs.existsSync(keystorePath)) {
      return config;
    }

    const storePass = process.env.KEYSTORE_PASS;
    const keyAlias = process.env.KEYSTORE_ALIAS || "water-reminder";
    const keyPass = process.env.KEY_PASS || storePass;

    if (!storePass) {
      console.warn("[signing-config] KEYSTORE_PASS env var not set — release signing skipped.");
      return config;
    }

    let contents = config.modResults.contents;

    // Add release signing config
    if (!contents.includes("signingConfigs.release")) {
      // Add release config inside signingConfigs block
      contents = contents.replace(
        /signingConfigs\s*\{/,
        `signingConfigs {
        release {
            storeFile file("${keystorePath.replace(/\\/g, "\\\\")}")
            storePassword "${storePass}"
            keyAlias "${keyAlias}"
            keyPassword "${keyPass}"
        }`
      );

      // Change release buildType to use release signingConfig
      contents = contents.replace(
        /buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?signingConfig\s+signingConfigs\.debug/,
        (match) => match.replace("signingConfigs.debug", "signingConfigs.release")
      );
    }

    config.modResults.contents = contents;
    return config;
  });
}

module.exports = createRunOncePlugin(withSigningConfig, "signing-config-plugin", "1.0.0");

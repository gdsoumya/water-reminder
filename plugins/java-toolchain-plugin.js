const { withGradleProperties, createRunOncePlugin } = require("@expo/config-plugins");
const os = require("os");
const path = require("path");

/**
 * Tell Gradle where to find JDK 17 (installed in ~/jdk/jdk-17.0.2).
 * Also registers the system JDK 21 so both are available for toolchain resolution.
 */
function withJavaToolchain(config) {
  return withGradleProperties(config, (config) => {
    const props = config.modResults;
    const home = os.homedir();
    const jdk17 = path.join(home, "jdk", "jdk-17.0.2");
    const jdk21 = "/usr/lib/jvm/java-21-openjdk-amd64";

    // Tell Gradle where the JDKs live
    props.push({
      type: "property",
      key: "org.gradle.java.installations.paths",
      value: `${jdk17},${jdk21}`,
    });

    return config;
  });
}

module.exports = createRunOncePlugin(withJavaToolchain, "java-toolchain-plugin", "1.0.0");

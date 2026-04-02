const { withDangerousMod, createRunOncePlugin } = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

function withCopySounds(config) {
  return withDangerousMod(config, [
    "android",
    async (config) => {
      const projectRoot = config.modRequest.projectRoot;
      const platformRoot = config.modRequest.platformProjectRoot;
      const rawDir = path.join(platformRoot, "app", "src", "main", "res", "raw");

      fs.mkdirSync(rawDir, { recursive: true });

      const soundsDir = path.join(projectRoot, "assets", "sounds");
      if (fs.existsSync(soundsDir)) {
        for (const file of fs.readdirSync(soundsDir)) {
          // Android res/raw filenames must be lowercase, no hyphens, no extension dots except the last
          const src = path.join(soundsDir, file);
          const dest = path.join(rawDir, file.replace(".mp3", "") + ".mp3");
          if (fs.statSync(src).size > 0) {
            fs.copyFileSync(src, dest);
          }
        }
      }

      return config;
    },
  ]);
}

module.exports = createRunOncePlugin(withCopySounds, "copy-sounds-plugin", "1.0.0");

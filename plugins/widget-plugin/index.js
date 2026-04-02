const {
  withAndroidManifest,
  withDangerousMod,
  createRunOncePlugin,
} = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

/**
 * Recursively copy a directory tree.
 */
function copyDirSync(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function withWidgetManifest(config) {
  return withAndroidManifest(config, async (config) => {
    const manifest = config.modResults.manifest;
    const app = manifest.application?.[0];
    if (!app) return config;

    if (!app.receiver) app.receiver = [];

    const hasReceiver = app.receiver.some(
      (r) => r.$?.["android:name"] === ".widget.WaterWidgetProvider"
    );

    if (!hasReceiver) {
      app.receiver.push({
        $: {
          "android:name": ".widget.WaterWidgetProvider",
          "android:exported": "true",
        },
        "intent-filter": [
          {
            action: [
              {
                $: {
                  "android:name": "android.appwidget.action.APPWIDGET_UPDATE",
                },
              },
              {
                $: { "android:name": "com.waterreminder.WIDGET_REFRESH" },
              },
            ],
          },
        ],
        "meta-data": [
          {
            $: {
              "android:name": "android.appwidget.provider",
              "android:resource": "@xml/widget_info_small",
            },
          },
        ],
      });
    }

    return config;
  });
}

function withWidgetNativeFiles(config) {
  return withDangerousMod(config, [
    "android",
    async (config) => {
      const projectRoot = config.modRequest.projectRoot;
      const platformRoot = config.modRequest.platformProjectRoot; // android/
      const pluginDir = path.resolve(__dirname, "android");

      // 1. Copy res/ (layouts, drawables, xml) into android/app/src/main/res/
      const resSrc = path.join(pluginDir, "res");
      const resDest = path.join(platformRoot, "app", "src", "main", "res");
      if (fs.existsSync(resSrc)) {
        copyDirSync(resSrc, resDest);
      }

      // 2. Copy Kotlin source files into the correct package directory
      const packageDir = (config.android?.package || "com.waterreminder.app")
        .split(".")
        .join(path.sep);
      const kotlinDest = path.join(
        platformRoot,
        "app",
        "src",
        "main",
        "java",
        packageDir,
        "widget"
      );
      fs.mkdirSync(kotlinDest, { recursive: true });

      // Copy WaterWidgetProvider.kt (widget UI — stays in app package)
      const providerSrc = path.join(pluginDir, "WaterWidgetProvider.kt");
      if (fs.existsSync(providerSrc)) {
        fs.copyFileSync(
          providerSrc,
          path.join(kotlinDest, "WaterWidgetProvider.kt")
        );
      }

      return config;
    },
  ]);
}

function withWidget(config) {
  config = withWidgetManifest(config);
  config = withWidgetNativeFiles(config);
  return config;
}

module.exports = createRunOncePlugin(withWidget, "widget-plugin", "1.0.0");

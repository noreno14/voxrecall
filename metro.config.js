// Metro config. The only customization: on the WEB platform, alias the three
// iOS-only native modules to in-repo web mocks so the app can be bundled/run in
// a browser for verification. On iOS/Android these aliases are NOT applied, so
// the real native modules are used.
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

const WEB_ALIASES = {
  "react-native-executorch": path.resolve(__dirname, "web-shims/executorch.js"),
  "expo-speech-recognition": path.resolve(__dirname, "web-shims/speech.js"),
  "expo-sqlite": path.resolve(__dirname, "web-shims/sqlite.js"),
};

const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === "web" && WEB_ALIASES[moduleName]) {
    return { type: "sourceFile", filePath: WEB_ALIASES[moduleName] };
  }
  return (defaultResolveRequest || context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;

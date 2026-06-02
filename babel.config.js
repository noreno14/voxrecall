// Required for Expo (SDK 52) to transform JSX/TypeScript and Expo Router.
// `babel-preset-expo` (shipped with `expo`) includes the expo-router transform,
// so no separate `expo-router/babel` plugin is needed on SDK 50+.
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
  };
};

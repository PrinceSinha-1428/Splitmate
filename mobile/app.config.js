// Adds the per-look app icon and splash on top of app.json.
// EXPO_PUBLIC_UI_VARIANT=moonrow builds the orange-and-navy look.
module.exports = ({ config }) => {
  if (process.env.EXPO_PUBLIC_UI_VARIANT !== "moonrow") return config;

  const dir = "./assets/images/moonrow";

  return {
    ...config,
    icon: `${dir}/app-icon.png`,
    ios: { ...config.ios, icon: `${dir}/app-icon.png` },
    android: {
      ...config.android,
      icon: `${dir}/app-icon.png`,
      adaptiveIcon: {
        backgroundColor: "#F26522",
        foregroundImage: `${dir}/adaptive-foreground.png`,
      },
    },
    plugins: config.plugins.map((plugin) =>
      Array.isArray(plugin) && plugin[0] === "expo-splash-screen"
        ? [
            plugin[0],
            {
              ...plugin[1],
              backgroundColor: "#F1F2F5",
              image: `${dir}/splash-icon.png`,
            },
          ]
        : plugin
    ),
  };
};

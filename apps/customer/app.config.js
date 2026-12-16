// Extends app.json with build-time values that must never be committed:
//   GOOGLE_MAPS_API_KEY  → Google Maps on Android + road routes (GitHub Actions secret)
//   EON_SIDELOAD=1       → iPhone build without the Push entitlement, so a free Apple ID can sign it
const { withEntitlementsPlist } = require('expo/config-plugins')

const mapsKey = process.env.GOOGLE_MAPS_API_KEY || ''

const withoutPushEntitlement = (config) =>
  withEntitlementsPlist(config, (c) => { delete c.modResults['aps-environment']; return c })

module.exports = ({ config }) => {
  config.extra = { ...(config.extra || {}), mapsKey }
  config.plugins = [...(config.plugins || []), ['react-native-maps', { androidGoogleMapsApiKey: mapsKey }]]
  // mods run last-registered-first, so put this at the front to run after expo-notifications adds the entitlement
  if (process.env.EON_SIDELOAD === '1') config.plugins.unshift(withoutPushEntitlement)
  return config
}

// Extends app.json with build-time values that must never be committed:
//   GOOGLE_MAPS_API_KEY → Google Maps on Android + road routes (GitHub Actions secret)
const mapsKey = process.env.GOOGLE_MAPS_API_KEY || ''

module.exports = ({ config }) => {
  config.extra = { ...(config.extra || {}), mapsKey }
  config.plugins = [...(config.plugins || []), ['react-native-maps', { androidGoogleMapsApiKey: mapsKey }]]
  return config
}

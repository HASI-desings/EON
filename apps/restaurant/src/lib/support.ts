/** EON's own WhatsApp — used for activation codes and support. */
export const EON_WHATSAPP = '923141481275'
export const waUrl = (text: string) => `https://wa.me/${EON_WHATSAPP}?text=${encodeURIComponent(text)}`
export const openSupport = (restaurantName?: string) =>
  window.open(waUrl(`Assalam o Alaikum EON team! I need help with the EON Restaurant app${restaurantName ? ` for ${restaurantName}` : ''}.`), '_blank')

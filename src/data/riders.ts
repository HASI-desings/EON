export interface Rider { id: string; name: string; phone: string; bike: string; rating: number; fleet: boolean }

export const RIDERS: Rider[] = [
  { id: 'r1', name: 'Bilal Ahmed', phone: '0301 7724521', bike: 'NRL-4521', rating: 4.9, fleet: false },
  { id: 'r2', name: 'Usman Tariq', phone: '0333 6107714', bike: 'NRL-7714', rating: 4.8, fleet: false },
  { id: 'r3', name: 'Hamza Iqbal', phone: '0345 2213098', bike: 'NRL-3098', rating: 4.6, fleet: false },
  { id: 'r4', name: 'Zeeshan Ali', phone: '0312 9846620', bike: 'NRL-6620', rating: 4.7, fleet: false },
]

// Only available on the Marketplace (paid) plan
export const FLEET_RIDER: Rider = { id: 'fleet', name: 'Kashif Mehmood', phone: '0300 5519087', bike: 'NRL-9087', rating: 4.9, fleet: true }

export const riderById = (id: string | null) => (id === 'fleet' ? FLEET_RIDER : RIDERS.find((r) => r.id === id) ?? null)

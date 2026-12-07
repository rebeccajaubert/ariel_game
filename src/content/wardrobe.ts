import baskets from '../../generated-art/dorm-room/wardrobe/baskets.webp'
import jean from '../../generated-art/dorm-room/wardrobe/jean.webp'
import jogging from '../../generated-art/dorm-room/wardrobe/jogging_skita.webp'
import tshirt from '../../generated-art/dorm-room/wardrobe/tshirt.webp'
import vesteGrise from '../../generated-art/dorm-room/wardrobe/veste_grise.webp'
import vesteSkita from '../../generated-art/dorm-room/wardrobe/veste_skita.webp'

export const garments = [
  { id: 'grey-jacket', label: 'Veste grise', slot: 'top', art: vesteGrise },
  { id: 'skita-jacket', label: 'Veste Skita', slot: 'top', art: vesteSkita },
  { id: 't-shirt', label: 'T-shirt blanc', slot: 'top', art: tshirt },
  { id: 'jeans', label: 'Jean', slot: 'bottom', art: jean },
  { id: 'skita-joggers', label: 'Jogging Skita', slot: 'bottom', art: jogging },
  { id: 'trainers', label: 'Baskets', slot: 'shoes', art: baskets },
] as const

export const layerOrder = ['bottom', 'top', 'shoes'] as const
type Slot = typeof layerOrder[number]
type Garment = typeof garments[number]
export type Outfit = Partial<Record<Slot, Garment['id']>>

export function readOutfit(value: unknown): Outfit {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Tenue invalide.')
  const record = value as Record<string, unknown>
  const outfit: Outfit = {}
  for (const slot of layerOrder) {
    const id = record[slot]
    if (id === undefined) continue
    const garment = garments.find(garment => garment.slot === slot && garment.id === id)
    if (!garment) throw new Error('Vêtement introuvable.')
    outfit[slot] = garment.id
  }
  return outfit
}

export function topArtwork(outfit: Outfit) {
  return garments.find(garment => garment.id === outfit.top)?.art
}

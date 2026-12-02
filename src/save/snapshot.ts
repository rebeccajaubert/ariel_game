export interface Snapshot {
  zoneId: string
  checkpoint: number
}

export const saveSchema = 2

export function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined
}

export function migrateSnapshot(schema: unknown, value: unknown): Snapshot {
  if (schema !== 1 && schema !== saveSchema) throw new Error('Unsupported save schema.')
  const record = asRecord(value)
  const zoneId = record?.zoneId
  const checkpoint = schema === 1 ? record?.step : record?.checkpoint
  if (typeof zoneId !== 'string' || !/^[a-z][a-z0-9-]*$/.test(zoneId)
      || typeof checkpoint !== 'number' || !Number.isSafeInteger(checkpoint) || checkpoint < 0) {
    throw new Error('Invalid zone or checkpoint in the save.')
  }
  return { zoneId, checkpoint }
}

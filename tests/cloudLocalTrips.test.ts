import { expect, it } from 'vitest'
import { LocalTripRepository } from '~/repositories/tripRepository'
import { migratePersistedTrip } from '~/utils/tripSchema'

function fixture() {
  const data = new Map<string, string>()
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
  } as unknown as Storage
  const trip = migratePersistedTrip({ tripId: 'trip-a', name: 'Orlando', created: true })
  return { data, trip, repo: new LocalTripRepository(storage) }
}

it('moves the current trip out of local trips and restores edits after reload', async () => {
  const { repo, trip, data } = fixture()
  await repo.saveCurrent(trip)
  repo.cacheCloudTrip(trip)
  await repo.saveCurrent({ ...trip, name: 'Edited' })
  expect(await repo.load(trip.tripId)).toBe(null)
  expect((await repo.loadCurrent())?.name).toBe('Edited')
  await repo.saveCurrent({ ...trip, tripId: 'trip-b' })
  expect(data.has('orlando-cloud-cache:trip-a')).toBe(false)
})

it('retains a pending offline draft when switching trips', async () => {
  const { repo, trip, data } = fixture()
  await repo.saveCurrent(trip)
  repo.cacheCloudTrip(trip)
  data.set('orlando-trip-v2:pending:trip-a', '1')
  await repo.saveCurrent({ ...trip, tripId: 'trip-b' })
  expect(data.has('orlando-cloud-cache:trip-a')).toBe(true)
})

it('deletes only the selected trip and prevents legacy resurrection', async () => {
  const { repo, trip, data } = fixture()
  await repo.saveCurrent(trip)
  await repo.save({ ...trip, tripId: 'trip-b' })
  await repo.remove('trip-b')
  expect((await repo.loadCurrent())?.tripId).toBe(trip.tripId)
  data.set('orlando-trip', JSON.stringify(trip))
  await repo.remove(trip.tripId)
  expect(await repo.loadCurrent()).toBe(null)
})

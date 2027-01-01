export interface RoomStore<T> {
  get(code: string): T | undefined
  set(code: string, room: T): void
  delete(code: string): void
  entries(): Iterable<[string, T]>
}
export function memoryRooms<T>(): RoomStore<T> {
  return new Map<string, T>()
}

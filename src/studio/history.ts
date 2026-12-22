export type Capture = {
  board: string
  key: string
  time: number
  image: Blob
}

// Blobs stay on disk until a thumbnail or comparison needs the image.
export async function historyFor(board: string, change?: Capture | string) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('siebdruck.snapshots', 1)
    open.onupgradeneeded = () => {
      const store = open.result.createObjectStore('captures', {
        keyPath: 'key',
      })
      store.createIndex('board', 'board')
    }
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })
  try {
    return await new Promise<Capture[]>((resolve, reject) => {
      const tx = db.transaction('captures', change ? 'readwrite' : 'readonly')
      const store = tx.objectStore('captures')
      if (typeof change === 'string') store.delete(change)
      else if (change) store.add(change)
      const list = store.index('board').getAll(board)
      tx.oncomplete = () => resolve(list.result.sort((a, b) => b.time - a.time))
      tx.onabort = () =>
        reject(tx.error ?? Error('Could not access snapshot history.'))
    })
  } finally {
    db.close()
  }
}

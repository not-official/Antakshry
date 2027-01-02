// Loaded only in the test child process. Exercise the real adapters and HTTP player.
function wave() {
  const n = 8 * 8000
  const data = Buffer.alloc(44 + n)
  data.write('RIFF')
  data.writeUInt32LE(36 + n, 4)
  data.write('WAVEfmt ', 8)
  data.writeUInt32LE(16, 16)
  data.writeUInt16LE(1, 20)
  data.writeUInt16LE(1, 22)
  data.writeUInt32LE(8000, 24)
  data.writeUInt32LE(8000, 28)
  data.writeUInt16LE(1, 32)
  data.writeUInt16LE(8, 34)
  data.write('data', 36)
  data.writeUInt32LE(n, 40)
  for (let i = 0; i < n; i++) data[i + 44] = 128 + 12 * Math.sin((i * Math.PI * 440) / 8000)
  return data
}
const data = wave()
function page(id) {
  return {
    pageid: id,
    title: 'File:Test recording ' + id + '.wav',
    imageinfo: [
      {
        mime: 'audio/wav',
        size: data.length,
        duration: 10,
        url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/' + id + '.wav',
        extmetadata: {
          Credit: { value: '<span class="int-own-work">Own work</span>' },
          LicenseShortName: { value: 'CC0' },
          LicenseUrl: { value: 'https://creativecommons.org/publicdomain/zero/1.0/' },
          Artist: { value: 'Test artist ' + id },
        },
      },
    ],
  }
}
globalThis.fetch = async (input) => {
  const url = new URL(input)
  if (url.hostname === 'upload.wikimedia.org')
    return new Response(data, {
      headers: { 'Content-Type': 'audio/wav', 'Content-Length': String(data.length) },
    })
  if (url.hostname === 'commons.wikimedia.org') {
    const id = Number(url.searchParams.get('pageids'))
    const ids = id
      ? [id]
      : url.searchParams.get('gsrsearch').endsWith('alpha')
        ? [101, 102]
        : [103, 104]
    return Response.json({ query: { pages: ids.map(page) } })
  }
  throw Error('Unexpected provider in test')
}

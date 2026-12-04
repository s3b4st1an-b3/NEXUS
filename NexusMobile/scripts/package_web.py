"""Stage offline-capable game and its deterministic, version-specific cache."""
import hashlib,json,shutil
from pathlib import Path
base=Path(__file__).resolve().parents[1]
src=base/'game/build/web'
out=base/'releases/web'
if out.exists():shutil.rmtree(out)
shutil.copytree(src,out,ignore=shutil.ignore_patterns('*.symbols','*.map','.last_build_id','skwasm*','*.deps'))
files = sorted(path for path in out.rglob('*') if path.is_file())
version = hashlib.sha256(b''.join(hashlib.sha256(path.read_bytes()).digest() for path in files)).hexdigest()[:16]

# Immutable boot files keep older tabs compatible while Safari installs an update.
for original in ('main.dart.js', 'nexus-audio.js'):
    path = out / original
    revision_name = f'{path.stem}.{version}{path.suffix}'
    path.replace(out / revision_name)
    for consumer in ('index.html', 'flutter_bootstrap.js'):
        target = out / consumer
        target.write_text(target.read_text(encoding='utf8').replace(original, revision_name), encoding='utf8')
bootstrap = out / 'flutter_bootstrap.js'
bootstrap_name = f'flutter_bootstrap.{version}.js'
bootstrap.replace(out / bootstrap_name)
index = out / 'index.html'
index.write_text(index.read_text(encoding='utf8').replace(bootstrap.name, bootstrap_name), encoding='utf8')
urls = ['./' + path.relative_to(out).as_posix() for path in sorted(out.rglob('*'))
        if path.is_file() and ('/audio/' not in path.as_posix() or path.suffix == '.wav')]
(out / 'sw.js').write_text(f"const CACHE='ghost-{version}', FILES={json.dumps(urls)};" + '''
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  for (let i = 0; i < FILES.length; i += 6) {
    await cache.addAll(FILES.slice(i, i + 6).map(url => new Request(url, {cache: 'reload'})));
  }
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const old = (await caches.keys()).filter(key => key.startsWith('ghost-') && key !== CACHE);
  await Promise.all(old.map(key => caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope) || request.headers.has('range')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (request.mode === 'navigate') {
      try {
        const response = await fetch(request, {cache: 'no-cache'});
        if (response.ok) return response;
      } catch {}
      return (await cache.match(new URL('index.html', self.registration.scope))) || Response.error();
    }
    const stored = await cache.match(request);
    if (stored) return stored;
    const response = await fetch(request);
    if (response.ok && request.url.includes('/assets/assets/audio/')) {
      try { await cache.put(request, response.clone()); } catch {}
    }
    return response;
  })());
});
''', encoding='utf8')
dest=base.parent/'public/ghost-survivor'
if dest.exists():shutil.rmtree(dest)
shutil.copytree(out,dest)


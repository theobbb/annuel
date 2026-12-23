"""Exercise both hostnames against the same built website and disposable PocketBase."""
import socket
import subprocess
import time
from pathlib import Path

website = Path(__file__).resolve().parents[2]
env = {**os.environ, 'PUBLIC_POCKETBASE_URL': BASE, 'ANNUEL_PREVIEW_TOKEN': 'annuel-preview-test-only'}
# Compile the fixture API URL; production rebuilds use the normal environment.
with (website / '.svelte-kit/preview-test-build.log').open('w') as build_log:
    built = subprocess.run(['npm', 'run', 'build'], cwd=website, env=env, stdout=build_log, stderr=build_log, timeout=120)
    assert built.returncode == 0, (website / '.svelte-kit/preview-test-build.log').read_text()[-4000:]

def unused_port():
    with socket.socket() as listener:
        listener.bind(('127.0.0.1', 0))
        return listener.getsockname()[1]

port = unused_port()
env.update({'PORT': str(port), 'HOST': '127.0.0.1'})
env.pop('ORIGIN', None)
env.pop('HOST_HEADER', None)

def request(path, hostname='annuel-design.uqam.ca', expected=200, server_port=port, headers=None):
    req = urllib.request.Request('http://127.0.0.1:' + str(server_port) + path, headers={'Host': hostname, **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=15) as response:
            status, body, response_headers = response.status, response.read().decode(), response.headers
    except urllib.error.HTTPError as e:
        status, body, response_headers = e.code, e.read().decode(), e.headers
    assert status == expected, (status, path, hostname, body[:500])
    return body, response_headers

def wait_ready(process, server_port):
    for _ in range(200):
        try:
            urllib.request.urlopen('http://127.0.0.1:' + str(server_port) + '/robots.txt', timeout=1).close()
            return
        except (urllib.error.URLError, TimeoutError):
            assert process.poll() is None
            time.sleep(.1)
    raise RuntimeError('Website did not start')

def stop(process):
    process.terminate()
    try: process.wait(timeout=5)
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait()

with (website / '.svelte-kit/preview-test-server.log').open('w') as log:
    process = subprocess.Popen(['node', 'build/index.js'], cwd=website, env=env, stdout=log, stderr=log)
    try:
        wait_ready(process, port)
        # Year-specific sponsor lists must stay isolated, including preview caches.
        for year in ['2026', '2027']:
            boundary = 'annuel-sponsor-test'
            body = b''
            for name, value in [('name', 'SponsorOnly' + year), ('year', year)]:
                body += f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode()
            body += f'--{boundary}\r\nContent-Disposition: form-data; name="logo"; filename="logo.png"\r\nContent-Type: image/png\r\n\r\n'.encode() + portrait_png + f'\r\n--{boundary}--\r\n'.encode()
            with urllib.request.urlopen(urllib.request.Request(BASE + '/api/collections/sponsors/records', data=body, headers={'Authorization': token, 'Content-Type': 'multipart/form-data; boundary=' + boundary})) as response:
                assert response.status == 200
        for year in ['2026', '2027', '2026']:
            body, _ = request('/' + year, 'annuel.3xw.ca')
            assert 'SponsorOnly' + year in body
            assert 'SponsorOnly' + ('2027' if year == '2026' else '2026') not in body
        # Warm published caches first, then preview, then published again.
        for hostname, preview in [('annuel-design.uqam.ca', False), ('annuel.3xw.ca', True), ('annuel-design.uqam.ca', False)]:
            body, headers = request('/2026/finissant-es', hostname)
            assert ('Site de prévisualisation' in body) == preview
            assert ('2027' in body) == preview, (hostname, body[-2500:])
            assert (headers.get('X-Robots-Tag') == 'noindex, nofollow') == preview
            if preview: assert headers['Cache-Control'] == 'private, no-store'
        request('/2027/projets', expected=404)
        body, headers = request('/2027/projets', 'annuel.3xw.ca')
        assert 'Secretproject' in body and 'name="robots" content="noindex, nofollow"' in body
        body, _ = request('/2027/finissant-es', 'annuel.3xw.ca')
        assert 'Privateyear' in body
        project = call('/api/collections/projects/records?' + urllib.parse.urlencode({'filter': 'year="2027" && draft=false'}), token=token)['items'][0]
        student = call('/api/collections/students/records/' + project['students'][0], token=token)
        for path in ['/2027/projets/' + project['slug'], '/2027/finissant-es/' + student['slug']]:
            request(path, expected=404)
            body, _ = request(path, 'annuel.3xw.ca')
            assert 'Site de prévisualisation' in body
        # No privileged cache: edits appear on the very next preview request.
        original_name = project['name']
        call('/api/collections/projects/records/' + project['id'], {'name': 'FreshPreviewEdit'}, token, 'PATCH')
        body, _ = request('/2027/projets', 'annuel.3xw.ca')
        assert 'FreshPreviewEdit' in body
        request('/2027/projets', expected=404, headers={'X-Annuel-Preview': env['ANNUEL_PREVIEW_TOKEN'], 'X-Annuel-Preview-Read': '1'})
        results, _ = request('/api/recherche?q=Privateyear', 'annuel.3xw.ca')
        assert json.loads(results)['results']['totalItems'] > 0, results
        results, _ = request('/api/recherche?q=Privateyear')
        assert json.loads(results)['results']['totalItems'] == 0
        call('/api/collections/projects/records/' + project['id'], {'name': original_name}, token, 'PATCH')
        body, _ = request('/robots.txt', 'annuel.3xw.ca')
        assert 'Sitemap:' not in body and 'Disallow: /' not in body
        request('/sitemap.xml', 'annuel.3xw.ca', expected=404)
        body, _ = request('/sitemap.xml')
        assert '/2027/' not in body and 'https://annuel-design.uqam.ca/2026' in body
        _, headers = request('/does-not-exist', 'annuel.3xw.ca', expected=404)
        assert headers['X-Robots-Tag'] == 'noindex, nofollow'
        print('PASS production host isolation, preview banner, unpublished pages, search, immediate edits, noindex, sitemap and cache isolation')
    finally:
        stop(process)
    dev_port = unused_port()
    process = subprocess.Popen(['node', 'node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', str(dev_port), '--strictPort'], cwd=website, env=env, stdout=log, stderr=log)
    try:
        wait_ready(process, dev_port)
        body, headers = request('/2027/projets', 'localhost', server_port=dev_port)
        assert 'Secretproject' in body and 'Site de prévisualisation' not in body
        assert headers['X-Robots-Tag'] == 'noindex, nofollow'
        print('PASS development includes unpublished content without the preview banner')
    finally:
        stop(process)

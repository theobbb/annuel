"""Optional HTTP smoke tests of the built shared CMS against disposable PocketBase."""
import http.cookiejar
import subprocess
import socket
import time
from pathlib import Path

cms = Path(sys.argv[2]).resolve() / 'apps/cms'
with socket.socket() as listener:
    listener.bind(('127.0.0.1', 0))
    cms_port = listener.getsockname()[1]
cms_base = 'http://127.0.0.1:' + str(cms_port)
cms_host = 'annuel.localhost:' + str(cms_port)
cms_origin = 'http://' + cms_host
env = {**os.environ, 'CMS_ANNUEL_POCKETBASE_URL': BASE, 'HOST': '127.0.0.1', 'PORT': str(cms_port),
       'MUX_TOKEN_ID': 'test-placeholder', 'MUX_TOKEN_SECRET': 'test-placeholder', 'HASH_SECRET': 'test-placeholder', 'BODY_SIZE_LIMIT': '512M'}
env['ORIGIN'] = cms_origin
env['PROTOCOL_HEADER'] = 'x-forwarded-proto'
logpath = Path(os.environ['ANNUEL_CMS_TEST_LOG'])
with logpath.open('w') as log:
    process = subprocess.Popen(['node', str(cms / 'build/index.js')], cwd=cms, env=env, stdout=log, stderr=log)
    try:
        for _ in range(100):
            try:
                with urllib.request.urlopen(urllib.request.Request(cms_base + '/public/login', headers={'Host': cms_host, 'X-Forwarded-Proto': 'http', 'Accept': 'text/html'}), timeout=1) as response:
                    assert response.status == 200
                    break
            except (urllib.error.URLError, TimeoutError):
                if process.poll() is not None: raise RuntimeError(logpath.read_text())
                time.sleep(.1)
        else: raise RuntimeError(logpath.read_text())
        jar = http.cookiejar.CookieJar()
        browser = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
        def page(path, form=None, expected=200):
            headers = {'Host': cms_host, 'X-Forwarded-Proto': 'http', 'Accept': 'text/html', 'Origin': cms_origin}
            body = None
            if form is not None:
                body = urllib.parse.urlencode(form, doseq=True).encode()
                headers['Content-Type'] = 'application/x-www-form-urlencoded'
            try:
                with browser.open(urllib.request.Request(cms_base + path, data=body, headers=headers), timeout=20) as response:
                    status, html, final_url = response.status, response.read().decode(), response.url
                    if '/public/' in final_url or '/preparation' in final_url:
                        assert response.headers.get('Cache-Control') == 'private, no-store'
            except urllib.error.HTTPError as e:
                status, html, final_url = e.code, e.read().decode(), e.url
            assert status == expected, (status, path, html[:500], logpath.read_text()[-2500:])
            return html, final_url
        call('/api/annuel/editions', {'year': '2033'}, token, expected=201)
        invite = call('/api/annuel/editions/2033', token=token)['edition']['token']
        html, final = page('/public/student')
        assert '/public/login' in final
        page('/public/2026/finissant-es', expected=410)
        page('/public/register?token=' + invite)
        html, final = page('/public/register?token=' + invite, {'token': invite, 'email': 'browser@example.invalid', 'password': 'student-password-4928', 'passwordConfirm': 'student-password-4928', 'first_name': 'Browser', 'last_name': 'Student'})
        assert '/public/login?registered=1' in final, (final, html[-5000:], logpath.read_text()[-3500:])
        html, final = page('/public/login', {'email': 'browser@example.invalid', 'password': 'student-password-4928'})
        assert 'Mes projets' in html and final.endswith('/public/student'), final
        assert any(c.name == 'pb_student' for c in jar)
        html, _ = page('/public/student/profile')
        assert 'Browser' in html
        html, _ = page('/public/student/profile?/save', {'first_name': 'BrowserUpdated', 'last_name': 'Student', 'description': 'Saved through CMS', 'social_name': ['Portfolio'], 'social_url': ['https://example.com']})
        assert 'Fiche enregistrée' in html
        html, final = page('/public/student/projects/new?/save', {'name': 'Browser project', 'description': 'Direct record'})
        assert 'Projet enregistré' in html and '/projects/new' not in final, (final, html[:500])
        project_path = urllib.parse.urlparse(final).path
        # Real CMS multipart actions, including replacement and file metadata.
        import base64
        pixel = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jk1sAAAAASUVORK5CYII=')
        def upload(path, fields, files):
            boundary = 'annuel-cms-upload-4928'
            body = bytearray()
            for name, value in fields:
                body.extend(('--' + boundary + '\r\nContent-Disposition: form-data; name="' + name + '"\r\n\r\n' + str(value) + '\r\n').encode())
            for name, filename in files:
                body.extend(('--' + boundary + '\r\nContent-Disposition: form-data; name="' + name + '"; filename="' + filename + '"\r\nContent-Type: image/png\r\n\r\n').encode())
                body.extend(pixel + b'\r\n')
            body.extend(('--' + boundary + '--\r\n').encode())
            req = urllib.request.Request(cms_base + path, data=body, headers={'Host': cms_host, 'X-Forwarded-Proto': 'http', 'Origin': cms_origin, 'Accept': 'text/html', 'Content-Type': 'multipart/form-data; boundary=' + boundary})
            with browser.open(req, timeout=20) as response:
                assert response.status == 200
                html = response.read().decode()
                assert 'enregistré' in html, html[-3000:]
        upload(project_path + '?/save', [('name', 'Browser project')], [('new_files', 'one.png'), ('new_files', 'two.png')])
        browser_token = call('/api/collections/student_accounts/auth-with-password', {'identity': 'browser@example.invalid', 'password': 'student-password-4928'})['token']
        project_id = project_path.split('/')[-1]
        saved = call('/api/collections/projects/records/' + project_id, token=browser_token)
        assert len(saved['files']) == 2
        before_files = saved['files']
        upload(project_path + '?/save', [('name', 'Browser project'), ('order_0', '2'), ('order_1', '1'), ('caption_0', 'First'), ('caption_1', 'Second')], [('new_files', 'three.png')])
        saved = call('/api/collections/projects/records/' + project_id, token=browser_token)
        assert saved['files'][:2] == list(reversed(before_files)) and len(saved['files']) == 3
        assert [m['caption'] for m in saved['meta_files']] == ['Second', 'First', '']
        upload('/public/student/profile?/save', [('first_name', 'BrowserUpdated'), ('last_name', 'Student')], [('headshot', 'portrait.png')])
        html, _ = page('/public/student')
        assert 'Browser project' in html and 'modifiable' in html
        page(project_path + '?/delete', {})
        html, _ = page('/public/student')
        assert 'Browser project' not in html
        # Admin and student cookies coexist. Signing out of either does not sign
        # the other out, and a student session never authorizes admin routes.
        html, final = page('/data')
        assert final.endswith('/auth')
        html, final = page('/auth?/signin', {'email': 'editor@example.invalid', 'password': 'annuel-test-only-password-4928'})
        assert final.endswith('/home'), final
        html, _ = page('/2033/preparation')
        assert 'Préparer l’Annuel 2033' in html and invite in html
        page('/2033/preparation', {'roadmap': ['edition', 'review']})
        assert not call('/api/annuel/editions/2033', token=token)['edition']['registration_open']
        html, _ = page('/2033')
        assert 'Configuration' in html or 'Texte de présentation' in html
        page('/public/student?/logout', {})
        html, final = page('/public/student')
        assert final.endswith('/public/login')
        page('/2033/preparation')
        print('PASS CMS HTTP registration, login, profile/project CRUD, admin roadmap and independent session cookies')
    finally:
        process.terminate()
        try: process.wait(timeout=5)
        except subprocess.TimeoutExpired: process.kill(); process.wait()

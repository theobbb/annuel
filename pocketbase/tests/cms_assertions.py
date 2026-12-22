"""Optional HTTP smoke tests of the built shared CMS against disposable PocketBase."""
from html.parser import HTMLParser
import http.cookiejar

class Controls(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.inputs = []
        self.buttons = []
        self.feed(html)
    def handle_starttag(self, tag, attrs):
        if tag == 'input': self.inputs.append(dict(attrs))
        if tag == 'button': self.buttons.append(dict(attrs))
    def named(self, name):
        return [field for field in self.inputs if field.get('name') == name]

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
        html, _ = page('/public/register?token=' + invite, {'token': invite, 'email': 'shortbrowser@example.invalid', 'password': 'seven77', 'passwordConfirm': 'seven77', 'first_name': 'Short', 'last_name': 'Password'}, expected=400)
        assert 'password:' in html and '12 à 72' not in html
        _, final = page('/public/student')
        assert final.endswith('/public/login')
        html, final = page('/public/register?token=' + invite, {'token': invite, 'email': 'browser@example.invalid', 'password': 'eight888', 'passwordConfirm': 'eight888', 'first_name': 'Browser', 'last_name': 'Student'})
        assert 'Mes projets' in html and final.endswith('/public/student'), final
        assert any(c.name == 'pb_student' for c in jar)
        # Registration's session grants access immediately; ordinary login still
        # works after signing out.
        html, final = page('/public/student/profile')
        assert 'Browser' in html and final.endswith('/profile')
        page('/public/student?/logout', {})
        html, final = page('/public/login', {'email': 'browser@example.invalid', 'password': 'eight888'})
        assert final.endswith('/public/student')
        html, _ = page('/public/student/profile')
        assert 'Browser' in html
        controls = Controls(html)
        assert controls.named('first_name')[0]['value'] == 'Browser'
        assert not controls.named('headshot') and not controls.named('pronouns') and not controls.named('description')
        assert 'Programme' in html and 'Sélectionner' in html
        assert len(controls.named('social_name')) == 3
        assert any(button.get('type') == 'submit' for button in controls.buttons)
        html, _ = page('/public/student/projects/new')
        controls = Controls(html)
        assert 'Co-créateur' in html and 'Sélectionner' in html
        assert 'Images et vidéos' in html and 'Mise en page' in html and 'Upload' in html
        assert 'grid-cols-5' in html and 'project-background' in html
        html, _ = page('/public/student/profile?/save', {'first_name': 'BrowserUpdated', 'last_name': 'Student', 'social_name': ['Portfolio'], 'social_url': ['https://example.com']})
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
        upload(project_path + '?/save', [('name', 'Browser project'), ('meta_files', '[{"caption":"First","col_start":1,"col_span":2},{"caption":"Second","col_start":3,"col_span":3}]')], [('files', 'one.png'), ('files', 'two.png')])
        browser_token = call('/api/collections/student_accounts/auth-with-password', {'identity': 'browser@example.invalid', 'password': 'eight888'})['token']
        project_id = project_path.split('/')[-1]
        saved = call('/api/collections/projects/records/' + project_id, token=browser_token)
        assert len(saved['files']) == 2
        before_files = saved['files']
        upload(project_path + '?/save', [('name', 'Browser project'), ('files', json.dumps(list(reversed(before_files)))), ('meta_files', '[{"caption":"Second","col_start":3,"col_span":3},{"caption":"First","col_start":1,"col_span":2},{"caption":"","col_start":2,"col_span":3}]')], [('files', 'three.png')])
        saved = call('/api/collections/projects/records/' + project_id, token=browser_token)
        assert saved['files'][:2] == list(reversed(before_files)) and len(saved['files']) == 3
        assert [m['caption'] for m in saved['meta_files']] == ['Second', 'First', '']
        assert [(m['col_start'], m['col_span']) for m in saved['meta_files']] == [(3,3), (1,2), (2,3)]
        html, _ = page(project_path)
        assert 'Déplacer à gauche' in html and 'Augmenter la largeur' in html
        assert 'grid-cols-5' in html
        upload('/public/student/profile?/save', [('first_name', 'BrowserUpdated'), ('last_name', 'Student')], [('headshot', 'portrait.png')])
        browser_profile = call('/api/collections/students/records?' + urllib.parse.urlencode({'filter': 'owner="' + call('/api/collections/student_accounts/auth-refresh', {}, browser_token)['record']['id'] + '"'}), token=browser_token)['items'][0]
        assert not browser_profile['headshot']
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
        controls = Controls(html)
        assert {field['value'] for field in controls.named('roadmap')} == {'edition', 'registration', 'profiles', 'team', 'review'}
        assert 'checked' in controls.named('registration_open')[0]
        assert controls.named('registration_open')[0]['type'] == 'checkbox'
        page('/2033/years')
        page('/2033/preparation', {'roadmap': ['edition', 'review']})
        assert not call('/api/annuel/editions/2033', token=token)['edition']['registration_open']
        html, _ = page('/2033')
        assert 'Configuration' in html or 'Texte de présentation' in html
        page('/public/student?/logout', {})
        html, final = page('/public/student')
        assert final.endswith('/public/login')
        page('/2033/preparation')
        # Editor invitation acceptance delegates password/email validation to
        # the shared auth fields and keeps failed invitations reusable.
        invalid_email = call('/api/cms/editors/invite', {'email': 'not-an-email'}, token, expected=400)
        assert 'email' in invalid_email['data']
        editor_invite = call('/api/cms/editors/invite', {'email': 'editor8@example.invalid'}, token, expected=201)['token']
        short_error = call('/api/cms/editors/accept', {'token': editor_invite, 'password': 'seven77'}, expected=400)
        assert 'password' in short_error['data']
        call('/api/cms/editors/accept', {'token': editor_invite, 'password': 'editor88'}, expected=204)
        accepted = call('/api/collections/editors/auth-with-password', {'identity': 'editor8@example.invalid', 'password': 'editor88'})
        assert accepted['record']['verified']
        call('/api/cms/editors/accept', {'token': editor_invite, 'password': 'editor88'}, expected=400)
        form_invite = call('/api/cms/editors/invite', {'email': 'editorform@example.invalid'}, token, expected=201)['token']
        html, _ = page('/auth?/accept', {'token': form_invite, 'password': 'seven77', 'confirm': 'seven77'}, expected=400)
        assert 'password:' in html
        html, _ = page('/auth?/accept', {'token': form_invite, 'password': 'editor88', 'confirm': 'editor88'})
        assert 'Invitation accepted.' in html
        html, final = page('/auth?/signin', {'email': 'editorform@example.invalid', 'password': 'editor88'})
        assert final.endswith('/home')
        print('PASS editor API and CMS accept 8-character passwords, reject 7, preserve failed invites, and expose PocketBase field errors')
        print('PASS CMS HTTP registration with automatic login, returning login, profile/project CRUD, admin roadmap and independent session cookies')
    finally:
        process.terminate()
        try: process.wait(timeout=5)
        except subprocess.TimeoutExpired: process.kill(); process.wait()

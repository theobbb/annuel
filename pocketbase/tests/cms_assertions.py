"""Optional HTTP smoke tests of the built shared CMS against disposable PocketBase."""
from html.parser import HTMLParser
import http.cookiejar
import re

class Controls(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.inputs = []
        self.buttons = []
        self.links = []
        self.feed(html)
    def handle_starttag(self, tag, attrs):
        if tag == 'input': self.inputs.append(dict(attrs))
        if tag == 'button': self.buttons.append(dict(attrs))
        if tag == 'a': self.links.append(dict(attrs))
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
                with urllib.request.urlopen(urllib.request.Request(cms_base + '/public/2033/login', headers={'Host': cms_host, 'X-Forwarded-Proto': 'http', 'Accept': 'text/html'}), timeout=1) as response:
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
        # Shared video endpoints reject anonymous access before contacting Mux.
        page('/api/mux', {}, expected=401)
        page('/api/mux/unknown', expected=401)
        req = urllib.request.Request(cms_base + '/api/mux', data=b'{}', method='DELETE', headers={'Host': cms_host, 'Origin': cms_origin, 'Content-Type': 'application/json'})
        try:
            browser.open(req, timeout=5)
            raise AssertionError('Anonymous video deletion was accepted')
        except urllib.error.HTTPError as cause:
            assert cause.code == 401, cause.code
        call('/api/annuel/editions', {'year': '2033'}, token, expected=201)
        prepare_registration('2033')
        invite = call('/api/annuel/editions/2033', token=token)['edition']['token']
        html, final = page('/public/2033/student')
        assert '/public/2033/login' in final
        page('/public/2026/finissant-es', expected=410)
        assert invite == '2033'
        _, final = page('/public/register?token=' + invite)
        assert final.endswith('/public/2033/register')
        html, _ = page('/public/2033/register', {'token': invite, 'email': 'shortbrowser@example.invalid', 'password': 'seven77', 'passwordConfirm': 'seven77', 'first_name': 'Short', 'last_name': 'Password'}, expected=400)
        assert 'password:' in html and '12 à 72' not in html
        _, final = page('/public/2033/student')
        assert final.endswith('/public/2033/login')
        html, final = page('/public/2033/register', {'token': invite, 'email': 'browser@example.invalid', 'password': 'eight888', 'passwordConfirm': 'eight888', 'first_name': 'Browser', 'last_name': 'Student'})
        assert 'Lier mon compte' in html and final.endswith('/public/2033/student/claim'), final
        html, final = page('/public/2033/student/profile')
        assert final.endswith('/student/claim')
        page('/public/2033/student/projects/new?/save', {'name': 'Before claiming'})
        assert not call('/api/collections/projects/records?' + urllib.parse.urlencode({'filter': 'name="Before claiming"'}), token=token)['items']
        html, final = page('/public/2033/student/claim', {'create_missing': 'true', 'first_name': 'Browser', 'last_name': 'Student'})
        assert final.endswith('/student/profile'), final
        assert any(c.name == 'pb_student' for c in jar)
        # Registration's session grants access immediately; ordinary login still
        # works after signing out.
        html, final = page('/public/2033/student/profile')
        assert 'Browser' in html and final.endswith('/profile')
        page('/public/2033/student?/logout', {})
        page('/public/2032/login', {'email': 'browser@example.invalid', 'password': 'eight888'}, expected=403)
        html, final = page('/public/2033/login', {'email': 'browser@example.invalid', 'password': 'eight888'})
        assert final.endswith('/public/2033/student')
        html, _ = page('/public/2033/student/profile')
        assert 'Browser' in html
        controls = Controls(html)
        assert controls.named('first_name')[0]['value'] == 'Browser'
        assert not controls.named('headshot') and not controls.named('pronouns') and not controls.named('description')
        assert 'Programme' in html and 'Sélectionner' in html
        assert any(button.get('type') == 'submit' and button.get('form') == 'student-profile-form' for button in Controls(html).buttons)
        assert any('student-profile-form' in header and 'Prévisualiser' in header for header in re.findall(r'<header\b[^>]*>(.*?)</header>', html, re.S))
        links = Controls(html).links
        assert sum(link.get('href') == '/public/2033/student/profile' for link in links) == 1
        assert sum(link.get('href') == '/public/2033/student' for link in links) == 1
        assert not any(link.get('href') == '/settings/profile' for link in links)
        footer = re.search(r'<footer\b[^>]*>(.*?)</footer>', html, re.S).group(1)
        assert 'browser@example.invalid' in footer and 'Déconnexion' in footer

        assert not controls.named('social_name')
        assert 'Ajouter un lien' in html and 'réordonner' in html
        assert any(button.get('type') == 'submit' for button in controls.buttons)
        html, _ = page('/public/2033/student/projects/new')
        controls = Controls(html)
        assert 'Co-créateur' in html and 'Sélectionner' in html
        assert 'Images et vidéos' in html and 'Mise en page' in html and 'Upload' in html
        assert 'grid-cols-5' in html and 'project-background' in html
        assert controls.named('session_year')[0]['type'] == 'number'
        assert controls.named('session_term')[0]['type'] == 'hidden'
        assert not controls.named('foreground_white')
        assert controls.named('description')[0]['type'] == 'hidden'
        html, _ = page('/public/2033/student/profile?/save', {'first_name': 'BrowserUpdated', 'last_name': 'Student', 'social_name': ['Portfolio'], 'social_url': ['https://example.com']})
        assert 'Fiche enregistrée' in html
        controls = Controls(html)
        assert [field['value'] for field in controls.named('social_name')] == ['Portfolio']
        assert [field['value'] for field in controls.named('social_url')] == ['https://example.com']
        assert controls.named('social_name')[0]['type'] == 'hidden'
        html, _ = page('/public/2033/student/profile?/save', {'first_name': 'BrowserUpdated', 'last_name': 'Student', 'social_name': ['GitHub', 'Portfolio'], 'social_url': ['https://github.com/example', 'https://example.com']})
        assert [field['value'] for field in Controls(html).named('social_name')] == ['GitHub', 'Portfolio']
        html, _ = page('/public/2033/student/profile?/save', {'first_name': 'BrowserUpdated', 'last_name': 'Student', 'social_name': ['Portfolio'], 'social_url': ['https://example.com/updated']})
        assert [field['value'] for field in Controls(html).named('social_url')] == ['https://example.com/updated']
        # Real CMS multipart actions, including replacement and file metadata.
        import base64
        pixel = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jk1sAAAAASUVORK5CYII=')
        def upload(path, fields, files, expected=200):
            boundary = 'annuel-cms-upload-4928'
            body = bytearray()
            if '/projects/' in path:
                fields = [*fields, ('session_year', '2027'), ('session_term', '2')]
            for name, value in fields:
                body.extend(('--' + boundary + '\r\nContent-Disposition: form-data; name="' + name + '"\r\n\r\n' + str(value) + '\r\n').encode())
            for name, filename in files:
                body.extend(('--' + boundary + '\r\nContent-Disposition: form-data; name="' + name + '"; filename="' + filename + '"\r\nContent-Type: image/png\r\n\r\n').encode())
                body.extend(pixel + b'\r\n')
            body.extend(('--' + boundary + '--\r\n').encode())
            req = urllib.request.Request(cms_base + path, data=body, headers={'Host': cms_host, 'X-Forwarded-Proto': 'http', 'Origin': cms_origin, 'Accept': 'text/html', 'Content-Type': 'multipart/form-data; boundary=' + boundary})
            try:
                with browser.open(req, timeout=20) as response:
                    status, html, final = response.status, response.read().decode(), response.url
            except urllib.error.HTTPError as cause:
                status, html, final = cause.code, cause.read().decode(), cause.url
            assert status == expected, (status, html[-3000:])
            if expected == 200: assert 'enregistré' in html, html[-3000:]
            return html, final
        html, _ = page('/public/2033/student/projects/new?/save', {'name': 'Empty project', 'session_year': '2021', 'session_term': '0'}, expected=400)
        assert 'files:' in html
        html, _ = upload('/public/2033/student/projects/new?/save', [('name', 'Thumbnail only')], [('thumbnail', 'thumb.png')], expected=400)
        assert 'files:' in html
        html, final = upload('/public/2033/student/projects/new?/save', [('name', 'Browser project'), ('description', '# Header\n\n**Direct record**')], [('files', 'initial.png')])
        assert 'Projet enregistré' in html and '/projects/new' not in final, (final, html[:500])
        project_path = urllib.parse.urlparse(final).path
        assert project_path.startswith('/public/2033/student/projects/')
        assert any(button.get('type') == 'submit' and button.get('form') == 'student-project-form' for button in Controls(html).buttons)
        assert any('student-project-form' in header and 'Prévisualiser' in header for header in re.findall(r'<header\b[^>]*>(.*?)</header>', html, re.S))
        assert 'Sélection du projet' in html and 'Mes projets' in html
        assert any(link.get('href') == project_path and link.get('aria-current') == 'page' for link in Controls(html).links)

        page('/public/2032/student/profile', expected=403)
        for bad_year, bad_term in [('202', '0'), ('20277', '0'), ('2021.5', '1'), ('2021', '3'), ('2021', 'Automne')]:
            page(project_path + '?/save', {'name': 'Invalid session', 'session_year': bad_year, 'session_term': bad_term}, expected=400)

        upload(project_path + '?/save', [('name', 'Browser project'), ('files', '[]'), ('meta_files', '[{"caption":"First","col_start":1,"col_span":2},{"caption":"Second","col_start":3,"col_span":3}]')], [('files', 'one.png'), ('files', 'two.png')])
        browser_token = call('/api/collections/student_accounts/auth-with-password', {'identity': 'browser@example.invalid', 'password': 'eight888'})['token']
        project_id = project_path.split('/')[-1]
        saved = call('/api/collections/projects/records/' + project_id, token=browser_token)
        assert len(saved['files']) == 2
        assert saved['session'] == '27.2' and saved['description'].replace('\r\n', '\n') == '# Header\n\n**Direct record**', (saved['session'], saved['description'])
        for background, foreground_white in [('#000000', True), ('#ffffff', False)]:
            page(project_path + '?/save', {'name': 'Browser project', 'description': '# Header\n\n**Direct record**', 'session_year': '2027', 'session_term': '2', 'background': background, 'foreground_white': 'on' if not foreground_white else ''})
            contrast_saved = call('/api/collections/projects/records/' + project_id, token=browser_token)
            assert contrast_saved['background'] == background
            assert contrast_saved['foreground_white'] is foreground_white
        for invalid_color in ['red; color: white', '" onmouseover="bad', '</style><script>bad</script>']:
            invalid = call('/api/collections/projects/records/' + project_id, {'background': invalid_color}, browser_token, 'PATCH', 400)
            assert 'background' in invalid['data']
        invalid = call('/api/collections/years/records/2033', {'accent_color': '</style><script>bad</script>'}, token, 'PATCH', 400)
        assert 'accent_color' in invalid['data']
        before_files = saved['files']
        upload(project_path + '?/save', [('name', 'Browser project'), ('files', json.dumps(list(reversed(before_files)))), ('meta_files', '[{"caption":"Second","col_start":3,"col_span":3},{"caption":"First","col_start":1,"col_span":2},{"caption":"","col_start":2,"col_span":3}]')], [('files', 'three.png')])
        saved = call('/api/collections/projects/records/' + project_id, token=browser_token)
        assert saved['files'][:2] == list(reversed(before_files)) and len(saved['files']) == 3
        assert [m['caption'] for m in saved['meta_files']] == ['Second', 'First', '']
        assert [(m['col_start'], m['col_span']) for m in saved['meta_files']] == [(3,3), (1,2), (2,3)]
        html, _ = page(project_path)
        assert 'Déplacer à gauche' in html and 'Augmenter la largeur' in html
        assert 'grid-cols-5' in html
        assert Controls(html).named('session_year')[0]['value'] == '2027'
        assert Controls(html).named('session_term')[0]['value'] == '2'
        # Personal ordering includes a project created by a different student.
        main_account = call('/api/collections/student_accounts/auth-refresh', {}, browser_token)['record']
        main_profile = call('/api/collections/students/records?' + urllib.parse.urlencode({'filter': 'owner="' + main_account['id'] + '"'}), token=browser_token)['items'][0]
        call('/api/annuel/register', {'token': '2033', 'email': 'sort-other@example.invalid', 'password': 'eight888', 'passwordConfirm': 'eight888'}, expected=204)
        other_auth = call('/api/collections/student_accounts/auth-with-password', {'identity': 'sort-other@example.invalid', 'password': 'eight888'})
        other_profile_id = call('/api/annuel/claim', {'create_missing': True, 'first_name': 'Other', 'last_name': 'Creator'}, other_auth['token'])['id']
        shared_project = create_project({'name': 'Credited project', 'year': '2033', 'students': [main_profile['id'], other_profile_id], 'session': '27.0'}, other_auth['token'])
        other_sort = call('/api/collections/students/records/' + other_profile_id, token=other_auth['token'])['sort_projects']
        call('/api/collections/students/records/' + main_profile['id'], {'sort_projects': [shared_project['id'], project_id]}, browser_token, 'PATCH')
        html, _ = page('/public/2033/student')
        visible_projects = [link['href'].split('/')[-1] for link in Controls(html).links if link.get('href') in [project_path, '/public/2033/student/projects/' + shared_project['id']]]
        assert visible_projects == [shared_project['id'], project_id], visible_projects
        assert call('/api/collections/projects/records/' + shared_project['id'], token=other_auth['token'])['owner'] == other_auth['record']['id']
        assert call('/api/collections/students/records/' + other_profile_id, token=other_auth['token'])['sort_projects'] == other_sort
        html, _ = page('/public/2033/student/projects/' + shared_project['id'])
        assert not any(button.get('form') == 'student-project-form' for button in Controls(html).buttons)
        call('/api/collections/students/records/' + other_profile_id, {'sort_projects': [project_id]}, browser_token, 'PATCH', expected=404)
        upload('/public/2033/student/profile?/save', [('first_name', 'BrowserUpdated'), ('last_name', 'Student')], [('headshot', 'portrait.png')])
        assert call('/api/collections/students/records/' + main_profile['id'], token=browser_token)['sort_projects'] == [shared_project['id'], project_id]

        browser_profile = call('/api/collections/students/records?' + urllib.parse.urlencode({'filter': 'owner="' + call('/api/collections/student_accounts/auth-refresh', {}, browser_token)['record']['id'] + '"'}), token=browser_token)['items'][0]
        assert not browser_profile['headshot']
        html, _ = page('/public/2033/student')
        assert 'Browser project' in html and 'modifiable' in html
        page(project_path + '?/delete', {})
        html, _ = page('/public/2033/student')
        assert 'Browser project' not in html
        # Admin and student cookies coexist. Signing out of either does not sign
        # the other out, and a student session never authorizes admin routes.
        html, final = page('/data')
        assert final.endswith('/auth')
        html, final = page('/auth?/signin', {'email': 'editor@example.invalid', 'password': 'annuel-test-only-password-4928'})
        assert final.endswith('/home'), final
        def assert_navigation(html):
            links = Controls(html).links
            for name, href in [('Home', '/home'), ('Data', '/data'), ('Team', '/team/users'), ('Settings', '/settings/profile')]:
                assert sum(link.get('href') == href and link.get('aria-label') == name for link in links) == 1, (href, links)
        assert_navigation(html)
        html, final = page('/data')
        assert final.endswith('/data/2033'), final
        assert 'Annuel 2033' in html and 'Choisir une année, 2033 sélectionnée' in html
        selector = next(link for link in Controls(html).links if link.get('aria-label') == 'Choisir une année, 2033 sélectionnée')
        assert selector['href'] == '/data/2033/years'
        year_html, _ = page(selector['href'])
        assert 'Années' in year_html and 'Initialiser une année' in year_html
        assert_navigation(html)
        html, _ = page('/data/2032/projects')
        assert_navigation(html)
        html, final = page('/data')
        assert final.endswith('/data/2032'), final
        html, _ = page('/data/2032/programs')
        assert_navigation(html)
        html, _ = page('/team/users')
        assert_navigation(html)
        html, _ = page('/settings/profile')
        assert_navigation(html)
        html, final = page('/2033/preparation')
        assert final.endswith('/data/2033/preparation'), final
        page('/data/1999', expected=404)
        html, final = page('/data')
        assert final.endswith('/data/2033'), final
        print('PASS persistent four-link navigation, selected-year configuration, year-prefixed reference views, and legacy redirects')
        html, _ = page('/data/2033/students/import')
        assert 'Importer les portraits' in html and 'ZIP' in html and 'regex' in html
        assert any(field.get('type') == 'file' and 'multiple' in field for field in Controls(html).inputs)
        html, _ = page('/data/2033/preparation')
        assert 'Préparer l’Annuel 2033' in html and invite in html
        controls = Controls(html)
        assert {field['value'] for field in controls.named('roadmap')} == {'edition', 'portraits', 'registration', 'profiles', 'team', 'review'}
        assert 'checked' in controls.named('registration_open')[0]
        assert controls.named('registration_open')[0]['type'] == 'checkbox'
        page('/data/2033/years')
        page('/data/2033/preparation', {'roadmap': ['edition', 'review']})
        assert not call('/api/annuel/editions/2033', token=token)['edition']['registration_open']
        page('/public/2033/student/profile')
        html, _ = page('/data/2033')
        assert 'Configuration' in html or 'Texte de présentation' in html
        page('/public/2033/student?/logout', {})
        html, final = page('/public/2033/student')
        assert final.endswith('/public/2033/login')
        page('/data/2033/preparation')
        # The other onboarding path claims the imported record instead of creating a duplicate.
        prepare_registration('2033')
        imported_profile = call('/api/collections/students/records?' + urllib.parse.urlencode({'filter': 'year="2033" && owner=""'}), token=token)['items'][0]
        _, final = page('/public/2033/register', {'email': 'browser-claim@example.invalid', 'password': 'eight888', 'passwordConfirm': 'eight888'})
        assert final.endswith('/student/claim')
        html, final = page('/public/2033/student/claim', {'student_id': imported_profile['id']})
        assert final.endswith('/student/profile')
        claimed_profile = call('/api/collections/students/records/' + imported_profile['id'], token=token)
        assert claimed_profile['owner'] and claimed_profile['headshot'] == imported_profile['headshot']
        page('/public/2033/student?/logout', {})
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

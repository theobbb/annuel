"""Student accounts and edition lifecycle against the disposable test server."""
import urllib.parse

api = '/api/collections/'

def records(collection, auth=None, **params):
    return call(api + collection + '/records?' + urllib.parse.urlencode(params), token=auth)['items']

def create(collection, data, auth=None, expected=200):
    if collection == 'projects' and expected == 200:
        return create_project(data, auth)
    return call(api + collection + '/records', data, auth, expected=expected)

def patch(collection, record, data, auth=None, expected=200):
    return call(api + collection + '/records/' + record, data, auth, 'PATCH', expected)

def register(email, link, **extra):
    expected = extra.pop('_status', 204)
    result = call('/api/annuel/register', {'token': link, 'email': email, 'password': 'student-password-4928', 'passwordConfirm': 'student-password-4928', 'first_name': 'Student', 'last_name': email.split('@')[0], **extra}, expected=expected)
    if expected == 204:
        auth = call(api + 'student_accounts/auth-with-password', {'identity': email, 'password': extra.get('password', 'student-password-4928')})
        call('/api/annuel/claim', {'create_missing': True, 'first_name': extra.get('first_name', 'Student'), 'last_name': extra.get('last_name', email.split('@')[0])}, auth['token'])
    return result

def login(email):
    auth = call(api + 'student_accounts/auth-with-password', {'identity': email, 'password': 'student-password-4928'})
    return auth['token'], auth['record']

call('/api/annuel/editions', {'year': '2031'}, expected=401)
call('/api/annuel/editions', {'year': '2031'}, token, expected=201)
call('/api/annuel/editions', {'year': '2031'}, token, expected=400)
call('/api/annuel/editions', {'year': '2026'}, token, expected=400)
setup = call('/api/annuel/editions/2031', token=token)['edition']
link = setup['token']
assert link == '2031' and not setup['registration_open']
prepare_registration('2031')
assert 'registration_token' not in records('annuel_editions', token)[0]
assert not records('annuel_editions')
assert not records('years', filter='id="2031"')
call('/api/annuel/register', {'token': 'bad'}, expected=400)
legacy = call('/api/annuel/editions/2028', token=token)['edition']
assert legacy == {'registration_open': False, 'students_imported': False, 'token': '2028', 'roadmap': ['edition']}
register('legacy-link@example.invalid', 'l' * 64, _status=400)
register('closed-year@example.invalid', '2028', _status=400)
prepare_registration('2028')
call('/api/annuel/editions/2028', {'registration_open': True, 'roadmap': ['edition']}, token, 'PATCH', 204)
register('year-id@example.invalid', '2028')
assert login('year-id@example.invalid')[1]['year'] == '2028'
call('/api/annuel/editions/2028', {'registration_open': False, 'roadmap': ['edition']}, token, 'PATCH', 204)
print('PASS year-ID registration migrates initialized editions, rejects old secrets, and preserves registration toggles')

call('/api/annuel/register', {'token': link, 'email': 'bad@example.invalid', 'password': 'student-password-4928', 'passwordConfirm': 'different', 'first_name': 'Bad', 'last_name': 'Bad'}, expected=400)
create('student_accounts', {'email': 'bypass@example.invalid', 'password': 'student-password-4928', 'passwordConfirm': 'student-password-4928', 'year': '2031'}, expected=403)
# The auth collection, not the registration hook, defines password constraints.
call('/api/annuel/editions', {'year': '2030'}, token, expected=201)
prepare_registration('2030')
password_link = call('/api/annuel/editions/2030', token=token)['edition']['token']
register('short@example.invalid', password_link, password='seven77', passwordConfirm='seven77', _status=400)
register('eight@example.invalid', password_link, password='eight888', passwordConfirm='eight888')
password_account = call(api + 'student_accounts/auth-with-password', {'identity': 'eight@example.invalid', 'password': 'eight888'})['record']
patch('student_accounts', password_account['id'], {'password': 'seven77', 'passwordConfirm': 'seven77'}, token, 400)
print('PASS schema enforces an 8-character password minimum on registration and admin writes, with atomic validation rollback')
register('alice@example.invalid', link)
register('bob@example.invalid', link)
alice, account_a = login('alice@example.invalid')
bob, account_b = login('bob@example.invalid')
assert not account_a['verified']
profile_a = records('students', alice, filter='owner="' + account_a['id'] + '"')[0]
profile_b = records('students', bob, filter='owner="' + account_b['id'] + '"')[0]
assert profile_a['year'] == '2031' and not profile_a['draft'] and profile_a['is_latest']
assert len(records('students', alice, filter='year="2031" && owner != ""')) == 2
assert not records('students', filter='year="2031"')
patch('student_accounts', account_a['id'], {'year': '2026'}, alice, 404)
patch('years', '2031', {'draft': False}, alice, 404)
patch('students', profile_b['id'], {'first_name': 'Forged'}, alice, 404)
patch('students', profile_a['id'], {'owner': account_b['id']}, alice, 403)
patch('students', profile_a['id'], {'year': '2026'}, alice, 403)
create('students', {'first_name': 'Duplicate', 'last_name': 'Profile'}, alice, 400)
patch('students', profile_a['id'], {'first_name': 'Alice', 'email': 'public@example.invalid', 'draft': True}, alice)
assert not records('students', alice, filter='id="' + profile_a['id'] + '"')[0]['draft']
assert 'email' not in records('students', bob, filter='id="' + profile_a['id'] + '"')[0]
project = create('projects', {'name': 'New owned project', 'owner': account_b['id'], 'year': '2026', 'students': [profile_b['id']], 'draft': True, 'draft_of': 'forged'}, alice)
assert project['owner'] == account_a['id'] and project['year'] == '2031' and not project['draft'] and not project['draft_of']
assert set(project['students']) == {profile_a['id'], profile_b['id']}
assert records('projects', bob, filter='id="' + project['id'] + '"')
assert not records('projects', filter='id="' + project['id'] + '"')
patch('projects', project['id'], {'name': 'Bob cannot change'}, bob, 404)
call(api + 'projects/records/' + project['id'], token=bob, method='DELETE', expected=404)
patch('projects', project['id'], {'owner': account_b['id']}, alice, 403)
patch('projects', project['id'], {'year': '2026'}, alice, 403)
legacy_student = records('students', token, filter='year="2026"')[0]
patch('projects', project['id'], {'students': [legacy_student['id']]}, alice, 400)
patch('students', legacy_student['id'], {'first_name': 'Cannot claim'}, alice, 404)
print('PASS account registration, ownership, collaborator read-only access, year isolation and anonymous rejection')
call('/api/annuel/editions/2031', {'registration_open': False, 'roadmap': ['edition', 'team']}, token, 'PATCH', 204)
assert call('/api/annuel/editions/2031', token=token)['edition']['roadmap'] == ['edition', 'team']
call('/api/annuel/register', {'token': link, 'email': 'closed@example.invalid', 'password': 'student-password-4928', 'passwordConfirm': 'student-password-4928', 'first_name': 'Closed', 'last_name': 'Test'}, expected=400)
login('alice@example.invalid')
patch('projects', project['id'], {'description': 'Still editable'}, alice)
call('/api/annuel/editions/2031', {'registration_open': True, 'roadmap': []}, token, 'PATCH', 204)
assert call('/api/annuel/editions/2031', token=token)['edition']['token'] == link
register('charlie@example.invalid', link)
charlie, account_c = login('charlie@example.invalid')
assert not records('projects', charlie, filter='id="' + project['id'] + '"')
patch('years', '2031', {'draft': False}, token)
assert records('projects', filter='id="' + project['id'] + '"')
assert len(records('students', filter='year="2031" && owner != ""')) == 3
patch('projects', project['id'], {'description': 'Editable after launch'}, alice)
assert records('projects', filter='id="' + project['id'] + '"')[0]['description'] == 'Editable after launch'
patch('projects', project['id'], {'name': 'Admin edit'}, token)
call(api + 'projects/records/' + project['id'], token=token, method='DELETE', expected=204)
print('PASS registration toggles, roadmap persistence, publication, post-launch edits and full editor access')

# New year links must never admit a student into a different cohort.
call('/api/annuel/editions', {'year': '2032'}, token, expected=201)
prepare_registration('2032')
other_link = call('/api/annuel/editions/2032', token=token)['edition']['token']
assert other_link != link
register('nextyear@example.invalid', other_link)
nextyear, _ = login('nextyear@example.invalid')
assert not records('students', nextyear, filter='year="2031" && draft=true')
call('/api/annuel/editions/2031', token=alice, expected=403)
call('/api/annuel/editions/2031', {'registration_open': False}, alice, 'PATCH', 403)
print('PASS separate edition links and student denial of administration')

# Exercise the exact multipart encoding used by the CMS: retain/reorder existing
# filenames and append new file objects without duplicating records or uploads.
import base64
png = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jk1sAAAAASUVORK5CYII=')
def multipart(path, parts, auth, method='POST', expected=200):
    boundary = 'annuel-test-boundary-4928'
    data = bytearray()
    for name, value in parts:
        data.extend(('--' + boundary + '\r\n').encode())
        if isinstance(value, tuple):
            filename, content = value
            data.extend(('Content-Disposition: form-data; name="' + name + '"; filename="' + filename + '"\r\nContent-Type: image/png\r\n\r\n').encode())
            data.extend(content)
        else:
            data.extend(('Content-Disposition: form-data; name="' + name + '"\r\n\r\n' + str(value)).encode())
        data.extend(b'\r\n')
    data.extend(('--' + boundary + '--\r\n').encode())
    req = urllib.request.Request(BASE + path, data=data, headers={'Authorization': auth, 'Content-Type': 'multipart/form-data; boundary=' + boundary}, method=method)
    try:
        with urllib.request.urlopen(req) as response:
            status, result = response.status, json.load(response)
    except urllib.error.HTTPError as error:
        status, result = error.code, json.load(error)
    assert status == expected, (status, result)
    return result
media = multipart(api + 'projects/records', [('name', 'Media project'), ('files', '[]'), ('files', ('one.png', png)), ('files', ('two.png', png)), ('meta_files', '[{"caption":"one"},{"caption":"two"}]')], alice)
assert len(media['files']) == 2
# File-field validation applies to both verified editors and student accounts.
for auth in [token, alice]:
    missing = create('projects', {'name': 'Empty project', 'year': '2031', 'students': [profile_a['id']]}, auth, 400)
    assert missing['data']['files']['code'] == 'validation_required'
    thumbnail_only = multipart(api + 'projects/records', [('name', 'Thumbnail only'), ('year', '2031'), ('students', profile_a['id']), ('thumbnail', ('thumb.png', png))], auth, expected=400)
    assert thumbnail_only['data']['files']['code'] == 'validation_required'
    rejected = patch('projects', media['id'], {'files': []}, auth, 400)
    assert rejected['data']['files']['code'] == 'validation_required'
    assert call(api + 'projects/records/' + media['id'], token=alice)['files'] == media['files']
files = media['files']
media = multipart(api + 'projects/records/' + media['id'], [('files', json.dumps([files[1], files[0]])), ('files', ('three.png', png)), ('meta_files', '[{"caption":"two"},{"caption":"one"},{"caption":"three"}]')], alice, 'PATCH')
assert media['files'][:2] == [files[1], files[0]] and len(media['files']) == 3, media
media = multipart(api + 'projects/records/' + media['id'], [('files', json.dumps([media['files'][2]])), ('meta_files', '[{"caption":"three"}]')], alice, 'PATCH')
assert len(media['files']) == 1 and media['meta_files'] == [{'caption': 'three'}]
rejected = patch('projects', media['id'], {'files-': media['files']}, alice, 400)
assert rejected['data']['files']['code'] == 'validation_required'
assert call(api + 'projects/records/' + media['id'], token=alice)['files'] == media['files']
# Untouched historical empty projects survive the migration, but must gain media before editing.
legacy_empty = records('projects', token, filter='draft=true && name="Secretproject"')[0]
assert legacy_empty['files'] == []
rejected = patch('projects', legacy_empty['id'], {'description': 'Needs media'}, token, 400)
assert rejected['data']['files']['code'] == 'validation_required'
print('PASS required project files reject empty/thumbnail-only creates and final-file removal, without changing legacy records')
call(api + 'projects/records/' + media['id'], token=alice, method='DELETE', expected=204)
print('PASS multipart uploads, file retention, reordering, additions, removals and aligned metadata')

call('/api/annuel/student-schema', expected=401)
schema = call('/api/annuel/student-schema', token=alice)
assert next(field for collection in schema['collections'] if collection['name'] == 'projects' for field in collection['fields'] if field['name'] == 'files')['required'] is True
assert {c['name'] for c in schema['collections']} == {'students', 'projects', 'programs', 'program_types'}
student_fields = {f['name'] for c in schema['collections'] if c['name'] == 'students' for f in c['fields']}
assert not {'headshot', 'owner', 'description', 'pronouns'} & student_fields
assert 'program' in student_fields
portrait = multipart(api + 'students/records/' + profile_a['id'], [('headshot', ('portrait.png', png))], token, 'PATCH')
assert portrait['headshot'] and 'description' not in portrait and 'pronouns' not in portrait
patch('students', profile_a['id'], {'headshot': ''}, alice, 403)
multipart(api + 'students/records/' + profile_a['id'], [('headshot', ('forbidden.png', png))], alice, 'PATCH', 403)
patch('students', profile_a['id'], {'first_name': 'Alice Updated'}, alice)
assert call(api + 'students/records/' + profile_a['id'], token=alice)['headshot'] == portrait['headshot']
print('PASS retired student fields, restricted widget metadata, editor portrait uploads, and rejection of student portrait replacement/removal')

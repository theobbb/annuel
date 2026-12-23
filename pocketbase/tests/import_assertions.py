"""Portrait imports, registration gating, and atomic profile claiming."""
import base64
import concurrent.futures
import json
import urllib.request
import urllib.error
import urllib.parse

portrait_png = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j5XcAAAAASUVORK5CYII=')
def import_batch(year, rows, auth=None, expected=200):
    boundary = 'annuel-import-test-boundary'
    chunks = [f'--{boundary}\r\nContent-Disposition: form-data; name="rows"\r\n\r\n'.encode() + json.dumps(rows).encode() + b'\r\n']
    for index, row in enumerate(rows):
        chunks.append(f'--{boundary}\r\nContent-Disposition: form-data; name="photo_{index}"; filename="portrait.png"\r\nContent-Type: image/png\r\n\r\n'.encode() + portrait_png + b'\r\n')
    chunks.append(f'--{boundary}--\r\n'.encode())
    headers = {'Content-Type': 'multipart/form-data; boundary=' + boundary}
    if auth: headers['Authorization'] = auth
    try:
        with urllib.request.urlopen(urllib.request.Request(BASE + '/api/annuel/editions/' + year + '/students/import', data=b''.join(chunks), headers=headers), timeout=30) as response:
            status, result = response.status, json.load(response)
    except urllib.error.HTTPError as e:
        status, result = e.code, json.load(e)
    assert status == expected, (status, result)
    return result

def prepare_registration(year):
    edition = call('/api/annuel/editions/' + year, token=token)['edition']
    if not edition or not edition['students_imported']:
        import_batch(year, [{'first_name': 'Imported', 'last_name': 'Portrait ' + year}], token)
    call('/api/annuel/editions/' + year, {'registration_open': True, 'roadmap': []}, token, 'PATCH', 204)

def signup_unclaimed(email, year):
    call('/api/annuel/register', {'token': year, 'email': email, 'password': 'eight888', 'passwordConfirm': 'eight888'}, expected=204)
    return call('/api/collections/student_accounts/auth-with-password', {'identity': email, 'password': 'eight888'})

def year_students(year):
    return call('/api/collections/students/records?' + urllib.parse.urlencode({'filter': 'year="' + year + '"', 'perPage': 200}), token=token)['items']

call('/api/annuel/editions', {'year': '2029'}, token, expected=201)
assert not call('/api/annuel/editions/2029', token=token)['edition']['registration_open']
call('/api/annuel/editions/2029', {'registration_open': True}, token, 'PATCH', 400)
call('/api/annuel/register', {'token': '2029', 'email': 'early@example.invalid', 'password': 'eight888', 'passwordConfirm': 'eight888'}, expected=400)
import_batch('2029', [{'first_name': 'Batch', 'last_name': 'Alice'}], expected=401)
# Nothing is committed when a later row fails PocketBase field validation.
import_batch('2029', [{'first_name': 'Rollback', 'last_name': 'Valid'}, {'first_name': '', 'last_name': 'Invalid'}], token, 400)
assert not year_students('2029')
assert not call('/api/annuel/editions/2029', token=token)['edition']['students_imported']
result = import_batch('2029', [{'first_name': 'Batch', 'last_name': 'Alice'}, {'first_name': 'Batch', 'last_name': 'Bob'}, {'first_name': 'Batch', 'last_name': 'Race'}], token)
assert result == {'created': 3, 'updated': 0}
assert call('/api/collections/years/records/2029', token=token)['draft'] is True
assert call('/api/annuel/editions/2029', token=token)['edition']['students_imported']
prepare_registration('2029')
profiles = {student['last_name']: student for student in year_students('2029')}
alice_auth = signup_unclaimed('claim-alice@example.invalid', '2029')
assert not any(student.get('owner') == alice_auth['record']['id'] for student in year_students('2029'))
call('/api/collections/projects/records', {'name': 'Too early'}, alice_auth['token'], expected=400)
project = call('/api/collections/projects/records', {'name': 'Pre-account credits', 'year': '2029', 'students': [profiles['Alice']['id'], profiles['Bob']['id']]}, token)
call('/api/annuel/claim', {'student_id': profiles['Alice']['id']}, alice_auth['token'])
claimed = call('/api/collections/students/records/' + profiles['Alice']['id'], token=alice_auth['token'])
assert claimed['headshot'] == profiles['Alice']['headshot'] and claimed['owner'] == alice_auth['record']['id']
assert call('/api/collections/projects/records/' + project['id'], token=alice_auth['token'])['students'] == project['students']
call('/api/annuel/claim', {'student_id': profiles['Bob']['id']}, alice_auth['token'], expected=409)
call('/api/collections/students/records/' + claimed['id'], token=alice_auth['token'], method='DELETE', expected=404)
call('/api/collections/students/records', {'first_name': 'Bypass', 'last_name': 'Claim'}, alice_auth['token'], expected=400)
bob_auth = signup_unclaimed('claim-bob@example.invalid', '2029')
call('/api/annuel/claim', {'student_id': profiles['Alice']['id']}, bob_auth['token'], expected=409)
call('/api/annuel/claim', {'student_id': call('/api/collections/students/records?filter=year="2026"')['items'][0]['id']}, bob_auth['token'], expected=409)
call('/api/annuel/claim', {'create_missing': True, 'first_name': 'Batch', 'last_name': 'Alice'}, bob_auth['token'], expected=400)
call('/api/annuel/claim', {'create_missing': True, 'first_name': '', 'last_name': 'Missing'}, bob_auth['token'], expected=400)
assert not any(student.get('owner') == bob_auth['record']['id'] for student in year_students('2029'))
call('/api/annuel/claim', {'create_missing': True, 'first_name': 'No', 'last_name': 'Headshot'}, bob_auth['token'])
assert not next(student for student in year_students('2029') if student.get('owner') == bob_auth['record']['id'])['headshot']
# Two simultaneous claim attempts cannot acquire the same record.
racers = [signup_unclaimed('race-' + str(i) + '@example.invalid', '2029') for i in range(2)]
def race(auth):
    req = urllib.request.Request(BASE + '/api/annuel/claim', data=json.dumps({'student_id': profiles['Race']['id']}).encode(), headers={'Content-Type': 'application/json', 'Authorization': auth['token']})
    try:
        with urllib.request.urlopen(req) as response: return response.status
    except urllib.error.HTTPError as e: return e.code
with concurrent.futures.ThreadPoolExecutor(2) as executor:
    assert sorted(executor.map(race, racers)) == [200, 409]
before = call('/api/collections/students/records/' + claimed['id'], token=token)
import_batch('2029', [{'student_id': claimed['id']}, {'first_name': '', 'last_name': 'Rollback'}], token, 400)
after = call('/api/collections/students/records/' + claimed['id'], token=token)
assert before['headshot'] == after['headshot']
with urllib.request.urlopen(BASE + '/api/files/students/' + claimed['id'] + '/' + after['headshot']) as response:
    assert response.read() == portrait_png
import_batch('2029', [{'first_name': 'Batch', 'last_name': 'Alice'}], token, 400)
result = import_batch('2029', [{'student_id': profiles['Alice']['id']}, {'first_name': 'Additional', 'last_name': 'Student'}], token)
assert result == {'created': 1, 'updated': 1}
assert call('/api/collections/students/records/' + claimed['id'], token=token)['owner'] == alice_auth['record']['id']
assert call('/api/collections/projects/records/' + project['id'], token=token)['students'] == project['students']
import_batch('2029', [{'first_name': 'Batch', 'last_name': 'Alice', 'allow_duplicate': True}], token)
# Published years can receive imports without becoming unpublished or requiring initialization.
result = import_batch('2025', [{'first_name': 'Archive', 'last_name': 'Addition'}], token)
assert result['created'] == 1 and not call('/api/collections/years/records/2025')['draft']
assert any(student['first_name'] == 'Archive' for student in call('/api/collections/students/records?filter=year="2025"')['items'])
call('/api/annuel/editions/2029', {'registration_open': False}, token, 'PATCH', 204)
loser = next(auth for auth in racers if not any(student.get('owner') == auth['record']['id'] for student in year_students('2029')))
call('/api/annuel/claim', {'student_id': profiles['Bob']['id']}, loser['token'])
print('PASS atomic portrait imports for new and published years, registration gating, duplicate review, permanent claims, concurrent claims, preserved credits and missing-photo profiles')

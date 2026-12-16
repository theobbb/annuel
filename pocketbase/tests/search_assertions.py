"""Assertions run only against the disposable server started by search_test.py."""

import json, urllib.request, urllib.error, urllib.parse
import os
BASE = os.environ['ANNUEL_SEARCH_TEST_URL']

def call(path, data=None, token=None, method=None, expected=200):
    body = json.dumps(data).encode() if data is not None else None
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = token
    try:
        with urllib.request.urlopen(urllib.request.Request(BASE + path, data=body, headers=headers, method=method), timeout=10) as r:
            status = r.status
            raw = r.read()
    except urllib.error.HTTPError as e:
        status = e.code
        raw = e.read()
    result = json.loads(raw) if raw else None
    assert status == expected, (status, path, result)
    return result

def search(q, page=1):
    return call('/api/annuel/search?' + urllib.parse.urlencode({'q': q, 'page': page}))
for q in ['ecole', 'ÉCOLE', 'École']:
    r = search(q)
    assert [p['name'] for p in r['items']] == ['École', 'École ouverte', 'Une préécole'], r
print('PASS accent/case/Unicode matching and exact/prefix/substring ranking')
assert search('oeuvre coeur')['totalItems'] == 1
assert search("L'ŒUVRE")['totalItems'] == 1
assert search('loeuvre')['totalItems'] == 1
assert search('emilie damore')['totalItems'] > 0
assert search('d’amoré Émilie')['totalItems'] > 0
assert search('atelier emilie')['totalItems'] == 1
assert search('emilie tremblay')['totalItems'] == 0
for q in ['Secretproject', 'Secretstudent', 'Privateyear', 'MetadataOnlyNeedle', 'TeacherOnlyNeedle', '!!!', '%_', '', "' OR 99999=99999 --"]:
    assert search(q)['totalItems'] == 0, q
print('PASS ligatures, punctuation, reversed names, contributor boundaries, excluded metadata and private content')
p1 = search('pagination')
p2 = search('pagination', 2)
assert p1['totalItems'] == 25 and len(p1['items']) == 20 and (len(p2['items']) == 5)
assert not {p['id'] for p in p1['items']} & {p['id'] for p in p2['items']}
assert search('pagination', 999)['page'] == 2
assert search('pagination', 'NaN')['page'] == 1
assert search('pagination')['items'] == p1['items']
call('/api/annuel/search?' + urllib.parse.urlencode({'q': 'a' * 201}), expected=400)
call('/api/annuel/search?' + urllib.parse.urlencode({'q': ' '.join(('word' + str(i) for i in range(13)))}), expected=400)
print('PASS bounded input and stable 20-result pagination')
auth = call('/api/collections/editors/auth-with-password', {'identity': 'editor@example.invalid', 'password': 'annuel-test-only-password-4928'})
token = auth['token']
student = next((s for p in search('emilie')['items'] for s in p['students'] if s['first_name'] == 'Émilie'))
sid = student['id']
call('/api/collections/students/records/' + sid, {'first_name': 'Renée', 'last_name': 'Nouveau', 'search_name': 'forgedneedle'}, token, 'PATCH')
assert search('renee nouveau')['totalItems'] > 0
assert search('emilie')['totalItems'] == 0
assert search('forgedneedle')['totalItems'] == 0
assert 'search_name' not in call('/api/collections/students/records/' + sid, token=token)
project = search('École')['items'][0]
call('/api/collections/projects/records/' + project['id'], {'name': 'Changedneedle', 'search_title': 'forgedneedle'}, token, 'PATCH')
assert search('changedneedle')['totalItems'] == 1
assert search('forgedneedle')['totalItems'] == 0
call('/api/collections/projects/records/' + project['id'], {'draft': True}, token, 'PATCH')
assert search('changedneedle')['totalItems'] == 0
call('/api/collections/students/records/' + sid, {'first_name': 'Émilie', 'last_name': 'D’Amoré'}, token, 'PATCH')
call('/api/collections/projects/records/' + project['id'], {'name': 'École', 'draft': False}, token, 'PATCH')
print('PASS edit hooks, student rename propagation, hidden derived fields, forged values overwritten, publication changes')
print('All search API checks passed.')

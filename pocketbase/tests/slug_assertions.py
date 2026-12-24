"""Runs only inside the disposable PocketBase integration test."""
import concurrent.futures
import re

# Reuse the test HTTP helpers and editor token after the search assertions.
state = globals()
call, search, token = state['call'], state['search'], state['token']

for collection in ['projects', 'students']:
    records = call('/api/collections/' + collection + '/records?perPage=200', token=token)['items']
    assert all(re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', r['slug']) for r in records)
    keys = [(r['year'], r['slug']) for r in records]
    assert len(set(keys)) == len(keys)
for collection, prefix, expected in [('projects', 'slugproject', 'slug-migration-collision'), ('students', 'slugstudent', 'collision-slug')]:
    assert call('/api/collections/' + collection + '/records/' + (prefix + '0001').ljust(15, '0'))['slug'] == expected
    assert call('/api/collections/' + collection + '/records/' + (prefix + '0002').ljust(15, '0'))['slug'] == expected + '-2'
assert call('/api/collections/projects/records/exacttitle00001')['slug'] == 'ecole'
assert call('/api/collections/projects/records/ligature0000001')['slug'] == 'loeuvre-coeur'
assert call('/api/collections/students/records/emilietest00000')['slug'] == 'emilie-damore'
assert all(p['slug'] and all(s['slug'] for s in p['students']) for p in search('ecole')['items'])
assert search('emilie')['students']['items'][0]['slug'] == 'emilie-damore'
print('PASS slug backfill, French accents, ligatures, apostrophes, uniqueness and search payloads')

created = []
def add(collection, data):
    record = create_project(data, token) if collection == 'projects' else call('/api/collections/' + collection + '/records', data, token, 'POST')
    created.append((collection, record['id']))
    return record
try:
    data = {'name': 'École', 'year': '2026', 'students': ['emilietest00000'], 'slug': 'forged'}
    a = add('projects', data)
    b = add('projects', data)
    assert [a['slug'], b['slug']] == ['ecole-2', 'ecole-3']
    other_year = add('projects', {**data, 'year': '2025'})
    assert other_year['slug'] == 'ecole'
    renamed = call('/api/collections/projects/records/' + a['id'], {'name': 'Titre différent', 'slug': 'forged-again'}, token, 'PATCH')
    assert renamed['slug'] == 'ecole-2'
    reserved = add('projects', {**data, 'name': 'exacttitle00001'})
    assert reserved['slug'] == 'exacttitle00001-2'
    student = add('students', {'first_name': 'Émilie', 'last_name': "D'Amoré", 'year': '2026', 'program': 'designprogram01'})
    assert student['slug'] == 'emilie-damore-2'
    changed = call('/api/collections/students/records/' + student['id'], {'first_name': 'Renommée', 'slug': ''}, token, 'PATCH')
    assert changed['slug'] == student['slug']
    fallback = add('projects', {**data, 'name': '!!!'})
    assert fallback['slug'] == 'projet'
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as executor:
        simultaneous = list(executor.map(lambda _: add('projects', {**data, 'name': 'Même titre simultané'}), range(6)))
    assert len({r['slug'] for r in simultaneous}) == 6
    print('PASS automatic creation, stable edits, suffix collisions, year scopes, ID reservations and concurrent writes')
finally:
    for collection, id in created:
        call('/api/collections/' + collection + '/records/' + id, token=token, method='DELETE', expected=204)

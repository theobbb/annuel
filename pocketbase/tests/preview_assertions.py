"""Preview access is read-only, explicitly authenticated, and excludes draft copies."""
import json
import urllib.request
import urllib.parse
import urllib.error

preview_token = 'annuel-preview-test-only'
def preview_call(path, headers=None, method='GET', data=None, expected=200):
    headers = {'Content-Type': 'application/json', **(headers or {})}
    body = json.dumps(data).encode() if data is not None else None
    try:
        with urllib.request.urlopen(urllib.request.Request(BASE + path, headers=headers, method=method, data=body)) as response:
            status, result = response.status, json.load(response)
    except urllib.error.HTTPError as e:
        status, result = e.code, json.load(e)
    assert status == expected, (path, status, result)
    return result

headers = {'X-Annuel-Preview': preview_token}
for bad_headers in [{}, {'X-Annuel-Preview': 'wrong'}, {'X-Annuel-Preview-Read': '1'}, {'X-Annuel-Preview': 'wrong', 'X-Annuel-Preview-Read': '1'}, {'Origin': 'https://annuel.3xw.ca'}]:
    preview_call('/api/collections/years/records/2027', bad_headers, expected=404)
    assert preview_call('/api/annuel/search?q=Privateyear', bad_headers)['totalItems'] == 0
assert preview_call('/api/collections/years/records/2027', headers)['draft'] is True
projects = preview_call('/api/collections/projects/records?' + urllib.parse.urlencode({'filter': 'year="2027" && draft=false', 'expand': 'students,students.projects(students).students'}), headers)['items']
assert projects and projects[0]['expand']['students'], projects
assert preview_call('/api/annuel/search?q=Privateyear', headers)['totalItems'] > 0
assert all(project['year'] == '2027' for project in preview_call('/api/annuel/search?q=Secretproject', headers)['items'])
preview_call('/api/collections/years/records/2027', headers, 'PATCH', {'draft': False}, expected=404)
assert preview_call('/api/collections/years/records/2027', headers)['draft'] is True
assert preview_call('/api/collections/student_accounts/records', headers)['items'] == []
assert preview_call('/api/collections/annuel_editions/records', headers)['items'] == []
assert preview_call('/api/collections/editors/records', headers, expected=403) is not None
# A preview read must not change any later unauthenticated/public request.
preview_call('/api/collections/years/records/2027', expected=404)
print('PASS preview credential reads unpublished years and expanded direct records, rejects forged markers and writes, and preserves public isolation')

"""Small real uploads for disposable PocketBase API fixtures."""
import base64
import json
import urllib.request

image_png = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j5XcAAAAASUVORK5CYII=')

def create_project(base, data, auth):
    boundary = 'annuel-project-fixture'
    body = bytearray()
    for key, value in data.items():
        if isinstance(value, (list, dict, bool)):
            value = json.dumps(value)
        body.extend(f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode())
    body.extend(f'--{boundary}\r\nContent-Disposition: form-data; name="files"; filename="media.png"\r\nContent-Type: image/png\r\n\r\n'.encode())
    body.extend(image_png)
    body.extend(f'\r\n--{boundary}--\r\n'.encode())
    with urllib.request.urlopen(urllib.request.Request(base + '/api/collections/projects/records', data=body, headers={'Authorization': auth, 'Content-Type': 'multipart/form-data; boundary=' + boundary})) as response:
        assert response.status == 200
        return json.load(response)

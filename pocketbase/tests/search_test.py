"""Run against a disposable database: python3 search_test.py /path/to/pocketbase."""
import sqlite3
import os
from pathlib import Path
import runpy
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request


def main():
    binary = str(Path(sys.argv[1]).resolve())
    tenant = Path(__file__).resolve().parents[1]
    with tempfile.TemporaryDirectory(prefix='annuel-search-test-') as directory:
        root = Path(directory)
        for kind in ['pb_migrations', 'pb_hooks']:
            shutil.copytree(tenant / kind, root / kind)
        # Minimal editor fixture; production supplies this through the CMS bundle.
        (root / 'pb_migrations/0000000001_test_editors.js').write_text('''
            migrate((app) => app.save(new Collection({
                id: 'pbc_4100000001', name: 'editors', type: 'auth',
                authRule: 'verified = true',
                passwordAuth: { enabled: true, identityFields: ['email'] }
            })));
        ''')
        # Seed before the search migration to exercise its backfill as well as hooks.
        shutil.copyfile(tenant / 'tests/search-fixtures.js', root / 'pb_migrations/1797422401a_test_records.js')
        flags = ['--dir=' + str(root / 'pb_data'),
                 '--migrationsDir=' + str(root / 'pb_migrations'),
                 '--hooksDir=' + str(root / 'pb_hooks'), '--automigrate=false']
        subprocess.run([binary, 'migrate', 'up', *flags], check=True, capture_output=True, timeout=30)
        with sqlite3.connect(root / 'pb_data/data.db') as db:
            expected = {'idx_annuel_projects_year_draft', 'idx_annuel_students_year_draft_name',
                        'idx_annuel_students_program_year_draft', 'idx_annuel_members_year_name'}
            actual = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type = 'index'")}
            assert expected <= actual, expected - actual
            for table, index in [('projects', 'idx_annuel_projects_year_draft'),
                                 ('students', 'idx_annuel_students_year_draft_name')]:
                plan = db.execute('EXPLAIN QUERY PLAN SELECT id FROM ' + table +
                                  ' WHERE year = ? AND draft = false', ['2026']).fetchall()
                assert any(index in row[3] for row in plan), plan
            print('PASS loading indexes exist and serve published year queries')
        with socket.socket() as listener:
            listener.bind(('127.0.0.1', 0))
            port = listener.getsockname()[1]
        origin = 'http://127.0.0.1:' + str(port)
        with (root / 'server.log').open('w') as log:
            server = subprocess.Popen([binary, 'serve', '--http=127.0.0.1:' + str(port),
                                       *flags, '--hooksWatch=false'], stdout=log, stderr=log)
            try:
                for _ in range(100):
                    try:
                        with urllib.request.urlopen(origin + '/api/health', timeout=1):
                            break
                    except (urllib.error.URLError, TimeoutError):
                        if server.poll() is not None:
                            raise RuntimeError('Test PocketBase exited before becoming ready')
                        time.sleep(0.05)
                else:
                    raise RuntimeError('Test PocketBase did not become ready')
                os.environ['ANNUEL_SEARCH_TEST_URL'] = origin
                runpy.run_path(str(tenant / 'tests/search_assertions.py'), run_name='__main__')
            finally:
                server.terminate()
                try:
                    server.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    server.kill()
                    server.wait()


if __name__ == '__main__':
    main()

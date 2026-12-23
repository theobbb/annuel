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
        if len(sys.argv) > 2:
            shared = Path(sys.argv[2]).resolve() / 'apps/cms/pocketbase'
            for kind in ['pb_migrations', 'pb_hooks']:
                for source in (shared / kind).glob('*.js'):
                    shutil.copyfile(source, root / kind / source.name)
        # Simulate an initialized edition from before year-ID registration.
        (root / 'pb_migrations/1797422407a_legacy_registration.js').write_text("""
            migrate((app) => {
                const year = new Record(app.findCollectionByNameOrId('years'));
                year.set('id', '2028'); year.set('draft', true); app.save(year);
                const edition = new Record(app.findCollectionByNameOrId('annuel_editions'));
                edition.set('year', '2028'); edition.set('registration_token', 'l'.repeat(64));
                edition.set('registration_open', false); edition.set('roadmap', ['edition']); app.save(edition);
            });
        """)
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
        (root / 'pb_migrations/1797422403a_test_slug_snapshot.js').write_text('''
            migrate((app) => {
                for (const name of ['projects', 'students']) {
                    app.db().newQuery('CREATE TABLE _slug_test_' + name + ' AS SELECT * FROM ' + name).execute();
                }
            });
        ''')
        flags = ['--dir=' + str(root / 'pb_data'),
                 '--migrationsDir=' + str(root / 'pb_migrations'),
                 '--hooksDir=' + str(root / 'pb_hooks'), '--automigrate=false']
        migration = subprocess.run([binary, 'migrate', 'up', *flags], capture_output=True, timeout=30)
        if migration.returncode:
            raise RuntimeError(migration.stdout.decode() + migration.stderr.decode())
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
            edition_columns = {row[1] for row in db.execute('PRAGMA table_info(annuel_editions)')}
            assert 'registration_token' not in edition_columns
            assert db.execute('SELECT registration_open FROM annuel_editions WHERE year="2028"').fetchone() == (0,)

            for name in ['projects', 'students']:
                columns = [row[1] for row in db.execute('PRAGMA table_info(_slug_test_' + name + ')')]
                current_columns = {row[1] for row in db.execute('PRAGMA table_info(' + name + ')')}
                retired = set(columns) - current_columns
                assert retired == ({'description', 'pronouns'} if name == 'students' else set()), retired
                columns = [column for column in columns if column in current_columns]
                columns = ','.join('"' + column + '"' for column in columns)
                before = db.execute('SELECT ' + columns + ' FROM _slug_test_' + name + ' ORDER BY id').fetchall()
                after = db.execute('SELECT ' + columns + ' FROM ' + name + ' ORDER BY id').fetchall()
                assert before == after, 'Slug backfill modified existing content in ' + name
                plan = db.execute('EXPLAIN QUERY PLAN SELECT id FROM ' + name + ' WHERE year = ? AND slug = ?', ['2026', 'ecole']).fetchall()
                assert any('idx_annuel_' + name + '_year_slug' in row[3] for row in plan), plan
            print('PASS slug backfill preserves all existing fields and installs unique lookup indexes')
        with socket.socket() as listener:
            listener.bind(('127.0.0.1', 0))
            port = listener.getsockname()[1]
        origin = 'http://127.0.0.1:' + str(port)
        with (root / 'server.log').open('w') as log:
            server = subprocess.Popen([binary, 'serve', '--http=127.0.0.1:' + str(port),
                                       *flags, '--hooksWatch=false'], stdout=log, stderr=log, env={**os.environ, 'ANNUEL_PREVIEW_TOKEN': 'annuel-preview-test-only'})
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
                search_state = runpy.run_path(str(tenant / 'tests/search_assertions.py'), run_name='__main__')
                runpy.run_path(str(tenant / 'tests/slug_assertions.py'), init_globals=search_state, run_name='__main__')
                search_state.update(runpy.run_path(str(tenant / 'tests/import_assertions.py'), init_globals=search_state, run_name='__main__'))
                runpy.run_path(str(tenant / 'tests/accounts_assertions.py'), init_globals=search_state, run_name='__main__')
                runpy.run_path(str(tenant / 'tests/preview_assertions.py'), init_globals=search_state, run_name='__main__')
                if os.environ.get('ANNUEL_WEBSITE_TEST') == '1':
                    runpy.run_path(str(tenant / 'tests/website_assertions.py'), init_globals=search_state, run_name='__main__')
                if len(sys.argv) > 2:
                    os.environ['ANNUEL_CMS_TEST_LOG'] = str(root / 'cms.log')
                    runpy.run_path(str(tenant / 'tests/cms_assertions.py'), init_globals={**search_state, 'sys': sys}, run_name='__main__')
            finally:
                server.terminate()
                try:
                    server.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    server.kill()
                    server.wait()


if __name__ == '__main__':
    main()

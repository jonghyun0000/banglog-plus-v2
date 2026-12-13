"""Download California reporter volumes from Harvard's public CC0 CAP archive.
For development/curation only. No authentication or credentials required.
"""
import concurrent.futures
import pathlib
import subprocess
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
CACHE = ROOT / '.local/cadata'
HOST = 'https://static.case.law/'

def download(reporter_vol):
    reporter, vol = reporter_vol
    file = CACHE / f'{reporter}-{vol}.zip'
    if file.is_file() and zipfile.is_zipfile(file):
        return
    dest = file.with_suffix('.zip.part')
    try:
        subprocess.run(['curl', '--proto', '=https', '-sfS', '--max-time', '60', '--retry', '2', '--retry-delay', '2',
            f'{HOST}{reporter}/{vol}.zip', '-o', str(dest)], check=True)
        if not zipfile.is_zipfile(dest):
            raise ValueError(f'Invalid archive for {reporter} v{vol}')
        dest.replace(file)
        print(file.stem, flush=True)
    finally:
        dest.unlink(missing_ok=True)

if __name__ == '__main__':
    CACHE.mkdir(exist_ok=True, parents=True)
    volumes = []
    for group in sys.argv[1:]:
        reporter, first, last = group.split(':')
        volumes.extend((reporter, vol) for vol in range(int(last),int(first)-1,-1))
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        futures = [pool.submit(download, pair) for pair in volumes]
        errors = [f.exception() for f in futures if f.exception()]
        if errors:
            raise SystemExit(errors)

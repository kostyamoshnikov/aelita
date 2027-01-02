"""Build the Pages file inventory from a clean Git checkout or an extracted Pages archive."""
import argparse,hashlib,json,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[2]
manifest=root/'site-release-v1.json'
data=json.loads(manifest.read_text())
args=argparse.ArgumentParser()
args.add_argument('--write',action='store_true')
args.add_argument('--archive',action='store_true')
opt=args.parse_args()
def digest(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
names=([p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file()] if opt.archive else subprocess.check_output(['git','ls-files','-z'],cwd=root).decode().split('\0'))
repo_only=['CNAME','_config.yml']
if not opt.archive and (root/'CNAME').read_text().strip()!='aelita-production.ru':raise ValueError('CNAME mismatch')
expected={n:digest(root/n) for n in sorted(names) if n and not n.startswith(('.github/','.git/')) and n not in [manifest.name,*repo_only]}
missing=set(data['files'])-set(expected)-set(repo_only)
if missing:raise ValueError('Review missing paths before updating: '+str(sorted(missing)))
for a in json.loads((root/'apps-current.json').read_text())['apps']:
 parts=[root/a['file']]
 if a['key']=='AELITA' and not parts[0].exists():
  folder=root/'app'/('android-'+a['versionName'])
  parts=[folder/f'p0{i}.part' for i in range(4)]
  if sorted(folder.glob('*.part'))!=parts:raise ValueError('Missing or extra APK parts')
 h=hashlib.sha256()
 for f in parts:
  with f.open('rb') as src:
   while block:=src.read(1024*1024):h.update(block)
 if sum(p.stat().st_size for p in parts)!=a['bytes'] or h.hexdigest()!=a['sha256']:raise ValueError(a['key'])
 print(a['key'],a['versionName'],'OK')
if opt.write:
 data['files']=expected
 data['repository_only']=repo_only
 manifest.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
elif expected!=data['files'] or repo_only!=data['repository_only']:
 raise SystemExit('Run python3 .github/release/verify.py --write before publication: '+str([n for n in expected if expected[n]!=data['files'].get(n)]))
print(len(expected),'public files OK')

from pathlib import Path
import json,zipfile
base=Path('.')
with zipfile.ZipFile(base/'Monsoon-Night.zip') as z:
 for file in z.namelist():
  dest=base/'build'/file
  if dest.exists() and dest.read_bytes()!=z.read(file):raise ValueError('Unexpected existing build file '+str(dest))
  z.extract(file,base/'build')
  assert dest.read_bytes()==z.read(file)
 print('Extracted',len(z.namelist()),'verified build files')
for v in (base/'dist').glob('**/*.js'):
 s=v.read_text()
 assert 'window.engine' not in s and 'bossTest' not in s
 print(v,len(s))

import json
from pathlib import Path
base=Path('captures')
for i,q in enumerate(['High','Medium','Low']):
    a=[]
    for name in ['street','ash','alpine','roof']:
        b=json.loads((base/f'16-{name}-{q}.json').read_text())
        a.append(b)
        for k,limit in [('triangles',[2000000,1000000,400000]),('calls',[800,500,250]),('textureMiB',[1000,600,256]),('physicsMax',[3,3,4])]:
            if b[k]>=limit[i]:print(name,q,k,b[k],'over',limit[i])
    print(q, 'fps',min(b['fps'] for b in a),max(b['fps'] for b in a), {k:max(b[k] for b in a) for k in ['calls','triangles','textureMiB','physicsMax','physicsP95']})

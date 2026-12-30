"""Run from the project root with scipy installed. Write raw imports separately from curated data."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote
import subprocess, json, sys, tempfile
import numpy as np
from scipy.io import loadmat
from scipy.io.wavfile import write
raw='https://raw.githubusercontent.com/'
cip='amini-allight/cipic-hrtf-database/7664a1a4fa1ab6b3e14502d1c28fa43a653e5a7f/'
iem='paulwasabii/measurements/81a4e09dc910684d595b9aeffa1f6b2409a4d8d2/'
def fetch(url,path):
    subprocess.run(['curl','-fsSL','--retry','2',raw+quote(url),'-o',str(path)],check=True)
def curve(name):
    curves=[]
    for side in 'LR':
        file=name+' '+side+'.txt'
        with tempfile.TemporaryDirectory() as t:
            p=Path(t)/file
            fetch(iem+file,p)
            a=np.loadtxt(p,comments='*',usecols=[0,1])
            x=np.interp(np.log([80,300,2000,4000,8000,1000]),np.log(a[:,0]),a[:,1])
            curves.append(x[:-1]-x[-1])
    return dict(name=name,db=np.mean(curves,axis=0).round(2).tolist(),usd=None,shellMm=None)
def subject(row):
    n=int(ids[row])
    with tempfile.TemporaryDirectory() as t:
        p=Path(t)/'ir.mat'
        fetch(cip+f'standard_hrir_database/subject_{n:03d}/hrir_final.mat',p)
        m=loadmat(p)
        # +/-40 degrees and front at elevation 0. Stereo impulse pairs, common scale.
        stereo=np.stack([m['hrir_'+s][[4,12,20],8,:] for s in 'lr'],axis=-1)
        write(f'data/{n}.wav',44100,(stereo.reshape(-1,2)*30000/abs(stereo).max()).round().astype('int16'))
    return dict(id=n,mm=(D[row]*10).round(2).tolist())
with ThreadPoolExecutor(5) as pool:
    if 'iem' in sys.argv:
        fetch(iem+'LICENSE','data/GPL.txt')
        names='7Hz Salnotes Zero|7Hz Salnotes Dioko|7Hz Timeless|Moondrop Aria|Moondrop Chu|Moondrop Aria Snow|Moondrop Stellaris|DUNU SA6|DUNU EST112|Tanchjim Ola|Tanchjim Oxygen|Tangzu Heyday|Tangzu Waner|Truthear Hola|Kiwi Ears Orchestra Lite|Kiwiears Cadenza'.split('|')
        Path('data/import.json').write_text(json.dumps(list(pool.map(curve,names)),indent=2))
    if 'cipic' in sys.argv:
        fetch(cip+'read_me.txt','data/CIPIC.txt')
        with tempfile.TemporaryDirectory() as t:
            p=Path(t)/'anthro.mat'
            fetch(cip+'anthropometry/anthro.mat',p)
            m=loadmat(p)
        ids=m['id'].ravel()
        D=m['D'][:,[2,0,10,8]]
        rows=[i for i,n in enumerate(ids) if n not in [21,165] and np.isfinite(D[i]).all()]
        Path('data/subjects.json').write_text(json.dumps(list(pool.map(subject,rows)),indent=2))

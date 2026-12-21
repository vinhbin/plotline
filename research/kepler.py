"""Reproduce the full quality-zero Kepler Q0 record for KIC 11446443. Python 3."""
from pathlib import Path
from urllib.request import urlopen
from hashlib import sha256
from statistics import median
from struct import unpack_from
from math import isfinite
import sys
url="https://archive.stsci.edu/missions/kepler/lightcurves/0114/011446443/kplr011446443-2009131105131_llc.fits"
data=Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else urlopen(url,timeout=30).read()
# Parse only the exact archived revision. Offsets apply to this BINTABLE only.
assert sha256(data).hexdigest()=='e1699c5dd0089c35d908b711b302f72ba974edc68e030dae3e9a65d5065f7d0c'
assert b"KEPLERID=             11446443" in data[:5760]
assert b"PDCSAP_FLUX" in data[5760:20160]
rows=[]
for i in range(476):
    offset=20160+100*i
    t=unpack_from('>d',data,offset)[0]
    flux,quality=unpack_from('>f4xi',data,offset+32)
    if quality==0 and isfinite(t) and isfinite(flux) and flux>0: rows.append((t,flux))
scale=median(f for _,f in rows)
ys=[(round(24*(t-rows[0][0]),4),round(100*f/scale,5)) for t,f in rows]
out=Path(__file__).with_name('Kepler.csv')
out.write_text('Hours,Brightness (% of median)\n'+''.join(f'{x:.4f},{y:.5f}\n' for x,y in ys),encoding='ascii')
print(len(rows), 'retained. Start/end',ys[0],ys[-1], 'minimum',min(ys,key=lambda x:x[1]),'median flux',scale)
print('Times below 99.2%', [x for x,y in ys if y<99.2])

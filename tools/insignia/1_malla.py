import json,struct,sys,numpy as np
from PIL import Image
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);o=28+n
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5126:'<f4',5125:'<u4'}[a['componentType']];c={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
    return np.frombuffer(b,t,a['count']*c,o+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
P,N,U,I=acc(0),acc(2),acc(1),acc(3).reshape(-1,3)
np.savez('mesh.npz',P=P,N=N,U=U,I=I)
print(P.shape,I.shape)

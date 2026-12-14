import json,sys,collections,itertools
# Derivative of aourednik/historical-basemaps (GPL-3.0).
# Run in a directory containing the upstream geojson files renamed {year}map.json.
from PIL import Image,ImageDraw
out={}
for y in [100,400,800,1200,1300,1500,1700,1800,1914,1945,1960]:
 im=Image.new("I",(180,90))
 draw=ImageDraw.Draw(im)
 names=['']
 for f in json.load(open(str(y)+'map.json'))['features']:
  p=f['properties']
  name=p.get('NAME')
  g=f['geometry']
  if not name or not any(v in name.lower() for v in ('empire','dynasty','vijayanagara','confederacy','caliphate','khanate','france','india','china','byzant','persia','spain','japan','england','kingdom','germany','united states','russia','soviet','abbasid','mali','songhai','ethiopia','brazil','canada','australia','portugal','delhi','goryeo','korea','tibet','egypt','ottoman','poland','mexico','austria','pakistan','tang ','han ','song ','mamluk','yuan','qing ','khmer','timurid','chagatai','mongol','italy','indonesia','ghana','peru')) or not g or name in ('Unclaimed','Unknown','None'):continue
  if name not in names:names.append(name)
  for poly in (g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]):
   if g['type'] not in ['MultiPolygon','Polygon']:continue
   draw.polygon([((x+180)/2,(90-z)/2) for x,z,*_ in poly[0]],fill=names.index(name))
 ids=list(im.getdata())
 top=[a for a,b in collections.Counter(ids).most_common() if a and b>3][:46]
 values=''.join(chr(65+top.index(v)) if v in top else '-' for v in ids)
 out[y]=[[names[t] for t in top],''.join(str(len(list(gr)))+v for v,gr in itertools.groupby(values))]
print(json.dumps(out,separators=(',',':')))
"""Pull the DJ's animation clips out of a room export into a file of their own.

  python3 scripts/extract-dj-clips.py public/models/mission_interior.glb public/models/dj_clips.glb

Keeps only the clips and the (empty) nodes they move; no meshes, skins or textures.
"""
import json, struct, sys

src, dst = sys.argv[1:3]
b = open(src, 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
j, data = json.loads(b[20:20 + n]), b[28 + n:]
out = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [],
       'animations': [], 'accessors': [], 'bufferViews': []}
blob, nodes, accs = bytearray(), {}, {}
SIZE = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}
WIDTH = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def node(i):
    if i not in nodes:
        nodes[i] = len(out['nodes'])
        out['nodes'].append({'name': j['nodes'][i]['name']})
        out['scenes'][0]['nodes'].append(nodes[i])
    return nodes[i]

def accessor(i):
    if i not in accs:
        a = dict(j['accessors'][i]); v = j['bufferViews'][a['bufferView']]
        assert 'byteStride' not in v and 'sparse' not in a
        start = v.get('byteOffset', 0) + a.pop('byteOffset', 0)
        size = a['count'] * SIZE[a['componentType']] * WIDTH[a['type']]
        while len(blob) % 4: blob.append(0)
        out['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': size})
        blob.extend(data[start:start + size])
        a['bufferView'] = len(out['bufferViews']) - 1
        accs[i] = len(out['accessors']); out['accessors'].append(a)
    return accs[i]

for a in j['animations']:
    out['animations'].append({'name': a['name'],
        'samplers': [{**s, 'input': accessor(s['input']), 'output': accessor(s['output'])} for s in a['samplers']],
        'channels': [{'sampler': c['sampler'], 'target': {'node': node(c['target']['node']), 'path': c['target']['path']}} for c in a['channels']]})
while len(blob) % 4: blob.append(0)
out['buffers'] = [{'byteLength': len(blob)}]
head = json.dumps(out, separators=(',', ':')).encode()
head += b' ' * (-len(head) % 4)
with open(dst, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(blob)))
    f.write(struct.pack('<I4s', len(head), b'JSON') + head + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
print(dst, 28 + len(head) + len(blob), 'bytes:', ', '.join(a['name'] for a in out['animations']))

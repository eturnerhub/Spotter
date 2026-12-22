# The figure's body

`src/figmesh.js` is generated here. The app itself never downloads anything: the shape is packed into that file.

1. `pip download anny --no-deps -d /tmp/anny && unzip /tmp/anny/*.whl -d /tmp/annyx` (only its `data/mpfb2` folder is used: the MakeHuman base mesh and targets, public domain, CC0 1.0)
2. `python3 tools/body/export.py` (needs numpy, scipy and gcc; set `MH_DATA` if the data is somewhere else)
3. `python3 build.py`

- mh.py reads the mesh and its body-shape targets. rest.py puts a body into the app's rest pose and bone lengths.
- cage.py cuts the head and hands, builds the plain mannequin head and smooths the chest, navel and midline.
- hands.py poses the three hands (open, relaxed, gripping). export.py packs it all, with joint weights and occlusion (ao.c).

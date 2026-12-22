# The figure's body

`src/figmesh.js` is generated here. The app itself never downloads anything: the shape is packed into that file.

1. `pip download anny --no-deps -d /tmp/anny && unzip /tmp/anny/*.whl -d /tmp/annyx` (only its `data/mpfb2` folder is used: the MakeHuman base mesh and targets, public domain, CC0 1.0)
2. `pip install numpy scipy pypardiso` (gcc is needed too)
3. `python3 tools/body/export.py` (set `MH_DATA` if the data is somewhere else). The first run simulates every joint pose and takes about half an hour; the results are kept in `/tmp/spotter_raw` (`SPOTTER_RAW`), so later runs take under a minute. Empty that folder after changing the resting body or a simulation.
4. `python3 build.py`

- mh.py reads the mesh and its body-shape targets. rest.py puts a body into the app's rest pose and bone lengths.
- cage.py cuts the head and hands, builds the plain mannequin head and smooths the chest, navel, collarbones and midline.
- hands.py poses the three hands (open, relaxed, gripping).
- flesh.py and tissue.c fill the body with small cells of soft tissue that keep their volume, turn the bones inside and let the tissue settle. sho.py, hip.py and hinge.py (elbow and knee) hold the bones, the poses and a last smoothing for each joint. joints.py turns the results into the corrections the app mixes.
- export.py packs it all, with joint weights and occlusion (ao.c).

# Third-party notices: Unitree G1 policy locomotion

This Studio feature adapts the browser-side MuJoCo/WASM locomotion implementation from:

- **center-of-mass** — Copyright the authors of `dundysm/center-of-mass`, Apache License 2.0. Source pinned to commit `a00633fd42655a0c931d40d34b50c3315b4a6fd5`.
- **Unitree RL Mjlab G1 model and trained velocity policy** — Copyright Unitree Robotics and contributors, Apache License 2.0. Policy source: `unitreerobotics/unitree_rl_mjlab@1425b15`, `deploy/robots/g1/config/policy/velocity/v0`.
- **MuJoCo** — Apache License 2.0.
- **Three.js** — MIT License.

The MuJoCo G1 MJCF, meshes, policy weights, and policy metadata are fetched at runtime from the pinned `dundysm/center-of-mass` commit in `src/app/physical-ai-studio/UnitreeG1PolicyRuntime.ts`. The original repository and Unitree model license texts are retained as separate files in this directory.

The runtime implementation in this repository is an adaptation. The physics model and policy weights are unmodified upstream assets. See the upstream repository history and the included license texts for exact copyright holders and terms.

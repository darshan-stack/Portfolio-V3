# Physical AI Studio — Robot CAD assets

## Robot model

The default robot is **Alexander Koch's low_cost_robot** arm. The viewport does not synthesize or approximate its shape: it downloads the project's original STL link meshes and assembles them into a jointed robot using the source URDF visual origins and revolute-joint transforms.

- Source repository: https://github.com/AlexanderKoch-Koch/low_cost_robot
- Pinned asset revision: `0602b0c1e6a67d8f6ab96f81d1378639018d98af`
- Hardware/source repository license: MIT
- License file: https://github.com/AlexanderKoch-Koch/low_cost_robot/blob/0602b0c1e6a67d8f6ab96f81d1378639018d98af/LICENSE
- URDF source: https://github.com/AlexanderKoch-Koch/low_cost_robot/blob/0602b0c1e6a67d8f6ab96f81d1378639018d98af/simulation/low_cost_robot/low-cost-arm.urdf
- MuJoCo MJCF source: https://github.com/AlexanderKoch-Koch/low_cost_robot/blob/0602b0c1e6a67d8f6ab96f81d1378639018d98af/simulation/low_cost_robot/low_cost_robot.xml

The original mesh parts used by the browser are:

- `base_link.stl`
- `first-bracket-motor_1.stl`
- `shoulder-to-elbow-motor_v1_1.stl`
- `elbow-to-wrist-motor-reference_v1_1.stl`
- `gripper-static-motor_v2_1.stl`
- `gripper-moving-part-dumb_v2_1.stl`

The source URDF defines five revolute joints. The editor exposes base yaw, shoulder, elbow, wrist and gripper controls. Joint/link positions, axes and visual mesh offsets are taken from that URDF; STL files are exported in millimetres and are scaled by the URDF's `0.001` factor to metres. The URDF's Z-up robot frame is rotated into the Three.js Y-up scene.

## Runtime loading

Three.js and its STLLoader addon are loaded as ES modules from jsDelivr. CAD STL files are fetched from `raw.githubusercontent.com` at the pinned source revision. This keeps the portfolio's dependency lockfile unchanged and avoids copying upstream CAD files into this repository.

A browser/network policy must allow both CDN hosts. If loading fails, the viewport displays an explicit asset-loading error rather than substituting a generated model.

## Scope and limitations

- These are the original visual STL CAD meshes, assembled using the URDF's visual link frames and revolute-joint hierarchy.
- This browser view is a visual/kinematic model. It does **not** run the upstream MuJoCo XML, URDF collision meshes, inertial dynamics, torque control or a rigid-body contact solver.
- It does not connect to a physical Koch arm or claim hardware compatibility.
- The scene's generic primitives and play/pause floor settling are workspace demonstrations, not verified physical simulation.

## Attribution

Copyright © 2024 Alexander Koch. The upstream repository includes an MIT license. The MIT copyright and permission notice must be retained with any redistribution of the upstream model files or substantial portions of them. This workspace links to the upstream files instead of vendoring the CAD meshes.

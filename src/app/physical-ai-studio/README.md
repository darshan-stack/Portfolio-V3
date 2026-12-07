# Physical AI Studio — Robot CAD assets

## Robot model

The default robot is **Alexander Koch's low_cost_robot** arm. The viewport does not synthesize or approximate its shape: it downloads the project's original STL link meshes and assembles them into a jointed robot using the source URDF visual origins and revolute-joint transforms.

- Source repository: https://github.com/AlexanderKoch-Koch/low_cost_robot
- Pinned asset revision: `0602b0c1e6a67d8f6ab96f81d1378639018d98af`
- Hardware/source repository license: MIT
- License file: https://github.com/AlexanderKoch-Koch/low_cost_robot/blob/0602b0c1e6a67d8f6ab96f81d1378639018d98af/LICENSE
- URDF source: https://github.com/AlexanderKoch-Koch/low_cost_robot/blob/0602b0c1e6a67d8f6ab96f81d1378639018d98af/simulation/low_cost_robot/low-cost-arm.urdf
- MuJoCo MJCF source: https://github.com/AlexanderKoch-Koch/low_cost_robot/blob/0602b0c1e6a67d8f6ab96f81d1378639018d98af/simulation/low_cost_robot/low_cost_robot.xml

The original mesh parts used by the browser are loaded from `simulation/low_cost_robot/assets/`:

- `base_link.stl`
- `first-bracket-motor_1.stl`
- `shoulder-to-elbow-motor_v1_1.stl`
- `elbow-to-wrist-motor-reference_v1_1.stl`
- `gripper-static-motor-pt1.stl`
- `gripper-static-motor-pt2.stl`
- `gripper-moving-part-dumb_v2_1.stl`

The source URDF defines five revolute joints. The editor exposes base yaw, shoulder, elbow, wrist and gripper controls. Joint/link positions, axes and visual mesh offsets are taken from that URDF; STL files are exported in millimetres and are scaled by the URDF's `0.001` factor to metres. The URDF's Z-up robot frame is rotated into the Three.js Y-up scene.

## Runtime loading

Three.js is loaded as an ES module from jsDelivr. The original CAD STL files are fetched from jsDelivr's GitHub CDN, with `raw.githubusercontent.com` as a fallback, at the pinned source revision. A small local binary/ASCII STL parser builds Three.js buffer geometries; this avoids importing the Three.js STLLoader addon from a CDN where its bare `three` import is not resolvable by browsers without an import map. This keeps the portfolio's dependency lockfile unchanged and avoids copying upstream CAD files into this repository.

The viewport displays a filename-specific loading error if both asset sources fail; it never substitutes a generated model.

## Scope and limitations

- These are the original visual STL CAD meshes, assembled using the URDF's visual link frames and revolute-joint hierarchy.
- This browser view is a visual/kinematic model. It does **not** run the upstream MuJoCo XML, URDF collision meshes, inertial dynamics, torque control or a rigid-body contact solver.
- It does not connect to a physical Koch arm or claim hardware compatibility.
- The scene's generic primitives and play/pause floor settling are workspace demonstrations, not verified physical simulation.

## Attribution

Copyright © 2024 Alexander Koch. The upstream repository includes an MIT license. The MIT copyright and permission notice must be retained with any redistribution of the upstream model files or substantial portions of them. This workspace links to the upstream files instead of vendoring the CAD meshes.


## Webcam hand-control pick and place

The Studio includes an opt-in webcam controller powered by Google's MediaPipe Tasks Vision Hand Landmarker for Web. The browser loads the pinned `@mediapipe/tasks-vision@0.10.14` runtime and the official Hand Landmarker model from Google's model hosting.

- Click **Enable webcam** and grant camera permission. The feature requires HTTPS (or localhost).
- Move the centre of your palm to steer the virtual arm's base/shoulder controls and the workspace pick target.
- Pinch thumb and index finger near an object to pick it up; keep pinching while moving; release to place it.
- A hand-landmark overlay and live state are shown in the camera preview.
- Camera frames and landmarks are processed in the current browser session. This feature does not record or upload camera video.
- Stop camera to end the stream. Leaving the page also stops the camera tracks.

The hand controller is a browser-side interaction demo. Pick-and-place moves the selected scene object in the Three.js workspace and updates the arm's visual joint controls; it is not a calibrated inverse-kinematics controller, rigid-body physics simulation, or connection to a physical robot. Keep physical hardware disconnected from this browser-only demo.


## Moving objects with the cursor

- Point at a cube, sphere, or cylinder in the 3D viewport and press/hold the mouse button (or touch and hold on a touch device).
- Drag the object to move it across the ground plane; release to finish placing it.
- Drag empty viewport space to orbit the camera. Use the mouse wheel/pinch gesture to zoom.
- Selecting an object also opens its Inspector controls for name, colour, position and scale.

## Webcam pick-and-place quick start

- In the Inspector, scroll to **Webcam arm control**, click **Enable webcam**, and grant camera permission.
- Keep one hand visible in the preview. Move the palm to steer the target in the scene.
- Move close to an object and pinch thumb + index finger to pick it up. Continue pinching to carry it, then release to place it.
- Camera access requires HTTPS or localhost. Use good lighting and keep the hand in frame.
- This is a visual browser demo, not a physical robot controller or a calibrated physics/IK simulation.

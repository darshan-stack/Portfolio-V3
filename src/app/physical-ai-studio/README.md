# Physical AI Studio — V1 scope

This route is an early browser-first robotics playground, intentionally much smaller than Isaac Sim.

## Current prototype
- Procedural educational 4-axis arm model.
- Browser 3D viewport with orbit, pan and zoom.
- Add cube, sphere and cylinder scene objects.
- Select objects and edit colour, size and X/Z placement through the inspector.
- Joint angle sliders and gripper open/close controls.
- Export scene configuration as JSON.

## Not yet implemented
- Rigid-body physics and collision-driven grasping.
- True drag-and-drop object transforms in the viewport.
- Webcam hand tracking.
- AI Copilot and MCP server.
- ROS 2 / physical robot bridge.

## Engineering boundaries
The arm is a procedural visual/kinematic demonstration, not a calibrated robot model. The browser scene is not a high-fidelity dynamics simulator. No physical hardware is connected.

## Next milestones
1. Implement pointer-based object transform controls and simple task animation.
2. Add MediaPipe hand tracking with browser-local camera processing.
3. Add a local MCP server exposing scene-safe operations.
4. Explore optional MuJoCo/ROS 2 bridge only after browser workflows are stable.

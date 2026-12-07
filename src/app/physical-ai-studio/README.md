# Physical AI Studio — V1 scope

This route is an early browser-first robotics playground, intentionally much smaller than Isaac Sim.

## Current prototype
- Procedural educational 4-axis arm model.
- Dependency-free isometric SVG tabletop viewport.
- Add cube, sphere and cylinder scene objects.
- Select objects and edit colour, size and X/Z placement through the inspector.
- Joint angle sliders and gripper open/close controls.
- Export scene configuration as JSON.

## Not yet implemented
- Rigid-body physics and collision-driven grasping.
- Direct object dragging in the viewport.
- Webcam hand tracking.
- AI Copilot and MCP server.
- ROS 2 / physical robot bridge.

## Engineering boundaries
The arm is a procedural visual/kinematic demonstration, not a calibrated robot model. The browser scene is not a high-fidelity dynamics simulator. No physical hardware is connected.

## Next milestones
1. Add pointer-based object dragging and simple pick-and-place animation.
2. Add MediaPipe hand tracking with browser-local camera processing.
3. Add a local MCP server exposing scene-safe operations.
4. Explore optional MuJoCo/ROS 2 bridge only after browser workflows are stable.

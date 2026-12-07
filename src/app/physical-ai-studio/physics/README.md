# Browser manipulation runtime attribution

The Studio manipulation runtime adapts the browser-side physics and control architecture from [advaithdasu/hand-control-robot](https://github.com/advaithdasu/hand-control-robot), licensed under the MIT License.

Adapted modules: Rapier/Three.js arm-scene physics, scripted pick-and-place autopilot, damped-least-squares inverse kinematics, and forward kinematics. The existing Studio robot CAD assembly remains the Alexander Koch low_cost_robot model and is not replaced by the reference arm. The reference's 6-DOF kinematic model is not a calibrated model of the Koch robot; integration work must map and validate its joint chain before calling it physically accurate for the CAD robot.

Copyright (c) 2026 Advaith Dasu — MIT License. See LICENSE.reference.

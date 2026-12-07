# Physics runtime attribution

The current Physical AI Studio uses the self-contained browser-side Rapier runtime in `../StudioPhysicsRuntime.tsx`. It is loaded on the client and does not import the legacy TypeScript port previously kept in this directory.

The legacy adapted modules from [advaithdasu/hand-control-robot](https://github.com/advaithdasu/hand-control-robot) were removed from the active source tree because their local imports and dependencies were incomplete. The MIT notice is retained here for provenance of that earlier adaptation; it does not imply that the current Rapier runtime is a port of that repository.

The main Studio CAD viewport continues to use the Alexander Koch `low_cost_robot` STL/URDF visual assembly. The Rapier sandbox is a separate kinematic-arm proxy and rigid-body testbed; it is not a calibrated physical twin of that CAD model.

# Physical AI Studio — ROS 2 LiDAR mapping

The browser viewport subscribes to ROS 2 data through **rosbridge_suite** using the ROSLIB JavaScript client.

## ROS topics

- `/scan` — `sensor_msgs/msg/LaserScan` (live 2D lidar rays, sensor frame)
- `/map` — `nav_msgs/msg/OccupancyGrid` (SLAM occupancy map, map frame)
- `/tf` and `/tf_static` — `tf2_msgs/msg/TFMessage` (frame tree for map/odom/base/sensor transforms)

The browser visualizes incoming messages only. Mapping and localization are performed by ROS 2. For 2D SLAM, use [slam_toolbox](https://github.com/SteveMacenski/slam_toolbox) with Nav2. This repository has been tested in the ROS 2 ecosystem and supports LaserScan + odometry input, pose-graph scan matching, loop closure and map publication.

## Connect

Install and launch a ROS 2 simulator/robot stack with the topics above, plus rosbridge websocket:

```bash
sudo apt update
sudo apt install ros-${ROS_DISTRO}-rosbridge-server
ros2 launch rosbridge_server rosbridge_websocket_launch.xml
```

The default WebSocket endpoint is `ws://localhost:9090`. For a remote browser, use a secure `wss://` endpoint and ensure the bridge is reachable. Do not expose a ROS bridge directly to the public internet without authentication, network restrictions and TLS.

In the Studio's **LiDAR mapping** panel, enter the WebSocket URL and topic names and select **Connect ROS 2**.

## Example simulator reference

[Cyberbotics Webots ROS 2](https://github.com/cyberbotics/webots_ros2) includes a TurtleBot3 Burger world with LDS-01 lidar and mapped environment assets. The example provides the simulation side; configure the robot launch so it publishes a LaserScan topic and odometry/TF for SLAM. The Studio subscribes to `/tf` and `/tf_static`, resolves chained frame transforms, places the robot from `map -> base_link` (or `map -> base_footprint`), and transforms LiDAR points from their `header.frame_id` into the map frame.

## Browser visualization implementation reference

[RobotWebTools/ros3djs](https://github.com/RobotWebTools/ros3djs) provides ROS browser visualization patterns and implementations for LaserScan, PointCloud2 and OccupancyGrid clients. This Studio uses Three.js directly to render the ROS message data in the existing viewport.

## Important limitations

- No physical sensor or real robot is bundled with the hosted website.
- Without a running ROS 2 publisher the live map and scan remain empty; the local 3D robot/scene is a separate visual demo.
- TF synchronization is visualization-grade and uses the latest received transforms; message-time interpolation, extrapolation and motion compensation are not implemented. It is not suitable for metric navigation or safety-critical control.
- SLAM quality depends on correct timestamps, odometry, TF tree, scan extrinsics, QoS, scan rate and the ROS 2 mapping configuration.

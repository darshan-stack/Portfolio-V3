import { Project } from '@/types/project';
import Image from 'next/image';

export const projects: Project[] = [
  {
    title: 'vLLM - High-Performance LLM Inference',
    description:
      'Technical case study of vLLM’s PagedAttention and continuous batching, with upstream benchmark results attributed separately from this fork.',
    image: '/projects/vllm.png',
    link: 'https://github.com/darshan-stack/vllm',
    technologies: [
      {
        name: 'Python',
        icon: (
          <Image src="/skills/python.svg" alt="Python" width={20} height={20} />
        ),
      },
      {
        name: 'PyTorch',
        icon: (
          <Image
            src="/skills/pytorch.svg"
            alt="PyTorch"
            width={20}
            height={20}
          />
        ),
      },
      {
        name: 'CUDA',
        icon: (
          <Image src="/skills/cuda.svg" alt="CUDA" width={20} height={20} />
        ),
      },
      {
        name: 'Docker',
        icon: (
          <Image src="/skills/docker.svg" alt="Docker" width={20} height={20} />
        ),
      },
    ],
    github: 'https://github.com/darshan-stack/vllm',
    live: 'https://github.com/vllm-project/vllm',
    details: true,
    projectDetailsPageSlug: '/projects/vllm-optimization',
    isWorking: true,
  },
  {
    title: 'Auto-R - Autonomous Lunar Rover Navigation',
    description:
      'ROS 2 lunar-rover autonomy system combining frontier exploration, SLAM, Nav2 path planning, hazard detection, and Isaac Sim.',
    image: '/projects/auto-r.png',
    link: 'https://github.com/darshan-stack/Auto-R',
    technologies: [
      {
        name: 'ROS2',
        icon: <Image src="/skills/ros.svg" alt="ROS2" width={20} height={20} />,
      },
      {
        name: 'Python',
        icon: (
          <Image src="/skills/python.svg" alt="Python" width={20} height={20} />
        ),
      },
      {
        name: 'OpenCV',
        icon: (
          <Image src="/skills/opencv.svg" alt="OpenCV" width={20} height={20} />
        ),
      },
    ],
    github: 'https://github.com/darshan-stack/Auto-R',
    live: 'https://github.com/darshan-stack/Auto-R',
    details: true,
    projectDetailsPageSlug: '/projects/auto-r-robotics',
    isWorking: true,
  },
  {
    title: 'Serverless S3 Security Checker',
    image: '/projects/serverless-s3-security-checker.svg',
    description:
      'Event-driven AWS security auditing that checks S3 configurations and reports findings through serverless notifications.',
    technologies: [
      { name: 'AWS Lambda' },
      { name: 'Amazon S3' },
      { name: 'EventBridge' },
      { name: 'SNS' },
      { name: 'Terraform' },
    ],
    github: 'https://github.com/darshan-stack/Serverless-S3-Security-Checker-',
    details: true,
    projectDetailsPageSlug: '/projects/serverless-s3-security-checker',
    isWorking: true,
  },
  {
    title: 'Containerized CI/CD Pipeline',
    image: '/projects/containerized-cicd-pipeline.svg',
    description:
      'Container delivery workflow with automated builds, Kubernetes deployment, vulnerability scanning, SBOM generation, observability, and rollback practices.',
    technologies: [
      { name: 'Docker' },
      { name: 'GitHub Actions' },
      { name: 'Kubernetes' },
      { name: 'Trivy' },
      { name: 'SBOM' },
    ],
    github: 'https://github.com/darshan-stack/CI-CD-Pipeline-for-a-Containerized-App',
    details: true,
    projectDetailsPageSlug: '/projects/containerized-cicd-pipeline',
    isWorking: true,
  },
  {
    title: 'LLM Concepts - Concurrent Request Handling',
    description:
      'A focused Jupyter notebook demonstrating concurrent request handling in a simulated LLM gateway with Python threads.',
    image: '/projects/llm-concepts.png',
    link: 'https://github.com/darshan-stack/LLM-Concepts',
    technologies: [
      {
        name: 'Python',
        icon: (
          <Image src="/skills/python.svg" alt="Python" width={20} height={20} />
        ),
      },
      {
        name: 'Jupyter',
        icon: (
          <Image
            src="/skills/jupyter.svg"
            alt="Jupyter"
            width={20}
            height={20}
          />
        ),
      },
    ],
    github: 'https://github.com/darshan-stack/LLM-Concepts',
    live: 'https://github.com/darshan-stack/LLM-Concepts',
    details: true,
    projectDetailsPageSlug: '/projects/llm-concepts',
    isWorking: true,
  },
  {
    title: 'ROS 2 Inference Deadline Guard',
    description:
      'Bounded-latency ROS 2 inference runtime with latest-frame queuing, output-age gating, watchdog recovery, and explicit degraded mode.',
    image: '/projects/ros2-inference-deadline-guard.jpg',
    technologies: [
      { name: 'ROS 2' },
      { name: 'C++' },
      { name: 'ONNX Runtime' },
      { name: 'ros2_tracing' },
    ],
    details: true,
    projectDetailsPageSlug: '/projects/ros2-inference-deadline-guard',
  },
  {
    title: 'Quantization Calibration Audit',
    description:
      'Slice-level FP32-versus-INT8 audit tooling for edge-perception models, including calibration coverage and regression gates.',
    image: '/projects/quantization-calibration-audit.jpg',
    technologies: [
      { name: 'Python' },
      { name: 'PyTorch' },
      { name: 'ONNX Runtime' },
      { name: 'OpenCV' },
    ],
    details: true,
    projectDetailsPageSlug: '/projects/quantization-calibration-audit',
  },
  {
    title: 'Linux Kernel Module & I2C Sensor Driver',
    description:
      'Linux character/platform driver for an I2C IMU, with Device Tree bindings, sysfs/ioctl access, and interrupt-driven data-ready handling.',
    image: '/projects/linux-i2c-sensor-driver.jpg',
    technologies: [
      { name: 'C' },
      { name: 'Linux Kernel' },
      { name: 'I2C' },
      { name: 'Device Tree' },
    ],
    details: true,
    projectDetailsPageSlug: '/projects/linux-i2c-sensor-driver',
  },
  {
    title: 'Linux Kernel Observability Toolkit',
    description:
      'CO-RE eBPF trace-integrity checks paired with read-only cgroup v2 and PSI timelines for resource-pressure diagnosis.',
    image: '/projects/linux-kernel-observability-toolkit.jpg',
    technologies: [
      { name: 'C' },
      { name: 'eBPF' },
      { name: 'libbpf CO-RE' },
      { name: 'cgroup v2' },
    ],
    details: true,
    projectDetailsPageSlug: '/projects/linux-kernel-observability-toolkit',
  },
  {
    title: 'ROS2 Triager',
    description:
      'CLI diagnostics and Git-based regression tooling for ROS 2 interface mismatches, runtime failures, and timing/configuration issues.',
    image: '/projects/ros2-triager.jpg',
    technologies: [
      { name: 'ROS 2' },
      { name: 'Python' },
      { name: 'Git' },
      { name: 'Diagnostics' },
    ],
    github: 'https://github.com/darshan-stack/ros2-triager',
    details: true,
    projectDetailsPageSlug: '/projects/ros2-triager',
  },
];

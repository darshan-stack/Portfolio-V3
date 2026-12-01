import { Project } from '@/types/project';
import Image from 'next/image';

export const projects: Project[] = [
    {
        title: 'vLLM - High-Performance LLM Inference',
        description: 'Technical case study of vLLM’s PagedAttention and continuous batching, with upstream benchmark results attributed separately from this fork.',
        image: '/projects/vllm.png',
        link: 'https://github.com/darshan-stack/vllm',
        technologies: [
            { name: 'Python', icon: <Image src="/skills/python.svg" alt="Python" width={20} height={20} /> },
            { name: 'PyTorch', icon: <Image src="/skills/pytorch.svg" alt="PyTorch" width={20} height={20} /> },
            { name: 'CUDA', icon: <Image src="/skills/cuda.svg" alt="CUDA" width={20} height={20} /> },
            { name: 'Docker', icon: <Image src="/skills/docker.svg" alt="Docker" width={20} height={20} /> },
        ],
        github: 'https://github.com/darshan-stack/vllm',
        live: 'https://github.com/vllm-project/vllm',
        details: true,
        projectDetailsPageSlug: '/projects/vllm-optimization',
        isWorking: true,
    },
    {
        title: 'Auto-R - Autonomous Lunar Rover Navigation',
        description: 'ROS 2 lunar-rover autonomy system combining frontier exploration, SLAM, Nav2 path planning, hazard detection, and Isaac Sim.',
        image: '/projects/auto-r.png',
        link: 'https://github.com/darshan-stack/Auto-R',
        technologies: [
            { name: 'ROS2', icon: <Image src="/skills/ros.svg" alt="ROS2" width={20} height={20} /> },
            { name: 'Python', icon: <Image src="/skills/python.svg" alt="Python" width={20} height={20} /> },
            { name: 'OpenCV', icon: <Image src="/skills/opencv.svg" alt="OpenCV" width={20} height={20} /> },
        ],
        github: 'https://github.com/darshan-stack/Auto-R',
        live: 'https://github.com/darshan-stack/Auto-R',
        details: true,
        projectDetailsPageSlug: '/projects/auto-r-robotics',
        isWorking: true,
    },
    {
        title: 'LLM Concepts - Concurrent Request Handling',
        description: 'A focused Jupyter notebook demonstrating concurrent request handling in a simulated LLM gateway with Python threads.',
        image: '/projects/llm-concepts.png',
        link: 'https://github.com/darshan-stack/LLM-Concepts',
        technologies: [
            { name: 'Python', icon: <Image src="/skills/python.svg" alt="Python" width={20} height={20} /> },
            { name: 'Jupyter', icon: <Image src="/skills/jupyter.svg" alt="Jupyter" width={20} height={20} /> },
        ],
        github: 'https://github.com/darshan-stack/LLM-Concepts',
        live: 'https://github.com/darshan-stack/LLM-Concepts',
        details: true,
        projectDetailsPageSlug: '/projects/llm-concepts',
        isWorking: true,
    },
];

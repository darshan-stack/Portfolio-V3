import Image from 'next/image';

const skills = [
  { name: 'C++', path: '/skills/cpp.svg' },
  { name: 'Python', path: '/skills/python.svg' },
  { name: 'ROS 2', path: '/skills/ros.svg' },
  { name: 'PyTorch', path: '/skills/pytorch.svg' },
  { name: 'OpenCV', path: '/skills/opencv.svg' },
  { name: 'Docker', path: '/skills/docker.svg' },
  { name: 'PostgreSQL', path: '/skills/postgresql.svg' },
];

export const mySkills = skills.map((skill) => (
  <span key={skill.name} className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm">
    {skill.path && <Image src={skill.path} alt="" width={20} height={20} />}
    {skill.name}
  </span>
));

export const about = {
  name: 'Darshan Mistari',
  description: "I'm an Electronics and Telecommunication engineering student building across Robotics, AI and Cloud/DevOps. I focus on autonomous systems, perception, GPU-aware inference and reliable cloud infrastructure.",
};

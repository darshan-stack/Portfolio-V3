import AWSIcon from '@/components/technologies/AWSIcon';
import Bun from '@/components/technologies/Bun';
import Docker from '@/components/technologies/Docker';
import Figma from '@/components/technologies/Figma';
import Gazebo from '@/components/technologies/Gazebo';
import GoogleCloud from '@/components/technologies/GoogleCloud';
import HuggingFace from '@/components/technologies/HuggingFace';
import JavaScript from '@/components/technologies/JavaScript';
import MongoDB from '@/components/technologies/MongoDB';
import NextJs from '@/components/technologies/NextJs';
import NodeJs from '@/components/technologies/NodeJs';
import NumPy from '@/components/technologies/NumPy';
import OpenCV from '@/components/technologies/OpenCV';
import Pandas from '@/components/technologies/Pandas';
import PostgreSQL from '@/components/technologies/PostgreSQL';
import Postman from '@/components/technologies/Postman';
import Prisma from '@/components/technologies/Prisma';
import PyTorch from '@/components/technologies/PyTorch';
import Python from '@/components/technologies/Python';
import ReactIcon from '@/components/technologies/ReactIcon';
import ROS from '@/components/technologies/ROS';
import ScikitLearn from '@/components/technologies/ScikitLearn';
import TailwindCss from '@/components/technologies/TailwindCss';
import TensorFlow from '@/components/technologies/TensorFlow';
import TypeScript from '@/components/technologies/TypeScript';
import Vercel from '@/components/technologies/Vercel';

import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';

interface TechBadgeProps {
  name: string;
  icon: React.ReactNode;
}

function TechBadge({ name, icon }: TechBadgeProps) {
  return (
    <div className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 transition-colors hover:bg-foreground/5">
      <div className="h-5 w-5 flex-shrink-0">{icon}</div>
      <span className="font-mono text-sm font-medium">{name}</span>
    </div>
  );
}

export default function Technologies() {
  const technologies = {
    'Core Languages': [
      { name: 'C++', icon: <span className="font-bold">C++</span> },
      { name: 'Python', icon: <Python /> },
      { name: 'CUDA', icon: <span className="font-bold">CUDA</span> },
    ],
    'Robotics & Simulation': [
      { name: 'ROS 2', icon: <ROS /> },
      { name: 'Gazebo', icon: <Gazebo /> },
      { name: 'Computer Vision / OpenCV', icon: <OpenCV /> },
    ],
    'AI & GPU Inference': [
      { name: 'PyTorch', icon: <PyTorch /> },
      { name: 'TensorFlow', icon: <TensorFlow /> },
      { name: 'Hugging Face', icon: <HuggingFace /> },
      { name: 'NumPy', icon: <NumPy /> },
      { name: 'Pandas', icon: <Pandas /> },
    ],
    'Software & Web': [
      { name: 'TypeScript', icon: <TypeScript /> },
      { name: 'Next.js', icon: <NextJs /> },
      { name: 'React', icon: <ReactIcon /> },
      { name: 'Node.js', icon: <NodeJs /> },
    ],
    'Infrastructure & Tools': [
      { name: 'Docker', icon: <Docker /> },
      { name: 'PostgreSQL', icon: <PostgreSQL /> },
      { name: 'MongoDB', icon: <MongoDB /> },
      { name: 'Prisma', icon: <Prisma /> },
      { name: 'AWS', icon: <AWSIcon /> },
      { name: 'Google Cloud', icon: <GoogleCloud /> },
      { name: 'Vercel', icon: <Vercel /> },
      { name: 'Postman', icon: <Postman /> },
      { name: 'Figma', icon: <Figma /> },
      { name: 'Tailwind CSS', icon: <TailwindCss /> },
      { name: 'Bun', icon: <Bun /> },
    ],
  };

  return (
    <Container className="mt-20">
      <SectionHeading subHeading="Engineering Stack" heading="Technologies & Tools" />
      <div className="mt-8 space-y-10">
        {Object.entries(technologies).map(([category, tools]) => (
          <div key={category}>
            <h3 className="mb-4 font-mono text-sm font-bold uppercase tracking-wider text-foreground/50">{category}</h3>
            <div className="flex flex-wrap gap-3">
              {tools.map((tech) => <TechBadge key={tech.name} name={tech.name} icon={tech.icon} />)}
            </div>
          </div>
        ))}
      </div>
    </Container>
  );
}

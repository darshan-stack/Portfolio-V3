import Github from '@/components/svgs/Github';
import LinkedIn from '@/components/svgs/LinkedIn';
import Mail from '@/components/svgs/Mail';
import X from '@/components/svgs/X';
import Image from 'next/image';

export const skillComponents = {
  PyTorch: () => <Image src="/skills/pytorch.svg" alt="PyTorch" width={20} height={20} />,
  TensorFlow: () => <Image src="/skills/tensorflow.svg" alt="TensorFlow" width={20} height={20} />,
  HuggingFace: () => <Image src="/skills/huggingface.svg" alt="Hugging Face" width={20} height={20} />,
  Python: () => <Image src="/skills/python.svg" alt="Python" width={20} height={20} />,
  OpenCV: () => <Image src="/skills/opencv.svg" alt="OpenCV" width={20} height={20} />,
  ROS: () => <Image src="/skills/ros.svg" alt="ROS 2" width={20} height={20} />,
  Pandas: () => <Image src="/skills/pandas.svg" alt="Pandas" width={20} height={20} />,
  NumPy: () => <Image src="/skills/numpy.svg" alt="NumPy" width={20} height={20} />,
  ScikitLearn: () => <Image src="/skills/scikit-learn.svg" alt="scikit-learn" width={20} height={20} />,
  GoogleCloud: () => <Image src="/skills/google-cloud.svg" alt="Google Cloud" width={20} height={20} />,
  Docker: () => <Image src="/skills/docker.svg" alt="Docker" width={20} height={20} />,
  AWSIcon: () => <Image src="/skills/aws.svg" alt="AWS" width={20} height={20} />,
};

export const heroConfig = {
  name: 'Darshan',
  title: 'Edge AI & Robotics Engineer | Computer Vision | ONNX Runtime | Model Optimization | ROS 2 | ML Infrastructure',
  avatar: '/assets/profile.png',
  skills: [
    { name: 'ROS 2', href: 'https://ros.org/', component: 'ROS' },
    { name: 'OpenCV', href: 'https://opencv.org/', component: 'OpenCV' },
    { name: 'PyTorch', href: 'https://pytorch.org/', component: 'PyTorch' },
    { name: 'Python', href: 'https://python.org/', component: 'Python' },
    { name: 'TensorFlow', href: 'https://tensorflow.org/', component: 'TensorFlow' },
  ],
  description: {
    template:
      'Building intelligent systems at the intersection of robotics, computer vision, and efficient AI deployment. I work on model optimization, edge inference, and autonomous systems that connect AI with the physical world.',
  },
  buttons: [
    { variant: 'outline', text: 'Resume / CV', href: '/resume', icon: 'CV' },
    { variant: 'default', text: 'Explore Projects', href: '/projects', icon: 'Chat' },
  ],
};

export const socialLinks = [
  { name: 'X', href: 'https://x.com/Darshan____DZ', icon: <X /> },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/in/darshanxdevs/', icon: <LinkedIn /> },
  { name: 'GitHub', href: 'https://github.com/darshan-stack', icon: <Github /> },
  { name: 'Email', href: 'mailto:darshanmistari14@gmail.com', icon: <Mail /> },
];

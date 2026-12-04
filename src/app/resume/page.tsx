import Container from '@/components/common/Container';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { generateMetadata as getMetadata } from '@/config/Meta';
import { resumeConfig } from '@/config/Resume';
import { Download, ExternalLink } from 'lucide-react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  ...getMetadata('/resume'),
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function ResumePage() {
  return (
    <Container className="py-16">
      <div className="space-y-8">
        <div className="space-y-4 text-center">
          <h1 className="text-4xl font-bold tracking-tight lg:text-5xl">
            Resume
          </h1>
          <p className="text-muted-foreground mx-auto max-w-2xl text-lg">
            Robotics AI, Physical AI and GPU computing — projects, technical
            skills and engineering experience.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild>
              <a href={resumeConfig.url} download>
                <Download className="mr-2 size-4" />
                Download PDF
              </a>
            </Button>
            <Button variant="outline" asChild>
              <a href={resumeConfig.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-2 size-4" />
                Open in new tab
              </a>
            </Button>
          </div>
        </div>
        <Separator />
        <div className="mx-auto max-w-4xl overflow-hidden rounded-lg border border-border">
          <iframe
            title="Darshan Mistari resume"
            src={resumeConfig.url}
            className="min-h-[80vh] w-full"
            loading="lazy"
          />
        </div>
      </div>
    </Container>
  );
}

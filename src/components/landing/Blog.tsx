'use client';

import { useEffect, useState } from 'react';
import { Link } from 'next-view-transitions';
import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';
import { Button } from '../ui/button';
import { ExternalLink } from 'lucide-react';

interface MediumBlog {
  title: string;
  link: string;
  pubDate: string;
  description: string;
  image: string | null;
}

export default function Blog() {
  const [blogs, setBlogs] = useState<MediumBlog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/medium')
      .then((res) => res.json())
      .then((data) => {
        setBlogs(data.blogs || []);
        setLoading(false);
      })
      .catch((error) => {
        console.error('Error fetching blogs:', error);
        setLoading(false);
      });
  }, []);

  return (
    <Container className="mt-20">
      <SectionHeading subHeading="Featured" heading="Blogs" />

      {loading ? (
        <div className="mt-8 text-center text-foreground/50">
          Loading blogs...
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {blogs.slice(0, 3).map((blog, index) => (
              <div
                key={index}
                className="border border-border rounded-lg p-6 hover:bg-foreground/5 transition-colors"
              >
                <a
                  href={blog.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-lg font-bold line-clamp-2 flex-1">
                      {blog.title}
                    </h3>
                    <ExternalLink className="w-5 h-5 text-foreground/50 flex-shrink-0 mt-1" />
                  </div>

                  <p className="text-sm text-foreground/50 mb-3">{blog.pubDate}</p>

                  <p className="text-sm text-foreground/70 line-clamp-3 leading-relaxed">
                    {blog.description}
                  </p>

                  <div className="mt-4 text-sm font-medium flex items-center gap-1 text-foreground/50 hover:text-foreground transition-colors">
                    Read on Medium
                    <ExternalLink className="w-4 h-4" />
                  </div>
                </a>
              </div>
            ))}
          </div>

          <div className="mt-8 flex justify-center">
            <Button variant="outline" asChild>
              <a
                href="https://medium.com/@darshanmistaridz"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2"
              >
                View all blogs on Medium
                <ExternalLink className="w-4 h-4" />
              </a>
            </Button>
          </div>
        </>
      )}
    </Container>
  );
}
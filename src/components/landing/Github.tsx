'use client';

import { githubConfig } from '@/config/Github';
import { useTheme } from 'next-themes';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';
import GithubIcon from '../svgs/Github';
import { Button } from '../ui/button';

const ActivityCalendar = dynamic(
  () => import('react-activity-calendar').then((mod) => mod.default),
  { ssr: false },
);

type ContributionItem = {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
};

type GitHubContributionResponse = {
  date: string;
  count: number;
  level: number;
};

function isContributionItem(item: unknown): item is GitHubContributionResponse {
  if (typeof item !== 'object' || item === null) return false;

  const value = item as Record<string, unknown>;
  return (
    typeof value.date === 'string' &&
    typeof value.count === 'number' &&
    Number.isFinite(value.count) &&
    typeof value.level === 'number' &&
    Number.isInteger(value.level) &&
    value.level >= 0 &&
    value.level <= 4
  );
}

export default function Github() {
  const [contributions, setContributions] = useState<ContributionItem[]>([]);
  const [totalContributions, setTotalContributions] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const { theme } = useTheme();

  useEffect(() => {
    async function fetchData() {
      try {
        setIsLoading(true);
        setHasError(false);

        const response = await fetch(
          `${githubConfig.apiUrl}/${githubConfig.username}?y=last`,
          { headers: { Accept: 'application/json' } },
        );

        if (!response.ok) {
          throw new Error(`GitHub contributions API returned ${response.status}`);
        }

        const data: {
          contributions?: unknown[];
          total?: Record<string, number>;
        } = await response.json();

        if (!Array.isArray(data.contributions)) {
          throw new Error('GitHub contributions response did not include a calendar');
        }

        const validContributions = data.contributions
          .filter(isContributionItem)
          .map((item) => ({
            date: item.date,
            count: item.count,
            level: item.level as ContributionItem['level'],
          }));

        if (validContributions.length === 0) {
          throw new Error('GitHub returned an empty contribution calendar');
        }

        const total =
          data.total?.lastYear ??
          validContributions.reduce((sum, item) => sum + item.count, 0);

        setTotalContributions(total);
        setContributions(validContributions);
      } catch (err) {
        console.error('Failed to fetch GitHub contributions:', err);
        setHasError(true);
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, []);

  return (
    <Container className="mt-20">
      <SectionHeading subHeading="Code" heading="GitHub Activity" />
      <p className="mt-2 text-sm text-foreground/55">
        Public contribution calendar for{' '}
        <a
          href={`https://github.com/${githubConfig.username}`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4 hover:text-foreground"
        >
          @{githubConfig.username}
        </a>
      </p>
      <div className="mt-8">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="text-center">
              <div className="border-foreground mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-t-transparent"></div>
              <p className="text-sm text-foreground/50">
                {githubConfig.loadingState.description}
              </p>
            </div>
          </div>
        ) : hasError || contributions.length === 0 ? (
          <div className="text-foreground/50 border-border rounded-xl border-2 border-dashed p-8 text-center">
            <div className="border border-border mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full">
              <GithubIcon className="h-8 w-8" />
            </div>
            <p className="mb-2 font-medium">{githubConfig.errorState.title}</p>
            <p className="mb-4 text-sm">{githubConfig.errorState.description}</p>
          </div>
        ) : (
          <div className="rounded-lg border border-border p-6">
            <div className="w-full overflow-x-auto">
              <ActivityCalendar
                data={contributions}
                blockSize={12}
                blockMargin={4}
                fontSize={githubConfig.fontSize}
                colorScheme={theme === 'dark' ? 'dark' : 'light'}
                maxLevel={githubConfig.maxLevel}
                hideTotalCount={true}
                hideColorLegend={false}
                hideMonthLabels={false}
                theme={githubConfig.theme}
                labels={{
                  months: githubConfig.months,
                  weekdays: githubConfig.weekdays,
                  totalCount: githubConfig.totalCountLabel,
                }}
                style={{
                  color: 'rgb(139, 148, 158)',
                }}
              />
            </div>
            <p className="mt-4 text-sm text-foreground/50 text-center">
              Total: <span className="font-bold">{totalContributions.toLocaleString()}</span> contributions
            </p>
          </div>
        )}
        <div className="mt-5 flex justify-center">
          <Button variant="outline" asChild>
            <a
              href={`https://github.com/${githubConfig.username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2"
            >
              <GithubIcon className="h-4 w-4" />
              Visit my GitHub profile
            </a>
          </Button>
        </div>
      </div>
    </Container>
  );
}
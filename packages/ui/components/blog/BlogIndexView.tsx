'use client';

import React, { useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Container,
  Group,
  Paper,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import {
  IconArrowRight,
  IconBook2,
  IconBuildingStore,
  IconCalendar,
  IconClock,
  IconTag,
  IconUsers,
} from '@tabler/icons-react';
import type { BlogIndexLabels, BlogPostItem } from './types';

export interface BlogIndexViewProps {
  posts: BlogPostItem[];
  locale: string;
  labels: BlogIndexLabels;
}

function formatDate(isoDate: string, locale: string): string {
  const dateLocale =
    locale === 'de' ? 'de-DE' : locale === 'fr' ? 'fr-FR' : locale === 'pl' ? 'pl-PL' : 'en-GB';
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString(dateLocale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function BlogIndexView({ posts, locale, labels }: BlogIndexViewProps) {
  const [audienceFilter, setAudienceFilter] = useState<'all' | 'b2b' | 'b2c'>('all');
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const unique = new Set<string>();
    for (const post of posts) {
      for (const tag of post.tags) {
        unique.add(tag);
      }
    }
    return Array.from(unique);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (audienceFilter !== 'all' && post.audienceTone !== audienceFilter) {
        return false;
      }
      if (activeTag && !post.tags.includes(activeTag)) {
        return false;
      }
      return true;
    });
  }, [posts, audienceFilter, activeTag]);

  const featuredPost =
    audienceFilter === 'all' && !activeTag && filteredPosts.length > 0
      ? filteredPosts[0]
      : null;
  const gridPosts = featuredPost ? filteredPosts.slice(1) : filteredPosts;

  return (
    <Box component="section" className="gts-blog-page-wrap gts-landing-content-z">
      <Container size="lg">
        <Stack gap="xl">
          {/* Hero Header */}
          <Stack align="center" ta="center" gap="md" className="gts-blog-hero">
            <Badge
              variant="outline"
              size="lg"
              leftSection={<IconBook2 size={14} />}
              className="brand-logo gts-tier-badge"
            >
              {labels.eyebrow}
            </Badge>
            <Title order={1} className="brand-logo gts-blog-hero-title">
              {labels.title}
            </Title>
            <Text size="lg" maw={700} className="gts-blog-hero-subtitle">
              {labels.subtitle}
            </Text>
          </Stack>

          {/* Filters */}
          <Paper p="md" radius="md" className="gts-panel-card gts-blog-filter-bar">
            <Stack gap="sm">
              <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                <SegmentedControl
                  size="xs"
                  className="gts-segmented"
                  value={audienceFilter}
                  onChange={(v) => setAudienceFilter((v as 'all' | 'b2b' | 'b2c') || 'all')}
                  data={[
                    { value: 'all', label: labels.filterAll },
                    { value: 'b2b', label: labels.filterB2b },
                    { value: 'b2c', label: labels.filterB2c },
                  ]}
                />
                {(audienceFilter !== 'all' || activeTag) && (
                  <Button
                    size="compact-xs"
                    variant="default"
                    className="gts-btn-ghost"
                    onClick={() => {
                      setAudienceFilter('all');
                      setActiveTag(null);
                    }}
                  >
                    {labels.resetFilterBtn}
                  </Button>
                )}
              </Group>

              {allTags.length > 0 && (
                <Group gap="xs" wrap="wrap">
                  {allTags.map((tag) => {
                    const selected = activeTag === tag;
                    return (
                      <Button
                        key={tag}
                        size="compact-xs"
                        variant="default"
                        leftSection={<IconTag size={12} />}
                        className={selected ? 'gts-blog-tag-btn gts-blog-tag-btn-active' : 'gts-blog-tag-btn'}
                        onClick={() => setActiveTag(selected ? null : tag)}
                      >
                        {tag}
                      </Button>
                    );
                  })}
                </Group>
              )}
            </Stack>
          </Paper>

          {/* Featured Post */}
          {featuredPost && (
            <Paper
              component="a"
              href={featuredPost.href}
              p={{ base: 'lg', md: 'xl' }}
              radius="lg"
              className="gts-panel-card gts-blog-featured-card"
              data-tone={featuredPost.audienceTone}
            >
              <Stack gap="md">
                <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                  <Group gap="xs" wrap="wrap">
                    <Badge
                      size="sm"
                      variant="light"
                      color={featuredPost.audienceTone === 'b2b' ? 'brandBlue' : 'cyan'}
                      className="brand-logo"
                    >
                      {labels.featuredBadge}
                    </Badge>
                    <Badge
                      size="sm"
                      variant="outline"
                      leftSection={
                        featuredPost.audienceTone === 'b2b' ? (
                          <IconBuildingStore size={12} />
                        ) : (
                          <IconUsers size={12} />
                        )
                      }
                      className="gts-blog-audience-badge"
                      data-tone={featuredPost.audienceTone}
                    >
                      {featuredPost.audience}
                    </Badge>
                  </Group>

                  <Group gap="md" className="gts-blog-meta-row">
                    <Group gap={5} wrap="nowrap">
                      <IconCalendar size={14} />
                      <Text size="xs">{formatDate(featuredPost.publishedAt, locale)}</Text>
                    </Group>
                    <Group gap={5} wrap="nowrap">
                      <IconClock size={14} />
                      <Text size="xs">
                        {featuredPost.readTimeMinutes} {labels.readTimeSuffix}
                      </Text>
                    </Group>
                  </Group>
                </Group>

                <Title order={2} className="brand-logo gts-blog-featured-title">
                  {featuredPost.title}
                </Title>

                <Text size="md" className="gts-blog-card-excerpt" maw={820}>
                  {featuredPost.metaDescription}
                </Text>

                <Group justify="space-between" align="center" wrap="wrap" gap="sm" mt="xs">
                  <Group gap="xs" wrap="wrap">
                    {featuredPost.tags.map((tag) => (
                      <Badge key={tag} size="xs" variant="outline" className="gts-game-meta-tag">
                        {tag}
                      </Badge>
                    ))}
                  </Group>

                  <Group gap={6} className="gts-blog-read-link">
                    <Text size="sm" fw={700} className="brand-logo">
                      {labels.readArticleCta}
                    </Text>
                    <IconArrowRight size={16} />
                  </Group>
                </Group>
              </Stack>
            </Paper>
          )}

          {/* Grid Posts */}
          {filteredPosts.length === 0 ? (
            <Paper p="xl" radius="md" className="gts-panel-card">
              <Stack align="center" gap="sm" ta="center">
                <Text size="sm" className="gts-text-muted">
                  {labels.emptyState}
                </Text>
                <Button
                  size="xs"
                  variant="default"
                  className="gts-btn-secondary"
                  onClick={() => {
                    setAudienceFilter('all');
                    setActiveTag(null);
                  }}
                >
                  {labels.resetFilterBtn}
                </Button>
              </Stack>
            </Paper>
          ) : (
            gridPosts.length > 0 && (
              <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
                {gridPosts.map((post) => (
                  <Paper
                    key={post.id}
                    component="a"
                    href={post.href}
                    p="lg"
                    radius="lg"
                    className="gts-panel-card gts-blog-card"
                    data-tone={post.audienceTone}
                  >
                    <Stack gap="sm" h="100%" justify="space-between">
                      <Stack gap="sm">
                        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                          <Badge
                            size="xs"
                            variant="outline"
                            leftSection={
                              post.audienceTone === 'b2b' ? (
                                <IconBuildingStore size={12} />
                              ) : (
                                <IconUsers size={12} />
                              )
                            }
                            className="gts-blog-audience-badge"
                            data-tone={post.audienceTone}
                          >
                            {post.audience}
                          </Badge>

                          <Group gap="xs" className="gts-blog-meta-row">
                            <Group gap={4} wrap="nowrap">
                              <IconCalendar size={13} />
                              <Text size="xs">{formatDate(post.publishedAt, locale)}</Text>
                            </Group>
                            <Group gap={4} wrap="nowrap">
                              <IconClock size={13} />
                              <Text size="xs">
                                {post.readTimeMinutes} {labels.readTimeSuffix}
                              </Text>
                            </Group>
                          </Group>
                        </Group>

                        <Title order={3} className="brand-logo gts-blog-card-title">
                          {post.title}
                        </Title>

                        <Text size="sm" className="gts-blog-card-excerpt">
                          {post.metaDescription}
                        </Text>
                      </Stack>

                      <Stack gap="sm" pt="xs">
                        <Group gap="xs" wrap="wrap">
                          {post.tags.map((tag) => (
                            <Badge key={tag} size="xs" variant="outline" className="gts-game-meta-tag">
                              {tag}
                            </Badge>
                          ))}
                        </Group>

                        <Group gap={6} className="gts-blog-read-link">
                          <Text size="xs" fw={700} className="brand-logo">
                            {labels.readArticleCta}
                          </Text>
                          <IconArrowRight size={15} />
                        </Group>
                      </Stack>
                    </Stack>
                  </Paper>
                ))}
              </SimpleGrid>
            )
          )}
        </Stack>
      </Container>
    </Box>
  );
}

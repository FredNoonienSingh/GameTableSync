'use client';

import React, { useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Container,
  Group,
  Paper,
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
  IconSwords,
} from '@tabler/icons-react';
import type { BlogIndexLabels, BlogPostItem } from './types';

export interface BlogIndexViewProps {
  posts: BlogPostItem[];
  locale: string;
  labels: BlogIndexLabels;
}

function resolveImageSrc(src?: string | { src: string }): string | null {
  if (!src) return null;
  return typeof src === 'string' ? src : src.src;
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

  const filteredPosts = useMemo(() => {
    if (audienceFilter === 'all') return posts;
    return posts.filter((post) => post.audienceTone === audienceFilter);
  }, [posts, audienceFilter]);

  const featuredPost =
    audienceFilter === 'all' && filteredPosts.length > 0 ? filteredPosts[0] : null;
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

            {/* Light 3-Pill Editorial Track Filter (no tag cloud, no B2B/B2C labels) */}
            <Box className="gts-blog-filter-strip" mt="xs">
              <Button
                size="xs"
                variant="default"
                className="gts-blog-filter-pill"
                data-active={audienceFilter === 'all' ? 'true' : 'false'}
                onClick={() => setAudienceFilter('all')}
              >
                {labels.filterAll}
              </Button>
              <Button
                size="xs"
                variant="default"
                className="gts-blog-filter-pill"
                data-tone="b2b"
                data-active={audienceFilter === 'b2b' ? 'true' : 'false'}
                leftSection={
                  <Group gap={6} wrap="nowrap">
                    <span className="gts-blog-tone-dot" data-tone="b2b" />
                    <IconBuildingStore size={14} />
                  </Group>
                }
                onClick={() => setAudienceFilter('b2b')}
              >
                {labels.filterB2b}
              </Button>
              <Button
                size="xs"
                variant="default"
                className="gts-blog-filter-pill"
                data-tone="b2c"
                data-active={audienceFilter === 'b2c' ? 'true' : 'false'}
                leftSection={
                  <Group gap={6} wrap="nowrap">
                    <span className="gts-blog-tone-dot" data-tone="b2c" />
                    <IconSwords size={14} />
                  </Group>
                }
                onClick={() => setAudienceFilter('b2c')}
              >
                {labels.filterB2c}
              </Button>
            </Box>
          </Stack>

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
              <SimpleGrid
                cols={{ base: 1, md: resolveImageSrc(featuredPost.coverImage) ? 2 : 1 }}
                spacing="xl"
                className="gts-blog-featured-grid"
              >
                {resolveImageSrc(featuredPost.coverImage) && (
                  <Box className="gts-blog-comic-frame" data-tone={featuredPost.audienceTone}>
                    <img
                      src={resolveImageSrc(featuredPost.coverImage) || ''}
                      alt={featuredPost.title}
                      className="gts-blog-comic-img"
                    />
                    <span
                      className="gts-blog-sigil"
                      data-tone={featuredPost.audienceTone}
                      aria-hidden="true"
                    >
                      {featuredPost.audienceTone === 'b2b' ? (
                        <IconBuildingStore size={16} />
                      ) : (
                        <IconSwords size={16} />
                      )}
                    </span>
                  </Box>
                )}

                <Stack gap="md" justify="space-between">
                  <Stack gap="sm">
                    <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                      <Badge
                        size="sm"
                        variant="light"
                        color={featuredPost.audienceTone === 'b2b' ? 'brandBlue' : 'cyan'}
                        className="brand-logo"
                      >
                        {labels.featuredBadge}
                      </Badge>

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

                    <Text size="md" className="gts-blog-card-excerpt">
                      {featuredPost.metaDescription}
                    </Text>
                  </Stack>

                  <Group justify="space-between" align="center" wrap="wrap" gap="sm" mt="xs">
                    <Group gap="xs" wrap="wrap">
                      {featuredPost.tags.map((tag) => (
                        <Badge key={tag} size="xs" variant="outline" className="gts-game-meta-tag">
                          {tag}
                        </Badge>
                      ))}
                    </Group>

                    <Group
                      gap={6}
                      className="gts-blog-read-link"
                      data-tone={featuredPost.audienceTone}
                    >
                      <Text size="sm" fw={700} className="brand-logo">
                        {labels.readArticleCta}
                      </Text>
                      <IconArrowRight size={16} />
                    </Group>
                  </Group>
                </Stack>
              </SimpleGrid>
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
                  onClick={() => setAudienceFilter('all')}
                >
                  {labels.resetFilterBtn}
                </Button>
              </Stack>
            </Paper>
          ) : (
            gridPosts.length > 0 && (
              <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
                {gridPosts.map((post) => {
                  const imgSrc = resolveImageSrc(post.coverImage);
                  return (
                    <Paper
                      key={post.id}
                      component="a"
                      href={post.href}
                      p="lg"
                      radius="lg"
                      className="gts-panel-card gts-blog-card"
                      data-tone={post.audienceTone}
                    >
                      <Stack gap="md" h="100%" justify="space-between">
                        <Stack gap="sm">
                          {imgSrc && (
                            <Box className="gts-blog-comic-frame" data-tone={post.audienceTone}>
                              <img
                                src={imgSrc}
                                alt={post.title}
                                loading="lazy"
                                className="gts-blog-comic-img"
                              />
                              <span
                                className="gts-blog-sigil"
                                data-tone={post.audienceTone}
                                aria-hidden="true"
                              >
                                {post.audienceTone === 'b2b' ? (
                                  <IconBuildingStore size={15} />
                                ) : (
                                  <IconSwords size={15} />
                                )}
                              </span>
                            </Box>
                          )}

                          <Group justify="space-between" align="center" wrap="wrap" gap="xs">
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

                            {!imgSrc && (
                              <span
                                className="gts-blog-sigil-inline"
                                data-tone={post.audienceTone}
                                aria-hidden="true"
                              >
                                {post.audienceTone === 'b2b' ? (
                                  <IconBuildingStore size={13} />
                                ) : (
                                  <IconSwords size={13} />
                                )}
                              </span>
                            )}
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
                              <Badge
                                key={tag}
                                size="xs"
                                variant="outline"
                                className="gts-game-meta-tag"
                              >
                                {tag}
                              </Badge>
                            ))}
                          </Group>

                          <Group
                            gap={6}
                            className="gts-blog-read-link"
                            data-tone={post.audienceTone}
                          >
                            <Text size="xs" fw={700} className="brand-logo">
                              {labels.readArticleCta}
                            </Text>
                            <IconArrowRight size={15} />
                          </Group>
                        </Stack>
                      </Stack>
                    </Paper>
                  );
                })}
              </SimpleGrid>
            )
          )}
        </Stack>
      </Container>
    </Box>
  );
}

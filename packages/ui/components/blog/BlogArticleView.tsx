'use client';

import React from 'react';
import {
  Badge,
  Box,
  Button,
  Container,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBuildingStore,
  IconCalendar,
  IconClock,
  IconSwords,
} from '@tabler/icons-react';
import { RichBlogText } from './RichBlogText';
import type { BlogArticleLabels, BlogPostItem } from './types';

export interface BlogArticleViewProps {
  post: BlogPostItem;
  locale: string;
  blogIndexHref: string;
  secondaryCtaHref: string;
  prevPost?: { href: string; title: string } | null;
  nextPost?: { href: string; title: string } | null;
  labels: BlogArticleLabels;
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
    month: 'long',
    day: 'numeric',
  });
}

export function BlogArticleView({
  post,
  locale,
  blogIndexHref,
  secondaryCtaHref,
  prevPost,
  nextPost,
  labels,
}: BlogArticleViewProps) {
  const coverSrc = resolveImageSrc(post.coverImage);

  return (
    <Box component="article" className="gts-blog-page-wrap gts-landing-content-z">
      <Container size="md">
        <Stack gap="xl" className="gts-blog-article-container">
          {/* Back link */}
          <Group justify="space-between" align="center" wrap="wrap" gap="sm">
            <Button
              component="a"
              href={blogIndexHref}
              size="xs"
              variant="default"
              leftSection={<IconArrowLeft size={14} />}
              className="gts-btn-ghost"
            >
              {labels.backToBlog}
            </Button>
          </Group>

          {/* Article Header (no B2B/B2C text badge; subtle accent spine + comic hero art) */}
          <Paper
            p={{ base: 'lg', md: 'xl' }}
            radius="lg"
            className="gts-panel-card gts-blog-article-header"
            data-tone={post.audienceTone}
          >
            <Stack gap="md">
              {coverSrc && (
                <Box
                  className="gts-blog-comic-frame gts-blog-comic-frame-hero"
                  data-tone={post.audienceTone}
                >
                  <img src={coverSrc} alt={post.title} className="gts-blog-comic-img" />
                  <span
                    className="gts-blog-sigil"
                    data-tone={post.audienceTone}
                    aria-hidden="true"
                  >
                    {post.audienceTone === 'b2b' ? (
                      <IconBuildingStore size={16} />
                    ) : (
                      <IconSwords size={16} />
                    )}
                  </span>
                </Box>
              )}

              <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                <Group gap="md" className="gts-blog-meta-row" wrap="wrap">
                  <Group gap={5} wrap="nowrap">
                    <IconCalendar size={14} />
                    <Text size="xs">
                      {labels.publishedLabel}: {formatDate(post.publishedAt, locale)}
                    </Text>
                  </Group>
                  <Group gap={5} wrap="nowrap">
                    <IconClock size={14} />
                    <Text size="xs">
                      {post.readTimeMinutes} {labels.readTimeSuffix}
                    </Text>
                  </Group>
                </Group>

                {!coverSrc && (
                  <span
                    className="gts-blog-sigil-inline"
                    data-tone={post.audienceTone}
                    aria-hidden="true"
                  >
                    {post.audienceTone === 'b2b' ? (
                      <IconBuildingStore size={14} />
                    ) : (
                      <IconSwords size={14} />
                    )}
                  </span>
                )}
              </Group>

              <Title order={1} className="brand-logo gts-blog-article-title">
                {post.title}
              </Title>

              <Text size="md" className="gts-blog-article-lead">
                {post.metaDescription}
              </Text>

              <Group gap="xs" wrap="wrap">
                {post.tags.map((tag) => (
                  <Badge key={tag} size="xs" variant="outline" className="gts-game-meta-tag">
                    {tag}
                  </Badge>
                ))}
              </Group>
            </Stack>
          </Paper>

          {/* Article Prose Body */}
          <Paper p={{ base: 'lg', md: 'xl' }} radius="lg" className="gts-panel-card gts-blog-prose-card">
            <Stack gap="xl" className="gts-blog-prose">
              {post.sections.map((section, sectionIdx) => (
                <React.Fragment key={section.heading}>
                  {sectionIdx > 0 && <Divider className="gts-divider" />}
                  <Stack gap="md" component="section">
                    <Title order={2} className="brand-logo gts-blog-section-heading">
                      {section.heading}
                    </Title>

                    {section.blocks.map((block, blockIdx) => {
                      if (block.type === 'paragraph') {
                        return (
                          <Text key={blockIdx} size="md" className="gts-blog-paragraph">
                            <RichBlogText text={block.text} />
                          </Text>
                        );
                      }

                      if (block.type === 'orderedList') {
                        return (
                          <ol key={blockIdx} className="gts-blog-list gts-blog-list-ordered">
                            {block.items.map((item, itemIdx) => (
                              <li key={itemIdx} className="gts-blog-list-item">
                                <RichBlogText text={item} />
                              </li>
                            ))}
                          </ol>
                        );
                      }

                      if (block.type === 'unorderedList') {
                        return (
                          <ul key={blockIdx} className="gts-blog-list gts-blog-list-unordered">
                            {block.items.map((item, itemIdx) => (
                              <li key={itemIdx} className="gts-blog-list-item">
                                <RichBlogText text={item} />
                              </li>
                            ))}
                          </ul>
                        );
                      }

                      if (block.type === 'quote') {
                        return (
                          <blockquote key={blockIdx} className="gts-blog-quote">
                            <RichBlogText text={block.text} />
                          </blockquote>
                        );
                      }

                      return null;
                    })}
                  </Stack>
                </React.Fragment>
              ))}
            </Stack>
          </Paper>

          {/* End-of-Article CTA Card */}
          <Paper
            p={{ base: 'lg', md: 'xl' }}
            radius="lg"
            className="gts-panel-card gts-blog-cta-card"
            data-tone={post.audienceTone}
          >
            <Stack gap="md" align="center" ta="center">
              <Title order={3} className="brand-logo gts-blog-cta-title">
                {labels.ctaHeading}
              </Title>
              <Text size="sm" maw={560} className="gts-blog-card-excerpt">
                {labels.ctaSubtext}
              </Text>
              <Group justify="center" gap="sm" wrap="wrap" mt="xs">
                <Button
                  component="a"
                  href={post.ctaHref}
                  size="md"
                  variant="default"
                  rightSection={<IconArrowRight size={16} />}
                  className="brand-logo gts-btn-primary"
                >
                  {post.ctaLabel}
                </Button>
                <Button
                  component="a"
                  href={secondaryCtaHref}
                  size="md"
                  variant="default"
                  className="gts-btn-secondary"
                >
                  {labels.secondaryCtaLabel}
                </Button>
              </Group>
            </Stack>
          </Paper>

          {/* Prev / Next Navigation */}
          {(prevPost || nextPost) && (
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              {prevPost ? (
                <Paper
                  component="a"
                  href={prevPost.href}
                  p="md"
                  radius="md"
                  className="gts-panel-card gts-blog-pager-card"
                >
                  <Stack gap={4}>
                    <Group gap={4} className="gts-blog-pager-eyebrow">
                      <IconArrowLeft size={14} />
                      <Text size="xs" fw={700}>
                        {labels.prevArticleLabel}
                      </Text>
                    </Group>
                    <Text size="sm" fw={700} className="gts-text-heading">
                      {prevPost.title}
                    </Text>
                  </Stack>
                </Paper>
              ) : (
                <Box />
              )}

              {nextPost && (
                <Paper
                  component="a"
                  href={nextPost.href}
                  p="md"
                  radius="md"
                  className="gts-panel-card gts-blog-pager-card gts-blog-pager-card-next"
                >
                  <Stack gap={4} align="flex-end" ta="right">
                    <Group gap={4} className="gts-blog-pager-eyebrow">
                      <Text size="xs" fw={700}>
                        {labels.nextArticleLabel}
                      </Text>
                      <IconArrowRight size={14} />
                    </Group>
                    <Text size="sm" fw={700} className="gts-text-heading">
                      {nextPost.title}
                    </Text>
                  </Stack>
                </Paper>
              )}
            </SimpleGrid>
          )}

          <Group justify="center">
            <Button
              component="a"
              href={blogIndexHref}
              size="sm"
              variant="default"
              leftSection={<IconArrowLeft size={15} />}
              className="gts-btn-secondary"
            >
              {labels.allArticlesBtn}
            </Button>
          </Group>
        </Stack>
      </Container>
    </Box>
  );
}

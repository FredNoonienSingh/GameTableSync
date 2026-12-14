'use client';

import React from 'react';
import {
  Accordion,
  Badge,
  Box,
  Button,
  Container,
  Group,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { IconArrowRight, IconBook2, IconHelpCircle } from '@tabler/icons-react';
import { RichBlogText } from '../blog/RichBlogText';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  docsHref?: string;
  docsLabel?: string;
}

export interface FaqAccordionSectionProps {
  id?: string;
  badge: string;
  title: string;
  subtitle?: string;
  items: FaqItem[];
  footerLink?: {
    label: string;
    href: string;
  };
  includeJsonLd?: boolean;
  containerSize?: 'md' | 'lg' | 'xl';
}

function stripInlineMarkdown(input: string): string {
  return input
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

export function FaqAccordionSection({
  id = 'faq',
  badge,
  title,
  subtitle,
  items,
  footerLink,
  includeJsonLd = false,
  containerSize = 'xl',
}: FaqAccordionSectionProps) {
  const jsonLd = includeJsonLd
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: items.map((item) => ({
          '@type': 'Question',
          name: stripInlineMarkdown(item.question),
          acceptedAnswer: {
            '@type': 'Answer',
            text: stripInlineMarkdown(item.answer),
          },
        })),
      }
    : null;

  return (
    <Box id={id} component="section" className="gts-faq-section gts-landing-content-z">
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}

      <Container size={containerSize} w="100%">
        <Stack gap="lg" className="gts-faq-inner">
          <Stack align="center" ta="center" gap="xs">
            <Badge
              variant="outline"
              size="md"
              leftSection={<IconHelpCircle size={14} />}
              className="brand-logo gts-tier-badge"
            >
              {badge}
            </Badge>
            <Title order={2} className="brand-logo gts-faq-title">
              {title}
            </Title>
            {subtitle && (
              <Text size="sm" maw={780} className="gts-faq-subtitle">
                {subtitle}
              </Text>
            )}
          </Stack>

          <Accordion
            variant="separated"
            radius="md"
            classNames={{
              root: 'gts-faq-accordion',
              item: 'gts-faq-item',
              control: 'gts-faq-control',
              label: 'gts-faq-question',
              chevron: 'gts-faq-chevron',
              panel: 'gts-faq-panel',
            }}
          >
            {items.map((item) => (
              <Accordion.Item key={item.id} value={item.id}>
                <Accordion.Control>
                  <RichBlogText text={item.question} />
                </Accordion.Control>
                <Accordion.Panel>
                  <Stack gap="sm">
                    <Text size="sm" className="gts-faq-answer">
                      <RichBlogText text={item.answer} />
                    </Text>
                    {item.docsHref && item.docsLabel && (
                      <Group>
                        <Button
                          component="a"
                          href={item.docsHref}
                          size="compact-xs"
                          variant="default"
                          leftSection={<IconBook2 size={14} />}
                          rightSection={<IconArrowRight size={13} />}
                          className="gts-btn-secondary"
                        >
                          {item.docsLabel}
                        </Button>
                      </Group>
                    )}
                  </Stack>
                </Accordion.Panel>
              </Accordion.Item>
            ))}
          </Accordion>

          {footerLink && (
            <Group justify="center" mt="xs">
              <Button
                component="a"
                href={footerLink.href}
                size="sm"
                variant="default"
                leftSection={<IconBook2 size={16} />}
                rightSection={<IconArrowRight size={15} />}
                className="gts-btn-secondary"
              >
                {footerLink.label}
              </Button>
            </Group>
          )}
        </Stack>
      </Container>
    </Box>
  );
}

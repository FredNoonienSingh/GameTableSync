'use client';

import { Paper, Title, Text, Group, ThemeIcon, Stack } from '@mantine/core';

interface SubSectionProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
}

export function SubSection({ title, description, icon }: SubSectionProps) {
  return (
    <Paper p="md" radius="sm" className="gts-subsection-paper">
      <Group align="flex-start" wrap="nowrap" gap="md">
        {icon && (
          <ThemeIcon
            variant="light"
            size="lg"
            radius="sm"
            mt={2}
            className="gts-subsection-icon"
          >
            {icon}
          </ThemeIcon>
        )}
        <Stack gap={4}>
          <Title
            order={4}
            className="brand-logo gts-subsection-title"
          >
            {title}
          </Title>
          <Text size="sm" className="gts-subsection-desc">
            {description}
          </Text>
        </Stack>
      </Group>
    </Paper>
  );
}
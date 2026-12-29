'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Center,
  Group,
  Loader,
  Modal,
  Paper,
  PasswordInput,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconCheck,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconShieldOff,
  IconTrash,
} from '@tabler/icons-react';

interface AdminUserRow {
  id: string;
  display_name: string;
  email: string;
  discord_account: string | null;
  is_app_admin: boolean;
  is_salesman: boolean;
  totp_enabled?: boolean;
  owned_clubs_count: number;
  created_at: string | null;
}

import { getAuthJsonHeaders } from '../../../../lib/apiClient';

export default function SudoAdminUsersPage() {
  const t = useTranslations('SudoAdmin');

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newDiscord, setNewDiscord] = useState('');
  const [newIsAdmin, setNewIsAdmin] = useState(false);
  const [newIsSalesman, setNewIsSalesman] = useState(false);
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  const [reset2faTarget, setReset2faTarget] = useState<AdminUserRow | null>(null);
  const [reset2faPassword, setReset2faPassword] = useState('');
  const [resetting2fa, setResetting2fa] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users', { headers: getAuthJsonHeaders() });
      if (res.ok) setUsers(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.display_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.discord_account || '').toLowerCase().includes(q)
    );
  }, [users, search]);

  const handleToggleAdmin = async (userId: string) => {
    setBanner(null);
    const res = await fetch(`/api/admin/users/${userId}/sudo-role`, {
      method: 'PUT',
      headers: getAuthJsonHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      type: res.ok ? 'success' : 'error',
      msg: data.msg || (res.ok ? t('licenses.updateSuccess') : t('errors.roleToggle')),
    });
    if (res.ok) await loadUsers();
  };

  const handleToggleSalesman = async (userId: string) => {
    setBanner(null);
    const res = await fetch(`/api/admin/users/${userId}/salesman-role`, {
      method: 'PUT',
      headers: getAuthJsonHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    setBanner({
      type: res.ok ? 'success' : 'error',
      msg: data.msg || (res.ok ? t('licenses.updateSuccess') : t('errors.roleToggle')),
    });
    if (res.ok) await loadUsers();
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newEmail.trim()) return;
    setCreating(true);
    setBanner(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: getAuthJsonHeaders(),
        body: JSON.stringify({
          username: newUsername.trim(),
          email: newEmail.trim(),
          discord_account: newDiscord.trim() || undefined,
          is_app_admin: newIsAdmin,
          is_salesman: newIsSalesman,
        }),
      });
      const data = await res.json().catch(() => ({}));
      setBanner({
        type: res.ok ? 'success' : 'error',
        msg: data.msg || (res.ok ? t('licenses.createSuccess') : t('errors.roleToggle')),
      });
      if (res.ok) {
        setCreateOpen(false);
        setNewUsername('');
        setNewEmail('');
        setNewDiscord('');
        setNewIsAdmin(false);
        setNewIsSalesman(false);
        await loadUsers();
      }
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmReset2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reset2faTarget || !reset2faPassword) return;
    setResetting2fa(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/users/${reset2faTarget.id}/reset-2fa`, {
        method: 'POST',
        headers: getAuthJsonHeaders(),
        body: JSON.stringify({ password: reset2faPassword }),
      });
      const data = await res.json().catch(() => ({}));
      setBanner({
        type: res.ok ? 'success' : 'error',
        msg: data.msg || (res.ok ? t('licenses.updateSuccess') : t('errors.roleToggle')),
      });
      if (res.ok) {
        setReset2faTarget(null);
        setReset2faPassword('');
        await loadUsers();
      }
    } finally {
      setResetting2fa(false);
    }
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget || !confirmPassword) return;
    setDeleting(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/users/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: getAuthJsonHeaders(),
        body: JSON.stringify({ password: confirmPassword }),
      });
      const data = await res.json().catch(() => ({}));
      setBanner({
        type: res.ok ? 'success' : 'error',
        msg: data.msg || (res.ok ? t('licenses.deleteSuccess') : t('errors.deleteUser')),
      });
      if (res.ok) {
        setDeleteTarget(null);
        setConfirmPassword('');
        await loadUsers();
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Stack gap="lg" className="gts-full-width">
      <Paper p="lg" radius="md" className="gts-panel-header">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Stack gap={4}>
            <Title order={2} className="brand-logo gts-army-title">
              {t('users.title')}
            </Title>
            <Text size="sm" className="gts-text-muted">
              {t('users.subtitle')}
            </Text>
          </Stack>
          <Group gap="xs">
            <Button
              size="xs"
              variant="default"
              className="gts-btn-primary"
              leftSection={<IconPlus size={15} />}
              onClick={() => setCreateOpen(true)}
            >
              {t('users.createButton')}
            </Button>
            <Tooltip label={t('header.refreshTooltip')}>
              <ActionIcon
                variant="default"
                size="lg"
                className="gts-btn-ghost"
                aria-label={t('header.refreshTooltip')}
                onClick={loadUsers}
              >
                <IconRefresh size={18} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Group>
      </Paper>

      {banner && (
        <Alert
          className="gts-alert"
          data-tone={banner.type === 'success' ? 'success' : 'danger'}
          icon={
            banner.type === 'success' ? <IconCheck size={18} /> : <IconAlertTriangle size={18} />
          }
          withCloseButton
          onClose={() => setBanner(null)}
        >
          {banner.msg}
        </Alert>
      )}

      <Paper p="lg" radius="md" className="gts-panel-card">
        <Stack gap="md">
          <TextInput
            placeholder={t('users.searchPlaceholder')}
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            className="gts-input"
          />

          {loading ? (
            <Center py="xl">
              <Loader size="md" />
            </Center>
          ) : (
            <Table.ScrollContainer minWidth={720}>
              <Table
                withRowBorders
                classNames={{
                  thead: 'gts-army-table-head',
                  th: 'gts-army-table-th',
                  td: 'gts-army-table-td',
                }}
              >
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>{t('users.colUser')}</Table.Th>
                    <Table.Th>{t('users.colContact')}</Table.Th>
                    <Table.Th>{t('users.colClubs')}</Table.Th>
                    <Table.Th>{t('users.colSalesman')}</Table.Th>
                    <Table.Th>{t('users.colSudo')}</Table.Th>
                    <Table.Th ta="right">{t('users.colDelete')}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {filtered.map((u) => (
                    <Table.Tr key={u.id}>
                      <Table.Td>
                        <Group gap="xs" wrap="wrap">
                          <Text size="sm" fw={700} className="gts-text-heading">
                            {u.display_name}
                          </Text>
                          <Badge
                            variant="outline"
                            size="xs"
                            className="gts-status-badge"
                            data-tone={u.is_app_admin ? 'danger' : u.is_salesman ? 'accent' : 'success'}
                          >
                            {u.is_app_admin
                              ? t('users.roleAdmin')
                              : u.is_salesman
                                ? t('users.roleSalesman')
                                : t('users.roleStandard')}
                          </Badge>
                          <Badge
                            variant="outline"
                            size="xs"
                            className="gts-status-badge"
                            data-tone={
                              u.totp_enabled
                                ? 'success'
                                : u.is_app_admin || u.is_salesman
                                  ? 'warning'
                                  : 'muted'
                            }
                          >
                            {u.totp_enabled ? t('users.mfaOnBadge') : t('users.mfaOffBadge')}
                          </Badge>
                        </Group>
                      </Table.Td>
                      <Table.Td>
                        <Stack gap={2}>
                          <Text size="xs" className="gts-text-secondary">
                            {u.email}
                          </Text>
                          {u.discord_account && (
                            <Text size="xs" className="gts-text-muted">
                              {u.discord_account}
                            </Text>
                          )}
                        </Stack>
                      </Table.Td>
                      <Table.Td>
                        <Badge variant="outline" size="xs" className="gts-game-meta-tag">
                          {t('users.clubsCount', { count: u.owned_clubs_count })}
                        </Badge>
                      </Table.Td>
                      <Table.Td>
                        <Switch
                          checked={Boolean(u.is_salesman)}
                          onChange={() => handleToggleSalesman(u.id)}
                          aria-label={t('users.colSalesman')}
                        />
                      </Table.Td>
                      <Table.Td>
                        <Switch
                          checked={u.is_app_admin}
                          onChange={() => handleToggleAdmin(u.id)}
                          aria-label={t('users.colSudo')}
                        />
                      </Table.Td>
                      <Table.Td ta="right">
                        <Group gap={6} justify="flex-end" wrap="nowrap">
                          {u.totp_enabled && (
                            <Tooltip label={t('users.reset2faTooltip')}>
                              <ActionIcon
                                variant="default"
                                size="md"
                                className="gts-btn-ghost"
                                aria-label={t('users.reset2faTooltip')}
                                onClick={() => {
                                  setReset2faTarget(u);
                                  setReset2faPassword('');
                                }}
                              >
                                <IconShieldOff size={15} />
                              </ActionIcon>
                            </Tooltip>
                          )}
                          <Tooltip label={t('users.deleteTooltip')}>
                            <ActionIcon
                              variant="default"
                              size="md"
                              className="gts-btn-danger"
                              aria-label={t('users.deleteTooltip')}
                              onClick={() => {
                                setDeleteTarget(u);
                                setConfirmPassword('');
                              }}
                            >
                              <IconTrash size={15} />
                            </ActionIcon>
                          </Tooltip>
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          )}
        </Stack>
      </Paper>

      {/* Create User / Admin Modal */}
      <Modal
        opened={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t('users.createModalTitle')}
        classNames={{
          content: 'gts-modal-content',
          header: 'gts-modal-header',
          title: 'gts-modal-title',
        }}
      >
        <form onSubmit={handleCreateUser}>
          <Stack gap="md">
            <TextInput
              label={t('users.colUser')}
              value={newUsername}
              onChange={(e) => setNewUsername(e.currentTarget.value)}
              required
              className="gts-input"
            />
            <TextInput
              label={t('login.emailLabel')}
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.currentTarget.value)}
              required
              className="gts-input"
            />
            <TextInput
              label={t('users.discordOptional')}
              value={newDiscord}
              onChange={(e) => setNewDiscord(e.currentTarget.value)}
              className="gts-input"
            />
            <Switch
              label={t('users.grantSalesmanLabel')}
              checked={newIsSalesman}
              onChange={(e) => setNewIsSalesman(e.currentTarget.checked)}
            />
            <Switch
              label={t('users.grantAdminLabel')}
              checked={newIsAdmin}
              onChange={(e) => setNewIsAdmin(e.currentTarget.checked)}
            />
            <Group justify="flex-end" gap="xs">
              <Button variant="default" className="gts-btn-ghost" onClick={() => setCreateOpen(false)}>
                {t('deleteModal.cancel')}
              </Button>
              <Button type="submit" loading={creating} variant="default" className="gts-btn-primary">
                {t('users.createButton')}
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      {/* Confirm Delete Modal */}
      <Modal
        opened={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={t('deleteModal.title')}
        classNames={{
          content: 'gts-modal-content',
          header: 'gts-modal-header',
          title: 'gts-modal-title',
        }}
      >
        <form onSubmit={handleConfirmDelete}>
          <Stack gap="md">
            <Text size="sm" className="gts-text-secondary">
              {deleteTarget
                ? t('deleteModal.body', {
                    name: deleteTarget.display_name,
                    email: deleteTarget.email,
                  })
                : ''}
            </Text>
            <PasswordInput
              label={t('deleteModal.passwordLabel')}
              placeholder={t('deleteModal.passwordPlaceholder')}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.currentTarget.value)}
              required
              className="gts-input"
            />
            <Group justify="flex-end" gap="xs">
              <Button
                variant="default"
                className="gts-btn-ghost"
                onClick={() => setDeleteTarget(null)}
              >
                {t('deleteModal.cancel')}
              </Button>
              <Button type="submit" loading={deleting} variant="default" className="gts-btn-danger">
                {t('deleteModal.confirm')}
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      <Modal
        opened={Boolean(reset2faTarget)}
        onClose={() => setReset2faTarget(null)}
        title={t('reset2faModal.title')}
        classNames={{
          content: 'gts-modal-content',
          header: 'gts-modal-header',
          title: 'gts-modal-title',
        }}
      >
        <form onSubmit={handleConfirmReset2fa}>
          <Stack gap="md">
            <Text size="sm" className="gts-text-secondary">
              {reset2faTarget
                ? t('reset2faModal.body', {
                    name: reset2faTarget.display_name,
                    email: reset2faTarget.email,
                  })
                : ''}
            </Text>
            <PasswordInput
              label={t('deleteModal.passwordLabel')}
              placeholder={t('deleteModal.passwordPlaceholder')}
              value={reset2faPassword}
              onChange={(e) => setReset2faPassword(e.currentTarget.value)}
              required
              className="gts-input"
            />
            <Group justify="flex-end" gap="xs">
              <Button
                variant="default"
                className="gts-btn-ghost"
                onClick={() => setReset2faTarget(null)}
              >
                {t('deleteModal.cancel')}
              </Button>
              <Button type="submit" loading={resetting2fa} variant="default" className="gts-btn-danger">
                {t('reset2faModal.confirm')}
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </Stack>
  );
}

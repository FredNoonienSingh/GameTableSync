'use client';

import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  ActionIcon,
  Button,
  Group,
  NumberInput,
  Paper,
  Select,
  SimpleGrid,
  Switch,
  Table,
  Text,
  TextInput,
} from '@mantine/core';
import { IconPlus, IconTrash, IconUsers } from '@tabler/icons-react';
import { type ClubEmployeeDto } from '../../../../context/ClubManagementContext';

export interface AddEmployeePayload {
  user_identifier: string;
  role_title: string;
  weekly_hours: number;
  is_keymaster: boolean;
  can_manage_tournaments: boolean;
  can_manage_events: boolean;
}

interface EmployeeTeamTabProps {
  employees: ClubEmployeeDto[];
  staffRoles: string[];
  isOwner: boolean;
  onAddEmployee: (payload: AddEmployeePayload) => Promise<boolean>;
  onUpdateEmployee: (emp: ClubEmployeeDto, patch: Partial<ClubEmployeeDto>) => Promise<void>;
  onDeleteEmployee: (empId: string) => Promise<void>;
}

export function EmployeeTeamTab({
  employees,
  staffRoles,
  isOwner,
  onAddEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
}: EmployeeTeamTabProps) {
  const t = useTranslations('ClubManager');
  const tShift = useTranslations('ShiftPlanner');

  const [empIdentifier, setEmpIdentifier] = useState('');
  const [empRoleTitle, setEmpRoleTitle] = useState<string>('Keymaster');
  const [empWeeklyHours, setEmpWeeklyHours] = useState<number>(20);
  const [empIsKeymaster, setEmpIsKeymaster] = useState(true);
  const [empCanTournaments, setEmpCanTournaments] = useState(true);
  const [empCanEvents, setEmpCanEvents] = useState(true);

  useEffect(() => {
    if (staffRoles.length > 0 && !staffRoles.includes(empRoleTitle)) {
      setEmpRoleTitle(staffRoles[0]);
    }
  }, [staffRoles, empRoleTitle]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empIdentifier.trim()) return;
    const ok = await onAddEmployee({
      user_identifier: empIdentifier.trim(),
      role_title: empRoleTitle.trim() || 'Staff',
      weekly_hours: empWeeklyHours,
      is_keymaster: empIsKeymaster,
      can_manage_tournaments: empCanTournaments,
      can_manage_events: empCanEvents,
    });
    if (ok) {
      setEmpIdentifier('');
    }
  };

  return (
    <Paper p="lg" radius="md" className="gts-panel-card gts-form">
      <Group gap="xs" mb="md">
        <IconUsers size={18} className="gts-section-icon" />
        <Text className="gts-section-heading">
          {t('employees.teamSectionTitle', { count: employees.length })}
        </Text>
      </Group>

      {isOwner && (
        <form onSubmit={handleSubmit}>
          <SimpleGrid
            cols={{ base: 1, sm: 4 }}
            spacing="md"
            mb="sm"
            className="gts-align-end"
          >
            <TextInput
              label={t('employees.userEmailLabel')}
              placeholder="staff@store.de"
              required
              value={empIdentifier}
              onChange={(e) => setEmpIdentifier(e.currentTarget.value)}
            />
            <Select
              label={tShift('roleFieldLabel')}
              data={staffRoles}
              value={empRoleTitle}
              onChange={(v) => v && setEmpRoleTitle(v)}
              className="gts-input"
            />
            <NumberInput
              label={t('employees.weeklyHoursLabel')}
              min={1}
              max={60}
              step={1}
              value={empWeeklyHours}
              onChange={(v) => setEmpWeeklyHours(Number(v) || 20)}
            />
            <Button
              type="submit"
              variant="default"
              className="gts-btn-primary"
              leftSection={<IconPlus size={14} />}
            >
              {t('employees.addBtn')}
            </Button>
          </SimpleGrid>

          <Group gap="lg" mb="md">
            <Switch
              size="xs"
              label={t('employees.keymasterSwitch')}
              checked={empIsKeymaster}
              onChange={(e) => setEmpIsKeymaster(e.currentTarget.checked)}
            />
            <Switch
              size="xs"
              label={t('employees.tournamentsSwitch')}
              checked={empCanTournaments}
              onChange={(e) => setEmpCanTournaments(e.currentTarget.checked)}
            />
            <Switch
              size="xs"
              label={t('employees.eventsSwitch')}
              checked={empCanEvents}
              onChange={(e) => setEmpCanEvents(e.currentTarget.checked)}
            />
          </Group>
        </form>
      )}

      <Table striped highlightOnHover className="gts-data-table">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>{t('employees.colStaff')}</Table.Th>
            <Table.Th>{t('employees.colRole')}</Table.Th>
            <Table.Th>{t('employees.colWeeklyHours')}</Table.Th>
            <Table.Th>{t('employees.keymasterSwitch')}</Table.Th>
            <Table.Th>{t('employees.colTournaments')}</Table.Th>
            <Table.Th>{t('employees.colEvents')}</Table.Th>
            {isOwner && <Table.Th>{t('common.delete')}</Table.Th>}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {employees.map((emp) => (
            <Table.Tr key={emp.id}>
              <Table.Td fw={700} className="gts-text-heading">
                {emp.display_name}
              </Table.Td>
              <Table.Td className="gts-text-secondary">
                <Select
                  size="xs"
                  disabled={!isOwner}
                  value={emp.role_title || staffRoles[0]}
                  data={
                    emp.role_title && !staffRoles.includes(emp.role_title)
                      ? [emp.role_title, ...staffRoles]
                      : staffRoles
                  }
                  onChange={(v) => v && onUpdateEmployee(emp, { role_title: v })}
                  className="gts-input"
                />
              </Table.Td>
              <Table.Td>
                <NumberInput
                  size="xs"
                  w={90}
                  min={1}
                  max={60}
                  disabled={!isOwner}
                  value={emp.weekly_hours ?? 20}
                  onChange={(v) =>
                    onUpdateEmployee(emp, { weekly_hours: Number(v) || 20 })
                  }
                  suffix={t('employees.hoursPerWeekSuffix')}
                />
              </Table.Td>
              <Table.Td>
                <Switch
                  size="xs"
                  checked={emp.is_keymaster}
                  disabled={!isOwner}
                  onChange={(e) =>
                    onUpdateEmployee(emp, { is_keymaster: e.currentTarget.checked })
                  }
                />
              </Table.Td>
              <Table.Td>
                <Switch
                  size="xs"
                  checked={emp.can_manage_tournaments}
                  disabled={!isOwner}
                  onChange={(e) =>
                    onUpdateEmployee(emp, {
                      can_manage_tournaments: e.currentTarget.checked,
                    })
                  }
                />
              </Table.Td>
              <Table.Td>
                <Switch
                  size="xs"
                  checked={emp.can_manage_events}
                  disabled={!isOwner}
                  onChange={(e) =>
                    onUpdateEmployee(emp, {
                      can_manage_events: e.currentTarget.checked,
                    })
                  }
                />
              </Table.Td>
              {isOwner && (
                <Table.Td>
                  <ActionIcon
                    variant="default"
                    className="gts-icon-btn-danger"
                    onClick={() => onDeleteEmployee(emp.id)}
                  >
                    <IconTrash size={16} />
                  </ActionIcon>
                </Table.Td>
              )}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Paper>
  );
}

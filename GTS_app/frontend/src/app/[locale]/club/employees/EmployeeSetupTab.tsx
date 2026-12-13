'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import {
  ShiftPlannerControls,
  type BulkShiftPayload,
  type ShiftTemplateItem,
} from '@gts/ui';
import { type ClubEmployeeDto } from '../../../../context/ClubManagementContext';

interface EmployeeSetupTabProps {
  isOwner: boolean;
  canScheduleEmployees: boolean;
  staffRoles: string[];
  shiftTemplates: ShiftTemplateItem[];
  employees: ClubEmployeeDto[];
  bulkSubmitting: boolean;
  onSaveRoles: (nextRoles: string[]) => Promise<void>;
  onSaveTemplates: (nextTemplates: ShiftTemplateItem[]) => Promise<void>;
  onBulkCreateShifts: (payload: BulkShiftPayload) => Promise<boolean>;
}

export function buildShiftPlannerLabels(tShift: (key: string) => string) {
  return {
    rolesTitle: tShift('rolesTitle'),
    rolesSubtitle: tShift('rolesSubtitle'),
    rolePlaceholder: tShift('rolePlaceholder'),
    addRoleCta: tShift('addRoleCta'),
    removeRoleTooltip: tShift('removeRoleTooltip'),
    templatesTitle: tShift('templatesTitle'),
    templatesSubtitle: tShift('templatesSubtitle'),
    templateNameLabel: tShift('templateNameLabel'),
    templateNamePlaceholder: tShift('templateNamePlaceholder'),
    startTimeLabel: tShift('startTimeLabel'),
    endTimeLabel: tShift('endTimeLabel'),
    addTemplateCta: tShift('addTemplateCta'),
    removeTemplateTooltip: tShift('removeTemplateTooltip'),
    schedulerTitle: tShift('schedulerTitle'),
    schedulerSubtitle: tShift('schedulerSubtitle'),
    employeeLabel: tShift('employeeLabel'),
    employeePlaceholder: tShift('employeePlaceholder'),
    templateSelectLabel: tShift('templateSelectLabel'),
    templateSelectPlaceholder: tShift('templateSelectPlaceholder'),
    dateFromLabel: tShift('dateFromLabel'),
    dateToLabel: tShift('dateToLabel'),
    weekdaysLabel: tShift('weekdaysLabel'),
    weekdayShortLabels: [
      tShift('wdMon'),
      tShift('wdTue'),
      tShift('wdWed'),
      tShift('wdThu'),
      tShift('wdFri'),
      tShift('wdSat'),
      tShift('wdSun'),
    ] as [string, string, string, string, string, string, string],
    noteLabel: tShift('noteLabel'),
    notePlaceholder: tShift('notePlaceholder'),
    assignShiftsCta: tShift('assignShiftsCta'),
  };
}

export function EmployeeSetupTab({
  isOwner,
  canScheduleEmployees,
  staffRoles,
  shiftTemplates,
  employees,
  bulkSubmitting,
  onSaveRoles,
  onSaveTemplates,
  onBulkCreateShifts,
}: EmployeeSetupTabProps) {
  const tShift = useTranslations('ShiftPlanner');

  if (!isOwner) return null;

  return (
    <ShiftPlannerControls
      section="setup"
      staffRoles={staffRoles}
      shiftTemplates={shiftTemplates}
      employeeOptions={employees.map((e) => ({
        value: e.id,
        label: `${e.display_name} (${e.role_title})`,
      }))}
      canManageRoles={isOwner}
      canScheduleShifts={isOwner && canScheduleEmployees}
      submitting={bulkSubmitting}
      onSaveRoles={onSaveRoles}
      onSaveTemplates={onSaveTemplates}
      onBulkCreateShifts={onBulkCreateShifts}
      labels={buildShiftPlannerLabels(tShift)}
    />
  );
}

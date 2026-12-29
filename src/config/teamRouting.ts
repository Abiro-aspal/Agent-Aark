/**
 * Team Routing & ServiceNow Group Mapping Configuration
 */

export interface TeamRoutingTarget {
  groupName: string;
  email: string;
}

export const TEAM_ROUTING_MAP: Record<string, TeamRoutingTarget> = {
  'Networking & Gateway': {
    groupName: 'Network',
    email: '',
  },
  'Database & Storage': {
    groupName: 'Database',
    email: '',
  },
  'Kubernetes & Containers': {
    groupName: 'ITSM Engineering',
    email: '',
  },
  'Cloud & Infrastructure': {
    groupName: 'Datacenter Engineering',
    email: 'datacenter.engineering@example.com',
  },
  'Auth & Security': {
    groupName: 'IT Securities',
    email: '',
  },
  'Application Runtime': {
    groupName: 'Software',
    email: '',
  },
  'Service Catalog': {
    groupName: 'Service Desk',
    email: '',
  },
};

export const DEFAULT_FALLBACK_GROUP = 'Incident Management';
export const DEFAULT_CALLER_USER_NAME = 'agent_aark';

/**
 * Returns the configured default caller username (from env or fallback)
 */
export function getDefaultCallerUserName(): string {
  return (process.env.SERVICENOW_DEFAULT_CALLER || DEFAULT_CALLER_USER_NAME).trim();
}

/**
 * Maps known non-existent groups or team names to existing groups in ServiceNow,
 * falling back to Incident Management and raising a warning.
 */
export function normalizeGroupName(requestedGroup?: string): {
  groupName: string;
  warning?: string;
} {
  const name = (requestedGroup || '').trim();
  if (!name) {
    return {
      groupName: DEFAULT_FALLBACK_GROUP,
      warning: `Empty assignment group requested; falling back to "${DEFAULT_FALLBACK_GROUP}".`,
    };
  }

  // Explicit non-existent group fallbacks per policy
  if (name === 'Change Management' || name === 'Problem Solving') {
    return {
      groupName: DEFAULT_FALLBACK_GROUP,
      warning: `Group "${name}" does not exist in ServiceNow; falling back to "${DEFAULT_FALLBACK_GROUP}".`,
    };
  }

  return { groupName: name };
}

/**
 * Resolves routing by runbook category.
 */
export function getTeamRoutingForCategory(category?: string): {
  groupName: string;
  email: string;
  warning?: string;
} {
  if (!category) {
    return {
      groupName: DEFAULT_FALLBACK_GROUP,
      email: '',
      warning: `No category provided; routed to default group "${DEFAULT_FALLBACK_GROUP}".`,
    };
  }

  const found = TEAM_ROUTING_MAP[category];
  if (found) {
    const normalized = normalizeGroupName(found.groupName);
    return {
      groupName: normalized.groupName,
      email: found.email,
      warning: normalized.warning,
    };
  }

  return {
    groupName: DEFAULT_FALLBACK_GROUP,
    email: '',
    warning: `Category "${category}" has no explicit team mapping; routed to default group "${DEFAULT_FALLBACK_GROUP}".`,
  };
}

import { getServiceClient } from './supabase';
import { NAMES_POOL, SECTION_ORDER } from './data';
import { SPECIAL_ROLES, type SpecialRole } from './roles';

export interface RosterAnalysis {
  timestamp: string;
  versionId: string | null;
  totalPositions: number;
  assignedCount: number;
  unassignedCount: number;
  unassignedLocations: Array<{ section: string; location: string }>;
  duplicateAssignments: Array<{ prefect: string; count: number; locations: string[] }>;
  ceremonialRoles: Record<SpecialRole, { assignedTo: string | null; location: string | null }>;
  sectionBreakdown: Record<string, Array<{ location: string; prefect: string; specialRole: string | null }>>;
  activePrefects: string[];
}

export interface WorkloadDistribution {
  timestamp: string;
  totalPrefectsInPool: number;
  activeDutiesCount: number;
  unassignedPrefectsCount: number;
  unassignedPrefects: string[];
  currentRosterCounts: Array<{ prefect: string; count: number; locations: string[]; specialRole?: string | null }>;
  historicalSnapshotsExamined: number;
  historicalTopAssigned: Array<{ prefect: string; totalHistoricalDuties: number }>;
  balanceAssessment: {
    isBalanced: boolean;
    summary: string;
    maxAssignedPerPerson: number;
    minAssignedPerPerson: number;
  };
}

export interface RequestsSummary {
  timestamp: string;
  totalRequests: number;
  recentCountLast7Days: number;
  byHouse: Record<string, number>;
  byRole: { prefects: number; nonPrefects: number };
  recentRequests: Array<{
    id: string;
    name: string;
    house: string;
    isPrefect: boolean;
    message: string;
    submittedAt: string;
  }>;
}

export interface AttentionItems {
  timestamp: string;
  criticalIssues: string[];
  unassignedDuties: Array<{ section: string; location: string }>;
  missingCeremonialRoles: string[];
  duplicateAssignments: Array<{ prefect: string; locations: string[] }>;
  unassignedPrefects: string[];
  recentSubmissionsNeedingReview: number;
  healthStatus: 'HEALTHY' | 'NEEDS_ATTENTION' | 'CRITICAL';
}

/**
 * 1. Current Roster Analysis
 */
export async function getCurrentRosterAnalysis(): Promise<RosterAnalysis> {
  const supa = getServiceClient();

  const { data: latestVersion } = await supa
    .from('duty_assignments')
    .select('version_id')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (!latestVersion) {
    return {
      timestamp: new Date().toISOString(),
      versionId: null,
      totalPositions: 0,
      assignedCount: 0,
      unassignedCount: 0,
      unassignedLocations: [],
      duplicateAssignments: [],
      ceremonialRoles: {
        Drumbeat: { assignedTo: null, location: null },
        Command: { assignedTo: null, location: null },
        Pledge: { assignedTo: null, location: null },
      },
      sectionBreakdown: {},
      activePrefects: [],
    };
  }

  const { data: rows } = await supa
    .from('duty_assignments')
    .select('*')
    .eq('version_id', latestVersion.version_id)
    .order('sort_order', { ascending: true });

  const assignments = rows || [];
  const totalPositions = assignments.length;
  const unassignedLocations: Array<{ section: string; location: string }> = [];
  const prefectMap: Record<string, string[]> = {};
  const activePrefectsSet = new Set<string>();

  const sectionBreakdown: Record<string, Array<{ location: string; prefect: string; specialRole: string | null }>> = {};
  SECTION_ORDER.forEach((s) => (sectionBreakdown[s] = []));

  const ceremonialRoles: Record<SpecialRole, { assignedTo: string | null; location: string | null }> = {
    Drumbeat: { assignedTo: null, location: null },
    Command: { assignedTo: null, location: null },
    Pledge: { assignedTo: null, location: null },
  };

  assignments.forEach((row) => {
    const isPlaceholder =
      !row.prefect_name ||
      row.prefect_name.trim() === '' ||
      row.prefect_name.trim().toLowerCase() === 'assign name';

    if (isPlaceholder) {
      unassignedLocations.push({ section: row.section, location: row.location });
    } else {
      activePrefectsSet.add(row.prefect_name);
      if (!prefectMap[row.prefect_name]) {
        prefectMap[row.prefect_name] = [];
      }
      prefectMap[row.prefect_name].push(`${row.location} (${row.section})`);
    }

    if (!sectionBreakdown[row.section]) {
      sectionBreakdown[row.section] = [];
    }
    sectionBreakdown[row.section].push({
      location: row.location,
      prefect: row.prefect_name,
      specialRole: row.special_role || null,
    });

    if (row.special_role && row.special_role in ceremonialRoles) {
      ceremonialRoles[row.special_role as SpecialRole] = {
        assignedTo: isPlaceholder ? null : row.prefect_name,
        location: row.location,
      };
    }
  });

  const duplicateAssignments: Array<{ prefect: string; count: number; locations: string[] }> = [];
  Object.entries(prefectMap).forEach(([prefect, locs]) => {
    if (locs.length > 1) {
      duplicateAssignments.push({ prefect, count: locs.length, locations: locs });
    }
  });

  return {
    timestamp: new Date().toISOString(),
    versionId: latestVersion.version_id,
    totalPositions,
    assignedCount: totalPositions - unassignedLocations.length,
    unassignedCount: unassignedLocations.length,
    unassignedLocations,
    duplicateAssignments,
    ceremonialRoles,
    sectionBreakdown,
    activePrefects: Array.from(activePrefectsSet),
  };
}

/**
 * 2. Workload Distribution & Balance Analysis
 */
export async function getWorkloadDistribution(): Promise<WorkloadDistribution> {
  const supa = getServiceClient();

  const currentAnalysis = await getCurrentRosterAnalysis();
  const activePrefectCounts: Record<string, { count: number; locations: string[]; specialRole?: string | null }> = {};

  Object.values(currentAnalysis.sectionBreakdown).forEach((items) => {
    items.forEach((item) => {
      const name = item.prefect?.trim();
      if (name && name.toLowerCase() !== 'assign name') {
        if (!activePrefectCounts[name]) {
          activePrefectCounts[name] = { count: 0, locations: [], specialRole: item.specialRole };
        }
        activePrefectCounts[name].count++;
        activePrefectCounts[name].locations.push(item.location);
        if (item.specialRole) {
          activePrefectCounts[name].specialRole = item.specialRole;
        }
      }
    });
  });

  const unassignedPrefects = NAMES_POOL.filter((p) => !activePrefectCounts[p]);

  const currentRosterCounts = Object.entries(activePrefectCounts)
    .map(([prefect, data]) => ({ prefect, ...data }))
    .sort((a, b) => b.count - a.count);

  // Historical aggregation across past snapshots
  const { data: pastSnapshots } = await supa
    .from('duty_assignments')
    .select('version_id, prefect_name, created_at')
    .order('created_at', { ascending: false })
    .limit(400);

  const historicalMap: Record<string, number> = {};
  const versionIdsSeen = new Set<string>();

  if (pastSnapshots) {
    pastSnapshots.forEach((row) => {
      if (row.version_id) versionIdsSeen.add(row.version_id);
      const name = row.prefect_name?.trim();
      if (name && name.toLowerCase() !== 'assign name') {
        historicalMap[name] = (historicalMap[name] || 0) + 1;
      }
    });
  }

  const historicalTopAssigned = Object.entries(historicalMap)
    .map(([prefect, totalHistoricalDuties]) => ({ prefect, totalHistoricalDuties }))
    .sort((a, b) => b.totalHistoricalDuties - a.totalHistoricalDuties);

  const maxAssignedPerPerson = currentRosterCounts.length > 0 ? currentRosterCounts[0].count : 0;
  const minAssignedPerPerson = unassignedPrefects.length > 0 ? 0 : (currentRosterCounts[currentRosterCounts.length - 1]?.count || 0);

  const isBalanced = maxAssignedPerPerson <= 1 && currentAnalysis.duplicateAssignments.length === 0;
  let summary = '';
  if (isBalanced) {
    summary = `Roster is well-balanced: No prefect has more than 1 duty in the active schedule.`;
  } else {
    summary = `Imbalance detected: Some prefects have ${maxAssignedPerPerson} duties while ${unassignedPrefects.length} prefects currently have 0 assigned duties.`;
  }

  return {
    timestamp: new Date().toISOString(),
    totalPrefectsInPool: NAMES_POOL.length,
    activeDutiesCount: currentAnalysis.assignedCount,
    unassignedPrefectsCount: unassignedPrefects.length,
    unassignedPrefects,
    currentRosterCounts,
    historicalSnapshotsExamined: versionIdsSeen.size,
    historicalTopAssigned,
    balanceAssessment: {
      isBalanced,
      summary,
      maxAssignedPerPerson,
      minAssignedPerPerson,
    },
  };
}

/**
 * 3. Repetitive Assignments Detection
 */
export async function getRoleAndLocationRepetition(): Promise<{
  timestamp: string;
  consecutiveLocations: Array<{ prefect: string; location: string; count: number }>;
  sectionDistribution: Record<string, number>;
}> {
  const supa = getServiceClient();

  const { data: pastSnapshots } = await supa
    .from('duty_assignments')
    .select('version_id, prefect_name, location, section, created_at')
    .order('created_at', { ascending: false })
    .limit(300);

  const locationCounts: Record<string, Record<string, number>> = {};
  const sectionDistribution: Record<string, number> = {};

  if (pastSnapshots) {
    pastSnapshots.forEach((row) => {
      const name = row.prefect_name?.trim();
      if (name && name.toLowerCase() !== 'assign name') {
        if (!locationCounts[name]) locationCounts[name] = {};
        locationCounts[name][row.location] = (locationCounts[name][row.location] || 0) + 1;
        sectionDistribution[row.section] = (sectionDistribution[row.section] || 0) + 1;
      }
    });
  }

  const consecutiveLocations: Array<{ prefect: string; location: string; count: number }> = [];
  Object.entries(locationCounts).forEach(([prefect, locs]) => {
    Object.entries(locs).forEach(([location, count]) => {
      if (count >= 2) {
        consecutiveLocations.push({ prefect, location, count });
      }
    });
  });

  consecutiveLocations.sort((a, b) => b.count - a.count);

  return {
    timestamp: new Date().toISOString(),
    consecutiveLocations,
    sectionDistribution,
  };
}

/**
 * 4. Requests & Feedback Submissions
 */
export async function getRequestsAndFeedbackSummary(params?: {
  days?: number;
  house?: string;
  isPrefect?: boolean;
}): Promise<RequestsSummary> {
  const supa = getServiceClient();

  let query = supa.from('submissions').select('*').order('created_at', { ascending: false });

  if (params?.house) {
    query = query.eq('house', params.house);
  }
  if (params?.isPrefect !== undefined) {
    query = query.eq('is_prefect', params.isPrefect);
  }

  const { data: allSubmissions } = await query;
  const submissions = allSubmissions || [];

  const daysCutoff = params?.days || 7;
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysCutoff);

  const byHouse = { Topaz: 0, Sapphire: 0, Ruby: 0, Emerald: 0 };
  const byRole = { prefects: 0, nonPrefects: 0 };
  let recentCountLast7Days = 0;

  const recentRequests: Array<{
    id: string;
    name: string;
    house: string;
    isPrefect: boolean;
    message: string;
    submittedAt: string;
  }> = [];

  submissions.forEach((s) => {
    if (s.house in byHouse) {
      byHouse[s.house as keyof typeof byHouse]++;
    }
    if (s.is_prefect) byRole.prefects++;
    else byRole.nonPrefects++;

    const createdAt = new Date(s.created_at);
    if (createdAt >= cutoffDate) {
      recentCountLast7Days++;
      recentRequests.push({
        id: s.id,
        name: s.name,
        house: s.house,
        isPrefect: s.is_prefect,
        message: s.message,
        submittedAt: s.created_at,
      });
    }
  });

  return {
    timestamp: new Date().toISOString(),
    totalRequests: submissions.length,
    recentCountLast7Days,
    byHouse,
    byRole,
    recentRequests,
  };
}

/**
 * 5. Verifiable Administrative Attention Items
 */
export async function getVerifiableAttentionItems(): Promise<AttentionItems> {
  const [roster, requests] = await Promise.all([
    getCurrentRosterAnalysis(),
    getRequestsAndFeedbackSummary({ days: 7 }),
  ]);

  const criticalIssues: string[] = [];

  if (roster.unassignedCount > 0) {
    criticalIssues.push(`${roster.unassignedCount} duty posts currently lack an assigned prefect.`);
  }

  if (roster.duplicateAssignments.length > 0) {
    roster.duplicateAssignments.forEach((dup) => {
      criticalIssues.push(`Duplicate Conflict: ${dup.prefect} is scheduled simultaneously at ${dup.count} locations: ${dup.locations.join(', ')}.`);
    });
  }

  const missingCeremonialRoles: string[] = [];
  (Object.keys(roster.ceremonialRoles) as SpecialRole[]).forEach((role) => {
    if (!roster.ceremonialRoles[role].assignedTo) {
      missingCeremonialRoles.push(role);
      criticalIssues.push(`Unassigned Ceremonial Role: ${role} (${SPECIAL_ROLES[role].symbol}) has not been allocated.`);
    }
  });

  const unassignedPrefects = NAMES_POOL.filter((p) => !roster.activePrefects.includes(p));

  let healthStatus: 'HEALTHY' | 'NEEDS_ATTENTION' | 'CRITICAL' = 'HEALTHY';
  if (roster.duplicateAssignments.length > 0 || roster.unassignedCount > 5) {
    healthStatus = 'CRITICAL';
  } else if (roster.unassignedCount > 0 || missingCeremonialRoles.length > 0 || requests.recentCountLast7Days > 0) {
    healthStatus = 'NEEDS_ATTENTION';
  }

  return {
    timestamp: new Date().toISOString(),
    criticalIssues,
    unassignedDuties: roster.unassignedLocations,
    missingCeremonialRoles,
    duplicateAssignments: roster.duplicateAssignments.map((d) => ({ prefect: d.prefect, locations: d.locations })),
    unassignedPrefects,
    recentSubmissionsNeedingReview: requests.recentCountLast7Days,
    healthStatus,
  };
}

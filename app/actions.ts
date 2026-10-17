'use server';

import { getServiceClient } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';
import type { DutyAssignment } from '@/lib/data';
import crypto from 'crypto';

// ============================================================
// AUTH
// ============================================================
export async function verifyPasscode(passcode: string): Promise<{ success: boolean; error?: string }> {
  try {
    const hash = crypto.createHash('sha256').update(passcode).digest('hex');
    const expectedHash = process.env.PASSCODE_HASH;

    if (expectedHash) {
      return { success: hash === expectedHash };
    }

    // Fallback: check against Supabase app_config
    try {
      const supa = getServiceClient();
      const { data, error } = await supa
        .from('app_config')
        .select('value')
        .eq('key', 'passcode_hash')
        .single();

      if (error || !data) {
        return { success: false, error: 'Authentication service unavailable' };
      }
      return { success: hash === data.value };
    } catch {
      return { success: false, error: 'Authentication service unavailable' };
    }
  } catch {
    return { success: false, error: 'Authentication failed' };
  }
}

// ============================================================
// DUTY ASSIGNMENTS — FETCH
// ============================================================
export async function fetchDutyAssignments(): Promise<{
  data: DutyAssignment[] | null;
  error?: string;
  versionId?: string;
}> {
  try {
    // Use anon client for public read
    const { data: latestVersion } = await supabase
      .from('duty_assignments')
      .select('version_id')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (!latestVersion) {
      return { data: null };
    }

    const { data, error } = await supabase
      .from('duty_assignments')
      .select('*')
      .eq('version_id', latestVersion.version_id)
      .order('sort_order', { ascending: true });

    if (error) {
      return { data: null, error: error.message };
    }

    return { data, versionId: latestVersion.version_id };
  } catch (err) {
    return { data: null, error: String(err) };
  }
}

// ============================================================
// DUTY ASSIGNMENTS — SAVE (protected)
// ============================================================
export async function saveDutyAssignments(
  assignments: DutyAssignment[],
  passcodeHash: string
): Promise<{ success: boolean; error?: string; versionId?: string; warning?: string }> {
  try {
    // Verify passcode hash server-side
    const expectedHash = process.env.PASSCODE_HASH;
    let authorized = false;

    if (expectedHash && passcodeHash === expectedHash) {
      authorized = true;
    } else {
      try {
        const supa = getServiceClient();
        const { data: config } = await supa
          .from('app_config')
          .select('value')
          .eq('key', 'passcode_hash')
          .single();
        if (config && passcodeHash === config.value) {
          authorized = true;
        }
      } catch {
        // fall through
      }
    }

    if (!authorized) {
      return { success: false, error: 'Unauthorized' };
    }

    const supa = getServiceClient();
    const versionId = new Date().toISOString();

    const rows = assignments.map((a, idx) => ({
      version_id: versionId,
      section: a.section,
      location: a.location,
      prefect_name: a.prefect_name,
      sort_order: a.sort_order ?? idx,
      special_role: a.special_role || null,
    }));

    const { error } = await supa.from('duty_assignments').insert(rows);

    if (error) {
      // If special_role column doesn't exist yet in Supabase, retry without it and return notice
      if (error.message?.includes('special_role') || error.message?.includes('column') || (error as any).code === '42703') {
        const fallbackRows = assignments.map((a, idx) => ({
          version_id: versionId,
          section: a.section,
          location: a.location,
          prefect_name: a.prefect_name,
          sort_order: a.sort_order ?? idx,
        }));
        const retry = await supa.from('duty_assignments').insert(fallbackRows);
        if (!retry.error) {
          return {
            success: true,
            versionId,
            warning: 'Notice: Run the Supabase SQL to enable permanent special role saving: ALTER TABLE duty_assignments ADD COLUMN special_role TEXT;'
          };
        }
      }
      return { success: false, error: error.message };
    }

    return { success: true, versionId };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ============================================================
// SUBMISSIONS — INSERT (public)
// ============================================================
export async function submitFeedback(formData: {
  name: string;
  house: string;
  is_prefect: boolean;
  message: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.from('submissions').insert({
      name: formData.name.trim(),
      house: formData.house,
      is_prefect: formData.is_prefect,
      message: formData.message.trim(),
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ============================================================
// SUBMISSIONS — FETCH (protected, service role)
// ============================================================
export async function fetchSubmissions(
  passcodeHash: string,
  filters?: { house?: string; isPrefect?: boolean }
): Promise<{
  data: Array<{
    id: string;
    name: string;
    house: string;
    is_prefect: boolean;
    message: string;
    created_at: string;
  }> | null;
  error?: string;
}> {
  try {
    // Verify auth
    const expectedHash = process.env.PASSCODE_HASH;
    let authorized = false;
    if (expectedHash && passcodeHash === expectedHash) {
      authorized = true;
    } else {
      try {
        const supa = getServiceClient();
        const { data: config } = await supa
          .from('app_config')
          .select('value')
          .eq('key', 'passcode_hash')
          .single();
        if (config && passcodeHash === config.value) {
          authorized = true;
        }
      } catch { /* fall through */ }
    }

    if (!authorized) {
      return { data: null, error: 'Unauthorized' };
    }

    const supa = getServiceClient();
    let query = supa
      .from('submissions')
      .select('*')
      .order('created_at', { ascending: false });

    if (filters?.house) {
      query = query.eq('house', filters.house);
    }
    if (filters?.isPrefect !== undefined) {
      query = query.eq('is_prefect', filters.isPrefect);
    }

    const { data, error } = await query;

    if (error) {
      return { data: null, error: error.message };
    }

    return { data };
  } catch (err) {
    return { data: null, error: String(err) };
  }
}

// ============================================================
// SUBMISSIONS — STATS (protected)
// ============================================================
export async function fetchSubmissionStats(
  passcodeHash: string
): Promise<{
  data: {
    total: number;
    byHouse: Record<string, number>;
    prefectCount: number;
    nonPrefectCount: number;
    recentCount: number;
  } | null;
  error?: string;
}> {
  try {
    const expectedHash = process.env.PASSCODE_HASH;
    let authorized = false;
    if (expectedHash && passcodeHash === expectedHash) {
      authorized = true;
    } else {
      try {
        const supa = getServiceClient();
        const { data: config } = await supa
          .from('app_config')
          .select('value')
          .eq('key', 'passcode_hash')
          .single();
        if (config && passcodeHash === config.value) {
          authorized = true;
        }
      } catch { /* fall through */ }
    }

    if (!authorized) {
      return { data: null, error: 'Unauthorized' };
    }

    const supa = getServiceClient();
    const { data: all, error } = await supa
      .from('submissions')
      .select('house, is_prefect, created_at');

    if (error || !all) {
      return { data: null, error: error?.message || 'Failed to fetch' };
    }

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const stats = {
      total: all.length,
      byHouse: { Topaz: 0, Sapphire: 0, Ruby: 0, Emerald: 0 } as Record<string, number>,
      prefectCount: 0,
      nonPrefectCount: 0,
      recentCount: 0,
    };

    for (const row of all) {
      if (row.house in stats.byHouse) stats.byHouse[row.house]++;
      if (row.is_prefect) stats.prefectCount++;
      else stats.nonPrefectCount++;
      if (new Date(row.created_at) >= sevenDaysAgo) stats.recentCount++;
    }

    return { data: stats };
  } catch (err) {
    return { data: null, error: String(err) };
  }
}

// ============================================================
// ROSTER INTELLIGENCE (Groq AI - Protected)
// ============================================================
export async function askRosterIntelligence(
  prompt: string,
  passcodeHash: string,
  history: Array<{ role: 'user' | 'assistant' | 'system'; content: string }> = []
): Promise<{ success: boolean; answer?: string; modelUsed?: string; error?: string }> {
  try {
    const expectedHash = process.env.PASSCODE_HASH;
    let authorized = false;

    if (expectedHash && passcodeHash === expectedHash) {
      authorized = true;
    } else {
      try {
        const supa = getServiceClient();
        const { data: config } = await supa
          .from('app_config')
          .select('value')
          .eq('key', 'passcode_hash')
          .single();
        if (config && passcodeHash === config.value) {
          authorized = true;
        }
      } catch {
        /* fall through */
      }
    }

    if (!authorized) {
      return { success: false, error: 'Unauthorized: Admin authentication required.' };
    }

    if (!prompt || prompt.trim() === '') {
      return { success: false, error: 'Question cannot be empty.' };
    }

    const { askGroq } = await import('@/lib/groq');
    const result = await askGroq(prompt.trim(), history);

    return {
      success: true,
      answer: result.answer,
      modelUsed: result.modelUsed,
      error: result.error,
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

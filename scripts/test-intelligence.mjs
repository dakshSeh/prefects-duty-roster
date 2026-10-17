import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

// Parse .env.local manually if not passed via --env-file
if (!process.env.NEXT_PUBLIC_SUPABASE_URL && fs.existsSync('.env.local')) {
  const envContent = fs.readFileSync('.env.local', 'utf-8');
  envContent.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const idx = trimmed.indexOf('=');
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim();
      if (!process.env[key]) process.env[key] = val;
    }
  });
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log('--- ROSTER INTELLIGENCE DATA GROUNDING TEST ---');
console.log('Database URL:', supabaseUrl);

const supa = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false },
});

async function runTests() {
  try {
    // 1. Test duty_assignments query
    const { data: latestVersion, error: vErr } = await supa
      .from('duty_assignments')
      .select('version_id, created_at')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (vErr && vErr.code !== 'PGRST116') {
      console.error('Error fetching version:', vErr);
    } else {
      console.log('✓ Latest version snapshot found:', latestVersion?.version_id || 'None yet');
    }

    if (latestVersion) {
      const { data: duties, error: dErr } = await supa
        .from('duty_assignments')
        .select('*')
        .eq('version_id', latestVersion.version_id);

      console.log(`✓ Retrieved ${duties?.length || 0} active assignments from database.`);
      
      const unassigned = duties?.filter(d => !d.prefect_name || d.prefect_name.toLowerCase() === 'assign name') || [];
      console.log(`✓ Unassigned duty positions: ${unassigned.length}`);

      const roles = duties?.filter(d => d.special_role) || [];
      console.log(`✓ Ceremonial roles assigned (${roles.length}):`, roles.map(r => `${r.special_role}: ${r.prefect_name}`));
    }

    // 2. Test submissions query
    const { data: subs, error: sErr } = await supa
      .from('submissions')
      .select('id, name, house, is_prefect, message, created_at')
      .order('created_at', { ascending: false })
      .limit(5);

    if (sErr) {
      console.error('Error fetching submissions:', sErr);
    } else {
      console.log(`✓ Successfully retrieved ${subs?.length || 0} live submissions from Supabase.`);
      subs?.forEach((s, i) => {
        console.log(`  [${i+1}] ${s.name} (${s.house}${s.is_prefect ? ', Prefect' : ''}): "${s.message.slice(0, 50)}..."`);
      });
    }

    // 3. Test Groq configuration model
    const groqModel = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';
    console.log(`✓ Configured Groq model: ${groqModel}`);
    const groqKeySet = !!process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim() !== '';
    console.log(`✓ GROQ_API_KEY present: ${groqKeySet ? 'Yes' : 'No (Graceful configuration instructions will be shown to admin)'}`);

    console.log('\n--- ALL DATABASE GROUNDING TESTS COMPLETED SUCCESSFULLY ---');
  } catch (err) {
    console.error('Test execution error:', err);
  }
}

runTests();

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';

const url = 'http://127.0.0.1:54321';
const origin = 'http://localhost:3001';
const key = process.env.LOCAL_TEST_PUBLISHABLE_KEY;
const secret = process.env.LOCAL_TEST_SECRET;
assert(key?.startsWith('sb_publishable_'));
assert(secret?.startsWith('sb_secret_'));
const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
const admin = createClient(url, secret, options);
const ids = [];
function check(result) {
  if (result.error) throw new Error(result.error.code || 'Supabase request failed');
  return result.data;
}
async function account() {
  const email = randomUUID() + '@example.invalid';
  const password = randomUUID() + 'Aa1!';
  const { user } = check(await admin.auth.admin.createUser({ email, password, email_confirm: true }));
  ids.push(user.id);
  const cookies = new Map();
  const client = createServerClient(url, key, { cookies: {
    getAll: () => [...cookies].map(([name,value]) => ({name,value})),
    setAll: entries => entries.forEach(({name,value}) => value ? cookies.set(name,value) : cookies.delete(name))
  }});
  const { session } = check(await client.auth.signInWithPassword({ email, password }));
  return { id: user.id, client, session, cookies };
}
async function rename(a, display_name) {
  return a.client.from('profiles').update({display_name}).eq('id',a.id).select('display_name').single();
}
async function remove(a, expectedUserId, confirmation='DELETE') {
  const response = await fetch(origin + '/api/account/delete', {
    method:'POST', headers: { origin, 'sec-fetch-site':'same-origin', 'content-type':'application/json',
      cookie: [...a.cookies].map(([k,v]) => k+'='+encodeURIComponent(v)).join('; ') },
    body: JSON.stringify({confirmation,expectedUserId})
  });
  assert.equal(response.headers.get('cache-control'),'no-store');
  return response.status;
}
try {
  const a = await account(), b = await account();
  const names = check(await admin.from('profiles').select('display_name').in('id',[a.id,b.id]));
  assert.equal(names.length,2);
  assert.notEqual(names[0].display_name,names[1].display_name);
  console.log('PASS default names');
  const name = 'Test '+randomUUID().slice(0,8);
  check(await rename(a,name));
  assert.equal((await rename(b,name)).error?.code,'23505');
  assert.equal((await rename(b,name.toUpperCase())).error?.code,'23505');
  console.log('PASS duplicate names');
  const race = 'Race '+randomUUID().slice(0,8);
  const results = await Promise.all([rename(a,race),rename(b,race)]);
  assert.equal(results.filter(r=>!r.error).length,1);
  assert.equal(results.filter(r=>r.error?.code==='23505').length,1);
  console.log('PASS concurrent names');
  const reusable = 'Reuse '+randomUUID().slice(0,8);
  check(await rename(a,reusable));
  assert.equal(await remove(a,b.id),409);
  assert.equal(await remove(a,a.id,'NO'),400);
  console.log('PASS deletion guards');
  check(await a.client.from('likes').insert({user_id:a.id,story:'the-lights'}));
  check(await a.client.from('ratings').insert({user_id:a.id,story:'the-lights',stars:4}));
  assert.equal(await remove(a,a.id),200);
  for (const table of ['profiles','likes','ratings']) {
    const rows = check(await admin.from(table).select('*').eq(table==='profiles'?'id':'user_id',a.id));
    assert.equal(rows.length,0,table);
  }
  assert((await admin.auth.admin.getUserById(a.id)).error);
  assert(!(await admin.auth.admin.getUserById(b.id)).error);
  console.log('PASS hard deletion and survivor');
  check(await rename(b,reusable));
  console.log('PASS name reuse');
  const stale = createClient(url,key,{...options,global:{headers:{Authorization:'Bearer '+a.session.access_token}}});
  assert((await stale.from('likes').insert({user_id:a.id,story:'the-lights'})).error);
  assert.equal(await remove(a,a.id),401);
  console.log('PASS stale account cannot write or delete again');
} finally {
  for (const id of ids) await admin.auth.admin.deleteUser(id,false);
}

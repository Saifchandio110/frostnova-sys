// FROSTNOVA.SYS admin user manager (Supabase Edge Function, name: admin-users).
// Runs on Supabase's servers. The service-role key lives ONLY here (Supabase provides it automatically); the website never sees it.
// Every request must come from a signed-in admin (checked with is_admin()). It can only touch accounts listed in the admins table.
// OWNER PROTECTION (enforced here AND by a database trigger, see docs/supabase-security-upgrade.sql):
//   - an account with role "owner" can never be removed, and
//   - only the owner themself can change the owner's email or password.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.0'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } })
const MIN_PW = 10
const mailOk = (x) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x)
const dupMsg = 'That email already has an account.'
const needSql = 'The security upgrade has not been applied yet. Run docs/supabase-security-upgrade.sql in Supabase (SQL Editor), then try again.'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const url = Deno.env.get('SUPABASE_URL'), anon = Deno.env.get('SUPABASE_ANON_KEY'), svc = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const caller = createClient(url, anon, { global: { headers: { Authorization: req.headers.get('Authorization') || '' } } })
    const ud = await caller.auth.getUser()
    if (ud.error || !ud.data || !ud.data.user) return json({ error: 'You are not signed in.' }, 401)
    const me = ud.data.user
    const chk = await caller.rpc('is_admin')
    if (chk.data !== true) return json({ error: 'This account is not an admin.' }, 403)
    const admin = createClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } })
    let b = {}
    try { b = await req.json() } catch (e) { b = {} }
    const act = b.action

    // All admin rows, read once per request. Fails closed if the "role" column is missing (SQL not applied).
    const all = await admin.from('admins').select('email,user_id,role')
    if (all.error) return json({ error: /role|column/i.test(all.error.message || '') ? needSql : all.error.message }, 503)
    const rows = all.data || []
    const lc = (x) => String(x || '').toLowerCase()
    const byId = (id) => rows.find((r) => r.user_id && r.user_id === id)
    const byEmail = (em) => rows.find((r) => lc(r.email) === lc(em))
    const meRow = byId(me.id) || rows.find((r) => !r.user_id && lc(r.email) === lc(me.email))
    const meOwner = !!(meRow && meRow.role === 'owner')
    const isOwnerRow = (r) => !!(r && r.role === 'owner')

    if (act === 'list') {
      const users = []
      for (const row of rows) {
        const role = row.role === 'owner' ? 'owner' : 'admin'
        if (row.user_id) {
          const g = await admin.auth.admin.getUserById(row.user_id)
          if (g.data && g.data.user) users.push({ id: g.data.user.id, email: g.data.user.email, role, created_at: g.data.user.created_at, last_sign_in_at: g.data.user.last_sign_in_at, you: g.data.user.id === me.id })
          else users.push({ id: row.user_id, email: row.email, role, missing: true, you: false })
        } else users.push({ id: null, email: row.email, role, pending: true, you: false })
      }
      return json({ users, owner_count: rows.filter(isOwnerRow).length, you_are_owner: meOwner })
    }

    if (act === 'add') {
      const email = lc(String(b.email || '').trim()), pw = String(b.password || '')
      if (!mailOk(email)) return json({ error: 'Please enter a valid email address.' }, 400)
      if (pw.length < MIN_PW) return json({ error: 'The password must be at least ' + MIN_PW + ' characters.' }, 400)
      // Never let anyone create (and so take over) the login of the owner's address.
      if (isOwnerRow(byEmail(email))) return json({ error: 'That email belongs to the owner and cannot be added again.' }, 403)
      const c = await admin.auth.admin.createUser({ email, password: pw, email_confirm: true })
      if (c.error || !c.data || !c.data.user) {
        const m = (c.error && c.error.message) || ''
        return json({ error: /already|exists|registered/i.test(m) ? dupMsg : (m || 'Could not create the user.') }, 400)
      }
      const ins = await admin.from('admins').upsert({ email, user_id: c.data.user.id }, { onConflict: 'email' })
      if (ins.error) { await admin.auth.admin.deleteUser(c.data.user.id); return json({ error: 'Could not add the admin: ' + ins.error.message }, 500) }
      return json({ ok: true, user: { id: c.data.user.id, email } })
    }

    if (act === 'remove') {
      const id = b.user_id || null, em = lc(String(b.email || '').trim())
      if (id && id === me.id) return json({ error: 'You cannot remove your own account.' }, 400)
      if (!id && em && em === lc(me.email)) return json({ error: 'You cannot remove your own account.' }, 400)
      const target = id ? byId(id) : (em ? byEmail(em) : null)
      if (!target) return json({ error: id ? 'That user is not an admin.' : 'Nothing to remove.' }, 400)
      if (isOwnerRow(target)) return json({ error: 'The owner cannot be removed.' }, 403)
      if (rows.length <= 1) return json({ error: 'At least one admin must remain.' }, 400)
      if (rows.filter(isOwnerRow).length < 1) return json({ error: 'No owner is set. Apply docs/supabase-security-upgrade.sql first.' }, 503)
      if (target.user_id) {
        const d = await admin.from('admins').delete().eq('user_id', target.user_id)
        if (d.error) return json({ error: d.error.message }, 500)
        const x = await admin.auth.admin.deleteUser(target.user_id)
        if (x.error) return json({ error: 'Admin rights were removed, but the login could not be deleted: ' + x.error.message }, 500)
      } else {
        const d = await admin.from('admins').delete().eq('email', target.email).is('user_id', null)
        if (d.error) return json({ error: d.error.message }, 500)
      }
      return json({ ok: true })
    }

    if (act === 'set_password') {
      const id = b.user_id, pw = String(b.password || '')
      if (!id) return json({ error: 'Missing user.' }, 400)
      if (pw.length < MIN_PW) return json({ error: 'The password must be at least ' + MIN_PW + ' characters.' }, 400)
      const target = byId(id)
      if (!target) return json({ error: 'That user is not an admin.' }, 400)
      if (isOwnerRow(target) && id !== me.id) return json({ error: "Only the owner can change the owner's password." }, 403)
      const u = await admin.auth.admin.updateUserById(id, { password: pw })
      if (u.error) return json({ error: u.error.message }, 400)
      return json({ ok: true })
    }

    if (act === 'set_email') {
      const email = lc(String(b.email || '').trim()), id = b.user_id || me.id
      if (!mailOk(email)) return json({ error: 'Please enter a valid email address.' }, 400)
      const target = byId(id)
      if (!target) return json({ error: 'That user is not an admin.' }, 400)
      if (isOwnerRow(target) && id !== me.id) return json({ error: "Only the owner can change the owner's email." }, 403)
      if (id === me.id) {
        // changing your own login email needs your current password (checked here on the server)
        const r = await fetch(url + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: anon, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: me.email, password: String(b.current_password || '') }) })
        if (!r.ok) return json({ error: 'The current password is not correct.' }, 400)
      }
      if (isOwnerRow(byEmail(email)) && lc(email) !== lc(target.email)) return json({ error: dupMsg }, 400)
      const u = await admin.auth.admin.updateUserById(id, { email, email_confirm: true })
      if (u.error) return json({ error: /already|exists|registered/i.test(u.error.message || '') ? dupMsg : u.error.message }, 400)
      await admin.from('admins').update({ email }).eq('user_id', id)
      return json({ ok: true, email })
    }

    return json({ error: 'Unknown action.' }, 400)
  } catch (e) {
    return json({ error: (e && e.message) || 'Unexpected error.' }, 500)
  }
})

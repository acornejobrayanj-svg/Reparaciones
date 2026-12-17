import { FormEvent, useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import type { Profile, Repair, RepairFormValues } from './types'

const today = new Date().toISOString().slice(0, 10)

const blankForm: RepairFormValues = {
  customer: '',
  phone: '',
  device: '',
  issue: '',
  cost: '',
  advance: '0',
  delivery_date: '',
}

function friendlyError(message: string) {
  const normalized = message.toLowerCase()
  if (normalized.includes('invalid login credentials')) return 'El correo o la contraseña no son correctos.'
  if (normalized.includes('user already registered')) return 'Ya existe una cuenta con este correo.'
  if (normalized.includes('password')) return 'La contraseña debe tener al menos 6 caracteres.'
  if (normalized.includes('email')) return 'Escribe un correo válido.'
  if (normalized.includes('duplicate')) return 'Este registro ya existe.'
  return 'No pudimos completar la operación. Intenta nuevamente.'
}

function formatMoney(value: number) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value)
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short', year: 'numeric' }).format(
    new Date(`${value}T12:00:00`),
  )
}

function AuthScreen() {
  const [isRegistering, setIsRegistering] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setMessage('')
    if (isRegistering && name.trim().length < 2) {
      setError('Escribe tu nombre para crear la cuenta.')
      return
    }
    setSaving(true)
    try {
      if (isRegistering) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { name: name.trim() } },
        })
        if (signUpError) throw signUpError
        if (data.user && data.session) {
          const { error: profileError } = await supabase.from('profiles').insert({ id: data.user.id, name: name.trim() })
          if (profileError) throw profileError
        }
        setMessage(data.session ? 'Cuenta creada. Ya puedes administrar tu taller.' : 'Cuenta creada. Revisa tu correo para confirmar el acceso.')
        if (!data.session) setIsRegistering(false)
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (signInError) throw signInError
      }
    } catch (caught) {
      setError(friendlyError(caught instanceof Error ? caught.message : 'unknown'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-visual">
        <div className="visual-content">
          <div className="brand-mark"><span>RC</span></div>
          <p className="eyebrow light">Gestión inteligente para tu taller</p>
          <h1>Reparaciones bajo control.</h1>
          <p className="visual-description">Registra cada equipo, conoce lo que debes cobrar y entrega a tiempo con una vista clara de todo tu taller.</p>
          <div className="visual-points">
            <div><span className="point-dot" /> Tus órdenes, organizadas</div>
            <div><span className="point-dot" /> Saldos claros en cada reparación</div>
            <div><span className="point-dot" /> Datos privados por taller</div>
          </div>
        </div>
        <div className="visual-footer">REPARACEL <span>•</span> CONTROL DIARIO</div>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <div className="mobile-brand"><div className="brand-mark"><span>RC</span></div><span>ReparaCel</span></div>
          <p className="eyebrow">Bienvenido a tu taller</p>
          <h2>{isRegistering ? 'Crea tu cuenta' : 'Inicia sesión'}</h2>
          <p className="auth-subtitle">{isRegistering ? 'Empieza a ordenar tus reparaciones hoy.' : 'Continúa donde lo dejaste.'}</p>
          <form onSubmit={handleSubmit} className="auth-form">
            {isRegistering && <label>Nombre completo<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ej. Alex Torres" autoComplete="name" /></label>}
            <label>Correo electrónico<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="tu@correo.com" autoComplete="email" required /></label>
            <label>Contraseña<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo 6 caracteres" minLength={6} autoComplete={isRegistering ? 'new-password' : 'current-password'} required /></label>
            {error && <div className="form-alert error">{error}</div>}
            {message && <div className="form-alert success">{message}</div>}
            <button className="primary-button full-width" type="submit" disabled={saving}>{saving ? 'Procesando...' : isRegistering ? 'Crear cuenta' : 'Entrar al taller'}</button>
          </form>
          <div className="auth-switch"><span>{isRegistering ? '¿Ya tienes una cuenta?' : '¿Es tu primera vez aquí?'}</span><button type="button" onClick={() => { setIsRegistering((current) => !current); setError(''); setMessage('') }}>{isRegistering ? 'Inicia sesión' : 'Crea una cuenta'}</button></div>
        </div>
      </section>
    </main>
  )
}

type DashboardProps = { session: Session; onSignOut: () => Promise<unknown> }

type Tab = 'active' | 'delivered'

function Dashboard({ session, onSignOut }: DashboardProps) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [repairs, setRepairs] = useState<Repair[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [demoLoading, setDemoLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<Tab>('active')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<RepairFormValues>(blankForm)

  const loadData = async () => {
    setLoading(true)
    setError('')
    const [profileResult, repairsResult] = await Promise.all([
      supabase.from('profiles').select('id, name, created_at').maybeSingle(),
      supabase.from('repairs').select('*').order('created_at', { ascending: false }),
    ])
    if (profileResult.error || repairsResult.error) {
      setError('No pudimos cargar la información del taller.')
      setLoading(false)
      return
    }
    let currentProfile = profileResult.data as Profile | null
    if (!currentProfile) {
      const fallbackName = session.user.user_metadata?.name || session.user.email?.split('@')[0] || 'Técnico'
      const { data, error: createProfileError } = await supabase.from('profiles').insert({ id: session.user.id, name: fallbackName }).select().maybeSingle()
      if (createProfileError) {
        setError('No pudimos preparar tu perfil de taller.')
        setLoading(false)
        return
      }
      currentProfile = data as Profile
    }
    setProfile(currentProfile)
    setRepairs((repairsResult.data || []) as Repair[])
    setLoading(false)
  }

  useEffect(() => { void loadData() }, [])

  const activeRepairs = useMemo(() => repairs.filter((repair) => !repair.delivered), [repairs])
  const overdueCount = activeRepairs.filter((repair) => repair.delivery_date < today).length
  const totalBalance = activeRepairs.reduce((sum, repair) => sum + Number(repair.cost) - Number(repair.advance), 0)
  const totalAdvance = repairs.reduce((sum, repair) => sum + Number(repair.advance), 0)
  const filteredRepairs = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    return repairs.filter((repair) => {
      const matchesTab = tab === 'active' ? !repair.delivered : repair.delivered
      const matchesSearch = !normalizedSearch || repair.customer.toLowerCase().includes(normalizedSearch) || repair.device.toLowerCase().includes(normalizedSearch)
      return matchesTab && matchesSearch
    })
  }, [repairs, search, tab])

  const updateForm = (field: keyof RepairFormValues, value: string) => setForm((current) => ({ ...current, [field]: value }))
  const openNewRepair = () => { setEditingId(null); setForm({ ...blankForm }); setError(''); setModalOpen(true) }
  const openEditRepair = (repair: Repair) => {
    setEditingId(repair.id)
    setForm({ customer: repair.customer, phone: repair.phone, device: repair.device, issue: repair.issue, cost: String(repair.cost), advance: String(repair.advance), delivery_date: repair.delivery_date })
    setError('')
    setModalOpen(true)
  }

  const handleSaveRepair = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    const cost = Number(form.cost)
    const advance = Number(form.advance)
    if (!form.customer.trim() || !form.device.trim() || !form.issue.trim()) return setError('Completa los campos principales de la reparación.')
    if (!/^\d{9}$/.test(form.phone)) return setError('El teléfono debe tener exactamente 9 dígitos.')
    if (!Number.isFinite(cost) || cost <= 0) return setError('El costo debe ser mayor que cero.')
    if (!Number.isFinite(advance) || advance < 0 || advance > cost) return setError('El adelanto no puede superar el costo.')
    if (!form.delivery_date) return setError('Selecciona una fecha de entrega.')
    setSaving(true)
    const payload = { customer: form.customer.trim(), phone: form.phone, device: form.device.trim(), issue: form.issue.trim(), cost, advance, delivery_date: form.delivery_date }
    const result = editingId
      ? await supabase.from('repairs').update(payload).eq('id', editingId).select().maybeSingle()
      : await supabase.from('repairs').insert(payload).select().maybeSingle()
    if (result.error) {
      setError(friendlyError(result.error.message))
      setSaving(false)
      return
    }
    setModalOpen(false)
    setNotice(editingId ? 'Reparación actualizada.' : 'Reparación registrada.')
    setSaving(false)
    await loadData()
    window.setTimeout(() => setNotice(''), 2800)
  }

  const markDelivered = async (repair: Repair) => {
    const { error: updateError } = await supabase.from('repairs').update({ delivered: true }).eq('id', repair.id)
    if (updateError) { setError('No pudimos marcar la reparación como entregada.'); return }
    setRepairs((current) => current.map((item) => item.id === repair.id ? { ...item, delivered: true } : item))
    setNotice('Equipo marcado como entregado.')
    window.setTimeout(() => setNotice(''), 2800)
  }

  const deleteRepair = async (repair: Repair) => {
    if (!window.confirm(`¿Anular la reparación de ${repair.customer}?`)) return
    const { error: deleteError } = await supabase.from('repairs').delete().eq('id', repair.id)
    if (deleteError) { setError('No pudimos anular la reparación.'); return }
    setRepairs((current) => current.filter((item) => item.id !== repair.id))
    setNotice('Reparación anulada.')
    window.setTimeout(() => setNotice(''), 2800)
  }

  const loadDemoRepairs = async () => {
    setDemoLoading(true)
    setError('')
    const dateFromToday = (days: number) => {
      const date = new Date()
      date.setDate(date.getDate() + days)
      return date.toISOString().slice(0, 10)
    }
    const demoRepairs = [
      { customer: 'Ana Torres', phone: '987654321', device: 'iPhone 13', issue: 'Pantalla rota y táctil intermitente', cost: 280, advance: 100, delivery_date: dateFromToday(3), delivered: false },
      { customer: 'Luis Mendoza', phone: '986543210', device: 'Samsung Galaxy A54', issue: 'El equipo no enciende', cost: 190, advance: 50, delivery_date: dateFromToday(5), delivered: false },
      { customer: 'Mariana Rojas', phone: '985432109', device: 'Xiaomi Redmi Note 12', issue: 'La batería se descarga muy rápido', cost: 145, advance: 0, delivery_date: dateFromToday(-2), delivered: false },
      { customer: 'Carlos Paredes', phone: '984321098', device: 'Motorola G84', issue: 'Conector de carga dañado', cost: 160, advance: 80, delivery_date: dateFromToday(-4), delivered: true },
    ]
    const { data, error: demoError } = await supabase.from('repairs').insert(demoRepairs).select()
    if (demoError) {
      setError('No pudimos cargar los clientes ficticios.')
    } else {
      setRepairs((current) => [...(data as Repair[]), ...current])
      setNotice('Se cargaron 4 reparaciones de demostración.')
      window.setTimeout(() => setNotice(''), 2800)
    }
    setDemoLoading(false)
  }

  const expiryWarning = session.expires_at ? session.expires_at - Math.floor(Date.now() / 1000) < 3600 : false
  const firstName = profile?.name?.split(' ')[0] || 'Técnico'

  if (loading) return <div className="loading-screen"><div className="loader" /><p>Preparando tu taller...</p></div>

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand"><div className="brand-mark small"><span>RC</span></div><div><strong>ReparaCel</strong><span>Gestión de taller</span></div></div>
        <div className="sidebar-label">MENÚ PRINCIPAL</div>
        <nav><button className="nav-item active"><span className="nav-icon">▦</span> Reparaciones</button><button className="nav-item" onClick={() => setNotice('El resumen ya está visible en tu panel.') }><span className="nav-icon">◒</span> Resumen del taller</button></nav>
        <div className="sidebar-bottom"><div className="sidebar-tip"><span className="tip-icon">i</span><div><strong>Un taller al día</strong><p>Revisa los atrasos antes de cerrar.</p></div></div><button className="logout-button" onClick={() => void onSignOut()}><span>↪</span> Cerrar sesión</button></div>
      </aside>
      <main className="main-content">
        <header className="topbar"><div className="mobile-brand"><div className="brand-mark small"><span>RC</span></div><span>ReparaCel</span></div><div className="topbar-right"><div className="user-avatar">{firstName.slice(0, 1).toUpperCase()}</div><div className="user-copy"><strong>{profile?.name || 'Técnico'}</strong><span>{session.user.email}</span></div><button className="mobile-logout" onClick={() => void onSignOut()} aria-label="Cerrar sesión">↪</button></div></header>
        <div className="content-wrap">
          <div className="page-heading"><div><p className="eyebrow">Panel de control</p><h1>Buenos días, {firstName}.</h1><p className="page-subtitle">Aquí tienes el estado de tu taller en un solo lugar.</p></div><button className="primary-button" onClick={openNewRepair}><span className="button-plus">+</span> Nueva reparación</button></div>
          {expiryWarning && <div className="expiry-banner"><span className="banner-icon">!</span><div><strong>Tu sesión está por vencer</strong><span>Guarda tus cambios y vuelve a iniciar sesión pronto.</span></div></div>}
          {error && <div className="form-alert error page-alert">{error}<button onClick={() => setError('')}>×</button></div>}
          {notice && <div className="toast success"><span>✓</span>{notice}</div>}
          <section className="summary-grid"><div className="summary-card dark-card"><div className="summary-icon">▦</div><div><span>En taller</span><strong>{activeRepairs.length}</strong><small>{overdueCount ? `${overdueCount} con entrega atrasada` : 'Todo en orden por ahora'}</small></div></div><div className="summary-card"><div className="summary-icon blue">◒</div><div><span>Adelantos recibidos</span><strong>{formatMoney(totalAdvance)}</strong><small>De todas tus reparaciones</small></div></div><div className="summary-card"><div className="summary-icon amber">$</div><div><span>Saldo por cobrar</span><strong>{formatMoney(totalBalance)}</strong><small>De equipos en taller</small></div></div></section>
          <section className="workspace-card"><div className="workspace-head"><div><h2>Ordenes de reparación</h2><p>Administra los equipos que ingresan a tu taller.</p></div><div className="search-box"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar cliente o equipo" /></div></div><div className="tabs"><button className={tab === 'active' ? 'tab active' : 'tab'} onClick={() => setTab('active')}>En taller <span>{activeRepairs.length}</span></button><button className={tab === 'delivered' ? 'tab active' : 'tab'} onClick={() => setTab('delivered')}>Entregados <span>{repairs.length - activeRepairs.length}</span></button></div>{filteredRepairs.length === 0 ? <EmptyState tab={tab} hasSearch={Boolean(search)} onAdd={openNewRepair} onSeed={loadDemoRepairs} seeding={demoLoading} /> : <div className="repair-list">{filteredRepairs.map((repair) => <RepairCard key={repair.id} repair={repair} onEdit={openEditRepair} onDeliver={markDelivered} onDelete={deleteRepair} />)}</div>}</section>
        </div>
      </main>
      {modalOpen && <RepairModal form={form} editing={Boolean(editingId)} saving={saving} error={error} onChange={updateForm} onSubmit={handleSaveRepair} onClose={() => setModalOpen(false)} />}
    </div>
  )
}

type EmptyStateProps = { tab: Tab; hasSearch: boolean; onAdd: () => void; onSeed: () => Promise<void>; seeding: boolean }
function EmptyState({ tab, hasSearch, onAdd, onSeed, seeding }: EmptyStateProps) {
  return <div className="empty-state"><div className="empty-icon">{hasSearch ? '⌕' : '▦'}</div><h3>{hasSearch ? 'No encontramos coincidencias' : tab === 'active' ? 'Todavía no tienes reparaciones' : 'Aún no hay equipos entregados'}</h3><p>{hasSearch ? 'Prueba con otro nombre de cliente o equipo.' : tab === 'active' ? 'Registra tu primera orden o carga datos ficticios para probar el panel.' : 'Cuando entregues un equipo, aparecerá aquí.'}</p>{tab === 'active' && !hasSearch && <div className="empty-actions"><button className="secondary-button" onClick={onAdd}>Registrar reparación</button><button className="text-button" onClick={onSeed} disabled={seeding}>{seeding ? 'Cargando datos...' : 'Cargar clientes ficticios'}</button></div>}</div>
}

type RepairCardProps = { repair: Repair; onEdit: (repair: Repair) => void; onDeliver: (repair: Repair) => Promise<void>; onDelete: (repair: Repair) => Promise<void> }
function RepairCard({ repair, onEdit, onDeliver, onDelete }: RepairCardProps) {
  const overdue = !repair.delivered && repair.delivery_date < today
  const balance = Number(repair.cost) - Number(repair.advance)
  return <article className={overdue ? 'repair-card overdue' : 'repair-card'}><div className="repair-main"><div className="device-avatar">{repair.device.slice(0, 1).toUpperCase()}</div><div className="repair-title"><div className="title-line"><h3>{repair.device}</h3>{repair.delivered ? <span className="status delivered">Entregado</span> : overdue ? <span className="status late">Atrasado</span> : <span className="status in-progress">En taller</span>}</div><p>{repair.customer} <span>•</span> {repair.phone}</p><div className="issue-line"><span>Falla</span>{repair.issue}</div></div></div><div className="repair-meta"><div><span>Entrega</span><strong className={overdue ? 'late-text' : ''}>{formatDate(repair.delivery_date)}</strong></div><div><span>Total</span><strong>{formatMoney(Number(repair.cost))}</strong></div><div><span>Saldo</span><strong className="balance-text">{formatMoney(balance)}</strong></div></div><div className="repair-actions">{!repair.delivered && <button className="deliver-button" onClick={() => void onDeliver(repair)}>Marcar entregado</button>}<button className="icon-button" onClick={() => onEdit(repair)} aria-label="Editar reparación">✎</button><button className="icon-button danger-icon" onClick={() => void onDelete(repair)} aria-label="Anular reparación">×</button></div></article>
}

type RepairModalProps = { form: RepairFormValues; editing: boolean; saving: boolean; error: string; onChange: (field: keyof RepairFormValues, value: string) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>; onClose: () => void }
function RepairModal({ form, editing, saving, error, onChange, onSubmit, onClose }: RepairModalProps) {
  return <div className="modal-backdrop" role="presentation"><div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="repair-modal-title"><div className="modal-head"><div><p className="eyebrow">Orden de servicio</p><h2 id="repair-modal-title">{editing ? 'Editar reparación' : 'Nueva reparación'}</h2></div><button className="close-button" onClick={onClose} aria-label="Cerrar">×</button></div><p className="modal-subtitle">Completa los datos del equipo y la fecha prometida.</p><form onSubmit={(event) => void onSubmit(event)} className="repair-form"><div className="form-grid"><label>Cliente<input value={form.customer} onChange={(event) => onChange('customer', event.target.value)} placeholder="Nombre del cliente" /></label><label>Teléfono<input value={form.phone} onChange={(event) => onChange('phone', event.target.value.replace(/\D/g, '').slice(0, 9))} placeholder="999999999" inputMode="numeric" /></label><label>Equipo<input value={form.device} onChange={(event) => onChange('device', event.target.value)} placeholder="Marca y modelo" /></label><label>Fecha de entrega<input type="date" min={today} value={form.delivery_date} onChange={(event) => onChange('delivery_date', event.target.value)} /></label></div><label>Falla reportada<textarea value={form.issue} onChange={(event) => onChange('issue', event.target.value)} placeholder="Describe el problema del equipo" rows={3} /></label><div className="form-grid money-grid"><label>Costo total<input type="number" min="0.01" step="0.01" value={form.cost} onChange={(event) => onChange('cost', event.target.value)} placeholder="0.00" /></label><label>Adelanto<input type="number" min="0" step="0.01" value={form.advance} onChange={(event) => onChange('advance', event.target.value)} placeholder="0.00" /></label></div>{error && <div className="form-alert error">{error}</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancelar</button><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Registrar reparación'}</button></div></form></div></div>
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      ;(async () => { setSession(nextSession); setLoading(false) })()
    })
    return () => listener.subscription.unsubscribe()
  }, [])
  if (loading) return <div className="loading-screen"><div className="loader" /><p>Iniciando ReparaCel...</p></div>
  if (!session) return <AuthScreen />
  return <Dashboard session={session} onSignOut={() => supabase.auth.signOut()} />
}

import React, { useCallback, useEffect, useState } from 'react'
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Catalog from './pages/Catalog'
import Orders from './pages/Orders'
import Settings from './pages/Settings'
import Stock from './pages/Stock'
import Customers from './pages/Customers'
import { initialOrders, products as fallbackProducts } from './data/mockData'
import {
  API_CONFIG,
  getStoredToken,
  getStoredUser,
  salesApi,
  setStoredSession,
  setUnauthorizedHandler,
} from './services/api'

const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('quarza_app_theme') || 'dark' } catch { return 'dark' }
  })
  const [loggedIn, setLoggedIn] = useState(() => {
    try {
      return Boolean(getStoredToken()) || localStorage.getItem('quarza_sales_logged_in') === 'true'
    } catch { return false }
  })
  const [user, setUser] = useState(() => getStoredUser() || { name: 'Firman Alif', role: 'sales', code: 'Sales 01' })
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [products, setProducts] = useState(() => readJson('quarza_sales_products', fallbackProducts))
  const [orders, setOrders] = useState(() => readJson('quarza_sales_orders', initialOrders))
  const [success, setSuccess] = useState(null)
  const [submittingOrder, setSubmittingOrder] = useState(false)
  const [syncError, setSyncError] = useState('')
  const [drafts, setDrafts] = useState(() => {
    const saved = readJson('quarza_sales_drafts', [])
    return Array.isArray(saved) ? saved : []
  })
  const [activeDraftId, setActiveDraftId] = useState(() => {
    try { return localStorage.getItem('quarza_sales_active_draft_id') || null } catch { return null }
  })

  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    try { localStorage.setItem('quarza_app_theme', theme) } catch { }
  }, [theme])

  useEffect(() => {
    try { localStorage.setItem('quarza_sales_logged_in', loggedIn ? 'true' : 'false') } catch { }
  }, [loggedIn])

  useEffect(() => {
    try { localStorage.setItem('quarza_sales_orders', JSON.stringify(orders)) } catch { }
  }, [orders])

  useEffect(() => {
    try { localStorage.setItem('quarza_sales_products', JSON.stringify(products)) } catch { }
  }, [products])

  useEffect(() => {
    try { localStorage.setItem('quarza_sales_drafts', JSON.stringify(drafts)) } catch { }
  }, [drafts])

  useEffect(() => {
    try {
      if (activeDraftId) localStorage.setItem('quarza_sales_active_draft_id', activeDraftId)
      else localStorage.removeItem('quarza_sales_active_draft_id')
    } catch { }
  }, [activeDraftId])

  const handleLogout = useCallback(() => {
    if (getStoredToken()) {
      salesApi.logout()
    }
    setStoredSession('', null)
    setLoggedIn(false)
    setSyncError('')
    try { localStorage.removeItem('quarza_sales_logged_in') } catch { }
    navigate('/')
  }, [navigate])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setLoggedIn(false)
      try { localStorage.removeItem('quarza_sales_logged_in') } catch { }
      navigate('/')
    })
    return () => setUnauthorizedHandler(null)
  }, [navigate])

  const syncData = useCallback(async () => {
    const token = getStoredToken()
    if (!loggedIn || !token) return

    try {
      const [productsRes, ordersRes] = await Promise.all([
        salesApi.getProducts(),
        salesApi.getOrders(),
      ])
      if (Array.isArray(productsRes?.data)) setProducts(productsRes.data)
      if (Array.isArray(ordersRes?.data)) setOrders(ordersRes.data)
      setSyncError('')
    } catch (err) {
      if (err?.isNetworkError) {
        setSyncError('Mode offline: menampilkan data tersimpan.')
      }
    }
  }, [loggedIn])

  useEffect(() => {
    if (!loggedIn || !getStoredToken()) return

    syncData()

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncData()
      }
    }, API_CONFIG.syncIntervalMs)

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') syncData()
    }
    window.addEventListener('focus', onFocusOrVisible)
    document.addEventListener('visibilitychange', onFocusOrVisible)

    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', onFocusOrVisible)
      document.removeEventListener('visibilitychange', onFocusOrVisible)
    }
  }, [loggedIn, syncData])

  const handleLogin = ({ token, user: loggedUser }) => {
    setStoredSession(token || '', loggedUser)
    if (loggedUser) setUser(loggedUser)
    setLoggedIn(true)
  }

  const activeDraft = drafts.find(d => d.id === activeDraftId) || null
  const createDraft = () => {
    const id = `DRAFT-${Date.now()}`
    setDrafts(old => [...old, { id, customer: { name: '', phone: '' }, cart: [], createdAt: Date.now() }])
    setActiveDraftId(id)
    navigate('/catalog')
  }
  const setCart = fn => setDrafts(old => old.map(d => d.id === activeDraftId ? { ...d, cart: typeof fn === 'function' ? fn(d.cart) : fn } : d))
  const setCustomer = fn => setDrafts(old => old.map(d => d.id === activeDraftId ? { ...d, customer: typeof fn === 'function' ? fn(d.customer) : fn } : d))
  const openDraft = id => { setActiveDraftId(id); navigate('/catalog') }
  const deleteDraft = id => {
    setDrafts(old => old.filter(d => d.id !== id))
    if (activeDraftId === id) { setActiveDraftId(null); navigate('/') }
  }

  const createOrder = async () => {
    if (!activeDraft || submittingOrder) return
    const { customer, cart } = activeDraft
    if (!cart.length || !customer.name.trim()) return

    setSubmittingOrder(true)
    const token = getStoredToken()
    let settings = {}
    try { settings = JSON.parse(localStorage.getItem('quarza_pos_settings') || '{}') } catch { }

    const payload = {
      customer: customer.name.trim(),
      phone: customer.phone ? (customer.phone.startsWith('0') || customer.phone.startsWith('+') ? customer.phone.trim() : `+62 ${customer.phone.trim()}`) : '',
      sales: settings.salesName || user?.name || 'Sales',
      counter: settings.outletName || user?.outlet_name || 'Showroom Sales',
      source: 'sales',
      items: cart.map(i => ({
        productId: i.id || i.code || i.sku,
        sku: i.sku || i.id,
        name: i.name,
        price: i.price,
        qty: i.qty,
        color: i.color || 'sand',
      })),
    }

    try {
      let createdOrder
      if (token) {
        const res = await salesApi.createOrder(payload)
        createdOrder = res.data
      } else {
        throw new Error('offline')
      }

      setOrders(old => [createdOrder, ...old.filter(o => o.id !== createdOrder.id)])
      setDrafts(old => old.filter(d => d.id !== activeDraftId))
      setActiveDraftId(null)
      setSuccess(createdOrder)
      navigate('/orders')
      syncData()
    } catch (err) {
      if ((err?.message === 'offline' || err?.isNetworkError) && API_CONFIG.allowOfflineFallback) {
        const subtotal = cart.reduce((a, i) => a + i.price * i.qty, 0)
        const ppn = Math.round(subtotal * 0.11)
        const fallbackOrder = {
          id: `ORD-${Date.now().toString().slice(-9)}`,
          customer: customer.name.trim(),
          phone: customer.phone || '',
          date: new Date().toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
          subtotal,
          ppn,
          total: subtotal + ppn,
          status: 'Menunggu Pembayaran',
          items: cart.map(i => ({ productId: i.id, sku: i.sku, name: i.name, price: i.price, qty: i.qty })),
        }
        setOrders(old => [fallbackOrder, ...old])
        setDrafts(old => old.filter(d => d.id !== activeDraftId))
        setActiveDraftId(null)
        setSuccess(fallbackOrder)
        navigate('/orders')
      } else {
        setSyncError(err?.message || 'Gagal mengirim pesanan ke server.')
      }
    } finally {
      setSubmittingOrder(false)
    }
  }

  const changePage = (id, filter) => { navigate(id === 'dashboard' ? '/' : `/${id}`, { state: filter ? { filter } : {} }) }

  if (!loggedIn) {
    return (
      <div className="app-shell" data-theme={theme}>
        <Login onLogin={handleLogin} theme={theme} setTheme={setTheme} />
      </div>
    )
  }

  const current = location.pathname === '/' ? 'dashboard' : location.pathname.slice(1)
  const pageTitle = current === 'catalog' ? (activeDraft?.customer.name || 'Pesanan Baru') : current === 'orders' ? 'Pesanan' : current === 'stock' ? 'Stok Barang' : current === 'customers' ? 'Pelanggan' : current === 'settings' ? 'Pengaturan' : 'Beranda'
  const pageSub = current === 'catalog' ? 'Workspace pesanan customer' : current === 'orders' ? 'Riwayat pesanan yang kamu buat' : current === 'stock' ? 'Manajemen persediaan & status unit barang' : current === 'customers' ? 'Data pelanggan & riwayat akumulasi transaksi' : current === 'settings' ? 'Konfigurasi aplikasi & preferensi sistem' : 'Ringkasan aktivitas sales'

  return (
    <div className="app-shell" data-theme={theme}>
      <Sidebar
        onLogout={handleLogout}
        page={current}
        setPage={changePage}
        drafts={drafts}
        activeDraftId={activeDraftId}
        openDraft={openDraft}
        onDeleteDraft={deleteDraft}
        theme={theme}
        setTheme={setTheme}
        open={sidebarOpen}
        setOpen={setSidebarOpen}
        user={user}
      />
      <main className="main-area">
        <Topbar
          title={pageTitle}
          subtitle={pageSub}
          onMenu={() => setSidebarOpen(true)}
          onNotifications={() => changePage('orders', 'pending')}
          user={user}
          syncNote={syncError}
        />
        <Routes>
          <Route path="/" element={<Dashboard orders={orders} drafts={drafts} setPage={changePage} createDraft={createDraft} openDraft={openDraft} user={user} />} />
          <Route path="/catalog" element={activeDraft ? <Catalog key={activeDraft.id} products={products} cart={activeDraft.cart} setCart={setCart} customer={activeDraft.customer} setCustomer={setCustomer} onCreateOrder={createOrder} submitting={submittingOrder} /> : <Navigate to="/" replace />} />
          <Route path="/orders" element={<Orders orders={orders} products={products} initialFilter={location.state?.filter} onRefresh={syncData} />} />
          <Route path="/stock" element={<Stock products={products} setProducts={setProducts} onRefresh={syncData} />} />
          <Route path="/customers" element={<Customers orders={orders} products={products} />} />
          <Route path="/settings" element={<Settings theme={theme} setTheme={setTheme} drafts={drafts} setDrafts={setDrafts} user={user} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {success && (
        <div className="modal-overlay">
          <section className="modal success-modal">
            <div className="success-check">✓</div>
            <span className="eyebrow">ORDER CREATED</span>
            <h2>Pesanan berhasil dibuat!</h2>
            <p>Pesanan sudah dikonfirmasi. Silakan arahkan customer ke kasir untuk pembayaran.</p>
            <div className="success-order-code">{success.id}</div>
            <div className="success-meta">
              <span>Nama pelanggan</span><b>{success.customer}</b>
              <span>Total pesanan</span><b>{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(success.total)}</b>
              <span>Status</span><b className="text-pending">Menunggu Pembayaran</b>
            </div>
            <button className="btn-primary full-btn" onClick={() => setSuccess(null)}>Lihat Pesanan <span>→</span></button>
          </section>
        </div>
      )}
    </div>
  )
}

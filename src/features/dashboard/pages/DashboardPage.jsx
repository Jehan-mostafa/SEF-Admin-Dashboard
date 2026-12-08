import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity, Bell, Box, ChartNoAxesCombined, ChevronDown, CircleDollarSign,
  ClipboardList, LayoutDashboard, LogOut, Menu, Moon, Package, Plus, Sun, RefreshCw,
  Search, Settings, ShoppingBag, ShoppingCart, Trash2, Users, X, Save,
} from 'lucide-react'
import { fetchUser, addUser, updateUser, deleteUser } from '../../../api/users.api.js'
import { fetchProducts, addProduct, updateProduct, deleteProduct } from '../../../api/product.api.js'
import { fetchOrders, updateOrder, deleteOrder } from '../../../api/order.api.js'
import { fetchCart } from '../../../api/cart.api.js'

const sections = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'add-product', label: 'Add Product', icon: Plus },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'carts', label: 'Carts', icon: ShoppingBag },
  { id: 'settings', label: 'Settings', icon: Settings },
]
const unwrap = (payload, keys = []) => {
  if (Array.isArray(payload)) return payload
  for (const key of keys) if (Array.isArray(payload?.[key])) return payload[key]
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.data?.data)) return payload.data.data
  return []
}
const idOf = item => item?._id || item?.id || item?.productId || item?.orderId
const nameOf = item => item?.name || item?.title || item?.fullName || item?.username || 'Unnamed'
const money = value => value == null || value === '' ? '—' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(Number(value) || 0)
const dateOf = value => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}
const errorText = error => {
  const data = error?.response?.data
  if (data) {
    const details = data.errors || data.validationErrors
    if (Array.isArray(details)) {
      return details.map(x => x.msg || x.message || x.path || String(x)).join(' | ')
    }
    if (details && typeof details === 'object') {
      return Object.entries(details).map(([key, value]) => `${key}: ${value}`).join(' | ')
    }
    if (data.message && data.message !== 'Validation Error') return data.message
    return JSON.stringify(data)
  }
  return error?.message || 'Something went wrong. Please try again.'
}

function StatCard({ title, value, note, icon: Icon, color }) {
  return <article className="stat-card"><div className={`stat-icon ${color}`}><Icon size={19} /></div><p>{title}</p><strong>{value}</strong><small>{note}</small></article>
}

function DataTable({ type, rows, loading, onEdit, onDelete }) {
  const columns = type === 'products' ? ['Product', 'Category', 'Price', 'Stock', 'Actions']
    : type === 'orders' ? ['Order', 'Customer', 'Date', 'Total', 'Status', 'Actions']
      : type === 'carts' ? ['Cart', 'Customer', 'Items', 'Total', 'Updated']
        : ['Customer', 'Email', 'Role', 'Joined', 'Actions']
  return <div className={`table-scroll ${type}-table`}><table><thead><tr>{columns.map(c => <th key={c}>{c}</th>)}</tr></thead><tbody>
    {loading ? <tr><td colSpan={columns.length} className="empty-cell">Loading {type}…</td></tr>
      : rows.length === 0 ? <tr><td colSpan={columns.length} className="empty-cell">No {type} found.</td></tr>
        : rows.map((item, index) => {
          const id = idOf(item) || index
          if (type === 'products') return <tr key={id}><td><div className="item-main"><span className="item-avatar product-avatar"><Package size={16} /></span><div><b>{nameOf(item)}</b><small>{item?.sku || `ID: ${id}`}</small></div></div></td><td>{item?.category?.name || item?.category || '—'}</td><td>{money(item?.price)}</td><td>{item?.stock ?? item?.quantity ?? '—'}</td><td><div className="row-actions"><button onClick={() => onEdit(item)} className="text-action">Edit</button><button onClick={() => onDelete(item)} className="icon-danger" aria-label="Delete product"><Trash2 size={15}/></button></div></td></tr>
          if (type === 'orders') return <tr key={id}><td><b>#{String(id).slice(-8)}</b></td><td>{item?.user?.name || item?.customer?.name || item?.customerName || item?.user?.email || '—'}</td><td>{dateOf(item?.createdAt || item?.created_at)}</td><td>{money(item?.total || item?.totalPrice || item?.amount)}</td><td><span className={`status-badge ${String(item?.status || 'pending').toLowerCase()}`}>{item?.status || 'Pending'}</span></td><td><div className="row-actions"><button onClick={() => onEdit(item)} className="text-action">Update</button><button onClick={() => onDelete(item)} className="icon-danger" aria-label="Delete order"><Trash2 size={15}/></button></div></td></tr>
          if (type === 'carts') { const items = item?.items || item?.products || item?.cartItems || []; return <tr key={id}><td><b>#{String(id).slice(-8)}</b></td><td>{item?.user?.name || item?.user?.email || item?.customerName || '—'}</td><td>{Array.isArray(items) ? items.length : item?.totalItems ?? '—'}</td><td>{money(item?.total || item?.totalPrice || item?.amount)}</td><td>{dateOf(item?.updatedAt || item?.createdAt)}</td></tr> }
          return <tr key={id}><td><div className="item-main"><span className="item-avatar customer-avatar">{nameOf(item).slice(0, 1).toUpperCase()}</span><div><b>{nameOf(item)}</b><small>{item?.phone || 'Customer account'}</small></div></div></td><td>{item?.email || '—'}</td><td><span className="role-tag">{item?.role || item?.type || 'Customer'}</span></td><td>{dateOf(item?.createdAt || item?.created_at || item?.joinedAt)}</td><td><div className="row-actions"><button onClick={() => onEdit(item)} className="text-action">Edit</button><button onClick={() => onDelete(item)} className="icon-danger" aria-label="Delete user"><Trash2 size={15}/></button></div></td></tr>
        })}
  </tbody></table></div>
}


function RecentOrders({ orders, loading, onEdit, onDelete }) {
  return (
    <div className="recent-orders-list">
      {loading ? (
        <p className="orders-message">Loading recent orders...</p>
      ) : orders.length === 0 ? (
        <p className="orders-message">No orders available yet.</p>
      ) : orders.slice(0, 5).map((order, index) => {
        const id = idOf(order) || index
        const customer = order?.user?.name || order?.customer?.name ||
          order?.customerName || order?.user?.email || 'Unknown customer'
        const status = String(order?.status || 'pending').toLowerCase()

        return (
          <article className="recent-order-card" key={id}>
            <div className="recent-order-id">
              <span className="order-mini-icon"><ShoppingCart size={17}/></span>
              <div>
                <b>#{String(id).slice(-8)}</b>
                <small>{customer}</small>
              </div>
            </div>
            <div className="recent-order-details">
              <b>{money(order?.total || order?.totalPrice || order?.amount)}</b>
              <small>{dateOf(order?.createdAt || order?.created_at)}</small>
            </div>
            <span className={`status-badge ${status}`}>{order?.status || 'Pending'}</span>
            <div className="row-actions">
              <button onClick={() => onEdit(order)} className="text-action">Update</button>
              <button onClick={() => onDelete(order)} className="icon-danger" aria-label="Delete order">
                <Trash2 size={15}/>
              </button>
            </div>
          </article>
        )
      })}
    </div>
  )
}

function RecordModal({ type, initial, onClose, onSave, saving }) {
  const product = type === 'products'
  const [form, setForm] = useState(() => product
    ? {
        name: initial?.name || initial?.title || '',
        shortDescription: initial?.shortDescription || '',
        description: initial?.description || '',
        price: initial?.price ?? '',
        discountPrice: initial?.discountPrice ?? '',
        stock: initial?.stock ?? initial?.quantity ?? '',
        category: initial?.category?.name || initial?.category || '',
        brand: initial?.brand || '',
        sku: initial?.sku || '',
      }
    : {
        name: initial?.name || initial?.fullName || '',
        email: initial?.email || '',
        role: initial?.role || 'customer',
        password: '',
      })

  const [images, setImages] = useState([])
  const [previews, setPreviews] = useState([])
  const change = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))

  useEffect(() => {
    return () => previews.forEach(url => URL.revokeObjectURL(url))
  }, [previews])

  const selectImages = e => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (images.length + files.length > 5) {
      alert('You can upload a maximum of 5 images.')
      return
    }
    if (files.some(file => !file.type.startsWith('image/'))) {
      alert('Please select valid image files.')
      return
    }
    setImages(prev => [...prev, ...files])
    setPreviews(prev => [...prev, ...files.map(file => URL.createObjectURL(file))])
  }

  const removeImage = index => {
    URL.revokeObjectURL(previews[index])
    setImages(prev => prev.filter((_, i) => i !== index))
    setPreviews(prev => prev.filter((_, i) => i !== index))
  }

  const submit = e => {
    e.preventDefault()

    if (product) {
      if (!initial && images.length === 0) {
        alert('Please upload at least one product image.')
        return
      }

      if (!form.shortDescription.trim() || !form.description.trim() ||
          !form.category.trim() || !form.name.trim()) {
        alert('Please complete all required product fields.')
        return
      }

      const payload = initial ? { ...form } : new FormData()
      if (!initial) {
        Object.entries(form).forEach(([key, value]) => {
          if (value !== '') payload.append(key, value)
        })
        images.forEach(image => payload.append('images', image))
      }
      payload.price = initial ? Number(form.price) : payload.get('price')
      if (initial) {
        payload.discountPrice = form.discountPrice === '' ? '' : Number(form.discountPrice)
        payload.stock = form.stock === '' ? '' : Number(form.stock)
      }
      onSave(payload)
      return
    }

    const payload = { ...form }
    if (!payload.password) delete payload.password
    onSave(payload)
  }

  return (
    <div className="modal-backdrop" onMouseDown={e => {
      if (e.target === e.currentTarget) onClose()
    }}>
      <form className="record-modal" onSubmit={submit}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">{initial ? 'UPDATE RECORD' : 'NEW RECORD'}</span>
            <h3>{initial ? 'Edit' : 'Add'} {product ? 'product' : 'user'}</h3>
          </div>
          <button type="button" className="icon-button" onClick={onClose}><X size={18}/></button>
        </div>

        <div className="modal-fields">
          {product ? <>
            <label>Product Name *
              <input name="name" value={form.name} onChange={change} required />
            </label>
            <label>Short Description *
              <input name="shortDescription" value={form.shortDescription} onChange={change} required />
            </label>
            <label>Detailed Description *
              <textarea name="description" rows="3" value={form.description} onChange={change} required />
            </label>
            <div className="form-two">
              <label>Price *
                <input name="price" type="number" min="0.01" step="0.01" value={form.price} onChange={change} required />
              </label>
              <label>Discount Price
                <input name="discountPrice" type="number" min="0" step="0.01" value={form.discountPrice} onChange={change} />
              </label>
            </div>
            <div className="form-two">
              <label>Stock *
                <input name="stock" type="number" min="0" step="1" value={form.stock} onChange={change} required />
              </label>
              <label>Category *
                <input name="category" value={form.category} onChange={change} required />
              </label>
            </div>
            <div className="form-two">
              <label>Brand
                <input name="brand" value={form.brand} onChange={change} />
              </label>
              <label>SKU
                <input name="sku" value={form.sku} onChange={change} />
              </label>
            </div>
            {!initial && <>
              <label>Product Images * (Maximum 5)
                <input type="file" accept="image/*" multiple onChange={selectImages} required={images.length === 0} />
              </label>
              <small>{images.length} of 5 images selected</small>
              <div className="product-image-previews">
                {previews.map((src, index) => (
                  <div key={src}>
                    <img src={src} alt={`Product preview ${index + 1}`} />
                    <button type="button" onClick={() => removeImage(index)}>×</button>
                  </div>
                ))}
              </div>
            </>}
          </> : <>
            <label>Full name
              <input name="name" value={form.name} onChange={change} required />
            </label>
            <label>Email
              <input name="email" type="email" value={form.email} onChange={change} required />
            </label>
            <div className="form-two">
              <label>Role
                <select name="role" value={form.role} onChange={change}>
                  <option value="customer">Customer</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              {!initial && <label>Password
                <input name="password" type="password" minLength="6" value={form.password} onChange={change} required />
              </label>}
            </div>
          </>}
        </div>

        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
          <button className="primary-button" disabled={saving}>
            {saving ? 'Saving…' : initial ? 'Save changes' : 'Create record'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function DashboardPage({ currentUser, onLogout }) {
  const [section, setSection] = useState('overview')
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('koda-admin-theme') === 'dark')

  useEffect(() => {
    document.documentElement.classList.toggle('dark-theme', darkMode)
    localStorage.setItem('koda-admin-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])
  const [users, setUsers] = useState([]); const [products, setProducts] = useState([]); const [orders, setOrders] = useState([]); const [carts, setCarts] = useState([])
  const [loading, setLoading] = useState(false); const [refreshing, setRefreshing] = useState(false); const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null); const [saving, setSaving] = useState(false); const [deleteConfirm, setDeleteConfirm] = useState(null); const [deleting, setDeleting] = useState(false); const [notice, setNotice] = useState(''); const [error, setError] = useState(''); const [mobileNav, setMobileNav] = useState(false)
  const [settings, setSettings] = useState(() => { try { return JSON.parse(localStorage.getItem('koda-admin-settings')) || { storeName: 'KODA STORE', currency: 'USD', compact: true } } catch { return { storeName: 'KODA STORE', currency: 'USD', compact: true } } })

  const loadData = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true)
    setError('')
    const [u, p, o, c] = await Promise.allSettled([fetchUser(), fetchProducts(), fetchOrders(), fetchCart()])
    if (u.status === 'fulfilled') setUsers(unwrap(u.value.data, ['users', 'result']))
    if (p.status === 'fulfilled') setProducts(unwrap(p.value.data, ['products', 'result']))
    if (o.status === 'fulfilled') setOrders(unwrap(o.value.data, ['orders', 'result']))
    if (c.status === 'fulfilled') setCarts(unwrap(c.value.data, ['carts', 'cart', 'result']))
    const sources = [
      ['Users', u],
      ['Products', p],
      ['Orders', o],
      ['Carts', c],
    ]

    const failed = sources
      .filter(([, result]) => result.status === 'rejected')
      .map(([name, result]) => {
        const status = result.reason?.response?.status
        return `${name}: ${status || 'Network error'} - ${errorText(result.reason)}`
      })

    if (failed.length) {
      setError('Data loading issues: ' + failed.join(' | '))
    }
    setLoading(false); setRefreshing(false)
  }, [])
  useEffect(() => { loadData() }, [loadData])

  const rows = section === 'products' ? products : section === 'orders' ? orders : section === 'carts' ? carts : users
  const filteredRows = useMemo(() => rows.filter(item => JSON.stringify(item).toLowerCase().includes(search.toLowerCase().trim())), [rows, search])
  const revenue = orders.reduce((sum, order) => sum + (Number(order?.total || order?.totalPrice || order?.amount) || 0), 0)
  const now = new Date()
  const monthlyRevenue = orders.reduce((sum, order) => {
    const d = new Date(order?.createdAt || order?.created_at || order?.date)
    const valid = !Number.isNaN(d.getTime())
    const sameMonth = valid && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    return sameMonth ? sum + (Number(order?.total || order?.totalPrice || order?.amount) || 0) : sum
  }, 0)


const orderStatusSummary = useMemo(() => {
  const counts = new Map()
  orders.forEach(order => {
    const status = String(order?.status || 'pending').trim().toLowerCase()
    counts.set(status, (counts.get(status) || 0) + 1)
  })
  return Array.from(counts, ([status, count]) => ({ status, count }))
}, [orders])

  const title = sections.find(item => item.id === section)?.label || 'Dashboard'

  const saveRecord = async payload => {
    setSaving(true); setError('')
    try {
      if (modal.type === 'products') { if (modal.record) await updateProduct(idOf(modal.record), payload); else await addProduct(payload) }
      else { if (modal.record) await updateUser(idOf(modal.record), payload); else await addUser(payload) }
      setModal(null); setNotice('Record saved successfully.'); await loadData(true)
    } catch (e) { setError(errorText(e)) } finally { setSaving(false) }
  }
  const removeRecord = record => {
    setDeleteConfirm({ record, type: section })
  }

  const confirmDelete = async () => {
    if (!deleteConfirm || deleting) return
    const { record, type } = deleteConfirm
    setDeleting(true)
    try {
      if (type === 'products') await deleteProduct(idOf(record))
      else if (type === 'orders') await deleteOrder(idOf(record))
      else await deleteUser(idOf(record))
      setDeleteConfirm(null)
      setNotice('Record deleted successfully.')
      await loadData(true)
    } catch (e) {
      setError(errorText(e))
    } finally {
      setDeleting(false)
    }
  }

  const editRecord = record => {
    if (section === 'orders') { const status = window.prompt('Enter the new order status:', record?.status || 'pending'); if (status?.trim()) updateOrder(idOf(record), { status: status.trim() }).then(() => { setNotice('Order updated.'); loadData(true) }).catch(e => setError(errorText(e))) }
    else setModal({ type: section, record })
  }
  const changeSection = id => { setSection(id); setSearch(''); setMobileNav(false); if (id === 'add-product') setModal(null) }
  const saveSettings = e => { e.preventDefault(); localStorage.setItem('koda-admin-settings', JSON.stringify(settings)); setNotice('Settings saved on this device.') }

  return <div className="admin-shell">
    <aside className={`admin-sidebar ${mobileNav ? 'mobile-open' : ''}`}><div className="sidebar-brand"><span className="brand-icon"><ShoppingBag size={20}/></span><span>KODA<b>.</b><small>ADMIN PANEL</small></span><button className="mobile-close" onClick={() => setMobileNav(false)}><X size={18}/></button></div><div className="nav-caption">WORKSPACE</div><nav className="admin-nav">{sections.map(item => <button key={item.id} className={section === item.id || (item.id === 'products' && section === 'add-product') ? 'selected' : ''} onClick={() => changeSection(item.id)}><item.icon size={18}/><span>{item.label}</span>{item.id === 'orders' && <i>{orders.length}</i>}</button>)}</nav><div className="sidebar-bottom"><div className="sidebar-tip"><Activity size={17}/><b>KODA workspace</b><p>Manage your store operations from one place.</p></div><button className="logout-button" onClick={onLogout}><LogOut size={17}/> Sign out</button></div></aside>
    {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)}/>}
    <main className="admin-main"><header className="admin-topbar"><button className="mobile-menu" onClick={() => setMobileNav(true)}><Menu size={20}/></button><div className="topbar-brand"><img src="/logo.png" alt="KODA STORE" /></div><div className="topbar-right"><span className="live-indicator"><i/> API workspace</span><button className="notification-button" aria-label="Notifications"><Bell size={18}/></button><button className="notification-button" onClick={() => setDarkMode(value => !value)} aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'} title={darkMode ? 'Light mode' : 'Dark mode'}>{darkMode ? <Sun size={18}/> : <Moon size={18}/>}</button><button type="button" className="topbar-logout-button" onClick={onLogout} aria-label="Sign out" title="Sign out"><LogOut size={19}/><span>Logout</span></button></div></header>
      <div className="page-content"><div className="page-title-row"><div><span className="eyebrow">KODA STORE MANAGEMENT</span><h1>{section === 'overview' ? 'Dashboard overview' : section === 'add-product' ? 'Add Product' : title}</h1><p>{section === 'overview' ? 'Monitor your store performance and activity.' : section === 'settings' ? 'Manage your local dashboard preferences.' : `Manage your store ${title.toLowerCase()} records.`}</p></div><button className="secondary-button refresh-control" onClick={() => loadData(true)} disabled={refreshing}><RefreshCw size={15} className={refreshing ? 'rotate' : ''}/>{refreshing ? 'Refreshing' : 'Refresh data'}</button></div>
      {section === 'overview' && <section className="welcome-banner">
        <div className="welcome-copy">
          <span className="welcome-label">KODA STORE · ADMIN</span>
          <h2>Welcome back, {currentUser?.name || currentUser?.fullName || currentUser?.email || 'Administrator'}!</h2>
          <p>Here’s what’s happening with your store today.</p>
          <div className="welcome-metrics">
            <span><b>{loading ? '—' : orders.length}</b> Total orders</span>
            <span><b>{loading ? '—' : products.length}</b> Products</span>
          </div>
        </div>
        <div className="welcome-art"><ShoppingBag size={76}/></div>
      </section>}
      {error && <div className="notice error-notice">{error}<button onClick={() => setError('')}><X size={15}/></button></div>}{notice && <div className="notice success-notice">{notice}<button onClick={() => setNotice('')}><X size={15}/></button></div>}
      {section === 'overview' ? <>
        <div className="stats-grid"><StatCard title="Total users" value={loading ? '—' : users.length.toLocaleString()} note="Accounts returned by API" icon={Users} color="violet"/><StatCard title="This Month" value={loading ? '...' : money(monthlyRevenue)} note="Revenue from this month orders" icon={CircleDollarSign} color="green"/><StatCard title="Total products" value={loading ? '—' : products.length.toLocaleString()} note="Products returned by API" icon={Box} color="blue"/><StatCard title="Total orders" value={loading ? '—' : orders.length.toLocaleString()} note="Orders returned by API" icon={ClipboardList} color="orange"/><StatCard title="Order revenue" value={loading ? '—' : money(revenue)} note="Sum of available order totals" icon={CircleDollarSign} color="green"/><StatCard title="Shopping carts" value={loading ? '—' : carts.length.toLocaleString()} note="Carts returned by API" icon={ShoppingCart} color="blue"/><StatCard title="Pending orders" value={loading ? '—' : orders.filter(x => String(x?.status || 'pending').toLowerCase() === 'pending').length} note="Based on returned order status" icon={ChartNoAxesCombined} color="orange"/></div>
        <section className="order-status-section">
          <div className="panel-heading">
            <div>
              <h2>Order Status Overview</h2>
              <p>Live breakdown of orders by their current status</p>
            </div>
            <span className="status-total">{loading ? '—' : orders.length} Orders</span>
          </div>
          <div className="order-status-grid">
            {orderStatusSummary.map(({ status, count }) => (
              <article className={`order-status-card status-${status.replace(/[^a-z0-9_-]/g, '-')}`} key={status}>
                <span className="order-status-name">{status.replace(/[_-]/g, ' ')}</span>
                <strong>{loading ? '—' : count}</strong>
                <div className="status-progress">
                  <span style={{ width: `${orders.length ? (count / orders.length) * 100 : 0}%` }} />
                </div>
                <small>{orders.length ? Math.round((count / orders.length) * 100) : 0}% of orders</small>
              </article>
            ))}
            {!loading && orderStatusSummary.length === 0 && (
              <p className="status-empty">No order status data available yet.</p>
            )}
          </div>
        </section>
        <div className="overview-grid"><section className="panel"><div className="panel-heading"><div><h2>Recent orders</h2><p>Latest orders returned by your API</p></div><button className="text-action" onClick={() => changeSection('orders')}>View all</button></div><RecentOrders orders={orders} loading={loading} onEdit={editRecord} onDelete={record => setDeleteConfirm({ record, type: 'orders' })}/></section><section className="panel health-panel"><div className="panel-heading"><div><h2>Store snapshot</h2><p>Current data availability</p></div><ChartNoAxesCombined size={19}/></div><div className="snapshot-row"><span>Users</span><b>{users.length}</b></div><div className="snapshot-row"><span>Products</span><b>{products.length}</b></div><div className="snapshot-row"><span>Orders</span><b>{orders.length}</b></div><div className="snapshot-row"><span>Carts</span><b>{carts.length}</b></div><div className="snapshot-foot"><span className="health-dot"/> Figures reflect data returned by configured API endpoints.</div></section></div>
        <section className="panel latest-products">
          <div className="panel-heading">
            <div><h2>Product Highlights</h2><p>Products from your store catalog</p></div>
            <button className="text-action" onClick={() => changeSection('products')}>Manage products</button>
          </div>
          {loading ? <p className="products-message">Loading products...</p> :
            products.length === 0 ? <p className="products-message">No products available.</p> :
            <div className="product-highlights-grid">
              {products.slice(0, 5).map(product => {
                const productId = idOf(product)
                const imageUrl = product?.images?.[0]?.url
                const hasDiscount = Number(product?.discountPrice) > 0 &&
                  Number(product.discountPrice) < Number(product?.price)

                return <article className="highlight-product-card" key={productId}>
                  <div className="highlight-product-image">
                    {imageUrl ?
                      <img
                        src={imageUrl}
                        alt={nameOf(product)}
                        loading="lazy"
                        onError={e => {
                          e.currentTarget.style.display = 'none'
                          e.currentTarget.parentElement.classList.add('image-load-failed')
                        }}
                      /> :
                      <div className="highlight-image-placeholder"><Package size={30}/></div>}
                    {product?.featured && <span className="featured-tag">Featured</span>}
                  </div>
                  <div className="highlight-product-info">
                    <span className="highlight-category">{product?.category?.name || product?.category || 'Uncategorized'}</span>
                    <h3>{nameOf(product)}</h3>
                    <div className="highlight-product-price">
                      <strong>{money(hasDiscount ? product.discountPrice : product.price)}</strong>
                      {hasDiscount && <del>{money(product.price)}</del>}
                    </div>
                    <div className="highlight-product-meta">
                      <span>Stock: {product?.stock ?? '—'}</span>
                      <span>{Number(product?.averageRating) > 0 ? `★ ${Number(product.averageRating).toFixed(1)}` : 'No rating'}</span>
                    </div>
                    <div className="highlight-product-actions">
                      <button className="text-action" onClick={() => setModal({ type: 'products', record: product })}>Edit</button>
                      <button className="icon-danger" aria-label="Delete product" onClick={() => setDeleteConfirm({ record: product, type: 'products' })}><Trash2 size={15}/></button>
                    </div>
                  </div>
                </article>
              })}
            </div>}
        </section>
      </> : section === 'settings' ? <section className="panel settings-panel"><div className="panel-heading"><div><h2>Dashboard preferences</h2><p>These preferences are stored in this browser only.</p></div><Settings size={19}/></div><form className="modal-fields settings-fields" onSubmit={saveSettings}><label>Store display name<input value={settings.storeName} onChange={e => setSettings(s => ({ ...s, storeName: e.target.value }))}/></label><label>Display currency<select value={settings.currency} onChange={e => setSettings(s => ({ ...s, currency: e.target.value }))}><option value="USD">USD — US Dollar</option><option value="EUR">EUR — Euro</option><option value="ILS">ILS — Israeli Shekel</option></select></label><label className="setting-check"><input type="checkbox" checked={settings.compact} onChange={e => setSettings(s => ({ ...s, compact: e.target.checked }))}/> Use compact dashboard spacing</label><button className="primary-button" type="submit"><Save size={16}/> Save preferences</button></form></section>
      : section === 'add-product' ? <section className="panel records-panel"><div className="records-toolbar"><div><h2>Create a product</h2><p>Enter the product details to add it to your catalog.</p></div><button className="primary-button" onClick={() => setModal({ type: 'products', record: null })}><Plus size={16}/> Open product form</button></div></section>
      : <section className="panel records-panel"><div className="records-toolbar"><div><h2>{title}</h2><p>{rows.length} records available</p></div><div className="records-actions"><label className="search-field"><Search size={16}/><input placeholder={`Search ${title.toLowerCase()}…`} value={search} onChange={e => setSearch(e.target.value)}/></label>{(section === 'products' || section === 'users') && <button className="primary-button" onClick={() => setModal({ type: section, record: null })}><Plus size={16}/> Add {section === 'products' ? 'product' : 'user'}</button>}</div></div><DataTable type={section} rows={filteredRows} loading={loading} onEdit={editRecord} onDelete={removeRecord}/><div className="table-bottom">Showing {filteredRows.length} of {rows.length} records</div></section>}
      <footer className="admin-footer"><span>KODA Admin Workspace</span><span>Connected to E-commerce API</span></footer></div>
    </main>
    {modal && <RecordModal type={modal.type} initial={modal.record} onClose={() => setModal(null)} onSave={saveRecord} saving={saving}/>}
{deleteConfirm && <div className="delete-confirm-backdrop" onClick={() => !deleting && setDeleteConfirm(null)}>
  <section className="delete-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-confirm-title" onClick={e => e.stopPropagation()}>
    <div className="delete-confirm-icon"><Trash2 size={25}/></div>
    <h2 id="delete-confirm-title">Delete {deleteConfirm.type === 'products' ? 'Product' : deleteConfirm.type === 'orders' ? 'Order' : 'User'}?</h2>
    <p>Are you sure you want to delete <strong>{nameOf(deleteConfirm.record) || 'this record'}</strong>? This action cannot be undone.</p>
    <div className="delete-confirm-actions">
      <button className="delete-cancel-button" onClick={() => setDeleteConfirm(null)} disabled={deleting}>Cancel</button>
      <button className="delete-approve-button" onClick={confirmDelete} disabled={deleting}>{deleting ? 'Deleting...' : 'Delete'}</button>
    </div>
  </section>
</div>}

  </div>
}

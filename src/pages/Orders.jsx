import React, { useEffect, useMemo, useState } from 'react'
import { Search, ArrowUpRight, PackageOpen, X, Phone, CalendarDays, Hash } from 'lucide-react'
import { rupiah, products as fallbackProducts } from '../data/mockData'
import { Status } from './Dashboard'

export default function Orders({ orders, products = fallbackProducts, initialFilter }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState(initialFilter === 'pending' ? 'Menunggu Pembayaran' : 'Semua')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    if (initialFilter === 'pending') setFilter('Menunggu Pembayaran')
  }, [initialFilter])

  const shown = useMemo(() =>
    orders.filter(o =>
      (filter === 'Semua' || o.status === filter) &&
      `${o.id} ${o.customer} ${o.phone}`.toLowerCase().includes(query.toLowerCase())
    ),
  [orders, filter, query])

  const activeSelected = useMemo(() => {
    if (!selected) return null
    return orders.find(o => o.id === selected.id) || selected
  }, [orders, selected])

  return (
    <div className="page-content">
      <div className="catalog-heading">
        <div>
          <span className="eyebrow">ORDER MANAGEMENT</span>
          <h2>Pesanan</h2>
          <p>Kelola dan pantau status pesanan yang telah kamu buat.</p>
        </div>
      </div>

      <section className="panel orders-panel">
        <div className="orders-toolbar">
          <div className="search-box">
            <Search size={17} />
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari nama pelanggan, nomor telepon, atau pesanan..." />
          </div>
          <div className="order-filters">
            {['Semua', 'Menunggu Pembayaran', 'Lunas', 'Dibatalkan'].map(f => (
              <button key={f} className={filter === f ? 'selected' : ''} onClick={() => setFilter(f)}>{f}</button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Nomor Pesanan</th><th>Pelanggan</th><th>Tanggal Dibuat</th><th>Jumlah Item</th><th>Total</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {shown.map(o => (
                <tr key={o.id}>
                  <td className="order-code">{o.id}</td>
                  <td><b>{o.customer || 'Pelanggan belum diisi'}</b><small className="sub-table">{o.phone || '-'}</small></td>
                  <td className="muted-cell">{o.date}</td>
                  <td>{o.items.reduce((a, i) => a + i.qty, 0)} item</td>
                  <td className="amount-cell">{rupiah(o.total)}</td>
                  <td><Status status={o.status} /></td>
                  <td><button className="row-arrow" onClick={() => setSelected(o)} aria-label={`Detail ${o.id}`}><ArrowUpRight size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!shown.length && (
            <div className="empty-state">
              <PackageOpen size={30} />
              <b>Pesanan tidak ditemukan</b>
              <span>Coba ubah kata kunci atau filter status.</span>
            </div>
          )}
        </div>
      </section>

      {activeSelected && (
        <div className="modal-overlay" onMouseDown={e => e.target === e.currentTarget && setSelected(null)}>
          <section className="modal order-detail-modal">
            <div className="modal-head">
              <div><span className="eyebrow">ORDER DETAIL</span><h2>Detail Pesanan</h2></div>
              <button className="icon-btn" onClick={() => setSelected(null)} aria-label="Tutup"><X size={19} /></button>
            </div>
            <div className="detail-order-id">{activeSelected.id}<Status status={activeSelected.status} /></div>
            <div className="detail-customer">
              <div><span><Hash size={13} /> Pelanggan</span><b>{activeSelected.customer || '-'}</b></div>
              <div><span><Phone size={13} /> Nomor Telepon</span><b>{activeSelected.phone || '-'}</b></div>
              <div><span><CalendarDays size={13} /> Tanggal</span><b>{activeSelected.date}</b></div>
            </div>
            <h3 className="detail-section-title">Barang dipesan</h3>
            <div className="detail-items">
              {activeSelected.items.map((i, idx) => {
                const p = products.find(prod => prod.id === i.productId || prod.sku === i.sku || prod.code === i.productId)
                const itemName = i.name || p?.name || i.sku || i.productId
                const itemPrice = i.price ?? p?.price ?? 0
                return (
                  <div className="detail-item" key={`${i.sku || i.productId}-${idx}`}>
                    <div className="detail-thumb">{itemName.slice(0, 2).toUpperCase()}</div>
                    <div><b>{itemName}</b><span>{rupiah(itemPrice)} × {i.qty}</span></div>
                    <strong>{rupiah(itemPrice * i.qty)}</strong>
                  </div>
                )
              })}
            </div>
            {(activeSelected.ppn > 0 || activeSelected.shipping > 0 || activeSelected.discount > 0) && (
              <div className="detail-breakdown">
                {activeSelected.shipping > 0 && <div><span>Ongkos Kirim</span><span>{rupiah(activeSelected.shipping)}</span></div>}
                {activeSelected.discount > 0 && <div><span>Diskon</span><span>- {rupiah(activeSelected.discount)}</span></div>}
                {activeSelected.ppn > 0 && <div><span>PPN (11%)</span><span>{rupiah(activeSelected.ppn)}</span></div>}
              </div>
            )}
            <div className="detail-total"><span>Total Pesanan</span><b>{rupiah(activeSelected.total)}</b></div>
            <p className="muted-note">Pembayaran diproses melalui aplikasi kasir.</p>
          </section>
        </div>
      )}
    </div>
  )
}

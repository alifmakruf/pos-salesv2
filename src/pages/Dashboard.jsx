import React from 'react'
import { ArrowUpRight, ArrowRight, Plus, Clock3, ShoppingBag, Wallet, CheckCircle2 } from 'lucide-react'
import { rupiah } from '../data/mockData'

export default function Dashboard({ orders, drafts = [], setPage, createDraft, openDraft, user }) {
  const pending = orders.filter(o => o.status === 'Menunggu Pembayaran').length
  const paid = orders.filter(o => o.status === 'Lunas').length
  const firstName = (user?.name || 'Firman').trim().split(/\s+/)[0]

  return (
    <div className="page-content">
      <div className="welcome-row">
        <div>
          <span className="eyebrow">SALES OVERVIEW</span>
          <h2>Selamat pagi, {firstName} <span>✦</span></h2>
          <p>Siap membantu pelanggan menemukan furnitur yang tepat hari ini?</p>
        </div>
        <div className="dashboard-order-actions">
          <button className="btn-primary" onClick={createDraft}><Plus size={17} /> Buat Pesanan</button>
        </div>
      </div>

      <div className="stats-grid">
        <article className="stat-card">
          <div className="stat-icon red"><ShoppingBag size={19} /></div>
          <span>Total Pesanan</span>
          <div className="stat-value">{orders.length.toString().padStart(2, '0')}<small> pesanan</small></div>
          <div className="stat-foot"><span className="trend"><ArrowUpRight size={13} /> Sinkron</span> dengan sistem kasir</div>
        </article>
        <article className="stat-card">
          <div className="stat-icon amber"><Clock3 size={19} /></div>
          <span>Menunggu Pembayaran</span>
          <div className="stat-value">{pending.toString().padStart(2, '0')}<small> pesanan</small></div>
          <div className="stat-foot">Perlu diproses oleh kasir</div>
        </article>
        <article className="stat-card">
          <div className="stat-icon green"><CheckCircle2 size={19} /></div>
          <span>Pesanan Lunas</span>
          <div className="stat-value">{paid.toString().padStart(2, '0')}<small> pesanan</small></div>
          <div className="stat-foot">Transaksi berhasil</div>
        </article>
        <article className="stat-card">
          <div className="stat-icon violet"><Wallet size={19} /></div>
          <span>Nilai Pesanan</span>
          <div className="stat-value stat-money">{rupiah(orders.reduce((a, o) => a + (o.total || 0), 0))}</div>
          <div className="stat-foot">Akumulasi pesanan tercatat</div>
        </article>
      </div>

      {drafts.length > 0 && (
        <section className="panel recent-panel active-drafts-panel">
          <div className="section-head">
            <div>
              <h3>Pesanan Sedang Dikerjakan</h3>
              <p>Lanjutkan pesanan customer tanpa kehilangan pilihan barang.</p>
            </div>
            <span className="cart-count">{drafts.length} aktif</span>
          </div>
          <div className="active-draft-grid">
            {drafts.map((d, i) => (
              <button className="active-draft-card" key={d.id} onClick={() => openDraft(d.id)}>
                <span className="active-draft-avatar">{(d.customer.name || `P${i + 1}`).slice(0, 1).toUpperCase()}</span>
                <span className="active-draft-copy">
                  <b>{d.customer.name || `Pesanan Baru ${i + 1}`}</b>
                  <small>{d.cart.reduce((n, item) => n + item.qty, 0)} item · {rupiah(d.cart.reduce((n, item) => n + item.price * item.qty, 0))}</small>
                </span>
                <ArrowUpRight size={16} />
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="panel recent-panel">
        <div className="section-head">
          <div>
            <h3>Pesanan Terbaru</h3>
            <p>Pantau pesanan yang telah kamu buat</p>
          </div>
          <button className="text-action" onClick={() => setPage('orders')}>Lihat semua <ArrowRight size={15} /></button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Nomor Pesanan</th><th>Pelanggan</th><th>Tanggal</th><th>Total</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {orders.slice(0, 4).map(o => (
                <tr key={o.id}>
                  <td className="order-code">{o.id}</td>
                  <td>{o.customer || '-'}</td>
                  <td className="muted-cell">{o.date}</td>
                  <td className="amount-cell">{rupiah(o.total)}</td>
                  <td><Status status={o.status} /></td>
                  <td><button className="row-arrow" onClick={() => setPage('orders')} aria-label={`Lihat ${o.id}`}><ArrowUpRight size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="tip-banner">
        <div className="tip-icon">✦</div>
        <div>
          <b>Tips untuk pengalaman sales yang lebih cepat</b>
          <p>Gunakan fitur scan SKU untuk menemukan produk tanpa perlu mengetik nama barang.</p>
        </div>
        <button onClick={createDraft}>Mulai sekarang <ArrowRight size={15} /></button>
      </div>
    </div>
  )
}

export function Status({ status }) {
  const cls = status === 'Lunas' ? 'paid' : status === 'Dibatalkan' ? 'cancelled' : 'pending'
  return <span className={`status-pill ${cls}`}><i />{status}</span>
}

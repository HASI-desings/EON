import { formatRs, orderCode, pkTime } from '@eon/shared'

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/** 80 mm thermal receipt (≈ 48 chars). Plain HTML so any ESC/POS driver prints it. */
export function receiptHtml(o: any, items: any[], restaurantName: string) {
  const lines = items.map((i) => `
    <tr><td>${i.qty}×</td><td>${esc(i.name)}${i.variant_name ? ` (${esc(i.variant_name)})` : ''}
      ${(i.addons ?? []).map((a: any) => `<div class="sub">+ ${esc(a.name)}${a.qty > 1 ? ` ×${a.qty}` : ''}</div>`).join('')}
      ${i.spice_level ? `<div class="sub">Spice: ${esc(i.spice_level)}</div>` : ''}
      ${i.instructions ? `<div class="sub">“${esc(i.instructions)}”</div>` : ''}</td>
      <td class="r">${formatRs(i.line_total)}</td></tr>`).join('')
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: 80mm auto; margin: 0 }
    body { width: 72mm; margin: 4mm; font: 12px/1.35 'Courier New', monospace; color: #000 }
    h1 { font-size: 18px; text-align: center; margin: 0 } .c { text-align: center } .r { text-align: right; white-space: nowrap }
    table { width: 100%; border-collapse: collapse } td { vertical-align: top; padding: 2px 0 } .sub { font-size: 11px }
    hr { border: 0; border-top: 1px dashed #000; margin: 6px 0 } .big { font-size: 16px; font-weight: bold }
  </style></head><body>
    <h1>${esc(restaurantName)}</h1><div class="c">via EON · ${pkTime(o.placed_at)}</div><hr>
    <div class="big c">${esc(orderCode(o.code, o.id))}</div>
    ${o.scheduled_for ? `<div class="c"><b>SCHEDULED ${pkTime(o.scheduled_for)}</b></div>` : ''}<hr>
    <div><b>${esc(o.customer_name)}</b> · ${esc(o.customer_phone)}</div>
    <div>${esc(o.delivery_line)}${o.delivery_landmark ? `, ${esc(o.delivery_landmark)}` : ''}</div><hr>
    <table>${lines}</table><hr>
    <table>
      <tr><td>Subtotal</td><td class="r">${formatRs(o.subtotal)}</td></tr>
      <tr><td>Delivery</td><td class="r">${o.delivery_fee === 0 ? 'Free' : formatRs(o.delivery_fee)}</td></tr>
      <tr><td>Platform fee</td><td class="r">${formatRs(o.platform_fee)}</td></tr>
      ${o.discount ? `<tr><td>Discount</td><td class="r">−${formatRs(o.discount)}</td></tr>` : ''}
      ${o.credit_used ? `<tr><td>EON credit</td><td class="r">−${formatRs(o.credit_used)}</td></tr>` : ''}
      <tr class="big"><td>COLLECT CASH</td><td class="r">${formatRs(o.total)}</td></tr>
    </table>
    ${o.note_restaurant ? `<hr><div><b>Note:</b> ${esc(o.note_restaurant)}</div>` : ''}
    <hr><div class="c">Shukriya! · eon</div></body></html>`
}

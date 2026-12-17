/**
 * ProSol partner agreement — the same layout as the ProSol quotation (Q-00008):
 * logo + PROSOL + contact top-left, document title + number top-right, a hairline, then
 * COMPANY / DETAILS blocks, the fee table with totals, PAYMENT, NOTES, TERMS, signatures, and a small footer.
 * Returns a complete A4 HTML document for the live preview, printing / Save as PDF, and the blank copy.
 * Any field left empty prints as a line to fill in by hand.
 */
import { PROSOL_LOGO } from './prosolLogo'

export type ContractData = {
  no?: number | null
  company_type?: 'restaurant' | 'mart' | 'other' | null
  company_name?: string | null
  client_name?: string | null
  client_cnic?: string | null
  client_phone?: string | null
  client_email?: string | null
  location?: string | null
  start_date?: string | null
  issued_on?: string | null
  registration_fee?: number | null
  registration_discount_pct?: number | null
  monthly_fee?: number | null
  due_day?: number | null
  grace_days?: number | null
  min_term_months?: number | null
  notice_days?: number | null
  platform_fee_per_order?: number | null
  featured?: boolean | null
  featured_fee?: number | null
  featured_days?: number | null
  payment_method?: 'bank' | 'wallet' | null
  /** how ProSol is paid: a fixed monthly fee, or its platform fee on every order (null = blank form, tick one) */
  pricing_plan?: 'monthly' | 'per_order' | null
  payment_details?: string | null
  court_city?: string | null
  eon_signatory?: string | null
  notes?: string | null
  status?: string | null
}

export const PROSOL = { name: 'PROSOL', email: 'ranahasi302@gmail.com', phone: '+92 314 1481275', founder: 'Hussnain Sohail' }
export const PAYMENT_LABEL = { bank: 'Bank transfer', wallet: 'Mobile wallet (JazzCash / Easypaisa)' } as const
const TYPE_WORD = { restaurant: 'Restaurant', mart: 'Mart', other: 'Business' } as const

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
const line = (w = 90) => `<span class="fill" style="width:${Math.round(w * 0.55)}px"></span>`
const has = (v: unknown) => v !== null && v !== undefined && String(v).trim() !== ''
const num = (v: unknown) => (has(v) && Number.isFinite(Number(v)) ? Number(v) : null)
export const pkr = (n: number) => `PKR ${Math.round(n).toLocaleString('en-PK')}`
const amount = (v: unknown, w = 70) => { const n = num(v); return n === null ? `PKR ${line(w)}` : pkr(n) }
const nth = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`
const dayOf = (v: unknown) => { const n = num(v); return n === null ? line(28) : nth(n) }
export const fmtDate = (d?: string | null) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const cnic = (v?: string | null) => (v && /^\d{13}$/.test(v) ? `${v.slice(0, 5)}-${v.slice(5, 12)}-${v.slice(12)}` : v ?? '')
export const agreementNo = (no?: number | null) => (no ? `A-${String(no).padStart(5, '0')}` : '')

/** Registration fee after discount. 100 % discount → waived, nothing paid. */
export function registration(c: ContractData) {
  const fee = num(c.registration_fee), pct = Math.min(100, Math.max(0, num(c.registration_discount_pct) ?? 0))
  if (fee === null) return { fee: null as number | null, pct, off: 0, net: null as number | null, waived: false }
  const net = Math.round((fee * (100 - pct)) / 100)
  return { fee, pct, off: fee - net, net, waived: fee > 0 && pct >= 100 }
}

export function contractHtml(c: ContractData) {
  const no = agreementNo(c.no)
  const type = TYPE_WORD[c.company_type ?? 'restaurant'] ?? 'Business'
  const biz = type.toLowerCase()
  const reg = registration(c)
  const monthly = num(c.monthly_fee), pf = num(c.platform_fee_per_order) ?? 20
  const grace = num(c.grace_days) ?? 5, minTerm = num(c.min_term_months), notice = num(c.notice_days) ?? 30
  const featured = !!c.featured, fFee = num(c.featured_fee), fDays = num(c.featured_days) ?? 30
  const plan = c.pricing_plan ?? null, isMonthly = plan === 'monthly', isPerOrder = plan === 'per_order'
  const firstMonth = isMonthly ? monthly : isPerOrder ? 0 : null
  const total = reg.net !== null && firstMonth !== null ? reg.net + firstMonth + (featured ? fFee ?? 0 : 0) : null
  const tick = (on: boolean) => `<span class="box">${on ? '✓' : ''}</span>`
  const late = `Unpaid ${grace} days after the due date, the Company may be hidden until paid.`
  const planTerm = isMonthly
    ? `Monthly plan: ${amount(monthly)} paid in advance by the ${dayOf(c.due_day)} of each month. No per-order fee is owed to ProSol. ${late} No refunds for part months.`
    : isPerOrder
      ? `Per-order plan: no monthly fee. ProSol earns ${pkr(pf)} on every completed order, paid by the customer and collected by the Company’s riders; the Company pays each month’s total by the ${dayOf(c.due_day)} of the next month, as per ProSol’s records. ${late}`
      : `The Company chooses one plan above. <b>Monthly:</b> the monthly fee is paid in advance by the ${dayOf(c.due_day)} of each month, with no per-order fee. <b>Per order:</b> no monthly fee; ProSol earns ${pkr(pf)} on every completed order, collected by the Company’s riders and paid by the ${dayOf(c.due_day)} of the next month. ${late}`
  const early = isPerOrder ? '' : isMonthly ? ' Leaving early: pay the rest of the minimum period.' : ' Leaving the monthly plan early: pay the rest of the minimum period.'
  const founder = has(c.eon_signatory) ? esc(c.eon_signatory) : PROSOL.founder

  const terms: [string, string][] = [
    ['Service', `ProSol lists the Company in the ProSol ordering app (EON), sends it customer orders, and gives it the ProSol business app and WhatsApp support. ProSol does not promise any number of orders or sales.`],
    ['Registration fee', `Paid once before going live; not refundable.${reg.waived ? ' Waived in full for this agreement — nothing was paid.' : ''} A discount must be paid back if the Company leaves before the minimum period.`],
    ['Pricing plan', planTerm],
    ['Featured listing', `Optional paid extra for the agreed days; not refunded once started; no guarantee of more orders.`],
    ['Changes to the app', `The Company may request changes but cannot require them. ProSol alone decides, may charge for custom work, and may change its apps and rules at any time.`],
    ['Company responsibilities', `Quality, hygiene and safety of its food or products; halal and allergy information; licences; correct prices and stock; quick order handling; and its riders, including accidents and damage. It pays refunds for its own mistakes.`],
    ['Data, reviews and branding', `Customer details belong to ProSol and are used only to deliver orders. Reviews are not removed on request. ProSol may show the Company’s name, logo and photos. The Company is responsible for its own logins.`],
    ['Pause or removal', `For unpaid money, many rejected or cancelled orders, complaints, fake orders, misconduct, or breaking the law or this agreement.`],
    ['Servers and liability', `ProSol is responsible for keeping its servers and apps running: if they go down, that is ProSol’s responsibility and ProSol fixes it as fast as possible. ProSol is not liable for customer actions; its total liability is at most the fees paid in the last 3 months. The Company covers claims caused by its food, riders or staff.`],
    ['Price changes', `With ${notice} days’ notice; the Company may leave when the notice ends.`],
    ['Length and ending', `Renews monthly; minimum ${minTerm === null ? line(40) : minTerm} months. Either side ends it with ${notice} days’ written notice (WhatsApp counts). ${early ? early.trim() + ' ' : ''}Nothing is refunded; all money owed is paid on ending.`],
    ['Taxes and disputes', `Fees exclude government taxes. Disputes: talk first for 15 days, then arbitration or the courts of ${esc(c.court_city || 'Narowal')}, under Pakistani law. This is the whole agreement; changes must be in writing.`],
  ]

  const row = (d: string, sub: string, when: string, amt: string) =>
    `<tr><td>${d}${sub ? `<small>${sub}</small>` : ''}</td><td>${when}</td><td class="r">${amt}</td></tr>`

  return `<!doctype html><html><head><meta charset="utf-8"/><title>PROSOL Agreement ${esc(no)}</title><style>
  @page { size: A4; margin: 12mm 14mm 13mm;
    @bottom-left { content: 'PROSOL · Agreement ${no ? esc(no) + ' ' : ''}· v1'; font: 7.5pt Helvetica, Arial, sans-serif; color: #8A8A90; }
    @bottom-right { content: counter(page) ' / ' counter(pages); font: 7.5pt Helvetica, Arial, sans-serif; color: #8A8A90; } }
  * { box-sizing: border-box; }
  html, body { margin: 0; background: #fff; color: #1d1d1f; font: 8.6pt/1.38 Helvetica, Arial, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet { margin: 0 auto; }
  @media screen { body { background: #EDEDF0; padding: 20px 0; } .sheet { background: #fff; width: 210mm; min-height: 297mm; padding: 12mm 14mm 13mm; box-shadow: 0 8px 30px rgba(0,0,0,.08); } .foot { display: block !important; } }
  header { display: flex; justify-content: space-between; align-items: flex-start; padding: 0 0 12px; border-bottom: 1px solid #E5E5EA; }
  .brand { display: flex; align-items: center; gap: 16px; } .brand img { width: 84px; height: auto; }
  .brand b { display: block; font-size: 13pt; letter-spacing: .01em; } .brand span { color: #8A8A90; font-size: 8pt; }
  .doc { text-align: right; } .doc b { display: block; font-size: 17pt; letter-spacing: .01em; line-height: 1.1; } .doc span { color: #8A8A90; font-size: 8.5pt; }
  .cap { font-size: 6.8pt; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: #8A8A90; margin: 0 0 3px; }
  .blocks { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; padding: 12px 0 10px; }
  .client b.n { display: block; font-size: 10.5pt; } .client div { line-height: 1.45; }
  .kv { display: grid; grid-template-columns: 96px 1fr; row-gap: 1px; } .kv .k { color: #8A8A90; } .kv .v { font-weight: 700; }
  table { width: 100%; border-collapse: collapse; }
  thead th { background: #F4F4F6; color: #8A8A90; font-size: 6.8pt; font-weight: 700; letter-spacing: .06em; text-align: left; padding: 6px 10px; }
  th.r, td.r { text-align: right; white-space: nowrap; }
  tbody td { padding: 6px 10px; border-bottom: 1px solid #E5E5EA; vertical-align: top; }
  tbody td small { display: block; color: #8A8A90; font-size: 7.4pt; }
  .totals { margin: 5px 0 0 auto; width: 260px; } .totals div { display: flex; justify-content: space-between; padding: 1px 10px; color: #8A8A90; white-space: nowrap; }
  .totals .grand { color: #1d1d1f; font-weight: 700; font-size: 11pt; padding-top: 2px; }
  .sec { margin-top: 10px; }
  .fill { display: inline-block; border-bottom: .6px solid #B4B4BA; height: .9em; vertical-align: -1px; }
  .box { display: inline-block; width: 8px; height: 8px; border: 1px solid #1d1d1f; margin-right: 6px; vertical-align: -1px; }
  ol { margin: 2px 0 0; padding-left: 16px; column-count: 2; column-gap: 20px; font-size: 7.7pt; line-height: 1.34; } li { margin: 0 0 3px; padding-left: 1px; break-inside: avoid; } li b { font-weight: 700; }
  .sign { display: grid; grid-template-columns: 1fr 1fr; gap: 60px; margin-top: 14px; page-break-inside: avoid; }
  .sig { border-bottom: .7px solid #1d1d1f; height: 30px; margin-bottom: 3px; }
  .sign div div.t { line-height: 1.4; font-size: 7.8pt; } .sign .t b { font-size: 8.6pt; } .sign .t span { color: #8A8A90; }
  .foot { display: none; margin-top: 30px; font-size: 7.5pt; color: #8A8A90; }
  </style></head><body><div class="sheet">
  <header>
    <div class="brand"><img src="${PROSOL_LOGO}" alt="ProSol"/><div><b>${PROSOL.name}</b><span>${PROSOL.email} · ${PROSOL.phone}</span></div></div>
    <div class="doc"><b>AGREEMENT</b><span>${no ? esc(no) : 'A-' + line(46)} · v1</span></div>
  </header>

  <div class="blocks">
    <div class="client">
      <div class="cap">Company</div>
      ${has(c.company_name) ? `<b class="n">${esc(c.company_name)}</b>` : `<div>Name: ${line(150)}</div>`}
      <div>Owner: ${has(c.client_name) ? esc(c.client_name) : line(150)}</div>
      <div>CNIC: ${has(c.client_cnic) ? esc(cnic(c.client_cnic)) : line(150)}</div>
      <div>${has(c.client_phone) ? esc(c.client_phone) : `Phone: ${line(150)}`}${has(c.client_email) ? ` · ${esc(c.client_email)}` : ''}</div>
      <div>${has(c.location) ? esc(c.location) : `Address: ${line(150)}`}</div>
    </div>
    <div>
      <div class="cap">Details</div>
      <div class="kv">
        <span class="k">Issued</span><span class="v">${has(c.issued_on) ? esc(fmtDate(c.issued_on)) : line(110)}</span>
        <span class="k">Agreement</span><span class="v">${no ? esc(no) : line(110)}</span>
        <span class="k">Business type</span><span class="v">${esc(type)}</span>
        <span class="k">Start date</span><span class="v">${has(c.start_date) ? esc(fmtDate(c.start_date)) : line(110)}</span>
        <span class="k">Pricing plan</span><span class="v">${isMonthly ? 'Monthly fee' : isPerOrder ? 'Fee per order' : `${tick(false)}Monthly &nbsp; ${tick(false)}Per order`}</span>
        <span class="k">Minimum period</span><span class="v">${minTerm === null ? line(26) : minTerm} months</span>
      </div>
    </div>
  </div>

  <table>
    <thead><tr><th>DESCRIPTION</th><th>BILLING</th><th class="r">AMOUNT</th></tr></thead>
    <tbody>
      ${row('Registration fee', 'One time · not refundable', 'On signing', amount(reg.fee))}
      ${reg.pct > 0 && reg.fee !== null ? row(`Registration discount (${reg.pct}%)`, reg.waived ? 'Waived in full — nothing paid for registration' : '', 'On signing', `− ${pkr(reg.off)}`) : ''}
      ${isPerOrder ? '' : row(`${plan ? '' : tick(false)}Monthly fee${plan ? '' : ' — plan A'}`, `Paid in advance${plan ? '' : ' · no fee per order'}`, `By the ${dayOf(c.due_day)} of each month`, amount(monthly))}
      ${isMonthly ? '' : row(`${plan ? '' : tick(false)}Platform fee per order${plan ? '' : ' — plan B'}`, `No monthly fee · paid by customers on each order, collected by the Company’s riders for ProSol`, `Monthly total by the ${dayOf(c.due_day)} of the next month`, `${pkr(pf)} / order`)}
      ${featured ? row('Featured listing', 'Optional', `${fDays} days`, amount(fFee)) : ''}
    </tbody>
  </table>
  <div class="totals">
    <div><span>Registration (after discount)</span><span>${reg.waived ? 'Waived' : reg.net === null ? `PKR ${line(56)}` : pkr(reg.net)}</span></div>
    ${isPerOrder ? '' : `<div><span>First month${plan ? '' : ' (plan A)'}</span><span>${amount(monthly, 56)}</span></div>`}
    ${featured ? `<div><span>Featured listing</span><span>${amount(fFee, 56)}</span></div>` : ''}
    <div class="grand"><span>Due on signing</span><span>${total === null ? `PKR ${line(60)}` : pkr(total)}</span></div>
  </div>

  <div class="sec"><div class="cap">Payment</div>
    ${c.payment_method ? `${PAYMENT_LABEL[c.payment_method]}${has(c.payment_details) ? ` · ${esc(c.payment_details)}` : ''}`
      : `<span class="box"></span>${PAYMENT_LABEL.bank} &nbsp;&nbsp;&nbsp; <span class="box"></span>${PAYMENT_LABEL.wallet}<div style="margin-top:6px">Account details: ${line(200)}</div>`}
  </div>
  ${has(c.notes) ? `<div class="sec"><div class="cap">Notes</div>${esc(c.notes).replace(/\n/g, '<br/>')}</div>` : ''}

  <div class="sec"><div class="cap">Terms</div>
    <p style="margin:0 0 6px">This agreement is between <b>ProSol</b>, owned by ${founder}, and the <b>Company</b> named above.</p>
    <ol>${terms.map(([h, b]) => `<li><b>${h}.</b> ${b}</li>`).join('')}</ol>
  </div>

  <div class="sign">
    <div><div class="cap">For ProSol</div><div class="sig"></div><div class="t"><b>${founder}</b><br/><span>Founder, ProSol</span><br/>Date: ${line()}</div></div>
    <div><div class="cap">For the Company</div><div class="sig"></div><div class="t"><b>${has(c.client_name) ? esc(c.client_name) : `Name: ${line()}`}</b><br/><span>CNIC: ${has(c.client_cnic) ? esc(cnic(c.client_cnic)) : line()}</span><br/>Date: ${line()}</div></div>
  </div>
  <div class="foot">PROSOL · Agreement ${esc(no)} · v1</div>
  </div><script>(function(){var fit=function(){document.body.style.zoom=Math.min(1,(innerWidth-16)/820)};fit();addEventListener('resize',fit);addEventListener('beforeprint',function(){document.body.style.zoom=1});addEventListener('afterprint',fit)})()</script></body></html>`
}

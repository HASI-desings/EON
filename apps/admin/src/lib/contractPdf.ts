/**
 * Turns the agreement HTML into a real one-page A4 PDF file in the browser (no print dialog),
 * then saves it: iPhone / iPad / Android open the share sheet ("Save to Files"), computers download it.
 * The libraries are loaded only when the button is pressed, so the admin site stays fast.
 */
export async function contractPdf(html: string, fileName: string): Promise<'shared' | 'downloaded'> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')])

  // Render off-screen at exactly A4 width (210 mm ≈ 794 px) so the PDF matches the printed page.
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  Object.assign(frame.style, { position: 'fixed', left: '-10000px', top: '0', width: '794px', height: '1123px', border: '0' })
  document.body.appendChild(frame)
  try {
    const doc = frame.contentDocument!
    doc.open(); doc.write(html); doc.close()
    await new Promise<void>((res) => (doc.readyState === 'complete' ? res() : frame.addEventListener('load', () => res(), { once: true })))
    await Promise.all([...doc.images].map((im) => (im.complete ? null : new Promise((r) => { im.onload = im.onerror = r }))))
    // undo the on-screen preview look (grey background, zoom, shadow)
    doc.body.style.zoom = '1'; doc.body.style.background = '#fff'; doc.body.style.padding = '0'
    const sheet = doc.querySelector('.sheet') as HTMLElement
    sheet.style.boxShadow = 'none'; sheet.style.margin = '0'

    const canvas = await html2canvas(sheet, { scale: 3, backgroundColor: '#ffffff', useCORS: true, logging: false, windowWidth: 794 })
    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true })
    // fit the page: full width, or full height if the sheet runs a little long
    let w = 210, h = (canvas.height / canvas.width) * 210
    if (h > 297) { w = (297 / h) * 210; h = 297 }
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', (210 - w) / 2, 0, w, h)
    pdf.setProperties({ title: fileName.replace(/\.pdf$/, ''), author: 'ProSol', creator: 'ProSol admin' })
    const blob = pdf.output('blob')

    const file = new File([blob], fileName, { type: 'application/pdf' })
    const touch = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    if (touch && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: fileName }); return 'shared' }
      catch (e) { if ((e as Error).name === 'AbortError') return 'shared' } // closed the sheet: not an error
    }
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = fileName
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    return 'downloaded'
  } finally {
    frame.remove()
  }
}

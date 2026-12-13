const period = document.getElementById('period')
const root = document.getElementById('dashboard')
root.innerHTML = `
  <div class="kpis" role="status">
    <div class="fj-card">Delivered<strong id="delivered"></strong></div>
    <div class="fj-card">Visits<strong id="visits"></strong></div>
    <div class="fj-card">Visit rate<strong id="rate"></strong></div>
  </div>
  <section class="fj-card summary">
    <h2>Delivery by channel</h2>
    <label>Email · <span></span><meter id="Email"></meter></label>
    <label>SMS · <span></span><meter id="SMS"></meter></label>
  </section>`

function render() {
  const report = window.reports[period.value]
  const total = report.Email + report.SMS
  document.getElementById('delivered').textContent = total.toLocaleString()
  document.getElementById('visits').textContent = report.visits.toLocaleString()
  document.getElementById('rate').textContent = total ? (report.visits / total * 100).toFixed(1) + '%' : '—'
  for (const channel of ['Email', 'SMS']) {
    const meter = document.getElementById(channel)
    meter.max = total || 1
    meter.value = report[channel]
    meter.previousElementSibling.textContent = report[channel].toLocaleString()
  }
}
period.addEventListener('change', render)
render()

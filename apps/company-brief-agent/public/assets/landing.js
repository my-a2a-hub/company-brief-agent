function openLinkedBrief() {
  const brief = document.getElementById(location.hash.slice(1))
  if (brief instanceof HTMLDetailsElement) {
    brief.open = true
  }
}

openLinkedBrief()
window.addEventListener('hashchange', openLinkedBrief)

const address = document.querySelector('#card-address')
const copy = document.querySelector('#copy-address')
const status = document.querySelector('#copy-status')
address.querySelector('code').textContent = address.href
if (navigator.clipboard?.writeText) {
  copy.hidden = false
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.href)
      status.textContent = 'Agent Card URL copied.'
    } catch {
      status.textContent = 'To copy the URL, right-click or press and hold the link above.'
    }
  })
}

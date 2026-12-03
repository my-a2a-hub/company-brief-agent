const companyList = document.querySelector('#companies')
const companyTabs = [...companyList.querySelectorAll('a')]
const panels = companyTabs.map(tab => document.getElementById(tab.hash.slice(1)))

function selectCompany(selected) {
  for (const [index, tab] of companyTabs.entries()) {
    const active = tab === selected
    tab.setAttribute('aria-selected', String(active))
    tab.tabIndex = active ? 0 : -1
    panels[index].hidden = !active
  }
}

companyList.setAttribute('role', 'tablist')
for (const [index, tab] of companyTabs.entries()) {
  const panel = panels[index]
  tab.setAttribute('role', 'tab')
  tab.setAttribute('aria-controls', panel.id)
  panel.setAttribute('role', 'tabpanel')
  panel.setAttribute('aria-labelledby', tab.id)
  panel.tabIndex = 0
  tab.addEventListener('focus', () => selectCompany(tab))
  tab.addEventListener('click', event => {
    event.preventDefault()
    selectCompany(tab)
  })
  tab.addEventListener('keydown', event => {
    const next = {
      ArrowRight: (index + 1) % companyTabs.length,
      ArrowLeft: (index + companyTabs.length - 1) % companyTabs.length,
      Home: 0,
      End: companyTabs.length - 1,
    }[event.key]
    if (next !== undefined) {
      event.preventDefault()
      companyTabs[next].focus()
    }
  })
}
selectCompany(companyTabs.find(tab => tab.hash === location.hash) ?? companyTabs[0])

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

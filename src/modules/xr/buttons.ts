export interface XrButton {
  label: string
  onClick: () => void
}

const BAR_STYLE: Partial<CSSStyleDeclaration> = {
  position: 'absolute',
  left: '0',
  right: '0',
  bottom: '24px',
  zIndex: '300',
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  alignItems: 'center',
  gap: '8px',
  pointerEvents: 'none',
}
const ITEM_STYLE: Partial<CSSStyleDeclaration> = {
  padding: '10px 18px',
  border: '1px solid rgba(255, 255, 255, 0.3)',
  borderRadius: '8px',
  background: 'rgba(10, 10, 22, 0.8)',
  color: '#f1f5f9',
  font: '14px system-ui, sans-serif',
}

/** Plain DOM: modules have no access to ReactDOM. Returns a function that removes the bar. */
export function showButtons(parent: HTMLElement, hint: string | null, buttons: XrButton[]) {
  const bar = document.createElement('div')
  bar.className = 'icube-xr'
  Object.assign(bar.style, BAR_STYLE)

  if (hint) {
    const text = document.createElement('span')
    text.textContent = hint
    Object.assign(text.style, ITEM_STYLE)
    bar.append(text)
  }
  for (const { label, onClick } of buttons) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    Object.assign(button.style, ITEM_STYLE, { cursor: 'pointer', pointerEvents: 'auto' })
    button.addEventListener('click', onClick)
    // Otherwise a tap on the button is a tap into the AR scene too
    button.addEventListener('beforexrselect', (e) => e.preventDefault())
    bar.append(button)
  }
  // The scene listens on an element above this one
  for (const type of ['pointerdown', 'pointerup', 'pointermove', 'click']) {
    bar.addEventListener(type, (e) => e.stopPropagation())
  }

  parent.append(bar)
  return () => bar.remove()
}

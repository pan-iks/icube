/** Safari on iPhone and iPad has no WebXR, but opens USDZ files in AR by itself (AR Quick Look) */
export const hasQuickLook = () => {
  const { relList } = document.createElement('a')
  return relList.supports?.('ar') ?? false
}

export function openQuickLook(src: string) {
  const link = document.createElement('a')
  link.rel = 'ar'
  link.href = src
  // Without an image in the link Safari only downloads the file
  link.append(document.createElement('img'))
  link.style.display = 'none'
  document.body.append(link)
  link.click()
  link.remove()
}

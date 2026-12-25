import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { initAppearance, useAppearance } from '@/composables/useAppearance'
import SidebarMascot from '../SidebarMascot.vue'

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }))

describe('sidebar mascot', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    useAppearance().selectSkin('default')
    localStorage.removeItem('skin')
    localStorage.removeItem('theme')
  })

  it('maps an existing ocean preference and preserves the native option', () => {
    localStorage.setItem('skin', 'ocean')
    localStorage.setItem('theme', 'light')
    initAppearance()
    expect(document.documentElement.dataset.skin).toBe('deepseek')
    useAppearance().selectSkin('default')
    initAppearance()
    expect(document.documentElement.dataset.skin).toBeUndefined()
  })

  it('keeps idle visible until the special animation loads and returns after one loop', async () => {
    vi.useFakeTimers()
    const wrapper = mount(SidebarMascot, { props: { model: 'gpt' } })
    const idle = wrapper.get('img')
    expect(idle.attributes('src')).toBe('/skins/ely/gpt-idle.webp')
    await wrapper.get('button').trigger('click')
    expect(idle.classes()).not.toContain('invisible')
    await wrapper.get('img[src$="special.webp"]').trigger('load')
    expect(idle.classes()).toContain('invisible')
    await vi.advanceTimersByTimeAsync(3984)
    expect(idle.classes()).not.toContain('invisible')
    expect(wrapper.findAll('img')).toHaveLength(1)
    wrapper.unmount()
  })

  it('allows another click after a failed request', async () => {
    const wrapper = mount(SidebarMascot, { props: { model: 'claude' } })
    await wrapper.get('button').trigger('click')
    await wrapper.get('img[src$="special.webp"]').trigger('error')
    expect(wrapper.findAll('img')).toHaveLength(1)
    await wrapper.get('button').trigger('click')
    expect(wrapper.findAll('img')).toHaveLength(2)
    wrapper.unmount()
  })
})

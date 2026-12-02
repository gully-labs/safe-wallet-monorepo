import { createElement, useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { useRouter } from 'next/router'
import type { Chain } from '@safe-global/store/gateway/AUTO_GENERATED/chains'
import useChains, { useCurrentChain } from '@/hooks/useChains'
import useChainId, { useUrlChainId } from '@/hooks/useChainId'
import { useShowTestNetworks } from '@/hooks/useVisibleChains'
import useSafeAddress from '@/hooks/useSafeAddress'
import { useDarkMode } from '@/hooks/useDarkMode'
import { useSafeApps } from '@/hooks/safe-apps/useSafeApps'
import { getNetworkLink } from '@/components/common/NetworkSelector'
import { useAppDispatch } from '@/store'
import { showNotification } from '@/store/notificationsSlice'
import { OVERVIEW_EVENTS, trackEvent } from '@/services/analytics'

/** The shared Gully chain switcher, served from this host as a byte-identical copy of gully-ops sites/_shared/gc-chain-switcher. */
export const SWITCHER_SRC = '/assets/gc-chain-switcher.js'
/**
 * Version of that copy (gully-ops sites/_shared/gc-chain-switcher, main c48ae8aa). 1.0.4 adds property setters (React 19);
 * 1.0.6 falls back to a bundled chain list when the manifest cannot be loaded, and to letter marks for broken icons.
 */
export const SWITCHER_VERSION = '1.0.6'
/** This host's copies of the kit chain icons (public/assets/chains, byte-identical to gully-ops sites/gullycore.xyz/chains). */
export const SWITCHER_ICON_BASE = '/assets/chains/'
export const SWITCHER_SURFACE = 'multisig'

/** Where the browser can ask this chain's transaction service whether it is up (same host for Gully's own stacks). */
export const healthUrl = (transactionService: string | undefined, origin: string): string | undefined => {
  if (!transactionService) return undefined
  const m = transactionService.match(/^https?:\/\/nginx(?::\d+)?(\/[^?#]*)$/)
  if (m) return `${origin}${m[1].replace(/\/$/, '')}/api/v1/about/`
  if (/^https:\/\//.test(transactionService)) return `${transactionService.replace(/\/$/, '')}/api/v1/about/`
  return undefined
}

/** The Gully Core manifest: the chain list of every Gully switcher (the kit's own default source). */
export const MANIFEST_URL = 'https://gullycore.xyz/manifest.json'
/** id of the inline JSON the switcher reads its chains from (the manifest without the hidden test networks). */
export const SHOWN_MANIFEST_ID = 'gully-chains-shown'

export type ManifestChain = { chainId: number | string; kind?: string; surfaces?: Record<string, unknown> } & Record<
  string,
  unknown
>

/**
 * The manifest chains the switcher may list. Gully Multisig shows mainnet chains (owner rule 2026-12-01); a test network
 * is listed only when "Show test networks" is on, or when it is the chain the address bar names (a direct link to a
 * multisig there keeps working). The kit file stays byte-identical: it is handed a shorter list, nothing in it changes.
 */
export const shownManifestChains = (
  chains: ManifestChain[],
  showTestNetworks: boolean,
  urlChainId?: string,
): ManifestChain[] =>
  chains.filter((c) => c.kind === 'mainnet' || showTestNetworks || (!!urlChainId && String(c.chainId) === urlChainId))

/** The app's own chains (Gully-run transaction services) in manifest shape: the list when the manifest cannot be read. */
export const manifestFromConfigs = (configs: Chain[]): ManifestChain[] =>
  configs
    .filter((c) => !/api\.safe\.global/.test(c.transactionService || ''))
    .map((c) => {
      let explorer = ''
      try {
        explorer = new URL(c.blockExplorerUriTemplate?.address || '').origin
      } catch {
        // no explorer link in the row
      }
      return {
        chainId: Number(c.chainId),
        key: c.shortName,
        name: c.chainName,
        kind: c.isTestnet ? 'testnet' : 'mainnet',
        status: 'live',
        native: c.nativeCurrency?.symbol,
        rpc: c.publicRpcUri?.value,
        explorer,
        icon: c.chainLogoUri || undefined,
        surfaces: { multisig: true },
      }
    })

/** Reads the manifest once per page; an empty list means it could not be read (the caller falls back to its own chains). */
let manifestLoad: Promise<ManifestChain[]> | null = null
export const loadManifestChains = (): Promise<ManifestChain[]> => {
  if (!manifestLoad) {
    manifestLoad = fetch(MANIFEST_URL, { credentials: 'omit', cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((m: { chains?: ManifestChain[] }) => (Array.isArray(m?.chains) ? m.chains : []))
      .catch(() => [])
  }
  return manifestLoad
}

let loading: Promise<void> | null = null
/** Loads the module once per page (it defines the custom element). */
export const loadSwitcher = (doc: Document = document): Promise<void> => {
  if (loading) return loading
  loading = new Promise<void>((resolve) => {
    if (customElements.get('gc-chain-switcher')) return resolve()
    const s = doc.createElement('script')
    s.type = 'module'
    s.src = SWITCHER_SRC
    s.onload = () => resolve()
    s.onerror = () => resolve() // the header still has the fallback text below
    doc.head.appendChild(s)
  })
  return loading
}

type ChainChange = CustomEvent<{ chainId: string | number }>

/**
 * Gully Multisig header: the ONE Gully chain switcher (<gc-chain-switcher>, owner spec of 2026-11-09, identical on every
 * Gully surface), mounted with surface="multisig" so the Gully Core manifest decides which chains show (Anubis, Gully
 * Chain testnet, Elysium as Coming until its record flips) and in mode="event": the component only tells us the pick,
 * the Safe app's own chain config stays the source for routing (the same links as before, deep links keep working).
 * The health dot reads the chain's RPC plus this chain's transaction service (`health`), and the toast is ours.
 * The chain list is the manifest's with the test networks taken out unless "Show test networks" is on (see
 * shownManifestChains): it is written into an inline JSON block the switcher reads (`manifest="#gully-chains-shown"`),
 * and the element is mounted again when that list changes, because it reads its manifest once, when it connects.
 */
const GullyChainSwitcher = (): ReactElement => {
  const host = useRef<HTMLElement | null>(null)
  const { configs } = useChains()
  const chainId = useChainId()
  const current = useCurrentChain()
  const router = useRouter()
  const safeAddress = useSafeAddress()
  const { currentSafeApp } = useSafeApps()
  const isDark = useDarkMode()
  const dispatch = useAppDispatch()
  const showTestNetworks = useShowTestNetworks()
  const urlChainId = useUrlChainId()
  const [manifest, setManifest] = useState<ManifestChain[] | null>(null)
  const [applied, setApplied] = useState('')

  const health = useMemo(
    () => healthUrl(current?.transactionService, typeof location === 'undefined' ? '' : location.origin),
    [current?.transactionService],
  )

  useEffect(() => {
    loadSwitcher()
    let alive = true
    loadManifestChains().then((chains) => alive && setManifest(chains))
    return () => {
      alive = false
    }
  }, [])

  // the list the switcher is given: the manifest's (the app's own chains when it cannot be read), test networks hidden
  const shown = useMemo(() => {
    if (!manifest) return ''
    const source = manifest.length ? manifest : manifestFromConfigs(configs)
    const list = shownManifestChains(source, showTestNetworks, urlChainId)
    // a list with no chain for this surface would make the kit fall back to its bundled chains: wait instead
    return list.some((c) => c.surfaces?.[SWITCHER_SURFACE]) ? JSON.stringify({ chains: list }) : ''
  }, [manifest, configs, showTestNetworks, urlChainId])

  useEffect(() => {
    if (!shown) return
    let el = document.getElementById(SHOWN_MANIFEST_ID)
    if (!el) {
      el = document.createElement('script')
      el.setAttribute('type', 'application/json')
      el.id = SHOWN_MANIFEST_ID
      document.head.appendChild(el)
    }
    el.textContent = shown
    setApplied(shown)
  }, [shown])

  useEffect(() => {
    const el = host.current
    if (!el) return
    const onChange = (e: Event) => {
      const id = String((e as ChainChange).detail?.chainId ?? '')
      const chain = configs.find((c) => c.chainId === id)
      if (!chain) return
      trackEvent({ ...OVERVIEW_EVENTS.SWITCH_NETWORK, label: id })
      if (id !== chainId) {
        router.push(getNetworkLink(router, safeAddress, chain, currentSafeApp))
        dispatch(
          showNotification({ variant: 'info', groupKey: 'chain-switch', message: `Switched to ${chain.chainName}.` }),
        )
      }
    }
    el.addEventListener('gc-chain-change', onChange)
    return () => el.removeEventListener('gc-chain-change', onChange)
  }, [configs, chainId, router, safeAddress, currentSafeApp, dispatch, applied])

  // until the list is in the page there is nothing to mount: the switcher would fall back to its bundled list, which
  // names every chain
  if (!applied || applied !== shown) {
    return createElement('span', {
      'aria-busy': 'true',
      'aria-label': 'Network: loading',
      'data-testid': 'gully-chain-loading',
      style: { display: 'inline-block', width: 44, height: 44 },
    })
  }

  // a custom element: attributes are strings; React sets them as attributes on unknown tags
  return createElement('gc-chain-switcher', {
    key: applied,
    ref: host,
    surface: SWITCHER_SURFACE,
    mode: 'event',
    manifest: `#${SHOWN_MANIFEST_ID}`,
    current: chainId,
    theme: isDark ? 'dark' : 'light',
    'compact-below': '480',
    'icon-base': SWITCHER_ICON_BASE,
    ...(health ? { health } : {}),
    'data-testid': 'gully-chain-trigger',
    'aria-label': `Network: ${current?.chainName ?? 'loading'}`,
  })
}

export default GullyChainSwitcher

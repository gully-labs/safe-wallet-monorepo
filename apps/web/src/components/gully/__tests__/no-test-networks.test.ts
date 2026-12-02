import { readFileSync } from 'fs'
import { join } from 'path'
import type { Chain } from '@safe-global/store/gateway/AUTO_GENERATED/chains'
import { isChainShown } from '@/hooks/useVisibleChains'
import {
  manifestFromConfigs,
  shownManifestChains,
  SHOWN_MANIFEST_ID,
  type ManifestChain,
} from '@/components/common/GullyChainSwitcher'
import { descriptionText } from '@/components/common/MetaTags'
import { initialState, selectShowTestNetworks, setShowTestNetworks, settingsSlice } from '@/store/settingsSlice'
import type { RootState } from '@/store'

// Owner rule 2026-12-01 ("take testnet off our production sites") and decision 2026-12-02 for Gully Multisig: the app
// keeps SERVING Gully Chain Testnet multisigs, but test networks are hidden unless "Show test networks" is on: not in
// the network switcher or any chain picker, no numbers, no copy. A direct link to a multisig on the test network still
// opens it. These checks fail when a merge brings the test network back into the default lists or the public copy.
const web = join(__dirname, '..', '..', '..', '..')
const read = (p: string) => readFileSync(join(web, p), 'utf8')

const TESTNET = '485590'
const chain = (chainId: string, isTestnet: boolean) => ({ chainId, isTestnet })

describe('Show test networks: off by default, saved with the other settings', () => {
  it('is off until switched on', () => {
    expect(initialState.showTestNetworks).toBe(false)
    const state = (settings: typeof initialState) => ({ [settingsSlice.name]: settings } as unknown as RootState)
    expect(selectShowTestNetworks(state(initialState))).toBe(false)
    // a browser that saved its settings before the switch existed
    expect(selectShowTestNetworks(state({ ...initialState, showTestNetworks: undefined }))).toBe(false)
    const on = settingsSlice.reducer(initialState, setShowTestNetworks(true))
    expect(selectShowTestNetworks(state(on))).toBe(true)
  })

  it('a test network is listed only with the switch on, or when the address bar names it', () => {
    expect(isChainShown(chain('99901', false), false)).toBe(true)
    expect(isChainShown(chain(TESTNET, true), false)).toBe(false)
    expect(isChainShown(chain(TESTNET, true), true)).toBe(true)
    // a direct link to a multisig on the test network: that chain is listed, so the multisig opens and works
    expect(isChainShown(chain(TESTNET, true), false, TESTNET)).toBe(true)
    expect(isChainShown(chain(TESTNET, true), false, '99901')).toBe(false)
  })

  it('every list and picker goes through the same rule', () => {
    for (const f of [
      'src/components/common/NetworkSelector/index.tsx',
      'src/components/common/NetworkSelector/NetworkMultiSelectorInput.tsx',
      'src/components/common/NetworkInput/index.tsx',
      'src/features/multichain/components/CreateSafeOnNewChain/index.tsx',
      'src/hooks/safes/useAllSafes.ts',
      'src/components/common/GullyChainSwitcher/index.tsx',
    ]) {
      expect(read(f)).toMatch(/useIsChainShown|useVisibleChains|useShowTestNetworks/)
    }
    // the wallet's own network does not pull the app onto a hidden test network
    expect(read('src/hooks/useChainId.ts')).toContain('(showTestNetworks || !isTestnet)')
    // the switch is in Settings and at the end of the network list
    expect(read('src/pages/settings/appearance.tsx')).toContain('<TestNetworksSwitch />')
    expect(read('src/components/common/NetworkSelector/index.tsx')).toContain('<TestNetworksSwitch dense />')
    expect(read('src/components/common/TestNetworksSwitch/index.tsx')).toContain("'Show test networks'")
  })

  it('the default chain is a mainnet', () => {
    const env = read('.env.gully')
    expect(env).toMatch(/^NEXT_PUBLIC_IS_PRODUCTION=true$/m)
    expect(env).toMatch(/^NEXT_PUBLIC_DEFAULT_MAINNET_CHAIN_ID=99901$/m)
  })
})

describe('the header chain switcher lists the manifest without the hidden test networks', () => {
  const manifest: ManifestChain[] = [
    { chainId: 6714, kind: 'mainnet', surfaces: { multisig: true } },
    { chainId: 485590, kind: 'testnet', surfaces: { multisig: true } },
    { chainId: 99901, kind: 'mainnet', surfaces: { multisig: true } },
  ]

  it('mainnets only by default, everything with the switch on, the linked test network when the address bar names it', () => {
    expect(shownManifestChains(manifest, false).map((c) => c.chainId)).toEqual([6714, 99901])
    expect(shownManifestChains(manifest, true).map((c) => c.chainId)).toEqual([6714, 485590, 99901])
    expect(shownManifestChains(manifest, false, TESTNET).map((c) => c.chainId)).toEqual([6714, 485590, 99901])
    expect(shownManifestChains(manifest, false, '6714').map((c) => c.chainId)).toEqual([6714, 99901])
    // a chain with no kind is not known to be a mainnet
    expect(shownManifestChains([{ chainId: 1 }], false)).toEqual([])
  })

  it('falls back to the app’s own Gully-run chains in manifest shape', () => {
    const configs = [
      {
        chainId: '99901',
        chainName: 'Kinetiq Elysium',
        shortName: 'elysium',
        isTestnet: false,
        transactionService: 'http://nginx:8000/txs-99901',
        nativeCurrency: { symbol: 'HYPE' },
        publicRpcUri: { value: 'https://rpc.example/99901' },
        blockExplorerUriTemplate: { address: 'https://elysium.kinetiq.xyz/explorer/address/{{address}}' },
        chainLogoUri: '/cfg/media/chains/99901/chain_logo.png',
      },
      {
        chainId: TESTNET,
        chainName: 'Gully Chain Testnet',
        shortName: 'gully-test',
        isTestnet: true,
        transactionService: 'http://nginx:8000/txs',
        nativeCurrency: { symbol: 'ETH' },
      },
      {
        chainId: '8453',
        chainName: 'Base',
        shortName: 'base',
        transactionService: 'https://api.safe.global/tx-service/base',
      },
    ] as unknown as Chain[]
    const m = manifestFromConfigs(configs)
    expect(m.map((c) => [c.chainId, c.kind])).toEqual([
      [99901, 'mainnet'],
      [485590, 'testnet'],
    ])
    expect(m[0]).toMatchObject({ name: 'Kinetiq Elysium', native: 'HYPE', explorer: 'https://elysium.kinetiq.xyz' })
    expect(m[0].surfaces).toEqual({ multisig: true })
    expect(shownManifestChains(m, false).map((c) => c.chainId)).toEqual([99901])
  })

  it('hands the list to the byte-identical kit as an inline manifest and mounts it again when the list changes', () => {
    const w = read('src/components/common/GullyChainSwitcher/index.tsx')
    expect(SHOWN_MANIFEST_ID).toBe('gully-chains-shown')
    expect(w).toContain('manifest: `#${SHOWN_MANIFEST_ID}`')
    expect(w).toContain('key: applied')
    expect(w).toContain("el.setAttribute('type', 'application/json')")
    // never mounted without its list: the kit would fall back to its bundled chains, which name the test network
    expect(w).toContain('if (!applied || applied !== shown)')
  })
})

describe('public copy names mainnet chains only', () => {
  const TESTNET_COPY = /test ?net|485590|test ETH|test funds|faucet/i

  it('the page description, the welcome page and its live card', () => {
    expect(descriptionText).not.toMatch(TESTNET_COPY)
    expect(descriptionText).toContain('Kinetiq Elysium, Robinhood Chain and Anubis Network')
    const landing = read('src/components/gully/landing/GullyLanding.tsx')
    // code comments may say what is left out; what a visitor reads may not
    const copy = landing.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    expect(copy).not.toMatch(TESTNET_COPY)
    expect(copy).not.toContain('useGullySafeStats')
    expect(copy.match(/Coming soon/g)?.length).toBe(2)
    const hero = read('src/components/gully/landing/HeroLive.tsx')
    expect(hero).toContain('.filter((c) => !c.testnet)')
    expect(hero).not.toContain('test funds')
  })
})

import { useMemo } from 'react'
import type { Chain } from '@safe-global/store/gateway/AUTO_GENERATED/chains'
import { useAppSelector } from '@/store'
import { selectShowTestNetworks } from '@/store/settingsSlice'
import useChains from './useChains'
import { useUrlChainId } from './useChainId'

/**
 * Gully Multisig is a real-money product: it shows mainnet chains (owner rule 2026-12-01). The test network is still
 * served, but it is hidden unless "Show test networks" is switched on (Settings, Appearance, or the switch at the end
 * of a network list; saved in this browser, off by default). A link that names a multisig on a test network still
 * opens it: the chain in the address bar is always listed, so that multisig works as before.
 */
export const isChainShown = (
  chain: Pick<Chain, 'chainId' | 'isTestnet'>,
  showTestNetworks: boolean,
  urlChainId?: string,
): boolean => !chain.isTestnet || showTestNetworks || chain.chainId === urlChainId

export const useShowTestNetworks = (): boolean => useAppSelector(selectShowTestNetworks)

/** `isChainShown` bound to the saved switch and the chain the address bar names. */
export const useIsChainShown = (): ((chain: Pick<Chain, 'chainId' | 'isTestnet'>) => boolean) => {
  const show = useShowTestNetworks()
  const urlChainId = useUrlChainId()
  return useMemo(() => (chain) => isChainShown(chain, show, urlChainId), [show, urlChainId])
}

/** The chains a list, a picker or a total may show. Lookups by chain id keep using `useChains` / `useChain`. */
const useVisibleChains = (): Chain[] => {
  const { configs } = useChains()
  const shown = useIsChainShown()
  return useMemo(() => configs.filter(shown), [configs, shown])
}

export default useVisibleChains

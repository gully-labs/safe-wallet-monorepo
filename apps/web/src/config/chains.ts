import { networks } from '@safe-global/protocol-kit/dist/src/utils/eip-3770/config'

/**
 * A static shortName<->chainId dictionary
 * E.g.:
 *
 * {
 *   eth: '1',
 *   gor: '5',
 *   ...
 * }
 */
type Chains = Record<string, string>

/**
 * Gully Multisig: the short names of our chains (Gully Config Service `shortName`). They are not in protocol-kit's
 * EIP-3770 list, so until the config service answered, a `?safe=anubis:0x…` URL resolved no chain, useChainId fell back
 * to the default chain (Kinetiq Elysium) and the Safe was fetched on the wrong chain: a 404 from our own gateway on the
 * first load of every page of a Safe that is not on Elysium (apps gate 2026-12-05).
 */
export const GULLY_SHORT_NAMES: Chains = {
  'gully-test': '485590',
  elysium: '99901',
  anubis: '6714',
  robinhood: '4663',
}

const chains = networks.reduce<Chains>(
  (result, { shortName, chainId }) => {
    result[shortName] ??= chainId.toString()
    return result
  },
  { ...GULLY_SHORT_NAMES },
)

export default chains

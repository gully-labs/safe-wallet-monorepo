import chains, { GULLY_SHORT_NAMES } from '@/config/chains'
import gullyChains from '@/config/gully-chains.json'

// Gully: a Safe URL like `?safe=anubis:0x…` must resolve its chain from the static map before the config service has
// answered; otherwise useChainId falls back to the default chain and the Safe is fetched on Elysium (404 on the first
// load of every non-Elysium Safe page).
describe('static short names', () => {
  it('maps every Gully chain short name to its chain id', () => {
    expect(chains['gully-test']).toBe('485590')
    expect(chains.elysium).toBe('99901')
    expect(chains.anubis).toBe('6714')
    expect(chains.robinhood).toBe('4663')
  })

  it('a Gully short name always wins over protocol-kit', () => {
    for (const [name, id] of Object.entries(GULLY_SHORT_NAMES)) expect(chains[name]).toBe(id)
  })

  it('every chain in gully-chains.json has a static short name', () => {
    const ids = new Set(Object.values(GULLY_SHORT_NAMES))
    for (const c of gullyChains.chains) expect(ids.has(c.chainId)).toBe(true)
  })

  it('keeps the protocol-kit names (base, bnb)', () => {
    expect(chains.base).toBe('8453')
    expect(chains.bnb).toBe('56')
  })
})

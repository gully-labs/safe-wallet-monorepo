import { useMemo, type ReactElement } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import { AppRoutes } from '@/config/routes'
import { Icon, type IconName } from './icons'
import HeroLive from './HeroLive'
import Footer from '@/components/common/Footer'
import css from './styles.module.css'
import { GULLY_PRIVACY_URL, GULLY_TERMS_URL } from '@/config/gully'

/**
 * Gully Multisig landing (/welcome): marketing copy, the connect card and the live numbers of the mainnet chains
 * (HeroLive). Mainnet only (owner rule 2026-12-01): the copy names Kinetiq Elysium (99901),
 * Robinhood Chain (4663) and Anubis Network (6714); what is not on a mainnet yet (passkey signers, the 4337 module and
 * gas sponsorship) reads "Coming soon" with no number. The test network the app also serves is named nowhere here.
 */

const DOCS_SAFE = 'https://docs.gullychain.xyz/safe/'
const EXT = { target: '_blank', rel: 'noopener noreferrer' } as const

const BENEFITS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'users',
    title: 'Multi-signature by design',
    text: 'Add owners and pick a threshold, like 2 of 3. No single lost key or rogue signer can move the funds.',
  },
  {
    icon: 'keyRound',
    title: 'Passkey signers',
    text: 'Coming soon: a device passkey as an owner of a multisig, through the Safe WebAuthn signer contracts.',
  },
  {
    icon: 'fuel',
    title: 'Gas sponsorship',
    text: "Coming soon: Safe's ERC-4337 module and a paymaster, so apps can pay their users' gas.",
  },
  {
    icon: 'shieldCheck',
    title: 'Unmodified Safe 1.4.1 contracts',
    text: 'The unmodified Safe 1.4.1 contracts: at the canonical addresses on Anubis Network and Robinhood Chain, at the Gully deterministic deployment on Kinetiq Elysium, source-verified on verify.gullychain.xyz.',
  },
]

const FAQ = [
  {
    q: 'What is Gully Multisig?',
    a: "Gully Multisig is Gully Labs' build of Safe{Wallet}: a multi-signature smart account where a set of owners shares control and a transaction needs a threshold of their signatures. It is run by Gully Labs, not by Safe.",
  },
  {
    q: 'Which networks does it serve?',
    a: 'Kinetiq Elysium (chain id 99901), Robinhood Chain (chain id 4663) and Anubis Network (chain id 6714). On Anubis Network the native coin gasDAI pays gas only and cannot be sent: a multisig there holds and moves ERC-20 tokens. On Kinetiq Elysium HYPE is the gas coin and can be sent like any native coin.',
  },
  {
    q: 'Are the contracts the official Safe contracts?',
    a: 'Yes. They are the unmodified Safe 1.4.1 contracts. On Anubis Network and Robinhood Chain they are at the canonical addresses; on Kinetiq Elysium they were deployed through a deterministic deployer, creation code checked against the published artifacts. The addresses are listed in the Gully Chain docs.',
  },
  {
    q: 'What does it cost?',
    a: 'Gully Multisig is free. Creating a multisig and executing transactions cost gas on the chain you use: HYPE on Kinetiq Elysium, ETH on Robinhood Chain, gasDAI on Anubis Network.',
  },
  {
    q: 'Can I watch a multisig without owning it?',
    a: 'Yes. Use "Watch any account" with a multisig address to follow its balances and transactions read-only.',
  },
]

const GullyLanding = (): ReactElement => {
  const jsonLd = useMemo(
    () =>
      JSON.stringify([
        {
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: 'Gully Multisig',
          applicationCategory: 'FinanceApplication',
          operatingSystem: 'Web',
          url: 'https://gullymultisig.xyz/welcome',
          description:
            'Multi-signature smart accounts on Kinetiq Elysium, Robinhood Chain and Anubis Network, on the unmodified Safe 1.4.1 contracts.',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          publisher: { '@type': 'Organization', name: 'Gully Labs', url: 'https://gullylabs.xyz' },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQ.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
      ]),
    [],
  )

  return (
    <div className={css.page}>
      <Head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      </Head>
      {/* the header is the app's own (PageLayout): the same links, order and primary button as the product landing */}

      <main>
        <section className={css.hero}>
          <div className={css.heroCopy}>
            <p className={css.eyebrow}>Kinetiq Elysium · Robinhood Chain · Anubis Network · Safe 1.4.1</p>
            <h1 className={css.h1}>
              Shared wallets, <span className={css.grad}>many signers</span>
            </h1>
            <p className={css.lead}>
              Owners propose, a threshold signs, the multisig executes. The unmodified Safe 1.4.1 contracts.
            </p>
            {/* one primary action at full brand contrast; the wallet is asked for on the next screen, at the action */}
            <div id="get-started" className={css.ctaRow}>
              <Link href={AppRoutes.newSafe.create} className={css.btnPrimary} data-testid="hero-create">
                Create a multisig
              </Link>
              <Link href={AppRoutes.newSafe.load} className={css.textLink} data-testid="hero-open">
                Open an existing one
              </Link>
            </div>
            <div className={css.heroNotes}>
              <p className={css.loginHint}>
                On Anubis Network gasDAI pays gas only; tokens are ERC-20.{' '}
                <a href={DOCS_SAFE} {...EXT}>
                  Read the docs
                </a>
              </p>
              <p className={css.loginHint} style={{ paddingTop: 0 }} data-testid="gully-legal-consent">
                By continuing you agree to the{' '}
                <a href={GULLY_TERMS_URL} {...EXT}>
                  Gully Chain Terms
                </a>{' '}
                and{' '}
                <a href={GULLY_PRIVACY_URL} {...EXT}>
                  Privacy Policy
                </a>
                .
              </p>
            </div>
          </div>
          <div className={css.heroArt}>
            <HeroLive />
          </div>
        </section>

        <section className={css.section} aria-labelledby="why-title">
          <div className={css.sectionHead}>
            <p className={css.eyebrow}>Why Gully Multisig</p>
            <h2 id="why-title" className={css.h2}>
              Shared custody without the trust fall
            </h2>
          </div>
          <div className={css.cards}>
            {BENEFITS.map((b) => (
              <div key={b.title} className={css.card}>
                <span className={css.cardIcon}>
                  <Icon name={b.icon} size={22} />
                </span>
                <h3 className={css.cardTitle}>{b.title}</h3>
                <p className={css.cardText}>{b.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={css.section} aria-labelledby="faq-title">
          <div className={css.sectionHead}>
            <p className={css.eyebrow}>FAQ</p>
            <h2 id="faq-title" className={css.h2}>
              Questions, answered
            </h2>
          </div>
          <div className={css.faq}>
            {FAQ.map((f) => (
              <details key={f.q} className={css.faqItem}>
                <summary>
                  <span>{f.q}</span>
                  <Icon name="chevronDown" size={18} className={css.chev} />
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <Footer forceShow versionIcon={false} helpCenter={false} preferences={false} className={css.footer} />
    </div>
  )
}

export default GullyLanding

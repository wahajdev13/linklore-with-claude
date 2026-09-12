import Navbar from '../components/Navbar';
import SiteFooter from '../components/SiteFooter';
import Atmosphere from '../components/fx/Atmosphere';
import RevealText from '../components/fx/RevealText';
import Scene from '../components/fx/Scene';

export default function PrivacyPolicyPage() {
  return (
    <div className="relative text-white bg-black min-h-[100svh]">
      <Navbar />

      <Scene
        air={{ density: 0.6, hue: 310, speed: 0.5, link: 0.2, glow: 0.8, sway: 0.3 }}
        className="relative isolate overflow-hidden pt-[calc(var(--nav-h)+4rem)] pb-16"
      >
        <Atmosphere
          vignette
          orbs={[
            {
              size: 500,
              top: '-10%',
              left: '40%',
              color: 'rgba(236,72,153,0.15)',
              duration: 30,
            },
          ]}
        />

        <div className="relative mx-auto max-w-[800px] px-6 xl:px-10 z-10">
          <header className="text-center mb-16">
            <p className="type-micro text-pink-300/80 mb-4" data-reveal="rise">
              Our Commitment
            </p>
            <RevealText
              as="h1"
              className="type-mega text-white"
              delay={120}
              lines={[
                'Privacy',
                <span key="b" className="ink-gradient">
                  Policy
                </span>,
              ]}
            />
            <p
              className="mt-8 text-[1.0625rem] leading-8 text-white/50"
              data-reveal="rise"
              style={{ '--reveal-delay': '420ms' }}
            >
              Simple, transparent, and human. Here is how we handle your data and protect your memories.
            </p>
          </header>

          <div
            className="space-y-12 text-[1.0625rem] leading-8 text-white/70"
            data-reveal="rise"
            style={{ '--reveal-delay': '520ms' }}
          >
            <section>
              <h2 className="text-2xl text-white mb-4 type-editorial">Our Promise to You</h2>
              <p>
                At LinkLore, we believe your memories and personal moments are exactly that—yours. 
                We are in the business of creating beautiful digital gifts, not selling your data. 
                This policy explains in plain English what we collect, why we need it, and how we protect it.
              </p>
            </section>

            <section>
              <h2 className="text-2xl text-white mb-4 type-editorial">What We Collect & Why</h2>
              <ul className="space-y-4">
                <li className="flex gap-3">
                  <span className="text-pink-400 mt-1.5">•</span>
                  <div>
                    <strong className="text-white/90">Your Basics:</strong> We ask for your name and email so we can send you your order confirmations, updates, and the final magic link to your digital gift.
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="text-pink-400 mt-1.5">•</span>
                  <div>
                    <strong className="text-white/90">The Content:</strong> The photos, messages, and memories you upload are used strictly to build your custom template. We don't use them for anything else.
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="text-pink-400 mt-1.5">•</span>
                  <div>
                    <strong className="text-white/90">Payment Details:</strong> We use secure, industry-standard payment processors. We never see or store your full credit card number.
                  </div>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl text-white mb-4 type-editorial">How We Share Your Information</h2>
              <p>
                We don't. We will never sell, rent, or trade your personal information to third parties for marketing purposes. 
                The only time we share data is with trusted services that help us run our website (like our secure hosting or payment gateway)—and they are bound by strict confidentiality agreements.
              </p>
            </section>

            <section>
              <h2 className="text-2xl text-white mb-4 type-editorial">Your Rights & Control</h2>
              <p>
                You have the right to access, update, or ask us to delete your personal information at any time. 
                If you ever want us to wipe your digital gift or any associated data from our servers, just drop us a message and we'll take care of it immediately.
              </p>
            </section>

            <section>
              <h2 className="text-2xl text-white mb-4 type-editorial">Get In Touch</h2>
              <p>
                Privacy policies shouldn't be confusing. If you have any questions about how we handle your data, please don't hesitate to reach out to us on <a href="https://wa.me/923012895948" className="text-pink-400 hover:text-pink-300 transition-colors">WhatsApp</a> or via Instagram <a href="https://www.instagram.com/wahajdev13/" className="text-pink-400 hover:text-pink-300 transition-colors">@wahajdev13</a>.
              </p>
            </section>

            <div className="pt-8 mt-16 border-t border-white/10 text-sm text-white/30 text-center">
              Last updated: {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </div>
          </div>
        </div>
      </Scene>

      <SiteFooter />
    </div>
  );
}

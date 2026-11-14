import HeroSection from './hero-section'
import FeaturesFive from './five'
import FeaturesSix from './six'
import Content from './two'
import Stats from './two-2'
import Pricing from './two-3'
import Integrations from './one'
import CallToAction from './two-4'
import Footer from './two-5'

export default function DuskLandingPage() {
    return (
        <>
            <HeroSection />
            <FeaturesFive />
            <Content />
            <Integrations />
            <FeaturesSix />
            <Stats />
            <Pricing />
            <CallToAction />
            <Footer />
        </>
    )
}

export { DuskLandingPage }

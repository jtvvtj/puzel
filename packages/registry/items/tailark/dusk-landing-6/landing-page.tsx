import HeroSection from './hero-section'
import FeaturesFour from './four'
import FeaturesFive from './five'
import Content from './two'
import Stats from './two-2'
import Pricing from './two-3'
import Team from './two-4'
import CallToAction from './two-5'
import Footer from './two-6'

export default function DuskLandingPage() {
    return (
        <>
            <HeroSection />
            <FeaturesFour />
            <FeaturesFive />
            <Content />
            <Pricing />
            <Stats />
            <Team />
            <CallToAction />
            <Footer />
        </>
    )
}

export { DuskLandingPage }

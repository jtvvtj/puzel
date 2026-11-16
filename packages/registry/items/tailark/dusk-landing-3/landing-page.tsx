import HeroSection from './hero-section'
import FeaturesFive from './five'
import FeaturesSix from './six'
import Content from './three'
import Stats from './one'
import Pricing from './one-2'
import Team from './one-3'
import CallToAction from './one-4'
import Footer from './one-5'

export default function DuskLandingPage() {
    return (
        <>
            <HeroSection />
            <FeaturesFive />
            <FeaturesSix />
            <Content />
            <Stats />
            <Team />
            <Pricing />
            <CallToAction />
            <Footer />
        </>
    )
}

export { DuskLandingPage }

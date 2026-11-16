import HeroSection from './hero-section'
import FeaturesThree from './three'
import FeaturesFour from './four'
import Content from './two'
import Stats from './two-2'
import Pricing from './two-3'
import FAQs from './one'
import CallToAction from './two-4'
import Footer from './two-5'

export default function DuskLandingPage() {
    return (
        <>
            <HeroSection />
            <FeaturesThree />
            <Content />
            <FeaturesFour />
            <Stats />
            <Pricing />
            <FAQs />
            <CallToAction />
            <Footer />
        </>
    )
}

export { DuskLandingPage }

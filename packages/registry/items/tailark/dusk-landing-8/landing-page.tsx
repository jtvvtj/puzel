import HeroSection from './eight'
import FeaturesThree from './three'
import FeaturesFive from './five'
import FeaturesFour from './four'
import Content from './two'
import Stats from './two-2'
import Pricing from './two-3'
import LogoCloud from './three-2'
import CallToAction from './two-4'
import Footer from './two-5'
import Testimonials from './one'
import FAQs from './one-2'

export default function DuskLandingPage() {
    return (
        <>
            <HeroSection />
            <LogoCloud />
            <FeaturesFour />
            <FeaturesFive />
            <Content />
            <FeaturesThree />
            <Stats />
            <Pricing />
            <FAQs />
            <Testimonials />
            <CallToAction />
            <Footer />
        </>
    )
}

export { DuskLandingPage }

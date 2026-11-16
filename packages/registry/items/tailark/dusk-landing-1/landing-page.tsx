import HeroSection from './hero-section'
import FeaturesOne from './one'
import FeaturesTwo from './two'
import Stats from './one-2'
import Pricing from './one-3'
import Testimonials from './one-4'
import CallToAction from './one-5'
import Footer from './one-6'

export default function DuskLandingPage() {
    return (
        <>
            <HeroSection />
            <FeaturesOne />
            <Stats />
            <FeaturesTwo />
            <Pricing />
            <Testimonials />
            <CallToAction />
            <Footer />
        </>
    )
}

export { DuskLandingPage }

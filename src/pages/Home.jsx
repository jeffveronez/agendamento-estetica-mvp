import About from '../components/About'
import BookingSection from '../components/booking/BookingSection'
import CallToAction from '../components/CallToAction'
import Footer from '../components/Footer'
import Header from '../components/Header'
import Hero from '../components/Hero'
import HowItWorks from '../components/HowItWorks'
import Services from '../components/Services'

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Services />
        <HowItWorks />
        <About />
        <CallToAction />
        <BookingSection />
      </main>
      <Footer />
    </>
  )
}

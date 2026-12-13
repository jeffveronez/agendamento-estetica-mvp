import { useEffect, useState } from 'react'
import About from '../components/About'
import BookingSection from '../components/booking/BookingSection'
import CallToAction from '../components/CallToAction'
import Footer from '../components/Footer'
import Header from '../components/Header'
import Hero from '../components/Hero'
import HowItWorks from '../components/HowItWorks'
import Services from '../components/Services'

export default function Home() {
  const [preselectedServiceId, setPreselectedServiceId] = useState('')

  useEffect(() => {
    if (!preselectedServiceId) return undefined

    const frame = requestAnimationFrame(() => {
      document.getElementById('agendar')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    })

    return () => cancelAnimationFrame(frame)
  }, [preselectedServiceId])

  return (
    <>
      <Header />
      <main>
        <Hero />
        <Services onSelectService={setPreselectedServiceId} />
        <HowItWorks />
        <About />
        <CallToAction />
        <BookingSection
          key={preselectedServiceId || 'booking'}
          preselectedServiceId={preselectedServiceId}
        />
      </main>
      <Footer />
    </>
  )
}

'use client'

import Image from 'next/image'
import { useState, useRef } from 'react'
import type { Variants } from 'framer-motion'
import type { Transition } from 'framer-motion'
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronDown,
  Compass,
  MapPin,
  Menu,
  Phone,
  Route,
  X,
} from 'lucide-react'
import { GOOGLE_MAPS_URL, SOCIAL_LINKS, TRIPADVISOR_URL } from '@/lib/social-links'
import { BlurText } from '@/components/ui/BlurText'
import { CountUp } from '@/components/ui/CountUp'
import { GradientText } from '@/components/ui/GradientText'
import { FacebookIcon, InstagramIcon, YoutubeIcon, TripAdvisorIcon } from '@/components/ui/social-icons'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { SeasonalFooterNote, SeasonalLogoHat } from '@/src/components/seasonal/SeasonalProvider'

/* ─── Constants ────────────────────────────────────────────────── */
const WHATSAPP = '94772783223'
const phone = '+94 77 278 3223'
const faqs: [string, string][] = [
  ['When is the best time to visit Udawalawe National Park?', 'Udawalawe National Park is rewarding year-round, making it perfect for your Udawalawe wildlife tour. The dry season from May to September often brings larger herds closer to the reservoir, while the green season (October to January) brings dramatic landscapes and migratory birds.'],
  ['How long is a safari at Udawalawe?', 'The typical Udawalawe safari duration is around four hours for a half day and up to ten hours for a full day safari Udawalawe. You can book a morning, afternoon, or full-day private jeep tour depending on your schedule. The park is open daily from 6:00 AM to 6:00 PM.'],
  ['Can you arrange hotel transfers to Udawalawe?', 'Yes, we provide hotel pickup Udawalawe and nearby areas. Whether you are coming from Ella, Mirissa, Galle, Colombo or anywhere else in Sri Lanka, we can help coordinate a comfortable private transfer directly to the park gate for your private safari.'],
  ['Is a Udawalawe safari suitable for children?', 'Absolutely. A Udawalawe safari for kids is a fantastic family experience. We tailor the pace and timing for families on our private tours, with patient naturalist-guided drives and plenty of space for children to enjoy the elephants and other wildlife safely from the jeep.'],
  ['Do you offer multi-day Sri Lanka round tours and custom itineraries?', 'Yes. Chaam Safari & Tours arranges private chauffeur-guided Sri Lanka round tours covering the Cultural Triangle, Hill Country (Kandy, Nuwara Eliya, Ella), Udawalawe and Yala safaris, and the South Coast. Every itinerary is tailored to your travel dates and pace.'],
  ['How do tour bookings and airport pickups work?', 'You can submit a booking request directly through our website form or message us on WhatsApp with your dates and group size. We coordinate private airport pickups from Colombo (BIA), inter-city transfers, jeep safaris, and multi-day tour logistics.'],
]

type BookingType = 'Udawalawe Safari' | 'Sri Lanka Round Tour' | 'Day Tour / Transfer'

const BOOKING_PACKAGES: Record<BookingType, string[]> = {
  'Udawalawe Safari': [
    'First light — Morning drive (~4 hrs)',
    'Golden hour — Afternoon drive (~4 hrs)',
    'Full day — All-day private safari (~10 hrs)',
    'Custom Udawalawe safari',
  ],
  'Sri Lanka Round Tour': [
    'Cultural & Hill Country (5–7 Days)',
    'Wildlife & South Coast (4–6 Days)',
    'Complete Island Loop (8–12 Days)',
    'Custom Sri Lanka Round Tour',
  ],
  'Day Tour / Transfer': [
    'Airport / Hotel Private Transfer',
    'Ella / Galle / Yala Day Excursion',
    'Custom Day Tour & Transfer',
  ],
}

const ROUND_TOURS = [
  {
    index: '01 · 5—7 DAYS',
    title: 'Cultural & Hill Country',
    route: 'Colombo / BIA → Sigiriya → Kandy → Ella → Udawalawe',
    description:
      'Ancient rock fortresses, misty tea country, scenic train transfers, and an unhurried Udawalawe elephant safari in one private itinerary.',
    packageValue: 'Cultural & Hill Country (5–7 Days)',
  },
  {
    index: '02 · 4—6 DAYS',
    title: 'Wildlife & South Coast',
    route: 'Udawalawe → Yala → Mirissa → Galle Fort',
    description:
      'Combine Udawalawe’s elephant herds and Yala’s leopard territory with whale watching, palm-lined beaches, and historic Galle Fort.',
    packageValue: 'Wildlife & South Coast (4–6 Days)',
  },
  {
    index: '03 · 8—12 DAYS',
    title: 'Complete Island Loop',
    route: 'Negombo → Cultural Triangle → Hill Country → Safaris → Coast',
    description:
      'A fully bespoke Sri Lanka round tour with a dedicated private vehicle, English-speaking chauffeur-guide, and handpicked stays.',
    packageValue: 'Complete Island Loop (8–12 Days)',
  },
]

/* ─── Typed transition presets ──────────────────────────────────── */
const SPRING_SMOOTH: Transition = { type: 'spring', stiffness: 60, damping: 20, mass: 1 }
const SPRING_SNAPPY: Transition = { type: 'spring', stiffness: 280, damping: 28, mass: 0.8 }
const SPRING_GENTLE: Transition = { type: 'spring', stiffness: 40, damping: 18, mass: 1.2 }
const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1]

/* ─── Module-scope Framer Motion variants (stable references) ────── */
const staggerContainer: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
}
const staggerItem: Variants = {
  hidden: { opacity: 0, y: 28, filter: 'blur(4px)' },
  visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: SPRING_SMOOTH },
}

/* ─── Hero Variants (Framer Motion — enhanced) ───────────────────── */
const heroStagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.15 } },
}
const heroEyebrow: Variants = {
  hidden: { opacity: 0, y: 16, filter: 'blur(6px)' },
  visible: {
    opacity: 1, y: 0, filter: 'blur(0px)',
    transition: { ...SPRING_SMOOTH, delay: 0.1 },
  },
}

/* ─── Hero H1 — word-grouped character animation ─────────────────────
   Characters animate individually BUT are wrapped per-word in a
   `display:inline-block; white-space:nowrap` span so the browser
   never breaks a word mid-character at a line boundary.              */
function HeroH1({ lines }: { lines: string[] }) {
  const charVariants: Variants = {
    hidden: { opacity: 0, y: 60, rotateX: -45, filter: 'blur(10px)' },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      rotateX: 0,
      filter: 'blur(0px)',
      transition: {
        type: 'spring',
        stiffness: 50,
        damping: 16,
        delay: 0.3 + i * 0.04,
      },
    }),
  }

  function renderLine(text: string, charOffset: number) {
    const words = text.split(' ')
    let charIndex = charOffset
    return words.map((word, wi) => {
      const chars = Array.from(word)
      const wordStart = charIndex
      charIndex += chars.length + 1 // +1 for the space
      return (
        <span
          key={wi}
          style={{ display: 'inline-block', whiteSpace: 'nowrap' }}
        >
          {chars.map((c, ci) => (
            <motion.span
              key={ci}
              custom={wordStart + ci}
              variants={charVariants}
              style={{ display: 'inline-block' }}
            >
              {c}
            </motion.span>
          ))}
          {/* Space after every word except last */}
          {wi < words.length - 1 && (
            <motion.span
              custom={wordStart + chars.length}
              variants={charVariants}
              style={{ display: 'inline-block' }}
            >
              {'\u00A0'}
            </motion.span>
          )}
        </span>
      )
    })
  }

  let cumulativeChars = 0
  return (
    <motion.h1
      initial="hidden"
      animate="visible"
      style={{ perspective: 800 }}
      aria-label={lines.join(' ')}
    >
      {lines.map((line, i) => {
        const offset = cumulativeChars
        cumulativeChars += Array.from(line).length + 1
        const isLast = i === lines.length - 1
        const Tag = isLast ? 'em' : 'span'
        return (
          <Tag key={i} style={{ display: 'block' }}>
            {renderLine(line, offset)}
          </Tag>
        )
      })}
    </motion.h1>
  )
}

/* ─── Section reveal (generic) ──────────────────────────────────── */
function SectionReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-80px 0px' })
  const reduced = useReducedMotion()

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={reduced ? false : { opacity: 0, y: 36, filter: 'blur(4px)' }}
      animate={inView ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
      transition={{ ...SPRING_SMOOTH, delay }}
    >
      {children}
    </motion.div>
  )
}

/* ─── Animated line (for timeline) ─────────────────────────────── */
function AnimatedLine({ inView }: { inView: boolean }) {
  return (
    <motion.div
      className="timeline-progress-line"
      initial={{ scaleX: 0 }}
      animate={inView ? { scaleX: 1 } : { scaleX: 0 }}
      transition={{ duration: 1.4, ease: EASE_OUT_EXPO, delay: 0.2 }}
      style={{ transformOrigin: 'left' }}
    />
  )
}

/* ─── WhatsApp CTA Button ───────────────────────────────────────── */
function WhatsAppButton({
  label = 'Plan your journey',
  text = 'Hello, I would like to plan a safari or round tour with Chaam Safari & Tours.',
}: {
  label?: string
  text?: string
}) {
  const message = encodeURIComponent(text)
  return (
    <motion.a
      className="button button-bronze"
      href={`https://wa.me/${WHATSAPP}?text=${message}`}
      target="_blank"
      rel="noopener noreferrer"
      whileHover={{ y: -4, transition: SPRING_SNAPPY }}
      whileTap={{ scale: 0.96, transition: SPRING_SNAPPY }}
    >
      {label}
      <ArrowUpRight size={16} />
    </motion.a>
  )
}

/* ─── Navbar ────────────────────────────────────────────────────── */
function Nav({ menuOpen, setMenuOpen }: { menuOpen: boolean; setMenuOpen: (v: boolean) => void }) {
  const navLabels = ['Safaris', 'Round tours', 'Park guide', 'Field notes', 'Contact']
  const navHrefs = ['#experience', '#round-tours', '#guide', '#journal', '#contact']

  return (
    <nav className="nav">
      <a className="brand" href="#top" aria-label="Chaam Safari & Tours home" style={{ position: 'relative' }}>
        <SeasonalLogoHat />
        <span>C</span>HAAM<br />SAFARI &amp; TOURS
      </a>
      <div className={`nav-links ${menuOpen ? 'open' : ''}`}>
        {navHrefs.map((href, i) => (
          <motion.a
            key={href}
            href={href}
            onClick={() => setMenuOpen(false)}
            whileHover={{ color: '#d1a05d', transition: { duration: 0.15 } }}
          >
            {navLabels[i]}
          </motion.a>
        ))}
      </div>
      <WhatsAppButton label="Book a tour" />
      <motion.button
        className="menu-btn"
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        onClick={() => setMenuOpen(!menuOpen)}
        whileTap={{ scale: 0.88, transition: SPRING_SNAPPY }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={menuOpen ? 'x' : 'menu'}
            initial={{ rotate: -90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: 90, opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </motion.span>
        </AnimatePresence>
      </motion.button>
    </nav>
  )
}

/* ─── Page ──────────────────────────────────────────────────────── */
export default function Page() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [openFaq, setOpenFaq] = useState<number>(0)
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [bookingType, setBookingType] = useState<BookingType>('Udawalawe Safari')
  const [tourPackage, setTourPackage] = useState<string>(BOOKING_PACKAGES['Udawalawe Safari'][0])
  const [travelDate, setTravelDate] = useState('')
  const [guests, setGuests] = useState('2')
  const [guestName, setGuestName] = useState('')
  const [guestContact, setGuestContact] = useState('')
  const [tripMessage, setTripMessage] = useState('')
  const [lastBooking, setLastBooking] = useState<{
    bookingType: BookingType
    tourPackage: string
    travelDate: string
    guests: string
    guestName: string
    guestContact: string
    tripMessage: string
  } | null>(null)
  const bookingDateRef = useRef<HTMLInputElement>(null)
  const bookingNameRef = useRef<HTMLInputElement>(null)
  const bookingContactRef = useRef<HTMLInputElement>(null)
  const bookingMessageRef = useRef<HTMLTextAreaElement>(null)

  const todayIso = new Date().toISOString().split('T')[0]

  function handleBookingTypeChange(nextType: BookingType) {
    setBookingType(nextType)
    setTourPackage(BOOKING_PACKAGES[nextType][0])
    if (sent) setSent(false)
    if (error) setError(null)
  }

  function resetBookingForm() {
    setSent(false)
    setError(null)
    setLastBooking(null)
    setTravelDate('')
    setGuests('2')
    setGuestName('')
    setGuestContact('')
    setTripMessage('')
  }

  function selectTourAndScroll(type: BookingType, pkg: string) {
    setBookingType(type)
    setTourPackage(pkg)
    if (sent) setSent(false)
    if (error) setError(null)
    const contactEl = document.getElementById('contact')
    contactEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setTimeout(() => {
      bookingDateRef.current?.focus({ preventScroll: true })
    }, 550)
  }

  function buildWhatsAppBookingUrl() {
    const source = sent && lastBooking
      ? lastBooking
      : { bookingType, tourPackage, travelDate, guests, guestName, guestContact, tripMessage }

    const parts = [
      'Hello Chaam Safari & Tours, I would like to request a booking:',
      `• Category: ${source.bookingType}`,
      `• Package: ${source.tourPackage}`,
      source.travelDate ? `• Preferred Date: ${source.travelDate}` : null,
      source.guests ? `• Guests: ${source.guests}` : null,
      source.guestName.trim() ? `• Name: ${source.guestName.trim()}` : null,
      source.guestContact.trim() ? `• Contact: ${source.guestContact.trim()}` : null,
      source.tripMessage.trim() ? `• Details: ${source.tripMessage.trim()}` : null,
    ].filter(Boolean)
    return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(parts.join('\n'))}`
  }

  async function handleInquirySubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (sending || sent) return

    const trimmedName = guestName.trim()
    const trimmedContact = guestContact.trim()
    const trimmedMessage = tripMessage.trim()

    if (!trimmedName) {
      setError('Please enter your name.')
      bookingNameRef.current?.focus()
      return
    }
    if (!trimmedContact) {
      setError('Please enter your email address or WhatsApp number.')
      bookingContactRef.current?.focus()
      return
    }
    if (!trimmedMessage) {
      setError('Please share a few details about your trip or pickup location.')
      bookingMessageRef.current?.focus()
      return
    }

    setSending(true)
    setError(null)

    const snapshot = {
      bookingType,
      tourPackage,
      travelDate,
      guests,
      guestName: trimmedName,
      guestContact: trimmedContact,
      tripMessage: trimmedMessage,
    }

    try {
      const parsedGuests = guests ? Number.parseInt(guests, 10) : null
      const submitPromise = addDoc(collection(db, 'inquiries'), {
        bookingType: snapshot.bookingType,
        tourPackage: snapshot.tourPackage,
        travelDate: snapshot.travelDate || null,
        guests: Number.isFinite(parsedGuests) ? parsedGuests : null,
        name: snapshot.guestName,
        contact: snapshot.guestContact,
        message: snapshot.tripMessage,
        status: 'new',
        createdAt: serverTimestamp(),
      })

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Request timed out. Please try again or use Book via WhatsApp below.')), 10000)
      )

      await Promise.race([submitPromise, timeoutPromise])

      setLastBooking(snapshot)
      setSent(true)
      setTravelDate('')
      setGuests('2')
      setGuestName('')
      setGuestContact('')
      setTripMessage('')
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not send your booking online. Please try again or use Book via WhatsApp below.'
      )
    } finally {
      setSending(false)
    }
  }

  const reduced = useReducedMotion()

  /* Parallax hero */
  const { scrollY } = useScroll()
  const rawHeroY = useTransform(scrollY, [0, 600], [0, reduced ? 0 : 90])
  const heroY = useSpring(rawHeroY, { stiffness: 80, damping: 25 })
  const rawHeroScale = useTransform(scrollY, [0, 600], [1, reduced ? 1 : 1.06])
  const heroScale = useSpring(rawHeroScale, { stiffness: 80, damping: 25 })

  /* Timeline inView */
  const timelineRef = useRef<HTMLDivElement>(null)
  const timelineInView = useInView(timelineRef, { once: true, margin: '-40px 0px' })

  /* staggerContainer / staggerItem are defined at module scope for stable references */

  return (
    <MotionConfig reducedMotion="user">
      <main>

        <Nav menuOpen={menuOpen} setMenuOpen={setMenuOpen} />

        {/* ── HERO ── */}
        <section className="hero" id="top">
          <motion.div className="hero-media" style={{ y: heroY, scale: heroScale }}>
            <Image
              src="/safari-hero.png"
              alt="Herd of wild Sri Lankan elephants drinking at the Udawalawe reservoir at sunrise — Udawalawe National Park, Sri Lanka"
              fill
              priority
              quality={85}
              sizes="100vw"
              className="hero-image"
            />
          </motion.div>
          <div className="hero-shade" />

          <motion.div
            className="hero-copy"
            variants={heroStagger}
            initial="hidden"
            animate="visible"
          >
            {/* Eyebrow — blur + fade stagger */}
            <motion.p variants={heroEyebrow} className="eyebrow">
              PRIVATE SAFARIS &amp; SRI LANKA ROUND TOURS
            </motion.p>

            {/* H1 — character-by-character cinematic reveal */}
            <HeroH1 lines={["Udawalawe", "Wild Safari", "with Chaam Safari Tours."]} />

            {/* Hero subtext — slide up with blur */}
            <motion.p
              className="hero-text"
              initial={{ opacity: 0, y: 32, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ ...SPRING_GENTLE, delay: 1.1 }}
            >
              Unhurried Udawalawe game drives, bespoke Sri Lanka round tours, and private island-wide bookings led by local experts.
            </motion.p>

            {/* CTA */}
            <motion.div
              initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ ...SPRING_SMOOTH, delay: 1.35 }}
            >
              <WhatsAppButton />
            </motion.div>
          </motion.div>

          <motion.div
            className="hero-foot"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.7, duration: 0.7, ease: EASE_OUT_EXPO }}
          >
            <span>6°28′N 80°54′E</span>
            <span>Udawalawe National Park</span>
            <span>Scroll to explore ↓</span>
          </motion.div>
        </section>

        {/* ── STATEMENT ── */}
        <SectionReveal className="statement section-pad">
          <p className="eyebrow">A DIFFERENT KIND OF GAME DRIVE</p>
          {/* BlurText word-by-word reveal on the headline */}
          <h2 aria-label="Your Private Safari in Udawalawe.">
            <BlurText
              text="Your Private Safari"
              animateBy="words"
              delay={0.08}
              block
            />
            <em style={{ display: 'block' }}>
              <BlurText
                text="in Udawalawe."
                animateBy="words"
                delay={0.08}
              />
            </em>
          </h2>
          <div className="statement-bottom">
            <p>Chaam Safari &amp; Tours is run by experienced local guides with over 12 years of tracking wildlife. Alongside private Udawalawe safaris, we arrange bespoke Sri Lanka round tours, multi-day itineraries, and direct tour bookings tailored to your pace.</p>
            {/* Stats with CountUp */}
            <motion.div
              className="stats"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-60px' }}
            >
              {([
                { raw: 12, display: '12', suffix: '+', label: 'years in the park' },
                { raw: 6, display: '01—06', suffix: '', label: 'guests per jeep', isRange: true },
                { raw: 100, display: '100', suffix: '%', label: 'locally led' },
              ] as { raw: number; display: string; suffix: string; label: string; isRange?: boolean }[]).map(({ raw, display, suffix, label, isRange }) => (
                <motion.div key={label} variants={staggerItem}>
                  <strong>
                    {isRange
                      ? '01—06'
                      : <CountUp to={raw} suffix={suffix} stiffness={45} damping={18} />
                    }
                  </strong>
                  <span className="stats-label">{label}</span>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </SectionReveal>

        {/* ── SPLIT STORY ── */}
        <SectionReveal className="split-story">
          <div className="story-image">
            <Image
              src="/safari-landscape.png"
              alt="Jeep safari track winding through golden grasslands of Udawalawe National Park with distant mountains, Sri Lanka"
              fill
              quality={80}
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          </div>
          <div className="story-copy">
            <p className="eyebrow">01 / THE PARK</p>
            <h2>
              <BlurText
                text="An unforgettable elephant safari Udawalawe."
                animateBy="words"
                delay={0.06}
              />
            </h2>
            <p>Udawalawe is one of Sri Lanka&apos;s most reliable places to see wild Asian elephants — home to over 500 individuals. Beyond the open plains, its reservoirs, riverine forests and rocky ridges shelter spotted deer, water buffalo, crocodiles and over 200 bird species.</p>
            <motion.a
              className="text-link"
              href="#guide"
              whileHover={{ x: 4, transition: SPRING_SNAPPY }}
            >
              Meet the park <ArrowDownRight size={17} />
            </motion.a>
          </div>
        </SectionReveal>

        {/* ── EXPERIENCE ── */}
        <SectionReveal className="experience section-pad">
          <div id="experience" />
          <div className="section-heading">
            <div>
              <p className="eyebrow">02 / THE EXPERIENCE</p>
              <h2>
                Choose your<br />
                <em>
                  <BlurText
                    text="kind of day."
                    animateBy="words"
                    delay={0.09}
                  />
                </em>
              </h2>
            </div>
            <p>Every drive is private, flexible and guided by a naturalist who knows these roads as living, changing things.</p>
          </div>
          <motion.div
            className="experience-grid"
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-60px' }}
          >
            <motion.article
              variants={staggerItem}
              className="experience-card card-dark"
              whileHover={{ y: -10, boxShadow: '0 28px 56px rgba(0,0,0,.28)', transition: SPRING_SNAPPY }}
            >
              <span className="card-index">A</span>
              <Compass size={28} strokeWidth={1} />
              <h3>First light</h3>
              <p>~4 hours. Private jeep, experienced naturalist guide and park entry included. Departs at 05:45&nbsp;AM.</p>
              <motion.button
                type="button"
                className="card-action"
                onClick={() => selectTourAndScroll('Udawalawe Safari', BOOKING_PACKAGES['Udawalawe Safari'][0])}
                whileHover={{ x: 3, transition: SPRING_SNAPPY }}
              >
                Book Udawalawe safari <ArrowUpRight size={15} />
              </motion.button>
            </motion.article>

            <motion.article
              variants={staggerItem}
              className="experience-card card-photo"
              whileHover={{ y: -10, transition: SPRING_SNAPPY }}
            >
              <Image
                src="/safari-elephants.png"
                alt="Close-up of a wild Sri Lankan elephant feeding in the riverine forests of Udawalawe National Park"
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
              />
              <div className="photo-overlay">
                <span className="card-index">B</span>
                <h3>Golden hour</h3>
                <p>~4 hours. Private jeep, experienced naturalist guide and park entry included. Afternoon drive, golden light guaranteed.</p>
                <motion.button
                  type="button"
                  className="card-action"
                  onClick={() => selectTourAndScroll('Udawalawe Safari', BOOKING_PACKAGES['Udawalawe Safari'][1])}
                  whileHover={{ x: 3, transition: SPRING_SNAPPY }}
                >
                  Book Udawalawe safari <ArrowUpRight size={15} />
                </motion.button>
              </div>
            </motion.article>

            <motion.article
              variants={staggerItem}
              className="experience-card card-olive"
              whileHover={{ y: -10, boxShadow: '0 28px 56px rgba(0,0,0,.22)', transition: SPRING_SNAPPY }}
            >
              <span className="card-index">C</span>
              <h3>Full day<br /><em>out there.</em></h3>
              <p>~10 hours. Private jeep, all-day naturalist guide and park entry included. Lunch arrangements available on request.</p>
              <motion.button
                type="button"
                className="card-action"
                onClick={() => selectTourAndScroll('Udawalawe Safari', BOOKING_PACKAGES['Udawalawe Safari'][2])}
                whileHover={{ x: 3, transition: SPRING_SNAPPY }}
              >
                Book Udawalawe safari <ArrowUpRight size={15} />
              </motion.button>
            </motion.article>
          </motion.div>
        </SectionReveal>

        {/* ── ROUND TOURS & TOUR BOOKINGS ── */}
        <SectionReveal className="round-tours section-pad">
          <div id="round-tours" />
          <div className="section-heading">
            <div>
              <p className="eyebrow">03 / ROUND TOURS &amp; TOUR BOOKINGS</p>
              <h2>
                Across the island,<br />
                <em>
                  <BlurText
                    text="at your pace."
                    animateBy="words"
                    delay={0.08}
                  />
                </em>
              </h2>
            </div>
            <p>From airport arrival to your final coast, we arrange private chauffeur-guided round tours, custom multi-day itineraries, and day tour bookings across Sri Lanka.</p>
          </div>

          <motion.div
            className="round-tours-grid"
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-60px' }}
          >
            {ROUND_TOURS.map((tour) => (
              <motion.article
                key={tour.title}
                variants={staggerItem}
                className="round-tour-card"
                whileHover={{ y: -8, boxShadow: '0 24px 48px rgba(23,35,29,.1)', transition: SPRING_SNAPPY }}
              >
                <span className="round-tour-index">{tour.index}</span>
                <h3>{tour.title}</h3>
                <p className="round-tour-route">
                  <Route size={14} aria-hidden="true" />
                  <span>{tour.route}</span>
                </p>
                <p className="round-tour-desc">{tour.description}</p>
                <motion.button
                  type="button"
                  className="round-tour-btn"
                  onClick={() => selectTourAndScroll('Sri Lanka Round Tour', tour.packageValue)}
                  whileHover={{ x: 3, transition: SPRING_SNAPPY }}
                >
                  Book this tour <ArrowUpRight size={15} />
                </motion.button>
              </motion.article>
            ))}
          </motion.div>

          <div className="custom-tour-bar">
            <div>
              <p className="eyebrow" style={{ marginBottom: 8 }}>DAY TOURS &amp; PRIVATE TRANSFERS</p>
              <h3>Need a custom itinerary, day tour, or airport pickup?</h3>
              <p>Private transfers from Colombo (BIA), Ella, Galle, Mirissa, or Kandy — plus bespoke multi-day routes built around your dates.</p>
            </div>
            <motion.button
              type="button"
              className="button button-dark"
              onClick={() => selectTourAndScroll('Day Tour / Transfer', BOOKING_PACKAGES['Day Tour / Transfer'][0])}
              whileHover={{ y: -4, transition: SPRING_SNAPPY }}
              whileTap={{ scale: 0.97, transition: SPRING_SNAPPY }}
            >
              Request custom booking <ArrowUpRight size={16} />
            </motion.button>
          </div>
        </SectionReveal>

        {/* ── QUOTE BAND — GradientText shimmer on em ── */}
        <SectionReveal className="quote-band">
          <p>
            &ldquo;The best sightings are not summoned.<br />
            They are{' '}
            <em>
              <GradientText
                colors={['#24372a', '#3d6b4f', '#24372a', '#5a8a6a', '#24372a']}
                speed={4}
              >
                noticed.
              </GradientText>
            </em>
            &rdquo;
          </p>
          <span>— OUR FIELD GUIDE</span>
        </SectionReveal>

        {/* ── TIMELINE ── */}
        <SectionReveal className="timeline section-pad" delay={0.05}>
          <div id="journal" />
          <div className="section-heading">
            <div>
              <p className="eyebrow">04 / A TYPICAL MORNING</p>
              <h2>
                Let the day<br />
                <em>
                  <BlurText
                    text="unfold."
                    animateBy="chars"
                    delay={0.06}
                  />
                </em>
              </h2>
            </div>
            <p>There is a rhythm to a good safari. We leave space for it.</p>
          </div>
          <div ref={timelineRef}>
            <AnimatedLine inView={timelineInView} />
            <motion.div
              className="timeline-list"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-40px' }}
            >
              {([
                ['05:45', 'Meet at the gate', 'Coffee, a packed breakfast and the first blue light over the Udawalawe reservoir.'],
                ['06:00', 'Into the grasslands', 'The gate opens. We follow fresh tracks, alarm calls and the hush of a watching herd.'],
                ['09:00', 'Pause & observe', 'No rushing the moment. A shady tree, a thermos poured, stories shared.'],
                ['11:00', 'Back to base', 'Return with the windows down and the park still unfolding behind you.'],
                // Note: Udawalawe National Park gates open at 6:00 AM and close at 6:00 PM daily.
              ] as [string, string, string][]).map(([time, title, text]) => (
                <motion.div
                  className="timeline-row"
                  variants={staggerItem}
                  key={time}
                >
                  <span>{time}</span>
                  <div><h3>{title}</h3><p>{text}</p></div>
                  <ArrowDownRight size={18} />
                </motion.div>
              ))}
            </motion.div>
          </div>
        </SectionReveal>

        {/* ── GUIDE ── */}
        <SectionReveal className="guide" delay={0.05}>
          <div id="guide" className="guide-inner">
            <p className="eyebrow">FIELD NOTES / UDAWALAWE</p>
            <h2>
              <BlurText
                text="A little preparation goes a long way."
                animateBy="words"
                delay={0.07}
              />
            </h2>
            <motion.div
              className="guide-grid"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-40px' }}
            >
              {([
                ['01', 'Bring layers', 'Mornings can be cool, afternoons bright. A light layer and sun protection make all the difference.'],
                ['02', 'Look beyond elephants', 'Keep watch for painted storks, mugger crocodiles, spotted deer, water buffalo, toque macaques and the flash of a crested serpent eagle.'],
                ['03', 'Leave only footprints', 'We keep a respectful distance, never feed wildlife and carry all waste back out of the park.'],
              ] as [string, string, string][]).map(([n, t, p]) => (
                <motion.div
                  variants={staggerItem}
                  key={n}
                  whileHover={{ y: -6, transition: SPRING_SNAPPY }}
                >
                  <span className="guide-number">
                    <GradientText
                      colors={['#d1a05d', '#f0d8a0', '#b47b42', '#e8c88a', '#d1a05d']}
                      speed={6}
                    >
                      {n}
                    </GradientText>
                  </span>
                  <h3>{t}</h3>
                  <p>{p}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </SectionReveal>

        {/* ── REVIEWS ── */}
        <SectionReveal className="reviews section-pad">
          <p className="eyebrow">WHAT TRAVELLERS NOTICE</p>
          <div className="review-content">
            <div className="stars">★★★★★ <span>Google reviews</span></div>
            <div className="review-actions">
              <motion.a
                className="button button-dark"
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ y: -4, transition: SPRING_SNAPPY }}
                whileTap={{ scale: 0.97, transition: SPRING_SNAPPY }}
              >
                Google reviews <ArrowUpRight size={16} />
              </motion.a>
              <motion.a
                className="button button-outline"
                href={TRIPADVISOR_URL}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ y: -4, transition: SPRING_SNAPPY }}
                whileTap={{ scale: 0.97, transition: SPRING_SNAPPY }}
              >
                View on TripAdvisor <ArrowUpRight size={16} />
              </motion.a>
            </div>
            {/* Blockquote — plain JSX so curly quotes render correctly */}
            <blockquote>
              “The whole day was done in a relaxed manner and bespoke to what we wanted to see. We weren't rushed. We weren't driven around with a mass of others. It was all completely calm and at one with nature, which is how a Safari should be.”
            </blockquote>
            <p className="reviewer">— TripAdvisor Reviewer</p>
          </div>
        </SectionReveal>

        {/* ── CONTACT / TOUR BOOKING ── */}
        <SectionReveal className="contact-section section-pad">
          <div id="contact" />
          <div className="contact-intro">
            <p className="eyebrow">BOOKINGS &amp; INQUIRIES</p>
            <h2 id="booking-heading">
              Tell us what<br />
              <em>
                <BlurText
                  text="you're imagining."
                  animateBy="words"
                  delay={0.08}
                />
              </em>
            </h2>
            <p>Udawalawe safaris, multi-day Sri Lanka round tours, airport transfers, or a custom itinerary. Share your dates and group size — we will come back with honest, practical advice and confirm your booking.</p>
            <div className="contact-details">
              <a href="tel:+94772783223"><Phone size={17} /> {phone}</a>
              <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer"><span className="wa-dot" /> WhatsApp us directly</a>
              <a href={GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer"><MapPin size={17} /> Get directions</a>
              <span>Udawalawe, Sri Lanka · Island-wide round tours</span>
            </div>
          </div>

          <form className="inquiry-form" aria-labelledby="booking-heading" onSubmit={handleInquirySubmit}>
            <fieldset className="booking-type-fieldset" disabled={sending || sent}>
              <legend>What would you like to book?</legend>
              <div className="booking-type-options">
                {(Object.keys(BOOKING_PACKAGES) as BookingType[]).map((type) => {
                  const id = `booking-type-${type.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
                  return (
                    <div className="booking-type-option" key={type}>
                      <input
                        type="radio"
                        id={id}
                        name="bookingType"
                        value={type}
                        checked={bookingType === type}
                        onChange={() => handleBookingTypeChange(type)}
                      />
                      <label htmlFor={id}>{type}</label>
                    </div>
                  )
                })}
              </div>
            </fieldset>

            <div className="form-field">
              <label htmlFor="booking-package">Preferred experience or tour</label>
              <select
                id="booking-package"
                name="tourPackage"
                value={tourPackage}
                onChange={(e) => setTourPackage(e.target.value)}
                disabled={sending || sent}
              >
                {BOOKING_PACKAGES[bookingType].map((pkg) => (
                  <option key={pkg} value={pkg}>{pkg}</option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <div className="form-field">
                <label htmlFor="booking-date">
                  <Calendar size={12} aria-hidden="true" style={{ display: 'inline', marginRight: 6, verticalAlign: '-1px' }} />
                  Preferred date
                </label>
                <input
                  ref={bookingDateRef}
                  id="booking-date"
                  type="date"
                  name="travelDate"
                  min={todayIso}
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  disabled={sending || sent}
                />
              </div>
              <div className="form-field">
                <label htmlFor="booking-guests">Guests</label>
                <input
                  id="booking-guests"
                  type="number"
                  name="guests"
                  min={1}
                  max={30}
                  inputMode="numeric"
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  placeholder="2"
                  disabled={sending || sent}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="booking-name">Your name <span aria-hidden="true">*</span></label>
              <input
                ref={bookingNameRef}
                id="booking-name"
                required
                name="name"
                autoComplete="name"
                placeholder="How should we call you?"
                value={guestName}
                onChange={(e) => {
                  setGuestName(e.target.value)
                  if (error) setError(null)
                }}
                disabled={sending || sent}
              />
            </div>

            <div className="form-field">
              <label htmlFor="booking-contact">Email or WhatsApp number <span aria-hidden="true">*</span></label>
              <input
                ref={bookingContactRef}
                id="booking-contact"
                required
                type="text"
                name="contact"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="you@example.com or +1 234 567 8900"
                value={guestContact}
                onChange={(e) => {
                  setGuestContact(e.target.value)
                  if (error) setError(null)
                }}
                disabled={sending || sent}
              />
            </div>

            <div className="form-field">
              <label htmlFor="booking-message">Trip details &amp; pickup location <span aria-hidden="true">*</span></label>
              <textarea
                ref={bookingMessageRef}
                id="booking-message"
                required
                name="message"
                rows={4}
                placeholder="Where are you arriving or staying? Any destinations, special requests, or questions?"
                value={tripMessage}
                onChange={(e) => {
                  setTripMessage(e.target.value)
                  if (error) setError(null)
                }}
                disabled={sending || sent}
              />
            </div>

            {error && (
              <p role="alert" className="error-message" style={{ color: '#b91c1c', fontSize: '0.875rem', margin: 0 }}>
                {error}
              </p>
            )}

            <div role="status" aria-live="polite" className="form-actions">
              <motion.button
                className="button button-dark"
                type="submit"
                disabled={sending || sent}
                whileHover={sending || sent ? undefined : { y: -4, transition: SPRING_SNAPPY }}
                whileTap={sending || sent ? undefined : { scale: 0.97, transition: SPRING_SNAPPY }}
                style={{ opacity: sending ? 0.7 : 1, cursor: sending || sent ? 'default' : 'pointer' }}
              >
                {sending ? (
                  <>Sending...</>
                ) : sent ? (
                  <><Check size={16} /> Booking request received — we&apos;ll be in touch</>
                ) : (
                  <>Send booking request <ArrowUpRight size={16} /></>
                )}
              </motion.button>

              <motion.a
                className="button button-outline"
                href={buildWhatsAppBookingUrl()}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ y: -4, transition: SPRING_SNAPPY }}
                whileTap={{ scale: 0.97, transition: SPRING_SNAPPY }}
              >
                Book via WhatsApp <ArrowUpRight size={16} />
              </motion.a>

              {sent && (
                <button
                  type="button"
                  className="text-link"
                  onClick={resetBookingForm}
                  style={{ background: 'transparent', border: 0, borderBottom: '1px solid currentColor', padding: '4px 0', color: 'var(--ink)' }}
                >
                  New booking
                </button>
              )}
            </div>
          </form>
        </SectionReveal>

        {/* ── FAQ ── */}
        <SectionReveal className="faq section-pad">
          <p className="eyebrow">GOOD TO KNOW</p>
          <h2>Questions, <em>answered.</em></h2>
          <div className="faq-list">
            {faqs.map(([question, answer], i) => (
              <div className="faq-item" key={question}>
                <motion.button
                  onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                  aria-expanded={openFaq === i}
                  whileTap={{ scale: 0.99 }}
                >
                  <span>{question}</span>
                  <motion.span
                    animate={{ rotate: openFaq === i ? 180 : 0 }}
                    transition={SPRING_SNAPPY}
                  >
                    <ChevronDown />
                  </motion.span>
                </motion.button>
                <AnimatePresence initial={false}>
                  {openFaq === i && (
                    <motion.div
                      className="faq-answer"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{
                        height: SPRING_SMOOTH,
                        opacity: { duration: 0.22 },
                      }}
                    >
                      <p>{answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </SectionReveal>

        {/* ── FINAL CTA ── */}
        <SectionReveal className="final-cta">
          <p className="eyebrow">THE ISLAND IS WAITING</p>
          <h2>
            Go where the<br />
            <em>
              <BlurText
                text="quiet begins."
                animateBy="words"
                delay={0.1}
              />
            </em>
          </h2>
          <WhatsAppButton label="Plan your journey" />
        </SectionReveal>

        {/* ── FOOTER ── */}
        <footer>
          <a className="brand" href="#top"><span>C</span>HAAM SAFARI &amp; TOURS</a>
          <p>Private safaris &amp; Sri Lanka round tours<br />at the edge of the wild.</p>
          <div className="footer-socials" aria-label="Follow Chaam Safari & Tours">
            {(
              [
                { href: SOCIAL_LINKS.facebook, label: 'Facebook', Icon: FacebookIcon },
                { href: SOCIAL_LINKS.instagram, label: 'Instagram', Icon: InstagramIcon },
                { href: SOCIAL_LINKS.youtube, label: 'YouTube', Icon: YoutubeIcon },
                { href: SOCIAL_LINKS.tripadvisor, label: 'TripAdvisor', Icon: TripAdvisorIcon },
              ] as { href: string; label: string; Icon: React.ComponentType<{ size?: number; className?: string }> }[]
            ).map(({ href, label, Icon }) => (
              <motion.a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                whileHover={{ y: -3, scale: 1.1, transition: SPRING_SNAPPY }}
              >
                <Icon size={18} />
              </motion.a>
            ))}
          </div>
          <div>
            <p>© 2026 Chaam Safari &amp; Tours<br />Sri Lanka</p>
            <SeasonalFooterNote />
          </div>
          <p className="footer-credit">
            Designed &amp; developed by<br />
            <a href="https://nexcy.lk" target="_blank" rel="noopener noreferrer">NexCy Technologies</a>
          </p>
        </footer>

        {/* Mobile bottom bar */}
        <motion.div
          className="mobile-actions"
          initial={{ y: reduced ? 0 : 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.9, ...SPRING_SMOOTH }}
        >
          <a
            href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hello Chaam Safari & Tours, I would like to book a safari or round tour.')}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </a>
          <a href="tel:+94772783223">Call us</a>
          <a href={GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer">Directions</a>
        </motion.div>
      </main>
    </MotionConfig>
  )
}

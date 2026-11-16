"use client"

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react"

// shadcn
import { Button } from "@reg/shadcn/button/button"
import { Input } from "@reg/shadcn/input/input"
import { Label } from "@reg/shadcn/label/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@reg/shadcn/select/select"
import { Textarea } from "@reg/shadcn/textarea/textarea"

// third-party
import { cn } from "@reg/lib/utils"
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type Variants,
} from "motion/react"

// assets
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  User,
} from "lucide-react"

interface FormValues {
  name: string
  email: string
  subject: string | null
  message: string
}

type FieldErrors = Partial<Record<"name" | "email" | "message", string>>

interface RequiredLabelProps {
  htmlFor: string
  children: ReactNode
}

interface FieldErrorProps {
  id: string
  message: string
}

interface SpotlightGroupProps {
  children: ReactNode
  className?: string
}

interface StaggerItemProps {
  children: ReactNode
  className?: string
}

interface ContactMethodCardProps {
  icon: ReactNode
  title: string
  description: string
  href: string
  linkLabel: string
}

const EASE_ENTRANCE = [0.21, 0.47, 0.32, 0.98] as const
const REVEAL_VIEWPORT = { once: true, margin: "0px 0px -12% 0px" } as const

const subjects = [
  { value: "support", label: "Technical Support" },
  { value: "sales", label: "Sales & Pricing" },
  { value: "feedback", label: "Course Feedback" },
  { value: "other", label: "Other" },
]

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const initialValues: FormValues = {
  name: "",
  email: "",
  subject: null,
  message: "",
}

const boundFieldClass =
  "border-border bg-muted/30 focus:border-primary/70 focus:ring-2 focus:ring-primary/10"

const StaggerContext = createContext(false)

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {}
  if (!values.name.trim()) errors.name = "Please enter your name."
  if (!values.email.trim()) errors.email = "Please enter your email."
  else if (!EMAIL_PATTERN.test(values.email))
    errors.email = "Enter a valid email address."
  if (!values.message.trim()) errors.message = "Please enter a message."
  return errors
}

function fieldWrapperClass(hasError: boolean) {
  return cn(
    "flex h-14 items-center gap-2 rounded-lg border bg-muted/30 px-4 transition-[border-color,box-shadow] duration-200",
    hasError
      ? "border-destructive ring-2 ring-destructive/20"
      : "border-border focus-within:border-primary/70 focus-within:ring-2 focus-within:ring-primary/10"
  )
}

function RequiredLabel({ htmlFor, children }: RequiredLabelProps) {
  return (
    <Label htmlFor={htmlFor}>
      {children} <span className="text-destructive">*</span>
    </Label>
  )
}

function FieldError({ id, message }: FieldErrorProps) {
  return (
    <p id={id} className="text-xs text-destructive">
      {message}
    </p>
  )
}

function SpotlightCard({ children, className }: SpotlightGroupProps) {
  const ref = useRef<HTMLDivElement>(null)

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    el.style.setProperty("--spot-x", `${event.clientX - rect.left}px`)
    el.style.setProperty("--spot-y", `${event.clientY - rect.top}px`)
    el.style.setProperty("--spot-opacity", "1")
  }

  const onPointerLeave = () => {
    ref.current?.style.setProperty("--spot-opacity", "0")
  }

  return (
    <div
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className={cn(
        "group/spotlight relative overflow-hidden [--spot-size:320px]",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--spot-size)_circle_at_var(--spot-x,50%)_var(--spot-y,50%),color-mix(in_oklab,var(--primary)_14%,transparent),transparent_70%)] opacity-(--spot-opacity,0) transition-opacity duration-300"
      />
      <div className="relative h-full">{children}</div>
    </div>
  )
}

function Magnetic({ children }: SpotlightGroupProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()

  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const springX = useSpring(x, { bounce: 0, visualDuration: 0.22 })
  const springY = useSpring(y, { bounce: 0, visualDuration: 0.22 })

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reduce || event.pointerType !== "mouse") return
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    x.set((event.clientX - (rect.left + rect.width / 2)) * 0.3)
    y.set((event.clientY - (rect.top + rect.height / 2)) * 0.3)
  }

  const reset = () => {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.div
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      style={{ x: springX, y: springY }}
      className="inline-block will-change-transform"
    >
      {children}
    </motion.div>
  )
}

function StaggerGroup({ children, className }: SpotlightGroupProps) {
  const reduce = Boolean(useReducedMotion())
  const variants: Variants = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: reduce ? 0.06 : 0.12,
        delayChildren: 0.05,
      },
    },
  }

  return (
    <StaggerContext.Provider value={true}>
      <motion.div
        initial="hidden"
        whileInView="show"
        viewport={REVEAL_VIEWPORT}
        variants={variants}
        className={className}
      >
        {children}
      </motion.div>
    </StaggerContext.Provider>
  )
}

function StaggerItem({ children, className }: StaggerItemProps) {
  const reduce = Boolean(useReducedMotion())
  const inGroup = useContext(StaggerContext)
  const variants: Variants = {
    hidden: { opacity: 0, y: reduce ? 0 : 20 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: reduce ? 0.3 : 0.5, ease: EASE_ENTRANCE },
    },
  }

  if (!inGroup) return <div className={className}>{children}</div>

  return (
    <motion.div variants={variants} className={className}>
      {children}
    </motion.div>
  )
}

function FadeIn({ children, className }: SpotlightGroupProps) {
  const reduce = useReducedMotion()

  return (
    <motion.div
      initial={{ opacity: 0, x: reduce ? 0 : 24 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={REVEAL_VIEWPORT}
      transition={{ duration: reduce ? 0.3 : 0.6, ease: EASE_ENTRANCE }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

function ContactMethodCard({
  icon,
  title,
  description,
  href,
  linkLabel,
}: ContactMethodCardProps) {
  return (
    <StaggerItem className="flex flex-col items-start gap-4 rounded-2xl border border-border/60 bg-muted/40 p-6 transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-md">
      <div className="flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
        {icon}
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <h3 className="text-xl font-semibold text-foreground">{title}</h3>
          <p className="text-muted-foreground">{description}</p>
        </div>
        <a
          href={href}
          className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline md:min-h-0"
        >
          {linkLabel}
        </a>
      </div>
    </StaggerItem>
  )
}

function ContactFormPanel() {
  const [values, setValues] = useState<FormValues>(initialValues)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [status, setStatus] = useState<"idle" | "submitting" | "success">(
    "idle"
  )
  const submitTimeout = useRef<ReturnType<typeof setTimeout>>(undefined)
  const resetTimeout = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    return () => {
      clearTimeout(submitTimeout.current)
      clearTimeout(resetTimeout.current)
    }
  }, [])

  const handleChange =
    (field: keyof FormValues) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value
      setValues((prev) => ({ ...prev, [field]: value }))
      if (field in errors) {
        setErrors((prev) => {
          const next = { ...prev }
          delete next[field as keyof FieldErrors]
          return next
        })
      }
    }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setStatus("submitting")
    submitTimeout.current = setTimeout(() => {
      setStatus("success")
      setValues(initialValues)
      resetTimeout.current = setTimeout(() => setStatus("idle"), 2400)
    }, 900)
  }

  const isValidEmail = EMAIL_PATTERN.test(values.email)

  return (
    <FadeIn className="h-full">
      <SpotlightCard className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-8 shadow-xs md:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute end-0 top-0 size-16 rounded-es-full bg-secondary/50 sm:size-20 md:size-24"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -start-10 -bottom-10 size-48 rounded-full bg-primary/10 blur-3xl"
        />
        <div className="relative z-10 flex flex-col gap-8">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-bold text-foreground">
              How can we help you succeed?
            </h2>
            <p className="text-sm text-muted-foreground">
              Our team typically responds within 24 hours.
            </p>
          </div>
          <StaggerGroup className="relative z-10 flex flex-1 flex-col justify-between">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-1 flex-col justify-between gap-6"
            >
              <div className="flex flex-col gap-6">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <StaggerItem className="flex flex-col gap-2">
                    <RequiredLabel htmlFor="name">Full Name</RequiredLabel>
                    <div className={fieldWrapperClass(Boolean(errors.name))}>
                      <User
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted-foreground"
                      />
                      <Input
                        id="name"
                        name="name"
                        type="text"
                        placeholder="Jane Doe"
                        value={values.name}
                        onChange={handleChange("name")}
                        aria-required="true"
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={
                          errors.name ? "contact19-name-error" : undefined
                        }
                        className="h-full border-0 bg-transparent p-0 focus:ring-0"
                      />
                    </div>
                    {errors.name && (
                      <FieldError
                        id="contact19-name-error"
                        message={errors.name}
                      />
                    )}
                  </StaggerItem>
                  <StaggerItem className="flex flex-col gap-2">
                    <RequiredLabel htmlFor="email">Email Address</RequiredLabel>
                    <div className={fieldWrapperClass(Boolean(errors.email))}>
                      <Mail
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted-foreground"
                      />
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="jane@example.com"
                        value={values.email}
                        onChange={handleChange("email")}
                        aria-required="true"
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={
                          errors.email
                            ? "contact19-email-error"
                            : "contact19-email-hint"
                        }
                        className="h-full border-0 bg-transparent p-0 focus:ring-0"
                      />
                      {isValidEmail && !errors.email && (
                        <CheckCircle2
                          aria-hidden="true"
                          className="size-4 shrink-0 text-emerald-600"
                        />
                      )}
                    </div>
                    {errors.email ? (
                      <FieldError
                        id="contact19-email-error"
                        message={errors.email}
                      />
                    ) : (
                      <p
                        id="contact19-email-hint"
                        className="text-xs text-muted-foreground"
                      >
                        We&apos;ll never share your email.
                      </p>
                    )}
                  </StaggerItem>
                </div>
                <StaggerItem className="flex flex-col gap-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Select
                    name="subject"
                    value={values.subject ?? undefined}
                    onValueChange={(value) =>
                      setValues((prev) => ({ ...prev, subject: value }))
                    }
                  >
                    <SelectTrigger
                      id="subject"
                      className={cn(
                        "w-full data-placeholder:text-muted-foreground",
                        boundFieldClass
                      )}
                    >
                      <SelectValue placeholder="Select a topic" />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map((subject) => (
                        <SelectItem key={subject.value} value={subject.value}>
                          {subject.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </StaggerItem>
                <StaggerItem className="flex flex-col gap-2">
                  <RequiredLabel htmlFor="message">Message</RequiredLabel>
                  <Textarea
                    id="message"
                    name="message"
                    rows={5}
                    placeholder="How can we help you today?"
                    value={values.message}
                    onChange={handleChange("message")}
                    aria-required="true"
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={
                      errors.message ? "contact19-message-error" : undefined
                    }
                    className={boundFieldClass}
                  />
                  {errors.message && (
                    <FieldError
                      id="contact19-message-error"
                      message={errors.message}
                    />
                  )}
                </StaggerItem>
              </div>
              <StaggerItem className="pt-2">
                <Magnetic>
                  <Button
                    type="submit"
                    size="lg"
                    disabled={status === "submitting"}
                    className={cn(
                      "group h-auto w-full rounded-lg py-4 md:w-auto",
                      status === "success" &&
                        "bg-emerald-600 hover:bg-emerald-600"
                    )}
                  >
                    {status === "submitting" ? (
                      <>
                        <Loader2
                          aria-hidden="true"
                          className="size-4 animate-spin"
                        />
                        Sending...
                      </>
                    ) : status === "success" ? (
                      <>
                        <CheckCircle2 aria-hidden="true" className="size-4" />
                        Message Sent
                      </>
                    ) : (
                      <>
                        Send Message
                        <ArrowRight
                          aria-hidden="true"
                          className="size-4 transition-transform group-hover:translate-x-0.5"
                        />
                      </>
                    )}
                  </Button>
                </Magnetic>
              </StaggerItem>
            </form>
          </StaggerGroup>
        </div>
      </SpotlightCard>
    </FadeIn>
  )
}

function ContactInfoPanel() {
  const reduce = Boolean(useReducedMotion())
  const variants: Variants = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: reduce ? 0.06 : 0.12,
        delayChildren: 0.05,
      },
    },
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={REVEAL_VIEWPORT}
      variants={variants}
      className="grid h-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-[auto_auto_1fr]"
    >
      <ContactMethodCard
        icon={<Mail aria-hidden="true" className="size-5" />}
        title="Email Us"
        description="For general inquiries and support."
        href="mailto:hello@uiable.com"
        linkLabel="hello@uiable.com"
      />
      <ContactMethodCard
        icon={<Phone aria-hidden="true" className="size-5" />}
        title="Call Us"
        description="Mon-Fri from 8am to 6pm EST."
        href="tel:+18001234567"
        linkLabel="+1 (800) 123-4567"
      />
      <StaggerItem className="relative flex min-h-48 items-end overflow-hidden rounded-2xl border border-border/60 bg-muted p-6 sm:col-span-2 md:min-h-64 lg:col-span-1 lg:h-full">
        <img
          src="https://cdn.uiable.com/block/img-5.jpg"
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover opacity-60 mix-blend-multiply dark:opacity-50 dark:mix-blend-normal dark:brightness-90 dark:contrast-110 dark:hue-rotate-180 dark:invert"
        />
        <div className="relative z-10 flex w-full flex-col gap-1 rounded-xl border border-border/60 bg-card/90 p-4 shadow-xs backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <MapPin aria-hidden="true" className="size-5 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">
              Headquarters
            </h3>
          </div>
          <p className="ps-8 text-sm text-muted-foreground">
            123 Innovation Drive
            <br />
            Suite 400
            <br />
            San Francisco, CA 94105
          </p>
        </div>
      </StaggerItem>
    </motion.div>
  )
}

//  ------------------------------ | CONTACT 19 | ------------------------------  //

export default function Contact19() {
  return (
    <section className="bg-background py-16 sm:py-24">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="lg:col-span-2">
          <ContactFormPanel />
        </div>
        <ContactInfoPanel />
      </div>
    </section>
  )
}

export { Contact19 }

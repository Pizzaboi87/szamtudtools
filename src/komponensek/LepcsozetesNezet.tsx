import { Children, type ReactNode } from 'react'
import { motion } from 'motion/react'

// Ez a közös nézetkomponens lépcsőzetes belépő/kilépő animációt ad
// az oldal közvetlen gyerekelemeire.
export function LepcsozetesNezet({
  className,
  ariaLabel,
  children,
}: {
  className: string
  ariaLabel: string
  children: ReactNode
}) {
  const elemek = Children.toArray(children)
  const kontener = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: 0.06,
        delayChildren: 0.02,
      },
    },
    exit: {
      transition: {
        staggerChildren: 0.04,
        staggerDirection: -1,
      },
    },
  }

  const itemVariant = {
    hidden: { opacity: 0, y: 14 },
    show: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.22,
      },
    },
    exit: {
      opacity: 0,
      y: -10,
      transition: {
        duration: 0.16,
      },
    },
  }

  return (
    <motion.section className={className} aria-label={ariaLabel} variants={kontener} initial="hidden" animate="show" exit="exit">
      {elemek.map((child, index) => (
        <motion.div key={`stagger-${index}`} variants={itemVariant}>
          {child}
        </motion.div>
      ))}
    </motion.section>
  )
}

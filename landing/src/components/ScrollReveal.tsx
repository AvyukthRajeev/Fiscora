import React, { useEffect, useRef, useState } from 'react'

interface ScrollRevealProps {
  children: React.ReactNode
  className?: string
  delay?: number
  direction?: 'up' | 'down' | 'left' | 'right' | 'scale'
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className = '',
  delay = 0,
  direction = 'up',
}) => {
  const [isVisible, setIsVisible] = useState(false)
  const domRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.unobserve(entry.target)
        }
      },
      {
        threshold: 0.01,
        rootMargin: '0px 0px 100px 0px',
      }
    )

    const current = domRef.current
    if (current) {
      observer.observe(current)
    }

    return () => {
      if (current) observer.unobserve(current)
    }
  }, [])

  const getTransformClass = () => {
    if (isVisible) {
      return 'opacity-100 translate-y-0 translate-x-0 scale-100 filter-none'
    }

    switch (direction) {
      case 'up':
        return 'opacity-0 translate-y-12 scale-[0.98]'
      case 'down':
        return 'opacity-0 -translate-y-12 scale-[0.98]'
      case 'left':
        return 'opacity-0 translate-x-12 scale-[0.98]'
      case 'right':
        return 'opacity-0 -translate-x-12 scale-[0.98]'
      case 'scale':
        return 'opacity-0 scale-90'
      default:
        return 'opacity-0 translate-y-12'
    }
  }

  return (
    <div
      ref={domRef}
      style={{
        transitionDuration: '700ms',
        transitionDelay: `${delay}ms`,
        transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className={`transition-all ${getTransformClass()} ${className}`}
    >
      {children}
    </div>
  )
}

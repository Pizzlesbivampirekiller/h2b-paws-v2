import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import Button from '../components/ui/Button'

export default function NotFoundPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6 pt-28 pb-20 bg-cream">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center max-w-md">
        <span className="text-sm font-medium tracking-[0.2em] uppercase text-terracotta">404</span>
        <h1 className="font-serif text-4xl lg:text-5xl font-semibold text-charcoal mt-4 mb-6">Page not found</h1>
        <p className="text-charcoal/60 leading-relaxed mb-10">
          The page you are looking for may have moved or no longer exists.
        </p>
        <Link to="/"><Button variant="terracotta" size="lg">Back to home</Button></Link>
      </motion.div>
    </main>
  )
}
